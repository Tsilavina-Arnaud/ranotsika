ALTER TABLE "Payment" ADD COLUMN "waterPointId" TEXT;
ALTER TABLE "Payment" ADD COLUMN "externalReferenceNormalized" TEXT;
ALTER TABLE "Payment" ADD COLUMN "cashPointName" TEXT;
ALTER TABLE "Payment" ADD COLUMN "transferDate" TIMESTAMP(3);

ALTER TABLE "Payment" ADD CONSTRAINT "Payment_waterPointId_fkey"
  FOREIGN KEY ("waterPointId") REFERENCES "WaterPoint"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE UNIQUE INDEX "Payment_method_externalReferenceNormalized_key"
  ON "Payment"("method", "externalReferenceNormalized");
CREATE INDEX "Payment_waterPointId_status_idx" ON "Payment"("waterPointId", "status");

UPDATE "Payment"
SET "externalReferenceNormalized" = upper(regexp_replace(coalesce("externalReference", ''), '\s', '', 'g'))
WHERE "externalReference" IS NOT NULL AND "externalReferenceNormalized" IS NULL;

ALTER TABLE "QueueEntry" ADD COLUMN "subscriptionId" TEXT;

ALTER TABLE "QueueEntry" ADD CONSTRAINT "QueueEntry_subscriptionId_fkey"
  FOREIGN KEY ("subscriptionId") REFERENCES "Subscription"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "QueueEntry_subscriptionId_idx" ON "QueueEntry"("subscriptionId");