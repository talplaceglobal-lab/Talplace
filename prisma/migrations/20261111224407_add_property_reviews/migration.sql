-- CreateTable
CREATE TABLE "PropertyReview" (
    "id" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" VARCHAR(2000) NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'Pending',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PropertyReview_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PropertyReview_propertyId_status_createdAt_idx"
ON "PropertyReview"("propertyId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "PropertyReview_userId_idx"
ON "PropertyReview"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "PropertyReview_propertyId_userId_key"
ON "PropertyReview"("propertyId", "userId");

-- AddForeignKey
ALTER TABLE "PropertyReview"
ADD CONSTRAINT "PropertyReview_propertyId_fkey"
FOREIGN KEY ("propertyId") REFERENCES "Property"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PropertyReview"
ADD CONSTRAINT "PropertyReview_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;