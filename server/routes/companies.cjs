const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const pool = require("../db/pool.cjs");
const requireUserAuth = require("../middleware/requireUserAuth.cjs");
const cloudinary = require('../config/cloudinary.cjs');
const { getWatermarkedUrl } = require("../utils/propertyWatermark.cjs");

const router = express.Router();

const uploadDirectory = path.join(
  __dirname,
  "../private-uploads/companies"
);

fs.mkdirSync(uploadDirectory, { recursive: true });

const allowedDocumentTypes = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
]);

const allowedLogoTypes = new Set([
  "image/jpeg",
  "image/png",
]);

const extensionByMime = {
  "application/pdf": ".pdf",
  "image/jpeg": ".jpg",
  "image/png": ".png",
};

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, uploadDirectory);
  },

  filename: (_req, file, callback) => {
    const extension = extensionByMime[file.mimetype];

    callback(null, `${crypto.randomUUID()}${extension}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 7,
    fields: 12,
    fieldSize: 10 * 1024,
  },
  fileFilter: (_req, file, callback) => {
    const isLogo = file.fieldname === "logo";

    const allowedTypes = isLogo
      ? allowedLogoTypes
      : allowedDocumentTypes;

    if (!allowedTypes.has(file.mimetype)) {
      return callback(
        new Error(
          isLogo
            ? "Company logos must be JPG or PNG images."
            : "Documents must be PDF, JPG, or PNG files."
        )
      );
    }

    callback(null, true);
  },
});

function clean(value) {
  return typeof value === "string" ? value.trim() : "";
}

function removeUploadedFiles(files) {
  for (const file of files || []) {
    if (file?.path) {
      fs.unlink(file.path, () => {});
    }
  }
}

function getUploadedFiles(req) {
  return Object.values(req.files || {}).flat();
}

function hasValidFileSignature(file) {
  const descriptor = fs.openSync(file.path, "r");

  try {
    const buffer = Buffer.alloc(8);
    const bytesRead = fs.readSync(descriptor, buffer, 0, 8, 0);
    const header = buffer.subarray(0, bytesRead);

    if (file.mimetype === "application/pdf") {
      return header.subarray(0, 5).toString() === "%PDF-";
    }

    if (file.mimetype === "image/png") {
      return (
        header.length >= 8 &&
        header.subarray(0, 8).equals(
          Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
        )
      );
    }

    if (file.mimetype === "image/jpeg") {
      return (
        header.length >= 3 &&
        header[0] === 0xff &&
        header[1] === 0xd8 &&
        header[2] === 0xff
      );
    }

    return false;
  } finally {
    fs.closeSync(descriptor);
  }
}

function makeSlug(value) {
  const slug = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 160);

  return slug || "company";
}

function privateRelativePath(file) {
  return path
    .relative(path.join(__dirname, ".."), file.path)
    .split(path.sep)
    .join("/");
}

function parseCompanyFields(body) {
  return {
    name: clean(body.name),
    registrationNumber: clean(body.registrationNumber),
    email: clean(body.email).toLowerCase(),
    phone: clean(body.phone),
    website: clean(body.website),
    address: clean(body.address),
    city: clean(body.city),
    state: clean(body.state),
    country: clean(body.country) || "Nigeria",
    description: clean(body.description),
  };
}

function validateCompanyFields(values) {
  if (!values.name || !values.address) {
    return "Company name and address are required.";
  }

  if (values.name.length > 150) {
    return "Company name must not exceed 150 characters.";
  }

  if (values.registrationNumber.length > 100) {
    return "Registration number must not exceed 100 characters.";
  }

  if (values.email.length > 254 || values.phone.length > 50) {
    return "Email or phone number exceeds the allowed length.";
  }

  if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    return "Enter a valid company email address.";
  }

  if (values.website) {
    if (values.website.length > 255) {
      return "Website address must not exceed 255 characters.";
    }

    try {
      const websiteUrl = new URL(values.website);

      if (
        !["http:", "https:"].includes(websiteUrl.protocol) ||
        !websiteUrl.hostname ||
        websiteUrl.username ||
        websiteUrl.password
      ) {
        return "Enter a valid company website beginning with https:// or http://.";
      }
    } catch {
      return "Enter a valid company website beginning with https:// or http://.";
    }
  }

  if (values.address.length > 2000) {
    return "Company address is too long.";
  }

  if (
    values.city.length > 100 ||
    values.state.length > 100 ||
    values.country.length > 100
  ) {
    return "One or more location fields exceed the allowed length.";
  }

  if (values.description.length > 5000) {
    return "Company description must not exceed 5,000 characters.";
  }

  return null;
}

/**
 * POST /api/companies
 *
 * Creates a company and its OWNER membership.
 * Any authenticated account may register a company.
 *
 * Multipart fields:
 * - name
 * - address
 * - registrationNumber (optional)
 * - email (optional)
 * - phone (optional)
 * - website (optional)
 * - city (optional)
 * - state (optional)
 * - country (optional)
 * - description (optional)
 *
 * Files:
 * - logo (optional, one JPG/PNG)
 * - registrationCertificate (required, one PDF/JPG/PNG)
 * - supportingProof (optional, up to five PDF/JPG/PNG files)
 */
router.post(
  "/",
  requireUserAuth,
  (req, res) => {
    upload.fields([
      { name: "logo", maxCount: 1 },
      { name: "registrationCertificate", maxCount: 1 },
      { name: "supportingProof", maxCount: 5 },
    ])(req, res, async (uploadError) => {
      if (uploadError) {
        removeUploadedFiles(getUploadedFiles(req));

        const isLimitError = uploadError instanceof multer.MulterError;

        return res.status(isLimitError ? 400 : 415).json({
          success: false,
          message: uploadError.message || "Unable to upload company files.",
        });
      }

      const uploadedFiles = getUploadedFiles(req);
      let client;
      let transactionStarted = false;
      let committed = false;

      try {
        const values = parseCompanyFields(req.body);
        const validationError = validateCompanyFields(values);

        if (validationError) {
          removeUploadedFiles(uploadedFiles);

          return res.status(400).json({
            success: false,
            message: validationError,
          });
        }

        const certificate = req.files?.registrationCertificate?.[0];

        if (!certificate) {
          removeUploadedFiles(uploadedFiles);

          return res.status(400).json({
            success: false,
            message: "Upload your company registration certificate.",
          });
        }

        for (const file of uploadedFiles) {
          if (
            file.fieldname === "logo" &&
            file.size > 3 * 1024 * 1024
          ) {
            removeUploadedFiles(uploadedFiles);

            return res.status(400).json({
              success: false,
              message: "Company logo must not exceed 3 MB.",
            });
          }

          if (!hasValidFileSignature(file)) {
            removeUploadedFiles(uploadedFiles);

            return res.status(415).json({
              success: false,
              message: `The uploaded file "${file.originalname}" does not match its declared file type.`,
            });
          }
        }

        client = await pool.connect();
        await client.query("BEGIN");
        transactionStarted = true;

        const baseSlug = makeSlug(values.name);

        // Serialize slug allocation for companies with the same base slug.
        await client.query(
          "SELECT pg_advisory_xact_lock(hashtext($1))",
          [baseSlug]
        );

        let slug = baseSlug;
        let suffix = 1;

        while (true) {
          const existing = await client.query(
            `SELECT 1 FROM "Company" WHERE slug = $1 LIMIT 1`,
            [slug]
          );

          if (existing.rows.length === 0) break;

          suffix += 1;
          slug = `${baseSlug}-${suffix}`;
        }

        const logo = req.files?.logo?.[0] || null;

        const companyResult = await client.query(
          `
          INSERT INTO "Company" (
            "id",
            name,
            slug,
            "registrationNumber",
            email,
            phone,
            website,
            address,
            city,
            state,
            country,
            description,
            "logoPath",
            "createdById",
            "updatedAt"
          )
          VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14,
            CURRENT_TIMESTAMP
          )
          RETURNING
            id,
            name,
            slug,
            status,
            "createdAt"
          `,
          [
            crypto.randomUUID(),
            values.name,
            slug,
            values.registrationNumber || null,
            values.email || null,
            values.phone || null,
            values.website || null,
            values.address,
            values.city || null,
            values.state || null,
            values.country,
            values.description,
            logo ? privateRelativePath(logo) : null,
            req.user.id,
          ]
        );

        const company = companyResult.rows[0];

        await client.query(
          `
          INSERT INTO "CompanyMember" (
            "id",
            "companyId",
            "userId",
            role,
            "updatedAt"
          )
          VALUES ($1, $2, $3, 'OWNER', CURRENT_TIMESTAMP)
          `,
          [crypto.randomUUID(), company.id, req.user.id]
        );

        for (const file of uploadedFiles) {
          if (file.fieldname === "logo") continue;

          const documentType =
            file.fieldname === "registrationCertificate"
              ? "REGISTRATION_CERTIFICATE"
              : "SUPPORTING_PROOF";

          await client.query(
            `
            INSERT INTO "CompanyDocument" (
              "id",
              "companyId",
              type,
              "filePath",
              "originalFileName",
              "mimeType",
              "fileSize",
              "uploadedById"
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            `,
            [
              crypto.randomUUID(),
              company.id,
              documentType,
              privateRelativePath(file),
              path.basename(file.originalname).slice(0, 255),
              file.mimetype,
              file.size,
              req.user.id,
            ]
          );
        }

        await client.query("COMMIT");
        committed = true;

        return res.status(201).json({
          success: true,
          message:
            "Your company has been submitted for administrator review.",
          company,
        });
      } catch (error) {
        if (transactionStarted && !committed && client) {
          await client.query("ROLLBACK").catch(() => {});
        }

        console.error("Company registration failed:", error);

        if (!committed) {
          removeUploadedFiles(uploadedFiles);
        }

        if (error.code === "23505") {
          return res.status(409).json({
            success: false,
            message:
              "A company with these details may already exist. Please try again.",
          });
        }

        return res.status(500).json({
          success: false,
          message: "Unable to register your company. Please try again.",
        });
      } finally {
        if (client) client.release();
      }
    });
  }
);

/**
 * POST /api/companies/:companyId/property-authorizations
 *
 * An approved company owner who is also the agent on an active
 * representation agreement can request company-specific permission.
 * The property owner must approve before marketing can begin.
 */
router.post(
  "/:companyId/property-authorizations",
  requireUserAuth,
  async (req, res) => {
    const companyId = clean(req.params.companyId);
    const propertyId = clean(req.body?.propertyId);
    const agreementId = clean(req.body?.representationAgreementId);

    if (!companyId || !propertyId || !agreementId) {
      return res.status(400).json({
        success: false,
        message: "Company, property, and representation agreement are required.",
      });
    }

    let client;
    let transactionStarted = false;
    let committed = false;

    try {
      client = await pool.connect();
      await client.query("BEGIN");
      transactionStarted = true;

      const eligibility = await client.query(
        `
        SELECT
          c.id AS "companyId",
          c.name AS "companyName",
          c.status AS "companyStatus",
          p.id AS "propertyId",
          p.title AS "propertyTitle",
          p."ownerId",
          cm.role AS "membershipRole",
          ap.id AS "agentProfileId",
          ap."verificationStatus",
          ap."isVerified",
          ra.id AS "agreementId",
          ra.status AS "agreementStatus",
          ra."termsVersion",
          ra."ownerAcceptedVersion",
          ra."agentAcceptedVersion",
          ra."startsAt",
          ra."endsAt",
          ra."revokedAt",
          ra."activatedAt"
        FROM public."Company" c
        INNER JOIN public."CompanyMember" cm
          ON cm."companyId" = c.id
         AND cm."userId" = $4
        INNER JOIN public."Property" p
          ON p.id = $2
        INNER JOIN public."AgentProfile" ap
          ON ap."userId" = $4
        INNER JOIN public."RepresentationAgreement" ra
          ON ra.id = $3
         AND ra."propertyId" = p.id
         AND ra."agentProfileId" = ap.id
        WHERE c.id = $1
        FOR UPDATE OF c, p, ra
        `,
        [companyId, propertyId, agreementId, req.user.id]
      );

      const eligible = eligibility.rows[0];

      if (!eligible) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(403).json({
          success: false,
          message: "You are not eligible to request authorization for this property.",
        });
      }

      if (
        eligible.companyStatus !== "APPROVED" ||
        eligible.membershipRole !== "OWNER" ||
        eligible.verificationStatus !== "VERIFIED" ||
        eligible.isVerified !== true ||
        eligible.agreementStatus !== "ACTIVE" ||
        eligible.revokedAt ||
        !eligible.activatedAt ||
        !eligible.startsAt ||
        new Date(eligible.startsAt) > new Date() ||
        !eligible.endsAt ||
        new Date(eligible.endsAt) <= new Date() ||
        eligible.ownerAcceptedVersion !== eligible.termsVersion ||
        eligible.agentAcceptedVersion !== eligible.termsVersion
      ) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(403).json({
          success: false,
          message: "The company, agent, or representation agreement does not meet the authorization requirements.",
        });
      }

      if (eligible.ownerId === req.user.id) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(400).json({
          success: false,
          message: "A property owner cannot request agent-mediated authorization for their own property.",
        });
      }

      const existing = await client.query(
        `
        SELECT id, status
        FROM public."CompanyPropertyAuthorization"
        WHERE "companyId" = $1
          AND "propertyId" = $2
          AND status IN ('PENDING_OWNER_APPROVAL', 'ACTIVE')
        ORDER BY "createdAt" DESC
        LIMIT 1
        `,
        [companyId, propertyId]
      );

      if (existing.rows.length > 0) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(409).json({
          success: false,
          message: "This company already has a pending or active authorization for the property.",
          authorization: existing.rows[0],
        });
      }

      const authorizationId = crypto.randomUUID();

      const inserted = await client.query(
        `
        INSERT INTO public."CompanyPropertyAuthorization" (
          id,
          "companyId",
          "propertyId",
          "representationAgreementId",
          status,
          source,
          "requestedByUserId",
          "authorizedByUserId",
          "authorizedAt",
          "startsAt",
          "endsAt",
          "createdAt",
          "updatedAt"
        )
        VALUES (
          $1, $2, $3, $4,
          'PENDING_OWNER_APPROVAL',
          'AGENT_REPRESENTATION',
          $5,
          NULL,
          NULL,
          NULL,
          $6,
          NOW(),
          NOW()
        )
        RETURNING *
        `,
        [
          authorizationId,
          companyId,
          propertyId,
          agreementId,
          req.user.id,
          eligible.endsAt,
        ]
      );

      await client.query("COMMIT");
      committed = true;

      return res.status(201).json({
        success: true,
        message: "Company marketing authorization request submitted for property owner approval.",
        authorization: inserted.rows[0],
      });
    } catch (error) {
      if (transactionStarted && !committed && client) {
        await client.query("ROLLBACK").catch(() => {});
      }

      console.error("Company property authorization request failed:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to submit the company property authorization request.",
      });
    } finally {
      if (client) client.release();
    }
  }
);
/**
 * PATCH /api/companies/property-authorizations/:authorizationId/decision
 *
 * Only the property owner may approve or reject a pending request.
 */
/**
 * POST /api/companies/:companyId/property-authorizations/direct-owner
 *
 * A verified company owner who personally owns the property can
 * authorize their company directly for 12 months.
 */
router.post(
  "/:companyId/property-authorizations/direct-owner",
  requireUserAuth,
  async (req, res) => {
    const companyId = clean(req.params.companyId);
    const propertyId = clean(req.body?.propertyId);

    if (!companyId || !propertyId) {
      return res.status(400).json({
        success: false,
        message: "Company and property are required.",
      });
    }

    let client;
    let transactionStarted = false;
    let committed = false;

    try {
      client = await pool.connect();
      await client.query("BEGIN");
      transactionStarted = true;

      const eligibility = await client.query(
        `
        SELECT
          c.id AS "companyId",
          c.status AS "companyStatus",
          cm.role AS "membershipRole",
          p.id AS "propertyId",
          p."ownerId"
        FROM public."Company" c
        INNER JOIN public."CompanyMember" cm
          ON cm."companyId" = c.id
         AND cm."userId" = $3
        INNER JOIN public."Property" p
          ON p.id = $2
        WHERE c.id = $1
        FOR UPDATE OF c, p
        `,
        [companyId, propertyId, req.user.id]
      );

      const eligible = eligibility.rows[0];

      if (!eligible) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(403).json({
          success: false,
          message: "You are not authorized to manage this company or property.",
        });
      }

      if (
        eligible.companyStatus !== "APPROVED" ||
        eligible.membershipRole !== "OWNER" ||
        eligible.ownerId !== req.user.id
      ) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(403).json({
          success: false,
          message: "Only an approved company owner who personally owns the property can authorize it directly.",
        });
      }

      const existing = await client.query(
        `
        SELECT id, status
        FROM public."CompanyPropertyAuthorization"
        WHERE "companyId" = $1
          AND "propertyId" = $2
          AND status IN ('PENDING_OWNER_APPROVAL', 'ACTIVE')
        ORDER BY "createdAt" DESC
        LIMIT 1
        `,
        [companyId, propertyId]
      );

      if (existing.rows.length > 0) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(409).json({
          success: false,
          message: "This company already has a pending or active authorization for the property.",
          authorization: existing.rows[0],
        });
      }

      const authorizationId = crypto.randomUUID();

      const inserted = await client.query(
        `
        INSERT INTO public."CompanyPropertyAuthorization" (
          id,
          "companyId",
          "propertyId",
          "representationAgreementId",
          status,
          source,
          "requestedByUserId",
          "authorizedByUserId",
          "authorizedAt",
          "startsAt",
          "endsAt",
          "createdAt",
          "updatedAt"
        )
        VALUES (
          $1,
          $2,
          $3,
          NULL,
          'ACTIVE',
          'DIRECT_OWNER',
          $4,
          $4,
          NOW(),
          NOW(),
          NOW() + INTERVAL '12 months',
          NOW(),
          NOW()
        )
        RETURNING *
        `,
        [authorizationId, companyId, propertyId, req.user.id]
      );

      await client.query("COMMIT");
      committed = true;

      return res.status(201).json({
        success: true,
        message: "Your company is authorized to market this property for 12 months.",
        authorization: inserted.rows[0],
      });
    } catch (error) {
      if (transactionStarted && !committed && client) {
        await client.query("ROLLBACK").catch(() => {});
      }

      console.error("Direct-owner company authorization failed:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to authorize your company for this property.",
      });
    } finally {
      if (client) client.release();
    }
  }
);
router.patch(
  "/property-authorizations/:authorizationId/decision",
  requireUserAuth,
  async (req, res) => {
    const authorizationId = clean(req.params.authorizationId);
    const action = clean(req.body?.action).toUpperCase();

    if (!authorizationId || !["APPROVE", "REJECT"].includes(action)) {
      return res.status(400).json({
        success: false,
        message: "A valid authorization ID and APPROVE or REJECT decision are required.",
      });
    }

    let client;
    let transactionStarted = false;
    let committed = false;

    try {
      client = await pool.connect();
      await client.query("BEGIN");
      transactionStarted = true;

      const result = await client.query(
        `
        SELECT
          a.id,
          a.status AS "authorizationStatus",
          a.source,
          p."ownerId",
          c.status AS "companyStatus",
          ra.status AS "agreementStatus",
          ra."termsVersion",
          ra."ownerAcceptedVersion",
          ra."agentAcceptedVersion",
          ra."startsAt",
          ra."endsAt",
          ra."revokedAt",
          ra."activatedAt",
          ap."verificationStatus",
          ap."isVerified"
        FROM public."CompanyPropertyAuthorization" a
        INNER JOIN public."Property" p
          ON p.id = a."propertyId"
        INNER JOIN public."Company" c
          ON c.id = a."companyId"
        INNER JOIN public."RepresentationAgreement" ra
          ON ra.id = a."representationAgreementId"
        INNER JOIN public."AgentProfile" ap
          ON ap.id = ra."agentProfileId"
          AND ap."userId" = a."requestedByUserId"
        INNER JOIN public."CompanyMember" cm
          ON cm."companyId" = a."companyId"
          AND cm."userId" = a."requestedByUserId"
          AND cm.role = 'OWNER'
        WHERE a.id = $1
          AND a.source = 'AGENT_REPRESENTATION'
        FOR UPDATE OF a, p, c, ra, ap, cm
        `,
        [authorizationId]
      );

      const authorization = result.rows[0];

      if (!authorization) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(404).json({
          success: false,
          message: "Company property authorization request not found.",
        });
      }

      if (authorization.ownerId !== req.user.id) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(403).json({
          success: false,
          message: "Only the property owner can decide this request.",
        });
      }

      if (authorization.authorizationStatus !== "PENDING_OWNER_APPROVAL") {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(409).json({
          success: false,
          message: "This authorization request has already been decided or is no longer pending.",
        });
      }

      if (action === "APPROVE") {
        const agreementValid =
          authorization.companyStatus === "APPROVED" &&
          authorization.verificationStatus === "VERIFIED" &&
          authorization.isVerified === true &&
          authorization.agreementStatus === "ACTIVE" &&
          !authorization.revokedAt &&
          Boolean(authorization.activatedAt) &&
          Boolean(authorization.startsAt) &&
          new Date(authorization.startsAt) <= new Date() &&
          Boolean(authorization.endsAt) &&
          new Date(authorization.endsAt) > new Date() &&
          authorization.ownerAcceptedVersion === authorization.termsVersion &&
          authorization.agentAcceptedVersion === authorization.termsVersion;

        if (!agreementValid) {
          await client.query("ROLLBACK");
          transactionStarted = false;

          return res.status(409).json({
            success: false,
            message: "The company or representation agreement is no longer eligible for approval.",
          });
        }

        const updated = await client.query(
          `
          UPDATE public."CompanyPropertyAuthorization"
          SET
            status = 'ACTIVE',
            "authorizedByUserId" = $2,
            "authorizedAt" = NOW(),
            "startsAt" = NOW(),
            "endsAt" = $3,
            "updatedAt" = NOW()
          WHERE id = $1
          RETURNING *
          `,
          [authorizationId, req.user.id, authorization.endsAt]
        );

        await client.query("COMMIT");
        committed = true;

        return res.json({
          success: true,
          message: "Company marketing authorization approved.",
          authorization: updated.rows[0],
        });
      }

      const updated = await client.query(
        `
        UPDATE public."CompanyPropertyAuthorization"
        SET
          status = 'REJECTED',
          "updatedAt" = NOW()
        WHERE id = $1
        RETURNING *
        `,
        [authorizationId]
      );

      await client.query("COMMIT");
      committed = true;

      return res.json({
        success: true,
        message: "Company marketing authorization request rejected.",
        authorization: updated.rows[0],
      });
    } catch (error) {
      if (transactionStarted && !committed && client) {
        await client.query("ROLLBACK").catch(() => {});
      }

      console.error("Company property authorization decision failed:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to process the company property authorization decision.",
      });
    } finally {
      if (client) client.release();
    }
  }
);
/**
/**
 * PATCH /api/companies/property-authorizations/:authorizationId/revoke
 *
 * Only the property owner may revoke an active company marketing authorization.
 * The historical authorization record is preserved.
 */
router.patch(
  "/property-authorizations/:authorizationId/revoke",
  requireUserAuth,
  async (req, res) => {
    const authorizationId = clean(req.params.authorizationId);
    const revocationReason = clean(req.body?.reason).slice(0, 1000);

    if (!authorizationId) {
      return res.status(400).json({
        success: false,
        message: "A valid authorization ID is required.",
      });
    }

    let client;
    let transactionStarted = false;
    let committed = false;

    try {
      client = await pool.connect();
      await client.query("BEGIN");
      transactionStarted = true;

      const result = await client.query(
        `
        SELECT
          a.id,
          a.status AS "authorizationStatus",
          p."ownerId"
        FROM public."CompanyPropertyAuthorization" a
        INNER JOIN public."Property" p
          ON p.id = a."propertyId"
        WHERE a.id = $1
        FOR UPDATE OF a, p
        `,
        [authorizationId]
      );

      const authorization = result.rows[0];

      if (!authorization) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(404).json({
          success: false,
          message: "Company property authorization not found.",
        });
      }

      if (authorization.ownerId !== req.user.id) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(403).json({
          success: false,
          message: "Only the property owner can revoke this authorization.",
        });
      }

      if (authorization.authorizationStatus !== "ACTIVE") {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(409).json({
          success: false,
          message: "Only an active authorization can be revoked.",
        });
      }

      const updated = await client.query(
        `
        UPDATE public."CompanyPropertyAuthorization"
        SET
          status = 'REVOKED',
          "revokedAt" = NOW(),
          "revocationReason" = NULLIF($2, ''),
          "updatedAt" = NOW()
        WHERE id = $1
        RETURNING *
        `,
        [authorizationId, revocationReason]
      );

      await client.query("COMMIT");
      committed = true;

      return res.json({
        success: true,
        message: "Company marketing authorization revoked successfully.",
        authorization: updated.rows[0],
      });
    } catch (error) {
      if (transactionStarted && !committed && client) {
        await client.query("ROLLBACK").catch(() => {});
      }

      console.error("Company property authorization revocation failed:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to revoke the company property authorization.",
      });
    } finally {
      if (client) client.release();
    }
  }
);

/**
 * GET /api/companies/mine
 *
 * Lists companies where the authenticated user is a member.
 */
/**
 * GET /api/companies/public/:slug
 *
 * Public company profile and currently authorized property listings.
 * Only active, approved company marketing authorizations are displayed.
 */
/**
 * GET /api/companies/public
 *
 * Public directory of approved companies.
 */
router.get("/public", async (req, res) => {
  try {
    const search = clean(req.query.search);
    const searchTerm = search ? `%${search}%` : "";

    const pageNumber = Math.max(
      1,
      Number.parseInt(req.query.page, 10) || 1
    );

    const pageSize = Math.min(
      50,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 12)
    );

    const offset = (pageNumber - 1) * pageSize;

    const countResult = await pool.query(
      `
      SELECT COUNT(*)::int AS total
      FROM public."Company" c
      WHERE c.status = 'APPROVED'
        AND (
          $1 = ''
          OR c.name ILIKE $2
          OR COALESCE(c.city, '') ILIKE $2
          OR COALESCE(c.state, '') ILIKE $2
        )
      `,
      [search, searchTerm]
    );

    const companyResult = await pool.query(
      `
      SELECT
        c.id,
        c.name,
        c.slug,
        c.description,
        c.category,
        c."operatingAreas",
        c.website,
        c.email,
        c.phone,
        c.address,
        c.city,
        c.state,
        c.country,
        CASE
          WHEN c."logoPath" IS NOT NULL
          THEN '/api/companies/public/' || c.slug || '/logo'
          ELSE NULL
        END AS "logoUrl",
        COALESCE(review_stats."reviewCount", 0)::int AS "reviewCount",
        COALESCE(review_stats."averageRating", 0) AS "averageRating"
      FROM public."Company" c
      LEFT JOIN LATERAL (
        SELECT
          COUNT(*)::int AS "reviewCount",
          COALESCE(ROUND(AVG(cr.rating)::numeric, 2), 0) AS "averageRating"
        FROM public."CompanyReview" cr
        INNER JOIN public."CompanyTransaction" tx
          ON tx.id = cr."transactionId"
        WHERE cr."companyId" = c.id
          AND cr.status = 'Approved'
          AND tx.status = 'COMPLETED'
          AND tx."verificationStatus" = 'VERIFIED'
      ) review_stats ON TRUE
      WHERE c.status = 'APPROVED'
        AND (
          $1 = ''
          OR c.name ILIKE $2
          OR COALESCE(c.city, '') ILIKE $2
          OR COALESCE(c.state, '') ILIKE $2
        )
      ORDER BY c.name ASC
      LIMIT $3
      OFFSET $4
      `,
      [search, searchTerm, pageSize, offset]
    );

    const total = countResult.rows[0]?.total || 0;

    return res.status(200).json({
      success: true,
      companies: companyResult.rows,
      pagination: {
        page: pageNumber,
        limit: pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
        hasNextPage: offset + companyResult.rows.length < total,
      },
    });
  } catch (error) {
    console.error("Load public company directory failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load companies.",
    });
  }
});
/**
 * GET /api/companies/public/:slug/logo
 *
 * Serves only the public logo of an approved company.
 * Company verification documents remain private.
 */
router.get("/public/:slug/logo", async (req, res) => {
  try {
    const slug = clean(req.params.slug);

    if (!slug) {
      return res.status(400).json({
        success: false,
        message: "A company slug is required.",
      });
    }

    const result = await pool.query(
      `
      SELECT "logoPath"
      FROM public."Company"
      WHERE slug = $1
        AND status = 'APPROVED'
      LIMIT 1
      `,
      [slug]
    );

    if (!result.rows.length || !result.rows[0].logoPath) {
      return res.status(404).json({
        success: false,
        message: "Company logo not found.",
      });
    }

    const absolutePath = path.resolve(
      __dirname,
      "..",
      result.rows[0].logoPath
    );

    const relativePath = path.relative(
      uploadDirectory,
      absolutePath
    );

    if (
      !relativePath ||
      relativePath.startsWith("..") ||
      path.isAbsolute(relativePath)
    ) {
      return res.status(403).json({
        success: false,
        message: "Invalid company logo path.",
      });
    }

    const extension = path.extname(absolutePath).toLowerCase();

    const mimeTypes = {
      ".jpg": "image/jpeg",
      ".jpeg": "image/jpeg",
      ".png": "image/png",
    };

    const mimeType = mimeTypes[extension];

    if (!mimeType) {
      return res.status(415).json({
        success: false,
        message: "Unsupported company logo format.",
      });
    }

    if (!fs.existsSync(absolutePath)) {
      return res.status(404).json({
        success: false,
        message: "Company logo file is missing.",
      });
    }

    if (
      !hasValidFileSignature({
        path: absolutePath,
        mimetype: mimeType,
      })
    ) {
      return res.status(415).json({
        success: false,
        message: "Invalid company logo file.",
      });
    }

    res.setHeader("Content-Type", mimeType);
    res.setHeader("Content-Disposition", "inline");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader(
      "Cache-Control",
      "public, max-age=3600, stale-while-revalidate=86400"
    );

    return res.sendFile(absolutePath);
  } catch (error) {
    console.error("Serve public company logo error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load company logo.",
    });
  }
});
router.get("/public/:slug", async (req, res) => {
  try {
    const slug = clean(req.params.slug);

    if (!slug) {
      return res.status(400).json({
        success: false,
        message: "A company slug is required.",
      });
    }

    const companyResult = await pool.query(
      `
      SELECT
        c.id,
        c.name,
        c.slug,
        c."registrationNumber",
        c.email,
        c.phone,
        c.website,
        c.address,
        c.city,
        c.state,
        c.country,
        c.description,
        c.category,
        c."operatingAreas",
        CASE
          WHEN c."logoPath" IS NOT NULL
          THEN '/api/companies/public/' || c.slug || '/logo'
          ELSE NULL
        END AS "logoUrl"
      FROM public."Company" c
      WHERE c.slug = $1
        AND c.status = 'APPROVED'
      LIMIT 1
      `,
      [slug]
    );

    if (companyResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Company not found.",
      });
    }

    const company = companyResult.rows[0];
    // Only the latest approved storefront version is publicly visible.
    const storefrontVersionResult = await pool.query(
      `
      SELECT
        v.id,
        v.version,
        v.content,
        v."reviewedAt"
      FROM public."CompanyStorefrontVersion" v
      INNER JOIN public."CompanyStorefront" s
        ON s.id = v."storefrontId"
      WHERE s."companyId" = $1
        AND v.status = 'APPROVED'
      ORDER BY v.version DESC, v."reviewedAt" DESC
      LIMIT 1
      `,
      [company.id]
    );

    const storefront = storefrontVersionResult.rows[0] || null;
    const reviewResult = await pool.query(
      `
      WITH eligible_reviews AS (
        SELECT
          cr.id,
          cr.rating,
          cr.comment,
          cr."createdAt"
        FROM public."CompanyReview" cr
        INNER JOIN public."CompanyTransaction" tx
          ON tx.id = cr."transactionId"
        WHERE cr."companyId" = $1
          AND cr.status = 'Approved'
          AND tx.status = 'COMPLETED'
          AND tx."verificationStatus" = 'VERIFIED'
      )
      SELECT
        COUNT(*)::int AS total,
        COALESCE(ROUND(AVG(rating)::numeric, 2), 0) AS "averageRating",
        (
          SELECT COALESCE(
            json_agg(
              json_build_object(
                'id', recent.id,
                'rating', recent.rating,
                'comment', recent.comment,
                'createdAt', recent."createdAt"
              )
              ORDER BY recent."createdAt" DESC
            ),
            '[]'::json
          )
          FROM (
            SELECT id, rating, comment, "createdAt"
            FROM eligible_reviews
            ORDER BY "createdAt" DESC
            LIMIT 10
          ) recent
        ) AS reviews,
        (
          SELECT COALESCE(
            json_agg(
              json_build_object(
                'rating', distribution.rating,
                'count', distribution.review_count
              )
              ORDER BY distribution.rating
            ),
            '[]'::json
          )
          FROM (
            SELECT
              stars.rating,
              COUNT(er.id)::int AS review_count
            FROM generate_series(1, 5) AS stars(rating)
            LEFT JOIN eligible_reviews er
              ON er.rating = stars.rating
            GROUP BY stars.rating
          ) distribution
        ) AS "ratingDistribution",
        (
          SELECT COALESCE(
            json_agg(
              json_build_object(
                'month', TO_CHAR(months.month_start, 'YYYY-MM'),
                'count', months.review_count
              )
              ORDER BY months.month_start
            ),
            '[]'::json
          )
          FROM (
            SELECT
              calendar.month_start,
              COUNT(er.id)::int AS review_count
            FROM generate_series(
              DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '11 months',
              DATE_TRUNC('month', CURRENT_DATE),
              INTERVAL '1 month'
            ) AS calendar(month_start)
            LEFT JOIN eligible_reviews er
              ON DATE_TRUNC('month', er."createdAt") = calendar.month_start
            GROUP BY calendar.month_start
          ) months
        ) AS "monthlyTrend"
      FROM eligible_reviews
      `,
      [company.id]
    );
    const reviewSummary = reviewResult.rows[0] || {
      total: 0,
      averageRating: 0,
      reviews: [],
    };

    const authorizationConditions = `
      c.id = $1
      AND c.status = 'APPROVED'
      AND a.status = 'ACTIVE'
      AND a."authorizedAt" IS NOT NULL
      AND a."startsAt" IS NOT NULL
      AND a."startsAt" <= NOW()
      AND a."endsAt" IS NOT NULL
      AND a."endsAt" > NOW()
      AND a."revokedAt" IS NULL
      AND a."removedAt" IS NULL
      AND p."status" = 'PUBLISHED'::"PropertyStatus"
      AND p."availabilityStatus" = 'AVAILABLE'::"PropertyAvailabilityStatus"
      AND (
        (
          a.source = 'DIRECT_OWNER'
          AND a."representationAgreementId" IS NULL
          AND a."authorizedByUserId" = p."ownerId"
        )
        OR
        (
          a.source = 'AGENT_REPRESENTATION'
          AND EXISTS (
            SELECT 1
            FROM public."RepresentationAgreement" ra
            INNER JOIN public."AgentProfile" ap
              ON ap.id = ra."agentProfileId"
            INNER JOIN public."CompanyMember" cm
              ON cm."companyId" = a."companyId"
             AND cm."userId" = a."requestedByUserId"
             AND cm.role = 'OWNER'
            WHERE ra.id = a."representationAgreementId"
              AND ra."propertyId" = p.id
              AND ra."agentProfileId" = ap.id
              AND ap.id = p."agentProfileId"
              AND ap."userId" = a."requestedByUserId"
              AND ap."isVerified" = TRUE
              AND ap."verificationStatus" = 'VERIFIED'
              AND ra.status = 'ACTIVE'
              AND ra."revokedAt" IS NULL
              AND ra."activatedAt" IS NOT NULL
              AND ra."startsAt" IS NOT NULL
              AND ra."startsAt" <= NOW()
              AND ra."endsAt" IS NOT NULL
              AND ra."endsAt" > NOW()
              AND ra."ownerAcceptedVersion" = ra."termsVersion"
              AND ra."agentAcceptedVersion" = ra."termsVersion"
          )
        )
      )
    `;

        
    const propertyStatsResult = await pool.query(
      `
      WITH eligible_properties AS (
        SELECT DISTINCT
          p.id,
          p."listingType"::text AS "listingType",
          p."type"::text AS "propertyType"
        FROM public."CompanyPropertyAuthorization" a
        INNER JOIN public."Company" c
          ON c.id = a."companyId"
        INNER JOIN public."Property" p
          ON p.id = a."propertyId"
        WHERE ${authorizationConditions}
      )
      SELECT
        COUNT(*)::int AS total,
        (
          SELECT COALESCE(
            json_agg(
              json_build_object('name', grouped.name, 'count', grouped.item_count)
              ORDER BY grouped.name
            ),
            '[]'::json
          )
          FROM (
            SELECT
              COALESCE("listingType", 'UNKNOWN') AS name,
              COUNT(*)::int AS item_count
            FROM eligible_properties
            GROUP BY "listingType"
          ) grouped
        ) AS "byListingType",
        (
          SELECT COALESCE(
            json_agg(
              json_build_object('name', grouped.name, 'count', grouped.item_count)
              ORDER BY grouped.name
            ),
            '[]'::json
          )
          FROM (
            SELECT
              COALESCE("propertyType", 'UNKNOWN') AS name,
              COUNT(*)::int AS item_count
            FROM eligible_properties
            GROUP BY "propertyType"
          ) grouped
        ) AS "byPropertyType"
      FROM eligible_properties
      `,
      [company.id]
    );

    const propertyStats = propertyStatsResult.rows[0] || {
      total: 0,
      byListingType: [],
      byPropertyType: [],
    };
// COMPANY STOREFRONT PROPERTY FILTERS
    const filterConditions = [];
    const filterValues = [];

    const addCompanyFilter = (sql, value) => {
      const placeholder = `$${filterValues.length + 2}`;
      filterConditions.push(sql.replace(/\?/g, placeholder));
      filterValues.push(value);
    };

    const requestedListingType = clean(req.query.listingType)
      .toLowerCase()
      .replace(/[\s_-]+/g, "");

    const listingTypeMap = {
      rent: "RENT",
      sale: "SALE",
      shortlet: "SHORT_LET",
    };

    if (requestedListingType) {
      const dbListingType = listingTypeMap[requestedListingType];

      if (!dbListingType) {
        return res.status(400).json({
          success: false,
          message: "Invalid listing type.",
        });
      }

      addCompanyFilter(
        `p."listingType" = ?::"ListingType"`,
        dbListingType
      );
    }

    const requestedPropertyType = clean(req.query.propertyType)
      .toLowerCase()
      .replace(/[_-]+/g, " ")
      .replace(/\s+/g, " ");

    const propertyTypeAliases = {
      apartment: "APARTMENT",
      house: "HOUSE",
      "detached house": "HOUSE",
      "semi detached house": "HOUSE",
      "terraced house": "HOUSE",
      bungalow: "HOUSE",
      duplex: "DUPLEX",
      land: "LAND",
      office: "OFFICE",
      commercial: "COMMERCIAL",
      shop: "COMMERCIAL",
      warehouse: "COMMERCIAL",
      other: "OTHER",
    };

    if (requestedPropertyType) {
      const dbPropertyType =
        propertyTypeAliases[requestedPropertyType];

      if (!dbPropertyType) {
        return res.status(400).json({
          success: false,
          message: "Invalid property type.",
        });
      }

      addCompanyFilter(
        `p."type" = ?::"PropertyType"`,
        dbPropertyType
      );
    }

    const location = clean(req.query.location);

    if (location) {
      addCompanyFilter(
        `(
          p.title ILIKE ?
          OR p.description ILIKE ?
          OR p.city ILIKE ?
          OR p.state ILIKE ?
          OR p.address ILIKE ?
          OR p.country ILIKE ?
        )`,
        `%${location}%`
      );
    }

    const requestedMinPrice = clean(req.query.minPrice);
    const requestedMaxPrice = clean(req.query.maxPrice);

    let minPrice;
    let maxPrice;

    if (requestedMinPrice !== "") {
      minPrice = Number(requestedMinPrice);

      if (!Number.isFinite(minPrice) || minPrice < 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid minimum price.",
        });
      }

      addCompanyFilter(`p.price >= ?`, minPrice);
    }

    if (requestedMaxPrice !== "") {
      maxPrice = Number(requestedMaxPrice);

      if (!Number.isFinite(maxPrice) || maxPrice < 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid maximum price.",
        });
      }

      addCompanyFilter(`p.price <= ?`, maxPrice);
    }

    if (
      minPrice !== undefined &&
      maxPrice !== undefined &&
      minPrice > maxPrice
    ) {
      return res.status(400).json({
        success: false,
        message: "Minimum price cannot exceed maximum price.",
      });
    }

    const requestedBedrooms = clean(req.query.bedrooms);

    if (requestedBedrooms !== "") {
      const bedroomCount = Number(requestedBedrooms);

      if (!Number.isInteger(bedroomCount) || bedroomCount < 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid bedroom count.",
        });
      }

      addCompanyFilter(`p.bedrooms >= ?`, bedroomCount);
    }

    const filteredAuthorizationConditions = `
      ${authorizationConditions}
      ${
        filterConditions.length
          ? `AND ${filterConditions.join(" AND ")}`
          : ""
      }
    `;

    const queryValues = [company.id, ...filterValues];
const countResult = await pool.query(
      `
      SELECT COUNT(DISTINCT p.id)::int AS total
      FROM public."CompanyPropertyAuthorization" a
      INNER JOIN public."Company" c
        ON c.id = a."companyId"
      INNER JOIN public."Property" p
        ON p.id = a."propertyId"
      WHERE ${filteredAuthorizationConditions}
      `,
      queryValues
    );

    const pageNumber = Math.max(
      1,
      Number.parseInt(req.query.page, 10) || 1
    );

    const pageSize = Math.min(
      50,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 12)
    );

    const offset = (pageNumber - 1) * pageSize;

    const propertyResult = await pool.query(
      `
      SELECT *
      FROM (
        SELECT DISTINCT ON (p.id)
          p.id,
          p.title,
          p.slug,
          p.description,
          p."type" AS "propertyType",
          p."listingType",
          p.price,
          p.currency,
          p."pricePeriod",
          p."priceNegotiable",
          p."isQuickSale",
          p.address,
          p.city,
          p.state,
          p.country,
          p.bedrooms,
          p.bathrooms,
          p.toilets,
          p."parkingSpaces",
          p.area AS size,
          p."areaUnit",
          p.furnished,
          p."yearBuilt",
          p.amenities,
          p.featured,
          p.verified,
          p."verifiedAt",
          p."isNewHome",
          p."createdAt",
          p."publishedAt",
          a.source AS "authorizationSource",
          a."authorizedAt",
          a."endsAt" AS "authorizationEndsAt",

          COALESCE(
            (
              SELECT json_agg(
                json_build_object(
                  'id', pi.id,
                  'url', pi.url,
                  'publicId', pi."publicId",
                  'altText', pi."altText",
                  'position', pi.position
                )
                ORDER BY pi.position ASC
              )
              FROM public."PropertyImage" pi
              WHERE pi."propertyId" = p.id
            ),
            '[]'::json
          ) AS images

        FROM public."CompanyPropertyAuthorization" a
        INNER JOIN public."Company" c
          ON c.id = a."companyId"
        INNER JOIN public."Property" p
          ON p.id = a."propertyId"
        WHERE ${filteredAuthorizationConditions}
        ORDER BY
          p.id,
          a."authorizedAt" DESC,
          a."createdAt" DESC
      ) authorized_properties
      ORDER BY
        "publishedAt" DESC NULLS LAST,
        "createdAt" DESC
      LIMIT $${queryValues.length + 1}
      OFFSET $${queryValues.length + 2}
      `,
      [...queryValues, pageSize, offset]
    );

    const properties = propertyResult.rows.map((property) => ({
      ...property,
      images: (property.images || []).map((image) => ({
        id: image.id,
        altText: image.altText,
        position: image.position,
        url: image.publicId
          ? getWatermarkedUrl(image.publicId, "image")
          : image.url,
      })),
    }));

    const total = countResult.rows[0]?.total || 0;

    return res.status(200).json({
      success: true,
      company,
      storefront,
      reviewStats: {
        total: reviewSummary.total,
        averageRating: reviewSummary.averageRating,
        ratingDistribution: reviewSummary.ratingDistribution || [],
        monthlyTrend: reviewSummary.monthlyTrend || [],
      },
      propertyStats,
      reviews: reviewSummary.reviews,
      properties,
      pagination: {
        page: pageNumber,
        limit: pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
        hasNextPage: offset + properties.length < total,
      },
    });
  } catch (error) {
    console.error("Load public company profile failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load this company profile.",
    });
  }
});
router.get(
  "/property-authorizations/incoming",
  requireUserAuth,
  async (req, res) => {
    try {
      const allowedStatuses = new Set([
        "PENDING_OWNER_APPROVAL",
        "ACTIVE",
        "REJECTED",
        "REVOKED",
        "REMOVED",
      ]);

      const requestedStatus = String(req.query.status || "").trim().toUpperCase();

      if (requestedStatus && !allowedStatuses.has(requestedStatus)) {
        return res.status(400).json({
          success: false,
          message: "Invalid authorization status.",
        });
      }

      const result = await pool.query(
        `
        SELECT
          a.id,
          a.status AS "authorizationStatus",
          a.source AS "authorizationSource",
          a."createdAt",
          a."authorizedAt",
          a."startsAt",
          a."endsAt",
          a."revokedAt",
          a."revocationReason",

          c.id AS "companyId",
          c.name AS "companyName",
          c.slug AS "companySlug",
          c.status AS "companyStatus",
          CASE
            WHEN c."logoPath" IS NOT NULL
            THEN '/api/companies/public/' || c.slug || '/logo'
            ELSE NULL
          END AS "companyLogoUrl",

          p.id AS "propertyId",
          p.title AS "propertyTitle",
          p.slug AS "propertySlug",
          p.address AS "propertyAddress",
          p.city AS "propertyCity",
          p.state AS "propertyState",
          p.country AS "propertyCountry",
          p.price AS "propertyPrice",
          p.currency AS "propertyCurrency",
          p.status AS "propertyStatus"

        FROM public."CompanyPropertyAuthorization" a
        INNER JOIN public."Company" c
          ON c.id = a."companyId"
        INNER JOIN public."Property" p
          ON p.id = a."propertyId"

        WHERE p."ownerId" = $1
          AND ($2::text IS NULL OR a.status::text = $2)

        ORDER BY
          CASE
            WHEN a.status = 'PENDING_OWNER_APPROVAL' THEN 0
            WHEN a.status = 'ACTIVE' THEN 1
            ELSE 2
          END,
          a."createdAt" DESC

        LIMIT 100
        `,
        [req.user.id, requestedStatus || null]
      );

      return res.json({
        success: true,
        authorizations: result.rows,
      });
    } catch (error) {
      console.error("Load incoming company authorizations failed:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load incoming company authorizations.",
      });
    }
  }
);
router.get(
  "/eligible-properties",
  requireUserAuth,
  async (req, res) => {
    try {
      const result = await pool.query(
        `
        SELECT
          p.id,
          p.title,
          p.slug,
          p.status,
          p."availabilityStatus",
          p.address,
          p.city,
          p.state,
          p.country,
          p.price,
          p.currency,
          p."createdAt",
          'DIRECT_OWNER'::text AS "authorizationSource",
          NULL::text AS "representationAgreementId"
        FROM public."Property" p
        WHERE p."ownerId" = $1

        UNION ALL

        SELECT
          p.id,
          p.title,
          p.slug,
          p.status,
          p."availabilityStatus",
          p.address,
          p.city,
          p.state,
          p.country,
          p.price,
          p.currency,
          p."createdAt",
          'AGENT_REPRESENTATION'::text AS "authorizationSource",
          ra.id AS "representationAgreementId"
        FROM public."Property" p
        INNER JOIN public."AgentProfile" ap
          ON ap.id = p."agentProfileId"
        INNER JOIN public."RepresentationAgreement" ra
          ON ra."propertyId" = p.id
         AND ra."agentProfileId" = ap.id
        WHERE ap."userId" = $1
          AND p."ownerId" <> $1
          AND ap."isVerified" = TRUE
          AND ap."verificationStatus"::text = 'VERIFIED'
          AND ra.status::text = 'ACTIVE'
          AND ra."revokedAt" IS NULL
          AND ra."activatedAt" IS NOT NULL
          AND ra."startsAt" IS NOT NULL
          AND ra."startsAt" <= NOW()
          AND ra."endsAt" IS NOT NULL
          AND ra."endsAt" > NOW()
          AND ra."ownerAcceptedVersion" = ra."termsVersion"
          AND ra."agentAcceptedVersion" = ra."termsVersion"

        ORDER BY "createdAt" DESC
        LIMIT 200
        `,
        [req.user.id]
      );

      return res.json({
        success: true,
        properties: result.rows,
      });
    } catch (error) {
      console.error("Load eligible company authorization properties failed:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load eligible properties.",
      });
    }
  }
);
router.get("/:companyId/portfolio", requireUserAuth, async (req, res) => {
  try {
    const { companyId } = req.params;

    const companyResult = await pool.query(
      `
      SELECT c.id, c.name, c.slug
      FROM public."Company" c
      INNER JOIN public."CompanyMember" cm
        ON cm."companyId" = c.id
      WHERE c.id = $1
        AND cm."userId" = $2
        AND cm.role = 'OWNER'
        AND c.status = 'APPROVED'
      LIMIT 1
      `,
      [companyId, req.user.id]
    );

    if (companyResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Approved company not found or portfolio access denied.",
      });
    }

    const [propertyResult, statsResult] = await Promise.all([
      req.query.summaryOnly === "true"
        ? Promise.resolve({ rows: [] })
        : pool.query(
        `
        SELECT
          a.id AS "authorizationId",
          a.status AS "authorizationStatus",
          a.source AS "authorizationSource",
          a."representationAgreementId",
          a."requestedByUserId",
          a."authorizedByUserId",
          a."authorizedAt",
          a."startsAt",
          a."endsAt",
          a."revokedAt",
          a."revocationReason",
          a."removedAt",
          a."createdAt",
          a."updatedAt",

          p.id AS "propertyId",
          p.title AS "propertyTitle",
          p.slug AS "propertySlug",
          p.status AS "propertyStatus",
          p."availabilityStatus",
          p.address AS "propertyAddress",
          p.city AS "propertyCity",
          p.state AS "propertyState",
          p.country AS "propertyCountry",
          p.price AS "propertyPrice",
          p.currency AS "propertyCurrency",
          p."publishedAt",

          COALESCE(
            (
              SELECT json_agg(
                json_build_object(
                  'id', pi.id,
                  'url', pi.url,
                  'publicId', pi."publicId",
                  'altText', pi."altText",
                  'position', pi.position
                )
                ORDER BY pi.position ASC
              )
              FROM public."PropertyImage" pi
              WHERE pi."propertyId" = p.id
            ),
            '[]'::json
          ) AS images

        FROM public."CompanyPropertyAuthorization" a
        INNER JOIN public."Property" p
          ON p.id = a."propertyId"
        WHERE a."companyId" = $1
        ORDER BY
          a."createdAt" DESC,
          p."createdAt" DESC
        `,
        [companyId]
      ),

      pool.query(
        `
        SELECT
          COUNT(*)::int AS "totalAuthorizationRecords",
          COUNT(DISTINCT a."propertyId")::int AS "distinctProperties",

          COUNT(DISTINCT a."propertyId") FILTER (
            WHERE a.status = 'ACTIVE'
              AND a."authorizedAt" IS NOT NULL
              AND a."startsAt" IS NOT NULL
              AND a."startsAt" <= NOW()
              AND a."endsAt" IS NOT NULL
              AND a."endsAt" > NOW()
              AND a."revokedAt" IS NULL
              AND a."removedAt" IS NULL
          )::int AS "activeProperties",

          COUNT(DISTINCT a."propertyId") FILTER (
            WHERE a.status = 'PENDING_OWNER_APPROVAL'
          )::int AS "pendingProperties",

          COUNT(DISTINCT a."propertyId") FILTER (
            WHERE a.status = 'REJECTED'
          )::int AS "rejectedProperties",

          COUNT(DISTINCT a."propertyId") FILTER (
            WHERE a.status = 'REVOKED'
               OR a.status = 'REMOVED'
               OR a."removedAt" IS NOT NULL
          )::int AS "revokedOrRemovedProperties",

          COUNT(DISTINCT a."propertyId") FILTER (
            WHERE a.status = 'ACTIVE'
              AND a."endsAt" IS NOT NULL
              AND a."endsAt" <= NOW()
              AND a."revokedAt" IS NULL
              AND a."removedAt" IS NULL
          )::int AS "expiredProperties",

          COUNT(DISTINCT p.id) FILTER (
            WHERE a.status = 'ACTIVE'
              AND a."authorizedAt" IS NOT NULL
              AND a."startsAt" IS NOT NULL
              AND a."startsAt" <= NOW()
              AND a."endsAt" IS NOT NULL
              AND a."endsAt" > NOW()
              AND a."revokedAt" IS NULL
              AND a."removedAt" IS NULL
              AND p.status = 'PUBLISHED'::"PropertyStatus"
              AND p."availabilityStatus" = 'AVAILABLE'::"PropertyAvailabilityStatus"
              AND (
                (
                  a.source = 'DIRECT_OWNER'
                  AND a."representationAgreementId" IS NULL
                  AND a."authorizedByUserId" = p."ownerId"
                )
                OR
                (
                  a.source = 'AGENT_REPRESENTATION'
                  AND EXISTS (
                    SELECT 1
                    FROM public."RepresentationAgreement" ra
                    INNER JOIN public."AgentProfile" ap
                      ON ap.id = ra."agentProfileId"
                    INNER JOIN public."CompanyMember" cm
                      ON cm."companyId" = a."companyId"
                     AND cm."userId" = a."requestedByUserId"
                     AND cm.role = 'OWNER'
                    WHERE ra.id = a."representationAgreementId"
                      AND ra."propertyId" = p.id
                      AND ap.id = p."agentProfileId"
                      AND ap."userId" = a."requestedByUserId"
                      AND ap."isVerified" = TRUE
                      AND ap."verificationStatus" = 'VERIFIED'
                      AND ra.status = 'ACTIVE'
                      AND ra."revokedAt" IS NULL
                      AND ra."activatedAt" IS NOT NULL
                      AND ra."startsAt" IS NOT NULL
                      AND ra."startsAt" <= NOW()
                      AND ra."endsAt" IS NOT NULL
                      AND ra."endsAt" > NOW()
                      AND ra."ownerAcceptedVersion" = ra."termsVersion"
                      AND ra."agentAcceptedVersion" = ra."termsVersion"
                  )
                )
              )
          )::int AS "publishedAvailableProperties"

        FROM public."CompanyPropertyAuthorization" a
        INNER JOIN public."Property" p
          ON p.id = a."propertyId"
        WHERE a."companyId" = $1
        `,
        [companyId]
      ),
    ]);

    const authorizations = propertyResult.rows.map((item) => ({
      ...item,
      images: (item.images || []).map((image) => ({
        id: image.id,
        altText: image.altText,
        position: image.position,
        url: image.publicId
          ? getWatermarkedUrl(image.publicId, "image")
          : image.url,
      })),
    }));

    return res.json({
      success: true,
      company: companyResult.rows[0],
      authorizations,
      stats: statsResult.rows[0],
    });
  } catch (error) {
    console.error("Load company portfolio failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load company portfolio.",
    });
  }
});

// -----------------------------------------------------------------------------
// -----------------------------------------------------------------------------
// COMPANY STOREFRONT IMAGE UPLOAD
// -----------------------------------------------------------------------------

const storefrontImageUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 8 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    const allowedTypes = new Set([
      "image/jpeg",
      "image/png",
      "image/webp",
    ]);

    if (!allowedTypes.has(file.mimetype)) {
      return callback(
        new Error("Only JPG, PNG, and WEBP storefront images are allowed.")
      );
    }

    callback(null, true);
  },
});

function hasValidStorefrontImageSignature(file) {
  if (!file?.buffer || !Buffer.isBuffer(file.buffer)) {
    return false;
  }

  const buffer = file.buffer;

  if (file.mimetype === "image/jpeg") {
    return (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }

  if (file.mimetype === "image/png") {
    return (
      buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
      )
    );
  }

  if (file.mimetype === "image/webp") {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }

  return false;
}

function uploadStorefrontImageToCloudinary(buffer) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "talplace/company-storefronts",
        resource_type: "image",
        transformation: [
          {
            width: 2400,
            height: 1600,
            crop: "limit",
            quality: "auto",
            fetch_format: "auto",
          },
        ],
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );

    stream.end(buffer);
  });
}

/**
 * POST /api/companies/:companyId/storefront/images
 * Uploads an image for an OWNER's private storefront draft.
 */
router.post(
  "/:companyId/storefront/images",
  requireUserAuth,
  async (req, res, next) => {
    try {
      const membership = await pool.query(
        `
        SELECT c.id
        FROM "Company" c
        INNER JOIN "CompanyMember" cm
          ON cm."companyId" = c.id
        WHERE c.id = $1
          AND cm."userId" = $2
          AND cm.role = 'OWNER'
        LIMIT 1
        `,
        [req.params.companyId, req.user.id]
      );

      if (membership.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Company not found or you are not its owner.",
        });
      }

      next();
    } catch (error) {
      console.error("Storefront image ownership check error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to verify company ownership.",
      });
    }
  },
  (req, res, next) => {
    storefrontImageUpload.single("image")(req, res, (error) => {
      if (error) {
        const isLimitError = error instanceof multer.MulterError;

        return res.status(isLimitError ? 400 : 415).json({
          success: false,
          message: error.message || "Unable to process storefront image.",
        });
      }

      next();
    });
  },
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please select a storefront image.",
        });
      }

      if (!hasValidStorefrontImageSignature(req.file)) {
        return res.status(415).json({
          success: false,
          message: "The uploaded image does not match its declared file type.",
        });
      }


      if (
        !process.env.CLOUDINARY_CLOUD_NAME ||
        !process.env.CLOUDINARY_API_KEY ||
        !process.env.CLOUDINARY_API_SECRET
      ) {
        return res.status(500).json({
          success: false,
          message: "Cloudinary is not configured on the server.",
        });
      }

      const uploadedImage = await uploadStorefrontImageToCloudinary(
        req.file.buffer
      );

      if (!uploadedImage?.secure_url) {
        throw new Error("Cloudinary did not return a secure image URL.");
      }

      return res.status(201).json({
        success: true,
        message: "Storefront image uploaded successfully.",
        image: {
          url: uploadedImage.secure_url,
          publicId: uploadedImage.public_id,
          width: uploadedImage.width,
          height: uploadedImage.height,
          format: uploadedImage.format,
        },
      });
    } catch (error) {
      console.error("Company storefront image upload error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to upload the storefront image.",
      });
    }
  }
);

// COMPANY STOREFRONT: OWNER DRAFTS AND VERSION SUBMISSIONS
// -----------------------------------------------------------------------------

function validateStorefrontContent(content) {
  if (
    !content ||
    typeof content !== "object" ||
    Array.isArray(content)
  ) {
    return "Storefront content must be a JSON object.";
  }

  let serialized;

  try {
    serialized = JSON.stringify(content);
  } catch {
    return "Storefront content must contain valid JSON data.";
  }

  if (!serialized || Buffer.byteLength(serialized, "utf8") > 1024 * 1024) {
    return "Storefront content must not exceed 1 MB.";
  }

  return null;
}

/**
 * GET /api/companies/:companyId/storefront
 * Only an OWNER can load the private storefront editor data.
 */
router.get(
  "/:companyId/storefront",
  requireUserAuth,
  async (req, res) => {
    try {
      const membership = await pool.query(
        `
        SELECT c.id, c.name, c.slug, c.status
        FROM "Company" c
        INNER JOIN "CompanyMember" cm
          ON cm."companyId" = c.id
        WHERE c.id = $1
          AND cm."userId" = $2
          AND cm.role = 'OWNER'
        LIMIT 1
        `,
        [req.params.companyId, req.user.id]
      );

      if (membership.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Company not found or you are not its owner.",
        });
      }

      await pool.query(
        `
        INSERT INTO "CompanyStorefront" (
          id,
          "companyId",
          "draftContent",
          "updatedAt"
        )
        VALUES ($1, $2, '{}'::jsonb, CURRENT_TIMESTAMP)
        ON CONFLICT ("companyId") DO NOTHING
        `,
        [crypto.randomUUID(), req.params.companyId]
      );

      const storefrontResult = await pool.query(
        `
        SELECT
          id,
          "companyId",
          "draftContent",
          "nextVersion",
          "createdAt",
          "updatedAt"
        FROM "CompanyStorefront"
        WHERE "companyId" = $1
        LIMIT 1
        `,
        [req.params.companyId]
      );

      const versionsResult = await pool.query(
        `
        SELECT
          v.id,
          v.version,
          v.status,
          v."submittedAt",
          v."reviewedAt",
          v."reviewNote",
          v."createdAt",
          v.content
        FROM "CompanyStorefrontVersion" v
        WHERE v."storefrontId" = $1
        ORDER BY v.version DESC
        `,
        [storefrontResult.rows[0].id]
      );

      return res.json({
        success: true,
        company: membership.rows[0],
        storefront: storefrontResult.rows[0],
        versions: versionsResult.rows,
      });
    } catch (error) {
      console.error("Load company storefront failed:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load the company storefront.",
      });
    }
  }
);

/**
 * PUT /api/companies/:companyId/storefront/draft
 * Saves editable content without publishing or submitting it.
 */
router.put(
  "/:companyId/storefront/draft",
  requireUserAuth,
  async (req, res) => {
    const content = req.body?.content;
    const validationError = validateStorefrontContent(content);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    let client;
    let transactionStarted = false;
    let committed = false;

    try {
      client = await pool.connect();

      await client.query("BEGIN");
      transactionStarted = true;

      const companyResult = await client.query(
        `
        SELECT c.id, c.status
        FROM "Company" c
        INNER JOIN "CompanyMember" cm
          ON cm."companyId" = c.id
        WHERE c.id = $1
          AND cm."userId" = $2
          AND cm.role = 'OWNER'
        FOR UPDATE OF c
        `,
        [req.params.companyId, req.user.id]
      );

      if (companyResult.rows.length === 0) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(404).json({
          success: false,
          message: "Company not found or you are not its owner.",
        });
      }

      const result = await client.query(
        `
        INSERT INTO "CompanyStorefront" (
          id,
          "companyId",
          "draftContent",
          "updatedAt"
        )
        VALUES ($1, $2, $3::jsonb, CURRENT_TIMESTAMP)
        ON CONFLICT ("companyId")
        DO UPDATE SET
          "draftContent" = EXCLUDED."draftContent",
          "updatedAt" = CURRENT_TIMESTAMP
        RETURNING
          id,
          "companyId",
          "draftContent",
          "nextVersion",
          "updatedAt"
        `,
        [
          crypto.randomUUID(),
          req.params.companyId,
          JSON.stringify(content),
        ]
      );

      await client.query("COMMIT");
      committed = true;

      return res.json({
        success: true,
        message: "Storefront draft saved successfully.",
        storefront: result.rows[0],
      });
    } catch (error) {
      if (transactionStarted && !committed && client) {
        await client.query("ROLLBACK").catch(() => {});
      }

      console.error("Save company storefront draft failed:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to save the storefront draft.",
      });
    } finally {
      if (client) client.release();
    }
  }
);

/**
 * POST /api/companies/:companyId/storefront/submit
 * Creates an immutable version for administrator review.
 */
router.post(
  "/:companyId/storefront/submit",
  requireUserAuth,
  async (req, res) => {
    let client;
    let transactionStarted = false;
    let committed = false;

    try {
      client = await pool.connect();

      await client.query("BEGIN");
      transactionStarted = true;

      const companyResult = await client.query(
        `
        SELECT c.id, c.status
        FROM "Company" c
        INNER JOIN "CompanyMember" cm
          ON cm."companyId" = c.id
        WHERE c.id = $1
          AND cm."userId" = $2
          AND cm.role = 'OWNER'
        FOR UPDATE OF c
        `,
        [req.params.companyId, req.user.id]
      );

      if (companyResult.rows.length === 0) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(404).json({
          success: false,
          message: "Company not found or you are not its owner.",
        });
      }

      if (companyResult.rows[0].status !== "APPROVED") {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(403).json({
          success: false,
          message: "Your company must be approved before submitting its storefront.",
        });
      }

      await client.query(
        `
        INSERT INTO "CompanyStorefront" (
          id,
          "companyId",
          "draftContent",
          "updatedAt"
        )
        VALUES ($1, $2, '{}'::jsonb, CURRENT_TIMESTAMP)
        ON CONFLICT ("companyId") DO NOTHING
        `,
        [crypto.randomUUID(), req.params.companyId]
      );

      const storefrontResult = await client.query(
        `
        SELECT id, "draftContent", "nextVersion"
        FROM "CompanyStorefront"
        WHERE "companyId" = $1
        FOR UPDATE
        `,
        [req.params.companyId]
      );

      const storefront = storefrontResult.rows[0];
      const validationError = validateStorefrontContent(
        storefront.draftContent
      );

      if (validationError) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(400).json({
          success: false,
          message: validationError,
        });
      }

      const pendingResult = await client.query(
        `
        SELECT id
        FROM "CompanyStorefrontVersion"
        WHERE "storefrontId" = $1
          AND status = 'PENDING_REVIEW'
        LIMIT 1
        `,
        [storefront.id]
      );

      if (pendingResult.rows.length > 0) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(409).json({
          success: false,
          message: "A storefront version is already awaiting administrator review.",
        });
      }

      const version = storefront.nextVersion;
      const versionId = crypto.randomUUID();

      const versionResult = await client.query(
        `
        INSERT INTO "CompanyStorefrontVersion" (
          id,
          "storefrontId",
          version,
          content,
          status,
          "submittedById",
          "submittedAt"
        )
        VALUES (
          $1, $2, $3, $4::jsonb,
          'PENDING_REVIEW', $5, CURRENT_TIMESTAMP
        )
        RETURNING
          id,
          version,
          status,
          "submittedAt",
          content
        `,
        [
          versionId,
          storefront.id,
          version,
          JSON.stringify(storefront.draftContent),
          req.user.id,
        ]
      );

      await client.query(
        `
        UPDATE "CompanyStorefront"
        SET
          "nextVersion" = "nextVersion" + 1,
          "updatedAt" = CURRENT_TIMESTAMP
        WHERE id = $1
        `,
        [storefront.id]
      );

      await client.query("COMMIT");
      committed = true;

      return res.status(201).json({
        success: true,
        message: "Storefront submitted for administrator review.",
        version: versionResult.rows[0],
      });
    } catch (error) {
      if (transactionStarted && !committed && client) {
        await client.query("ROLLBACK").catch(() => {});
      }

      console.error("Submit company storefront failed:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to submit the storefront for review.",
      });
    } finally {
      if (client) client.release();
    }
  }
);

router.get("/mine", requireUserAuth, async (req, res) => {
  try {
    const result = await pool.query(
      `
      SELECT
        c.id,
        c.name,
        c.slug,
        c."registrationNumber",
        c.email,
        c.phone,
        c.website,
        c.address,
        c.city,
        c.state,
        c.country,
        c.description,
        c.category,
        c."operatingAreas",
        CASE
          WHEN c."logoPath" IS NOT NULL
          THEN '/api/companies/public/' || c.slug || '/logo'
          ELSE NULL
        END AS "logoUrl",
        c.status,
        c."rejectionReason",
        c."submittedAt",
        c."reviewedAt",
        c."createdAt",
        cm.role AS "membershipRole"
      FROM "CompanyMember" cm
      INNER JOIN "Company" c ON c.id = cm."companyId"
      WHERE cm."userId" = $1
      ORDER BY c."createdAt" DESC
      `,
      [req.user.id]
    );

    return res.json({
      success: true,
      companies: result.rows,
    });
  } catch (error) {
    console.error("Load user companies failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load your companies.",
    });
  }
});

module.exports = router;





