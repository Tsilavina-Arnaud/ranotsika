"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Fandraisana" },
  { href: "/ny-fomba-fiasany", label: "Fomba fiasany" },
  { href: "/toerana-fakana-rano", label: "Toerana rano" },
  { href: "/vidiny", label: "Vidiny" },
  { href: "/fifandraisana", label: "Fifandraisana" },
];

export function SiteHeaderClient({ space }: { space: { href: string; label: string } | null }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const guestButtons = (
    <>
      <Link href="/miditra" className={buttonStyles({ variant: "outline", size: "sm" })}>Midira</Link>
      <Link href="/misoratra-anarana" className={buttonStyles({ variant: "primary", size: "sm" })}>Hisoratra</Link>
    </>
  );

  const mobileGuestButtons = (
    <div className="mt-3 grid grid-cols-2 gap-2">
      <Link href="/miditra" onClick={() => setOpen(false)} className={buttonStyles({ variant: "outline", size: "md" })}>Midira</Link>
      <Link href="/misoratra-anarana" onClick={() => setOpen(false)} className={buttonStyles({ variant: "primary", size: "md" })}>Hisoratra</Link>
    </div>
  );

  const spaceButton = space ? (
    <Link href={space.href} className={buttonStyles({ variant: "primary", size: "sm" })}>{space.label}</Link>
  ) : null;

  const mobileSpaceButton = space ? (
    <div className="mt-3">
      <Link href={space.href} onClick={() => setOpen(false)} className={cn(buttonStyles({ variant: "primary", size: "md" }), "w-full")}>
        {space.label}
      </Link>
    </div>
  ) : null;

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur-[6px]">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col">
          <Logo compact />
          <span className="ml-[48px] hidden text-[11px] font-semibold tracking-[0.08em] text-secondary-dark sm:block">
            MORA, TSOTRA, MAHOMBY
          </span>
        </div>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Fizaran-toerana">
          {links.map((link) => {
            const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
                  active ? "bg-primary-soft text-primary-dark" : "text-muted hover:bg-background hover:text-heading",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <ThemeToggle />
          {space ? spaceButton : guestButtons}
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <ThemeToggle />
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-border text-heading"
            aria-label={open ? "Hidy ny sakafo" : "Sokafy ny sakafo"}
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="border-t border-border bg-surface px-4 pb-5 pt-3 lg:hidden">
          <nav className="grid gap-1" aria-label="Fizaran-toerana finday">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "rounded-xl px-4 py-3 text-sm font-semibold",
                  pathname === link.href ? "bg-primary-soft text-primary-dark" : "text-heading hover:bg-background",
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>
          {space ? mobileSpaceButton : mobileGuestButtons}
        </div>
      ) : null}
    </header>
  );
}
