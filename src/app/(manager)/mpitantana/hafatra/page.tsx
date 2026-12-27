export const instant = false;

import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { Messenger } from "@/components/realtime/messenger";

export default async function ManagerMessagesPage() {
  const session = await getSession();
  if (!session) redirect("/miditra");
  if (session.role !== "MANAGER") redirect(session.role === "SUPER_ADMIN" ? "/admin" : "/app");
  if (session.mustChangePassword) redirect("/ovaina-tenimiafina");

  return <Messenger currentUserId={session.id} notificationsHref="/mpitantana/fampandrenesana" />;
}
