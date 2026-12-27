export const instant = false;

import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page";
import { NotificationsList } from "@/components/realtime/notifications-list";
import { parsePage } from "@/lib/admin-table";
import { serializeNotification } from "@/lib/realtime/notifications";

const PER_PAGE = 15;

export default async function NotificationsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const session = await getSession();
  if (!session) redirect("/miditra");
  if (session.role !== "USER") redirect(session.role === "SUPER_ADMIN" ? "/admin" : "/mpitantana");
  if (session.mustChangePassword) redirect("/ovaina-tenimiafina");

  const sp = await searchParams;
  const currentPage = parsePage(sp.page);
  const where = { userId: session.id };
  const [notifications, total, preferences] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (currentPage - 1) * PER_PAGE,
      take: PER_PAGE,
    }),
    prisma.notification.count({ where }),
    prisma.notificationPreference.findUnique({ where: { userId: session.id } }),
  ]);

  return (
    <div className="space-y-7">
      <PageHeader
        title="Fampandrenesana"
        description="Ny vaovao momba ny famandrihanao, ny laharanao, ny hafatrao ary ny kaontinao."
      />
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
        basePath="/app/fampandrenesana"
      />
    </div>
  );
}
