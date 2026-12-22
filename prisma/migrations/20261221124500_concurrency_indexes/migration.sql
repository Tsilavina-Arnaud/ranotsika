-- CreateIndex
CREATE UNIQUE INDEX "one_active_subscription_per_user" ON "Subscription"("userId")
  WHERE "status" = 'ACTIVE';

-- CreateIndex
CREATE UNIQUE INDEX "one_active_entry_per_user" ON "QueueEntry"("userId")
  WHERE "userId" IS NOT NULL
    AND "status" IN ('WAITING', 'NOTIFIED', 'NOTIFYING', 'APPROACHING', 'PRESENT', 'SERVING');

-- CreateIndex
CREATE UNIQUE INDEX "payment_method_external_reference_key" ON "Payment"("method", "externalReference")
  WHERE "externalReference" IS NOT NULL;
