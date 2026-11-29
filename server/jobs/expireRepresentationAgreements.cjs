
const pool = require("../db/pool.cjs");
const notificationsRouter = require("../routes/notifications.cjs");

async function expireRepresentationAgreements() {
  console.log("[Representation Expiry] Job started.");
  try {
    // Only agreements that transition from ACTIVE to EXPIRED
    // are returned and notified.
    const result = await pool.query(
      `UPDATE "RepresentationAgreement" ra
       SET
         "status" = 'EXPIRED',
         "updatedAt" = NOW()
       WHERE
         ra."status" = 'ACTIVE'
         AND ra."endsAt" IS NOT NULL
         AND ra."endsAt" <= NOW()
         AND ra."revokedAt" IS NULL
       RETURNING
         ra."id",
         ra."propertyId",
         ra."agentProfileId",
         ra."endsAt"`
    );

    if (result.rowCount === 0) {
      console.log("[Representation Expiry] Job completed: no agreements due.");
      return 0;
    }

    console.log(
      `[Representation Expiry] ${result.rowCount} agreement(s) expired.`
    );

    // Find both parties for every expired agreement.
    const agreementIds = result.rows.map((row) => row.id);

    const partiesResult = await pool.query(
      `SELECT
          ra."id" AS "agreementId",
          p."title" AS "propertyTitle",
          p."ownerId",
          ap."userId" AS "agentUserId"
       FROM "RepresentationAgreement" ra
       INNER JOIN "Property" p
         ON p."id" = ra."propertyId"
       INNER JOIN "AgentProfile" ap
         ON ap."id" = ra."agentProfileId"
       WHERE ra."id" = ANY($1::text[])`,
      [agreementIds]
    );

    const notificationTasks = [];

    for (const agreement of partiesResult.rows) {
      const href =
        `/account/representations/agreements/${agreement.agreementId}`;

      notificationTasks.push(
        notificationsRouter.createForUser(
          agreement.ownerId,
          {
            type: "representation_expired",
            title: "Representation agreement expired",
            message: `Your agreement for "${agreement.propertyTitle}" has expired. The agent's authorization to access protected marketing materials has ended.`,
            href,
          }
        )
      );

      notificationTasks.push(
        notificationsRouter.createForUser(
          agreement.agentUserId,
          {
            type: "representation_expired",
            title: "Representation agreement expired",
            message: `Your authorization to market "${agreement.propertyTitle}" has expired. Access to protected marketing materials is no longer available.`,
            href,
          }
        )
      );
    }

    const notificationResults = await Promise.allSettled(
      notificationTasks
    );

    const failedNotifications = notificationResults.filter(
      (item) => item.status === "rejected"
    );

    if (failedNotifications.length > 0) {
      console.error(
        `[Representation Expiry] ${failedNotifications.length} notification(s) failed.`
      );

      failedNotifications.forEach((item) => {
        console.error(item.reason?.message || item.reason);
      });
    }

    return result.rowCount;
  } catch (error) {
    console.error(
      "[Representation Expiry] Job failed:",
      error.message
    );

    return 0;
  }
}

module.exports = expireRepresentationAgreements;
