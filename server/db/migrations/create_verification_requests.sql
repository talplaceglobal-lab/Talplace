CREATE SEQUENCE IF NOT EXISTS verification_request_id_seq
    START WITH 1001;

CREATE TABLE IF NOT EXISTS "VerificationRequest" (
    "id" TEXT PRIMARY KEY DEFAULT (
        'VER-' || nextval('verification_request_id_seq')::TEXT
    ),

    "userId" TEXT NOT NULL REFERENCES "User"("id")
        ON DELETE CASCADE,

    "applicantRole" TEXT NOT NULL
        CHECK ("applicantRole" IN ('Agent', 'Property Owner')),

    "documentType" TEXT NOT NULL,
    "documentName" TEXT NOT NULL,
    "documentUrl" TEXT,
    "licenseNumber" TEXT,
    "location" TEXT,
    "notes" TEXT,

    "status" TEXT NOT NULL DEFAULT 'Pending'
        CHECK ("status" IN ('Pending', 'Approved', 'Rejected')),

    "rejectionReason" TEXT,

    "reviewedBy" TEXT REFERENCES "User"("id")
        ON DELETE SET NULL,
    "reviewedAt" TIMESTAMPTZ,

    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS verification_request_status_idx
    ON "VerificationRequest" ("status");

CREATE INDEX IF NOT EXISTS verification_request_created_at_idx
    ON "VerificationRequest" ("createdAt" DESC);

CREATE INDEX IF NOT EXISTS verification_request_user_id_idx
    ON "VerificationRequest" ("userId");