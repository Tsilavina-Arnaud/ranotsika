export const instant = false;

import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page";
import { NotificationsList } from "@/components/realtime/notifications-list";
import { AnnouncementForm } from "@/components/realtime/announcement-form";
import { parsePage } from "@/lib/admin-table";
import { serializeNotification } from "@/lib/realtime/notifications";

const PER_PAGE = 15;

export default async function ManagerNotificationsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const session = await getSession();
  if (!session) redirect("/miditra");
  if (session.role !== "MANAGER") redirect(session.role === "SUPER_ADMIN" ? "/admin" : "/app");
  if (session.mustChangePassword) redirect("/ovaina-tenimiafina");
  const sp = await searchParams;
  const currentPage = parsePage(sp.page);
  const where = { userId: session.id };
  const [notifications, total, preferences, managerLinks] = await Promise.all([
    prisma.notification.findMany({ where, orderBy: { createdAt: "desc" }, skip: (currentPage - 1) * PER_PAGE, take: PER_PAGE }),
    prisma.notification.count({ where }),
    prisma.notificationPreference.findUnique({ where: { userId: session.id } }),
    prisma.waterPointManager.findMany({
      where: { userId: session.id },
      select: { waterPoint: { select: { id: true, name: true } } },
      orderBy: { waterPoint: { name: "asc" } },
    }),
  ]);
  const waterPoints = managerLinks.map((link) => link.waterPoint);

  return (
    <div className="space-y-7">
      <PageHeader title="Fampandrenesana" description="Vaovao momba ny filaharana, ny hafatra ary ny kaontinao." />
      <AnnouncementForm allowGlobal={false} waterPoints={waterPoints} />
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
        basePath="/mpitantana/fampandrenesana"
      />
    </div>
  );
}
