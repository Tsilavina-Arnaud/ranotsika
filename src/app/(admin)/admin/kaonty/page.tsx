export const instant = false;

import Link from "next/link";
import { Alert, EmptyState } from "@/components/ui/feedback";
import { PageHeader, SectionHeading, StatCard } from "@/components/shared/page";
import { buttonStyles } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/admin";
import { getBookingCutoffHour, getPaymentNumbers } from "@/lib/config";
import { formatDateMG } from "@/lib/format";
import { parsePage, parsePageSize } from "@/lib/admin-table";
import { FilterBar } from "@/components/admin/filter-bar";
import { Pagination } from "@/components/ui/pagination";
import { PaymentNumbersForm } from "./payment-numbers-form";
import { BookingCutoffForm } from "./booking-cutoff-form";
import { ResetManagerPasswordForm } from "./reset-manager-password-form";

const PAGE_SIZES = [10, 25, 50] as const;

export default async function AdminAccountPage({ searchParams }: { searchParams: Promise<{ page?: string; pageSize?: string; q?: string }> }) {
  await requireSuperAdmin();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const currentPage = parsePage(sp.page);
  const perPage = parsePageSize(sp.pageSize, PAGE_SIZES);
  const where = {
    role: "MANAGER" as const,
    deletedAt: null,
    ...(q ? { OR: [{ fullName: { contains: q, mode: "insensitive" as const } }, { phone: { contains: q } }] } : {}),
  };
  const [managers, numbers, cutoffHour, managerCount] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (currentPage - 1) * perPage,
      take: perPage,
      include: { managedWaterPoints: { include: { waterPoint: true } } },
    }),
    getPaymentNumbers(),
    getBookingCutoffHour(),
    prisma.user.count({ where }),
  ]);
  const totalPages = Math.max(1, Math.ceil(managerCount / perPage));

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

      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard label="Tompon'andraikitra" value={managerCount} />
        <StatCard label="Fomba fandoavana" value="Tanana" hint="Tsy misy API ofisialy amin'izao fotoana izao" tone="warning" />
      </div>

      <Alert variant="warning" title="Fandoavana tanana">
        Ny famindrana MVola, Airtel Money na Orange Money dia hamarinin’ny mpitantana ambony. Tsy misy fanamarinana mandeva ho azy raha tsy misy API sy fanomezan-dalana ofisialy.
      </Alert>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card-surface p-5 sm:p-6">
          <SectionHeading title="Laharan'ny fandoavana" description="Ireo no aseho amin'ny mpampiasa rehefa misafidy famandrihana." />
          <PaymentNumbersForm numbers={numbers} />
        </section>
        <section className="card-surface p-5 sm:p-6">
          <SectionHeading title="Ora fetran’ny famandrihana" description="Mamaritra ny fotoana hifindran’ny famandrihana amin’ny filaharana rahampitso." />
          <BookingCutoffForm hour={cutoffHour} />
        </section>
      </div>

      <section>
        <SectionHeading title="Tompon'andraikitra" description="Kaonty mitantana ny filaharana amin'ny toerana fakana rano." />
        <div className="mt-5">
          <FilterBar
            basePath="/admin/kaonty"
            q={q}
            searchPlaceholder="Karohy anarana na telefaona…"
            pageSize={perPage}
            pageSizeOptions={[...PAGE_SIZES]}
          />
        </div>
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
                <ResetManagerPasswordForm userId={manager.id} />
              </div>
            ))}
            <Pagination page={currentPage} totalPages={totalPages} total={managerCount} pageSize={perPage} basePath="/admin/kaonty" searchParams={{ q, pageSize: perPage }} />
          </div>
        )}
      </section>
    </div>
  );
}
