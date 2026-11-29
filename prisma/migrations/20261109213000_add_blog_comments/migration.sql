-- CreateTable
CREATE TABLE "BlogComment" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "blogPostId" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "comment" TEXT NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BlogComment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BlogComment_blogPostId_status_createdAt_idx"
ON "BlogComment"("blogPostId", "status", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "BlogComment_status_createdAt_idx"
ON "BlogComment"("status", "createdAt" DESC);

-- AddForeignKey
ALTER TABLE "BlogComment"
ADD CONSTRAINT "BlogComment_blogPostId_fkey"
FOREIGN KEY ("blogPostId") REFERENCES "BlogPost"("id")
ON DELETE CASCADE ON UPDATE CASCADE;