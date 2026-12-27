"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function LogoutButton({ className }: { className?: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        setLoading(true);
        try {
          await fetch("/api/auth/logout", { method: "POST" });
        } finally {
          router.replace("/miditra");
          router.refresh();
        }
      }}
      disabled={loading}
      className={cn(buttonStyles({ variant: "danger", size: "sm" }), className)}
    >
      <LogOut className="h-4 w-4 shrink-0" aria-hidden />
      {loading ? "Mivoaka..." : "Hivoaka"}
    </button>
  );
}
