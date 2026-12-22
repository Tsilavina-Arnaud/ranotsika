export const instant = false;

import { redirect } from "next/navigation";
import { CreditCard, UserRound } from "lucide-react";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getPaymentNumbers } from "@/lib/config";
import { displayTicketNumber, formatAriary, formatDateMG } from "@/lib/format";
import { PageHeader, SectionHeading } from "@/components/shared/page";
import { StatusBadge } from "@/components/shared/status";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/feedback";
import { PaymentForm } from "./payment-form";

export default async function AccountPage() {
  const session = await getSession();
  if (!session) redirect("/miditra");
  if (session.role !== "USER") redirect(session.role === "SUPER_ADMIN" ? "/admin" : "/mpitantana");
  if (session.mustChangePassword) redirect("/ovaina-tenimiafina");

  const [subscriptions, payments, tickets, plans] = await Promise.all([
    prisma.subscription.findMany({
      where: { userId: session.id },
      include: { plan: true },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    prisma.payment.findMany({
      where: { userId: session.id },
      include: { plan: true },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    prisma.queueEntry.findMany({
      where: { userId: session.id },
      include: { waterPoint: true },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.subscriptionPlan.findMany({
      where: { isActive: true, code: { in: ["PLUS", "UNLIMITED"] } },
      orderBy: { priceAriary: "asc" },
    }),
  ]);

  const numbers = await getPaymentNumbers();

  return (
    <div className="space-y-8">
      <PageHeader title="Kaontiko" description="Ny mombamomba anao, ny famandrihana ary ny tantaran&apos;ny fandoavana." />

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
                      {formatDateMG(subscription.startsAt)} → {formatDateMG(subscription.endsAt)}
                      {subscription.remainingReservations == null ? " • Tsy voafetra" : ` • Sisa ${subscription.remainingReservations}`}
                    </p>
                  </div>
                  <StatusBadge status={subscription.status} />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <section className="card-surface p-5 sm:p-6">
        <SectionHeading title="Handoa na hanavao" description="Famindrana tanana amin&apos;ny laharana ofisialy, miandry fanamarinana." />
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
        <div className="mt-5 max-w-xl">
          <PaymentForm
            plans={plans.map((plan) => ({ code: plan.code, nameMg: plan.nameMg, priceAriary: plan.priceAriary }))}
            numbers={numbers}
          />
        </div>
      </section>

      <section className="card-surface overflow-hidden">
        <div className="border-b p-5"><h2 className="section-title">Tantaran&apos;ny laharana</h2></div>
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
      </section>

      <section className="card-surface overflow-hidden">
        <div className="border-b p-5"><h2 className="section-title">Tantaran&apos;ny fandoavana</h2></div>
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
                    <td className="px-5 py-3 text-muted">{payment.method}</td>
                    <td className="px-5 py-3"><Badge variant={payment.status === "CONFIRMED" ? "success" : payment.status === "REJECTED" ? "danger" : "accent"}>{payment.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
