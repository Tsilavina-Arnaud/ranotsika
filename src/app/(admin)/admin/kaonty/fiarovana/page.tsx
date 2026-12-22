export const instant = false;

import Link from "next/link";
import { Alert } from "@/components/ui/feedback";
import { PageHeader } from "@/components/shared/page";
import { buttonStyles } from "@/components/ui/button";
import { ChangePasswordForm } from "@/components/forms/change-password-form";
import { requireSuperAdmin } from "@/lib/admin";

export default async function AdminSecurityPage() {
  const admin = await requireSuperAdmin();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Fiarovana ny kaonty"
        description="Ovay ny tenimiafinao mpitantana ambony ary tehirizo tsara ny kaonty mpitantana ny sehatra."
        actions={
          <Link href="/admin/kaonty" className={buttonStyles({ variant: "outline", size: "sm" })}>
            Miverina amin&apos;ny kaonty
          </Link>
        }
      />

      {admin.mustChangePassword ? <Alert variant="warning">Tsy maintsy ovanao ny tenimiafina ankehitriny alohan&apos;ny hidirana amin&apos;ny faritra hafa.</Alert> : null}

      <div className="card-surface p-5 sm:p-6">
        <ChangePasswordForm />
      </div>
    </div>
  );
}
