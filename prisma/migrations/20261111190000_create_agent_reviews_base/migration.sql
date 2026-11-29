CREATE TABLE IF NOT EXISTS public."AgentReviews" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "customer" VARCHAR(150) NOT NULL,
    "agent" VARCHAR(150) NOT NULL,
    "rating" SMALLINT NOT NULL,
    "comment" TEXT NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'Pending',
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AgentReviews_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "AgentReviews_createdAt_idx"
ON public."AgentReviews"("createdAt" DESC);

CREATE INDEX IF NOT EXISTS "AgentReviews_status_idx"
ON public."AgentReviews"("status");