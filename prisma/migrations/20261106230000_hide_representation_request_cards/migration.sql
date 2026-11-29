ALTER TABLE public."RepresentationRequest"
ADD COLUMN "hiddenByAgentUserIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];