-- Add proposal version tracking and response details.
ALTER TABLE public."RepresentationNegotiation"
ADD COLUMN IF NOT EXISTS "termsVersion" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN IF NOT EXISTS "respondedAt" TIMESTAMP(3),
ADD COLUMN IF NOT EXISTS "responseNote" TEXT;

-- Backfill historical proposals.
-- The initial agreement is version 1, so the first negotiation is version 2.
WITH numbered_proposals AS (
    SELECT
        "id",
        ROW_NUMBER() OVER (
            PARTITION BY "agreementId"
            ORDER BY "createdAt" ASC, "id" ASC
        ) + 1 AS version_number
    FROM public."RepresentationNegotiation"
)
UPDATE public."RepresentationNegotiation" AS rn
SET "termsVersion" = numbered_proposals.version_number
FROM numbered_proposals
WHERE rn."id" = numbered_proposals."id";

-- Index proposal versions within each agreement.
CREATE INDEX IF NOT EXISTS
"RepresentationNegotiation_agreementId_termsVersion_idx"
ON public."RepresentationNegotiation" ("agreementId", "termsVersion");