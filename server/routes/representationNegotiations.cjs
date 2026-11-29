const express = require("express");
const pool = require("../db/pool.cjs");
const requireUserAuth = require("../middleware/requireUserAuth.cjs");
const notificationsRouter = require("./notifications.cjs");

const router = express.Router();

router.use(requireUserAuth);

const VALID_COMMISSION_BASES = ["SALE_PRICE", "RENTAL_VALUE"];
const VALID_PAYMENT_CONDITIONS = [
    "AFTER_COMPLETION",
    "UPFRONT",
    "MILESTONE",
    "OTHER",
];

const AGREEMENT_HREF = (id) =>
    `/account/representations/agreements/${id}`;

function isValidNumber(value) {
    return (
        value !== null &&
        value !== undefined &&
        value !== "" &&
        Number.isFinite(Number(value))
    );
}

function isValidTerms(body = {}) {
    const commission = Number(body.commissionPercent);
    const duration = Number(body.durationDays);

    return (
        isValidNumber(body.commissionPercent) &&
        commission > 0 &&
        commission <= 100 &&
        Number.isInteger(duration) &&
        duration >= 1 &&
        duration <= 3650 &&
        VALID_COMMISSION_BASES.includes(body.commissionBasis) &&
        typeof body.exclusivity === "boolean" &&
        VALID_PAYMENT_CONDITIONS.includes(body.paymentCondition) &&
        typeof body.terms === "string" &&
        body.terms.trim().length >= 10 &&
        body.terms.trim().length <= 10000 &&
        (
            body.paymentNotes === undefined ||
            body.paymentNotes === null ||
            (
                typeof body.paymentNotes === "string" &&
                body.paymentNotes.length <= 3000
            )
        )
    );
}

async function notifyUser(userId, payload) {
    if (!userId) return;

    try {
        await notificationsRouter.createForUser(userId, payload);
    } catch (error) {
        // Notification failures must never undo a committed agreement action.
        console.error("Representation notification failed:", error);
    }
}

async function notifyMany(notifications) {
    const results = await Promise.allSettled(
        notifications
            .filter((item) => item && item.userId)
            .map(({ userId, payload }) =>
                notificationsRouter.createForUser(userId, payload)
            )
    );

    results.forEach((result) => {
        if (result.status === "rejected") {
            console.error(
                "Representation notification failed:",
                result.reason
            );
        }
    });
}

async function getAgreementParty(client, agreementId, userId) {
    const result = await client.query(
        `SELECT
            ra."id",
            ra."requestId",
            ra."propertyId",
            ra."agentProfileId",
            ra."commissionPercent",
            ra."commissionBasis",
            ra."durationDays",
            ra."exclusivity",
            ra."paymentCondition",
            ra."paymentNotes",
            ra."terms",
            ra."termsVersion",
            ra."ownerAcceptedVersion",
            ra."agentAcceptedVersion",
            ra."ownerAcceptedAt",
            ra."agentAcceptedAt",
            ra."status",
            ra."startsAt",
            ra."endsAt",
            ra."revokedAt",
            p."ownerId",
            p."title" AS "propertyTitle",
            ap."userId" AS "agentUserId"
         FROM public."RepresentationAgreement" ra
         INNER JOIN public."Property" p
            ON p."id" = ra."propertyId"
         INNER JOIN public."AgentProfile" ap
            ON ap."id" = ra."agentProfileId"
         WHERE ra."id" = $1
         LIMIT 1`,
        [agreementId]
    );

    const agreement = result.rows[0];

    if (!agreement) {
        return { error: "Agreement not found.", status: 404 };
    }

    const isOwner = agreement.ownerId === userId;
    const isAgent = agreement.agentUserId === userId;

    if (!isOwner && !isAgent) {
        return {
            error: "You are not authorized to access this agreement.",
            status: 403,
        };
    }

    return {
        agreement,
        party: isOwner ? "OWNER" : "AGENT",
        otherPartyId: isOwner
            ? agreement.agentUserId
            : agreement.ownerId,
    };
}

async function getAgreementParties(client, agreementId) {
    const result = await client.query(
        `SELECT
            ra."id" AS "agreementId",
            p."ownerId",
            p."title" AS "propertyTitle",
            ap."userId" AS "agentUserId"
         FROM public."RepresentationAgreement" ra
         INNER JOIN public."Property" p
            ON p."id" = ra."propertyId"
         INNER JOIN public."AgentProfile" ap
            ON ap."id" = ra."agentProfileId"
         WHERE ra."id" = $1
         LIMIT 1`,
        [agreementId]
    );

    return result.rows[0] || null;
}

// ======================================================
// POST /api/representations/agreements/:id/negotiate
// Submit a new proposal or counterproposal.
// The proposer is considered to have accepted their own proposal.
// ======================================================

router.post("/agreements/:id/negotiate", async (req, res) => {
    const client = await pool.connect();
    let transactionStarted = false;

    try {
        if (!isValidTerms(req.body)) {
            return res.status(400).json({
                success: false,
                message: "Please provide valid negotiation terms.",
                requirements: {
                    commissionPercent: "Greater than 0 and no more than 100.",
                    durationDays: "Between 1 and 3650 days.",
                    commissionBasis: VALID_COMMISSION_BASES,
                    exclusivity: "Must be true or false.",
                    paymentCondition: VALID_PAYMENT_CONDITIONS,
                    terms: "Between 10 and 10000 characters.",
                    paymentNotes: "Optional, maximum 3000 characters.",
                },
            });
        }

        await client.query("BEGIN");
        transactionStarted = true;

        const partyResult = await getAgreementParty(
            client,
            req.params.id,
            req.user.id
        );

        if (partyResult.error) {
            await client.query("ROLLBACK");
            transactionStarted = false;
            return res.status(partyResult.status).json({
                success: false,
                message: partyResult.error,
            });
        }

        const { agreement: initialAgreement, party, otherPartyId } = partyResult;

        const lockResult = await client.query(
            `SELECT *
             FROM public."RepresentationAgreement"
             WHERE "id" = $1
             FOR UPDATE`,
            [initialAgreement.id]
        );

        const agreement = lockResult.rows[0];

        if (
            !agreement ||
            agreement.status !== "PENDING_ACCEPTANCE" ||
            agreement.revokedAt
        ) {
            await client.query("ROLLBACK");
            transactionStarted = false;
            return res.status(409).json({
                success: false,
                message: "This agreement is not available for negotiation.",
            });
        }

        const {
            commissionPercent,
            commissionBasis,
            durationDays,
            exclusivity,
            paymentCondition,
            paymentNotes,
            terms,
        } = req.body;

        const nextVersion = Number(agreement.termsVersion || 1) + 1;

        // A newer proposal replaces any proposal still awaiting a response.
        await client.query(
            `UPDATE public."RepresentationNegotiation"
             SET
                "status" = 'SUPERSEDED',
                "respondedAt" = NOW(),
                "responseNote" = 'Superseded by a newer proposal.'
             WHERE "agreementId" = $1
               AND "status" = 'PROPOSED'`,
            [agreement.id]
        );

        await client.query(
            `INSERT INTO public."RepresentationNegotiation" (
                "id",
                "agreementId",
                "proposerId",
                "commissionPercent",
                "commissionBasis",
                "durationDays",
                "exclusivity",
                "paymentCondition",
                "paymentNotes",
                "terms",
                "termsVersion",
                "status"
             )
             VALUES (
                'neg_' || md5(random()::text || clock_timestamp()::text),
                $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'PROPOSED'
             )`,
            [
                agreement.id,
                req.user.id,
                commissionPercent,
                commissionBasis,
                durationDays,
                exclusivity,
                paymentCondition,
                paymentNotes || null,
                terms.trim(),
                nextVersion,
            ]
        );

        // Record the proposer as accepting this exact version.
        await client.query(
            `UPDATE public."RepresentationAgreement"
             SET
                "commissionPercent" = $2,
                "commissionBasis" = $3,
                "durationDays" = $4,
                "exclusivity" = $5,
                "paymentCondition" = $6,
                "paymentNotes" = $7,
                "terms" = $8,
                "termsVersion" = $9,
                "ownerAcceptedAt" = CASE WHEN $10::text = 'OWNER' THEN NOW() ELSE NULL END,
"ownerAcceptedVersion" = CASE WHEN $10::text = 'OWNER' THEN $9::integer ELSE NULL::integer END,
"agentAcceptedAt" = CASE WHEN $10::text = 'AGENT' THEN NOW() ELSE NULL END,
"agentAcceptedVersion" = CASE WHEN $10::text = 'AGENT' THEN $9::integer ELSE NULL::integer END,
                "finalizedAt" = NULL,
                "activatedAt" = NULL,
                "startsAt" = NULL,
                "endsAt" = NULL,
                "status" = 'PENDING_ACCEPTANCE',
                "updatedAt" = NOW()
             WHERE "id" = $1`,
            [
                agreement.id,
                commissionPercent,
                commissionBasis,
                durationDays,
                exclusivity,
                paymentCondition,
                paymentNotes || null,
                terms.trim(),
                nextVersion,
                party,
            ]
        );

        await client.query("COMMIT");
        transactionStarted = false;

        const proposerName =
            req.user.name || req.user.email || "The other party";

        await notifyUser(otherPartyId, {
            type: "representation_negotiation",
            title:
                party === "OWNER"
                    ? "Owner sent a new negotiation proposal"
                    : "Agent sent a new negotiation proposal",
            message:
                `${proposerName} submitted new terms for ` +
                `"${initialAgreement.propertyTitle}". Commission: ` +
                `${commissionPercent}% (${commissionBasis === "SALE_PRICE"
                    ? "Sale price"
                    : "Rental value"}). Please review and respond.`,
            href: AGREEMENT_HREF(agreement.id),
        });

        return res.status(200).json({
            success: true,
            message: "Negotiation proposal submitted successfully.",
            agreementId: agreement.id,
            termsVersion: nextVersion,
            proposerAccepted: true,
            acceptanceRequired: true,
            status: "PENDING_ACCEPTANCE",
        });
    } catch (error) {
        if (transactionStarted) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("Negotiation proposal error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to submit negotiation proposal.",
        });
    } finally {
        client.release();
    }
});

// ======================================================
// PATCH /api/representations/agreements/:id/respond-proposal
// Respond to the current proposal. Counterproposals use /negotiate.
// ======================================================

router.patch("/agreements/:id/respond-proposal", async (req, res) => {
    const client = await pool.connect();
    let transactionStarted = false;

    try {
        const action = String(req.body.action || "").toUpperCase();
        const responseNote =
            typeof req.body.responseNote === "string"
                ? req.body.responseNote.trim()
                : "";
        const requestedVersion = Number(req.body.termsVersion);

        if (!["ACCEPT", "REJECT"].includes(action)) {
            return res.status(400).json({
                success: false,
                message:
                    "Action must be ACCEPT or REJECT. Use the negotiate endpoint to counterpropose.",
            });
        }

        if (!Number.isInteger(requestedVersion) || requestedVersion < 2) {
            return res.status(400).json({
                success: false,
                message: "A valid proposal termsVersion is required.",
            });
        }

        if (responseNote.length > 3000) {
            return res.status(400).json({
                success: false,
                message: "Response note cannot exceed 3000 characters.",
            });
        }

        await client.query("BEGIN");
        transactionStarted = true;

        const partyResult = await getAgreementParty(
            client,
            req.params.id,
            req.user.id
        );

        if (partyResult.error) {
            await client.query("ROLLBACK");
            transactionStarted = false;
            return res.status(partyResult.status).json({
                success: false,
                message: partyResult.error,
            });
        }

        const { party } = partyResult;

        const lockResult = await client.query(
            `SELECT *
             FROM public."RepresentationAgreement"
             WHERE "id" = $1
             FOR UPDATE`,
            [req.params.id]
        );

        const agreement = lockResult.rows[0];

        if (!agreement) {
            await client.query("ROLLBACK");
            transactionStarted = false;
            return res.status(404).json({
                success: false,
                message: "Agreement not found.",
            });
        }

        if (
            agreement.status !== "PENDING_ACCEPTANCE" ||
            agreement.revokedAt
        ) {
            await client.query("ROLLBACK");
            transactionStarted = false;
            return res.status(409).json({
                success: false,
                message: "This agreement is not available for negotiation.",
            });
        }

        const currentVersion = Number(agreement.termsVersion);

        if (requestedVersion !== currentVersion) {
            await client.query("ROLLBACK");
            transactionStarted = false;
            return res.status(409).json({
                success: false,
                message:
                    "This proposal is outdated. Please review the latest proposal.",
                currentTermsVersion: currentVersion,
            });
        }

        const proposalResult = await client.query(
            `SELECT *
             FROM public."RepresentationNegotiation"
             WHERE "agreementId" = $1
               AND "termsVersion" = $2
             FOR UPDATE`,
            [agreement.id, currentVersion]
        );

        const proposal = proposalResult.rows[0];

        if (!proposal || proposal.status !== "PROPOSED") {
            await client.query("ROLLBACK");
            transactionStarted = false;
            return res.status(409).json({
                success: false,
                message: "This proposal is no longer awaiting a response.",
            });
        }

        if (proposal.proposerId === req.user.id) {
            await client.query("ROLLBACK");
            transactionStarted = false;
            return res.status(403).json({
                success: false,
                message: "You cannot respond to your own proposal.",
            });
        }

        const parties = await getAgreementParties(client, agreement.id);

        if (!parties) {
            await client.query("ROLLBACK");
            transactionStarted = false;
            return res.status(404).json({
                success: false,
                message: "Agreement parties could not be found.",
            });
        }

        if (action === "REJECT") {
            await client.query(
                `UPDATE public."RepresentationNegotiation"
                 SET
                    "status" = 'REJECTED',
                    "respondedAt" = NOW(),
                    "responseNote" = $2
                 WHERE "id" = $1`,
                [proposal.id, responseNote || null]
            );

            await client.query("COMMIT");
            transactionStarted = false;

            await notifyUser(proposal.proposerId, {
                type: "representation_negotiation",
                title: "Negotiation proposal rejected",
                message:
                    `Your proposal for "${parties.propertyTitle}" has been rejected. ` +
                    "The negotiation remains open, and you can submit another proposal.",
                href: AGREEMENT_HREF(agreement.id),
            });

            return res.status(200).json({
                success: true,
                message: "Proposal rejected. Negotiation remains open.",
                termsVersion: currentVersion,
                proposalStatus: "REJECTED",
                agreementStatus: "PENDING_ACCEPTANCE",
            });
        }

        // Record the responding party's acceptance of this version.
        if (party === "OWNER") {
            await client.query(
                `UPDATE public."RepresentationAgreement"
                 SET
                    "ownerAcceptedAt" = NOW(),
                    "ownerAcceptedVersion" = $2,
                    "updatedAt" = NOW()
                 WHERE "id" = $1`,
                [agreement.id, currentVersion]
            );
        } else {
            await client.query(
                `UPDATE public."RepresentationAgreement"
                 SET
                    "agentAcceptedAt" = NOW(),
                    "agentAcceptedVersion" = $2,
                    "updatedAt" = NOW()
                 WHERE "id" = $1`,
                [agreement.id, currentVersion]
            );
        }

        await client.query(
            `UPDATE public."RepresentationNegotiation"
             SET
                "status" = 'ACCEPTED',
                "respondedAt" = NOW(),
                "responseNote" = $2
             WHERE "id" = $1`,
            [proposal.id, responseNote || null]
        );

        const acceptedResult = await client.query(
            `SELECT
                "ownerAcceptedVersion",
                "agentAcceptedVersion"
             FROM public."RepresentationAgreement"
             WHERE "id" = $1`,
            [agreement.id]
        );

        const accepted = acceptedResult.rows[0];
        const ownerAccepted =
            Number(accepted.ownerAcceptedVersion) === currentVersion;
        const agentAccepted =
            Number(accepted.agentAcceptedVersion) === currentVersion;

        let activated = false;

        if (ownerAccepted && agentAccepted) {
            // Lock property before checking for other agreements.
            await client.query(
                `SELECT "id"
                 FROM public."Property"
                 WHERE "id" = $1
                 FOR UPDATE`,
                [agreement.propertyId]
            );

            const conflictResult = await client.query(
                `SELECT "id"
                 FROM public."RepresentationAgreement"
                 WHERE "propertyId" = $1
                   AND "id" <> $2
                   AND (
                        "status" = 'PENDING_ACCEPTANCE'
                        OR (
                            "status" = 'ACTIVE'
                            AND "revokedAt" IS NULL
                            AND ("endsAt" IS NULL OR "endsAt" > NOW())
                        )
                   )
                 LIMIT 1`,
                [agreement.propertyId, agreement.id]
            );

            if (conflictResult.rowCount > 0) {
                await client.query("ROLLBACK");
                transactionStarted = false;
                return res.status(409).json({
                    success: false,
                    message:
                        "Another representation agreement is already pending or active for this property. This agreement cannot be activated.",
                });
            }

            await client.query(
                `UPDATE public."RepresentationAgreement"
                 SET
                    "status" = 'ACTIVE',
                    "startsAt" = NOW(),
                    "endsAt" = NOW() + ("durationDays" * INTERVAL '1 day'),
                    "finalizedAt" = NOW(),
                    "activatedAt" = NOW(),
                    "updatedAt" = NOW()
                 WHERE "id" = $1`,
                [agreement.id]
            );

            activated = true;
        }

        await client.query("COMMIT");
        transactionStarted = false;

        if (activated) {
            await notifyMany([
                {
                    userId: parties.ownerId,
                    payload: {
                        type: "representation_activated",
                        title: "Representation agreement activated",
                        message:
                            `The agreement for "${parties.propertyTitle}" is now active.`,
                        href: AGREEMENT_HREF(agreement.id),
                    },
                },
                {
                    userId: parties.agentUserId,
                    payload: {
                        type: "representation_activated",
                        title: "Representation agreement activated",
                        message:
                            `Your authorization to market "${parties.propertyTitle}" is now active.`,
                        href: AGREEMENT_HREF(agreement.id),
                    },
                },
            ]);
        } else {
            // Notify the proposer that the other party accepted.
            await notifyUser(proposal.proposerId, {
                type: "representation_negotiation",
                title: "Negotiation proposal accepted",
                message:
                    `Your proposal for "${parties.propertyTitle}" has been accepted. ` +
                    "The agreement is waiting for final activation.",
                href: AGREEMENT_HREF(agreement.id),
            });
        }

        return res.status(200).json({
            success: true,
            message: activated
                ? "Both parties accepted. The agreement is now active."
                : "Proposal accepted. Waiting for the other party's acceptance.",
            agreementId: agreement.id,
            termsVersion: currentVersion,
            proposalStatus: "ACCEPTED",
            ownerAccepted,
            agentAccepted,
            status: activated ? "ACTIVE" : "PENDING_ACCEPTANCE",
        });
    } catch (error) {
        if (transactionStarted) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("Respond to negotiation proposal error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to respond to negotiation proposal.",
        });
    } finally {
        client.release();
    }
});

// ======================================================
// PATCH /api/representations/agreements/:id/accept
// Accept original agreement terms (version 1 only).
// Negotiated proposals must use /respond-proposal.
// ======================================================

router.patch("/agreements/:id/accept", async (req, res) => {
    const client = await pool.connect();
    let transactionStarted = false;

    try {
        const requestedVersion = Number(req.body.termsVersion);

        if (!Number.isInteger(requestedVersion) || requestedVersion < 1) {
            return res.status(400).json({
                success: false,
                message: "A valid termsVersion is required.",
            });
        }

        await client.query("BEGIN");
        transactionStarted = true;

        const partyResult = await getAgreementParty(
            client,
            req.params.id,
            req.user.id
        );

        if (partyResult.error) {
            await client.query("ROLLBACK");
            transactionStarted = false;
            return res.status(partyResult.status).json({
                success: false,
                message: partyResult.error,
            });
        }

        const { party } = partyResult;

        const lockResult = await client.query(
            `SELECT *
             FROM public."RepresentationAgreement"
             WHERE "id" = $1
             FOR UPDATE`,
            [req.params.id]
        );

        const agreement = lockResult.rows[0];

        if (!agreement) {
            await client.query("ROLLBACK");
            transactionStarted = false;
            return res.status(404).json({
                success: false,
                message: "Agreement not found.",
            });
        }

        if (
            agreement.status !== "PENDING_ACCEPTANCE" ||
            agreement.revokedAt
        ) {
            await client.query("ROLLBACK");
            transactionStarted = false;
            return res.status(409).json({
                success: false,
                message: "This agreement is not awaiting acceptance.",
            });
        }

        const currentVersion = Number(agreement.termsVersion);

        if (requestedVersion !== currentVersion) {
            await client.query("ROLLBACK");
            transactionStarted = false;
            return res.status(409).json({
                success: false,
                message:
                    "These terms have changed. Review and accept the latest version.",
                currentTermsVersion: currentVersion,
            });
        }

        // Version 2+ always represents a negotiation proposal and must be
        // accepted through respond-proposal so its history is updated too.
        if (currentVersion !== 1) {
            await client.query("ROLLBACK");
            transactionStarted = false;
            return res.status(409).json({
                success: false,
                message:
                    "This is a negotiated proposal. Use the respond-proposal endpoint to accept or reject it.",
            });
        }

        if (!agreement.durationDays || Number(agreement.durationDays) < 1) {
            await client.query("ROLLBACK");
            transactionStarted = false;
            return res.status(409).json({
                success: false,
                message:
                    "The agreement must have a valid duration before acceptance.",
            });
        }

        if (party === "OWNER") {
            await client.query(
                `UPDATE public."RepresentationAgreement"
                 SET
                    "ownerAcceptedAt" = NOW(),
                    "ownerAcceptedVersion" = $2,
                    "updatedAt" = NOW()
                 WHERE "id" = $1`,
                [agreement.id, currentVersion]
            );
        } else {
            await client.query(
                `UPDATE public."RepresentationAgreement"
                 SET
                    "agentAcceptedAt" = NOW(),
                    "agentAcceptedVersion" = $2,
                    "updatedAt" = NOW()
                 WHERE "id" = $1`,
                [agreement.id, currentVersion]
            );
        }

        const acceptedResult = await client.query(
            `SELECT
                "ownerAcceptedVersion",
                "agentAcceptedVersion"
             FROM public."RepresentationAgreement"
             WHERE "id" = $1`,
            [agreement.id]
        );

        const accepted = acceptedResult.rows[0];
        const ownerAccepted =
            Number(accepted.ownerAcceptedVersion) === currentVersion;
        const agentAccepted =
            Number(accepted.agentAcceptedVersion) === currentVersion;

        let activated = false;
        const parties = await getAgreementParties(client, agreement.id);

        if (ownerAccepted && agentAccepted) {
            await client.query(
                `SELECT "id"
                 FROM public."Property"
                 WHERE "id" = $1
                 FOR UPDATE`,
                [agreement.propertyId]
            );

            const conflictResult = await client.query(
                `SELECT "id"
                 FROM public."RepresentationAgreement"
                 WHERE "propertyId" = $1
                   AND "id" <> $2
                   AND (
                        "status" = 'PENDING_ACCEPTANCE'
                        OR (
                            "status" = 'ACTIVE'
                            AND "revokedAt" IS NULL
                            AND ("endsAt" IS NULL OR "endsAt" > NOW())
                        )
                   )
                 LIMIT 1`,
                [agreement.propertyId, agreement.id]
            );

            if (conflictResult.rowCount > 0) {
                await client.query("ROLLBACK");
                transactionStarted = false;
                return res.status(409).json({
                    success: false,
                    message:
                        "Another representation agreement is already pending or active for this property. This agreement cannot be activated.",
                });
            }

            await client.query(
                `UPDATE public."RepresentationAgreement"
                 SET
                    "status" = 'ACTIVE',
                    "startsAt" = NOW(),
                    "endsAt" = NOW() + ("durationDays" * INTERVAL '1 day'),
                    "finalizedAt" = NOW(),
                    "activatedAt" = NOW(),
                    "updatedAt" = NOW()
                 WHERE "id" = $1`,
                [agreement.id]
            );

            activated = true;
        }

        await client.query("COMMIT");
        transactionStarted = false;

        if (parties) {
            if (activated) {
                await notifyMany([
                    {
                        userId: parties.ownerId,
                        payload: {
                            type: "representation_activated",
                            title: "Representation agreement activated",
                            message:
                                `Your agreement for "${parties.propertyTitle}" is now active. ` +
                                "The agent is authorized to market the property under the agreed terms.",
                            href: AGREEMENT_HREF(agreement.id),
                        },
                    },
                    {
                        userId: parties.agentUserId,
                        payload: {
                            type: "representation_activated",
                            title: "Your representation is active",
                            message:
                                `Your agreement to market "${parties.propertyTitle}" is now active.`,
                            href: AGREEMENT_HREF(agreement.id),
                        },
                    },
                ]);
            } else {
                await notifyUser(
                    party === "OWNER"
                        ? parties.agentUserId
                        : parties.ownerId,
                    {
                        type: "representation_negotiation",
                        title: "Agreement terms accepted",
                        message:
                            `The other party has accepted the original terms for "${parties.propertyTitle}". ` +
                            "The agreement is waiting for your acceptance.",
                        href: AGREEMENT_HREF(agreement.id),
                    }
                );
            }
        }

        return res.status(200).json({
            success: true,
            message: activated
                ? "Both parties accepted. The agreement is now active."
                : "Your acceptance has been recorded. Waiting for the other party.",
            agreementId: agreement.id,
            acceptedVersion: currentVersion,
            ownerAccepted,
            agentAccepted,
            status: activated ? "ACTIVE" : "PENDING_ACCEPTANCE",
        });
    } catch (error) {
        if (transactionStarted) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("Agreement acceptance error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to accept agreement terms.",
        });
    } finally {
        client.release();
    }
});

// ======================================================
// PATCH /api/representations/agreements/:id/end-negotiation
// Permanently end negotiation. Individual proposal rejection
// does not end the overall negotiation.
// ======================================================

router.patch("/agreements/:id/end-negotiation", async (req, res) => {
    const client = await pool.connect();
    let transactionStarted = false;

    try {
        const reason =
            typeof req.body.reason === "string"
                ? req.body.reason.trim()
                : "";

        if (reason.length > 3000) {
            return res.status(400).json({
                success: false,
                message: "Reason cannot exceed 3000 characters.",
            });
        }

        await client.query("BEGIN");
        transactionStarted = true;

        const partyResult = await getAgreementParty(
            client,
            req.params.id,
            req.user.id
        );

        if (partyResult.error) {
            await client.query("ROLLBACK");
            transactionStarted = false;
            return res.status(partyResult.status).json({
                success: false,
                message: partyResult.error,
            });
        }

        const { agreement: initialAgreement, otherPartyId } = partyResult;

        const lockResult = await client.query(
            `SELECT *
             FROM public."RepresentationAgreement"
             WHERE "id" = $1
             FOR UPDATE`,
            [initialAgreement.id]
        );

        const agreement = lockResult.rows[0];

        if (!agreement) {
            await client.query("ROLLBACK");
            transactionStarted = false;
            return res.status(404).json({
                success: false,
                message: "Agreement not found.",
            });
        }

        if (
            agreement.status !== "PENDING_ACCEPTANCE" ||
            agreement.revokedAt
        ) {
            await client.query("ROLLBACK");
            transactionStarted = false;
            return res.status(409).json({
                success: false,
                message:
                    "Only a pending agreement negotiation can be ended.",
            });
        }

        await client.query(
            `UPDATE public."RepresentationAgreement"
             SET
                "status" = 'REJECTED',
                "updatedAt" = NOW()
             WHERE "id" = $1`,
            [agreement.id]
        );

        await client.query(
            `UPDATE public."RepresentationNegotiation"
             SET
                "status" = 'REJECTED',
                "respondedAt" = NOW(),
                "responseNote" = $2
             WHERE "agreementId" = $1
               AND "status" = 'PROPOSED'`,
            [
                agreement.id,
                reason || "Negotiation ended by a party.",
            ]
        );

        await client.query("COMMIT");
        transactionStarted = false;

        await notifyUser(otherPartyId, {
            type: "representation_negotiation_ended",
            title: "Representation negotiation ended",
            message:
                `The negotiation for "${initialAgreement.propertyTitle}" has been ended. ` +
                (reason ? `Reason: ${reason}` : ""),
            href: AGREEMENT_HREF(agreement.id),
        });

        return res.status(200).json({
            success: true,
            message: "Negotiation ended permanently.",
            agreementId: agreement.id,
            status: "REJECTED",
        });
    } catch (error) {
        if (transactionStarted) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("End representation negotiation error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to end negotiation.",
        });
    } finally {
        client.release();
    }
});

// ======================================================
// GET /api/representations/agreements/:id
// Retrieve agreement and negotiation history.
// ======================================================


// ======================================================
// PATCH /api/representations/agreements/:id/proposals/:proposalId/hide
// Hide a rejected or superseded proposal from this user's own history.
// ======================================================

router.patch(
    "/agreements/:id/proposals/:proposalId/hide",
    async (req, res) => {
        const client = await pool.connect();
        let transactionStarted = false;

        try {
            await client.query("BEGIN");
            transactionStarted = true;

            const partyResult = await getAgreementParty(
                client,
                req.params.id,
                req.user.id
            );

            if (partyResult.error) {
                await client.query("ROLLBACK");
                transactionStarted = false;

                return res.status(partyResult.status).json({
                    success: false,
                    message: partyResult.error,
                });
            }

            const proposalResult = await client.query(
                `SELECT
                    "id",
                    "status"
                 FROM public."RepresentationNegotiation"
                 WHERE "id" = $1
                   AND "agreementId" = $2
                 FOR UPDATE`,
                [req.params.proposalId, req.params.id]
            );

            if (!proposalResult.rows.length) {
                await client.query("ROLLBACK");
                transactionStarted = false;

                return res.status(404).json({
                    success: false,
                    message: "Negotiation proposal not found.",
                });
            }

            const proposal = proposalResult.rows[0];

            if (!["REJECTED", "SUPERSEDED"].includes(proposal.status)) {
                await client.query("ROLLBACK");
                transactionStarted = false;

                return res.status(409).json({
                    success: false,
                    message: "Only rejected or superseded proposals can be hidden.",
                });
            }

            await client.query(
                `UPDATE public."RepresentationNegotiation"
                 SET "hiddenByUserIds" =
                    CASE
                        WHEN $3 = ANY("hiddenByUserIds")
                            THEN "hiddenByUserIds"
                        ELSE array_append("hiddenByUserIds", $3)
                    END
                 WHERE "id" = $1
                   AND "agreementId" = $2`,
                [req.params.proposalId, req.params.id, req.user.id]
            );

            await client.query("COMMIT");
            transactionStarted = false;

            return res.status(200).json({
                success: true,
                message: "Proposal hidden from your history.",
            });
        } catch (error) {
            if (transactionStarted) {
                await client.query("ROLLBACK").catch(() => {});
            }

            console.error("Hide negotiation proposal error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to hide this proposal.",
            });
        } finally {
            client.release();
        }
    }
);
router.get("/agreements/:id", async (req, res) => {
    try {
        const partyResult = await getAgreementParty(
            pool,
            req.params.id,
            req.user.id
        );

        if (partyResult.error) {
            return res.status(partyResult.status).json({
                success: false,
                message: partyResult.error,
            });
        }

        const agreement = partyResult.agreement;

        const historyResult = await pool.query(
            `SELECT
                rn."id",
                rn."termsVersion",
                rn."proposerId",
                rn."commissionPercent",
                rn."commissionBasis",
                rn."durationDays",
                rn."exclusivity",
                rn."paymentCondition",
                rn."paymentNotes",
                rn."terms",
                rn."status",
                rn."createdAt",
                rn."respondedAt",
                rn."responseNote",
                u."name" AS "proposerName"
             FROM public."RepresentationNegotiation" rn
             INNER JOIN public."User" u
                ON u."id" = rn."proposerId"
             WHERE rn."agreementId" = $1
               AND NOT ($2 = ANY(rn."hiddenByUserIds"))
             ORDER BY rn."termsVersion" DESC, rn."createdAt" DESC`,
            [agreement.id, req.user.id]
        );

        return res.status(200).json({
            success: true,
            agreement,
            negotiationHistory: historyResult.rows,
        });
    } catch (error) {
        console.error("Get agreement error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to retrieve agreement.",
        });
    }
});

// ======================================================
// PATCH /api/representations/agreements/:id/revoke
// Owner revokes an active representation agreement.
// ======================================================

router.patch("/agreements/:id/revoke", async (req, res) => {
    const agreementId = req.params.id;
    const ownerUserId = req.user.id;

    const client = await pool.connect();
    let transactionStarted = false;

    try {
        await client.query("BEGIN");
        transactionStarted = true;

        const agreementResult = await client.query(
            `SELECT
                ra."id",
                ra."propertyId",
                ra."agentProfileId",
                ra."status",
                ra."revokedAt",
                p."ownerId",
                p."title" AS "propertyTitle",
                ap."userId" AS "agentUserId"
             FROM public."RepresentationAgreement" ra
             INNER JOIN public."Property" p
                ON p."id" = ra."propertyId"
             INNER JOIN public."AgentProfile" ap
                ON ap."id" = ra."agentProfileId"
             WHERE ra."id" = $1
             FOR UPDATE OF ra`,
            [agreementId]
        );

        if (!agreementResult.rows.length) {
            await client.query("ROLLBACK");
            transactionStarted = false;
            return res.status(404).json({
                success: false,
                message: "Representation agreement not found.",
            });
        }

        const agreement = agreementResult.rows[0];

        // Serialize changes to agreements belonging to this property.
        await client.query(
            `SELECT "id"
             FROM public."Property"
             WHERE "id" = $1
             FOR UPDATE`,
            [agreement.propertyId]
        );

        if (agreement.ownerId !== ownerUserId) {
            await client.query("ROLLBACK");
            transactionStarted = false;
            return res.status(403).json({
                success: false,
                message: "Only the property owner can revoke this agreement.",
            });
        }

        if (agreement.status !== "ACTIVE" || agreement.revokedAt) {
            await client.query("ROLLBACK");
            transactionStarted = false;
            return res.status(409).json({
                success: false,
                message:
                    "Only an active representation agreement can be revoked.",
            });
        }

        const updatedResult = await client.query(
            `UPDATE public."RepresentationAgreement"
             SET
                "status" = 'REVOKED',
                "revokedAt" = NOW(),
                "updatedAt" = NOW()
             WHERE "id" = $1
             RETURNING *`,
            [agreementId]
        );

        await client.query("COMMIT");
        transactionStarted = false;

        await notifyMany([
            {
                userId: agreement.ownerId,
                payload: {
                    type: "representation_revoked",
                    title: "Representation agreement revoked",
                    message:
                        `You have revoked the representation agreement for "${agreement.propertyTitle}". ` +
                        "The agent's marketing authorization has ended.",
                    href: AGREEMENT_HREF(agreementId),
                },
            },
            {
                userId: agreement.agentUserId,
                payload: {
                    type: "representation_revoked",
                    title: "Representation agreement revoked",
                    message:
                        `The owner has revoked your authorization to market "${agreement.propertyTitle}".`,
                    href: AGREEMENT_HREF(agreementId),
                },
            },
        ]);

        return res.status(200).json({
            success: true,
            message: "Representation agreement revoked successfully.",
            agreement: updatedResult.rows[0],
        });
    } catch (error) {
        if (transactionStarted) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("Revoke representation agreement error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to revoke representation agreement.",
        });
    } finally {
        client.release();
    }
});

module.exports = router;
