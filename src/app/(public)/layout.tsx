import { Suspense } from "react";
import { LoadingSpinner } from "@/components/ui/feedback";
import { SiteFooter } from "@/components/layout/site-footer";
import SiteHeader from "@/components/layout/site-header";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Suspense fallback={<div className="h-18 border-b border-border bg-surface/95" />}>
        <SiteHeader />
      </Suspense>
      <main className="flex-1">
        <Suspense fallback={<div className="mx-auto flex max-w-7xl justify-center px-4 py-20 sm:px-6 lg:px-8"><LoadingSpinner label="Ampidirana ny atiny…" /></div>}>
          {children}
        </Suspense>
      </main>
      <Suspense fallback={<div className="h-40 bg-primary-deep" />}>
        <SiteFooter />
      </Suspense>
    </div>
  );
}
