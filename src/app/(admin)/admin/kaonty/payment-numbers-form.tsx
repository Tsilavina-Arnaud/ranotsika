"use client";

import { useActionState } from "react";
import { updatePaymentNumbersAction, type AdminActionState } from "../actions";
import { Alert } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import type { PaymentNumbers } from "@/lib/config";

const initialState: AdminActionState = {};

export function PaymentNumbersForm({ numbers }: { numbers: PaymentNumbers }) {
  const [state, action, pending] = useActionState(updatePaymentNumbersAction, initialState);

  return (
    <form action={action} className="mt-5 space-y-4">
      {state.error ? <Alert variant="danger">{state.error}</Alert> : null}
      {state.success ? <Alert variant="success">{state.success}</Alert> : null}
      <Field label="MVola">
        <Input name="MVOLA" required inputMode="tel" defaultValue={numbers.MVOLA ?? ""} placeholder="0388097959" />
      </Field>
      <Field label="Airtel Money">
        <Input name="AIRTEL_MONEY" required inputMode="tel" defaultValue={numbers.AIRTEL_MONEY ?? ""} placeholder="0337530082" />
      </Field>
      <Field label="Orange Money" hint="Avelao foana raha tsy misy laharana ofisialy.">
        <Input name="ORANGE_MONEY" inputMode="tel" defaultValue={numbers.ORANGE_MONEY ?? ""} placeholder="Tsy voatendry" />
      </Field>
      <Button type="submit" disabled={pending} className="w-full" variant="outline">
        {pending ? "Fitehirizana..." : "Tehirizo ny laharana"}
      </Button>
      <p className="text-xs leading-5 text-muted">
        Ireo laharana ireo no aseho amin&apos;ny mpampiasa rehefa mividy famandrihana. Tsy misy fanamarinana mandeva ho azy.
      </p>
    </form>
  );
}
