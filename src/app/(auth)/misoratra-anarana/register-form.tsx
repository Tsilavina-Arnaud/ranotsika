"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { Field, Input } from "@/components/ui/input";

export function RegisterForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    const form = new FormData(event.currentTarget);
    const payload: Record<string, unknown> = Object.fromEntries(form.entries());
    payload.acceptTerms = form.get("acceptTerms") === "on";
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error || "Nisy olana nitranga.");
        return;
      }
      router.push(data.verificationUrl || "/miditra?vaovao=1");
      router.refresh();
    } catch {
      setError("Tsy afaka nifandray tamin'ny lohamilina.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      {error ? <Alert variant="danger">{error}</Alert> : null}

      <fieldset className="space-y-4">
        <legend className="mb-3 text-xs font-bold uppercase tracking-[0.08em] text-primary">Momba anao</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Anarana feno" className="sm:col-span-2"><Input name="fullName" required minLength={2} autoComplete="name" placeholder="Anarana sy fanampin-anarana" /></Field>
          <Field label="Laharan-telefaona" hint="Laharana malagasy manomboka amin'ny 03"><Input name="phone" required inputMode="tel" autoComplete="tel" placeholder="034xxxxxxxx" /></Field>
          <Field label="Fokontany"><Input name="fokontany" required /></Field>
        </div>
      </fieldset>

      <fieldset className="space-y-4 border-t pt-6">
        <legend className="mb-3 text-xs font-bold uppercase tracking-[0.08em] text-primary">Toerana misy anao</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Faritra (tsy voatery)"><Input name="region" /></Field>
          <Field label="Distrika (tsy voatery)"><Input name="district" /></Field>
          <Field label="Kaominina (tsy voatery)"><Input name="commune" /></Field>
          <Field label="Fokontany hafa (tsy voatery)"><Input name="neighborhood" /></Field>
          <Field label="Adiresy na mari-toerana (tsy voatery)" className="sm:col-span-2"><Input name="address" /></Field>
        </div>
      </fieldset>

      <fieldset className="space-y-4 border-t pt-6">
        <legend className="mb-3 text-xs font-bold uppercase tracking-[0.08em] text-primary">Tenimiafina</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Tenimiafina" hint="Farafahakeliny tarehintsoratra 8">
            <div className="relative">
              <Input name="password" type={showPassword ? "text" : "password"} required minLength={8} autoComplete="new-password" className="pr-11" />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                aria-label={showPassword ? "Afeno ny tenimiafina" : "Asehoy ny tenimiafina"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
              </button>
            </div>
          </Field>
          <Field label="Hamarino ny tenimiafina">
            <Input name="confirmPassword" type={showPassword ? "text" : "password"} required minLength={8} autoComplete="new-password" />
          </Field>
        </div>
      </fieldset>

      <label className="flex items-start gap-3 rounded-xl border bg-background px-4 py-3 text-sm leading-6 text-muted">
        <input type="checkbox" name="acceptTerms" required className="mt-1 h-4 w-4 accent-[#0755C9]" />
        <span>Ekena ny <Link href="/fepetra-fampiasana" className="font-semibold text-primary hover:underline">fepetra fampiasana</Link> sy ny <Link href="/politika-ny-tsiambaratelo" className="font-semibold text-primary hover:underline">politika ny tsiambaratelo</Link>.</span>
      </label>

      <Alert variant="info">Tsy mividy rano ny famandrihana. Serivisy nomerika handaminana ny filaharana ihany ny RANOTSIKA.</Alert>

      <Button type="submit" variant="accent" size="lg" disabled={loading} className="w-full">
        {loading ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : null}
        Hamorona kaonty <ArrowRight className="h-4 w-4" aria-hidden />
      </Button>
    </form>
  );
}
