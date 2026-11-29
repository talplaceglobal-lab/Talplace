
const express = require("express");
const pool = require("../db/pool.cjs");
const cloudinary = require("../config/cloudinary.cjs");
const requireUserAuth = require("../middleware/requireUserAuth.cjs");

const router = express.Router();

/**
 * GET /api/marketing-media/:propertyId/:mediaType/:mediaId
 *
 * Returns the original authenticated Cloudinary media through
 * a short-lived signed download redirect.
 *
 * Access:
 * - Property owner
 * - Agent with a currently active, fully accepted agreement
 */
router.get(
  "/:propertyId/:mediaType/:mediaId",
  requireUserAuth,
  async (req, res) => {
    try {
      const { propertyId, mediaType, mediaId } = req.params;
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "Please sign in to access this media.",
        });
      }

      if (!["image", "video"].includes(mediaType)) {
        return res.status(400).json({
          success: false,
          message: "Invalid media type.",
        });
      }

      const isImage = mediaType === "image";
      const tableName = isImage ? "PropertyImage" : "PropertyVideo";
      const resourceType = isImage ? "image" : "video";

      // Verify property ownership or active agent authorization.
      const propertyResult = await pool.query(
        `
        SELECT "id", "ownerId"
        FROM public."Property"
        WHERE "id" = $1
        LIMIT 1
        `,
        [propertyId]
      );

      if (!propertyResult.rowCount) {
        return res.status(404).json({
          success: false,
          message: "Property not found.",
        });
      }

      const property = propertyResult.rows[0];

      let authorized = property.ownerId === userId;

      if (!authorized && req.user.role === "AGENT") {
        const agreementResult = await pool.query(
          `
          SELECT ra."id"
          FROM public."RepresentationAgreement" ra
          INNER JOIN public."AgentProfile" ap
            ON ap."id" = ra."agentProfileId"
          WHERE ra."propertyId" = $1
            AND ap."userId" = $2
            AND ra."status" = 'ACTIVE'
            AND ra."revokedAt" IS NULL
            AND ra."activatedAt" IS NOT NULL
            AND ra."startsAt" IS NOT NULL
            AND ra."startsAt" <= NOW()
            AND (
              ra."endsAt" IS NULL
              OR ra."endsAt" > NOW()
            )
            AND ra."ownerAcceptedVersion" = ra."termsVersion"
            AND ra."agentAcceptedVersion" = ra."termsVersion"
          LIMIT 1
          `,
          [propertyId, userId]
        );

        authorized = agreementResult.rowCount > 0;
      }

      if (!authorized) {
        return res.status(403).json({
          success: false,
          message:
            "You are not authorized to access this property's original media.",
        });
      }

      // Retrieve only the requested original media.
      const mediaResult = await pool.query(
        `
        SELECT
          "id",
          "privatePublicId",
          "privateFormat"
        FROM public."${tableName}"
        WHERE "id" = $1
          AND "propertyId" = $2
        LIMIT 1
        `,
        [mediaId, propertyId]
      );

      if (!mediaResult.rowCount) {
        return res.status(404).json({
          success: false,
          message: "Media not found.",
        });
      }

      const media = mediaResult.rows[0];

      if (!media.privatePublicId) {
        return res.status(404).json({
          success: false,
          message:
            "An original private file is unavailable for this media.",
        });
      }

      let privateFormat = media.privateFormat;

      // Recover the original format for older uploads.
      if (!privateFormat) {
        const cloudinaryResource = await cloudinary.api.resource(
          media.privatePublicId,
          {
            resource_type: resourceType,
            type: "authenticated",
          }
        );

        privateFormat = cloudinaryResource.format;

        if (!privateFormat) {
          return res.status(500).json({
            success: false,
            message: "Unable to determine the original media format.",
          });
        }

        await pool.query(
          `
          UPDATE public."${tableName}"
          SET "privateFormat" = $1
          WHERE "id" = $2
            AND "propertyId" = $3
          `,
          [privateFormat, mediaId, propertyId]
        );
      }

      // Create a five-minute signed original-media download.
      const signedUrl = cloudinary.utils.private_download_url(
        media.privatePublicId,
        privateFormat,
        {
          resource_type: resourceType,
          type: "authenticated",
          attachment: true,
          expires_at: Math.floor(Date.now() / 1000) + 300,
        }
      );

      res.set({
        "Cache-Control": "private, no-store, no-cache, must-revalidate",
        Pragma: "no-cache",
        Expires: "0",
      });

      return res.redirect(302, signedUrl);
    } catch (error) {
      console.error("Marketing media access error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to access the original media.",
      });
    }
  }
);

module.exports = router;
