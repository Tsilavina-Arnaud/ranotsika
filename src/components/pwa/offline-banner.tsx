"use client";

import { useOffline } from "next/offline";
import { WifiOff } from "lucide-react";

export function OfflineBanner() {
  const isOffline = useOffline();
  if (!isOffline) return null;

  return (
    <div role="status" className="sticky top-0 z-50 flex items-center justify-center gap-2 bg-warning px-4 py-2 text-center text-xs font-semibold text-primary-deep">
      <WifiOff className="h-4 w-4" aria-hidden />
      Tsy misy fifandraisana. Hiverina ho azy ny angona rehefa miverina ny tambajotra.
    </div>
  );
}
