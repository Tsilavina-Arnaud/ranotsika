export const instant = false;

import Link from "next/link";
import { Alert, EmptyState } from "@/components/ui/feedback";
import { PageHeader, SectionHeading, StatCard } from "@/components/shared/page";
import { buttonStyles } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/admin";
import { getPaymentNumbers, getPlatformText } from "@/lib/config";
import { formatDateMG } from "@/lib/format";
import { PaymentNumbersForm } from "./payment-numbers-form";
import { PlatformTextForm } from "./platform-text-form";

export default async function AdminAccountPage() {
  await requireSuperAdmin();
  const [managers, settings, numbers, demoNotice, managerCount, settingCount] = await Promise.all([
    prisma.user.findMany({
      where: { role: "MANAGER" },
      orderBy: { createdAt: "desc" },
      include: { managedWaterPoints: { include: { waterPoint: true } } },
    }),
    prisma.platformSetting.findMany({ orderBy: { key: "asc" } }),
    getPaymentNumbers(),
    getPlatformText("demo_notice", ""),
    prisma.user.count({ where: { role: "MANAGER" } }),
    prisma.platformSetting.count(),
  ]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Kaonty & rafitra"
        description="Tompon'andraikitra, laharana fandoavana ary hafatry ny sehatra."
        actions={
          <Link href="/admin/kaonty/fiarovana" className={buttonStyles({ variant: "outline" })}>
            Ovay ny tenimiafina
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Tompon'andraikitra" value={managerCount} />
        <StatCard label="Fikirakirana" value={settingCount} />
        <StatCard label="Fomba fandoavana" value="Tanana" hint="Tsy misy API ofisialy amin'izao fotoana izao" tone="warning" />
      </div>

      <Alert variant="warning" title="Fandoavana tanana">
        Ny famindrana MVola, Airtel Money na Orange Money dia hamarinin&apos;ny mpitantana ambony. Tsy misy fanamarinana mandeva ho azy raha tsy misy API sy fanomezan-dalana ofisialy.
      </Alert>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card-surface p-5 sm:p-6">
          <SectionHeading title="Laharan'ny fandoavana" description="Ireo no aseho amin'ny mpampiasa rehefa misafidy famandrihana." />
          <PaymentNumbersForm numbers={numbers} />
        </section>
        <section className="card-surface p-5 sm:p-6">
          <SectionHeading title="Hafatry ny sehatra" description="Hafatra fampitandremana momba ny angona demo." />
          <PlatformTextForm value={demoNotice} />
        </section>
      </div>

      <section>
        <SectionHeading title="Tompon'andraikitra" description="Kaonty mitantana ny filaharana amin'ny toerana fakana rano." />
        {managers.length === 0 ? (
          <div className="mt-5"><EmptyState title="Tsy mbola misy tompon'andraikitra" description="Hamorona na tendry tompon'andraikitra amin'ny pejy Toerana rano." /></div>
        ) : (
          <div className="card-surface mt-5 divide-y divide-border overflow-hidden">
            {managers.map((manager) => (
              <div key={manager.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                <div>
                  <p className="font-semibold text-heading">{manager.fullName}</p>
                  <p className="text-xs text-muted">{manager.phone} • {manager.fokontany || "-"}</p>
                  <p className="text-xs text-muted">
                    Toerana: {manager.managedWaterPoints.map((link) => link.waterPoint.name).join(", ") || "Tsy voatendry"}
                  </p>
                  <p className="text-xs text-muted">Noforonina: {formatDateMG(manager.createdAt)}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge variant={manager.status === "ACTIVE" ? "success" : "danger"}>
                    {manager.status === "ACTIVE" ? "Mavitrika" : "Natsahatra"}
                  </Badge>
                  {manager.mustChangePassword ? <Badge variant="warning">Mila manova tenimiafina</Badge> : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <SectionHeading title="Fikirakirana voatahiry" description="Angona fototra ampiasain'ny sehatra." />
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          {settings.map((setting) => (
            <div key={setting.id} className="card-surface p-5">
              <p className="text-sm font-semibold text-heading">{setting.key}</p>
              <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-all text-xs text-muted">{JSON.stringify(setting.value, null, 2)}</pre>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
