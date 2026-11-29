-- Add optional company category and operating areas.
ALTER TABLE "Company"
ADD COLUMN "category" VARCHAR(60),
ADD COLUMN "operatingAreas" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];