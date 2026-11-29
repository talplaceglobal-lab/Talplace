-- CreateEnum
CREATE TYPE "CompanyStatus" AS ENUM ('PENDING_REVIEW', 'APPROVED', 'REJECTED', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "CompanyMemberRole" AS ENUM ('OWNER', 'ADMIN', 'MEMBER');

-- CreateEnum
CREATE TYPE "CompanyDocumentType" AS ENUM ('REGISTRATION_CERTIFICATE', 'SUPPORTING_PROOF');

-- CreateEnum
CREATE TYPE "PropertyOfferStatus" AS ENUM ('PENDING', 'COUNTERED', 'ACCEPTED', 'REJECTED', 'WITHDRAWN', 'EXPIRED');

-- DropForeignKey
ALTER TABLE "AgentApplication" DROP CONSTRAINT "AgentApplication_userId_fkey";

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

-- AlterTable
ALTER TABLE "RepresentationAgreement" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- AlterTable
ALTER TABLE "RepresentationRequest" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- DropTable
DROP TABLE "AgentApplication";

-- DropTable
DROP TABLE "CareerOpportunity";

-- DropTable
DROP TABLE "CareerProgram";

-- DropTable
DROP TABLE "ContactEnquiry";

-- DropTable
DROP TABLE "UserConversation";

-- DropTable
DROP TABLE "UserConversationState";

-- DropTable
DROP TABLE "UserDirectMessage";

-- DropTable
DROP TABLE "UserNotification";

-- CreateTable
CREATE TABLE "Company" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "slug" VARCHAR(180) NOT NULL,
    "registrationNumber" VARCHAR(100),
    "email" VARCHAR(255),
    "phone" VARCHAR(50),
    "website" VARCHAR(255),
    "address" TEXT NOT NULL,
    "city" VARCHAR(100),
    "state" VARCHAR(100),
    "country" VARCHAR(100) NOT NULL DEFAULT 'Nigeria',
    "description" TEXT NOT NULL DEFAULT '',
    "logoPath" TEXT,
    "status" "CompanyStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
    "rejectionReason" TEXT,
    "submittedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" TIMESTAMPTZ(6),
    "reviewedById" TEXT,
    "suspendedAt" TIMESTAMPTZ(6),
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "Company_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompanyMember" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "CompanyMemberRole" NOT NULL DEFAULT 'MEMBER',
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "CompanyMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompanyDocument" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "type" "CompanyDocumentType" NOT NULL,
    "filePath" TEXT NOT NULL,
    "originalFileName" VARCHAR(255) NOT NULL,
    "mimeType" VARCHAR(150) NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "uploadedById" TEXT NOT NULL,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMPTZ(6),
    "reviewNote" TEXT,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CompanyDocument_pkey" PRIMARY KEY ("id")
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
CREATE UNIQUE INDEX "Company_slug_key" ON "Company"("slug");

-- CreateIndex
CREATE INDEX "Company_createdById_idx" ON "Company"("createdById");

-- CreateIndex
CREATE INDEX "Company_status_createdAt_idx" ON "Company"("status", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "Company_name_idx" ON "Company"("name");

-- CreateIndex
CREATE INDEX "CompanyMember_userId_idx" ON "CompanyMember"("userId");

-- CreateIndex
CREATE INDEX "CompanyMember_companyId_role_idx" ON "CompanyMember"("companyId", "role");

-- CreateIndex
CREATE UNIQUE INDEX "CompanyMember_companyId_userId_key" ON "CompanyMember"("companyId", "userId");

-- CreateIndex
CREATE INDEX "CompanyDocument_companyId_type_idx" ON "CompanyDocument"("companyId", "type");

-- CreateIndex
CREATE INDEX "CompanyDocument_uploadedById_idx" ON "CompanyDocument"("uploadedById");

-- CreateIndex
CREATE INDEX "PropertyOfferResponse_offerId_createdAt_idx" ON "PropertyOfferResponse"("offerId", "createdAt");

-- CreateIndex
CREATE INDEX "PropertyOffer_propertyId_status_idx" ON "PropertyOffer"("propertyId", "status");

-- CreateIndex
CREATE INDEX "PropertyOffer_buyerId_createdAt_idx" ON "PropertyOffer"("buyerId", "createdAt");

-- AddForeignKey
ALTER TABLE "Company" ADD CONSTRAINT "Company_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Company" ADD CONSTRAINT "Company_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyMember" ADD CONSTRAINT "CompanyMember_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyMember" ADD CONSTRAINT "CompanyMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyDocument" ADD CONSTRAINT "CompanyDocument_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyDocument" ADD CONSTRAINT "CompanyDocument_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyDocument" ADD CONSTRAINT "CompanyDocument_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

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
