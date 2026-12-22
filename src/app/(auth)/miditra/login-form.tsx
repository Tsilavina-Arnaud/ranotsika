"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { Field, Input } from "@/components/ui/input";

function safeNext(path?: string) {
  return path && /^\/(app|mpitantana|admin)(\/|$)/.test(path) ? path : null;
}

export function LoginForm({ nextPath }: { nextPath?: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ phone: String(form.get("phone") || ""), password: String(form.get("password") || "") }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (data.verificationUrl) {
          router.push(data.verificationUrl);
          return;
        }
        setError(data.error || "Nisy olana nitranga.");
        return;
      }
      router.push(safeNext(nextPath) || data.redirectTo || "/app");
      router.refresh();
    } catch {
      setError("Tsy afaka nifandray tamin'ny lohamilina.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate={false}>
      {error ? <Alert variant="danger">{error}</Alert> : null}

      <Field label="Laharan-telefaona" hint="Laharana malagasy manomboka amin'ny 03, ohatra: 034 12 345 67">
        <Input name="phone" required inputMode="tel" autoComplete="tel" placeholder="034xxxxxxxx" />
      </Field>

      <Field label="Tenimiafina">
        <div className="relative">
          <Input name="password" type={showPassword ? "text" : "password"} required autoComplete="current-password" placeholder="••••••••" className="pr-11" />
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

      <div className="flex justify-end">
        <Link href="/hadino-tenimiafina" className="text-xs font-bold text-primary hover:underline">Hadino ny tenimiafina ?</Link>
      </div>

      <Button type="submit" variant="primary" size="lg" disabled={loading} className="w-full">
        {loading ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : null}
        Miditra <ArrowRight className="h-4 w-4" aria-hidden />
      </Button>
    </form>
  );
}
