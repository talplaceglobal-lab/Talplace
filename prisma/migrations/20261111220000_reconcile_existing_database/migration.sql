-- AlterTable
ALTER TABLE "public"."HeroSlide" ADD COLUMN     "images" JSONB NOT NULL DEFAULT '[]',
ALTER COLUMN "updatedAt" SET DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "public"."Property" ADD COLUMN     "amenities" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "isNewHome" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isQuickSale" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "priceNegotiable" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "pricePeriod" TEXT,
ADD COLUMN     "rejectedAt" TIMESTAMP(3),
ADD COLUMN     "rejectionReason" TEXT,
ADD COLUMN     "reported" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "reportedAt" TIMESTAMP(3),
ADD COLUMN     "verified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "verifiedAt" TIMESTAMP(3),
ADD COLUMN     "yearBuilt" INTEGER;

-- AlterTable
ALTER TABLE "public"."PropertyImage" ADD COLUMN     "privateFormat" TEXT;

-- AlterTable
ALTER TABLE "public"."PropertyVideo" ADD COLUMN     "privateFormat" TEXT;

-- AlterTable
ALTER TABLE "public"."RepresentationAgreement" ALTER COLUMN "updatedAt" SET DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "public"."RepresentationRequest" ALTER COLUMN "updatedAt" SET DEFAULT CURRENT_TIMESTAMP;

-- CreateTable
CREATE TABLE "public"."AdminNotifications" (
    "id" TEXT NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "message" TEXT NOT NULL,
    "type" VARCHAR(40) NOT NULL DEFAULT 'system',
    "priority" VARCHAR(20) NOT NULL DEFAULT 'medium',
    "href" TEXT NOT NULL DEFAULT '/admin',
    "relatedId" TEXT,
    "relatedType" VARCHAR(60),
    "unread" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "readAt" TIMESTAMPTZ(6),

    CONSTRAINT "AdminNotifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."AdminPasswordResetToken" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminPasswordResetToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."AdminProfiles" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "userId" TEXT NOT NULL,
    "bio" VARCHAR(500) NOT NULL DEFAULT '',
    "photoUrl" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminProfiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."AdminRoles" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" TEXT NOT NULL,
    "permissions" JSONB NOT NULL DEFAULT '[]',
    "status" VARCHAR(10) NOT NULL DEFAULT 'Active',
    "system" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminRoles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."AgentApplication" (
    "id" BIGSERIAL NOT NULL,
    "fullName" VARCHAR(160) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "phone" VARCHAR(40) NOT NULL,
    "agency" VARCHAR(180),
    "location" VARCHAR(180) NOT NULL,
    "experience" VARCHAR(60) NOT NULL,
    "specialty" VARCHAR(100) NOT NULL,
    "bio" TEXT NOT NULL,
    "idType" VARCHAR(80) NOT NULL,
    "idNumber" TEXT NOT NULL,
    "idDocumentPath" TEXT NOT NULL,
    "status" VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    "adminNote" TEXT,
    "reviewedBy" TEXT,
    "reviewedAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userId" TEXT,

    CONSTRAINT "AgentApplication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."CareerOpportunity" (
    "id" SERIAL NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "category" VARCHAR(30) NOT NULL,
    "department" VARCHAR(120) NOT NULL,
    "type" VARCHAR(80) NOT NULL,
    "location" VARCHAR(200) NOT NULL,
    "description" TEXT NOT NULL,
    "requirements" JSONB NOT NULL DEFAULT '[]',
    "emailSubject" VARCHAR(250) NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'Active',
    "createdAt" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CareerOpportunity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."CareerProgram" (
    "id" SERIAL NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "tag" VARCHAR(100) NOT NULL,
    "description" TEXT NOT NULL,
    "details" TEXT NOT NULL,
    "action" VARCHAR(150) NOT NULL,
    "subject" VARCHAR(250) NOT NULL,
    "icon" VARCHAR(80) NOT NULL DEFAULT 'Lightbulb',
    "status" VARCHAR(20) NOT NULL DEFAULT 'Active',
    "createdAt" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CareerProgram_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."CompanyProfile" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "companyName" VARCHAR(150) NOT NULL DEFAULT 'TALPLACE',
    "email" VARCHAR(255) NOT NULL DEFAULT '',
    "phone" VARCHAR(50) NOT NULL DEFAULT '',
    "website" VARCHAR(255) NOT NULL DEFAULT '',
    "address" TEXT NOT NULL DEFAULT '',
    "description" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CompanyProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ContactEnquiry" (
    "id" BIGSERIAL NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "phone" VARCHAR(40),
    "subject" VARCHAR(100) NOT NULL DEFAULT 'General Enquiry',
    "message" TEXT NOT NULL,
    "status" VARCHAR(40) NOT NULL DEFAULT 'Submitted',
    "admin_notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContactEnquiry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."CustomerReviews" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "customer" VARCHAR(150) NOT NULL,
    "subject" VARCHAR(200) NOT NULL,
    "rating" SMALLINT NOT NULL,
    "comment" TEXT NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'Pending',
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CustomerReviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."DashboardActivities" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "type" VARCHAR(60) NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "userId" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DashboardActivities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."FAQ" (
    "id" TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
    "question" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'General',
    "status" TEXT NOT NULL DEFAULT 'Draft',
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FAQ_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Invoices" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "invoiceNumber" VARCHAR(100) NOT NULL,
    "userId" TEXT,
    "description" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'NGN',
    "status" VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    "dueAt" TIMESTAMPTZ(6),
    "paidAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Invoices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ManagementTeam" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "email" TEXT,
    "bio" TEXT NOT NULL,
    "image" TEXT,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'Active',
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ManagementTeam_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."MisconductReport" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "reporterId" TEXT NOT NULL,
    "reportedUserId" TEXT,
    "propertyId" TEXT,
    "title" VARCHAR(200) NOT NULL,
    "description" TEXT NOT NULL,
    "category" VARCHAR(80) NOT NULL,
    "reportedUserName" VARCHAR(200),
    "reportedUserEmail" VARCHAR(320),
    "reportedUserRole" VARCHAR(50),
    "location" VARCHAR(200),
    "priority" VARCHAR(20) NOT NULL DEFAULT 'Medium',
    "status" VARCHAR(30) NOT NULL DEFAULT 'Pending',
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MisconductReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."MisconductReportAttachment" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "reportId" UUID NOT NULL,
    "uploadedById" TEXT NOT NULL,
    "fileName" VARCHAR(255) NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "mimeType" VARCHAR(150),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MisconductReportAttachment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."MisconductReportMessage" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "reportId" UUID NOT NULL,
    "senderId" TEXT NOT NULL,
    "senderRole" VARCHAR(20) NOT NULL,
    "message" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MisconductReportMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."MisconductReportNote" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "reportId" UUID NOT NULL,
    "authorId" TEXT NOT NULL,
    "note" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MisconductReportNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."OwnerReviews" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "customer" VARCHAR(150) NOT NULL,
    "owner" VARCHAR(200) NOT NULL,
    "rating" SMALLINT NOT NULL,
    "comment" TEXT NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'Pending',
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OwnerReviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."PlatformSettings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "platformName" VARCHAR(150) NOT NULL DEFAULT 'TALPLACE',
    "supportEmail" VARCHAR(255) NOT NULL DEFAULT 'support@talplace.com',
    "supportPhone" VARCHAR(50) NOT NULL DEFAULT '+234 800 000 0000',
    "currency" VARCHAR(10) NOT NULL DEFAULT 'NGN',
    "timezone" VARCHAR(100) NOT NULL DEFAULT 'Africa/Lagos',
    "allowRegistration" BOOLEAN NOT NULL DEFAULT true,
    "requireEmailVerification" BOOLEAN NOT NULL DEFAULT true,
    "requireAgentVerification" BOOLEAN NOT NULL DEFAULT true,
    "autoApproveListings" BOOLEAN NOT NULL DEFAULT false,
    "allowShortlet" BOOLEAN NOT NULL DEFAULT true,
    "allowPropertyRent" BOOLEAN NOT NULL DEFAULT true,
    "allowPropertySale" BOOLEAN NOT NULL DEFAULT true,
    "maxImages" INTEGER NOT NULL DEFAULT 10,
    "maintenanceMode" BOOLEAN NOT NULL DEFAULT false,
    "emailNotifications" BOOLEAN NOT NULL DEFAULT true,
    "inspectionNotifications" BOOLEAN NOT NULL DEFAULT true,
    "messageNotifications" BOOLEAN NOT NULL DEFAULT true,
    "newUserAlerts" BOOLEAN NOT NULL DEFAULT true,
    "twoFactorAuth" BOOLEAN NOT NULL DEFAULT false,
    "sessionTimeout" INTEGER NOT NULL DEFAULT 30,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlatformSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."PlatformTransactions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "reference" VARCHAR(150) NOT NULL,
    "userId" TEXT,
    "amount" DECIMAL(14,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'NGN',
    "type" VARCHAR(40) NOT NULL DEFAULT 'OTHER',
    "status" VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    "description" TEXT NOT NULL DEFAULT '',
    "paidAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlatformTransactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."SupportConversation" (
    "id" TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
    "userId" TEXT NOT NULL,
    "subject" VARCHAR(200) NOT NULL DEFAULT 'Live support',
    "status" VARCHAR(20) NOT NULL DEFAULT 'Open',
    "priority" VARCHAR(20) NOT NULL DEFAULT 'Normal',
    "assignedAdminId" TEXT,
    "lastMessageAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SupportConversation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."SupportMessage" (
    "id" TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
    "conversationId" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "senderRole" VARCHAR(10) NOT NULL,
    "body" TEXT NOT NULL,
    "readAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SupportMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."UserConversation" (
    "id" TEXT NOT NULL,
    "buyerId" TEXT NOT NULL,
    "contactId" TEXT NOT NULL,
    "propertyId" TEXT,
    "subject" TEXT,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastMessageAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserConversation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."UserConversationState" (
    "conversationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "archived" BOOLEAN NOT NULL DEFAULT false,
    "favourite" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserConversationState_pkey" PRIMARY KEY ("conversationId","userId")
);

-- CreateTable
CREATE TABLE "public"."UserDirectMessage" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "readAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserDirectMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."UserNotification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'general',
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "href" TEXT NOT NULL DEFAULT '/notifications',
    "readAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserNotification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."UserTrustedDevice" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "deviceName" TEXT NOT NULL,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserTrustedDevice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."password_reset_tokens" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "password_reset_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."user_sessions" (
    "sid" VARCHAR NOT NULL,
    "sess" JSON NOT NULL,
    "expire" TIMESTAMP(6) NOT NULL,

    CONSTRAINT "session_pkey" PRIMARY KEY ("sid")
);

-- CreateIndex
CREATE INDEX "AdminNotifications_createdAt_idx" ON "public"."AdminNotifications"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "AdminNotifications_type_idx" ON "public"."AdminNotifications"("type" ASC);

-- CreateIndex
CREATE INDEX "AdminNotifications_unread_idx" ON "public"."AdminNotifications"("unread" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "AdminPasswordResetToken_tokenHash_key" ON "public"."AdminPasswordResetToken"("tokenHash" ASC);

-- CreateIndex
CREATE INDEX "admin_password_reset_user_id_idx" ON "public"."AdminPasswordResetToken"("userId" ASC);

-- CreateIndex
CREATE INDEX "AdminProfiles_userId_idx" ON "public"."AdminProfiles"("userId" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "AdminProfiles_userId_key" ON "public"."AdminProfiles"("userId" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "AgentApplication_one_pending_per_user_idx" ON "public"."AgentApplication"("userId" ASC) WHERE (("userId" IS NOT NULL) AND ((status)::text = 'Pending'::text));

-- CreateIndex
CREATE INDEX "AgentApplication_status_createdAt_idx" ON "public"."AgentApplication"("status" ASC, "createdAt" DESC);

-- CreateIndex
CREATE INDEX "AgentApplication_userId_idx" ON "public"."AgentApplication"("userId" ASC);

-- CreateIndex
CREATE INDEX "idx_contact_enquiry_created_at" ON "public"."ContactEnquiry"("created_at" DESC);

-- CreateIndex
CREATE INDEX "idx_contact_enquiry_status" ON "public"."ContactEnquiry"("status" ASC);

-- CreateIndex
CREATE INDEX "CustomerReviews_createdAt_idx" ON "public"."CustomerReviews"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "CustomerReviews_status_idx" ON "public"."CustomerReviews"("status" ASC);

-- CreateIndex
CREATE INDEX "DashboardActivities_createdAt_idx" ON "public"."DashboardActivities"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "FAQ_category_idx" ON "public"."FAQ"("category" ASC);

-- CreateIndex
CREATE INDEX "FAQ_createdAt_idx" ON "public"."FAQ"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "FAQ_status_idx" ON "public"."FAQ"("status" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "Invoices_invoiceNumber_key" ON "public"."Invoices"("invoiceNumber" ASC);

-- CreateIndex
CREATE INDEX "Invoices_status_createdAt_idx" ON "public"."Invoices"("status" ASC, "createdAt" ASC);

-- CreateIndex
CREATE INDEX "ManagementTeam_featured_idx" ON "public"."ManagementTeam"("featured" ASC);

-- CreateIndex
CREATE INDEX "ManagementTeam_status_idx" ON "public"."ManagementTeam"("status" ASC);

-- CreateIndex
CREATE INDEX "MisconductReport_createdAt_idx" ON "public"."MisconductReport"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "MisconductReport_reporterId_idx" ON "public"."MisconductReport"("reporterId" ASC);

-- CreateIndex
CREATE INDEX "MisconductReport_status_idx" ON "public"."MisconductReport"("status" ASC);

-- CreateIndex
CREATE INDEX "MisconductReportAttachment_reportId_idx" ON "public"."MisconductReportAttachment"("reportId" ASC);

-- CreateIndex
CREATE INDEX "MisconductReportMessage_reportId_idx" ON "public"."MisconductReportMessage"("reportId" ASC, "createdAt" ASC);

-- CreateIndex
CREATE INDEX "MisconductReportNote_reportId_idx" ON "public"."MisconductReportNote"("reportId" ASC, "createdAt" ASC);

-- CreateIndex
CREATE INDEX "OwnerReviews_createdAt_idx" ON "public"."OwnerReviews"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "OwnerReviews_status_idx" ON "public"."OwnerReviews"("status" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "PlatformTransactions_reference_key" ON "public"."PlatformTransactions"("reference" ASC);

-- CreateIndex
CREATE INDEX "PlatformTransactions_status_paidAt_idx" ON "public"."PlatformTransactions"("status" ASC, "paidAt" ASC);

-- CreateIndex
CREATE INDEX "SupportConversation_lastMessageAt_idx" ON "public"."SupportConversation"("lastMessageAt" DESC);

-- CreateIndex
CREATE INDEX "SupportConversation_userId_idx" ON "public"."SupportConversation"("userId" ASC);

-- CreateIndex
CREATE INDEX "SupportMessage_conversationId_createdAt_idx" ON "public"."SupportMessage"("conversationId" ASC, "createdAt" ASC);

-- CreateIndex
CREATE INDEX "SupportMessage_unread_idx" ON "public"."SupportMessage"("conversationId" ASC, "senderRole" ASC) WHERE ("readAt" IS NULL);

-- CreateIndex
CREATE INDEX "UserConversation_buyer_updated_idx" ON "public"."UserConversation"("buyerId" ASC, "lastMessageAt" DESC);

-- CreateIndex
CREATE INDEX "UserConversation_contact_updated_idx" ON "public"."UserConversation"("contactId" ASC, "lastMessageAt" DESC);

-- CreateIndex
CREATE INDEX "UserConversation_property_idx" ON "public"."UserConversation"("propertyId" ASC);

-- CreateIndex
CREATE INDEX "UserDirectMessage_conversation_created_idx" ON "public"."UserDirectMessage"("conversationId" ASC, "createdAt" ASC);

-- CreateIndex
CREATE INDEX "UserDirectMessage_unread_idx" ON "public"."UserDirectMessage"("conversationId" ASC, "readAt" ASC) WHERE ("readAt" IS NULL);

-- CreateIndex
CREATE INDEX "UserNotification_user_created_idx" ON "public"."UserNotification"("userId" ASC, "createdAt" DESC);

-- CreateIndex
CREATE INDEX "UserNotification_user_unread_idx" ON "public"."UserNotification"("userId" ASC, "readAt" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "UserTrustedDevice_tokenHash_key" ON "public"."UserTrustedDevice"("tokenHash" ASC);

-- CreateIndex
CREATE INDEX "user_trusted_device_user_id_idx" ON "public"."UserTrustedDevice"("userId" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "password_reset_tokens_tokenHash_key" ON "public"."password_reset_tokens"("tokenHash" ASC);

-- CreateIndex
CREATE INDEX "password_reset_tokens_user_id_idx" ON "public"."password_reset_tokens"("userId" ASC);

-- CreateIndex
CREATE INDEX "IDX_session_expire" ON "public"."user_sessions"("expire" ASC);

-- CreateIndex
CREATE INDEX "HeroSlide_createdAt_idx" ON "public"."HeroSlide"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "HeroSlide_status_idx" ON "public"."HeroSlide"("status" ASC);

-- AddForeignKey
ALTER TABLE "public"."AdminPasswordResetToken" ADD CONSTRAINT "AdminPasswordResetToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."AdminProfiles" ADD CONSTRAINT "AdminProfiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."AgentApplication" ADD CONSTRAINT "AgentApplication_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."DashboardActivities" ADD CONSTRAINT "DashboardActivities_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."Invoices" ADD CONSTRAINT "Invoices_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."MisconductReport" ADD CONSTRAINT "MisconductReport_reportedUserId_fkey" FOREIGN KEY ("reportedUserId") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."MisconductReport" ADD CONSTRAINT "MisconductReport_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."MisconductReportAttachment" ADD CONSTRAINT "MisconductReportAttachment_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "public"."MisconductReport"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."MisconductReportAttachment" ADD CONSTRAINT "MisconductReportAttachment_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."MisconductReportMessage" ADD CONSTRAINT "MisconductReportMessage_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "public"."MisconductReport"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."MisconductReportMessage" ADD CONSTRAINT "MisconductReportMessage_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."MisconductReportNote" ADD CONSTRAINT "MisconductReportNote_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."MisconductReportNote" ADD CONSTRAINT "MisconductReportNote_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "public"."MisconductReport"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."PlatformTransactions" ADD CONSTRAINT "PlatformTransactions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."SupportConversation" ADD CONSTRAINT "SupportConversation_assignedAdminId_fkey" FOREIGN KEY ("assignedAdminId") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."SupportConversation" ADD CONSTRAINT "SupportConversation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."SupportMessage" ADD CONSTRAINT "SupportMessage_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "public"."SupportConversation"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."SupportMessage" ADD CONSTRAINT "SupportMessage_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."UserConversation" ADD CONSTRAINT "UserConversation_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."UserConversation" ADD CONSTRAINT "UserConversation_contactId_fkey" FOREIGN KEY ("contactId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."UserConversation" ADD CONSTRAINT "UserConversation_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "public"."Property"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."UserConversationState" ADD CONSTRAINT "UserConversationState_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "public"."UserConversation"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."UserConversationState" ADD CONSTRAINT "UserConversationState_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."UserDirectMessage" ADD CONSTRAINT "UserDirectMessage_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "public"."UserConversation"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."UserDirectMessage" ADD CONSTRAINT "UserDirectMessage_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."UserNotification" ADD CONSTRAINT "UserNotification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."UserTrustedDevice" ADD CONSTRAINT "UserTrustedDevice_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."password_reset_tokens" ADD CONSTRAINT "password_reset_tokens_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
