import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { ArrowRight, CalendarDays, Droplets, MapPin } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { StatusBadge } from "@/components/shared/status";
import { buttonStyles } from "@/components/ui/button";
import { formatAriary, formatDateTimeMG } from "@/lib/format";

export function TicketCard({
  ticketCode,
  waterPoint,
  status,
  containersCount,
  createdAt,
  position,
  peopleAhead,
  qrValue,
  href,
  cancelAction,
}: {
  ticketCode: string;
  waterPoint: string;
  status: string;
  containersCount: number;
  createdAt: Date | string;
  position: number | null;
  peopleAhead: number | null;
  qrValue?: string;
  href?: string;
  cancelAction?: React.ReactNode;
}) {
  return (
    <div className="card-surface overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-primary-deep px-5 py-4 text-white">
        <Logo compact light />
        <span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold text-primary-deep">LAHARANA</span>
      </div>
      <div className="grid gap-5 p-5 sm:grid-cols-[1fr_auto]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">Laharana androany</p>
          <p className="mt-1 text-4xl font-extrabold tracking-[-0.04em] text-primary-deep">{ticketCode}</p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <StatusBadge status={status} />
            <span className="text-sm font-medium text-heading">{position ? `#${String(position).padStart(3, "0")}` : "-"}</span>
            <span className="text-sm text-muted">{peopleAhead ?? "-"} olona eo alohanao</span>
          </div>
          <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
            <div className="flex gap-2.5"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden /><div><dt className="text-xs text-muted">Toerana fakana rano</dt><dd className="font-semibold text-heading">{waterPoint}</dd></div></div>
            <div className="flex gap-2.5"><Droplets className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden /><div><dt className="text-xs text-muted">Siny</dt><dd className="font-semibold text-heading">{containersCount}</dd></div></div>
            <div className="flex gap-2.5"><CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden /><div><dt className="text-xs text-muted">Daty sy ora</dt><dd className="font-semibold text-heading">{formatDateTimeMG(createdAt)}</dd></div></div>
            <div><dt className="text-xs text-muted">Saram-pampiasana nomerika</dt><dd className="font-semibold text-heading">{formatAriary(0)}</dd></div>
          </dl>
        </div>
        <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-white p-4">
          <QRCodeSVG value={qrValue ?? ticketCode} size={104} level="M" fgColor="#082B63" bgColor="#FFFFFF" />
          <p className="text-center text-[11px] leading-4 text-muted">Asehoy eo amin&apos;ny toerana fakana rano</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 border-t bg-background px-5 py-4">
        {href ? <Link href={href} className={buttonStyles({ variant: "primary", size: "sm" })}>Hijery ny filaharana <ArrowRight className="h-4 w-4" /></Link> : null}
        {cancelAction}
      </div>
    </div>
  );
}
