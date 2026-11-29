CREATE TABLE IF NOT EXISTS "SupportConversation" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
    "subject" VARCHAR(200) NOT NULL DEFAULT 'Live support',
    "status" VARCHAR(20) NOT NULL DEFAULT 'Open'
        CHECK ("status" IN ('Open', 'In Progress', 'Resolved')),
    "priority" VARCHAR(20) NOT NULL DEFAULT 'Normal'
        CHECK ("priority" IN ('Low', 'Normal', 'High', 'Urgent')),
    "assignedAdminId" TEXT REFERENCES "User"("id") ON DELETE SET NULL,
    "lastMessageAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "SupportMessage" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "conversationId" TEXT NOT NULL
        REFERENCES "SupportConversation"("id") ON DELETE CASCADE,
    "senderId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
    "senderRole" VARCHAR(10) NOT NULL
        CHECK ("senderRole" IN ('user', 'admin')),
    "body" TEXT NOT NULL
        CHECK (length(trim("body")) BETWEEN 1 AND 5000),
    "readAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "SupportConversation_userId_idx"
    ON "SupportConversation" ("userId");

CREATE INDEX IF NOT EXISTS "SupportConversation_lastMessageAt_idx"
    ON "SupportConversation" ("lastMessageAt" DESC);

CREATE INDEX IF NOT EXISTS "SupportMessage_conversationId_createdAt_idx"
    ON "SupportMessage" ("conversationId", "createdAt");

CREATE INDEX IF NOT EXISTS "SupportMessage_unread_idx"
    ON "SupportMessage" ("conversationId", "senderRole")
    WHERE "readAt" IS NULL;