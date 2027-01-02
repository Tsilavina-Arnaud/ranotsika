"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { Field, Input } from "@/components/ui/input";
import { registerSchema } from "@/lib/validation";

type FieldName = keyof typeof initialValues;
type Errors = Partial<Record<FieldName, string>>;

const initialValues = {
  fullName: "",
  phone: "",
  fokontany: "",
  region: "",
  district: "",
  commune: "",
  neighborhood: "",
  address: "",
  password: "",
  confirmPassword: "",
  acceptTerms: false,
};

const steps = [
  { title: "Momba anao", description: "Ny anarana sy ny laharan-telefaonao", fields: ["fullName", "phone"] },
  { title: "Toerana misy anao", description: "Hanampy anao hahita toerana akaiky", fields: ["fokontany", "region", "district", "commune", "neighborhood", "address"] },
  { title: "Fiarovana ny kaonty", description: "Tenimiafina sy fepetra fampiasana", fields: ["password", "confirmPassword", "acceptTerms"] },
] as const;

export function RegisterForm() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<Errors>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  function setField<K extends FieldName>(name: K, value: (typeof initialValues)[K]) {
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));
  }

  function collectErrors(targetStep: number) {
    const allowed = steps[targetStep].fields as readonly string[];
    const next: Errors = {};
    const parsed = registerSchema.safeParse(values);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (allowed.includes(key) && !(key in next)) {
          next[key as FieldName] = issue.message;
        }
      }
    }
    if (targetStep === 2 && values.confirmPassword && values.password !== values.confirmPassword && !next.confirmPassword) {
      next.confirmPassword = "Tsy mitovy ny tenimiafina.";
    }
    return next;
  }

  function focusStep() {
    setTimeout(() => headingRef.current?.focus(), 0);
  }

  function goTo(nextStep: number) {
    setError(null);
    setErrors({});
    setStep(nextStep);
    focusStep();
  }

  function handleNext() {
    const next = collectErrors(step);
    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }
    goTo(step + 1);
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setError(null);

    for (let i = 0; i < steps.length; i += 1) {
      const found = collectErrors(i);
      if (Object.keys(found).length > 0) {
        setStep(i);
        setErrors(found);
        focusStep();
        return;
      }
    }

    setLoading(true);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(values),
        signal: controller.signal,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error || "Nisy olana nitranga. Andramo indray.");
        return;
      }
      router.push(data.redirectTo || "/miditra?vaovao=1");
      router.refresh();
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

  const current = steps[step];

  return (
    <div className="space-y-6">
      <ol className="grid grid-cols-3 gap-2 sm:gap-3" aria-label="Dingana fisoratana anarana">
        {steps.map((item, idx) => {
          const done = idx < step;
          const active = idx === step;
          return (
            <li key={item.title} aria-current={active ? "step" : undefined}>
              <div className={`flex items-center gap-2.5 rounded-2xl border px-3 py-3 sm:px-4 ${active ? "border-primary bg-primary-soft" : done ? "border-success/30 bg-success-soft/60" : "border-border bg-surface"}`}>
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${active ? "bg-primary-solid text-on-primary ring-2 ring-secondary" : done ? "bg-success text-on-success" : "bg-background text-muted"}`}
                  aria-hidden
                >
                  {done ? <Check className="h-4 w-4" /> : idx + 1}
                </span>
                <div className="min-w-0">
                  <p className={`truncate text-xs font-bold sm:text-sm ${active ? "text-primary-dark" : done ? "text-success" : "text-muted"}`}>{item.title}</p>
                  <p className="hidden text-[11px] text-muted sm:block">Dingana {idx + 1} amin’ny 3</p>
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <form onSubmit={onSubmit} noValidate className="space-y-6">
        <div className="min-h-[260px]">
          <div className="mb-5 space-y-1">
            <span className="text-xs font-bold uppercase tracking-[0.12em] text-primary">Dingana {step + 1} amin’ny 3</span>
            <h2 ref={headingRef} tabIndex={-1} className="text-xl font-extrabold tracking-[-0.03em] text-heading outline-none sm:text-2xl">
              {current.title}
            </h2>
            <p className="text-sm text-muted">{current.description} <span className="font-semibold text-danger">*</span> Tsy maintsy feno</p>
          </div>

          {error ? <Alert variant="danger">{error}</Alert> : null}

          {step === 0 ? (
            <div className="space-y-5">
              <Field label="Anarana feno *" error={errors.fullName}>
                <Input
                  name="fullName"
                  required
                  minLength={2}
                  autoComplete="name"
                  placeholder="Ohatra: Rakoto Jean"
                  value={values.fullName}
                  onChange={(e) => setField("fullName", e.target.value)}
                  className={errors.fullName ? "border-danger" : undefined}
                />
              </Field>
              <Field label="Laharan-telefaona *" error={errors.phone}>
                <Input
                  name="phone"
                  type="tel"
                  required
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="034 12 345 67"
                  value={values.phone}
                  onChange={(e) => setField("phone", e.target.value)}
                  className={errors.phone ? "border-danger" : undefined}
                />
              </Field>
            </div>
          ) : null}

          {step === 1 ? (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Faritra (tsy voatery)">
                  <Input name="region" autoComplete="address-level1" value={values.region} onChange={(e) => setField("region", e.target.value)} />
                </Field>
                <Field label="Distrika (tsy voatery)">
                  <Input name="district" autoComplete="address-level2" value={values.district} onChange={(e) => setField("district", e.target.value)} />
                </Field>
                <Field label="Kaominina (tsy voatery)">
                  <Input name="commune" value={values.commune} onChange={(e) => setField("commune", e.target.value)} />
                </Field>
                <Field label="Fokontany *" error={errors.fokontany}>
                  <Input
                    name="fokontany"
                    required
                    minLength={2}
                    value={values.fokontany}
                    onChange={(e) => setField("fokontany", e.target.value)}
                    className={errors.fokontany ? "border-danger" : undefined}
                  />
                </Field>
              </div>
              <Field label="Adiresy na mari-toerana (tsy voatery)" hint="Ohatra: anaran'ny lalana, trano, na toerana akaiky">
                <Input name="address" autoComplete="street-address" value={values.address} onChange={(e) => setField("address", e.target.value)} />
              </Field>
              <Field label="Fokontany hafa na manodidina (tsy voatery)">
                <Input name="neighborhood" value={values.neighborhood} onChange={(e) => setField("neighborhood", e.target.value)} />
              </Field>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Tenimiafina *" error={errors.password} hint="Farafahakeliny tarehintsoratra 8">
                  <div className="relative">
                    <Input
                      name="password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={values.password}
                      onChange={(e) => setField("password", e.target.value)}
                      className={`pr-12 ${errors.password ? "border-danger" : ""}`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Afeno ny tenimiafina" : "Asehoy ny tenimiafina"}
                      aria-pressed={showPassword}
                      className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted transition-colors hover:bg-primary-soft hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
                    </button>
                  </div>
                </Field>
                <Field label="Hamarino ny tenimiafina *" error={errors.confirmPassword}>
                  <div className="relative">
                    <Input
                      name="confirmPassword"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={values.confirmPassword}
                      onChange={(e) => setField("confirmPassword", e.target.value)}
                      className={`pr-12 ${errors.confirmPassword ? "border-danger" : ""}`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Afeno ny tenimiafina" : "Asehoy ny tenimiafina"}
                      aria-pressed={showPassword}
                      className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted transition-colors hover:bg-primary-soft hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
                    </button>
                  </div>
                </Field>
              </div>

              <div>
                <label className="flex items-start gap-3 rounded-xl border bg-background px-4 py-3 text-sm leading-6 text-muted">
                  <input
                    type="checkbox"
                    name="acceptTerms"
                    required
                    checked={values.acceptTerms}
                    onChange={(e) => setField("acceptTerms", e.target.checked)}
                    className="mt-1 h-5 w-5 shrink-0 rounded accent-[#0755C9]"
                  />
                  <span>
                    Ekena ny <Link href="/fepetra-fampiasana" className="font-semibold text-primary hover:underline">fepetra fampiasana</Link> sy ny{" "}
                    <Link href="/politika-ny-tsiambaratelo" className="font-semibold text-primary hover:underline">politika ny tsiambaratelo</Link> <span className="font-semibold text-danger">*</span>.
                  </span>
                </label>
                {errors.acceptTerms ? <p className="mt-1.5 text-xs font-medium text-danger" role="alert">{errors.acceptTerms}</p> : null}
              </div>

              <Alert variant="info">Tsy mividy rano ny famandrihana. Serivisy nomerika handaminana ny filaharana ihany ny RANOTSIKA.</Alert>
            </div>
          ) : null}
        </div>

        <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
          {step > 0 ? (
            <Button type="button" variant="outline" size="lg" disabled={loading} onClick={() => goTo(step - 1)}>
              <ArrowLeft className="h-4 w-4" aria-hidden /> Miverina
            </Button>
          ) : (
            <p className="text-xs text-muted">Efa manana kaonty ? <Link href="/miditra" className="font-bold text-primary hover:underline">Miditra</Link></p>
          )}

          {step < 2 ? (
            <Button type="button" variant="primary" size="lg" onClick={handleNext} className="w-full sm:w-auto">
              Tohizana <ArrowRight className="h-4 w-4" aria-hidden />
            </Button>
          ) : (
            <Button type="submit" variant="primary" size="lg" disabled={loading} className="w-full sm:w-auto">
              {loading ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : null}
              {loading ? "Mamorona kaonty..." : "Hamorona kaonty"} {!loading ? <ArrowRight className="h-4 w-4" aria-hidden /> : null}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
