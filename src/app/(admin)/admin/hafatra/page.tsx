export const instant = false;

import { redirect } from "next/navigation";
import { requireSuperAdmin } from "@/lib/admin";
import { Messenger } from "@/components/realtime/messenger";

export default async function AdminMessagesPage() {
  const admin = await requireSuperAdmin();
  if (admin.mustChangePassword) redirect("/ovaina-tenimiafina");

  return <Messenger currentUserId={admin.id} notificationsHref="/admin/fampandrenesana" />;
}
