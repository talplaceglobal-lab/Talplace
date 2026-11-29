const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const pool = require("../db/pool.cjs");
const requireAdmin = require("../middleware/requireAdmin.cjs");
const notificationsRouter = require("./notifications.cjs");

const router = express.Router();

const PRIVATE_UPLOAD_DIR = path.resolve(
    __dirname,
    "..",
    "private-uploads",
    "company-transactions"
);

const VALID_TRANSACTION_STATUSES = new Set([
    "COMPLETED",
    "CANCELLED",
]);

const VALID_VERIFICATION_STATUSES = new Set([
    "PENDING",
    "VERIFIED",
    "DISPUTED",
    "REJECTED",
]);

const VALID_REVIEW_STATUSES = new Set([
    "Pending",
    "Approved",
    "Rejected",
]);

function asyncRoute(handler) {
    return (req, res, next) => {
        Promise.resolve(handler(req, res, next)).catch(next);
    };
}

function sendError(res, status, message) {
    return res.status(status).json({ error: message });
}

function validId(value) {
    return (
        typeof value === "string" &&
        value.length >= 10 &&
        value.length <= 100 &&
        /^[a-zA-Z0-9_-]+$/.test(value)
    );
}

function cleanText(value, maxLength = 2000) {
    if (typeof value !== "string") return "";
    return value.trim().slice(0, maxLength);
}

function validDecision(value) {
    return value === "VERIFIED" || value === "REJECTED";
}

function getSafeEvidencePath(filePath) {
    if (typeof filePath !== "string" || !filePath.trim()) {
        return null;
    }

    const normalizedRelativePath = filePath
        .replace(/\\/g, "/")
        .replace(/^\/+/, "");

    if (
        normalizedRelativePath.includes("\0") ||
        path.isAbsolute(filePath)
    ) {
        return null;
    }

    const resolvedPath = path.resolve(
        __dirname,
        "..",
        normalizedRelativePath
    );

    const relativeToUploadDir = path.relative(
        PRIVATE_UPLOAD_DIR,
        resolvedPath
    );

    if (
        !relativeToUploadDir ||
        relativeToUploadDir.startsWith("..") ||
        path.isAbsolute(relativeToUploadDir)
    ) {
        return null;
    }

    return resolvedPath;
}

async function sendNotificationsSafely(entries, context) {
    const uniqueRecipients = new Map();

    for (const entry of entries) {
        if (entry?.userId && !uniqueRecipients.has(entry.userId)) {
            uniqueRecipients.set(entry.userId, entry.notification);
        }
    }

    await Promise.all(
        Array.from(uniqueRecipients.entries()).map(
            async ([userId, notification]) => {
                try {
                    await notificationsRouter.createForUser(
                        userId,
                        notification
                    );
                } catch (notificationError) {
                    console.error(
                        `${context} notification failed:`,
                        notificationError.message
                    );
                }
            }
        )
    );
}

async function applyVerificationDecision({
    transactionId,
    adminUserId,
    decision,
    note,
    expectedStatus,
}) {
    const client = await pool.connect();
    let transactionStarted = false;

    try {
        await client.query("BEGIN");
        transactionStarted = true;

        const transactionResult = await client.query(
            `
                SELECT
                    id,
                    "companyId",
                    "customerId",
                    "createdByUserId",
                    status,
                    "verificationStatus"
                FROM "CompanyTransaction"
                WHERE id = $1
                FOR UPDATE
            `,
            [transactionId]
        );

        if (transactionResult.rowCount === 0) {
            await client.query("ROLLBACK");
            transactionStarted = false;
            return { status: 404, error: "Company transaction not found." };
        }

        const transaction = transactionResult.rows[0];

        if (transaction.status !== "COMPLETED") {
            await client.query("ROLLBACK");
            transactionStarted = false;
            return {
                status: 409,
                error: "Only completed transactions can be verified.",
            };
        }

        if (transaction.verificationStatus !== expectedStatus) {
            await client.query("ROLLBACK");
            transactionStarted = false;
            return {
                status: 409,
                error: `This transaction is not currently ${expectedStatus}. Refresh and try again.`,
            };
        }

        const nextVerifiedAt = decision === "VERIFIED" ? new Date() : null;

        await client.query(
            `
                UPDATE "CompanyTransaction"
                SET
                    "verificationStatus" = $2,
                    "verificationMethod" = 'ADMIN_REVIEW',
                    "verifiedAt" = $3,
                    "updatedAt" = NOW()
                WHERE id = $1
            `,
            [transactionId, decision, nextVerifiedAt]
        );

        await client.query(
            `
                INSERT INTO "CompanyTransactionVerification" (
                    id,
                    "transactionId",
                    "actorUserId",
                    method,
                    result,
                    note,
                    "createdAt"
                )
                VALUES (
                    $5,
                    $1,
                    $2,
                    'ADMIN_REVIEW',
                    $3,
                    $4,
                    NOW()
                )
            `,
            [transactionId, adminUserId, decision, note, `ctv_${crypto.randomUUID()}`]
        );

        await client.query("COMMIT");
        transactionStarted = false;

        return {
            status: 200,
            recipients: {
                customerUserId: transaction.customerId,
                createdByUserId: transaction.createdByUserId,
            },
            data: {
                transactionId,
                verificationStatus: decision,
                verificationMethod: "ADMIN_REVIEW",
                verifiedAt: nextVerifiedAt,
            },
        };
    } catch (error) {
        if (transactionStarted) {
            await client.query("ROLLBACK").catch(() => {});
        }
        throw error;
    } finally {
        client.release();
    }
}

router.use(requireAdmin);

/*
 * ADMIN TRANSACTION QUEUE
 * GET /api/admin/company-transactions
 */
router.get(
    "/",
    asyncRoute(async (req, res) => {
        const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
        const limit = Math.min(
            100,
            Math.max(1, Number.parseInt(req.query.limit, 10) || 20)
        );
        const offset = (page - 1) * limit;

        const verificationStatus = cleanText(
            req.query.verificationStatus,
            30
        ).toUpperCase();

        const transactionStatus = cleanText(
            req.query.status,
            30
        ).toUpperCase();

        const search = cleanText(req.query.search, 150);

        if (
            verificationStatus &&
            verificationStatus !== "ALL" &&
            !VALID_VERIFICATION_STATUSES.has(verificationStatus)
        ) {
            return sendError(res, 400, "Invalid verification status filter.");
        }

        if (
            transactionStatus &&
            transactionStatus !== "ALL" &&
            !VALID_TRANSACTION_STATUSES.has(transactionStatus)
        ) {
            return sendError(res, 400, "Invalid transaction status filter.");
        }

        const conditions = [];
        const values = [];

        if (verificationStatus && verificationStatus !== "ALL") {
            values.push(verificationStatus);
            conditions.push(`ct."verificationStatus" = $${values.length}`);
        }

        if (transactionStatus && transactionStatus !== "ALL") {
            values.push(transactionStatus);
            conditions.push(`ct.status = $${values.length}`);
        }

        if (search) {
            values.push(`%${search}%`);
            const searchParam = `$${values.length}`;
            conditions.push(`(
                ct.id ILIKE ${searchParam}
                OR ct."companyNameSnapshot" ILIKE ${searchParam}
                OR ct."propertyTitleSnapshot" ILIKE ${searchParam}
                OR ct."propertyAddressSnapshot" ILIKE ${searchParam}
                OR customer.name ILIKE ${searchParam}
                OR customer.email ILIKE ${searchParam}
            )`);
        }

        const whereClause = conditions.length
            ? `WHERE ${conditions.join(" AND ")}`
            : "";

        const countResult = await pool.query(
            `
                SELECT COUNT(*)::int AS total
                FROM "CompanyTransaction" ct
                JOIN "User" customer ON customer.id = ct."customerId"
                ${whereClause}
            `,
            values
        );

        const dataValues = [...values, limit, offset];

        const result = await pool.query(
            `
                SELECT
                    ct.id,
                    ct."companyId",
                    ct."propertyId",
                    ct."customerId",
                    ct."createdByUserId",
                    ct."authorizationId",
                    ct."transactionType",
                    ct.amount,
                    ct.currency,
                    ct."completedAt",
                    ct."companyNameSnapshot",
                    ct."propertyTitleSnapshot",
                    ct."propertyAddressSnapshot",
                    ct.status,
                    ct."verificationStatus",
                    ct."verificationMethod",
                    ct."verifiedAt",
                    ct."createdAt",
                    company.name AS "currentCompanyName",
                    customer.name AS "customerName",
                    customer.email AS "customerEmail",
                    creator.name AS "createdByName",
                    COUNT(DISTINCT evidence.id)::int AS "evidenceCount",
                    review.status AS "reviewStatus"
                FROM "CompanyTransaction" ct
                JOIN "Company" company ON company.id = ct."companyId"
                JOIN "User" customer ON customer.id = ct."customerId"
                LEFT JOIN "User" creator ON creator.id = ct."createdByUserId"
                LEFT JOIN "CompanyTransactionEvidence" evidence
                    ON evidence."transactionId" = ct.id
                LEFT JOIN "CompanyReview" review
                    ON review."transactionId" = ct.id
                ${whereClause}
                GROUP BY
                    ct.id,
                    company.name,
                    customer.name,
                    customer.email,
                    creator.name,
                    review.status
                ORDER BY
                    CASE ct."verificationStatus"
                        WHEN 'DISPUTED' THEN 0
                        WHEN 'PENDING' THEN 1
                        WHEN 'REJECTED' THEN 2
                        ELSE 3
                    END,
                    ct."createdAt" DESC
                LIMIT $${values.length + 1}
                OFFSET $${values.length + 2}
            `,
            dataValues
        );

        return res.json({
            transactions: result.rows,
            pagination: {
                page,
                limit,
                total: countResult.rows[0].total,
                totalPages: Math.ceil(countResult.rows[0].total / limit),
            },
        });
    })
);

/*
 * ADMIN REVIEW MODERATION QUEUE
 * GET /api/admin/company-transactions/reviews
 */
router.get(
    "/reviews",
    asyncRoute(async (req, res) => {
        const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
        const limit = Math.min(
            100,
            Math.max(1, Number.parseInt(req.query.limit, 10) || 20)
        );
        const offset = (page - 1) * limit;

        const reviewStatus = cleanText(req.query.status, 20);
        const search = cleanText(req.query.search, 150);

        if (
            reviewStatus &&
            reviewStatus !== "ALL" &&
            !VALID_REVIEW_STATUSES.has(reviewStatus)
        ) {
            return sendError(res, 400, "Invalid review status filter.");
        }

        const conditions = [];
        const values = [];

        if (reviewStatus && reviewStatus !== "ALL") {
            values.push(reviewStatus);
            conditions.push(`review.status = $${values.length}`);
        }

        if (search) {
            values.push(`%${search}%`);
            const searchParam = `$${values.length}`;
            conditions.push(`(
                company.name ILIKE ${searchParam}
                OR customer.name ILIKE ${searchParam}
                OR customer.email ILIKE ${searchParam}
                OR review.comment ILIKE ${searchParam}
                OR tx."propertyTitleSnapshot" ILIKE ${searchParam}
            )`);
        }

        const whereClause = conditions.length
            ? `WHERE ${conditions.join(" AND ")}`
            : "";

        const countResult = await pool.query(
            `
                SELECT COUNT(*)::int AS total
                FROM "CompanyReview" review
                JOIN "Company" company ON company.id = review."companyId"
                JOIN "User" customer ON customer.id = review."customerUserId"
                JOIN "CompanyTransaction" tx
                    ON tx.id = review."transactionId"
                ${whereClause}
            `,
            values
        );

        const result = await pool.query(
            `
                SELECT
                    review.id,
                    review."transactionId",
                    review."companyId",
                    review."customerUserId",
                    review.rating,
                    review.comment,
                    review.status,
                    review."reviewedByUserId",
                    review."reviewedAt",
                    review."createdAt",
                    company.name AS "companyName",
                    customer.name AS "customerName",
                    customer.email AS "customerEmail",
                    tx."propertyTitleSnapshot",
                    tx."propertyAddressSnapshot",
                    tx.amount AS "transactionAmount",
                    tx.currency AS "transactionCurrency",
                    tx."completedAt",
                    tx.status AS "transactionStatus",
                    tx."verificationStatus",
                    (
                        tx.status = 'COMPLETED'
                        AND tx."verificationStatus" = 'VERIFIED'
                    ) AS "isReviewEligible"
                FROM "CompanyReview" review
                JOIN "Company" company ON company.id = review."companyId"
                JOIN "User" customer ON customer.id = review."customerUserId"
                JOIN "CompanyTransaction" tx
                    ON tx.id = review."transactionId"
                ${whereClause}
                ORDER BY
                    CASE review.status
                        WHEN 'Pending' THEN 0
                        WHEN 'Rejected' THEN 1
                        ELSE 2
                    END,
                    review."createdAt" DESC
                LIMIT $${values.length + 1}
                OFFSET $${values.length + 2}
            `,
            [...values, limit, offset]
        );

        return res.json({
            reviews: result.rows,
            pagination: {
                page,
                limit,
                total: countResult.rows[0].total,
                totalPages: Math.ceil(countResult.rows[0].total / limit),
            },
        });
    })
);

/*
 * ADMIN REVIEW MODERATION DETAIL
 * GET /api/admin/company-transactions/reviews/:reviewId
 */
router.get(
    "/reviews/:reviewId",
    asyncRoute(async (req, res) => {
        const { reviewId } = req.params;

        if (!validId(reviewId)) {
            return sendError(res, 400, "Invalid review ID.");
        }

        const result = await pool.query(
            `
                SELECT
                    review.*,
                    company.name AS "companyName",
                    customer.name AS "customerName",
                    customer.email AS "customerEmail",
                    tx."propertyTitleSnapshot",
                    tx."propertyAddressSnapshot",
                    tx.amount AS "transactionAmount",
                    tx.currency AS "transactionCurrency",
                    tx."completedAt",
                    tx.status AS "transactionStatus",
                    tx."verificationStatus",
                    tx."verificationMethod",
                    tx."verifiedAt"
                FROM "CompanyReview" review
                JOIN "Company" company ON company.id = review."companyId"
                JOIN "User" customer ON customer.id = review."customerUserId"
                JOIN "CompanyTransaction" tx
                    ON tx.id = review."transactionId"
                WHERE review.id = $1
                LIMIT 1
            `,
            [reviewId]
        );

        if (result.rowCount === 0) {
            return sendError(res, 404, "Company review not found.");
        }

        return res.json({ review: result.rows[0] });
    })
);

/*
 * APPROVE OR REJECT A COMPANY REVIEW
 * PATCH /api/admin/company-transactions/reviews/:reviewId
 */
router.patch(
    "/reviews/:reviewId",
    asyncRoute(async (req, res) => {
        const { reviewId } = req.params;
        const decision = cleanText(req.body?.decision, 20).toUpperCase();
        const nextStatus =
            decision === "APPROVE"
                ? "Approved"
                : decision === "REJECT"
                    ? "Rejected"
                    : null;

        if (!validId(reviewId)) {
            return sendError(res, 400, "Invalid review ID.");
        }

        if (!nextStatus) {
            return sendError(
                res,
                400,
                'Decision must be either "APPROVE" or "REJECT".'
            );
        }

        const client = await pool.connect();
        let transactionStarted = false;

        try {
            await client.query("BEGIN");
            transactionStarted = true;

            const reviewResult = await client.query(
                `
                    SELECT
                        review.id,
                        review.status,
                        review."customerUserId",
                        review."transactionId",
                        tx.status AS "transactionStatus",
                        tx."verificationStatus"
                    FROM "CompanyReview" review
                    JOIN "CompanyTransaction" tx
                        ON tx.id = review."transactionId"
                    WHERE review.id = $1
                    FOR UPDATE OF review, tx
                `,
                [reviewId]
            );

            if (reviewResult.rowCount === 0) {
                await client.query("ROLLBACK");
                transactionStarted = false;
                return sendError(res, 404, "Company review not found.");
            }

            const review = reviewResult.rows[0];

            if (review.status !== "Pending") {
                await client.query("ROLLBACK");
                transactionStarted = false;
                return sendError(
                    res,
                    409,
                    "Only pending company reviews can be moderated."
                );
            }

            if (
                nextStatus === "Approved" &&
                (
                    review.transactionStatus !== "COMPLETED" ||
                    review.verificationStatus !== "VERIFIED"
                )
            ) {
                await client.query("ROLLBACK");
                transactionStarted = false;
                return sendError(
                    res,
                    409,
                    "A review can only be approved while its transaction is completed and verified."
                );
            }

            const updateResult = await client.query(
                `
                    UPDATE "CompanyReview"
                    SET
                        status = $2,
                        "reviewedByUserId" = $3,
                        "reviewedAt" = NOW(),
                        "updatedAt" = NOW()
                    WHERE id = $1
                    RETURNING *
                `,
                [reviewId, nextStatus, req.adminUser.id]
            );

            await client.query("COMMIT");
            transactionStarted = false;

            await sendNotificationsSafely(
                [
                    {
                        userId: review.customerUserId,
                        notification: {
                            type: "company_review_moderation",
                            title: nextStatus === "Approved"
                                ? "Company review approved"
                                : "Company review rejected",
                            message: nextStatus === "Approved"
                                ? "Your company review has been approved and is now eligible to appear publicly."
                                : "Your company review was not approved for publication.",
                            href: "/account/company-transactions",
                        },
                    },
                ],
                "Company review moderation notification"
            );


            return res.json({
                message: `Company review ${nextStatus.toLowerCase()}.`,
                review: updateResult.rows[0],
            });
        } catch (error) {
            if (transactionStarted) {
                await client.query("ROLLBACK").catch(() => {});
            }
            throw error;
        } finally {
            client.release();
        }
    })
);

/*
 * ADMIN TRANSACTION DETAIL
 * GET /api/admin/company-transactions/:transactionId
 */
router.get(
    "/:transactionId",
    asyncRoute(async (req, res) => {
        const { transactionId } = req.params;

        if (!validId(transactionId)) {
            return sendError(res, 400, "Invalid transaction ID.");
        }

        const transactionResult = await pool.query(
            `
                SELECT
                    ct.*,
                    company.name AS "currentCompanyName",
                    customer.name AS "customerName",
                    customer.email AS "customerEmail",
                    creator.name AS "createdByName",
                    property."ownerId" AS "propertyOwnerId",
                    authorization.source AS "authorizationSource",
                    authorization.status AS "authorizationStatus",
                    authorization."authorizedAt",
                    authorization."startsAt",
                    authorization."endsAt",
                    authorization."revokedAt",
                    authorization."removedAt",
                    agreement."termsVersion",
                    agreement."ownerAcceptedVersion",
                    agreement."agentAcceptedVersion",
                    agreement."activatedAt" AS "agreementActivatedAt",
                    agreement."revokedAt" AS "agreementRevokedAt"
                FROM "CompanyTransaction" ct
                JOIN "Company" company ON company.id = ct."companyId"
                JOIN "User" customer ON customer.id = ct."customerId"
                LEFT JOIN "User" creator ON creator.id = ct."createdByUserId"
                LEFT JOIN "Property" property ON property.id = ct."propertyId"
                LEFT JOIN "CompanyPropertyAuthorization" authorization
                    ON authorization.id = ct."authorizationId"
                LEFT JOIN "RepresentationAgreement" agreement
                    ON agreement.id = authorization."representationAgreementId"
                WHERE ct.id = $1
                LIMIT 1
            `,
            [transactionId]
        );

        if (transactionResult.rowCount === 0) {
            return sendError(res, 404, "Company transaction not found.");
        }

        const [evidenceResult, verificationResult, reviewResult] =
            await Promise.all([
                pool.query(
                    `
                        SELECT
                            evidence.id,
                            evidence."transactionId",
                            evidence."uploadedByUserId",
                            evidence."evidenceType",
                            evidence."originalFilename",
                            evidence."mimeType",
                            evidence."fileSize",
                            evidence."createdAt",
                            uploader.name AS "uploadedByName"
                        FROM "CompanyTransactionEvidence" evidence
                        LEFT JOIN "User" uploader
                            ON uploader.id = evidence."uploadedByUserId"
                        WHERE evidence."transactionId" = $1
                        ORDER BY evidence."createdAt" DESC
                    `,
                    [transactionId]
                ),
                pool.query(
                    `
                        SELECT
                            verification.id,
                            verification."actorUserId",
                            verification.method,
                            verification.result,
                            verification.note,
                            verification."createdAt",
                            actor.name AS "actorName",
                            actor.email AS "actorEmail"
                        FROM "CompanyTransactionVerification" verification
                        LEFT JOIN "User" actor
                            ON actor.id = verification."actorUserId"
                        WHERE verification."transactionId" = $1
                        ORDER BY verification."createdAt" DESC
                    `,
                    [transactionId]
                ),
                pool.query(
                    `
                        SELECT
                            review.id,
                            review.rating,
                            review.comment,
                            review.status,
                            review."reviewedByUserId",
                            review."reviewedAt",
                            review."createdAt",
                            reviewer.name AS "reviewedByName"
                        FROM "CompanyReview" review
                        LEFT JOIN "User" reviewer
                            ON reviewer.id = review."reviewedByUserId"
                        WHERE review."transactionId" = $1
                        LIMIT 1
                    `,
                    [transactionId]
                ),
            ]);

        return res.json({
            transaction: transactionResult.rows[0],
            evidence: evidenceResult.rows,
            verificationHistory: verificationResult.rows,
            review: reviewResult.rows[0] || null,
        });
    })
);

/*
 * SECURE ADMIN EVIDENCE DOWNLOAD
 * GET /api/admin/company-transactions/:transactionId/evidence/:evidenceId
 */
router.get(
    "/:transactionId/evidence/:evidenceId",
    asyncRoute(async (req, res) => {
        const { transactionId, evidenceId } = req.params;

        if (!validId(transactionId) || !validId(evidenceId)) {
            return sendError(res, 400, "Invalid transaction or evidence ID.");
        }

        const result = await pool.query(
            `
                SELECT
                    id,
                    "originalFilename",
                    "mimeType",
                    "filePath"
                FROM "CompanyTransactionEvidence"
                WHERE id = $1
                    AND "transactionId" = $2
                LIMIT 1
            `,
            [evidenceId, transactionId]
        );

        if (result.rowCount === 0) {
            return sendError(res, 404, "Evidence file not found.");
        }

        const evidence = result.rows[0];
        const filePath = getSafeEvidencePath(evidence.filePath);

        if (!filePath || !fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
            return sendError(res, 404, "Evidence file is unavailable.");
        }

        const allowedMimeTypes = new Set([
            "application/pdf",
            "image/jpeg",
            "image/png",
        ]);

        if (!allowedMimeTypes.has(evidence.mimeType)) {
            return sendError(res, 415, "Unsupported evidence file type.");
        }

        const safeFilename = path
            .basename(evidence.originalFilename || "evidence")
            .replace(/[\r\n"]/g, "_");

        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader("Cache-Control", "private, no-store");
        res.setHeader("Content-Type", evidence.mimeType);
        res.setHeader(
            "Content-Disposition",
            `attachment; filename="${safeFilename}"`
        );

        return res.sendFile(filePath, (error) => {
            if (error && !res.headersSent) {
                res.status(500).json({ error: "Unable to retrieve evidence." });
            }
        });
    })
);

/*
 * ADMIN VERIFY OR REJECT A PENDING TRANSACTION
 * PATCH /api/admin/company-transactions/:transactionId/verification
 */
router.patch(
    "/:transactionId/verification",
    asyncRoute(async (req, res) => {
        const { transactionId } = req.params;
        const decision = cleanText(req.body?.decision, 20).toUpperCase();
        const note = cleanText(req.body?.note, 2000);

        if (!validId(transactionId)) {
            return sendError(res, 400, "Invalid transaction ID.");
        }

        if (!validDecision(decision)) {
            return sendError(
                res,
                400,
                'Decision must be either "VERIFIED" or "REJECTED".'
            );
        }

        if (!note) {
            return sendError(
                res,
                400,
                "An audit note is required for an admin verification decision."
            );
        }

        const result = await applyVerificationDecision({
            transactionId,
            adminUserId: req.adminUser.id,
            decision,
            note,
            expectedStatus: "PENDING",
        });

        if (result.error) {
            return sendError(res, result.status, result.error);
        }

        const outcome = decision === "VERIFIED" ? "verified" : "rejected";
        const title = decision === "VERIFIED"
            ? "Company transaction verified"
            : "Company transaction rejected";
        await sendNotificationsSafely(
            [
                {
                    userId: result.recipients.customerUserId,
                    notification: {
                        type: "company_transaction_admin_verification",
                        title,
                        message: `An administrator has ${outcome} your company transaction.`,
                        href: "/notifications",
                    },
                },
                {
                    userId: result.recipients.createdByUserId,
                    notification: {
                        type: "company_transaction_admin_verification",
                        title,
                        message: `An administrator has ${outcome} the company transaction you recorded.`,
                        href: "/notifications",
                    },
                },
            ],
            "Admin company transaction verification notification"
        );

        return res.json({
            message: `Company transaction ${decision.toLowerCase()}.`,
            ...result.data,
        });
    })
);

/*
 * ADMIN RESOLVE A DISPUTED TRANSACTION
 * PATCH /api/admin/company-transactions/:transactionId/resolve-dispute
 */
router.patch(
    "/:transactionId/resolve-dispute",
    asyncRoute(async (req, res) => {
        const { transactionId } = req.params;
        const decision = cleanText(req.body?.decision, 20).toUpperCase();
        const note = cleanText(req.body?.note, 2000);

        if (!validId(transactionId)) {
            return sendError(res, 400, "Invalid transaction ID.");
        }

        if (!validDecision(decision)) {
            return sendError(
                res,
                400,
                'Decision must be either "VERIFIED" or "REJECTED".'
            );
        }

        if (!note) {
            return sendError(
                res,
                400,
                "A resolution note is required."
            );
        }

        const result = await applyVerificationDecision({
            transactionId,
            adminUserId: req.adminUser.id,
            decision,
            note,
            expectedStatus: "DISPUTED",
        });

        if (result.error) {
            return sendError(res, result.status, result.error);
        }

        const outcome = decision === "VERIFIED" ? "verified" : "rejected";
        const title = decision === "VERIFIED"
            ? "Company transaction dispute resolved"
            : "Company transaction dispute rejected";
        await sendNotificationsSafely(
            [
                {
                    userId: result.recipients.customerUserId,
                    notification: {
                        type: "company_transaction_dispute_resolution",
                        title,
                        message: `An administrator has resolved your disputed company transaction as ${outcome}.`,
                        href: "/notifications",
                    },
                },
                {
                    userId: result.recipients.createdByUserId,
                    notification: {
                        type: "company_transaction_dispute_resolution",
                        title,
                        message: `An administrator has resolved the company transaction dispute as ${outcome}.`,
                        href: "/notifications",
                    },
                },
            ],
            "Admin company transaction dispute resolution notification"
        );

        return res.json({
            message: `Disputed transaction resolved as ${decision.toLowerCase()}.`,
            ...result.data,
        });
    })
);

router.use((error, req, res, next) => {
    console.error("Admin company transactions route error:", error);

    if (res.headersSent) {
        return next(error);
    }

    return res.status(500).json({
        error: "An unexpected error occurred while processing the request.",
    });
});

module.exports = router;

