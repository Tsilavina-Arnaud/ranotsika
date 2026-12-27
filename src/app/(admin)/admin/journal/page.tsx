export const instant = false;

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/feedback";
import { PageHeader, StatCard } from "@/components/shared/page";
import { buttonStyles } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/admin";
import { formatAriary, formatDateTimeMG } from "@/lib/format";
import {
  auditActionLabel,
  entityLabel,
  paymentMethodLabel,
  paymentStatusLabel,
  planCodeLabel,
  queueStatusLabel,
  subscriptionStatusLabel,
  maskPhone,
} from "@/lib/labels";
import { Prisma } from "@prisma/client";

type SearchParams = Promise<{ q?: string; entity?: string; page?: string; pageSize?: string }>;

type LogRow = {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  details: Prisma.JsonValue | null;
  createdAt: Date;
  actor: { fullName: string; phone: string } | null;
};

const PAGE_SIZE_OPTIONS = [10, 25, 50] as const;

function asRecord(value: Prisma.JsonValue | null): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) return value as Record<string, unknown>;
  return {};
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function describeEntry(entry: {
  ticketCode: string;
  containersCount: number;
  status: string;
  waterPoint: { name: string };
  user: { fullName: string; phone: string } | null;
  physicalName: string | null;
}) {
  return {
    "Laharana": entry.ticketCode,
    "Toerana": entry.waterPoint.name,
    "Mpandray": entry.user?.fullName ?? entry.physicalName ?? "Mpandray tonga",
    "Siny": `${entry.containersCount} siny`,
    "Sata": queueStatusLabel(entry.status),
  };
}

export default async function AdminJournalPage({ searchParams }: { searchParams: SearchParams }) {
  await requireSuperAdmin();
  const params = await searchParams;
  const q = (params.q || "").trim();
  const entity = (params.entity || "").trim();
  const page = Math.max(1, Number(params.page || 1) || 1);
  const requestedSize = Number(params.pageSize || 25);
  const pageSize = (PAGE_SIZE_OPTIONS as readonly number[]).includes(requestedSize) ? requestedSize : 25;

  const where: Prisma.AuditLogWhereInput = {};
  if (entity) where.entityType = entity;
  if (q) {
    where.OR = [
      { action: { contains: q, mode: "insensitive" } },
      { entityType: { contains: q, mode: "insensitive" } },
      { actor: { fullName: { contains: q, mode: "insensitive" } } },
      { actor: { phone: { contains: q } } },
    ];
  }

  const [total, entityTypes, logs] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({ where, select: { entityType: true }, distinct: ["entityType"], orderBy: { entityType: "asc" } }),
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { actor: { select: { fullName: true, phone: true } } },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const rows = logs as LogRow[];

  const entryIds = new Set<string>();
  const paymentIds = new Set<string>();
  const userIds = new Set<string>();
  const waterPointIds = new Set<string>();
  const subscriptionIds = new Set<string>();
  const planIds = new Set<string>();

  for (const log of rows) {
    const details = asRecord(log.details);
    const id = log.entityId;
    if (id) {
      if (log.entityType === "QueueEntry" || log.action.startsWith("QUEUE_") || log.action === "ADD_PHYSICAL_CLIENT") entryIds.add(id);
      else if (log.entityType === "Payment" || log.action === "REVIEW_PAYMENT" || log.action === "INITIATE_PAYMENT" || log.action === "ACTIVATE_SUBSCRIPTION") paymentIds.add(id);
      else if (log.entityType === "User" || log.action === "UPDATE_USER_ACCESS" || log.action === "MANAGER_PASSWORD_RESET") userIds.add(id);
      else if (log.entityType === "WaterPoint" || log.action === "CREATE_WATER_POINT" || log.action === "UPDATE_WATER_POINT") waterPointIds.add(id);
      else if (log.entityType === "Subscription") subscriptionIds.add(id);
    }
    for (const key of ["entryId", "paymentId", "subscriptionId", "userId", "managerId", "waterPointId", "planId"]) {
      const value = text(details[key]);
      if (!value) continue;
      if (key === "entryId") entryIds.add(value);
      else if (key === "paymentId") paymentIds.add(value);
      else if (key === "subscriptionId") subscriptionIds.add(value);
      else if (key === "userId" || key === "managerId") userIds.add(value);
      else if (key === "waterPointId") waterPointIds.add(value);
      else if (key === "planId") planIds.add(value);
    }
  }

  const [entries, payments, users, waterPoints, subscriptions, plans] = await Promise.all([
    entryIds.size ? prisma.queueEntry.findMany({ where: { id: { in: [...entryIds] } }, include: { waterPoint: true, user: true } }) : [],
    paymentIds.size ? prisma.payment.findMany({ where: { id: { in: [...paymentIds] } }, include: { user: true, plan: true } }) : [],
    userIds.size ? prisma.user.findMany({ where: { id: { in: [...userIds] } }, select: { id: true, fullName: true, phone: true } }) : [],
    waterPointIds.size ? prisma.waterPoint.findMany({ where: { id: { in: [...waterPointIds] } }, select: { id: true, name: true } }) : [],
    subscriptionIds.size ? prisma.subscription.findMany({ where: { id: { in: [...subscriptionIds] } }, include: { plan: true } }) : [],
    planIds.size ? prisma.subscriptionPlan.findMany({ where: { id: { in: [...planIds] } }, select: { id: true, nameMg: true } }) : [],
  ]);

  const entryMap = new Map(entries.map((entry) => [entry.id, entry]));
  const paymentMap = new Map(payments.map((payment) => [payment.id, payment]));
  const userMap = new Map(users.map((user) => [user.id, user]));
  const waterPointMap = new Map(waterPoints.map((point) => [point.id, point]));
  const subscriptionMap = new Map(subscriptions.map((subscription) => [subscription.id, subscription]));
  const planMap = new Map(plans.map((plan) => [plan.id, plan]));

  function resolveId(key: string, value: unknown): string | null {
    const id = text(value);
    if (!id) return null;
    if (key === "entryId" || key === "queueEntryId") {
      const entry = entryMap.get(id);
      return entry ? describeEntry(entry).Laharana : null;
    }
    if (key === "paymentId") {
      const payment = paymentMap.get(id);
      return payment ? payment.reference : null;
    }
    if (key === "subscriptionId") {
      const subscription = subscriptionMap.get(id);
      return subscription ? subscription.plan.nameMg : null;
    }
    if (key === "userId" || key === "managerId" || key === "assignedById") {
      return userMap.get(id)?.fullName ?? null;
    }
    if (key === "waterPointId") return waterPointMap.get(id)?.name ?? null;
    if (key === "planId") return planMap.get(id)?.nameMg ?? null;
    return null;
  }

  function statusLabel(key: string, value: unknown, action: string): string | null {
    const status = text(value);
    if (!status) return null;
    if (key === "from" || key === "to" || key === "status") {
      if (action.startsWith("QUEUE_") || logActionHasQueueStatus(action)) return queueStatusLabel(status);
      if (action.includes("PAYMENT") || action === "REVIEW_PAYMENT") return paymentStatusLabel(status);
      if (action.includes("SUBSCRIPTION")) return subscriptionStatusLabel(status);
      return queueStatusLabel(status);
    }
    return null;
  }

  function logActionHasQueueStatus(action: string) {
    return action.startsWith("QUEUE_");
  }

  function detailEntries(log: LogRow): Array<{ label: string; value: string }> {
    const details = asRecord(log.details);
    const entries: Array<{ label: string; value: string }> = [];

    const push = (label: string, value: string | null) => {
      if (value && value.length > 0) entries.push({ label, value });
    };

    for (const key of ["waterPointId", "entryId", "paymentId", "subscriptionId", "userId", "managerId", "planId"]) {
      const value = details[key];
      if (value === undefined || value === null) continue;
      const resolved = resolveId(key, value);
      if (resolved) push(key === "entryId" ? "Laharana" : key === "paymentId" ? "Fandoavana" : key === "subscriptionId" ? "Famandrihana" : key === "planId" ? "Drafitra" : key === "waterPointId" ? "Toerana" : "Mpampiasa", resolved);
    }

    if (details.ticketCode) push("Laharana", String(details.ticketCode));
    if (details.ticketNumber !== undefined) push("Numero laharana", String(details.ticketNumber).padStart(3, "0"));
    if (details.containersCount !== undefined) push("Isan'ny siny", `${details.containersCount} siny`);
    if (details.method !== undefined) push("Fomba fandoavana", paymentMethodLabel(String(details.method)));
    if (details.planCode !== undefined) push("Drafitra", planCodeLabel(String(details.planCode)));
    if (details.decision !== undefined) push("Kevitra", String(details.decision) === "CONFIRMED" ? "Voamarina" : "Nolavina");
    if (details.amountAriary !== undefined) push("Vola", formatAriary(Number(details.amountAriary)));
    if (details.months !== undefined) push("Firahana", `${details.months} volana`);
    if (details.from !== undefined) {
      const label = statusLabel("from", details.from, log.action);
      if (label) push("Sata tao", label);
    }
    if (details.to !== undefined) {
      const label = statusLabel("to", details.to, log.action);
      if (label) push("Sata vaovao", label);
    }
    if (details.status !== undefined) {
      const label = statusLabel("status", details.status, log.action);
      if (label) push("Sata", label);
    }
    if (details.isOpen !== undefined) push("Filaharana", details.isOpen ? "Misokatra" : "Mikatona");
    if (details.name !== undefined && typeof details.name === "string") push("Anarana", details.name);
    if (details.notes !== undefined && typeof details.notes === "string") push("Fanamafisana", details.notes);
    if (details.reason !== undefined && typeof details.reason === "string") push("Sesona", details.reason);
    if (details.reviewNote !== undefined && typeof details.reviewNote === "string") push("Fanamafisana", details.reviewNote);
    if (details.managerPhone !== undefined) {
      const phone = String(details.managerPhone);
      const user = [...userMap.values()].find((item) => item.phone === phone);
      push("Tompon'andraikitra", user?.fullName ?? maskPhone(phone));
    }
    if (details.phone !== undefined && typeof details.phone === "string") push("Telefaona", maskPhone(details.phone));
    if (details.reference !== undefined) push("Laharana fandoavana", `•••${String(details.reference).slice(-4)}`);
    if (details.externalReference !== undefined) push("Laharana externa", `•••${String(details.externalReference).slice(-4)}`);

    return entries;
  }

  function summary(log: LogRow) {
    const details = asRecord(log.details);
    const action = log.action;
    const entry = details.entryId ? entryMap.get(String(details.entryId)) : log.entityType === "QueueEntry" ? entryMap.get(log.entityId ?? "") : undefined;
    const payment = details.paymentId ? paymentMap.get(String(details.paymentId)) : log.entityType === "Payment" ? paymentMap.get(log.entityId ?? "") : undefined;
    const waterPoint = details.waterPointId ? waterPointMap.get(String(details.waterPointId)) : null;
    const code = entry?.ticketCode ?? (details.ticketCode ? String(details.ticketCode) : null);
    const pointName = waterPoint?.name ?? entry?.waterPoint.name ?? null;

    if (action === "ADD_PHYSICAL_CLIENT" && code && pointName) return `Ampidina ny mpandray tonga mivantana ${code} ao amin'ny ${pointName}.`;
    if ((action === "QUEUE_CALL" || action === "QUEUE_CALL_NEXT") && code && pointName) return `Antsoina ny laharana ${code} ao amin'ny ${pointName}.`;
    if ((action === "QUEUE_APPROACH" || action === "QUEUE_PRESENT" || action === "QUEUE_SERVING" || action === "QUEUE_DONE" || action === "QUEUE_ABSENT" || action === "QUEUE_CANCEL") && code && pointName) return `${auditActionLabel(action)} ny laharana ${code} ao amin'ny ${pointName}.`;
    if (action === "RESERVE_TICKET" && code && pointName) return `Fanandrika ny laharana ${code} ao amin'ny ${pointName}.`;
    if (action === "CANCEL_TICKET" && code && pointName) return `Nofoanana ny laharana ${code} ao amin'ny ${pointName}.`;
    if (action === "REVIEW_PAYMENT" && payment) return `${auditActionLabel(action)} ny fandoavana ${formatAriary(payment.amountAriary)} avy amin'ny ${payment.user.fullName}.`;
    if (action === "INITIATE_PAYMENT" && payment) return `Fanombohana ny fandoavana ${formatAriary(payment.amountAriary)} avy amin'ny ${payment.user.fullName}.`;
    if (action === "ASSIGN_MANAGER" && details.name) return `Voatendry ny tompon'andraikitra ${details.name}.`;
    if (action === "CREATE_WATER_POINT" && details.name) return `Famirapitra ny toerana rano ${details.name}.`;
    if (action === "UPDATE_USER_ACCESS") return `Fanovana ny alalana amboary sy ny sata kaonty.`;
    if (action === "ASSIGN_SUBSCRIPTION") return `Nampita ny famandrihana.`;
    if (action === "UPDATE_PASSWORD" || action === "PASSWORD_CHANGE" || action === "MANAGER_PASSWORD_RESET") return `Fanovana ny tenimiafina.`;
    if (action === "CONTACT_MESSAGE") return `Fampitandremana hafatra.`;
    return `${auditActionLabel(action)} • ${entityLabel(log.entityType)}.`;
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Firaketana hetsika"
        description="Hetsika manan-danja nataon'ny mpitantana ambony, tompon'andraikitra ary rafitra. Afaka tantara ary valiny, tsy kely kely IDs."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Hetsika rehetra" value={total} />
        <StatCard label="Karazana entita" value={entityTypes.length} />
        <StatCard label="Fampisehoana" value={`${rows.length} amin'ity pejy ity`} hint={`Pejy ${safePage} / ${totalPages}`} />
      </div>

      <form className="card-surface flex flex-col gap-3 p-4 sm:flex-row sm:items-end" method="get">
        <Input name="q" defaultValue={q} placeholder="Hetsika na mpanao" className="sm:max-w-sm" />
        <Select name="entity" defaultValue={entity} className="sm:w-72">
          <option value="">Sokajy rehetra</option>
          {entityTypes.map((item) => (
            <option key={item.entityType} value={item.entityType}>{entityLabel(item.entityType)}</option>
          ))}
        </Select>
        <Select name="pageSize" defaultValue={String(pageSize)} className="sm:w-40">
          {PAGE_SIZE_OPTIONS.map((size) => <option key={size} value={size}>{size} laharana</option>)}
        </Select>
        <button type="submit" className={buttonStyles({ size: "md" })}>Hitady</button>
      </form>

      {rows.length === 0 ? (
        <EmptyState title="Tsy misy hetsika mifanaraka" description="Ovay ny fikarohana na ny sivana sokajy." />
      ) : (
        <div className="space-y-4">
          <div className="card-surface overflow-hidden">
            <div className="divide-y divide-border">
              {rows.map((log) => {
                const details = detailEntries(log);
                return (
                  <article key={log.id} className="p-5 sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-[0.06em] text-muted">{formatDateTimeMG(log.createdAt)} • {log.actor?.fullName ?? "Rafitra"}</p>
                        <h2 className="mt-1 text-base font-bold text-heading">{summary(log)}</h2>
                      </div>
                      <Badge variant="outline">{entityLabel(log.entityType)}</Badge>
                    </div>
                    {details.length > 0 ? (
                      <dl className="mt-3 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
                        {details.map((detail) => (
                          <div key={detail.label} className="flex justify-between gap-4 border-b border-border/60 py-1 last:border-0">
                            <dt className="text-muted">{detail.label}</dt>
                            <dd className="text-right font-medium text-heading">{detail.value}</dd>
                          </div>
                        ))}
                      </dl>
                    ) : null}
                  </article>
                );
              })}
            </div>
          </div>
          <Pagination
            page={safePage}
            totalPages={totalPages}
            total={total}
            pageSize={pageSize}
            basePath="/admin/journal"
            searchParams={{ q, entity, pageSize: String(pageSize) }}
          />
        </div>
      )}
    </div>
  );
}