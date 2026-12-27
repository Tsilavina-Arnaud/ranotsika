-- CreateEnum
CREATE TYPE "WaterPointKind" AS ENUM ('WATER_POINT', 'PUMP');

-- AlterTable
ALTER TABLE "NotificationOutbox" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- AlterTable
ALTER TABLE "WaterPoint" ADD COLUMN "kind" "WaterPointKind" NOT NULL DEFAULT 'WATER_POINT';

-- Backfill obvious pumps based on existing names/descriptions
UPDATE "WaterPoint"
SET "kind" = 'PUMP'
WHERE "kind" = 'WATER_POINT'
  AND (
    "name" ILIKE '%pompe%'
    OR "name" ILIKE '%pump%'
    OR "name" ILIKE '%paompy%'
    OR "name" ILIKE '%forage%'
    OR COALESCE("description", '') ILIKE '%pompe%'
    OR COALESCE("description", '') ILIKE '%paompy%'
    OR COALESCE("description", '') ILIKE '%forage%'
  );
