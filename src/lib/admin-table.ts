export type AdminQuery = Record<string, string | undefined | null>;

export function buildAdminUrl(basePath: string, query: AdminQuery, overrides: AdminQuery = {}) {
  const merged: AdminQuery = { ...query, ...overrides };
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(merged)) {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  }
  const search = params.toString();
  return search ? `${basePath}?${search}` : basePath;
}

export function parsePage(value: string | undefined) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? Math.min(parsed, 1000) : 1;
}

export function parsePageSize(value: string | undefined, allowed: readonly number[] = [10, 25, 50]) {
  const parsed = Number(value);
  return allowed.includes(parsed) ? parsed : allowed[1] ?? 25;
}

export function parseSort<T extends string>(value: string | undefined, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

export function parseDirection(value: string | undefined): "asc" | "desc" {
  return value === "asc" ? "asc" : "desc";
}
