-- AlterTable
ALTER TABLE "User" ADD COLUMN "emailVerifiedAt" TIMESTAMP(3);

-- Accounts created before verification existed are grandfathered in.
UPDATE "User" SET "emailVerifiedAt" = "createdAt";
