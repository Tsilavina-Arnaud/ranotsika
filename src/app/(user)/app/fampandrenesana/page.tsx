export const instant = false;

import { redirect } from "next/navigation";
import { BellRing, CheckCheck } from "lucide-react";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDateTimeMG } from "@/lib/format";
import { PageHeader } from "@/components/shared/page";
import { EmptyState } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { markNotificationsReadAction } from "../actions";

export default async function NotificationsPage() {
  const session = await getSession();
  if (!session) redirect("/miditra");
  if (session.role !== "USER") redirect(session.role === "SUPER_ADMIN" ? "/admin" : "/mpitantana");
  if (session.mustChangePassword) redirect("/ovaina-tenimiafina");

  const notifications = await prisma.notification.findMany({
    where: { userId: session.id },
    orderBy: { createdAt: "desc" },
    take: 60,
  });
  const unread = notifications.filter((notification) => !notification.isRead).length;

  return (
    <div className="space-y-7">
      <PageHeader
        title="Fampandrenesana"
        description="Ny vaovao momba ny famandrihanao, ny laharanao ary ny kaontinao."
        actions={unread > 0 ? (
          <form action={markNotificationsReadAction}>
            <Button type="submit" variant="secondary" size="sm">
              <CheckCheck className="h-4 w-4" aria-hidden />
              Mariho ho voavaky ny rehetra
            </Button>
          </form>
        ) : undefined}
      />

      {notifications.length === 0 ? (
        <EmptyState title="Tsy mbola misy fampandrenesana" description="Hisy fampandrenesana rehefa mamandrika na manova laharana ianao." />
      ) : (
        <div className="space-y-3">
          {notifications.map((notification) => (
            <article
              key={notification.id}
              className={`card-surface flex gap-4 p-5 ${notification.isRead ? "" : "border-primary/30 bg-primary-soft/30"}`}
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <BellRing className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <h2 className="font-bold text-heading">{notification.titleMg}</h2>
                  <time className="text-xs text-muted shrink-0">{formatDateTimeMG(notification.createdAt)}</time>
                </div>
                <p className="mt-1 text-sm leading-6 text-muted">{notification.messageMg}</p>
                {!notification.isRead ? <span className="mt-2 inline-block rounded-full bg-primary px-2.5 py-1 text-[11px] font-bold text-white">Vaovao</span> : null}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
