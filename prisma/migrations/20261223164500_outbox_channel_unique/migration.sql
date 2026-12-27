DROP INDEX IF EXISTS "NotificationOutbox_notificationId_key";

CREATE UNIQUE INDEX "NotificationOutbox_notificationId_channel_key" ON "NotificationOutbox"("notificationId", "channel");
