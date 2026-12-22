export const instant = false;

import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChangePasswordForm } from "@/components/forms/change-password-form";
import { PageHeader } from "@/components/shared/page";
import { Alert } from "@/components/ui/feedback";
import { getSession } from "@/lib/auth";

export default async function SecurityPage() {
  const session = await getSession();
  if (!session) redirect("/miditra");
  if (session.role !== "USER") redirect(session.role === "SUPER_ADMIN" ? "/admin" : "/mpitantana");

  return (
    <div className="space-y-7">
      <PageHeader title="Fiarovana ny kaonty" description="Ovaina ny tenimiafinao mba hitazomana ny kaontinao ho voaaro." />
      {session.mustChangePassword ? (
        <Alert variant="warning" title="Tenenimiafina vonjimaika">
          Tsy maintsy manova tenimiafina ianao vao afaka mampiasa tanteraka ny sehatra.
        </Alert>
      ) : null}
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
