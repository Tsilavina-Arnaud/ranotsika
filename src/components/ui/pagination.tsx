import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./button";

export function Pagination({
  page,
  totalPages,
  basePath,
}: {
  page: number;
  totalPages: number;
  basePath: string;
}) {
  if (totalPages <= 1) return null;
  const href = (p: number) => `${basePath}${basePath.includes("?") ? "&" : "?"}page=${p}`;
  return (
    <nav className="flex items-center justify-between border-t px-5 py-4" aria-label="Pagementana">
      <span className="text-xs text-muted">
        Pejy {page} / {totalPages}
      </span>
      <div className="flex gap-2">
        {page > 1 ? (
          <a href={href(page - 1)} aria-label="Pejy teo aloha">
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
          <a href={href(page + 1)} aria-label="Pejy manaraka">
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
