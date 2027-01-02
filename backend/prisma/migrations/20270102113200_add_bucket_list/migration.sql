-- CreateTable
CREATE TABLE IF NOT EXISTS "BucketItem" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "category" VARCHAR(80) NOT NULL DEFAULT 'Movies',
    "title" VARCHAR(255),
    "link" TEXT,
    "description" TEXT,
    "isCompleted" BOOLEAN NOT NULL DEFAULT false,
    "completedAt" TIMESTAMP(6),
    "createdAt" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(6) NOT NULL,

    CONSTRAINT "BucketItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "BucketItemComment" (
    "id" UUID NOT NULL,
    "bucketItemId" UUID NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BucketItemComment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "BucketItem_userId_category_idx" ON "BucketItem"("userId", "category");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "BucketItem_userId_isCompleted_updatedAt_idx" ON "BucketItem"("userId", "isCompleted", "updatedAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "BucketItemComment_bucketItemId_createdAt_idx" ON "BucketItemComment"("bucketItemId", "createdAt");

-- AddForeignKey
DO $$ BEGIN
    ALTER TABLE "BucketItem" ADD CONSTRAINT "BucketItem_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
    ALTER TABLE "BucketItemComment" ADD CONSTRAINT "BucketItemComment_bucketItemId_fkey" FOREIGN KEY ("bucketItemId") REFERENCES "BucketItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;
