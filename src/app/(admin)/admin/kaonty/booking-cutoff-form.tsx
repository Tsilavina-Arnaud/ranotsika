"use client";

import { useActionState } from "react";
import { updateBookingCutoffHourAction, type AdminActionState } from "../actions";
import { Alert } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";

const initialState: AdminActionState = {};

export function BookingCutoffForm({ hour }: { hour: number }) {
  const [state, action, pending] = useActionState(updateBookingCutoffHourAction, initialState);

  return (
    <form action={action} className="mt-5 space-y-4">
      {state.error ? <Alert variant="danger">{state.error}</Alert> : null}
      {state.success ? <Alert variant="success">{state.success}</Alert> : null}
      <Field label="Ora fetran’ny famandrihana" hint="Aorian’io ora io (ora Antananarivo) dia miditra amin’ny filaharana rahampitso ny famandrihana vaovao.">
        <Input name="cutoffHour" type="number" min={0} max={23} defaultValue={hour} required />
      </Field>
      <Button type="submit" disabled={pending} className="w-full" variant="outline">
        {pending ? "Fitehirizana..." : "Tehirizo ny ora"}
      </Button>
      <p className="text-xs leading-5 text-muted">
        Ohatra: 18 dia mamandrika anio hatramin’ny 17:59, ary rahampitso manomboka amin’ny 18:00.
      </p>
    </form>
  );
}
