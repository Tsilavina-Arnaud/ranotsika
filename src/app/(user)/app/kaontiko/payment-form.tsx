"use client";

import { useActionState, useMemo } from "react";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import { submitManualPaymentAction, type PaymentState } from "./actions";
import { Alert } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";

const initialState: PaymentState = {};

export function PaymentForm({
  plans,
  numbers,
  waterPoints,
}: {
  plans: { code: string; nameMg: string; priceAriary: number; monthlyQuota?: number | null }[];
  numbers: { MVOLA?: string | null; AIRTEL_MONEY?: string | null; ORANGE_MONEY?: string | null };
  waterPoints: { id: string; name: string; fokontany: string }[];
}) {
  const [state, action, pending] = useActionState(submitManualPaymentAction, initialState);
  const { todayDate, minDate } = useMemo(() => {
    const timeZone = "Africa/Antananarivo";
    const todayDate = formatInTimeZone(new Date(), timeZone, "yyyy-MM-dd");
    const midnight = fromZonedTime(`${todayDate}T00:00:00`, timeZone);
    const minDate = formatInTimeZone(new Date(midnight.getTime() - 30 * 86_400_000), timeZone, "yyyy-MM-dd");
    return { todayDate, minDate };
  }, []);

  return (
    <form action={action} className="mt-5 space-y-4">
      {state.error ? <Alert variant="danger">{state.error}</Alert> : null}
      {state.success ? <Alert variant="success">{state.success}</Alert> : null}

      <div className="rounded-xl border border-warning/30 bg-warning-soft p-3 text-xs leading-5 text-warning">
        Famindrana tanana ihany no misy amin’izao. Safidio ny vola amin’ny laharana voalaza, dia ampidiro ny fampitandremana eto. Tsy voaforona ny famandrihana tao an-toerana izao.
      </div>

      <Field label="Drafitra">
        <Select name="planCode" required defaultValue="PLUS">
          {plans.map((plan) => (
            <option key={plan.code} value={plan.code}>
              {plan.nameMg} — {plan.priceAriary.toLocaleString("fr-MG")} Ar{plan.monthlyQuota ? ` / ${plan.monthlyQuota} famandrihana` : ""}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="Toerana fakana rano" hint="Ny fandoavana dia mifandray amin’ity toerana ity.">
        <Select name="waterPointId" required defaultValue={waterPoints[0]?.id}>
          {waterPoints.map((point) => <option key={point.id} value={point.id}>{point.name} — {point.fokontany}</option>)}
        </Select>
      </Field>

      <Field label="Fomba fandoavana">
        <Select name="method" required defaultValue="MVOLA">
          <option value="MVOLA">MVola {numbers.MVOLA ? `(${numbers.MVOLA})` : ""}</option>
          <option value="AIRTEL_MONEY">Airtel Money {numbers.AIRTEL_MONEY ? `(${numbers.AIRTEL_MONEY})` : ""}</option>
          <option value="ORANGE_MONEY">Orange Money {numbers.ORANGE_MONEY ? `(${numbers.ORANGE_MONEY})` : ""}</option>
        </Select>
      </Field>

      <Field label="Anaran'ny mpandefa eo an-toerana" hint="Anarana ambady ny laharana ao ambony ny fanodidina.">
        <Input name="cashPointName" required minLength={2} placeholder="Ohatra: Jean" />
      </Field>

      <Field label="Laharan-telefaona nandefasana" hint="Laharan’ny mpandefa, raha misy.">
        <Input name="senderPhone" inputMode="tel" placeholder="034XXXXXXX" />
      </Field>

      <Field label="Laharan’ny famindrana" hint="Laharana afaka amo amin'ny SMS na ylera operadora.">
        <Input name="externalReference" required minLength={4} placeholder="Ohatra: MV260321ABC123" />
      </Field>

      <Field label="Daty nandefasana" hint="Daty ankehitriny no efa voasokajy. Azafady jereo raha mifanaraka amin'ny SMS ny operatera.">
        <Input name="transferDate" type="date" defaultValue={todayDate} min={minDate} max={todayDate} required />
      </Field>

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Mandefa..." : "Handefa fangatahana fandoavana"}
      </Button>
      <p className="text-xs leading-5 text-muted">
        Ny vola sy ny forfait dia voasoratra amin’ny serveur. Tsy misy fandoavana mandeha ho azy mbola ampifandraisina.
      </p>
    </form>
  );
}