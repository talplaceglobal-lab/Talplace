CREATE TYPE "PropertyAvailabilityStatus" AS ENUM (
  'AVAILABLE',
  'RENTED',
  'SOLD',
  'UNAVAILABLE'
);

ALTER TABLE public."Property"
ADD COLUMN "availabilityStatus" "PropertyAvailabilityStatus"
NOT NULL DEFAULT 'AVAILABLE',
ADD COLUMN "availabilityUpdatedAt" TIMESTAMP(3)
NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE INDEX "Property_availabilityStatus_status_listingType_idx"
ON public."Property" ("availabilityStatus", "status", "listingType");
