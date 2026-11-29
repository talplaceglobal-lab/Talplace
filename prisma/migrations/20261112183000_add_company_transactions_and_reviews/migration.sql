-- CreateEnum
CREATE TYPE "CompanyTransactionStatus" AS ENUM ('COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "CompanyTransactionVerificationStatus" AS ENUM ('PENDING', 'VERIFIED', 'DISPUTED', 'REJECTED');

-- CreateEnum
CREATE TYPE "CompanyTransactionVerificationMethod" AS ENUM ('CUSTOMER_CONFIRMATION', 'ADMIN_REVIEW');

-- CreateTable
CREATE TABLE "CompanyTransaction" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "createdByUserId" TEXT NOT NULL,
    "authorizationId" TEXT NOT NULL,
    "transactionType" "ListingType" NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'NGN',
    "completedAt" TIMESTAMP(3) NOT NULL,
    "companyNameSnapshot" TEXT NOT NULL,
    "propertyTitleSnapshot" TEXT NOT NULL,
    "propertyAddressSnapshot" TEXT NOT NULL,
    "status" "CompanyTransactionStatus" NOT NULL DEFAULT 'COMPLETED',
    "verificationStatus" "CompanyTransactionVerificationStatus" NOT NULL DEFAULT 'PENDING',
    "verificationMethod" "CompanyTransactionVerificationMethod",
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompanyTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompanyTransactionEvidence" (
    "id" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "uploadedByUserId" TEXT NOT NULL,
    "evidenceType" VARCHAR(60) NOT NULL,
    "filePath" TEXT NOT NULL,
    "originalFilename" VARCHAR(255) NOT NULL,
    "mimeType" VARCHAR(100) NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CompanyTransactionEvidence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompanyTransactionVerification" (
    "id" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "actorUserId" TEXT NOT NULL,
    "method" "CompanyTransactionVerificationMethod" NOT NULL,
    "result" "CompanyTransactionVerificationStatus" NOT NULL,
    "note" VARCHAR(2000),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CompanyTransactionVerification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompanyReview" (
    "id" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "customerUserId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" VARCHAR(2000) NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'Pending',
    "reviewedByUserId" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompanyReview_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CompanyTransaction_companyId_completedAt_idx" ON "CompanyTransaction"("companyId", "completedAt");

-- CreateIndex
CREATE INDEX "CompanyTransaction_propertyId_idx" ON "CompanyTransaction"("propertyId");

-- CreateIndex
CREATE INDEX "CompanyTransaction_customerId_verificationStatus_idx" ON "CompanyTransaction"("customerId", "verificationStatus");

-- CreateIndex
CREATE INDEX "CompanyTransaction_status_verificationStatus_idx" ON "CompanyTransaction"("status", "verificationStatus");

-- CreateIndex
CREATE INDEX "CompanyTransaction_authorizationId_idx" ON "CompanyTransaction"("authorizationId");

-- CreateIndex
CREATE INDEX "CompanyTransactionEvidence_transactionId_createdAt_idx" ON "CompanyTransactionEvidence"("transactionId", "createdAt");

-- CreateIndex
CREATE INDEX "CompanyTransactionEvidence_uploadedByUserId_idx" ON "CompanyTransactionEvidence"("uploadedByUserId");

-- CreateIndex
CREATE INDEX "CompanyTransactionVerification_transactionId_createdAt_idx" ON "CompanyTransactionVerification"("transactionId", "createdAt");

-- CreateIndex
CREATE INDEX "CompanyTransactionVerification_actorUserId_idx" ON "CompanyTransactionVerification"("actorUserId");

-- CreateIndex
CREATE UNIQUE INDEX "CompanyReview_transactionId_key" ON "CompanyReview"("transactionId");

-- CreateIndex
CREATE INDEX "CompanyReview_companyId_status_createdAt_idx" ON "CompanyReview"("companyId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "CompanyReview_customerUserId_idx" ON "CompanyReview"("customerUserId");

-- CreateIndex
CREATE INDEX "CompanyReview_status_idx" ON "CompanyReview"("status");

-- AddForeignKey
ALTER TABLE "CompanyTransaction" ADD CONSTRAINT "CompanyTransaction_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyTransaction" ADD CONSTRAINT "CompanyTransaction_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyTransaction" ADD CONSTRAINT "CompanyTransaction_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyTransaction" ADD CONSTRAINT "CompanyTransaction_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyTransaction" ADD CONSTRAINT "CompanyTransaction_authorizationId_fkey" FOREIGN KEY ("authorizationId") REFERENCES "CompanyPropertyAuthorization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyTransactionEvidence" ADD CONSTRAINT "CompanyTransactionEvidence_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "CompanyTransaction"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyTransactionEvidence" ADD CONSTRAINT "CompanyTransactionEvidence_uploadedByUserId_fkey" FOREIGN KEY ("uploadedByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyTransactionVerification" ADD CONSTRAINT "CompanyTransactionVerification_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "CompanyTransaction"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyTransactionVerification" ADD CONSTRAINT "CompanyTransactionVerification_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyReview" ADD CONSTRAINT "CompanyReview_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "CompanyTransaction"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyReview" ADD CONSTRAINT "CompanyReview_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyReview" ADD CONSTRAINT "CompanyReview_customerUserId_fkey" FOREIGN KEY ("customerUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyReview" ADD CONSTRAINT "CompanyReview_reviewedByUserId_fkey" FOREIGN KEY ("reviewedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
