-- CreateEnum
CREATE TYPE "CompanyPropertyAuthorizationStatus" AS ENUM ('PENDING_OWNER_APPROVAL', 'ACTIVE', 'REJECTED', 'REVOKED', 'REMOVED');

-- CreateEnum
CREATE TYPE "CompanyPropertyAuthorizationSource" AS ENUM ('DIRECT_OWNER', 'AGENT_REPRESENTATION');

-- CreateTable
CREATE TABLE "CompanyPropertyAuthorization" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "representationAgreementId" TEXT,
    "status" "CompanyPropertyAuthorizationStatus" NOT NULL DEFAULT 'PENDING_OWNER_APPROVAL',
    "source" "CompanyPropertyAuthorizationSource" NOT NULL,
    "requestedByUserId" TEXT NOT NULL,
    "authorizedByUserId" TEXT,
    "authorizedAt" TIMESTAMP(3),
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    "revocationReason" TEXT,
    "removedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompanyPropertyAuthorization_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "CompanyPropertyAuthorization_source_agreement_check"
      CHECK (
        ("source" = 'DIRECT_OWNER' AND "representationAgreementId" IS NULL)
        OR
        ("source" = 'AGENT_REPRESENTATION' AND "representationAgreementId" IS NOT NULL)
      )
);

-- CreateIndex
CREATE INDEX "CompanyPropertyAuthorization_companyId_propertyId_status_idx" ON "CompanyPropertyAuthorization"("companyId", "propertyId", "status");

-- CreateIndex
CREATE INDEX "CompanyPropertyAuthorization_propertyId_status_idx" ON "CompanyPropertyAuthorization"("propertyId", "status");

-- CreateIndex
CREATE INDEX "CompanyPropertyAuthorization_representationAgreementId_idx" ON "CompanyPropertyAuthorization"("representationAgreementId");

-- CreateIndex
CREATE INDEX "CompanyPropertyAuthorization_requestedByUserId_idx" ON "CompanyPropertyAuthorization"("requestedByUserId");

-- CreateIndex
CREATE INDEX "CompanyPropertyAuthorization_authorizedByUserId_idx" ON "CompanyPropertyAuthorization"("authorizedByUserId");

-- AddForeignKey
ALTER TABLE "CompanyPropertyAuthorization" ADD CONSTRAINT "CompanyPropertyAuthorization_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyPropertyAuthorization" ADD CONSTRAINT "CompanyPropertyAuthorization_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyPropertyAuthorization" ADD CONSTRAINT "CompanyPropertyAuthorization_representationAgreementId_fkey" FOREIGN KEY ("representationAgreementId") REFERENCES "RepresentationAgreement"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyPropertyAuthorization" ADD CONSTRAINT "CompanyPropertyAuthorization_requestedByUserId_fkey" FOREIGN KEY ("requestedByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyPropertyAuthorization" ADD CONSTRAINT "CompanyPropertyAuthorization_authorizedByUserId_fkey" FOREIGN KEY ("authorizedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
