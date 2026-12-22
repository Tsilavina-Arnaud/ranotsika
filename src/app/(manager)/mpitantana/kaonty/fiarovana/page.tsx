export const instant = false;

import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChangePasswordForm } from "@/components/forms/change-password-form";
import { PageHeader } from "@/components/shared/page";
import { getSession } from "@/lib/auth";

export default async function ManagerSecurityPage() {
  const session = await getSession();
  if (!session) redirect("/miditra");
  if (session.role !== "MANAGER") redirect(session.role === "SUPER_ADMIN" ? "/admin" : "/app");

  return (
    <div className="space-y-7">
      <PageHeader title="Fiarovana ny kaonty" description="Ovaina ny tenimiafinao mba hitazomana ny kaontinao ho voaaro." />
      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Manovà tenimiafina</CardTitle>
          <CardDescription>Ampidiro ny tenimiafina ankehitriny sy ny tenimiafina vaovao.</CardDescription>
        </CardHeader>
        <CardContent>
          <ChangePasswordForm />
        </CardContent>
      </Card>
    </div>
  );
}
