import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ compact = false, light = false, className }: { compact?: boolean; light?: boolean; className?: string }) {
  if (compact) {
    return (
      <Link href="/" className={cn("inline-flex items-center gap-2.5", className)} aria-label="RANOTSIKA">
        <Image src="/logo/ranotsika-icon.svg" alt="" width={38} height={38} priority />
        <span className={cn("text-lg font-extrabold tracking-[-0.03em]", light ? "text-white" : "text-heading")}>
          RANOTSIKA
        </span>
      </Link>
    );
  }
  return (
    <Link href="/" className={cn("inline-flex", className)} aria-label="RANOTSIKA — Mora, Tsotra, Mahomby">
      <Image
        src={light ? "/logo/ranotsika-monochrome.svg" : "/logo/ranotsika-horizontal.svg"}
        alt="RANOTSIKA"
        width={200}
        height={50}
        priority
        className="h-auto w-[160px] sm:w-[190px]"
      />
    </Link>
  );
}
