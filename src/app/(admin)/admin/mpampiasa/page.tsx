export const instant = false;

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/feedback";
import { PageHeader, SectionHeading, StatCard } from "@/components/shared/page";
import { StatusBadge } from "@/components/shared/status";
import { Pagination } from "@/components/ui/pagination";
import { FilterBar, FilterInput, FilterSelect } from "@/components/admin/filter-bar";
import { SortableHeader } from "@/components/admin/sortable-header";
import { ConfirmDeleteModal, CrudCreateButton, CrudEditTrigger, CrudViewTrigger } from "@/components/admin/crud-ui";
import {
  parseDirection,
  parsePage,
  parsePageSize,
  parseSort,
  type AdminQuery,
} from "@/lib/admin-table";
import { prisma } from "@/lib/prisma";
import { subscriptionValidity } from "@/lib/subscriptions";
import { requireSuperAdmin } from "@/lib/admin";
import { formatDateMG, serviceDayStart } from "@/lib/format";
import { ACTIVE_ENTRY_STATUSES } from "@/lib/queue";
import { Prisma, UserRole, AccountStatus } from "@prisma/client";
import { UserControls } from "./user-controls";
import { CreateUserForm } from "./create-user-form";
import { EditUserForm } from "./edit-user-form";
import { deleteUserAction } from "../actions";

const BASE_PATH = "/admin/mpampiasa";
const roles = ["USER", "MANAGER", "SUPER_ADMIN"] as const;
const statuses = ["ACTIVE", "SUSPENDED"] as const;
const roleOptions = [
  { value: "", label: "Andraikitra rehetra" },
  { value: "USER", label: "Mpampiasa" },
  { value: "MANAGER", label: "Tompon'andraikitra" },
  { value: "SUPER_ADMIN", label: "mpitantana ambony" },
];
const statusOptions = [
  { value: "", label: "Sata rehetra" },
  { value: "ACTIVE", label: "Mavitrika" },
  { value: "SUSPENDED", label: "Natsahatra" },
];
const sortOptions = [
  { value: "createdAt", label: "Daty famoronana" },
  { value: "fullName", label: "Anarana" },
  { value: "phone", label: "Laharan-telefaona" },
  { value: "role", label: "Andraikitra" },
  { value: "status", label: "Sata" },
] as const;
const sortColumns = sortOptions.map((item) => item.value);

type SearchParams = {
  q?: string;
  role?: string;
  status?: string;
  plan?: string;
  verified?: string;
  fokontany?: string;
  sort?: string;
  dir?: string;
  page?: string;
  pageSize?: string;
};

function roleLabel(role: string) {
  return role === "SUPER_ADMIN" ? "mpitantana ambony" : role === "MANAGER" ? "Tompon'andraikitra" : "Mpampiasa";
}

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const admin = await requireSuperAdmin();
  const params = await searchParams;
  const q = (params.q || "").trim();
  const role = roles.includes(params.role as (typeof roles)[number]) ? (params.role as UserRole) : "";
  const status = statuses.includes(params.status as (typeof statuses)[number]) ? (params.status as AccountStatus) : "";
  const plan = (params.plan || "").trim();
  const verified = params.verified === "true" || params.verified === "false" ? params.verified : "";
  const fokontany = (params.fokontany || "").trim();
  const sort = parseSort(params.sort, sortColumns, "createdAt");
  const direction = parseDirection(params.dir);
  const currentPage = parsePage(params.page);
  const perPage = parsePageSize(params.pageSize);
  const query: AdminQuery = { q, role, status, plan, verified, fokontany, sort, dir: direction, pageSize: String(perPage) };

  const where: Prisma.UserWhereInput = { deletedAt: null };
  if (role) where.role = role;
  if (status) where.status = status;
  if (verified === "true") where.isPhoneVerified = true;
  if (verified === "false") where.isPhoneVerified = false;
  if (fokontany) where.fokontany = { contains: fokontany, mode: "insensitive" };
  if (plan === "NONE") where.subscriptions = { none: { status: "ACTIVE" } };
  else if (plan) where.subscriptions = { some: { status: "ACTIVE", plan: { code: plan as never } } };
  if (q) {
    where.OR = [
      { fullName: { contains: q, mode: "insensitive" } },
      { phone: { contains: q } },
      { fokontany: { contains: q, mode: "insensitive" } },
      { neighborhood: { contains: q, mode: "insensitive" } },
      { district: { contains: q, mode: "insensitive" } },
    ];
  }

  const orderBy: Prisma.UserOrderByWithRelationInput =
    sort === "fullName" ? { fullName: direction }
      : sort === "phone" ? { phone: direction }
        : sort === "role" ? { role: direction }
          : sort === "status" ? { status: direction }
            : { createdAt: direction };

  const today = await serviceDayStart();
  const [users, plans, total, activeUsers, suspendedUsers, verifiedUsers] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy,
      skip: (currentPage - 1) * perPage,
      take: perPage,
      include: {
        subscriptions: { where: { status: "ACTIVE" }, include: { plan: true }, take: 1, orderBy: { createdAt: "desc" } },
        queueEntries: {
          where: { status: { in: ACTIVE_ENTRY_STATUSES }, queue: { queueDate: today } },
          take: 1,
          select: { ticketCode: true },
          orderBy: { ticketNumber: "asc" },
        },
        managedWaterPoints: { select: { waterPoint: { select: { name: true } } } },
      },
    }),
    prisma.subscriptionPlan.findMany({ where: { isActive: true }, orderBy: { priceAriary: "asc" } }),
    prisma.user.count({ where }),
    prisma.user.count({ where: { ...where, status: "ACTIVE" } }),
    prisma.user.count({ where: { ...where, status: "SUSPENDED" } }),
    prisma.user.count({ where: { ...where, isPhoneVerified: true } }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const activeFilterCount = [role, status, plan, verified, fokontany].filter(Boolean).length;
  const planOptions = plans.map((item) => ({ code: item.code, name: item.nameMg, durationDays: item.durationDays }));
  const filterPlanOptions = [
    { value: "", label: "Famandrihana rehetra" },
    { value: "NONE", label: "Tsy misy famandrihana" },
    ...plans.map((item) => ({ value: item.code, label: item.nameMg })),
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        title="Mpampiasa sy andraikitra"
        description="Tantano ny kaonty rehetra: fikarohana mandroso, fanovana, famandrihana ary famafana."
        actions={
          <CrudCreateButton label="Mpampiasa vaovao" title="Kaonty vaovao" description="Hamorona kaonty mpampiasa, tompon'andraikitra na mpitantana ambony.">
            <CreateUserForm />
          </CrudCreateButton>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Kaonty mifanaraka" value={total} />
        <StatCard label="Mavitrika" value={activeUsers} tone="success" />
        <StatCard label="Natsahatra" value={suspendedUsers} tone="danger" />
        <StatCard label="Laharana voamarina" value={verifiedUsers} tone="accent" />
      </div>

      <FilterBar
        basePath={BASE_PATH}
        q={q}
        searchPlaceholder="Anarana, telefaona, fokontany na distrika"
        activeFilterCount={activeFilterCount}
        sort={sort}
        direction={direction}
        sortOptions={sortOptions.map((item) => ({ ...item }))}
        pageSize={perPage}
        quick={
          <>
            <FilterSelect name="role" label="Andraikitra" defaultValue={role} options={roleOptions} className="w-44" />
            <FilterSelect name="status" label="Sata" defaultValue={status} options={statusOptions} className="w-40" />
          </>
        }
        advanced={
          <>
            <FilterSelect name="plan" label="Famandrihana" defaultValue={plan} options={filterPlanOptions} />
            <FilterSelect name="verified" label="Fanamarinana" defaultValue={verified} options={[
              { value: "", label: "Rehetra" },
              { value: "true", label: "Voamarina" },
              { value: "false", label: "Tsy voamarina" },
            ]} />
            <FilterInput name="fokontany" label="Fokontany" defaultValue={fokontany} placeholder="Ohatra: Analakely" />
          </>
        }
      />

      <section>
        <SectionHeading title="Lisitry ny mpampiasa" description="Tsindrio ny maso hijerena ny antsipiriany, ny pensily hanovana, na ny fako hamafana." />
        {users.length === 0 ? (
          <div className="mt-5">
            <EmptyState title="Tsy misy mpampiasa mifanaraka" description="Ovay ny fikarohana na ny sivana." />
          </div>
        ) : (
          <div className="card-surface mt-5 overflow-x-auto">
            <table className="w-full min-w-[900px] table-fixed text-left text-sm">
              <thead className="border-b bg-surface-alt text-[11px] uppercase tracking-[0.06em] text-muted">
                <tr>
                  <th className="w-[21%] px-4 py-3"><SortableHeader label="Mpampiasa" column="fullName" sort={sort} direction={direction} basePath={BASE_PATH} query={query} /></th>
                  <th className="w-[14%] px-4 py-3"><SortableHeader label="Andraikitra" column="role" sort={sort} direction={direction} basePath={BASE_PATH} query={query} /></th>
                  <th className="w-[11%] px-4 py-3"><SortableHeader label="Sata" column="status" sort={sort} direction={direction} basePath={BASE_PATH} query={query} /></th>
                  <th className="w-[16%] px-4 py-3">Famandrihana</th>
                  <th className="w-[15%] px-4 py-3">Fokontany</th>
                  <th className="w-[11%] px-4 py-3">Laharana anio</th>
                  <th className="w-[12%] px-4 py-3 text-right">Hetsika</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {users.map((user) => {
                  const subscription = user.subscriptions[0];
                  const ticket = user.queueEntries[0];
                  return (
                    <tr key={user.id} className="hover:bg-primary-soft/30">
                      <td className="px-4 py-3">
                        <p className="truncate font-semibold text-heading" title={user.fullName}>{user.fullName}</p>
                        <p className="truncate text-xs text-muted" title={user.phone}>{user.phone}</p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={user.role === "SUPER_ADMIN" ? "accent" : user.role === "MANAGER" ? "info" : "neutral"}>
                          {roleLabel(user.role)}
                        </Badge>
                      </td>
                      <td className="px-4 py-3"><StatusBadge status={user.status} /></td>
                      <td className="px-4 py-3">
                        <p className="truncate text-xs font-semibold text-heading" title={subscription?.plan.nameMg}>{subscription?.plan.nameMg ?? "Tsy misy"}</p>
                        <p className="truncate text-[11px] text-muted" title={subscription ? subscriptionValidity(subscription.endsAt) : undefined}>
                          {subscription ? (subscription.endsAt ? `Hatramin'ny ${formatDateMG(subscription.endsAt)}` : "Mandra-pahalany isa") : "-"}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="truncate text-xs text-foreground" title={user.fokontany || undefined}>{user.fokontany || "-"}</p>
                        <p className="truncate text-[11px] text-muted" title={user.neighborhood || undefined}>{user.neighborhood || ""}</p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {ticket ? <span className="font-bold text-primary-dark">{ticket.ticketCode}</span> : <span className="text-muted">-</span>}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <CrudViewTrigger ariaLabel={`Hijery ${user.fullName}`} title={user.fullName} description="Antsipirian'ny kaonty sy famandrihana">
                            <div className="space-y-4 text-sm">
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge variant={user.role === "SUPER_ADMIN" ? "accent" : user.role === "MANAGER" ? "info" : "neutral"}>
                                  {roleLabel(user.role)}
                                </Badge>
                                <StatusBadge status={user.status} />
                                <Badge variant={user.isPhoneVerified ? "success" : "warning"}>
                                  {user.isPhoneVerified ? "Laharana voamarina" : "Tsy voamarina"}
                                </Badge>
                              </div>
                              <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
                                <div><dt className="text-xs text-muted">Anarana</dt><dd className="font-medium text-heading">{user.fullName}</dd></div>
                                <div><dt className="text-xs text-muted">Laharan-telefaona</dt><dd className="font-medium text-heading">{user.phone}</dd></div>
                                <div><dt className="text-xs text-muted">Nisoratra</dt><dd className="font-medium text-heading">{formatDateMG(user.createdAt)}</dd></div>
                                <div><dt className="text-xs text-muted">Famandrihana</dt><dd className="font-medium text-heading">{subscription ? `${subscription.plan.nameMg} • ${subscriptionValidity(subscription.endsAt)}` : "Tsy misy"}</dd></div>
                                <div><dt className="text-xs text-muted">Toerana / Fokontany</dt><dd className="font-medium text-heading">{[user.fokontany, user.neighborhood, user.commune].filter(Boolean).join(" • ") || "-"}</dd></div>
                                <div><dt className="text-xs text-muted">Toerana tantanana</dt><dd className="font-medium text-heading">{user.managedWaterPoints.map((link) => link.waterPoint.name).join(", ") || "Tsy voatendry"}</dd></div>
                                <div><dt className="text-xs text-muted">Laharana anio</dt><dd className="font-medium text-heading">{ticket?.ticketCode ?? "-"}</dd></div>
                                {subscription ? <div><dt className="text-xs text-muted">Sisa famandrihana</dt><dd className="font-medium text-heading">{subscription.remainingReservations == null ? "Tsy voafetra" : subscription.remainingReservations}</dd></div> : null}
                              </dl>
                              <div className="border-t pt-4">
                                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">Omeo famandrihana</p>
                                <UserControls
                                  userId={user.id}
                                  role={user.role}
                                  status={user.status}
                                  planCode={subscription?.plan.code}
                                  plans={planOptions}
                                />
                              </div>
                            </div>
                          </CrudViewTrigger>
                          <CrudEditTrigger ariaLabel={`Hanova ${user.fullName}`} title="Hanova ny kaonty" description={user.fullName}>
                            <EditUserForm isSelf={user.id === admin.id} user={{
                              id: user.id,
                              fullName: user.fullName,
                              phone: user.phone,
                              role: user.role,
                              status: user.status,
                              isPhoneVerified: user.isPhoneVerified,
                              region: user.region,
                              district: user.district,
                              commune: user.commune,
                              fokontany: user.fokontany,
                              neighborhood: user.neighborhood,
                            }} />
                          </CrudEditTrigger>
                          <ConfirmDeleteModal action={deleteUserAction.bind(null, user.id)} entityName={user.fullName} ariaLabel={`Hamafa ${user.fullName}`} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <Pagination
              page={currentPage}
              totalPages={totalPages}
              total={total}
              pageSize={perPage}
              basePath={BASE_PATH}
              searchParams={{ ...query, page: undefined }}
            />
          </div>
        )}
      </section>
    </div>
  );
}
