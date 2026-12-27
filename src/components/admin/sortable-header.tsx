import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { buildAdminUrl, type AdminQuery } from "@/lib/admin-table";

export function SortableHeader({
  label,
  column,
  sort,
  direction,
  basePath,
  query,
  className,
}: {
  label: string;
  column: string;
  sort: string;
  direction: "asc" | "desc";
  basePath: string;
  query: AdminQuery;
  className?: string;
}) {
  const active = sort === column;
  const nextDirection = active && direction === "asc" ? "desc" : "asc";
  const href = buildAdminUrl(basePath, query, { sort: column, dir: nextDirection, page: "1" });
  return (
    <a
      href={href}
      className={`inline-flex items-center gap-1.5 hover:text-primary ${className ?? ""}`}
      aria-label={`${label} — tranga ${nextDirection === "asc" ? "miakatra" : "midina"}`}
    >
      {label}
      {active ? (
        direction === "asc" ? <ArrowUp className="h-3.5 w-3.5" /> : <ArrowDown className="h-3.5 w-3.5" />
      ) : (
        <ChevronsUpDown className="h-3.5 w-3.5 opacity-50" />
      )}
    </a>
  );
}
