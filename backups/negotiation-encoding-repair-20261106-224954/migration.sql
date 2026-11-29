ALTER TABLE public."RepresentationNegotiation"
ADD COLUMN "hiddenByUserIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
