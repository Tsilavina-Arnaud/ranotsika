"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { Field, Input } from "@/components/ui/input";
import { mgPhoneRegex, normalizeMgPhone } from "@/lib/validation";

function safeNext(path?: string) {
  return path && /^\/(app|mpitantana|admin)(\/|$)/.test(path) ? path : null;
}

type Errors = { phone?: string; password?: string };

export function LoginForm({ nextPath, initialPhone }: { nextPath?: string; initialPhone?: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [phone, setPhone] = useState(initialPhone ?? "");
  const [password, setPassword] = useState("");

  function validate() {
    const next: Errors = {};
    const normalized = normalizeMgPhone(phone.trim());
    if (!phone.trim()) next.phone = "Ilaina ny laharan-telefaona.";
    else if (!mgPhoneRegex.test(normalized)) next.phone = "Laharan-telefaona tsy manara-penitra. Ohatra: 034 12 345 67";
    if (!password) next.password = "Ilaina ny tenimiafina.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setError(null);
    if (!validate()) return;
    setLoading(true);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ phone: normalizeMgPhone(phone.trim()), password }),
        signal: controller.signal,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (data.verificationUrl) {
          router.push(data.verificationUrl);
          return;
        }
        setError(data.error || "Nisy olana nitranga. Andramo indray.");
        return;
      }
      router.push(safeNext(nextPath) || data.redirectTo || "/app");
    } catch (error) {
      setError(
        error instanceof Error && error.name === "AbortError"
          ? "Lany fotoana ny fangatahana. Andramo indray."
          : "Tsy afaka nifandray tamin'ny lohamilina. Jereo ny tambajotrao.",
      );
    } finally {
      clearTimeout(timeout);
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {error ? <Alert variant="danger">{error}</Alert> : null}

      <Field
        label="Laharan-telefaona"
        error={errors.phone}
      >
        <Input
          name="phone"
          type="tel"
          required
          inputMode="tel"
          autoComplete="tel"
          placeholder="034 12 345 67"
          value={phone}
          onChange={(e) => { setPhone(e.target.value); if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined })); }}
          className={errors.phone ? "border-danger" : undefined}
        />
      </Field>

      <Field label="Tenimiafina" error={errors.password}>
        <div className="relative">
          <Input
            name="password"
            type={showPassword ? "text" : "password"}
            required
            autoComplete="current-password"
            placeholder="Ampidiro ny tenimiafinao"
            value={password}
            onChange={(e) => { setPassword(e.target.value); if (errors.password) setErrors((prev) => ({ ...prev, password: undefined })); }}
            className={`pr-12 ${errors.password ? "border-danger" : ""}`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? "Afeno ny tenimiafina" : "Asehoy ny tenimiafina"}
            aria-pressed={showPassword}
            className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted transition-colors hover:bg-primary-soft hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
          >
            {showPassword ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
          </button>
        </div>
      </Field>

      <div className="flex justify-end">
        <Link href="/hadino-tenimiafina" className="text-sm font-bold text-primary hover:underline focus-visible:rounded focus-visible:outline-none">
          Hadino ny tenimiafina ?
        </Link>
      </div>

      <Button type="submit" variant="primary" size="lg" disabled={loading} className="w-full">
        {loading ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : null}
        {loading ? "Miditra..." : "Miditra"} {!loading ? <ArrowRight className="h-4 w-4" aria-hidden /> : null}
      </Button>
    </form>
  );
}
