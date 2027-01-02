-- CreateEnum
DO $$ BEGIN
    CREATE TYPE "BudgetVaultType" AS ENUM ('LIQUID', 'EMERGENCY');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
    CREATE TYPE "BudgetVaultAction" AS ENUM ('ADD', 'DEDUCT');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- AlterTable
ALTER TABLE "BudgetProfile"
    ADD COLUMN IF NOT EXISTS "emergencyBalance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS "liquidBalance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS "emergencyTarget" DOUBLE PRECISION NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS "liquidTarget" DOUBLE PRECISION NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE IF NOT EXISTS "BudgetVaultEntry" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "vaultType" "BudgetVaultType" NOT NULL,
    "action" "BudgetVaultAction" NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "entryDate" VARCHAR(10) NOT NULL,
    "note" VARCHAR(500),
    "createdAt" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BudgetVaultEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "BudgetVaultEntry_userId_createdAt_idx" ON "BudgetVaultEntry"("userId", "createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "BudgetVaultEntry_userId_vaultType_idx" ON "BudgetVaultEntry"("userId", "vaultType");

-- AddForeignKey
DO $$ BEGIN
    ALTER TABLE "BudgetVaultEntry" ADD CONSTRAINT "BudgetVaultEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;
