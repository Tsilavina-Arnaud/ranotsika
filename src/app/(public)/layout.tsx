import { Suspense } from "react";
import { SiteFooter } from "@/components/layout/site-footer";
import SiteHeader from "@/components/layout/site-header";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Suspense fallback={<div className="h-18 border-b border-border bg-surface/95" />}>
        <SiteHeader />
      </Suspense>
      <main className="flex-1">
        <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-20 text-sm text-muted sm:px-6 lg:px-8">Ampidirana ny atiny…</div>}>
          {children}
        </Suspense>
      </main>
      <Suspense fallback={<div className="h-40 bg-primary-deep" />}>
        <SiteFooter />
      </Suspense>
    </div>
  );
}
