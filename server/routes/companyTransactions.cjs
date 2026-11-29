const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const pool = require("../db/pool.cjs");
const requireUserAuth = require("../middleware/requireUserAuth.cjs");
const notificationsRouter = require("./notifications.cjs");

const router = express.Router();

const PRIVATE_UPLOAD_DIR = path.join(
  __dirname,
  "..",
  "private-uploads",
  "company-transactions"
);

fs.mkdirSync(PRIVATE_UPLOAD_DIR, { recursive: true });

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_FILES = 5;

const allowedMimeTypes = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
]);

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, PRIVATE_UPLOAD_DIR);
  },
  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname || "").toLowerCase();
    callback(null, `${crypto.randomUUID()}${extension}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: MAX_FILES,
    fields: 15,
    fieldSize: 10 * 1024,
  },
  fileFilter: (_req, file, callback) => {
    if (!allowedMimeTypes.has(file.mimetype)) {
      const error = new Error("Only PDF, JPEG and PNG evidence files are allowed.");
      error.status = 415;
      return callback(error);
    }

    return callback(null, true);
  },
});

function removeUploadedFiles(files = []) {
  for (const file of files) {
    if (file?.path) {
      try {
        fs.unlinkSync(file.path);
      } catch {
        // Cleanup is best-effort.
      }
    }
  }
}

async function validateFileSignature(file) {
  const handle = await fs.promises.open(file.path, "r");

  try {
    const buffer = Buffer.alloc(8);
    const { bytesRead } = await handle.read(buffer, 0, 8, 0);
    const header = buffer.subarray(0, bytesRead);

    if (
      file.mimetype === "application/pdf" &&
      header.subarray(0, 5).toString() === "%PDF-"
    ) {
      return true;
    }

    if (
      file.mimetype === "image/png" &&
      header.length >= 8 &&
      header.equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    ) {
      return true;
    }

    if (
      file.mimetype === "image/jpeg" &&
      header.length >= 3 &&
      header[0] === 0xff &&
      header[1] === 0xd8 &&
      header[2] === 0xff
    ) {
      return true;
    }

    return false;
  } finally {
    await handle.close();
  }
}

function asyncRoute(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

function sendError(res, status, message) {
  return res.status(status).json({
    success: false,
    message,
  });
}

function validId(value) {
  return (
    typeof value === "string" &&
    value.length >= 10 &&
    value.length <= 100 &&
    /^[a-zA-Z0-9_-]+$/.test(value)
  );
}

function validDate(value) {
  if (!value) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return null;

  return date;
}

function validAmount(value) {
  if (typeof value !== "string") {
    return null;
  }

  const input = value.trim();

  // Decimal(14,2): up to 12 integer digits and 2 decimal places.
  if (!/^\d{1,12}(?:\.\d{1,2})?$/.test(input)) {
    return null;
  }

  const [wholePart, fractionPart = ""] = input.split(".");
  const whole = wholePart.replace(/^0+(?=\d)/, "");
  const fraction = fractionPart.padEnd(2, "0");
  const minorUnits = BigInt(`${whole}${fraction}`);

  if (minorUnits <= 0n) {
    return null;
  }

  return `${whole}.${fraction}`;
}

function cleanText(value, maxLength) {
  return typeof value === "string"
    ? value.trim().slice(0, maxLength)
    : "";
}

async function isCompanyOwner(client, companyId, userId) {
  const result = await client.query(
    `SELECT c."id", c."name", c."status"
     FROM public."Company" c
     INNER JOIN public."CompanyMember" cm
       ON cm."companyId" = c."id"
     WHERE c."id" = $1
       AND cm."userId" = $2
       AND cm."role" = 'OWNER'
     LIMIT 1`,
    [companyId, userId]
  );

  return result.rows[0] || null;
}

/**
 * Historical authorization validation:
 * authorization and agreement must have covered the completion date.
 * Later revocation/removal does not invalidate an earlier valid transaction.
 */
/**
 * Resolve a customer's account from their registered email.
 * The customer identity used for confirmation and reviews always comes
 * from the authenticated session, never from a review request body.
 */
async function findCustomerByEmail(client, email) {
  const result = await client.query(
    `SELECT "id", "email", "name"
     FROM public."User"
     WHERE LOWER("email") = LOWER($1)
       AND "isActive" = TRUE
     LIMIT 1`,
    [email]
  );

  return result.rows[0] || null;
}

async function getTransactionAccess(client, transactionId, userId) {
  const result = await client.query(
    `SELECT
       t.*,
       c."name" AS "companyCurrentName",
       p."ownerId" AS "propertyOwnerId",
       EXISTS (
         SELECT 1
         FROM public."CompanyMember" cm
         WHERE cm."companyId" = t."companyId"
           AND cm."userId" = $2
           AND cm."role" = 'OWNER'
       ) AS "isCompanyOwner"
     FROM public."CompanyTransaction" t
     INNER JOIN public."Company" c ON c."id" = t."companyId"
     INNER JOIN public."Property" p ON p."id" = t."propertyId"
     WHERE t."id" = $1
     LIMIT 1`,
    [transactionId, userId]
  );

  const transaction = result.rows[0];

  if (
    !transaction ||
    (
      transaction.customerId !== userId &&
      !transaction.isCompanyOwner
    )
  ) {
    return null;
  }

  return transaction;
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
    path.isAbsolute(filePath) ||
    path.posix.isAbsolute(normalizedRelativePath)
  ) {
    return null;
  }

  const resolvedPath = path.resolve(__dirname, "..", normalizedRelativePath);
  const relativeToUploadDir = path.relative(PRIVATE_UPLOAD_DIR, resolvedPath);

  if (
    !relativeToUploadDir ||
    relativeToUploadDir.startsWith("..") ||
    path.isAbsolute(relativeToUploadDir)
  ) {
    return null;
  }

  return resolvedPath;
}

// Customer confirms that the recorded transaction actually happened.
router.post(
  "/transaction/:transactionId/confirm",
  requireUserAuth,
  asyncRoute(async (req, res) => {
    const { transactionId } = req.params;

    if (!validId(transactionId)) {
      return sendError(res, 400, "Invalid transaction ID.");
    }

    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      const result = await client.query(
        `SELECT *
         FROM public."CompanyTransaction"
         WHERE "id" = $1
         FOR UPDATE`,
        [transactionId]
      );

      const transaction = result.rows[0];

      if (!transaction || transaction.customerId !== req.user.id) {
        await client.query("ROLLBACK");
        return sendError(res, 404, "Transaction not found.");
      }

      if (transaction.status !== "COMPLETED") {
        await client.query("ROLLBACK");
        return sendError(res, 409, "Only completed transactions can be confirmed.");
      }

      if (transaction.verificationStatus !== "PENDING") {
        await client.query("ROLLBACK");
        return sendError(res, 409, "This transaction is no longer awaiting confirmation.");
      }

      await client.query(
        `UPDATE public."CompanyTransaction"
         SET "verificationStatus" = 'VERIFIED',
             "verificationMethod" = 'CUSTOMER_CONFIRMATION',
             "verifiedAt" = NOW(),
             "updatedAt" = NOW()
         WHERE "id" = $1`,
        [transactionId]
      );

      await client.query(
        `INSERT INTO public."CompanyTransactionVerification"
           ("id", "transactionId", "actorUserId", "method", "result", "note", "createdAt")
         VALUES ($1, $2, $3, 'CUSTOMER_CONFIRMATION', 'VERIFIED', $4, NOW())`,
        [
          crypto.randomUUID(),
          transactionId,
          req.user.id,
          cleanText(req.body?.note, 2000) || null,
        ]
      );

      await client.query("COMMIT");

      try {
        await notificationsRouter.createForUser(transaction.createdByUserId, {
          type: "company_transaction_verified",
          title: "Transaction confirmed",
          message: "The customer has confirmed the recorded company transaction.",
          href: "/company/dashboard/transactions",
        });
      } catch (notificationError) {
        console.error("Transaction confirmation notification failed:", notificationError.message);
      }

      return res.json({
        success: true,
        message: "Transaction confirmed successfully.",
      });
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  })
);

// Customer disputes an inaccurate transaction record.
router.post(
  "/transaction/:transactionId/dispute",
  requireUserAuth,
  asyncRoute(async (req, res) => {
    const { transactionId } = req.params;
    const note = cleanText(req.body?.note, 2000);

    if (!validId(transactionId)) {
      return sendError(res, 400, "Invalid transaction ID.");
    }

    if (!note) {
      return sendError(res, 400, "Please explain why you are disputing this transaction.");
    }

    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      const result = await client.query(
        `SELECT *
         FROM public."CompanyTransaction"
         WHERE "id" = $1
         FOR UPDATE`,
        [transactionId]
      );

      const transaction = result.rows[0];

      if (!transaction || transaction.customerId !== req.user.id) {
        await client.query("ROLLBACK");
        return sendError(res, 404, "Transaction not found.");
      }

      if (transaction.status !== "COMPLETED") {
        await client.query("ROLLBACK");
        return sendError(res, 409, "This transaction cannot be disputed.");
      }

      if (
        !["PENDING", "VERIFIED"].includes(transaction.verificationStatus)
      ) {
        await client.query("ROLLBACK");
        return sendError(res, 409, "This transaction is already under another verification decision.");
      }

      await client.query(
        `UPDATE public."CompanyTransaction"
         SET "verificationStatus" = 'DISPUTED',
             "verificationMethod" = NULL,
             "verifiedAt" = NULL,
             "updatedAt" = NOW()
         WHERE "id" = $1`,
        [transactionId]
      );

      await client.query(
        `INSERT INTO public."CompanyTransactionVerification"
           ("id", "transactionId", "actorUserId", "method", "result", "note", "createdAt")
         VALUES ($1, $2, $3, 'CUSTOMER_CONFIRMATION', 'DISPUTED', $4, NOW())`,
        [crypto.randomUUID(), transactionId, req.user.id, note]
      );

      await client.query("COMMIT");

      try {
        await notificationsRouter.createForUser(transaction.createdByUserId, {
          type: "company_transaction_disputed",
          title: "Transaction disputed",
          message: "A customer has disputed a recorded company transaction. An administrator review is required.",
          href: "/company/dashboard/transactions",
        });
      } catch (notificationError) {
        console.error("Transaction dispute notification failed:", notificationError.message);
      }

      return res.json({
        success: true,
        message: "Your dispute has been submitted for review.",
      });
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  })
);

// Customer submits one review for their own verified transaction.
router.post(
  "/transaction/:transactionId/review",
  requireUserAuth,
  asyncRoute(async (req, res) => {
    const { transactionId } = req.params;
    const rating = Number(req.body?.rating);
    const comment = cleanText(req.body?.comment, 2000);

    if (!validId(transactionId)) {
      return sendError(res, 400, "Invalid transaction ID.");
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return sendError(res, 400, "Rating must be a whole number from 1 to 5.");
    }

    if (!comment) {
      return sendError(res, 400, "Please provide a review comment.");
    }

    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      const result = await client.query(
        `SELECT *
         FROM public."CompanyTransaction"
         WHERE "id" = $1
         FOR UPDATE`,
        [transactionId]
      );

      const transaction = result.rows[0];

      if (!transaction || transaction.customerId !== req.user.id) {
        await client.query("ROLLBACK");
        return sendError(res, 404, "Verified transaction not found.");
      }

      if (
        transaction.status !== "COMPLETED" ||
        transaction.verificationStatus !== "VERIFIED"
      ) {
        await client.query("ROLLBACK");
        return sendError(res, 403, "Only verified completed transactions qualify for company reviews.");
      }

      const existing = await client.query(
        `SELECT "id"
         FROM public."CompanyReview"
         WHERE "transactionId" = $1
         LIMIT 1`,
        [transactionId]
      );

      if (existing.rows.length) {
        await client.query("ROLLBACK");
        return sendError(res, 409, "A review has already been submitted for this transaction.");
      }

      const reviewId = crypto.randomUUID();

      await client.query(
        `INSERT INTO public."CompanyReview"
           ("id", "transactionId", "companyId", "customerUserId",
            "rating", "comment", "status", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, $5, $6, 'Pending', NOW(), NOW())`,
        [
          reviewId,
          transactionId,
          transaction.companyId,
          req.user.id,
          rating,
          comment,
        ]
      );

      await client.query("COMMIT");

      return res.status(201).json({
        success: true,
        message: "Your review has been submitted for administrator approval.",
        review: {
          id: reviewId,
          transactionId,
          rating,
          comment,
          status: "Pending",
        },
      });
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});

      if (error.code === "23505") {
        return sendError(res, 409, "A review has already been submitted for this transaction.");
      }

      throw error;
    } finally {
      client.release();
    }
  })
);

// Upload additional private evidence to an existing company transaction.
router.post(
  "/transaction/:transactionId/evidence",
  requireUserAuth,
  upload.array("evidence", MAX_FILES),
  asyncRoute(async (req, res) => {
    const { transactionId } = req.params;
    const files = req.files || [];

    if (!validId(transactionId)) {
      removeUploadedFiles(files);
      return sendError(res, 400, "Invalid transaction ID.");
    }

    if (!files.length) {
      return sendError(res, 400, "Select at least one evidence file.");
    }

    const client = await pool.connect();

    try {
      for (const file of files) {
        if (!(await validateFileSignature(file))) {
          removeUploadedFiles(files);
          return sendError(res, 415, "An uploaded file has an invalid file signature.");
        }
      }

      const transaction = await getTransactionAccess(
        client,
        transactionId,
        req.user.id
      );

      if (!transaction) {
        removeUploadedFiles(files);
        return sendError(res, 404, "Transaction not found.");
      }

      await client.query("BEGIN");

      for (const file of files) {
        await client.query(
          `INSERT INTO public."CompanyTransactionEvidence"
             ("id", "transactionId", "uploadedByUserId", "evidenceType",
              "filePath", "originalFilename", "mimeType", "fileSize", "createdAt")
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())`,
          [
            crypto.randomUUID(),
            transactionId,
            req.user.id,
            file.mimetype.startsWith("image/") ? "IMAGE" : "DOCUMENT",
            path.relative(path.join(__dirname, ".."), file.path).replace(/\\/g, "/"),
            path.basename(file.originalname).slice(0, 255),
            file.mimetype,
            file.size,
          ]
        );
      }

      await client.query("COMMIT");

      return res.status(201).json({
        success: true,
        message: "Evidence uploaded successfully.",
        uploadedCount: files.length,
      });
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      removeUploadedFiles(files);
      throw error;
    } finally {
      client.release();
    }
  })
);

// Company owner records a completed transaction.
router.post(
  "/:companyId",
  requireUserAuth,
  upload.array("evidence", MAX_FILES),
  asyncRoute(async (req, res) => {
    const { companyId } = req.params;
    const files = req.files || [];

    if (!validId(companyId)) {
      removeUploadedFiles(files);
      return sendError(res, 400, "Invalid company ID.");
    }

    const propertyId = cleanText(req.body?.propertyId, 100);
    const authorizationId = cleanText(req.body?.authorizationId, 100);
    const customerEmail = cleanText(req.body?.customerEmail, 255);
    const transactionType = cleanText(req.body?.transactionType, 30).toUpperCase();
    const amount = validAmount(req.body?.amount);
    const currency = cleanText(req.body?.currency || "NGN", 10).toUpperCase();
    const completedAt = validDate(req.body?.completedAt);

    if (
      !validId(propertyId) ||
      !validId(authorizationId) ||
      !customerEmail ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail) ||
      !["SALE", "RENT", "SHORT_LET"].includes(transactionType) ||
      amount === null ||
      !/^[A-Z]{3,10}$/.test(currency) ||
      !completedAt
    ) {
      removeUploadedFiles(files);
      return sendError(res, 400, "Provide a valid property, authorization, registered customer email, transaction type, amount, currency and completion date.");
    }

    if (completedAt.getTime() > Date.now()) {
      removeUploadedFiles(files);
      return sendError(res, 400, "The completion date cannot be in the future.");
    }

    const client = await pool.connect();

    try {
      for (const file of files) {
        if (!(await validateFileSignature(file))) {
          removeUploadedFiles(files);
          return sendError(res, 415, "An uploaded evidence file has an invalid file signature.");
        }
      }

      await client.query("BEGIN");

      const company = await isCompanyOwner(client, companyId, req.user.id);

      if (!company) {
        await client.query("ROLLBACK");
        removeUploadedFiles(files);
        return sendError(res, 403, "Only a company owner can record company transactions.");
      }

      if (company.status !== "APPROVED") {
        await client.query("ROLLBACK");
        removeUploadedFiles(files);
        return sendError(res, 403, "Only approved companies can record transactions.");
      }

      const customer = await findCustomerByEmail(client, customerEmail);

      if (!customer) {
        await client.query("ROLLBACK");
        removeUploadedFiles(files);
        return sendError(res, 404, "No active TALPLACE customer account was found for that email.");
      }

      if (customer.id === req.user.id) {
        await client.query("ROLLBACK");
        removeUploadedFiles(files);
        return sendError(res, 400, "A company owner cannot record themselves as the customer.");
      }

      const authorizationResult = await client.query(
        `SELECT
           a."id",
           a."source",
           a."status",
           a."authorizedByUserId",
           a."authorizedAt",
           a."startsAt",
           a."endsAt",
           a."revokedAt",
           a."removedAt",
           a."representationAgreementId",
           p."ownerId",
           p."title",
           p."address",
           p."listingType",
           ra."propertyId" AS "agreementPropertyId",
           ra."startsAt" AS "agreementStartsAt",
           ra."endsAt" AS "agreementEndsAt",
           ra."activatedAt" AS "agreementActivatedAt",
           ra."revokedAt" AS "agreementRevokedAt",
           ra."termsVersion",
           ra."ownerAcceptedVersion",
           ra."agentAcceptedVersion"
         FROM public."CompanyPropertyAuthorization" a
         INNER JOIN public."Property" p
           ON p."id" = a."propertyId"
         LEFT JOIN public."RepresentationAgreement" ra
           ON ra."id" = a."representationAgreementId"
         WHERE a."id" = $1
           AND a."companyId" = $2
           AND a."propertyId" = $3
         LIMIT 1
         FOR UPDATE OF a`,
        [authorizationId, companyId, propertyId]
      );

      const authorization = authorizationResult.rows[0];

      if (!authorization) {
        await client.query("ROLLBACK");
        removeUploadedFiles(files);
        return sendError(res, 403, "The selected property authorization does not belong to this company and property.");
      }

      const completedTime = completedAt.getTime();
      const withinAuthorizationPeriod =
        authorization.authorizedAt &&
        authorization.startsAt &&
        authorization.endsAt &&
        new Date(authorization.authorizedAt).getTime() <= completedTime &&
        new Date(authorization.startsAt).getTime() <= completedTime &&
        new Date(authorization.endsAt).getTime() > completedTime &&
        (!authorization.revokedAt ||
          new Date(authorization.revokedAt).getTime() > completedTime) &&
        (!authorization.removedAt ||
          new Date(authorization.removedAt).getTime() > completedTime);

      const usableAuthorizationStatus = [
        "ACTIVE",
        "REVOKED",
        "REMOVED",
      ].includes(authorization.status);

      let validAuthorization =
        Boolean(withinAuthorizationPeriod) &&
        usableAuthorizationStatus;

      if (authorization.source === "DIRECT_OWNER") {
        validAuthorization =
          validAuthorization &&
          !authorization.representationAgreementId &&
          authorization.authorizedByUserId === authorization.ownerId;
      } else if (authorization.source === "AGENT_REPRESENTATION") {
        validAuthorization =
          validAuthorization &&
          authorization.authorizedByUserId === authorization.ownerId &&
          Boolean(authorization.representationAgreementId) &&
          authorization.agreementPropertyId === propertyId &&
          Boolean(authorization.agreementActivatedAt) &&
          new Date(authorization.agreementActivatedAt).getTime() <= completedTime &&
          Boolean(authorization.agreementStartsAt) &&
          new Date(authorization.agreementStartsAt).getTime() <= completedTime &&
          Boolean(authorization.agreementEndsAt) &&
          new Date(authorization.agreementEndsAt).getTime() > completedTime &&
          (!authorization.agreementRevokedAt ||
            new Date(authorization.agreementRevokedAt).getTime() > completedTime) &&
          authorization.ownerAcceptedVersion === authorization.termsVersion &&
          authorization.agentAcceptedVersion === authorization.termsVersion;
      } else {
        validAuthorization = false;
      }

      if (!validAuthorization) {
        await client.query("ROLLBACK");
        removeUploadedFiles(files);
        return sendError(res, 403, "The company did not have valid authorization for this property on the transaction completion date.");
      }

      if (authorization.listingType !== transactionType) {
        await client.query("ROLLBACK");
        removeUploadedFiles(files);
        return sendError(res, 400, "The transaction type does not match the property's listing type.");
      }

      const transactionId = crypto.randomUUID();

      await client.query(
        `INSERT INTO public."CompanyTransaction"
           ("id", "companyId", "propertyId", "customerId", "createdByUserId",
            "authorizationId", "transactionType", "amount", "currency",
            "completedAt", "companyNameSnapshot", "propertyTitleSnapshot",
            "propertyAddressSnapshot", "status", "verificationStatus",
            "createdAt", "updatedAt")
         VALUES
           ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13,
            'COMPLETED', 'PENDING', NOW(), NOW())`,
        [
          transactionId,
          companyId,
          propertyId,
          customer.id,
          req.user.id,
          authorizationId,
          transactionType,
          amount,
          currency,
          completedAt,
          company.name,
          authorization.title,
          authorization.address,
        ]
      );

      for (const file of files) {
        await client.query(
          `INSERT INTO public."CompanyTransactionEvidence"
             ("id", "transactionId", "uploadedByUserId", "evidenceType",
              "filePath", "originalFilename", "mimeType", "fileSize", "createdAt")
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())`,
          [
            crypto.randomUUID(),
            transactionId,
            req.user.id,
            file.mimetype.startsWith("image/") ? "IMAGE" : "DOCUMENT",
            path.relative(path.join(__dirname, ".."), file.path).replace(/\\/g, "/"),
            path.basename(file.originalname).slice(0, 255),
            file.mimetype,
            file.size,
          ]
        );
      }

      await client.query("COMMIT");

      try {
        await notificationsRouter.createForUser(customer.id, {
          type: "company_transaction_confirmation",
          title: "Please confirm a company transaction",
          message: `${company.name} has recorded a completed property transaction. Please review and confirm or dispute it.`,
          href: "/account/company-transactions",
        });
      } catch (notificationError) {
        console.error("New transaction notification failed:", notificationError.message);
      }

      return res.status(201).json({
        success: true,
        message: "Transaction recorded and sent to the customer for confirmation.",
        transaction: {
          id: transactionId,
          companyId,
          propertyId,
          customerId: customer.id,
          transactionType,
          amount,
          currency,
          completedAt,
          verificationStatus: "PENDING",
        },
      });
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      removeUploadedFiles(files);
      throw error;
    } finally {
      client.release();
    }
  })
);

// Customer lists only transactions associated with their authenticated account.
router.get(
  "/mine",
  requireUserAuth,
  asyncRoute(async (req, res) => {
    const page = Number.parseInt(req.query.page, 10) || 1;
    const limit = Number.parseInt(req.query.limit, 10) || 20;

    if (
      !Number.isInteger(page) ||
      page < 1 ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100
    ) {
      return sendError(res, 400, "Page must be positive and limit must be between 1 and 100.");
    }

    const verificationStatus = cleanText(
      req.query.verificationStatus,
      30
    ).toUpperCase();

    const status = cleanText(req.query.status, 30).toUpperCase();

    const allowedVerificationStatuses = [
      "PENDING",
      "VERIFIED",
      "DISPUTED",
      "REJECTED",
    ];

    const allowedStatuses = ["COMPLETED", "CANCELLED"];

    if (
      verificationStatus &&
      !allowedVerificationStatuses.includes(verificationStatus)
    ) {
      return sendError(res, 400, "Invalid verification status filter.");
    }

    if (status && !allowedStatuses.includes(status)) {
      return sendError(res, 400, "Invalid transaction status filter.");
    }

    const offset = (page - 1) * limit;
    const conditions = ['t."customerId" = $1'];
    const values = [req.user.id];

    if (verificationStatus) {
      values.push(verificationStatus);
      conditions.push(`t."verificationStatus" = $${values.length}`);
    }

    if (status) {
      values.push(status);
      conditions.push(`t."status" = $${values.length}`);
    }

    const whereClause = conditions.join(" AND ");
    const client = await pool.connect();

    try {
      const countResult = await client.query(
        `SELECT COUNT(*)::int AS total
         FROM public."CompanyTransaction" t
         WHERE ${whereClause}`,
        values
      );

      const total = countResult.rows[0].total;

      const result = await client.query(
        `SELECT
           t."id",
           t."companyId",
           t."propertyId",
           t."transactionType",
           t."amount",
           t."currency",
           t."completedAt",
           t."companyNameSnapshot",
           t."propertyTitleSnapshot",
           t."propertyAddressSnapshot",
           t."status",
           t."verificationStatus",
           t."verificationMethod",
           t."verifiedAt",
           t."createdAt",
           (r."id" IS NOT NULL) AS "hasReview",
           r."status" AS "reviewStatus",
           (
             SELECT COUNT(*)::int
             FROM public."CompanyTransactionEvidence" e
             WHERE e."transactionId" = t."id"
           ) AS "evidenceCount"
         FROM public."CompanyTransaction" t
         LEFT JOIN public."CompanyReview" r
           ON r."transactionId" = t."id"
         WHERE ${whereClause}
         ORDER BY t."completedAt" DESC, t."createdAt" DESC
         LIMIT $${values.length + 1}
         OFFSET $${values.length + 2}`,
        [...values, limit, offset]
      );

      return res.json({
        success: true,
        transactions: result.rows,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    } finally {
      client.release();
    }
  })
);

// Company owner lists transactions for their company.
router.get(
  "/:companyId",
  requireUserAuth,
  asyncRoute(async (req, res) => {
    const { companyId } = req.params;

    if (!validId(companyId)) {
      return sendError(res, 400, "Invalid company ID.");
    }

    const page = Number.parseInt(req.query.page, 10) || 1;
    const limit = Number.parseInt(req.query.limit, 10) || 20;

    if (
      !Number.isInteger(page) ||
      page < 1 ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100
    ) {
      return sendError(res, 400, "Page must be positive and limit must be between 1 and 100.");
    }

    const verificationStatus = cleanText(
      req.query.verificationStatus,
      30
    ).toUpperCase();

    const status = cleanText(req.query.status, 30).toUpperCase();
    const search = cleanText(req.query.search, 100);

    const allowedVerificationStatuses = [
      "PENDING",
      "VERIFIED",
      "DISPUTED",
      "REJECTED",
    ];

    const allowedStatuses = ["COMPLETED", "CANCELLED"];

    if (
      verificationStatus &&
      !allowedVerificationStatuses.includes(verificationStatus)
    ) {
      return sendError(res, 400, "Invalid verification status filter.");
    }

    if (status && !allowedStatuses.includes(status)) {
      return sendError(res, 400, "Invalid transaction status filter.");
    }

    const client = await pool.connect();

    try {
      const company = await isCompanyOwner(client, companyId, req.user.id);

      if (!company) {
        return sendError(res, 403, "Company owner access is required.");
      }

      const statsResult = await client.query(
        `SELECT
           COUNT(*)::int AS "transactionCount",
           COUNT(*) FILTER (WHERE t."status" = 'COMPLETED')::int AS "completedCount",
           COUNT(*) FILTER (
             WHERE t."status" = 'COMPLETED'
               AND t."verificationStatus" = 'VERIFIED'
           )::int AS "verifiedCount",
           COUNT(*) FILTER (
             WHERE t."status" = 'COMPLETED'
               AND t."verificationStatus" = 'PENDING'
           )::int AS "pendingVerificationCount",
           COUNT(*) FILTER (
             WHERE t."status" = 'COMPLETED'
               AND t."verificationStatus" = 'DISPUTED'
           )::int AS "disputedCount",
           COUNT(*) FILTER (
             WHERE t."status" = 'COMPLETED'
               AND t."verificationStatus" = 'REJECTED'
           )::int AS "rejectedCount",
           COUNT(*) FILTER (WHERE t."status" = 'CANCELLED')::int AS "cancelledCount",
           COALESCE(
             (
               SELECT json_agg(
                 json_build_object(
                   'currency', volume."currency",
                   'amount', volume."amount"
                 )
                 ORDER BY volume."currency"
               )
               FROM (
                 SELECT
                   tx."currency",
                   SUM(tx."amount")::text AS "amount"
                 FROM public."CompanyTransaction" tx
                 WHERE tx."companyId" = $1
                   AND tx."status" = 'COMPLETED'
                   AND tx."verificationStatus" = 'VERIFIED'
                 GROUP BY tx."currency"
               ) volume
             ),
             '[]'::json
           ) AS "verifiedVolumeByCurrency"
         FROM public."CompanyTransaction" t
         WHERE t."companyId" = $1`,
        [companyId]
      );

      const stats = statsResult.rows[0];

      const conditions = ['t."companyId" = $1'];
      const values = [companyId];

      if (verificationStatus) {
        values.push(verificationStatus);
        conditions.push(`t."verificationStatus" = $${values.length}`);
      }

      if (status) {
        values.push(status);
        conditions.push(`t."status" = $${values.length}`);
      }

      if (search) {
        values.push(`%${search}%`);
        const searchParam = `$${values.length}`;

        conditions.push(`(
          t."propertyTitleSnapshot" ILIKE ${searchParam}
          OR t."propertyAddressSnapshot" ILIKE ${searchParam}
          OR t."companyNameSnapshot" ILIKE ${searchParam}
          OR u."name" ILIKE ${searchParam}
          OR u."email" ILIKE ${searchParam}
        )`);
      }

      const whereClause = conditions.join(" AND ");

      const countResult = await client.query(
        `SELECT COUNT(*)::int AS total
         FROM public."CompanyTransaction" t
         INNER JOIN public."User" u ON u."id" = t."customerId"
         WHERE ${whereClause}`,
        values
      );

      const total = countResult.rows[0].total;
      const offset = (page - 1) * limit;

      const result = await client.query(
        `SELECT
           t."id",
           t."propertyId",
           t."customerId",
           t."transactionType",
           t."amount",
           t."currency",
           t."completedAt",
           t."companyNameSnapshot",
           t."propertyTitleSnapshot",
           t."propertyAddressSnapshot",
           t."status",
           t."verificationStatus",
           t."verificationMethod",
           t."verifiedAt",
           t."createdAt",
           u."name" AS "customerName",
           u."email" AS "customerEmail",
           (r."id" IS NOT NULL) AS "hasReview",
           r."status" AS "reviewStatus",
           (
             SELECT COUNT(*)::int
             FROM public."CompanyTransactionEvidence" e
             WHERE e."transactionId" = t."id"
           ) AS "evidenceCount"
         FROM public."CompanyTransaction" t
         INNER JOIN public."User" u ON u."id" = t."customerId"
         LEFT JOIN public."CompanyReview" r
           ON r."transactionId" = t."id"
         WHERE ${whereClause}
         ORDER BY t."completedAt" DESC, t."createdAt" DESC
         LIMIT $${values.length + 1}
         OFFSET $${values.length + 2}`,
        [...values, limit, offset]
      );

      return res.json({
        success: true,
        stats,
        transactions: result.rows,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    } finally {
      client.release();
    }
  })
);
// Customer or company owner downloads private transaction evidence.
router.get(
  "/transaction/:transactionId/evidence/:evidenceId",
  requireUserAuth,
  asyncRoute(async (req, res) => {
    const { transactionId, evidenceId } = req.params;

    if (!validId(transactionId) || !validId(evidenceId)) {
      return sendError(res, 400, "Invalid transaction or evidence ID.");
    }

    const client = await pool.connect();
    let evidence;

    try {
      const transaction = await getTransactionAccess(
        client,
        transactionId,
        req.user.id
      );

      if (!transaction) {
        return sendError(res, 404, "Transaction not found.");
      }

      const result = await client.query(
        `SELECT
           "id",
           "originalFilename",
           "mimeType",
           "filePath"
         FROM public."CompanyTransactionEvidence"
         WHERE "id" = $1
           AND "transactionId" = $2
         LIMIT 1`,
        [evidenceId, transactionId]
      );

      if (result.rowCount === 0) {
        return sendError(res, 404, "Evidence file not found.");
      }

      evidence = result.rows[0];
    } finally {
      client.release();
    }

    const filePath = getSafeEvidencePath(evidence.filePath);

    if (!filePath || !fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
      return sendError(res, 404, "Evidence file is unavailable.");
    }

    if (!allowedMimeTypes.has(evidence.mimeType)) {
      return sendError(res, 415, "Unsupported evidence file type.");
    }

    const safeFilename = path
      .basename(evidence.originalFilename || "evidence")
      .replace(/[\\r\\n"]/g, "_");

    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("Content-Type", evidence.mimeType);
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${safeFilename}"`
    );

    return res.sendFile(filePath, (error) => {
      if (error && !res.headersSent) {
        res.status(500).json({
          success: false,
          message: "Unable to retrieve evidence.",
        });
      }
    });
  })
);

// Customer or company owner views one transaction.
router.get(
  "/transaction/:transactionId",
  requireUserAuth,
  asyncRoute(async (req, res) => {
    const { transactionId } = req.params;

    if (!validId(transactionId)) {
      return sendError(res, 400, "Invalid transaction ID.");
    }

    const client = await pool.connect();

    try {
      const transaction = await getTransactionAccess(
        client,
        transactionId,
        req.user.id
      );

      if (!transaction) {
        return sendError(res, 404, "Transaction not found.");
      }

      const evidence = await client.query(
        `SELECT
           "id",
           "evidenceType",
           "originalFilename",
           "mimeType",
           "fileSize",
           "createdAt"
         FROM public."CompanyTransactionEvidence"
         WHERE "transactionId" = $1
         ORDER BY "createdAt" ASC`,
        [transactionId]
      );

      const verificationHistory = await client.query(
        `SELECT
           v."id",
           v."method",
           v."result",
           v."note",
           v."createdAt",
           u."name" AS "actorName"
         FROM public."CompanyTransactionVerification" v
         INNER JOIN public."User" u ON u."id" = v."actorUserId"
         WHERE v."transactionId" = $1
         ORDER BY v."createdAt" DESC`,
        [transactionId]
      );

      return res.json({
        success: true,
        transaction,
        evidence: evidence.rows,
        verificationHistory: verificationHistory.rows,
      });
    } finally {
      client.release();
    }
  })
);

router.use((error, _req, res, _next) => {
  console.error("Company transaction route error:", error);

  if (error instanceof multer.MulterError) {
    return sendError(
      res,
      error.code === "LIMIT_FILE_SIZE" ? 413 : 400,
      error.code === "LIMIT_FILE_SIZE"
        ? "Evidence files must not exceed 10MB each."
        : "The evidence upload could not be processed."
    );
  }

  if (error.status === 415) {
    return sendError(res, 415, error.message);
  }

  return sendError(res, 500, "Unable to process the company transaction request.");
});

module.exports = router;


