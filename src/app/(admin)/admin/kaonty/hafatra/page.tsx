import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/admin";
import { PageHeader, SectionHeading } from "@/components/shared/page";
import { buttonStyles } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/feedback";
import { formatDateMG } from "@/lib/format";
import { parsePage, parsePageSize } from "@/lib/admin-table";
import { FilterBar } from "@/components/admin/filter-bar";
import { Pagination } from "@/components/ui/pagination";
import { markContactReadAction, closeContactAction } from "./actions";

export const instant = false;

const PAGE_SIZES = [10, 25, 50] as const;

export default async function HafatraPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; pageSize?: string; q?: string }>;
}) {
  await requireSuperAdmin();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const currentPage = parsePage(sp.page);
  const perPage = parsePageSize(sp.pageSize, PAGE_SIZES);
  const where = q
    ? {
        OR: [
          { fullName: { contains: q, mode: "insensitive" as const } },
          { subject: { contains: q, mode: "insensitive" as const } },
          { message: { contains: q, mode: "insensitive" as const } },
          { phone: { contains: q } },
        ],
      }
    : {};
  const [messages, total, unread] = await Promise.all([
    prisma.contactMessage.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (currentPage - 1) * perPage,
      take: perPage,
    }),
    prisma.contactMessage.count({ where }),
    prisma.contactMessage.count({ where: { readAt: null } }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / perPage));

  return (
    <div className="space-y-8">
      <PageHeader
        title="Hafatra mpanao"
        description="Fampitahana rehetra avy amin’ny lohahevitra. Mifandray ny mpanakatra rehefa misy fanontanian'ny saiko."
        actions={<Link href="/admin/kaonty" className={buttonStyles({ variant: "outline" })}>Kaonty & rafitra</Link>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card-surface p-5"><p className="text-xs font-bold text-muted">Rehetra</p><p className="mt-2 text-2xl font-extrabold text-heading">{total}</p></div>
        <div className="card-surface p-5"><p className="text-xs font-bold text-muted">Tsy nandray</p><p className="mt-2 text-2xl font-extrabold text-warning">{unread}</p></div>
        <div className="card-surface p-5"><p className="text-xs font-bold text-muted">Noforonina farany</p><p className="mt-2 text-sm font-bold text-heading">{messages[0] ? formatDateMG(messages[0].createdAt) : "—"}</p></div>
      </div>

      <section>
        <SectionHeading title="Fampitahana" description="Aza mihinana hafatra rehefa nandray." />
        <div className="mt-5">
          <FilterBar
            basePath="/admin/kaonty/hafatra"
            q={q}
            searchPlaceholder="Karohy anarana, lohahevitra, hafatra…"
            pageSize={perPage}
            pageSizeOptions={[...PAGE_SIZES]}
          />
        </div>
        {messages.length === 0 ? (
          <div className="mt-5"><EmptyState title="Tsy misy hafatra" description="Tsy misy fampitahana avy amin’ny lohahevitra ao an-tranonao." /></div>
        ) : (
          <div className="card-surface mt-5 divide-y divide-border overflow-hidden">
            {messages.map((m) => (
              <div key={m.id} className="flex flex-wrap items-start justify-between gap-4 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-heading">{m.fullName}</p>
                    {m.readAt == null ? <Badge variant="warning">Tsy nandray</Badge> : <Badge variant="success">Nandray</Badge>}
                  </div>
                  <p className="text-sm text-primary-dark">{m.subject}</p>
                  <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-sm text-muted">{m.message}</p>
                  <p className="mt-2 text-xs text-muted">{m.phone} • Noforonina: {formatDateMG(m.createdAt)}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {m.readAt == null ? (
                    <form action={markContactReadAction.bind(null, m.id)}>
                      <button type="submit" className={buttonStyles({ variant: "outline", size: "sm" })}>Andraso</button>
                    </form>
                  ) : null}
                  {m.status === "CLOSED" ? null : (
                    <form action={closeContactAction.bind(null, m.id)}>
                      <button type="submit" className={buttonStyles({ variant: "ghost", size: "sm" })}>Fenoitra</button>
                    </form>
                  )}
                </div>
              </div>
            ))}
            <Pagination page={currentPage} totalPages={totalPages} total={total} pageSize={perPage} basePath="/admin/kaonty/hafatra" searchParams={{ q, pageSize: perPage }} />
          </div>
        )}
      </section>
    </div>
  );
}