import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Alert } from "@/components/ui/feedback";
import { LoginForm } from "./login-form";

export const metadata = { title: "Miditra" };
export const instant = false;

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; vaovao?: string; voamarina?: string; reset?: string }> }) {
  const sp = await searchParams;
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold leading-tight tracking-[-0.04em] text-heading sm:text-4xl">Midira amin&apos;ny kaontinao</h1>
        <p className="text-sm leading-6 text-muted sm:text-base">Ampidiro ny laharan-telefaona sy ny tenimiafinao mba hitohizan&apos;ny famandrihanao.</p>
      </div>

      {sp.vaovao ? <Alert variant="success" title="Vita ny fisoratana anarana">Hamafisinao ny laharan-telefaona, dia afaka miditra ianao.</Alert> : null}
      {sp.voamarina ? <Alert variant="success">Voamarina ny kaontinao. Afaka miditra ianao izao.</Alert> : null}
      {sp.reset ? <Alert variant="success">Novana ny tenimiafina. Miditra amin&apos;ny tenimiafina vaovao.</Alert> : null}

      <Card>
        <CardContent className="p-6 sm:p-7">
          <LoginForm nextPath={sp.next} />
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3 rounded-xl border border-border bg-primary-soft px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-primary-dark">Tsy mbola manana kaonty RANOTSIKA ?</p>
        <Link href="/misoratra-anarana" className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline">
          Hisoratra anarana <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </div>
  );
}
