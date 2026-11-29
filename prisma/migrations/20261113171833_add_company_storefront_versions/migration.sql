-- CreateEnum
CREATE TYPE "CompanyStorefrontReviewStatus" AS ENUM ('PENDING_REVIEW', 'APPROVED', 'CHANGES_REQUESTED', 'REJECTED');

-- CreateEnum
CREATE TYPE "PropertyOfferStatus" AS ENUM ('PENDING', 'COUNTERED', 'ACCEPTED', 'REJECTED', 'WITHDRAWN', 'EXPIRED');

-- CreateTable
CREATE TABLE "CompanyStorefront" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "draftContent" JSONB NOT NULL DEFAULT '{}',
    "nextVersion" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "CompanyStorefront_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompanyStorefrontVersion" (
    "id" TEXT NOT NULL,
    "storefrontId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "content" JSONB NOT NULL,
    "status" "CompanyStorefrontReviewStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
    "submittedById" TEXT NOT NULL,
    "reviewedById" TEXT,
    "submittedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" TIMESTAMPTZ(6),
    "reviewNote" TEXT,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CompanyStorefrontVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PropertyOfferResponse" (
    "id" TEXT NOT NULL,
    "offerId" TEXT NOT NULL,
    "responderId" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "message" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PropertyOfferResponse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PropertyOffer" (
    "id" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "buyerId" TEXT NOT NULL,
    "offeredPrice" DECIMAL(14,2) NOT NULL,
    "message" TEXT,
    "counterPrice" DECIMAL(14,2),
    "status" "PropertyOfferStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PropertyOffer_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CompanyStorefront_companyId_key" ON "CompanyStorefront"("companyId");

-- CreateIndex
CREATE INDEX "CompanyStorefront_updatedAt_idx" ON "CompanyStorefront"("updatedAt" DESC);

-- CreateIndex
CREATE INDEX "CompanyStorefrontVersion_status_submittedAt_idx" ON "CompanyStorefrontVersion"("status", "submittedAt" DESC);

-- CreateIndex
CREATE INDEX "CompanyStorefrontVersion_storefrontId_status_version_idx" ON "CompanyStorefrontVersion"("storefrontId", "status", "version" DESC);

-- CreateIndex
CREATE INDEX "CompanyStorefrontVersion_submittedById_idx" ON "CompanyStorefrontVersion"("submittedById");

-- CreateIndex
CREATE INDEX "CompanyStorefrontVersion_reviewedById_idx" ON "CompanyStorefrontVersion"("reviewedById");

-- CreateIndex
CREATE UNIQUE INDEX "CompanyStorefrontVersion_storefrontId_version_key" ON "CompanyStorefrontVersion"("storefrontId", "version");

-- CreateIndex
CREATE INDEX "PropertyOfferResponse_offerId_createdAt_idx" ON "PropertyOfferResponse"("offerId", "createdAt");

-- CreateIndex
CREATE INDEX "PropertyOffer_propertyId_status_idx" ON "PropertyOffer"("propertyId", "status");

-- CreateIndex
CREATE INDEX "PropertyOffer_buyerId_createdAt_idx" ON "PropertyOffer"("buyerId", "createdAt");

-- AddForeignKey
ALTER TABLE "CompanyStorefront" ADD CONSTRAINT "CompanyStorefront_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyStorefrontVersion" ADD CONSTRAINT "CompanyStorefrontVersion_storefrontId_fkey" FOREIGN KEY ("storefrontId") REFERENCES "CompanyStorefront"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyStorefrontVersion" ADD CONSTRAINT "CompanyStorefrontVersion_submittedById_fkey" FOREIGN KEY ("submittedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyStorefrontVersion" ADD CONSTRAINT "CompanyStorefrontVersion_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PropertyOfferResponse" ADD CONSTRAINT "PropertyOfferResponse_offerId_fkey" FOREIGN KEY ("offerId") REFERENCES "PropertyOffer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PropertyOfferResponse" ADD CONSTRAINT "PropertyOfferResponse_responderId_fkey" FOREIGN KEY ("responderId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PropertyOffer" ADD CONSTRAINT "PropertyOffer_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PropertyOffer" ADD CONSTRAINT "PropertyOffer_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
