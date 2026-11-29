CREATE SEQUENCE IF NOT EXISTS inspection_id_seq START WITH 1001;

CREATE TABLE IF NOT EXISTS "Inspection" (
    "id" TEXT PRIMARY KEY DEFAULT (
        'INS-' || nextval('inspection_id_seq')::TEXT
    ),

    "propertyId" TEXT REFERENCES "Property"("id") ON DELETE SET NULL,
    "seekerId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,

    "ownerName" TEXT,
    "agentName" TEXT,

    "inspectionDate" DATE NOT NULL,
    "inspectionTime" TIME NOT NULL,

    "status" TEXT NOT NULL DEFAULT 'Pending'
        CHECK (
            "status" IN (
                'Pending',
                'Scheduled',
                'Completed',
                'Cancelled'
            )
        ),

    "type" TEXT NOT NULL DEFAULT 'Physical'
        CHECK ("type" IN ('Physical', 'Virtual')),

    "notes" TEXT,

    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS inspection_status_idx
    ON "Inspection" ("status");

CREATE INDEX IF NOT EXISTS inspection_date_idx
    ON "Inspection" ("inspectionDate");

CREATE INDEX IF NOT EXISTS inspection_seeker_idx
    ON "Inspection" ("seekerId");

CREATE INDEX IF NOT EXISTS inspection_property_idx
    ON "Inspection" ("propertyId");