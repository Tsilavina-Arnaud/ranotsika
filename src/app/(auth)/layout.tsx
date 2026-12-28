import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, Droplets, ShieldCheck, Smartphone } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { AuthShowcase } from "@/components/auth/auth-showcase";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background lg:flex-row">
      <aside className="relative hidden w-[44%] flex-col justify-between overflow-hidden bg-primary-deep px-12 py-14 text-white lg:flex xl:px-16 xl:py-16">
        <div className="relative">
          <Logo compact light />
          <p className="mt-4 text-xs font-bold uppercase tracking-[0.18em] text-secondary">Mora, Tsotra, Mahomby</p>
          <h2 className="mt-10 max-w-md text-4xl font-extrabold leading-[1.1] tracking-[-0.04em] xl:text-[2.75rem]">
            Mamandrika toerana mialoha. Fadio ny fiandrasana lava.
          </h2>
          <p className="mt-5 max-w-md text-base leading-7 text-blue-100">
            Safidio ny toerana fakana rano, mahazo laharana ianao, dia araho ny anjaranao tsy mijanona ela eny an-toerana.
          </p>
        </div>

        <div className="relative my-10">
          <Suspense fallback={<div className="h-80 w-full max-w-md animate-pulse rounded-[24px] border border-white/10 bg-white/[0.05]" />}>
            <AuthShowcase />
          </Suspense>
        </div>

        <ul className="relative grid grid-cols-3 gap-4 border-t border-white/15 pt-6 text-xs font-semibold text-blue-50">
          <li className="flex items-center gap-2"><Smartphone className="h-4 w-4 shrink-0 text-secondary" aria-hidden />Famandrihana finday</li>
          <li className="flex items-center gap-2"><Droplets className="h-4 w-4 shrink-0 text-secondary" aria-hidden />Filaharana iray</li>
          <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 shrink-0 text-secondary" aria-hidden />Fahatongavana voamarina</li>
        </ul>
      </aside>

      <div className="flex flex-1 flex-col">
        <div className="flex items-center justify-between gap-4 border-b border-border bg-surface px-4 py-3 sm:px-6 lg:hidden">
          <Logo compact />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-bold text-primary-dark">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Fandraisana
            </Link>
          </div>
        </div>

        <div className="animate-rise px-4 pb-3 pt-4 sm:px-6 sm:pt-6 lg:hidden">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Mora, Tsotra, Mahomby</p>
          <p className="mt-0.5 text-sm leading-6 text-muted">Mamandrika laharana mialoha, araho ny anjaranao.</p>
        </div>

        <main className="flex flex-1 items-start justify-center px-4 pb-12 sm:px-6 lg:items-center lg:px-10 lg:py-12">
          <div className="animate-rise w-full max-w-xl lg:max-w-2xl">{children}</div>
        </main>

        <div className="hidden items-center justify-between gap-4 border-t border-border px-10 py-5 text-xs text-muted lg:flex">
          <span>© RANOTSIKA · Mora, Tsotra, Mahomby</span>
          <div className="flex items-center gap-5">
            <Link href="/fepetra-fampiasana" className="font-semibold hover:text-primary">Fepetra fampiasana</Link>
            <Link href="/politika-ny-tsiambaratelo" className="font-semibold hover:text-primary">Politika ny tsiambaratelo</Link>
            <Link href="/" className="font-semibold text-primary hover:underline">Fandraisana</Link>
            <ThemeToggle />
          </div>
        </div>
      </div>
    </div>
  );
}
