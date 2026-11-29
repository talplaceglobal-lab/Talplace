-- Restore missing representation and agent verification schema.
-- IF NOT EXISTS guards preserve existing Neon tables and columns.

-- Agent verification enum
DO $$
BEGIN
    CREATE TYPE "AgentVerificationStatus" AS ENUM (
        'PENDING',
        'VERIFIED',
        'REJECTED',
        'SUSPENDED',
        'REVOKED'
    );
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- Representation request enum
DO $$
BEGIN
    CREATE TYPE "RepresentationRequestStatus" AS ENUM (
        'PENDING',
        'ACCEPTED',
        'REJECTED',
        'WITHDRAWN',
        'EXPIRED'
    );
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- Restore missing AgentProfile verification columns.
ALTER TABLE "AgentProfile"
    ADD COLUMN IF NOT EXISTS "verificationStatus"
        "AgentVerificationStatus" NOT NULL DEFAULT 'PENDING',
    ADD COLUMN IF NOT EXISTS "verifiedAt" TIMESTAMP(3),
    ADD COLUMN IF NOT EXISTS "verifiedById" TEXT,
    ADD COLUMN IF NOT EXISTS "rejectionReason" TEXT;

-- RepresentationRequest
CREATE TABLE IF NOT EXISTS "RepresentationRequest" (
    "id" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "agentProfileId" TEXT NOT NULL,
    "proposedCommission" DECIMAL(5,2) NOT NULL,
    "message" TEXT NOT NULL,
    "status" "RepresentationRequestStatus" NOT NULL DEFAULT 'PENDING',
    "ownerResponse" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RepresentationRequest_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "RepresentationRequest_propertyId_fkey"
        FOREIGN KEY ("propertyId") REFERENCES "Property"("id")
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "RepresentationRequest_agentProfileId_fkey"
        FOREIGN KEY ("agentProfileId") REFERENCES "AgentProfile"("id")
        ON DELETE CASCADE ON UPDATE CASCADE
);

-- RepresentationAgreement
CREATE TABLE IF NOT EXISTS "RepresentationAgreement" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "agentProfileId" TEXT NOT NULL,
    "commissionPercent" DECIMAL(5,2) NOT NULL,
    "commissionBasis" TEXT NOT NULL DEFAULT 'SALE_PRICE',
    "exclusivity" BOOLEAN NOT NULL DEFAULT false,
    "terms" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING_ACCEPTANCE',
    "ownerAcceptedAt" TIMESTAMP(3),
    "agentAcceptedAt" TIMESTAMP(3),
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "paymentCondition" TEXT NOT NULL DEFAULT 'AFTER_COMPLETION',
    "paymentNotes" TEXT,
    "termsVersion" INTEGER NOT NULL DEFAULT 1,
    "ownerAcceptedVersion" INTEGER,
    "agentAcceptedVersion" INTEGER,
    "finalizedAt" TIMESTAMP(3),
    "activatedAt" TIMESTAMP(3),
    "durationDays" INTEGER,

    CONSTRAINT "RepresentationAgreement_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "RepresentationAgreement_requestId_fkey"
        FOREIGN KEY ("requestId") REFERENCES "RepresentationRequest"("id")
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "RepresentationAgreement_propertyId_fkey"
        FOREIGN KEY ("propertyId") REFERENCES "Property"("id")
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "RepresentationAgreement_agentProfileId_fkey"
        FOREIGN KEY ("agentProfileId") REFERENCES "AgentProfile"("id")
        ON DELETE CASCADE ON UPDATE CASCADE
);

-- RepresentationNegotiation
CREATE TABLE IF NOT EXISTS "RepresentationNegotiation" (
    "id" TEXT NOT NULL,
    "agreementId" TEXT NOT NULL,
    "proposerId" TEXT NOT NULL,
    "commissionPercent" DECIMAL(5,2) NOT NULL,
    "commissionBasis" TEXT NOT NULL DEFAULT 'SALE_PRICE',
    "durationDays" INTEGER NOT NULL,
    "exclusivity" BOOLEAN NOT NULL DEFAULT false,
    "paymentCondition" TEXT NOT NULL DEFAULT 'AFTER_COMPLETION',
    "paymentNotes" TEXT,
    "terms" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PROPOSED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "termsVersion" INTEGER NOT NULL DEFAULT 1,
    "respondedAt" TIMESTAMP(3),
    "responseNote" TEXT,

    CONSTRAINT "RepresentationNegotiation_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "RepresentationNegotiation_agreementId_fkey"
        FOREIGN KEY ("agreementId") REFERENCES "RepresentationAgreement"("id")
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "RepresentationNegotiation_proposerId_fkey"
        FOREIGN KEY ("proposerId") REFERENCES "User"("id")
        ON DELETE CASCADE ON UPDATE CASCADE
);

-- Request indexes
CREATE INDEX IF NOT EXISTS "RepresentationRequest_propertyId_agentProfileId_idx"
    ON "RepresentationRequest"("propertyId", "agentProfileId");

CREATE INDEX IF NOT EXISTS "RepresentationRequest_propertyId_status_idx"
    ON "RepresentationRequest"("propertyId", "status");

CREATE INDEX IF NOT EXISTS "RepresentationRequest_agentProfileId_status_idx"
    ON "RepresentationRequest"("agentProfileId", "status");

-- Agreement indexes
CREATE UNIQUE INDEX IF NOT EXISTS "RepresentationAgreement_requestId_key"
    ON "RepresentationAgreement"("requestId");

CREATE INDEX IF NOT EXISTS "RepresentationAgreement_propertyId_status_idx"
    ON "RepresentationAgreement"("propertyId", "status");

CREATE INDEX IF NOT EXISTS "RepresentationAgreement_agentProfileId_status_idx"
    ON "RepresentationAgreement"("agentProfileId", "status");

-- Negotiation indexes
CREATE INDEX IF NOT EXISTS "RepresentationNegotiation_agreementId_createdAt_idx"
    ON "RepresentationNegotiation"("agreementId", "createdAt");

CREATE INDEX IF NOT EXISTS "RepresentationNegotiation_agreementId_termsVersion_idx"
    ON "RepresentationNegotiation"("agreementId", "termsVersion");

CREATE INDEX IF NOT EXISTS "RepresentationNegotiation_proposerId_idx"
    ON "RepresentationNegotiation"("proposerId");