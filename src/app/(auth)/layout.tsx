import { Suspense } from "react";
import { Droplets, ShieldCheck, Smartphone } from "lucide-react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />

      <main className="flex-1">
        <div className="mx-auto grid max-w-7xl gap-0 lg:min-h-[720px] lg:grid-cols-[0.9fr_1.1fr]">
          <aside className="relative hidden flex-col justify-between overflow-hidden bg-primary-deep px-12 py-16 text-white lg:flex lg:px-14 lg:py-20">
            <div className="pointer-events-none absolute -right-28 -top-28 h-96 w-96 rounded-full border border-white/10" aria-hidden />
            <div className="pointer-events-none absolute -bottom-36 -left-20 h-[28rem] w-[28rem] rounded-full border border-white/10" aria-hidden />
            <div className="pointer-events-none absolute right-16 top-1/3 h-24 w-24 rounded-full bg-secondary/10 blur-3xl" aria-hidden />

            <div className="relative max-w-lg">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-secondary"><Droplets className="h-5 w-5" aria-hidden /></span>
                <span className="text-sm font-extrabold tracking-[0.08em]">RANOTSIKA</span>
              </div>
              <h2 className="mt-12 text-4xl font-extrabold leading-[1.08] tracking-[-0.04em] sm:text-5xl">
                Mamandrika toerana mialoha. Fadio ny fiandrasana lava.
              </h2>
              <p className="mt-6 text-base leading-8 text-blue-100">
                Safidio ny toerana fakana rano, mahazo laharana ianao, dia araho ny anjaranao tsy mijanona ela eny an-toerana.
              </p>
            </div>

            <div className="relative mt-12">
              <ul className="space-y-4 text-sm text-blue-50">
                <li className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10"><Smartphone className="h-4 w-4 text-secondary" aria-hidden /></span>
                  Famandrihana avy amin&apos;ny finday
                </li>
                <li className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10"><Droplets className="h-4 w-4 text-secondary" aria-hidden /></span>
                  Filaharana iray ho an&apos;ny rehetra
                </li>
                <li className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10"><ShieldCheck className="h-4 w-4 text-secondary" aria-hidden /></span>
                  Fahatongavana hamarinin&apos;ny mpitantana
                </li>
              </ul>
              <p className="mt-10 text-xs font-bold uppercase tracking-[0.18em] text-secondary">Mora, Tsotra, Mahomby</p>
            </div>
          </aside>

          <section className="flex items-center justify-center px-4 py-12 sm:px-8 lg:px-14 lg:py-16">
            <div className="w-full max-w-xl">{children}</div>
          </section>
        </div>
      </main>

      <Suspense fallback={<div className="h-40 bg-primary-deep" />}>
        <SiteFooter />
      </Suspense>
    </div>
  );
}
