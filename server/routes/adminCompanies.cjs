const express = require("express");
const path = require("path");
const fs = require("fs");

const pool = require("../db/pool.cjs");
const requireAdmin = require("../middleware/requireAdmin.cjs");

const router = express.Router();

router.use(requireAdmin);

const uploadRoot = path.resolve(
  __dirname,
  "../private-uploads/companies"
);

const allowedStatuses = [
  "PENDING_REVIEW",
  "APPROVED",
  "REJECTED",
  "SUSPENDED",
];

const allowedDocumentTypes = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
]);

function isValidId(value) {
  return (
    typeof value === "string" &&
    value.length >= 10 &&
    value.length <= 100 &&
    /^[a-zA-Z0-9_-]+$/.test(value)
  );
}

function sendError(res, status, message) {
  return res.status(status).json({
    success: false,
    message,
  });
}

/**
 * GET /api/admin/companies
 * List companies for administrator review.
 *
 * Query:
 * status=PENDING_REVIEW|APPROVED|REJECTED|SUSPENDED|ALL
 * search=company name, email, registration number
 * page=1
 * limit=25
 */
router.get("/", async (req, res) => {
  try {
    const requestedStatus = String(
      req.query.status || "PENDING_REVIEW"
    ).trim().toUpperCase();

    const search = String(req.query.search || "").trim();

    const page = Math.max(
      1,
      Math.min(100000, Number.parseInt(req.query.page, 10) || 1)
    );

    const limit = Math.max(
      1,
      Math.min(100, Number.parseInt(req.query.limit, 10) || 25)
    );

    if (
      requestedStatus !== "ALL" &&
      !allowedStatuses.includes(requestedStatus)
    ) {
      return sendError(res, 400, "Invalid company status.");
    }

    if (search.length > 150) {
      return sendError(res, 400, "Search text is too long.");
    }

    const offset = (page - 1) * limit;

    const result = await pool.query(
      `
      SELECT
        c.id,
        c.name,
        c.slug,
        c."registrationNumber",
        c.email,
        c.phone,
        c.city,
        c.state,
        c.country,
        c.status::text AS status,
        c."submittedAt",
        c."reviewedAt",
        c."suspendedAt",
        creator.id AS "creatorId",
        creator.name AS "creatorName",
        creator.email AS "creatorEmail",
        (
          SELECT COUNT(*)::int
          FROM "CompanyDocument" d
          WHERE d."companyId" = c.id
        ) AS "documentCount",
        (
          SELECT COUNT(*)::int
          FROM "CompanyMember" m
          WHERE m."companyId" = c.id
        ) AS "memberCount"
      FROM "Company" c
      INNER JOIN "User" creator
        ON creator.id = c."createdById"
      WHERE
        ($1 = 'ALL' OR c.status::text = $1)
        AND (
          $2 = ''
          OR c.name ILIKE '%' || $2 || '%'
          OR COALESCE(c.email, '') ILIKE '%' || $2 || '%'
          OR COALESCE(c."registrationNumber", '') ILIKE '%' || $2 || '%'
          OR creator.name ILIKE '%' || $2 || '%'
          OR creator.email ILIKE '%' || $2 || '%'
        )
      ORDER BY c."submittedAt" DESC
      LIMIT $3
      OFFSET $4
      `,
      [requestedStatus, search, limit, offset]
    );

    const countResult = await pool.query(
      `
      SELECT COUNT(*)::int AS total
      FROM "Company" c
      INNER JOIN "User" creator
        ON creator.id = c."createdById"
      WHERE
        ($1 = 'ALL' OR c.status::text = $1)
        AND (
          $2 = ''
          OR c.name ILIKE '%' || $2 || '%'
          OR COALESCE(c.email, '') ILIKE '%' || $2 || '%'
          OR COALESCE(c."registrationNumber", '') ILIKE '%' || $2 || '%'
          OR creator.name ILIKE '%' || $2 || '%'
          OR creator.email ILIKE '%' || $2 || '%'
        )
      `,
      [requestedStatus, search]
    );

    return res.json({
      success: true,
      companies: result.rows,
      pagination: {
        page,
        limit,
        total: countResult.rows[0].total,
        totalPages: Math.ceil(countResult.rows[0].total / limit),
      },
    });
  } catch (error) {
    console.error("Fetch admin companies error:", error);

    return sendError(
      res,
      500,
      "Unable to load companies for review."
    );
  }
});

/**
 * GET /api/admin/companies/:id
 * Fetch company details, members and document metadata.
 */
const storefrontReviewStatuses = [
  "PENDING_REVIEW",
  "APPROVED",
  "CHANGES_REQUESTED",
  "REJECTED",
];

// GET /api/admin/companies/storefronts?status=PENDING_REVIEW
router.get("/storefronts", async (req, res) => {
  try {
    const status = String(
      req.query.status || "PENDING_REVIEW"
    ).trim().toUpperCase();

    const page = Math.max(
      1,
      Math.min(100000, Number.parseInt(req.query.page, 10) || 1)
    );

    const limit = Math.max(
      1,
      Math.min(100, Number.parseInt(req.query.limit, 10) || 25)
    );

    if (
      status !== "ALL" &&
      !storefrontReviewStatuses.includes(status)
    ) {
      return sendError(res, 400, "Invalid storefront review status.");
    }

    const offset = (page - 1) * limit;

    const result = await pool.query(
      `
      SELECT
        v.id AS "versionId",
        v.version,
        v.status::text AS status,
        v."submittedAt",
        v."reviewedAt",
        v."reviewNote",
        c.id AS "companyId",
        c.name AS "companyName",
        c.slug AS "companySlug",
        c.status::text AS "companyStatus",
        c.email AS "companyEmail",
        s.id AS "storefrontId"
      FROM "CompanyStorefrontVersion" v
      INNER JOIN "CompanyStorefront" s
        ON s.id = v."storefrontId"
      INNER JOIN "Company" c
        ON c.id = s."companyId"
      WHERE ($1 = 'ALL' OR v.status::text = $1)
      ORDER BY v."submittedAt" DESC, v.version DESC
      LIMIT $2 OFFSET $3
      `,
      [status, limit, offset]
    );

    const countResult = await pool.query(
      `
      SELECT COUNT(*)::int AS total
      FROM "CompanyStorefrontVersion" v
      INNER JOIN "CompanyStorefront" s
        ON s.id = v."storefrontId"
      WHERE ($1 = 'ALL' OR v.status::text = $1)
      `,
      [status]
    );

    const total = countResult.rows[0]?.total || 0;

    return res.json({
      success: true,
      submissions: result.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Admin storefront queue error:", error);
    return sendError(
      res,
      500,
      "Unable to load company storefront submissions."
    );
  }
});

// GET /api/admin/companies/:id/storefronts/:versionId

router.get("/:id", async (req, res) => {
  const { id } = req.params;

  if (!isValidId(id)) {
    return sendError(res, 400, "Invalid company ID.");
  }

  try {
    const companyResult = await pool.query(
      `
      SELECT
        c.*,
        c.status::text AS status,
        creator.id AS "creatorId",
        creator.name AS "creatorName",
        creator.email AS "creatorEmail",
        creator.role::text AS "creatorRole",
        reviewer.name AS "reviewerName",
        reviewer.email AS "reviewerEmail"
      FROM "Company" c
      INNER JOIN "User" creator
        ON creator.id = c."createdById"
      LEFT JOIN "User" reviewer
        ON reviewer.id = c."reviewedById"
      WHERE c.id = $1
      LIMIT 1
      `,
      [id]
    );

    if (!companyResult.rows.length) {
      return sendError(res, 404, "Company not found.");
    }

    const [documentsResult, membersResult] = await Promise.all([
      pool.query(
        `
        SELECT
          d.id,
          d.type::text AS type,
          d."originalFileName",
          d."mimeType",
          d."fileSize",
          d."uploadedById",
          uploader.name AS "uploaderName",
          d."reviewedById",
          d."reviewedAt",
          d."reviewNote",
          d."createdAt"
        FROM "CompanyDocument" d
        LEFT JOIN "User" uploader
          ON uploader.id = d."uploadedById"
        WHERE d."companyId" = $1
        ORDER BY d."createdAt" ASC
        `,
        [id]
      ),

      pool.query(
        `
        SELECT
          m.id,
          m.role::text AS role,
          m."createdAt",
          u.id AS "userId",
          u.name,
          u.email,
          u.role::text AS "accountRole"
        FROM "CompanyMember" m
        INNER JOIN "User" u
          ON u.id = m."userId"
        WHERE m."companyId" = $1
        ORDER BY
          CASE m.role
            WHEN 'OWNER' THEN 1
            WHEN 'ADMIN' THEN 2
            ELSE 3
          END,
          m."createdAt" ASC
        `,
        [id]
      ),
    ]);

    return res.json({
      success: true,
      company: companyResult.rows[0],
      documents: documentsResult.rows,
      members: membersResult.rows,
    });
  } catch (error) {
    console.error("Fetch admin company details error:", error);

    return sendError(
      res,
      500,
      "Unable to load company details."
    );
  }
});

/**
 * GET /api/admin/companies/:id/documents/:documentId
 * Securely view a private company document.
 */
router.get(
  "/:id/documents/:documentId",
  async (req, res) => {
    const { id, documentId } = req.params;

    if (!isValidId(id) || !isValidId(documentId)) {
      return sendError(res, 400, "Invalid company or document ID.");
    }

    try {
      const result = await pool.query(
        `
        SELECT
          "filePath",
          "mimeType",
          "originalFileName"
        FROM "CompanyDocument"
        WHERE id = $1
          AND "companyId" = $2
        LIMIT 1
        `,
        [documentId, id]
      );

      if (!result.rows.length) {
        return sendError(res, 404, "Company document not found.");
      }

      const document = result.rows[0];

      if (!allowedDocumentTypes.has(document.mimeType)) {
        return sendError(res, 415, "Unsupported document format.");
      }

      const absolutePath = path.resolve(
        __dirname,
        "..",
        document.filePath
      );

      const relativePath = path.relative(
        uploadRoot,
        absolutePath
      );

      if (
        !relativePath ||
        relativePath.startsWith("..") ||
        path.isAbsolute(relativePath)
      ) {
        return sendError(res, 403, "Invalid document path.");
      }

      if (!fs.existsSync(absolutePath)) {
        return sendError(res, 404, "Company document file is missing.");
      }

      const extension = path.extname(absolutePath).toLowerCase();

      const expectedExtensions = {
        "application/pdf": [".pdf"],
        "image/jpeg": [".jpg", ".jpeg"],
        "image/png": [".png"],
      };

      if (
        !expectedExtensions[document.mimeType].includes(extension)
      ) {
        return sendError(res, 415, "Document extension does not match its file type.");
      }

      res.setHeader("Content-Type", document.mimeType);
      res.setHeader("Content-Disposition", "inline");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Cache-Control", "private, no-store");

      return res.sendFile(absolutePath);
    } catch (error) {
      console.error("View private company document error:", error);

      return sendError(
        res,
        500,
        "Unable to open company document."
      );
    }
  }
);

/**
 * PATCH /api/admin/companies/:id/review
 *
 * Body:
 * { "decision": "APPROVED" }
 * { "decision": "REJECTED", "rejectionReason": "Reason..." }
 */
router.patch("/:id/review", async (req, res) => {
  const { id } = req.params;

  const decision = String(
    req.body?.decision || ""
  ).trim().toUpperCase();

  const rejectionReason =
    typeof req.body?.rejectionReason === "string"
      ? req.body.rejectionReason.trim()
      : "";

  if (!isValidId(id)) {
    return sendError(res, 400, "Invalid company ID.");
  }

  if (!["APPROVED", "REJECTED"].includes(decision)) {
    return sendError(
      res,
      400,
      "Decision must be APPROVED or REJECTED."
    );
  }

  if (decision === "REJECTED" && !rejectionReason) {
    return sendError(
      res,
      400,
      "Please provide a reason for rejecting this company."
    );
  }

  if (rejectionReason.length > 5000) {
    return sendError(
      res,
      400,
      "Rejection reason must not exceed 5,000 characters."
    );
  }

  let client;
  let transactionStarted = false;

  try {
    client = await pool.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    const companyResult = await client.query(
      `
      SELECT id, status::text AS status
      FROM "Company"
      WHERE id = $1
      FOR UPDATE
      `,
      [id]
    );

    if (!companyResult.rows.length) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return sendError(res, 404, "Company not found.");
    }

    if (companyResult.rows[0].status !== "PENDING_REVIEW") {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return sendError(
        res,
        409,
        "This company is no longer awaiting review."
      );
    }

    const updated = await client.query(
      `
      UPDATE "Company"
      SET
        status = $1::"CompanyStatus",
        "rejectionReason" = $2,
        "reviewedById" = $3,
        "reviewedAt" = NOW(),
        "suspendedAt" = NULL,
        "updatedAt" = NOW()
      WHERE id = $4
        AND status = 'PENDING_REVIEW'
      RETURNING
        id,
        name,
        slug,
        status::text AS status,
        "rejectionReason",
        "reviewedById",
        "reviewedAt"
      `,
      [
        decision,
        decision === "REJECTED" ? rejectionReason : null,
        req.adminUser.id,
        id,
      ]
    );

    if (!updated.rowCount) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return sendError(res, 409, "The company has already been reviewed.");
    }

    await client.query("COMMIT");
    transactionStarted = false;

    return res.json({
      success: true,
      message:
        decision === "APPROVED"
          ? "Company approved successfully."
          : "Company rejected successfully.",
      company: updated.rows[0],
    });
  } catch (error) {
    if (client && transactionStarted) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error("Company review decision error:", error);

    return sendError(
      res,
      500,
      "Unable to process this company review."
    );
  } finally {
    if (client) client.release();
  }
});

/**
 * PATCH /api/admin/companies/:id/status
 *
 * Body:
 * { "action": "SUSPEND" }
 * { "action": "REINSTATE" }
 *
 * Suspension is allowed only for APPROVED companies.
 * Reinstatement is allowed only for SUSPENDED companies.
 */
router.patch("/:id/status", async (req, res) => {
  const { id } = req.params;

  const action = String(
    req.body?.action || ""
  ).trim().toUpperCase();

  if (!isValidId(id)) {
    return sendError(res, 400, "Invalid company ID.");
  }

  if (!["SUSPEND", "REINSTATE"].includes(action)) {
    return sendError(
      res,
      400,
      "Action must be SUSPEND or REINSTATE."
    );
  }

  const expectedStatus =
    action === "SUSPEND" ? "APPROVED" : "SUSPENDED";

  const nextStatus =
    action === "SUSPEND" ? "SUSPENDED" : "APPROVED";

  let client;
  let transactionStarted = false;

  try {
    client = await pool.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    const current = await client.query(
      `
      SELECT id, status::text AS status
      FROM "Company"
      WHERE id = $1
      FOR UPDATE
      `,
      [id]
    );

    if (!current.rows.length) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return sendError(res, 404, "Company not found.");
    }

    if (current.rows[0].status !== expectedStatus) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return sendError(
        res,
        409,
        action === "SUSPEND"
          ? "Only approved companies can be suspended."
          : "Only suspended companies can be reinstated."
      );
    }

    const updated = await client.query(
      `
      UPDATE "Company"
      SET
        status = $1::"CompanyStatus",
        "suspendedAt" = $2,
        "reviewedById" = $3,
        "reviewedAt" = NOW(),
        "updatedAt" = NOW()
      WHERE id = $4
      RETURNING
        id,
        name,
        slug,
        status::text AS status,
        "suspendedAt",
        "reviewedById",
        "reviewedAt"
      `,
      [
        nextStatus,
        action === "SUSPEND" ? new Date() : null,
        req.adminUser.id,
        id,
      ]
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return res.json({
      success: true,
      message:
        action === "SUSPEND"
          ? "Company suspended successfully."
          : "Company reinstated successfully.",
      company: updated.rows[0],
    });
  } catch (error) {
    if (client && transactionStarted) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error("Company status update error:", error);

    return sendError(
      res,
      500,
      "Unable to update company status."
    );
  } finally {
    if (client) client.release();
  }
});


// ============================================================
// ADMIN COMPANY STOREFRONT REVIEW ENDPOINTS
// ============================================================

router.get("/:id/storefronts/:versionId", async (req, res) => {
  const { id, versionId } = req.params;

  if (!isValidId(id) || !isValidId(versionId)) {
    return sendError(res, 400, "Invalid company or storefront version ID.");
  }

  try {
    const result = await pool.query(
      `
      SELECT
        v.id AS "versionId",
        v.version,
        v.content,
        v.status::text AS status,
        v."submittedById",
        v."reviewedById",
        v."submittedAt",
        v."reviewedAt",
        v."reviewNote",
        s.id AS "storefrontId",
        c.id AS "companyId",
        c.name AS "companyName",
        c.slug AS "companySlug",
        c.status::text AS "companyStatus",
        c.email AS "companyEmail",
        c.phone AS "companyPhone",
        c.website AS "companyWebsite"
      FROM "CompanyStorefrontVersion" v
      INNER JOIN "CompanyStorefront" s
        ON s.id = v."storefrontId"
      INNER JOIN "Company" c
        ON c.id = s."companyId"
      WHERE c.id = $1
        AND v.id = $2
      LIMIT 1
      `,
      [id, versionId]
    );

    if (!result.rows.length) {
      return sendError(res, 404, "Storefront submission not found.");
    }

    return res.json({
      success: true,
      submission: result.rows[0],
    });
  } catch (error) {
    console.error("Admin storefront detail error:", error);
    return sendError(
      res,
      500,
      "Unable to load storefront submission."
    );
  }
});

// PATCH /api/admin/companies/:id/storefronts/:versionId/review
//
// Body:
// { "decision": "APPROVED" }
// { "decision": "CHANGES_REQUESTED", "reviewNote": "..." }
// { "decision": "REJECTED", "reviewNote": "..." }

router.patch(
  "/:id/storefronts/:versionId/review",
  async (req, res) => {
    const { id, versionId } = req.params;

    const decision = String(
      req.body?.decision || ""
    ).trim().toUpperCase();

    const reviewNote =
      typeof req.body?.reviewNote === "string"
        ? req.body.reviewNote.trim()
        : "";

    if (!isValidId(id) || !isValidId(versionId)) {
      return sendError(res, 400, "Invalid company or storefront version ID.");
    }

    if (
      !["APPROVED", "CHANGES_REQUESTED", "REJECTED"].includes(decision)
    ) {
      return sendError(
        res,
        400,
        "Decision must be APPROVED, CHANGES_REQUESTED, or REJECTED."
      );
    }

    if (
      decision !== "APPROVED" &&
      !reviewNote
    ) {
      return sendError(
        res,
        400,
        "Please provide feedback for this decision."
      );
    }

    if (reviewNote.length > 5000) {
      return sendError(
        res,
        400,
        "Review feedback must not exceed 5,000 characters."
      );
    }

    let client;
    let transactionStarted = false;

    try {
      client = await pool.connect();

      await client.query("BEGIN");
      transactionStarted = true;

      const companyResult = await client.query(
        `
        SELECT id, status::text AS status
        FROM "Company"
        WHERE id = $1
        FOR UPDATE
        `,
        [id]
      );

      if (!companyResult.rows.length) {
        await client.query("ROLLBACK");
        transactionStarted = false;
        return sendError(res, 404, "Company not found.");
      }

      const storefrontResult = await client.query(
        `
        SELECT id
        FROM "CompanyStorefront"
        WHERE "companyId" = $1
        FOR UPDATE
        `,
        [id]
      );

      if (!storefrontResult.rows.length) {
        await client.query("ROLLBACK");
        transactionStarted = false;
        return sendError(res, 404, "Company storefront not found.");
      }

      const storefrontId = storefrontResult.rows[0].id;

      const versionResult = await client.query(
        `
        SELECT id, version, status::text AS status
        FROM "CompanyStorefrontVersion"
        WHERE id = $1
          AND "storefrontId" = $2
        FOR UPDATE
        `,
        [versionId, storefrontId]
      );

      if (!versionResult.rows.length) {
        await client.query("ROLLBACK");
        transactionStarted = false;
        return sendError(res, 404, "Storefront submission not found.");
      }

      if (versionResult.rows[0].status !== "PENDING_REVIEW") {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return sendError(
          res,
          409,
          "This storefront submission has already been reviewed."
        );
      }

      if (
        decision === "APPROVED" &&
        companyResult.rows[0].status !== "APPROVED"
      ) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return sendError(
          res,
          409,
          "Only approved companies can publish a storefront."
        );
      }

      const updated = await client.query(
        `
        UPDATE "CompanyStorefrontVersion"
        SET
          status = $1::"CompanyStorefrontReviewStatus",
          "reviewedById" = $2,
          "reviewedAt" = NOW(),
          "reviewNote" = $3
        WHERE id = $4
          AND "storefrontId" = $5
          AND status = 'PENDING_REVIEW'
        RETURNING
          id,
          version,
          status::text AS status,
          "reviewedById",
          "reviewedAt",
          "reviewNote"
        `,
        [
          decision,
          req.adminUser.id,
          reviewNote || null,
          versionId,
          storefrontId,
        ]
      );

      if (!updated.rows.length) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return sendError(
          res,
          409,
          "The storefront submission could not be reviewed."
        );
      }

      await client.query("COMMIT");
      transactionStarted = false;

      return res.json({
        success: true,
        message:
          decision === "APPROVED"
            ? "Company storefront approved successfully."
            : decision === "CHANGES_REQUESTED"
              ? "Changes requested successfully."
              : "Company storefront submission rejected.",
        submission: updated.rows[0],
      });
    } catch (error) {
      if (client && transactionStarted) {
        await client.query("ROLLBACK").catch(() => {});
      }

      console.error("Admin storefront review error:", error);

      return sendError(
        res,
        500,
        "Unable to review company storefront submission."
      );
    } finally {
      if (client) client.release();
    }
  }
);

module.exports = router;
