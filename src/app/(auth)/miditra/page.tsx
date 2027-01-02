import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Alert } from "@/components/ui/feedback";
import { destinationForSession, getSession } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata = { title: "Miditra" };
export const instant = false;

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; vaovao?: string; voamarina?: string; reset?: string; phone?: string }> }) {
  const [sp, session] = await Promise.all([searchParams, getSession()]);
  if (session) redirect(destinationForSession(session));
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <span className="inline-flex rounded-full bg-primary-soft px-3 py-1 text-xs font-bold text-primary-dark">Fidirana RANOTSIKA</span>
        <h1 className="text-3xl font-extrabold leading-tight tracking-[-0.04em] text-heading sm:text-4xl">Midira amin’ny kaontinao</h1>
        <p className="text-sm leading-6 text-muted sm:text-base">Ampidiro ny laharan-telefaona sy ny tenimiafinao mba hitohizan’ny famandrihanao.</p>
      </div>

      {sp.vaovao ? <Alert variant="success" title="Vita ny fisoratana anarana">Ampidiro ny tenimiafinao mba hiditra amin’ny kaontinao vaovao.</Alert> : null}
      {sp.voamarina ? <Alert variant="success">Voamarina ny kaontinao. Afaka miditra ianao izao.</Alert> : null}
      {sp.reset ? <Alert variant="success">Novana ny tenimiafina. Miditra amin’ny tenimiafina vaovao.</Alert> : null}

      <Card className="p-6 sm:p-8">
        <LoginForm nextPath={sp.next} initialPhone={sp.phone} />

        <div className="mt-7 flex flex-col gap-3 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted">Tsy mbola manana kaonty RANOTSIKA ?</p>
          <Link href="/misoratra-anarana" className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline">
            Hisoratra anarana <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </Card>
    </div>
  );
}
