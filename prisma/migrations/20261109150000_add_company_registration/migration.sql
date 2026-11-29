-- CreateEnum
CREATE TYPE "CompanyStatus" AS ENUM (
    'PENDING_REVIEW',
    'APPROVED',
    'REJECTED',
    'SUSPENDED'
);

-- CreateEnum
CREATE TYPE "CompanyMemberRole" AS ENUM (
    'OWNER',
    'ADMIN',
    'MEMBER'
);

-- CreateEnum
CREATE TYPE "CompanyDocumentType" AS ENUM (
    'REGISTRATION_CERTIFICATE',
    'SUPPORTING_PROOF'
);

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

-- CreateIndex
CREATE UNIQUE INDEX "Company_slug_key" ON "Company"("slug");

CREATE INDEX "Company_createdById_idx"
ON "Company"("createdById");

CREATE INDEX "Company_status_createdAt_idx"
ON "Company"("status", "createdAt" DESC);

CREATE INDEX "Company_name_idx"
ON "Company"("name");

CREATE UNIQUE INDEX "CompanyMember_companyId_userId_key"
ON "CompanyMember"("companyId", "userId");

CREATE INDEX "CompanyMember_userId_idx"
ON "CompanyMember"("userId");

CREATE INDEX "CompanyMember_companyId_role_idx"
ON "CompanyMember"("companyId", "role");

CREATE INDEX "CompanyDocument_companyId_type_idx"
ON "CompanyDocument"("companyId", "type");

CREATE INDEX "CompanyDocument_uploadedById_idx"
ON "CompanyDocument"("uploadedById");

-- AddForeignKey
ALTER TABLE "Company"
ADD CONSTRAINT "Company_createdById_fkey"
FOREIGN KEY ("createdById") REFERENCES "User"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Company"
ADD CONSTRAINT "Company_reviewedById_fkey"
FOREIGN KEY ("reviewedById") REFERENCES "User"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "CompanyMember"
ADD CONSTRAINT "CompanyMember_companyId_fkey"
FOREIGN KEY ("companyId") REFERENCES "Company"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "CompanyMember"
ADD CONSTRAINT "CompanyMember_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "CompanyDocument"
ADD CONSTRAINT "CompanyDocument_companyId_fkey"
FOREIGN KEY ("companyId") REFERENCES "Company"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "CompanyDocument"
ADD CONSTRAINT "CompanyDocument_uploadedById_fkey"
FOREIGN KEY ("uploadedById") REFERENCES "User"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "CompanyDocument"
ADD CONSTRAINT "CompanyDocument_reviewedById_fkey"
FOREIGN KEY ("reviewedById") REFERENCES "User"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
