export const instant = false;

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/feedback";
import { PageHeader, StatCard } from "@/components/shared/page";
import { buttonStyles } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/admin";
import { formatDateTimeMG } from "@/lib/format";
import { Prisma } from "@prisma/client";

export default async function AdminJournalPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; entity?: string }>;
}) {
  await requireSuperAdmin();
  const params = await searchParams;
  const q = (params.q || "").trim();
  const entity = (params.entity || "").trim();

  const where: Prisma.AuditLogWhereInput = {};
  if (entity) where.entityType = { equals: entity, mode: "insensitive" };
  if (q) {
    where.OR = [
      { action: { contains: q, mode: "insensitive" } },
      { entityType: { contains: q, mode: "insensitive" } },
      { entityId: { contains: q, mode: "insensitive" } },
      { actor: { fullName: { contains: q, mode: "insensitive" } } },
      { actor: { phone: { contains: q } } },
    ];
  }

  const [logs, total, entityTypes] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 150,
      include: { actor: true },
    }),
    prisma.auditLog.count(),
    prisma.auditLog.findMany({ select: { entityType: true }, distinct: ["entityType"], orderBy: { entityType: "asc" } }),
  ]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Firaketana hetsika"
        description="Hetsika manan-danja nataon'ny mpitantana ambony, tompon'andraikitra ary rafitra."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Hetsika voarakitra" value={total} />
        <StatCard label="Karazana hetsika" value={entityTypes.length} />
        <StatCard label="Fampisehoana" value={`${logs.length}`} hint="Hetsika farany indrindra" />
      </div>

      <form className="card-surface flex flex-col gap-3 p-4 sm:flex-row sm:items-center" method="get">
        <Input name="q" defaultValue={q} placeholder="Hetsika, mpanao na ID" className="sm:max-w-sm" />
        <Select name="entity" defaultValue={entity} className="sm:w-56">
          <option value="">Sokajy rehetra</option>
          {entityTypes.map((item) => (
            <option key={item.entityType} value={item.entityType}>{item.entityType}</option>
          ))}
        </Select>
        <button type="submit" className={buttonStyles({ size: "md" })}>Hitady</button>
      </form>

      {logs.length === 0 ? (
        <EmptyState title="Tsy misy hetsika mifanaraka" description="Ovay ny fikarohana na ny sivana sokajy." />
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="min-w-[900px] w-full text-left text-sm">
            <thead className="border-b bg-surface-alt text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-5 py-3">Daty</th>
                <th className="px-5 py-3">Mpanao</th>
                <th className="px-5 py-3">Hetsika</th>
                <th className="px-5 py-3">Sokajy</th>
                <th className="px-5 py-3">Antsipiriany</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {logs.map((log) => (
                <tr key={log.id} className="align-top">
                  <td className="px-5 py-4 text-muted">{formatDateTimeMG(log.createdAt)}</td>
                  <td className="px-5 py-4">
                    <p className="font-semibold text-heading">{log.actor?.fullName ?? "Rafitra"}</p>
                    <p className="text-xs text-muted">{log.actor?.phone ?? "-"}</p>
                  </td>
                  <td className="px-5 py-4 font-semibold text-heading">{log.action}</td>
                  <td className="px-5 py-4"><Badge variant="outline">{log.entityType}</Badge></td>
                  <td className="px-5 py-4">
                    <p className="text-xs text-muted">ID: {log.entityId || "-"}</p>
                    {log.details ? (
                      <pre className="mt-1 max-w-md overflow-x-auto whitespace-pre-wrap break-all text-xs text-muted">{JSON.stringify(log.details)}</pre>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
