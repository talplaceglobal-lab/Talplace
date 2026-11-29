const express = require("express");
const { randomUUID } = require("crypto");
const pool = require("../db/pool.cjs");
const requireUserAuth = require("../middleware/requireUserAuth.cjs");
const notificationsRouter = require("./notifications.cjs");

const router = express.Router();

// =====================================================
// POST /api/representations/requests
// AGENT SUBMITS A REPRESENTATION REQUEST
// =====================================================


router.post("/requests", requireUserAuth, async (req, res) => {
    let client;
    let transactionStarted = false;

    try {
        const userId = req.user.id;
        const { propertyId, proposedCommission, message } = req.body;

        if (!propertyId || !String(propertyId).trim()) {
            return res.status(400).json({
                success: false,
                message: "Please select a property.",
            });
        }

        const commission = Number(proposedCommission);

        if (!Number.isFinite(commission) || commission <= 0 || commission > 100) {
            return res.status(400).json({
                success: false,
                message: "Commission must be greater than 0 and cannot exceed 100%.",
            });
        }

        if (typeof message !== "string" || !message.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please provide a message to the property owner.",
            });
        }

        if (message.trim().length > 2000) {
            return res.status(400).json({
                success: false,
                message: "Your message cannot exceed 2,000 characters.",
            });
        }

        client = await pool.connect();
        await client.query("BEGIN");
        transactionStarted = true;

        // Verify the agent's profile and verification status.
        // Verify the agent's profile and verification status.
        const agentResult = await client.query(
            `
      SELECT "id", "isVerified"
      FROM public."AgentProfile"
      WHERE "userId" = $1
      LIMIT 1
    `,
            [userId]
        );

        if (agentResult.rowCount === 0) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(403).json({
                success: false,
                message: "Please complete your agent profile first.",
            });
        }

        const agent = agentResult.rows[0];

        if (!agent.isVerified) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(403).json({
                success: false,
                message: "Only verified agents can request property representation.",
            });
        }
        // Lock the property to serialize applications for this property.
        const propertyResult = await client.query(
            `
      SELECT "id", "title", "ownerId", "status"
      FROM public."Property"
      WHERE "id" = $1
      FOR UPDATE
      `,
            [String(propertyId).trim()]
        );

        if (propertyResult.rowCount === 0) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(404).json({
                success: false,
                message: "Property not found.",
            });
        }

        const property = propertyResult.rows[0];

        if (property.status !== "PUBLISHED") {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: "Only published properties can receive representation requests.",
            });
        }

        if (property.ownerId === userId) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(403).json({
                success: false,
                message: "You cannot request representation of your own property.",
            });
        }

        // Block only requests that are genuinely still in progress.
        // Block only requests that are genuinely still in progress.
        const existingResult = await client.query(
            `
    SELECT
        rr."id",
        rr."status",
        ra."id" AS "agreementId",
        ra."status" AS "agreementStatus",
        ra."endsAt",
        ra."revokedAt"
    FROM public."RepresentationRequest" rr
    LEFT JOIN public."RepresentationAgreement" ra
        ON ra."requestId" = rr."id"
    WHERE rr."propertyId" = $1
        AND rr."agentProfileId" = $2
        AND (
            rr."status" = 'PENDING'::"RepresentationRequestStatus"
            OR (
                rr."status" = 'ACCEPTED'::"RepresentationRequestStatus"
                AND (
                    ra."id" IS NULL
                    OR ra."status" = 'PENDING_ACCEPTANCE'
                    OR (
                        ra."status" = 'ACTIVE'
                        AND ra."revokedAt" IS NULL
                        AND (
                            ra."endsAt" IS NULL
                            OR ra."endsAt" > NOW()
                        )
                    )
                )
            )
        )
    ORDER BY rr."createdAt" DESC
    LIMIT 1
    `,
            [property.id, agent.id]
        );

        if (existingResult.rowCount > 0) {
            const existing = existingResult.rows[0];

            await client.query("ROLLBACK");
            transactionStarted = false;

            let errorMessage = "You already have an active request for this property.";

            if (existing.status === "ACCEPTED") {
                errorMessage =
                    existing.agreementStatus === "ACTIVE"
                        ? "You already have an active representation agreement for this property."
                        : "Your previous request has been accepted and its agreement is awaiting acceptance.";
            }

            return res.status(409).json({
                success: false,
                message: errorMessage,
            });
        }

        // Always create a new row. Previous applications remain in history.
        const requestId = randomUUID();

        const result = await client.query(
            `
      INSERT INTO public."RepresentationRequest" (
        "id",
        "propertyId",
        "agentProfileId",
        "proposedCommission",
        "message",
        "status",
        "createdAt",
        "updatedAt"
      )
      VALUES (
        $1, $2, $3, $4, $5,
        'PENDING'::"RepresentationRequestStatus",
        NOW(), NOW()
      )
      RETURNING *
      `,
            [
                requestId,
                property.id,
                agent.id,
                commission,
                message.trim(),
            ]
        );

        await client.query("COMMIT");
        transactionStarted = false;

        // Notify the property owner after the request has been saved.
        // Notification failure must not undo a successfully submitted request.
        let ownerNotified = false;

        try {
            const agentName =
                req.user.name ||
                req.user.email ||
                "A verified TALPLACE agent";

            await notificationsRouter.createForUser(property.ownerId, {
                type: "representation_request",
                title: "New Property Representation Request",
                message:
                    `${agentName} has requested permission to market "${property.title}". ` +
                    `Proposed commission: ${commission}%. ` +
                    `Agent's message: ${message.trim()}`,
                href: "/notifications",
            });

            ownerNotified = true;
        } catch (notificationError) {
            console.error(
                "Owner representation notification failed:",
                notificationError
            );
        }

        return res.status(201).json({
            success: true,
            message: "Your representation request has been submitted.",
            request: result.rows[0],
            ownerNotified,
        });
    } catch (error) {
        if (client && transactionStarted) {
            await client.query("ROLLBACK").catch(() => { });
        }

        console.error("Submit representation request error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to submit your representation request.",
        });
    } finally {
        if (client) client.release();
    }
});



// =====================================================
// GET /api/representations/requests/sent
// AGENT VIEWS SENT REQUESTS
// =====================================================

router.patch("/requests/:id/hide", requireUserAuth, async (req, res) => {
    try {
        const userId = req.user.id;
        const requestId = String(req.params.id || "").trim();

        if (!requestId) {
            return res.status(400).json({
                success: false,
                message: "Invalid representation request.",
            });
        }

        const result = await pool.query(
            `
            UPDATE public."RepresentationRequest" AS rr
            SET "hiddenByAgentUserIds" =
                CASE
                    WHEN $2 = ANY(rr."hiddenByAgentUserIds")
                        THEN rr."hiddenByAgentUserIds"
                    ELSE array_append(rr."hiddenByAgentUserIds", $2)
                END
            FROM public."AgentProfile" AS ap
            WHERE rr."id" = $1
              AND rr."agentProfileId" = ap."id"
              AND ap."userId" = $2
            RETURNING rr."id"
            `,
            [requestId, userId]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: "Representation request not found.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Request hidden from your dashboard.",
        });
    } catch (error) {
        console.error("Hide representation request error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to hide this request.",
        });
    }
});
router.get("/requests/sent", requireUserAuth, async (req, res) => {
    try {
        const userId = req.user.id;

        const result = await pool.query(
            `
            SELECT
                rr."id",
                rr."propertyId",
                rr."proposedCommission",
                rr."message",
                rr."status",
                rr."ownerResponse",
                rr."createdAt",
                rr."updatedAt",

                p."title" AS "propertyTitle",
                p."slug" AS "propertySlug",
                p."price",
                p."currency",
                p."city",
                p."state",
                p."address",

                owner."id" AS "ownerId",
                owner."name" AS "ownerName",
                owner."email" AS "ownerEmail",

                ra."id" AS "agreementId",
                ra."status" AS "agreementStatus",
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
                ra."startsAt",
                ra."endsAt",
                ra."revokedAt"

            FROM public."RepresentationRequest" rr

            INNER JOIN public."AgentProfile" ap
                ON ap."id" = rr."agentProfileId"

            INNER JOIN public."Property" p
                ON p."id" = rr."propertyId"

            INNER JOIN public."User" owner
                ON owner."id" = p."ownerId"

            LEFT JOIN public."RepresentationAgreement" ra
                ON ra."requestId" = rr."id"

            WHERE ap."userId" = $1
              AND NOT ($1 = ANY(rr."hiddenByAgentUserIds"))

            ORDER BY rr."createdAt" DESC
            `,
            [userId]
        );

        return res.status(200).json({
            success: true,
            requests: result.rows,
        });

    } catch (error) {
        console.error("Fetch sent representation requests error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve your representation requests.",
        });
    }
});

// =====================================================
// GET /api/representations/requests/received
// PROPERTY OWNER VIEWS RECEIVED REQUESTS
// Optional query: ?propertyId=PROPERTY_ID
// =====================================================

router.get("/requests/received", requireUserAuth, async (req, res) => {
    try {
        const userId = req.user.id;

        const propertyId =
            typeof req.query.propertyId === "string"
                ? req.query.propertyId.trim()
                : "";

        // If a property ID is supplied, verify that the
        // logged-in user is its actual owner.
        if (propertyId) {
            const ownershipResult = await pool.query(
                `
                SELECT "id"
                FROM public."Property"
                WHERE "id" = $1
                  AND "ownerId" = $2
                LIMIT 1
                `,
                [propertyId, userId]
            );

            if (ownershipResult.rowCount === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Property not found or you are not its owner.",
                });
            }
        }

        const values = [userId];

        let propertyFilter = "";

        if (propertyId) {
            values.push(propertyId);
            propertyFilter = `AND p."id" = $2`;
        }

        const result = await pool.query(
            `
            SELECT
                rr."id",
                rr."propertyId",
                rr."proposedCommission",
                rr."message",
                rr."status",
                rr."ownerResponse",
                rr."createdAt",
                rr."updatedAt",

                p."title" AS "propertyTitle",
                p."slug" AS "propertySlug",
                p."price",
                p."currency",
                p."city",
                p."state",
                p."address",

                agentUser."id" AS "agentUserId",
                agentUser."name" AS "agentName",
                agentUser."email" AS "agentEmail",

                ap."id" AS "agentProfileId",
                ap."agencyName",
               COALESCE(ap."isVerified", FALSE) AS "isVerified",

                ra."id" AS "agreementId",
                ra."status" AS "agreementStatus"

            FROM public."RepresentationRequest" rr

            INNER JOIN public."Property" p
                ON p."id" = rr."propertyId"

            INNER JOIN public."AgentProfile" ap
                ON ap."id" = rr."agentProfileId"

            INNER JOIN public."User" agentUser
                ON agentUser."id" = ap."userId"

            LEFT JOIN public."RepresentationAgreement" ra
                ON ra."requestId" = rr."id"

            WHERE p."ownerId" = $1
                ${propertyFilter}

            ORDER BY rr."createdAt" DESC
            `,
            values
        );

        return res.status(200).json({
            success: true,
            requests: result.rows,
        });

    } catch (error) {
        console.error("Fetch received representation requests error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve representation requests.",
        });
    }
});

// =====================================================
// PATCH /api/representations/requests/:id/respond
// OWNER ACCEPTS OR REJECTS A REQUEST
// =====================================================

router.patch(
    "/requests/:id/respond",
    requireUserAuth,
    async (req, res) => {
        const client = await pool.connect();

        try {
            const userId = req.user.id;
            const requestId = req.params.id;

            const { action, ownerResponse } = req.body;

            const normalizedAction =
                typeof action === "string"
                    ? action.trim().toUpperCase()
                    : "";

            if (!["ACCEPT", "REJECT"].includes(normalizedAction)) {
                return res.status(400).json({
                    success: false,
                    message: "Action must be ACCEPT or REJECT.",
                });
            }

            if (
                ownerResponse !== undefined &&
                (
                    typeof ownerResponse !== "string" ||
                    ownerResponse.length > 2000
                )
            ) {
                return res.status(400).json({
                    success: false,
                    message: "The response must be valid text of at most 2,000 characters.",
                });
            }

            await client.query("BEGIN");

            // Lock the request and confirm the logged-in user owns its property.
            const requestResult = await client.query(
                `
        SELECT
          rr."id",
          rr."status",
          rr."proposedCommission",
          rr."propertyId",
          rr."agentProfileId",
          p."ownerId",
          p."title"

        FROM public."RepresentationRequest" rr

        INNER JOIN public."Property" p
          ON p."id" = rr."propertyId"

        WHERE rr."id" = $1

        FOR UPDATE OF rr
        `,
                [requestId]
            );

            if (requestResult.rowCount === 0) {
                await client.query("ROLLBACK");

                return res.status(404).json({
                    success: false,
                    message: "Representation request not found.",
                });
            }

            const request = requestResult.rows[0];

            if (request.ownerId !== userId) {
                await client.query("ROLLBACK");

                return res.status(403).json({
                    success: false,
                    message: "You are not authorized to respond to this request.",
                });
            }


            // Lock the property so two owners cannot activate competing
            // representation agreements for the same property concurrently.
            await client.query(
                `
  SELECT "id"
  FROM public."Property"
  WHERE "id" = $1
  FOR UPDATE
  `,
                [request.propertyId]
            );

            if (normalizedAction === "ACCEPT") {
                const conflictingAgreement = await client.query(
                    `
    SELECT "id", "status"
    FROM public."RepresentationAgreement"
    WHERE "propertyId" = $1
      AND (
        "status" = 'PENDING_ACCEPTANCE'
        OR (
          "status" = 'ACTIVE'
          AND "revokedAt" IS NULL
          AND (
            "endsAt" IS NULL
            OR "endsAt" > NOW()
          )
        )
      )
    LIMIT 1
    `,
                    [request.propertyId]
                );

                if (conflictingAgreement.rowCount > 0) {
                    await client.query("ROLLBACK");

                    return res.status(409).json({
                        success: false,
                        message:
                            "This property already has a pending or active representation agreement. That agreement must end before another request can be accepted.",
                    });
                }
            }




            if (request.status !== "PENDING") {
                await client.query("ROLLBACK");

                return res.status(409).json({
                    success: false,
                    message: "This request has already been processed.",
                });
            }

            const newStatus =
                normalizedAction === "ACCEPT"
                    ? "ACCEPTED"
                    : "REJECTED";

            const responseText =
                typeof ownerResponse === "string"
                    ? ownerResponse.trim() || null
                    : null;

            const updatedRequest = await client.query(
                `
        UPDATE public."RepresentationRequest"
        SET
          "status" = $1::"RepresentationRequestStatus",
          "ownerResponse" = $2,
          "updatedAt" = NOW()
        WHERE "id" = $3
        RETURNING *
        `,
                [
                    newStatus,
                    responseText,
                    requestId,
                ]
            );

            let agreement = null;

            if (normalizedAction === "ACCEPT") {
                const agreementId = randomUUID();

                const agreementResult = await client.query(
                    `
          INSERT INTO public."RepresentationAgreement" (
            "id",
            "requestId",
            "propertyId",
            "agentProfileId",
            "commissionPercent",
            "commissionBasis",
            "exclusivity",
            "terms",
            "status",
            "termsVersion",
            "paymentCondition",
            "createdAt",
            "updatedAt"
          )
          VALUES (
            $1, $2, $3, $4, $5,
            'SALE_PRICE',
            FALSE,
            $6,
            'PENDING_ACCEPTANCE',
            1,
            'AFTER_COMPLETION',
            NOW(),
            NOW()
          )
          RETURNING *
          `,
                    [
                        agreementId,
                        requestId,
                        request.propertyId,
                        request.agentProfileId,
                        request.proposedCommission,
                        "Initial agreement created after the owner's acceptance of the representation request. Terms are subject to negotiation and acceptance by both parties.",
                    ]
                );

                agreement = agreementResult.rows[0];
            }

            await client.query("COMMIT");

            return res.status(200).json({
                success: true,
                message:
                    normalizedAction === "ACCEPT"
                        ? "Request accepted. A pending agreement has been created for negotiation."
                        : "Representation request rejected.",
                request: updatedRequest.rows[0],
                agreement,
            });
        } catch (error) {
            await client.query("ROLLBACK").catch(() => { });

            console.error("Respond to representation request error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to process the representation request.",
            });
        } finally {
            client.release();
        }
    }
);



// =====================================================
// GET /api/representations/authorized-properties
// GET /api/representations/authorized-properties/:propertyId
// AGENT: VIEW PROPERTIES COVERED BY ACTIVE AGREEMENTS
// =====================================================

async function getAuthorizedProperties(userId, propertyId = null) {
  return pool.query(
    `
    SELECT
      p.*,

      COALESCE(
        (
          SELECT json_agg(
            json_build_object(
              'id', pi."id",
              'url', pi."url",
              'altText', pi."altText",
              'position', pi."position"
            )
            ORDER BY pi."position"
          )
          FROM public."PropertyImage" pi
          WHERE pi."propertyId" = p."id"
        ),
        '[]'::json
      ) AS images,

      COALESCE(
        (
          SELECT json_agg(
            json_build_object(
              'id', pv."id",
              'url', pv."url",
              'position', pv."position"
            )
            ORDER BY pv."position"
          )
          FROM public."PropertyVideo" pv
          WHERE pv."propertyId" = p."id"
        ),
        '[]'::json
      ) AS videos,

      json_build_object(
        'id', ra."id",
        'status', ra."status",
        'commissionPercent', ra."commissionPercent",
        'commissionBasis', ra."commissionBasis",
        'durationDays', ra."durationDays",
        'terms', ra."terms",
        'termsVersion', ra."termsVersion",
        'startsAt', ra."startsAt",
        'endsAt', ra."endsAt"
      ) AS "representationAgreement"

    FROM public."Property" p

    INNER JOIN public."AgentProfile" ap
      ON ap."id" = p."agentProfileId"
      AND ap."userId" = $1

    INNER JOIN public."RepresentationAgreement" ra
      ON ra."propertyId" = p."id"
      AND ra."agentProfileId" = ap."id"

    WHERE
      ($2::text IS NULL OR p."id" = $2::text)
      AND ra."status" = 'ACTIVE'
      AND ra."revokedAt" IS NULL
      AND ra."endsAt" IS NOT NULL
      AND ra."endsAt" > NOW()

    ORDER BY p."createdAt" DESC
    `,
    [userId, propertyId]
  );
}

router.get("/authorized-properties", requireUserAuth, async (req, res) => {
  try {
    if (req.user.role !== "AGENT") {
      return res.status(403).json({
        success: false,
        message: "Only agents can access authorized properties.",
      });
    }

    const result = await getAuthorizedProperties(req.user.id);

    return res.json({
      success: true,
      properties: result.rows,
    });
  } catch (error) {
    console.error("Load authorized properties error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load authorized properties.",
    });
  }
});

router.get(
  "/authorized-properties/:propertyId",
  requireUserAuth,
  async (req, res) => {
    try {
      if (req.user.role !== "AGENT") {
        return res.status(403).json({
          success: false,
          message: "Only agents can access authorized properties.",
        });
      }

      const result = await getAuthorizedProperties(
        req.user.id,
        req.params.propertyId
      );

      if (!result.rows.length) {
        return res.status(404).json({
          success: false,
          message:
            "This property is not available to you. Its marketing authorization may be inactive, expired, or revoked.",
        });
      }

      return res.json({
        success: true,
        property: result.rows[0],
      });
    } catch (error) {
      console.error("Load authorized property error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load this authorized property.",
      });
    }
  }
);

module.exports = router;