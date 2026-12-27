-- CreateIndex
CREATE INDEX "User_status_deletedAt_fullName_idx" ON "User"("status", "deletedAt", "fullName");

-- CreateIndex
CREATE INDEX "User_status_deletedAt_phone_idx" ON "User"("status", "deletedAt", "phone");

-- CreateIndex
CREATE INDEX "QueueEntry_userId_waterPointId_idx" ON "QueueEntry"("userId", "waterPointId");
