import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./button";

type SearchParams = Record<string, string | number | undefined>;

export function Pagination({
  page,
  totalPages,
  total,
  pageSize,
  basePath,
  searchParams,
  pageKey = "page",
}: {
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  basePath: string;
  searchParams?: SearchParams;
  pageKey?: string;
}) {
  if (totalPages <= 1) return null;
  const build = (target: number) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(searchParams ?? {})) {
      if (value !== undefined && value !== "") params.set(key, String(value));
    }
    params.set(pageKey, String(target));
    return `${basePath}?${params.toString()}`;
  };
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <nav className="flex flex-col gap-3 border-t px-5 py-4 sm:flex-row sm:items-center sm:justify-between" aria-label="Pagementana">
      <p className="text-sm text-muted">
        <strong className="text-heading">{from}–{to}</strong> amin’ny {total}
      </p>
      <div className="flex gap-2">
        {page > 1 ? (
          <a href={build(page - 1)} aria-label="Pejy teo aloha">
            <Button variant="outline" size="sm">
              <ChevronLeft className="h-4 w-4" /> Teo aloha
            </Button>
          </a>
        ) : (
          <Button variant="outline" size="sm" disabled>
            <ChevronLeft className="h-4 w-4" /> Teo aloha
          </Button>
        )}
        {page < totalPages ? (
          <a href={build(page + 1)} aria-label="Pejy manaraka">
            <Button variant="outline" size="sm">
              Manaraka <ChevronRight className="h-4 w-4" />
            </Button>
          </a>
        ) : (
          <Button variant="outline" size="sm" disabled>
            Manaraka <ChevronRight className="h-4 w-4" />
          </Button>
        )}
      </div>
    </nav>
  );
}