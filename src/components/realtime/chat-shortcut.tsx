"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { useRealtime } from "./realtime-provider";

export function ChatShortcut({ href }: { href: string }) {
  const pathname = usePathname();
  const { counts } = useRealtime();
  const active = pathname === href;

  return (
    <Link
      href={href}
      aria-label="Hafatra"
      title="Hafatra"
      className={`relative flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
        active
          ? "border-secondary/60 bg-secondary-soft text-secondary-dark"
          : "border-border text-heading hover:bg-primary-soft hover:text-primary"
      }`}
    >
      <MessageCircle className="h-5 w-5" aria-hidden />
      {counts.unreadMessages > 0 ? (
        <span aria-hidden="true" className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-secondary px-1 text-[10px] font-bold text-on-secondary shadow-[0_1px_4px_rgba(8,43,99,0.2)]">
          {counts.unreadMessages > 99 ? "99+" : counts.unreadMessages}
        </span>
      ) : null}
    </Link>
  );
}
