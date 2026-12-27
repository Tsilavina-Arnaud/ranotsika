import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";

export function FilterBar({
  basePath,
  q,
  searchPlaceholder,
  quick,
  advanced,
  sort,
  direction,
  sortOptions,
  pageSize,
  pageSizeOptions = [10, 25, 50],
  activeFilterCount = 0,
  resetHref,
}: {
  basePath: string;
  q: string;
  searchPlaceholder: string;
  quick?: React.ReactNode;
  advanced?: React.ReactNode;
  sort?: string;
  direction?: "asc" | "desc";
  sortOptions?: { value: string; label: string }[];
  pageSize?: number;
  pageSizeOptions?: number[];
  activeFilterCount?: number;
  resetHref?: string;
}) {
  return (
    <form method="get" action={basePath} className="card-surface p-4 sm:p-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1 lg:max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input name="q" defaultValue={q} placeholder={searchPlaceholder} className="pl-10" aria-label={searchPlaceholder} />
        </div>
        {quick ? <div className="flex flex-wrap items-center gap-3">{quick}</div> : null}
        <div className="flex items-center gap-2">
          <button type="submit" className={buttonStyles({ size: "md" })}>Hitady</button>
          <a href={resetHref ?? basePath} className={buttonStyles({ variant: "outline", size: "md" })} aria-label="Averina ny sivana">
            <RotateCcw className="h-4 w-4" />
          </a>
        </div>
      </div>

      {(advanced || sortOptions) ? (
        <details className="group mt-4 border-t pt-4">
          <summary className="inline-flex cursor-pointer list-none items-center gap-2 text-xs font-semibold text-primary-dark hover:text-primary [&::-webkit-details-marker]:hidden">
            <SlidersHorizontal className="h-4 w-4" aria-hidden />
            Fikarohana mandroso
            {activeFilterCount > 0 ? (
              <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-bold text-primary-dark">{activeFilterCount}</span>
            ) : null}
          </summary>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {advanced}
            {sortOptions ? (
              <div className="space-y-1.5">
                <label className="mb-1.5 block text-xs font-semibold text-heading" htmlFor="admin-sort">Filaharana</label>
                <div className="flex gap-2">
                  <Select name="sort" defaultValue={sort ?? sortOptions[0]?.value} className="flex-1 h-11">
                    {sortOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </Select>
                  <Select name="dir" defaultValue={direction ?? "desc"} className="w-28 h-11">
                    <option value="asc">Miakatra</option>
                    <option value="desc">Midina</option>
                  </Select>
                </div>
              </div>
            ) : null}
            {pageSize ? (
              <div className="space-y-1.5">
                <label className="mb-1.5 block text-xs font-semibold text-heading" htmlFor="admin-page-size">Isaky ny pejy</label>
                <Select name="pageSize" defaultValue={String(pageSize)} className="h-11">
                  {pageSizeOptions.map((size) => <option key={size} value={size}>{size} andalana</option>)}
                </Select>
              </div>
            ) : null}
          </div>
          <div className="mt-4 flex justify-end">
            <button type="submit" className={buttonStyles({ variant: "secondary", size: "sm" })}>Ampiharo ny sivana</button>
          </div>
        </details>
      ) : null}
    </form>
  );
}

export function FilterSelect({
  name,
  label,
  defaultValue,
  options,
  className,
}: {
  name: string;
  label: string;
  defaultValue?: string;
  options: { value: string; label: string }[];
  className?: string;
}) {
  return (
    <div className={className}>
      <label className="mb-1.5 block text-xs font-semibold text-heading" htmlFor={`filter-${name}`}>{label}</label>
      <Select name={name} defaultValue={defaultValue ?? ""} className="h-11" id={`filter-${name}`}>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </Select>
    </div>
  );
}

export function FilterInput({
  name,
  label,
  defaultValue,
  placeholder,
  className,
}: {
  name: string;
  label: string;
  defaultValue?: string;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className="mb-1.5 block text-xs font-semibold text-heading" htmlFor={`filter-${name}`}>{label}</label>
      <Input id={`filter-${name}`} name={name} defaultValue={defaultValue ?? ""} placeholder={placeholder} className="h-11" />
    </div>
  );
}
