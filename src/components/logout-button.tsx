"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function LogoutButton({ className }: { className?: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  return (
    <button
      onClick={async () => {
        setLoading(true);
        await fetch("/api/auth/logout", { method: "POST" });
        router.push("/miditra");
        router.refresh();
      }}
      disabled={loading}
      className={cn(
        "rounded-xl border border-[#f2c3c7] bg-white px-3.5 py-2 text-xs font-semibold text-danger transition-colors hover:bg-danger-soft disabled:opacity-60",
        className,
      )}
    >
      {loading ? "Mivoaka..." : "Hivoaka"}
    </button>
  );
}
