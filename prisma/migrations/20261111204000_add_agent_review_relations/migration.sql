ALTER TABLE public."AgentReviews"
ADD COLUMN "agentProfileId" TEXT NOT NULL,
ADD COLUMN "customerUserId" TEXT NOT NULL;

ALTER TABLE public."AgentReviews"
ADD CONSTRAINT "AgentReviews_agentProfileId_fkey"
FOREIGN KEY ("agentProfileId")
REFERENCES public."AgentProfile"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;

ALTER TABLE public."AgentReviews"
ADD CONSTRAINT "AgentReviews_customerUserId_fkey"
FOREIGN KEY ("customerUserId")
REFERENCES public."User"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;

CREATE UNIQUE INDEX "AgentReviews_customerUserId_agentProfileId_key"
ON public."AgentReviews"("customerUserId", "agentProfileId");

CREATE INDEX "AgentReviews_agentProfileId_status_idx"
ON public."AgentReviews"("agentProfileId", "status");
