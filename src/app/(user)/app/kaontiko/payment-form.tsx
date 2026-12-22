"use client";

import { useActionState } from "react";
import { submitManualPaymentAction, type PaymentState } from "./actions";
import { Alert } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";

const initialState: PaymentState = {};

export function PaymentForm({
  plans,
  numbers,
}: {
  plans: { code: string; nameMg: string; priceAriary: number }[];
  numbers: { MVOLA?: string | null; AIRTEL_MONEY?: string | null; ORANGE_MONEY?: string | null };
}) {
  const [state, action, pending] = useActionState(submitManualPaymentAction, initialState);
  return (
    <form action={action} className="mt-5 space-y-4">
      {state.error ? <Alert variant="danger">{state.error}</Alert> : null}
      {state.success ? <Alert variant="success">{state.success}</Alert> : null}

      <div className="rounded-xl border border-[#f0d6a8] bg-warning-soft p-3 text-xs leading-5 text-warning">
        Famindrana tanana ihany no misy amin&apos;izao. Alefaso ny vola amin&apos;ny laharana voalaza, dia ampidiro ny laharan&apos;ny famindrana eto.
      </div>

      <Field label="Drafitra">
        <Select name="planCode" required defaultValue="PLUS">
          {plans.map((plan) => (
            <option key={plan.code} value={plan.code}>
              {plan.nameMg} — {plan.priceAriary.toLocaleString("fr-MG")} Ar
            </option>
          ))}
        </Select>
      </Field>

      <Field label="Fomba fandoavana">
        <Select name="method" required defaultValue="MVOLA">
          <option value="MVOLA">MVola {numbers.MVOLA ? `(${numbers.MVOLA})` : ""}</option>
          <option value="AIRTEL_MONEY">Airtel Money {numbers.AIRTEL_MONEY ? `(${numbers.AIRTEL_MONEY})` : ""}</option>
          <option value="ORANGE_MONEY">Orange Money {numbers.ORANGE_MONEY ? `(${numbers.ORANGE_MONEY})` : ""}</option>
        </Select>
      </Field>

      <Field label="Laharan-telefaona nandefasana" hint="Laharan&apos;ny mpandefa, raha misy.">
        <Input name="senderPhone" inputMode="tel" placeholder="034XXXXXXX" />
      </Field>

      <Field label="Laharan&apos;ny famindrana">
        <Input name="externalReference" required minLength={4} placeholder="Ohatra: MV260321ABC123" />
      </Field>

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Mandefa..." : "Handefa fangatahana fandoavana"}
      </Button>
      <p className="text-xs leading-5 text-muted">
        Ny famandrihana dia ho mavitrika rehefa voamarin&apos;ny ekipa RANOTSIKA ny fandoavana. Tsy misy fandoavana mandeha ho azy mbola ampifandraisina.
      </p>
    </form>
  );
}
