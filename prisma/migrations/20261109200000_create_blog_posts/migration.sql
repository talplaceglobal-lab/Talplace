-- Reconstruct the BlogPost table that already exists in the production database.
CREATE TABLE "BlogPost" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "title" VARCHAR(255) NOT NULL,
    "author" VARCHAR(150) NOT NULL,
    "category" VARCHAR(100) NOT NULL DEFAULT 'Buying Guide',
    "description" VARCHAR(300) NOT NULL,
    "content" TEXT NOT NULL,
    "featuredImage" TEXT NOT NULL DEFAULT '',
    "featuredAlt" TEXT NOT NULL DEFAULT '',
    "contentImages" JSONB NOT NULL DEFAULT '[]',
    "status" VARCHAR(20) NOT NULL DEFAULT 'Draft',
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BlogPost_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "BlogPost_status_check"
        CHECK ("status" IN ('Draft', 'Published', 'Archived'))
);

CREATE INDEX "BlogPost_createdAt_idx"
ON "BlogPost"("createdAt" DESC);

CREATE INDEX "BlogPost_status_idx"
ON "BlogPost"("status");