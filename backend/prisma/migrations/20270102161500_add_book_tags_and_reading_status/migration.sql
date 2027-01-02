-- CreateEnum
DO $$ BEGIN
    CREATE TYPE "BookReadingStatus" AS ENUM ('WANT_TO_READ', 'CURRENTLY_READING', 'COMPLETED', 'PAUSED', 'DROPPED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- AlterTable
ALTER TABLE "BucketItem"
    ADD COLUMN IF NOT EXISTS "readingStatus" "BookReadingStatus";

-- Backfill existing Books items cleanly
UPDATE "BucketItem"
SET "readingStatus" = CASE
    WHEN "isCompleted" = true THEN 'COMPLETED'::"BookReadingStatus"
    ELSE 'WANT_TO_READ'::"BookReadingStatus"
END
WHERE LOWER(TRIM("category")) = 'books'
  AND "readingStatus" IS NULL;

-- CreateTable
CREATE TABLE IF NOT EXISTS "BookTag" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "slug" VARCHAR(80) NOT NULL,
    "groupName" VARCHAR(80) NOT NULL DEFAULT 'Custom',
    "isCustom" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BookTag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "BucketItemTag" (
    "bucketItemId" UUID NOT NULL,
    "bookTagId" UUID NOT NULL,
    "assignedAt" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BucketItemTag_pkey" PRIMARY KEY ("bucketItemId","bookTagId")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "BookTag_userId_slug_key" ON "BookTag"("userId", "slug");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "BookTag_userId_idx" ON "BookTag"("userId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "BucketItemTag_bookTagId_idx" ON "BucketItemTag"("bookTagId");

-- AddForeignKey
DO $$ BEGIN
    ALTER TABLE "BookTag" ADD CONSTRAINT "BookTag_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
    ALTER TABLE "BucketItemTag" ADD CONSTRAINT "BucketItemTag_bucketItemId_fkey" FOREIGN KEY ("bucketItemId") REFERENCES "BucketItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
    ALTER TABLE "BucketItemTag" ADD CONSTRAINT "BucketItemTag_bookTagId_fkey" FOREIGN KEY ("bookTagId") REFERENCES "BookTag"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;
