import { Badge } from "@/components/ui/badge";
import type { BadgeProps } from "@/components/ui/badge";

export const STATUS_LABELS: Record<string, string> = {
  WAITING: "Miandry",
  NOTIFIED: "Nampandrenesina",
  NOTIFYING: "Antsoina",
  APPROACHING: "Manatona",
  PRESENT: "Efa tonga",
  SERVING: "Eo am-panompoana",
  COMPLETED: "Vita",
  DONE: "Vita",
  SKIPPED: "Tsy tonga",
  ABSENT: "Tsy tonga",
  CANCELLED: "Nofoanana",
  CANCELED: "Nofoanana",
  ACTIVE: "Mavitrika",
  SUSPENDED: "Natsahatra",
  TEMP_CLOSED: "Mikatona vetivety",
  PENDING: "Miandry fanamarinana",
  VERIFYING: "Eo am-panamarinana",
  CONFIRMED: "Voamarina",
  REJECTED: "Nolavina",
  EXPIRED: "Lany daty",
  REFUNDED: "Naverina",
  PROCESSING: "Eo am-pikarakarana",
  PENDING_REVIEW: "Miandry fanamarinan'ny porofo",
  SUCCESS: "Voamarina",
  FAILED: "Tsy nahomby",
};

const TONES: Record<string, BadgeProps["variant"]> = {
  WAITING: "neutral",
  NOTIFIED: "info",
  NOTIFYING: "info",
  APPROACHING: "accent",
  PRESENT: "success",
  SERVING: "info",
  COMPLETED: "success",
  DONE: "success",
  SKIPPED: "warning",
  ABSENT: "warning",
  CANCELLED: "danger",
  CANCELED: "danger",
  ACTIVE: "success",
  SUSPENDED: "danger",
  TEMP_CLOSED: "warning",
  PENDING: "accent",
  VERIFYING: "info",
  CONFIRMED: "success",
  REJECTED: "danger",
  EXPIRED: "neutral",
  PROCESSING: "info",
  PENDING_REVIEW: "warning",
  SUCCESS: "success",
  FAILED: "danger",
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <Badge variant={TONES[status] ?? "neutral"} className={className}>
      {STATUS_LABELS[status] ?? status}
    </Badge>
  );
}
