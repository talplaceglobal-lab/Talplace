
const express = require("express");
const { randomUUID } = require("crypto");
const pool = require("../db/pool.cjs");

const notificationsRouter = require("./notifications.cjs");

const router = express.Router();

let initializationPromise;

async function initializeMessagingTables() {
  if (initializationPromise) return initializationPromise;

  initializationPromise = (async () => {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS "UserConversation" (
        "id" TEXT PRIMARY KEY,
        "buyerId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
        "contactId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
        "propertyId" TEXT REFERENCES "Property"("id") ON DELETE SET NULL,
        "subject" TEXT,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        "lastMessageAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        CONSTRAINT "UserConversation_different_participants"
          CHECK ("buyerId" <> "contactId")
      );

      CREATE INDEX IF NOT EXISTS "UserConversation_buyer_updated_idx"
        ON "UserConversation" ("buyerId", "lastMessageAt" DESC);

      CREATE INDEX IF NOT EXISTS "UserConversation_contact_updated_idx"
        ON "UserConversation" ("contactId", "lastMessageAt" DESC);

      CREATE INDEX IF NOT EXISTS "UserConversation_property_idx"
        ON "UserConversation" ("propertyId");

      CREATE TABLE IF NOT EXISTS "UserConversationState" (
        "conversationId" TEXT NOT NULL
          REFERENCES "UserConversation"("id") ON DELETE CASCADE,
        "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
        "archived" BOOLEAN NOT NULL DEFAULT FALSE,
        "favourite" BOOLEAN NOT NULL DEFAULT FALSE,
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        PRIMARY KEY ("conversationId", "userId")
      );

      CREATE TABLE IF NOT EXISTS "UserDirectMessage" (
        "id" TEXT PRIMARY KEY,
        "conversationId" TEXT NOT NULL
          REFERENCES "UserConversation"("id") ON DELETE CASCADE,
        "senderId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
        "content" TEXT NOT NULL,
        "readAt" TIMESTAMPTZ,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS "UserDirectMessage_conversation_created_idx"
        ON "UserDirectMessage" ("conversationId", "createdAt");

      CREATE INDEX IF NOT EXISTS "UserDirectMessage_unread_idx"
        ON "UserDirectMessage" ("conversationId", "readAt")
        WHERE "readAt" IS NULL;
    `);
  })().catch((error) => {
    initializationPromise = null;
    throw error;
  });

  return initializationPromise;
}

async function requireMessagingUser(req, res, next) {
  try {
    await initializeMessagingTables();

    const sessionUser = req.session?.user;

    if (!sessionUser?.id) {
      return res.status(401).json({
        success: false,
        message: "Please sign in to use messages.",
      });
    }

    const result = await pool.query(
      `SELECT "id", "name", "email", "role", "isActive"
       FROM "User"
       WHERE "id" = $1
       LIMIT 1`,
      [sessionUser.id]
    );

    const user = result.rows[0];

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: "Your account is unavailable. Please sign in again.",
      });
    }

    req.messageUser = user;
    next();
  } catch (error) {
    console.error("Messaging authentication error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to verify your account.",
    });
  }
}

router.use("/messages", requireMessagingUser);

function getRoleLabel(role) {
  const roles = {
    SEEKER: "Buyer / Renter",
    AGENT: "Property Agent",
    LANDLORD: "Property Owner",
    ADMIN: "Administrator",
  };

  return roles[String(role || "").toUpperCase()] || "TalPlace User";
}

function formatMessage(message, currentUserId) {
  const createdAt = new Date(message.createdAt);

  return {
    id: message.id,
    sender: String(message.senderId) === String(currentUserId) ? "me" : "them",
    senderId: message.senderId,
    message: message.content,
    time: createdAt.toLocaleTimeString("en-NG", {
      hour: "2-digit",
      minute: "2-digit",
    }),
    date: createdAt.toLocaleDateString("en-NG", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }),
    createdAt: createdAt.toISOString(),
    read: Boolean(message.readAt),
  };
}

async function getConversationForUser(conversationId, userId) {
  const result = await pool.query(
    `SELECT
       c."id",
       c."buyerId",
       c."contactId",
       c."propertyId",
       c."subject",
       c."createdAt",
       c."updatedAt",
       c."lastMessageAt",
       p."title" AS "propertyTitle",
       p."slug" AS "propertySlug",
       other."id" AS "otherUserId",
       other."name" AS "otherUserName",
       other."email" AS "otherUserEmail",
       other."role" AS "otherUserRole",
       state."archived",
       state."favourite",
       (
         SELECT COUNT(*)::int
         FROM "UserDirectMessage" unread
         WHERE unread."conversationId" = c."id"
           AND unread."senderId" <> $2
           AND unread."readAt" IS NULL
       ) AS "unreadCount",
       (
         SELECT COUNT(*)::int
         FROM "UserDirectMessage" all_messages
         WHERE all_messages."conversationId" = c."id"
       ) AS "messageCount",
       last_message."content" AS "lastMessage",
       last_message."createdAt" AS "lastMessageCreatedAt",
       last_message."senderId" AS "lastMessageSenderId"
     FROM "UserConversation" c
     LEFT JOIN "Property" p ON p."id" = c."propertyId"
     JOIN "User" other
       ON other."id" = CASE
         WHEN c."buyerId" = $2 THEN c."contactId"
         ELSE c."buyerId"
       END
     LEFT JOIN "UserConversationState" state
       ON state."conversationId" = c."id"
       AND state."userId" = $2
     LEFT JOIN LATERAL (
       SELECT m."content", m."createdAt", m."senderId"
       FROM "UserDirectMessage" m
       WHERE m."conversationId" = c."id"
       ORDER BY m."createdAt" DESC, m."id" DESC
       LIMIT 1
     ) last_message ON TRUE
     WHERE c."id" = $1
       AND (c."buyerId" = $2 OR c."contactId" = $2)
     LIMIT 1`,
    [conversationId, userId]
  );

  return result.rows[0] || null;
}

function formatConversation(row, currentUserId, messages = []) {
  const lastMessageDate = row.lastMessageCreatedAt
    ? new Date(row.lastMessageCreatedAt)
    : new Date(row.lastMessageAt || row.updatedAt);

  return {
    id: row.id,
    personId: row.otherUserId,
    name: row.otherUserName || "TalPlace User",
    role: getRoleLabel(row.otherUserRole),
    avatar: String(row.otherUserName || "U")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0] || "")
      .join("")
      .toUpperCase(),
    email: row.otherUserEmail,
    propertyId: row.propertyId,
    property: row.propertyTitle || row.subject || "General conversation",
    propertySlug: row.propertySlug,
    lastMessage: row.lastMessage || "Start the conversation",
    time: lastMessageDate.toLocaleTimeString("en-NG", {
      hour: "2-digit",
      minute: "2-digit",
    }),
    lastMessageAt: lastMessageDate.toISOString(),
    unread: Number(row.unreadCount || 0) > 0,
    unreadCount: Number(row.unreadCount || 0),
    archived: Boolean(row.archived),
    favourite: Boolean(row.favourite),
    answered:
      row.lastMessageSenderId === currentUserId ||
      row.lastMessageSenderId === null,
    messageCount: Number(row.messageCount || 0),
    messages,
  };
}

/*
 * GET /api/messages
 * List conversations belonging to the signed-in user.
 */
router.get("/messages", async (req, res) => {
  try {
    const userId = req.messageUser.id;

    const result = await pool.query(
      `SELECT
         c."id",
         c."buyerId",
         c."contactId",
         c."propertyId",
         c."subject",
         c."createdAt",
         c."updatedAt",
         c."lastMessageAt",
         p."title" AS "propertyTitle",
         p."slug" AS "propertySlug",
         other."id" AS "otherUserId",
         other."name" AS "otherUserName",
         other."email" AS "otherUserEmail",
         other."role" AS "otherUserRole",
         COALESCE(state."archived", FALSE) AS "archived",
         COALESCE(state."favourite", FALSE) AS "favourite",
         (
           SELECT COUNT(*)::int
           FROM "UserDirectMessage" unread
           WHERE unread."conversationId" = c."id"
             AND unread."senderId" <> $1
             AND unread."readAt" IS NULL
         ) AS "unreadCount",
         (
           SELECT COUNT(*)::int
           FROM "UserDirectMessage" all_messages
           WHERE all_messages."conversationId" = c."id"
         ) AS "messageCount",
         last_message."content" AS "lastMessage",
         last_message."createdAt" AS "lastMessageCreatedAt",
         last_message."senderId" AS "lastMessageSenderId"
       FROM "UserConversation" c
       LEFT JOIN "Property" p ON p."id" = c."propertyId"
       JOIN "User" other
         ON other."id" = CASE
           WHEN c."buyerId" = $1 THEN c."contactId"
           ELSE c."buyerId"
         END
       LEFT JOIN "UserConversationState" state
         ON state."conversationId" = c."id"
         AND state."userId" = $1
       LEFT JOIN LATERAL (
         SELECT m."content", m."createdAt", m."senderId"
         FROM "UserDirectMessage" m
         WHERE m."conversationId" = c."id"
         ORDER BY m."createdAt" DESC, m."id" DESC
         LIMIT 1
       ) last_message ON TRUE
       WHERE c."buyerId" = $1 OR c."contactId" = $1
       ORDER BY c."lastMessageAt" DESC`,
      [userId]
    );

    const conversations = result.rows.map((row) =>
      formatConversation(row, userId)
    );

    res.json({ success: true, conversations });
  } catch (error) {
    console.error("List user messages error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to load your conversations.",
    });
  }
});

/*
 * POST /api/messages/start
 * Open or create a conversation from a published property.
 * Body: { propertyId }
 */
router.post("/messages/start", async (req, res) => {
  const client = await pool.connect();

  try {
    const buyerId = req.messageUser.id;
    const propertyId = String(req.body?.propertyId || "").trim();

    if (!propertyId) {
      return res.status(400).json({
        success: false,
        message: "A property ID is required.",
      });
    }

    await client.query("BEGIN");

    const propertyResult = await client.query(
      `SELECT
         p."id",
         p."title",
         p."slug",
         p."ownerId",
         p."agentProfileId",
         p."status",
         p."agentProfileId" AS "profileId",
         ap."userId" AS "agentUserId"
       FROM "Property" p
       LEFT JOIN "AgentProfile" ap
         ON ap."id" = p."agentProfileId"
       WHERE p."id" = $1
       LIMIT 1`,
      [propertyId]
    );

    const property = propertyResult.rows[0];

    if (!property || String(property.status).toUpperCase() !== "PUBLISHED") {
      await client.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "This property is not available for messaging.",
      });
    }

    const contactId = property.agentUserId || property.ownerId;

    if (!contactId || String(contactId) === String(buyerId)) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        success: false,
        message: "You cannot start a conversation with yourself.",
      });
    }

    const contactResult = await client.query(
      `SELECT "id", "isActive"
       FROM "User"
       WHERE "id" = $1
       LIMIT 1`,
      [contactId]
    );

    if (!contactResult.rows[0] || !contactResult.rows[0].isActive) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "The property's contact is not currently available.",
      });
    }

    const existing = await client.query(
      `SELECT "id"
       FROM "UserConversation"
       WHERE "buyerId" = $1
         AND "contactId" = $2
         AND "propertyId" = $3
       LIMIT 1`,
      [buyerId, contactId, propertyId]
    );

    let conversationId = existing.rows[0]?.id;

    if (!conversationId) {
      conversationId = randomUUID();

      await client.query(
        `INSERT INTO "UserConversation"
          ("id", "buyerId", "contactId", "propertyId", "subject")
         VALUES ($1, $2, $3, $4, $5)`,
        [
          conversationId,
          buyerId,
          contactId,
          propertyId,
          property.title,
        ]
      );
    }

    await client.query(
      `INSERT INTO "UserConversationState"
         ("conversationId", "userId")
       VALUES ($1, $2), ($1, $3)
       ON CONFLICT ("conversationId", "userId") DO NOTHING`,
      [conversationId, buyerId, contactId]
    );

    await client.query("COMMIT");

    res.status(200).json({
      success: true,
      conversationId,
      message: "Conversation ready.",
    });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("Start user conversation error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to start this conversation.",
    });
  } finally {
    client.release();
  }
});

/*
 * GET /api/messages/:id
 * Get one conversation and its messages.
 */
router.get("/messages/:id", async (req, res) => {
  try {
    const userId = req.messageUser.id;
    const conversation = await getConversationForUser(req.params.id, userId);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    const result = await pool.query(
      `SELECT "id", "senderId", "content", "readAt", "createdAt"
       FROM "UserDirectMessage"
       WHERE "conversationId" = $1
       ORDER BY "createdAt" ASC, "id" ASC`,
      [conversation.id]
    );

    res.json({
      success: true,
      conversation: formatConversation(
        conversation,
        userId,
        result.rows.map((message) => formatMessage(message, userId))
      ),
    });
  } catch (error) {
    console.error("Get user conversation error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to load this conversation.",
    });
  }
});

/*
 * POST /api/messages/:id/messages
 * Send a message in a conversation.
 * Body: { content }
 */
router.post("/messages/:id/messages", async (req, res) => {
  const client = await pool.connect();

  try {
    const userId = req.messageUser.id;
    const content = String(req.body?.content || "").trim();

    if (!content) {
      return res.status(400).json({
        success: false,
        message: "Enter a message before sending.",
      });
    }

    if (content.length > 5000) {
      return res.status(400).json({
        success: false,
        message: "Messages cannot exceed 5,000 characters.",
      });
    }

    await client.query("BEGIN");

    const conversationResult = await client.query(
      `SELECT "id"
       FROM "UserConversation"
       WHERE "id" = $1
         AND ("buyerId" = $2 OR "contactId" = $2)
       FOR UPDATE`,
      [req.params.id, userId]
    );

    if (!conversationResult.rows[0]) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    const messageId = randomUUID();

    const inserted = await client.query(
      `INSERT INTO "UserDirectMessage"
         ("id", "conversationId", "senderId", "content")
       VALUES ($1, $2, $3, $4)
       RETURNING "id", "senderId", "content", "readAt", "createdAt"`,
      [messageId, req.params.id, userId, content]
    );

    await client.query(
      `UPDATE "UserConversation"
       SET "updatedAt" = NOW(), "lastMessageAt" = NOW()
       WHERE "id" = $1`,
      [req.params.id]
    );

    await client.query(
      `UPDATE "UserConversationState"
       SET "archived" = FALSE, "updatedAt" = NOW()
       WHERE "conversationId" = $1 AND "userId" = $2`,
      [req.params.id, userId]
    );

    await client.query("COMMIT");

    res.status(201).json({
      success: true,
      message: formatMessage(inserted.rows[0], userId),
    });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("Send user message error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to send your message.",
    });
  } finally {
    client.release();
  }
});

/*
 * PATCH /api/messages/:id/read
 * Mark messages received by the current user as read.
 */
router.patch("/messages/:id/read", async (req, res) => {
  try {
    const userId = req.messageUser.id;
    const conversation = await getConversationForUser(req.params.id, userId);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    await pool.query(
      `UPDATE "UserDirectMessage"
       SET "readAt" = NOW()
       WHERE "conversationId" = $1
         AND "senderId" <> $2
         AND "readAt" IS NULL`,
      [req.params.id, userId]
    );

    res.json({ success: true });
  } catch (error) {
    console.error("Mark conversation read error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to update message status.",
    });
  }
});

/*
 * PATCH /api/messages/:id/state
 * Body: { archived?: boolean, favourite?: boolean }
 */
router.patch("/messages/:id/state", async (req, res) => {
  try {
    const userId = req.messageUser.id;
    const conversation = await getConversationForUser(req.params.id, userId);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    const hasArchived = typeof req.body?.archived === "boolean";
    const hasFavourite = typeof req.body?.favourite === "boolean";

    if (!hasArchived && !hasFavourite) {
      return res.status(400).json({
        success: false,
        message: "Provide archived or favourite.",
      });
    }

    await pool.query(
      `INSERT INTO "UserConversationState"
         ("conversationId", "userId", "archived", "favourite")
       VALUES ($1, $2, $3, $4)
       ON CONFLICT ("conversationId", "userId")
       DO UPDATE SET
         "archived" = CASE WHEN $5 THEN EXCLUDED."archived"
                           ELSE "UserConversationState"."archived" END,
         "favourite" = CASE WHEN $6 THEN EXCLUDED."favourite"
                            ELSE "UserConversationState"."favourite" END,
         "updatedAt" = NOW()`,
      [
        req.params.id,
        userId,
        hasArchived ? req.body.archived : Boolean(conversation.archived),
        hasFavourite ? req.body.favourite : Boolean(conversation.favourite),
        hasArchived,
        hasFavourite,
      ]
    );

    res.json({ success: true });
  } catch (error) {
    console.error("Update conversation state error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to update this conversation.",
    });
  }
});

module.exports = router;
