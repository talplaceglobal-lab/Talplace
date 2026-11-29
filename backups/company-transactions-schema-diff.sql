-- CreateEnum
CREATE TYPE "PropertyOfferStatus" AS ENUM ('PENDING', 'COUNTERED', 'ACCEPTED', 'REJECTED', 'WITHDRAWN', 'EXPIRED');

-- CreateEnum
CREATE TYPE "CompanyTransactionStatus" AS ENUM ('COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "CompanyTransactionVerificationStatus" AS ENUM ('PENDING', 'VERIFIED', 'DISPUTED', 'REJECTED');

-- CreateEnum
CREATE TYPE "CompanyTransactionVerificationMethod" AS ENUM ('CUSTOMER_CONFIRMATION', 'ADMIN_REVIEW');

-- DropForeignKey
ALTER TABLE "AgentPropertyRepost" DROP CONSTRAINT "AgentPropertyRepost_agreementId_fkey";

-- DropForeignKey
ALTER TABLE "AgentPropertyRepost" DROP CONSTRAINT "AgentPropertyRepost_propertyId_fkey";

-- DropForeignKey
ALTER TABLE "UserConversation" DROP CONSTRAINT "UserConversation_buyerId_fkey";

-- DropForeignKey
ALTER TABLE "UserConversation" DROP CONSTRAINT "UserConversation_contactId_fkey";

-- DropForeignKey
ALTER TABLE "UserConversation" DROP CONSTRAINT "UserConversation_propertyId_fkey";

-- DropForeignKey
ALTER TABLE "UserConversationState" DROP CONSTRAINT "UserConversationState_conversationId_fkey";

-- DropForeignKey
ALTER TABLE "UserConversationState" DROP CONSTRAINT "UserConversationState_userId_fkey";

-- DropForeignKey
ALTER TABLE "UserDirectMessage" DROP CONSTRAINT "UserDirectMessage_conversationId_fkey";

-- DropForeignKey
ALTER TABLE "UserDirectMessage" DROP CONSTRAINT "UserDirectMessage_senderId_fkey";

-- DropForeignKey
ALTER TABLE "UserNotification" DROP CONSTRAINT "UserNotification_userId_fkey";

-- DropIndex
DROP INDEX "AgentApplication_one_pending_per_user_idx";

-- AlterTable
ALTER TABLE "RepresentationAgreement" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- AlterTable
ALTER TABLE "RepresentationRequest" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- DropTable
DROP TABLE "CareerOpportunity";

-- DropTable
DROP TABLE "CareerProgram";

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
CREATE INDEX "PropertyOfferResponse_offerId_createdAt_idx" ON "PropertyOfferResponse"("offerId", "createdAt");

-- CreateIndex
CREATE INDEX "PropertyOffer_propertyId_status_idx" ON "PropertyOffer"("propertyId", "status");

-- CreateIndex
CREATE INDEX "PropertyOffer_buyerId_createdAt_idx" ON "PropertyOffer"("buyerId", "createdAt");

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

-- CreateIndex
CREATE UNIQUE INDEX "AgentApplication_one_pending_per_user_idx" ON "AgentApplication"("userId") WHERE ("userId" IS NOT NULL AND "status" = 'Pending');

-- AddForeignKey
ALTER TABLE "PropertyOfferResponse" ADD CONSTRAINT "PropertyOfferResponse_offerId_fkey" FOREIGN KEY ("offerId") REFERENCES "PropertyOffer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PropertyOfferResponse" ADD CONSTRAINT "PropertyOfferResponse_responderId_fkey" FOREIGN KEY ("responderId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PropertyOffer" ADD CONSTRAINT "PropertyOffer_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PropertyOffer" ADD CONSTRAINT "PropertyOffer_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgentPropertyRepost" ADD CONSTRAINT "AgentPropertyRepost_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgentPropertyRepost" ADD CONSTRAINT "AgentPropertyRepost_agreementId_fkey" FOREIGN KEY ("agreementId") REFERENCES "RepresentationAgreement"("id") ON DELETE CASCADE ON UPDATE CASCADE;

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

-- AddForeignKey
ALTER TABLE "UserConversation" ADD CONSTRAINT "UserConversation_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserConversation" ADD CONSTRAINT "UserConversation_contactId_fkey" FOREIGN KEY ("contactId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserConversation" ADD CONSTRAINT "UserConversation_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserConversationState" ADD CONSTRAINT "UserConversationState_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "UserConversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserConversationState" ADD CONSTRAINT "UserConversationState_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserDirectMessage" ADD CONSTRAINT "UserDirectMessage_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "UserConversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserDirectMessage" ADD CONSTRAINT "UserDirectMessage_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserNotification" ADD CONSTRAINT "UserNotification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
