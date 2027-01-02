export const instant = false;

import { redirect } from "next/navigation";
import { CreditCard, UserRound } from "lucide-react";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ensureActiveSubscription, subscriptionValidity } from "@/lib/subscriptions";
import { getPaymentNumbers } from "@/lib/config";
import { displayTicketNumber, formatAriary, formatDateMG } from "@/lib/format";
import { PageHeader, SectionHeading } from "@/components/shared/page";
import { StatusBadge } from "@/components/shared/status";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState, Alert } from "@/components/ui/feedback";
import { Pagination } from "@/components/ui/pagination";
import { parsePage } from "@/lib/admin-table";
import { PaymentForm } from "./payment-form";
import { paymentMethodLabel } from "@/lib/labels";

const PER_PAGE = 10;

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; paymentPage?: string; subscriptionPage?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/miditra");
  if (session.role !== "USER") redirect(session.role === "SUPER_ADMIN" ? "/admin" : "/mpitantana");
  if (session.mustChangePassword) redirect("/ovaina-tenimiafina");

  const sp = await searchParams;
  const ticketPage = parsePage(sp.page);
  const paymentPage = parsePage(sp.paymentPage);
  const subscriptionPage = parsePage(sp.subscriptionPage);
  const where = { userId: session.id };
  await ensureActiveSubscription(session.id);
  const [subscriptions, payments, tickets, plans, waterPoints, subscriptionTotal, paymentTotal, ticketTotal] = await prisma.$transaction([
    prisma.subscription.findMany({
      where,
      include: { plan: true },
      orderBy: { createdAt: "desc" },
      skip: (subscriptionPage - 1) * PER_PAGE,
      take: PER_PAGE,
    }),
    prisma.payment.findMany({
      where,
      include: { plan: true },
      orderBy: { createdAt: "desc" },
      skip: (paymentPage - 1) * PER_PAGE,
      take: PER_PAGE,
    }),
    prisma.queueEntry.findMany({
      where,
      include: { waterPoint: true },
      orderBy: { createdAt: "desc" },
      skip: (ticketPage - 1) * PER_PAGE,
      take: PER_PAGE,
    }),
    prisma.subscriptionPlan.findMany({
      where: { isActive: true, code: { in: ["PLUS", "UNLIMITED"] } },
      orderBy: { priceAriary: "asc" },
    }),
    prisma.waterPoint.findMany({
      where: { deletedAt: null, status: "ACTIVE" },
      select: { id: true, name: true, fokontany: true },
      orderBy: { name: "asc" },
    }),
    prisma.subscription.count({ where }),
    prisma.payment.count({ where }),
    prisma.queueEntry.count({ where }),
  ]);
  const subscriptionPages = Math.max(1, Math.ceil(subscriptionTotal / PER_PAGE));
  const paymentPages = Math.max(1, Math.ceil(paymentTotal / PER_PAGE));
  const ticketPages = Math.max(1, Math.ceil(ticketTotal / PER_PAGE));

  const numbers = await getPaymentNumbers();

  return (
    <div className="space-y-8">
      <PageHeader title="Kaontiko" description="Ny mombamomba anao, ny famandrihana ary ny tantaran’ny fandoavana." />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><UserRound className="h-5 w-5 text-primary" aria-hidden /> Mombamomba</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-4"><dt className="text-muted">Anarana</dt><dd className="text-right font-semibold text-heading">{session.fullName}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted">Telefaona</dt><dd className="text-right font-semibold text-heading">{session.phone}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted">Fokontany</dt><dd className="text-right font-semibold text-heading">{session.fokontany || "—"}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted">Faritra</dt><dd className="text-right font-semibold text-heading">{session.neighborhood || "—"}</dd></div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><CreditCard className="h-5 w-5 text-primary" aria-hidden /> Famandrihana</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {subscriptions.length === 0 ? <p className="text-sm text-muted">Tsy misy famandrihana.</p> : null}
              {subscriptions.map((subscription) => (
                <div key={subscription.id} className="flex items-center justify-between gap-3 rounded-xl border border-border px-4 py-3">
                  <div>
                    <p className="font-semibold text-heading">{subscription.plan.nameMg}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {formatDateMG(subscription.startsAt)} → {subscriptionValidity(subscription.endsAt)}
                      {subscription.remainingReservations == null ? " • Tsy voafetra" : ` • Sisa ${subscription.remainingReservations}`}
                    </p>
                  </div>
                  <StatusBadge status={subscription.status} />
                </div>
                ))}
              </div>
              <Pagination
                page={subscriptionPage}
                totalPages={subscriptionPages}
                total={subscriptionTotal}
                pageSize={PER_PAGE}
                basePath="/app/kaontiko"
                pageKey="subscriptionPage"
                searchParams={{ page: ticketPage, paymentPage }}
              />
            </CardContent>
          </Card>
        </div>

      <section className="card-surface p-5 sm:p-6">
        <SectionHeading title="Handoa na hanavao" description="Famindrana tanana amin’ny laharana ofisialy, miandry fanamarinana." />
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-border bg-background p-4">
            <p className="text-xs font-bold uppercase tracking-[0.06em] text-muted">MVola</p>
            <p className="mt-1 font-bold text-heading">{numbers.MVOLA ?? "Tsy voapetraka"}</p>
          </div>
          <div className="rounded-xl border border-border bg-background p-4">
            <p className="text-xs font-bold uppercase tracking-[0.06em] text-muted">Airtel Money</p>
            <p className="mt-1 font-bold text-heading">{numbers.AIRTEL_MONEY ?? "Tsy voapetraka"}</p>
          </div>
          <div className="rounded-xl border border-border bg-background p-4">
            <p className="text-xs font-bold uppercase tracking-[0.06em] text-muted">Orange Money</p>
            <p className="mt-1 font-bold text-heading">{numbers.ORANGE_MONEY ?? "Tsy voapetraka"}</p>
          </div>
        </div>
        <div className="mt-5 grid gap-6 lg:grid-cols-2">
          <div>
            <p className="mb-3 text-sm font-bold text-heading">Famindrana tanana</p>
            <PaymentForm
              plans={plans.map((plan) => ({ code: plan.code, nameMg: plan.nameMg, priceAriary: plan.priceAriary }))}
              numbers={numbers}
              waterPoints={waterPoints}
            />
          </div>
          <div>
            <p className="mb-3 text-sm font-bold text-heading">Fandoavana nomerika</p>
            <Alert variant="info">
              Tsy misy API fandoavana ofisialy no voaendrika amin’izao fotoana izao. Safidio ny fanodidina avy amin’ny operadora aoriana, dia araso ny fampitandremana n’ny mpitantana ambony na mpitantana ambony.
            </Alert>
          </div>
        </div>
      </section>

      <section className="card-surface overflow-hidden">
        <div className="border-b p-5"><h2 className="section-title">Tantaran’ny laharana</h2></div>
        {tickets.length === 0 ? (
          <div className="p-5"><EmptyState title="Tsy mbola nisy laharana" description="Ny famandrihanao dia hiseho eto." /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b bg-background text-xs uppercase tracking-[0.06em] text-muted">
                <tr><th className="px-5 py-3">Daty</th><th className="px-5 py-3">Toerana</th><th className="px-5 py-3">Laharana</th><th className="px-5 py-3">Siny</th><th className="px-5 py-3">Sata</th></tr>
              </thead>
              <tbody>
                {tickets.map((ticket) => (
                  <tr key={ticket.id} className="border-b last:border-0">
                    <td className="px-5 py-3 text-muted">{formatDateMG(ticket.createdAt)}</td>
                    <td className="px-5 py-3 text-heading">{ticket.waterPoint.name}</td>
                    <td className="px-5 py-3 font-bold text-heading">{displayTicketNumber(ticket.ticketNumber)}</td>
                    <td className="px-5 py-3 text-muted">{ticket.containersCount}</td>
                    <td className="px-5 py-3"><StatusBadge status={ticket.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          page={ticketPage}
          totalPages={ticketPages}
          total={ticketTotal}
          pageSize={PER_PAGE}
          basePath="/app/kaontiko"
          searchParams={{ paymentPage, subscriptionPage }}
        />
      </section>

      <section className="card-surface overflow-hidden">
        <div className="border-b p-5"><h2 className="section-title">Tantaran’ny fandoavana</h2></div>
        {payments.length === 0 ? (
          <div className="p-5"><EmptyState title="Tsy mbola nisy fandoavana" description="Ny fandoavana voaray dia hiseho eto." /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b bg-background text-xs uppercase tracking-[0.06em] text-muted">
                <tr><th className="px-5 py-3">Daty</th><th className="px-5 py-3">Drafitra</th><th className="px-5 py-3">Vola</th><th className="px-5 py-3">Fomba</th><th className="px-5 py-3">Sata</th></tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <tr key={payment.id} className="border-b last:border-0">
                    <td className="px-5 py-3 text-muted">{formatDateMG(payment.createdAt)}</td>
                    <td className="px-5 py-3 text-heading">{payment.plan.nameMg}</td>
                    <td className="px-5 py-3 font-semibold text-heading">{formatAriary(payment.amountAriary)}</td>
                    <td className="px-5 py-3 text-muted">{paymentMethodLabel(payment.method)}</td>
                    <td className="px-5 py-3"><StatusBadge status={payment.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          page={paymentPage}
          totalPages={paymentPages}
          total={paymentTotal}
          pageSize={PER_PAGE}
          basePath="/app/kaontiko"
          pageKey="paymentPage"
          searchParams={{ page: ticketPage, subscriptionPage }}
        />
      </section>
    </div>
  );
}
