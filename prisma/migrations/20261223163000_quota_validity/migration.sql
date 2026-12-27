ALTER TABLE "SubscriptionPlan" ALTER COLUMN "durationDays" DROP NOT NULL;

UPDATE "SubscriptionPlan" SET "durationDays" = NULL WHERE "code" IN ('PLUS', 'UNLIMITED');

UPDATE "Subscription" SET "endsAt" = NULL
WHERE "status" = 'ACTIVE'
  AND "planId" IN (SELECT "id" FROM "SubscriptionPlan" WHERE "code" IN ('PLUS', 'UNLIMITED'));
