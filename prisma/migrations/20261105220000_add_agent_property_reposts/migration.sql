-- CreateEnum
CREATE TYPE "AgentPropertyRepostStatus" AS ENUM (
  'DRAFT',
  'PENDING_REVIEW',
  'APPROVED',
  'REJECTED',
  'ARCHIVED'
);

-- CreateTable
CREATE TABLE public."AgentPropertyRepost" (
  "id" TEXT NOT NULL,
  "propertyId" TEXT NOT NULL,
  "agentProfileId" TEXT NOT NULL,
  "agreementId" TEXT NOT NULL,

  "title" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "type" "PropertyType" NOT NULL,
  "listingType" "ListingType" NOT NULL,
  "price" DECIMAL(14,2) NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'NGN',
  "address" TEXT NOT NULL,
  "city" TEXT NOT NULL,
  "state" TEXT NOT NULL,
  "country" TEXT NOT NULL DEFAULT 'Nigeria',

  "bedrooms" INTEGER,
  "bathrooms" INTEGER,
  "toilets" INTEGER,
  "parkingSpaces" INTEGER,
  "area" DECIMAL(12,2),
  "areaUnit" TEXT DEFAULT 'sqm',
  "furnished" BOOLEAN NOT NULL DEFAULT false,
  "pricePeriod" TEXT,
  "yearBuilt" INTEGER,
  "amenities" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "priceNegotiable" BOOLEAN NOT NULL DEFAULT false,
  "isQuickSale" BOOLEAN NOT NULL DEFAULT false,

  "status" "AgentPropertyRepostStatus" NOT NULL DEFAULT 'DRAFT',
  "submittedAt" TIMESTAMP(3),
  "reviewedAt" TIMESTAMP(3),
  "reviewedById" TEXT,
  "rejectionReason" TEXT,
  "publishedAt" TIMESTAMP(3),

  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "AgentPropertyRepost_pkey"
    PRIMARY KEY ("id"),

  CONSTRAINT "AgentPropertyRepost_slug_key"
    UNIQUE ("slug"),

  CONSTRAINT "AgentPropertyRepost_propertyId_fkey"
    FOREIGN KEY ("propertyId")
    REFERENCES public."Property"("id")
    ON DELETE RESTRICT
    ON UPDATE CASCADE,

  CONSTRAINT "AgentPropertyRepost_agentProfileId_fkey"
    FOREIGN KEY ("agentProfileId")
    REFERENCES public."AgentProfile"("id")
    ON DELETE CASCADE
    ON UPDATE CASCADE,

  CONSTRAINT "AgentPropertyRepost_agreementId_fkey"
    FOREIGN KEY ("agreementId")
    REFERENCES public."RepresentationAgreement"("id")
    ON DELETE RESTRICT
    ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE public."AgentPropertyRepostMedia" (
  "id" TEXT NOT NULL,
  "repostId" TEXT NOT NULL,
  "mediaType" TEXT NOT NULL,
  "url" TEXT NOT NULL,
  "publicId" TEXT,
  "privatePublicId" TEXT,
  "privateFormat" TEXT,
  "altText" TEXT,
  "position" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "AgentPropertyRepostMedia_pkey"
    PRIMARY KEY ("id"),

  CONSTRAINT "AgentPropertyRepostMedia_repostId_fkey"
    FOREIGN KEY ("repostId")
    REFERENCES public."AgentPropertyRepost"("id")
    ON DELETE CASCADE
    ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "AgentPropertyRepost_propertyId_status_idx"
  ON public."AgentPropertyRepost"("propertyId", "status");

CREATE INDEX "AgentPropertyRepost_agentProfileId_status_idx"
  ON public."AgentPropertyRepost"("agentProfileId", "status");

CREATE INDEX "AgentPropertyRepost_agreementId_idx"
  ON public."AgentPropertyRepost"("agreementId");

CREATE INDEX "AgentPropertyRepost_status_submittedAt_idx"
  ON public."AgentPropertyRepost"("status", "submittedAt");

CREATE INDEX "AgentPropertyRepostMedia_repostId_position_idx"
  ON public."AgentPropertyRepostMedia"("repostId", "position");
