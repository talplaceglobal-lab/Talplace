
const express = require("express");
const pool = require("../db/pool.cjs");
const {
  createAdminNotification,
} = require("../services/adminNotificationService.cjs");

const router = express.Router();

async function getSessionUser(req) {
  const userId = req.session?.user?.id;

  if (!userId) return null;

  const result = await pool.query(
    `SELECT "id", "name", "email", "role", "isActive"
     FROM "User"
     WHERE "id" = $1
     LIMIT 1`,
    [userId]
  );

  const user = result.rows[0];

  if (!user || !user.isActive) return null;

  return user;
}

async function requireUser(req, res, next) {
  try {
    const user = await getSessionUser(req);

    if (!user) {
      return res.status(401).json({
        error: "Please sign in to use support chat.",
      });
    }

    req.chatUser = user;
    next();
  } catch (error) {
    next(error);
  }
}

async function requireAdmin(req, res, next) {
  try {
    const user = await getSessionUser(req);

    if (!user || user.role !== "ADMIN") {
      return res.status(user ? 403 : 401).json({
        error: "Administrator access required.",
      });
    }

    req.chatUser = user;
    next();
  } catch (error) {
    next(error);
  }
}

async function getConversationAccess(conversationId, user) {
  const result = await pool.query(
    `SELECT c.*, u."name" AS "customerName",
            u."email" AS "customerEmail"
     FROM "SupportConversation" c
     JOIN "User" u ON u."id" = c."userId"
     WHERE c."id" = $1
     LIMIT 1`,
    [conversationId]
  );

  const conversation = result.rows[0];

  if (!conversation) return null;

  if (
    user.role !== "ADMIN" &&
    conversation.userId !== user.id
  ) {
    return null;
  }

  return conversation;
}

// Start a new conversation or reopen the user's most recent
// unresolved conversation.
router.post(
  "/support/conversations",
  requireUser,
  async (req, res, next) => {
    const client = await pool.connect();

    try {
      const subject =
        typeof req.body?.subject === "string"
          ? req.body.subject.trim().slice(0, 200)
          : "Live support";

      await client.query("BEGIN");

      const existing = await client.query(
        `SELECT "id", "status"
         FROM "SupportConversation"
         WHERE "userId" = $1
           AND "status" <> 'Resolved'
         ORDER BY "lastMessageAt" DESC
         LIMIT 1`,
        [req.chatUser.id]
      );

      let conversation = existing.rows[0];

      if (!conversation) {
        const created = await client.query(
          `INSERT INTO "SupportConversation"
             ("userId", "subject")
           VALUES ($1, $2)
           RETURNING *`,
          [req.chatUser.id, subject || "Live support"]
        );

        conversation = created.rows[0];
      }

      await client.query("COMMIT");

      const io = req.app.get("io");

      if (io) {
        io.to("support:admins").emit("support:conversation", {
          conversationId: conversation.id,
        });
      }

      res.status(200).json({ conversation });
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      next(error);
    } finally {
      client.release();
    }
  }
);

// Get the signed-in user's conversations.
router.get(
  "/support/conversations",
  requireUser,
  async (req, res, next) => {
    try {
      const result = await pool.query(
        `SELECT c.*,
          (SELECT m."body"
           FROM "SupportMessage" m
           WHERE m."conversationId" = c."id"
           ORDER BY m."createdAt" DESC
           LIMIT 1) AS "lastMessage",
          (SELECT COUNT(*)::int
           FROM "SupportMessage" m
           WHERE m."conversationId" = c."id"
             AND m."senderRole" = 'admin'
             AND m."readAt" IS NULL) AS "unreadCount"
         FROM "SupportConversation" c
         WHERE c."userId" = $1
         ORDER BY c."lastMessageAt" DESC`,
        [req.chatUser.id]
      );

      res.json({ conversations: result.rows });
    } catch (error) {
      next(error);
    }
  }
);

// Load message history for a conversation.
router.get(
  "/support/conversations/:id/messages",
  requireUser,
  async (req, res, next) => {
    try {
      const conversation = await getConversationAccess(
        req.params.id,
        req.chatUser
      );

      if (!conversation) {
        return res.status(404).json({
          error: "Conversation not found.",
        });
      }

      const result = await pool.query(
        `SELECT m."id", m."conversationId", m."senderId",
                m."senderRole", m."body", m."readAt",
                m."createdAt", u."name" AS "senderName"
         FROM "SupportMessage" m
         JOIN "User" u ON u."id" = m."senderId"
         WHERE m."conversationId" = $1
         ORDER BY m."createdAt" ASC`,
        [conversation.id]
      );

      // Mark messages from the other side as read.
      await pool.query(
        `UPDATE "SupportMessage"
         SET "readAt" = NOW()
         WHERE "conversationId" = $1
           AND "senderRole" <> $2
           AND "readAt" IS NULL`,
        [
          conversation.id,
          req.chatUser.role === "ADMIN" ? "admin" : "user",
        ]
      );

      res.json({
        conversation,
        messages: result.rows,
      });
    } catch (error) {
      next(error);
    }
  }
);

// Send a message and notify admins when a customer sends it.
router.post(
  "/support/conversations/:id/messages",
  requireUser,
  async (req, res, next) => {
    let client;

    try {
      const body =
        typeof req.body?.body === "string"
          ? req.body.body.trim()
          : "";

      if (!body || body.length > 5000) {
        return res.status(400).json({
          error: "Message must contain 1–5000 characters.",
        });
      }

      client = await pool.connect();
      await client.query("BEGIN");

      const found = await client.query(
        `SELECT "id", "userId", "status"
         FROM "SupportConversation"
         WHERE "id" = $1
         FOR UPDATE`,
        [req.params.id]
      );

      const conversation = found.rows[0];

      if (
        !conversation ||
        (req.chatUser.role !== "ADMIN" &&
          conversation.userId !== req.chatUser.id)
      ) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          error: "Conversation not found.",
        });
      }

      if (conversation.status === "Resolved") {
        if (req.chatUser.role !== "ADMIN") {
          await client.query("ROLLBACK");

          return res.status(409).json({
            error: "This conversation is resolved. Start a new chat.",
          });
        }

        await client.query(
          `UPDATE "SupportConversation"
           SET "status" = 'In Progress', "updatedAt" = NOW()
           WHERE "id" = $1`,
          [conversation.id]
        );
      } else if (req.chatUser.role === "ADMIN") {
        await client.query(
          `UPDATE "SupportConversation"
           SET "status" = 'In Progress', "updatedAt" = NOW()
           WHERE "id" = $1 AND "status" = 'Open'`,
          [conversation.id]
        );
      }

      const senderRole =
        req.chatUser.role === "ADMIN" ? "admin" : "user";

      // Temporary diagnostic log.
      console.log("Support notification check:", {
        senderRole,
        conversationId: conversation.id,
        senderName: req.chatUser.name,
      });

      const inserted = await client.query(
        `INSERT INTO "SupportMessage"
           ("conversationId", "senderId", "senderRole", "body")
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [
          conversation.id,
          req.chatUser.id,
          senderRole,
          body,
        ]
      );

      await client.query(
        `UPDATE "SupportConversation"
         SET "lastMessageAt" = NOW(), "updatedAt" = NOW()
         WHERE "id" = $1`,
        [conversation.id]
      );

      // Create an admin notification only for customer messages.
      // A savepoint prevents notification errors from aborting
      // the support message transaction.
      if (senderRole === "user") {
        await client.query("SAVEPOINT notification_savepoint");

        try {
          const notification = await createAdminNotification(
            {
              title: "New customer support message",
              message: `${req.chatUser.name || "A customer"} sent a message: ${body.slice(0, 180)}`,
              type: "message",
              priority: "medium",
              href: "/admin/support",
              relatedId: conversation.id,
              relatedType: "SupportConversation",
            },
            client
          );

          console.log("Support notification created:", {
            notificationId: notification.id,
            conversationId: conversation.id,
          });

          await client.query(
            "RELEASE SAVEPOINT notification_savepoint"
          );
        } catch (notificationError) {
          await client.query(
            "ROLLBACK TO SAVEPOINT notification_savepoint"
          );

          await client.query(
            "RELEASE SAVEPOINT notification_savepoint"
          );

          console.error(
            "Failed to create support notification:",
            notificationError
          );
        }
      }

      // Commit the support message and any successfully created notification.
      await client.query("COMMIT");

      const message = {
        ...inserted.rows[0],
        senderName: req.chatUser.name,
      };

      const io = req.app.get("io");

      if (io) {
        io.to(`conversation:${conversation.id}`).emit(
          "support:message",
          message
        );

        io.to("support:admins").emit("support:conversation", {
          conversationId: conversation.id,
        });

        io.to(`user:${conversation.userId}`).emit(
          "support:conversation",
          { conversationId: conversation.id }
        );
      }

      res.status(201).json({ message });
    } catch (error) {
      if (client) {
        await client.query("ROLLBACK").catch(() => {});
      }

      next(error);
    } finally {
      if (client) client.release();
    }
  }
);

// Admin inbox: conversations and customer details.
router.get(
  "/admin/support",
  requireAdmin,
  async (req, res, next) => {
    try {
      const result = await pool.query(
        `SELECT
           c.*,
           u."name" AS "customerName",
           u."email" AS "customerEmail",
           (
             SELECT m."body"
             FROM "SupportMessage" m
             WHERE m."conversationId" = c."id"
               AND m."senderRole" = 'user'
             ORDER BY m."createdAt" ASC, m."id" ASC
             LIMIT 1
           ) AS "originalMessage",
           (
             SELECT m."body"
             FROM "SupportMessage" m
             WHERE m."conversationId" = c."id"
             ORDER BY m."createdAt" DESC, m."id" DESC
             LIMIT 1
           ) AS "lastMessage",
           (
             SELECT m."senderRole"
             FROM "SupportMessage" m
             WHERE m."conversationId" = c."id"
             ORDER BY m."createdAt" DESC, m."id" DESC
             LIMIT 1
           ) AS "lastSenderRole",
           (
             SELECT COUNT(*)::int
             FROM "SupportMessage" m
             WHERE m."conversationId" = c."id"
               AND m."senderRole" = 'user'
               AND m."readAt" IS NULL
           ) AS "unreadCount"
         FROM "SupportConversation" c
         JOIN "User" u ON u."id" = c."userId"
         ORDER BY c."lastMessageAt" DESC`
      );

      res.json({ conversations: result.rows });
    } catch (error) {
      next(error);
    }
  }
);

// Admin can change status, priority, or assignment.
router.patch(
  "/admin/support/:id",
  requireAdmin,
  async (req, res, next) => {
    try {
      const { status, priority, assignedAdminId } = req.body || {};
      const updates = [];
      const values = [];

      if (status !== undefined) {
        if (!["Open", "In Progress", "Resolved"].includes(status)) {
          return res.status(400).json({ error: "Invalid status." });
        }

        values.push(status);
        updates.push(`"status" = $${values.length}`);
      }

      if (priority !== undefined) {
        if (!["Low", "Normal", "High", "Urgent"].includes(priority)) {
          return res.status(400).json({ error: "Invalid priority." });
        }

        values.push(priority);
        updates.push(`"priority" = $${values.length}`);
      }

      if (assignedAdminId !== undefined) {
        if (assignedAdminId !== null) {
          const admin = await pool.query(
            `SELECT "id" FROM "User"
             WHERE "id" = $1
               AND "role" = 'ADMIN'
               AND "isActive" = TRUE`,
            [assignedAdminId]
          );

          if (!admin.rows[0]) {
            return res.status(400).json({
              error: "Invalid administrator assignment.",
            });
          }
        }

        values.push(assignedAdminId);
        updates.push(`"assignedAdminId" = $${values.length}`);
      }

      if (!updates.length) {
        return res.status(400).json({
          error: "No valid fields provided.",
        });
      }

      updates.push('"updatedAt" = NOW()');
      values.push(req.params.id);

      const result = await pool.query(
        `UPDATE "SupportConversation"
         SET ${updates.join(", ")}
         WHERE "id" = $${values.length}
         RETURNING *`,
        values
      );

      if (!result.rows[0]) {
        return res.status(404).json({
          error: "Conversation not found.",
        });
      }

      const io = req.app.get("io");

      if (io) {
        io.to(`conversation:${req.params.id}`).emit(
          "support:status",
          {
            conversationId: req.params.id,
            status: result.rows[0].status,
          }
        );

        io.to("support:admins").emit("support:conversation", {
          conversationId: req.params.id,
        });
      }

      res.json({ conversation: result.rows[0] });
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
