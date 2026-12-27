import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { AuthSession } from "@/lib/authz";
import { recipientScopeWhere } from "./authz";
import { getLastSeenMap, getPresenceMap } from "./presence";
import type { RecipientPayload } from "./rooms";

const MAX_PAGE_SIZE = 20;
const MAX_PAGE = 25;

export async function searchRecipients(session: AuthSession, q = "", page = 1, pageSize = 10) {
  const term = q.trim().slice(0, 64);
  const take = Math.min(MAX_PAGE_SIZE, Math.max(5, pageSize));
  const safePage = Math.min(MAX_PAGE, Math.max(1, page));
  const scope = await recipientScopeWhere(session);
  const search: Prisma.UserWhereInput = term
    ? { OR: [{ fullName: { contains: term, mode: "insensitive" } }, { phone: { contains: term } }] }
    : {};
  const where: Prisma.UserWhereInput = { AND: [scope, search] };

  const [rows, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: { id: true, fullName: true, phone: true, role: true },
      orderBy: [{ fullName: "asc" }, { id: "asc" }],
      skip: (safePage - 1) * take,
      take: take + 1,
    }),
    prisma.user.count({ where }),
  ]);

  const hasMore = rows.length > take;
  const pageRows = rows.slice(0, take);
  const ids = pageRows.map((u) => u.id);
  const [presence, lastSeen] = await Promise.all([getPresenceMap(ids), getLastSeenMap(ids)]);

  const data: RecipientPayload[] = pageRows.map((u) => ({
    id: u.id,
    fullName: u.fullName,
    phone: u.phone,
    role: u.role,
    online: presence[u.id] ?? false,
    lastSeenAt: presence[u.id] ? null : lastSeen[u.id] ?? null,
  }));

  return { data, total, page: safePage, pageSize: take, hasMore };
}
