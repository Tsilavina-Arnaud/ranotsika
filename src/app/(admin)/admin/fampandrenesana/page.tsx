export const instant = false;

import { redirect } from "next/navigation";
import { requireSuperAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page";
import { NotificationsList } from "@/components/realtime/notifications-list";
import { AnnouncementForm } from "@/components/realtime/announcement-form";
import { parsePage } from "@/lib/admin-table";
import { serializeNotification } from "@/lib/realtime/notifications";

const PER_PAGE = 15;

export default async function AdminNotificationsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const admin = await requireSuperAdmin();
  if (admin.mustChangePassword) redirect("/ovaina-tenimiafina");
  const sp = await searchParams;
  const currentPage = parsePage(sp.page);
  const where = { userId: admin.id };
  const [notifications, total, preferences, waterPoints] = await Promise.all([
    prisma.notification.findMany({ where, orderBy: { createdAt: "desc" }, skip: (currentPage - 1) * PER_PAGE, take: PER_PAGE }),
    prisma.notification.count({ where }),
    prisma.notificationPreference.findUnique({ where: { userId: admin.id } }),
    prisma.waterPoint.findMany({ where: { status: "ACTIVE" }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="space-y-7">
      <PageHeader title="Fampandrenesana" description="Vaovao momba ny rafitra, ny fandoavana, ny hafatra ary ny fanohanana." />
      <AnnouncementForm allowGlobal waterPoints={waterPoints} />
      <NotificationsList
        initialData={notifications.map(serializeNotification)}
        initialTotal={total}
        initialPreferences={preferences ?? {
          inAppEnabled: true,
          soundEnabled: true,
          desktopEnabled: true,
          messageNotificationsEnabled: true,
          announcementEnabled: true,
          queueNotificationsEnabled: true,
        }}
        page={currentPage}
        pageSize={PER_PAGE}
        basePath="/admin/fampandrenesana"
      />
    </div>
  );
}
