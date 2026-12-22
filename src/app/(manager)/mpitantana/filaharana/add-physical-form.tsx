"use client";

import { useActionState } from "react";
import { addPhysicalClientAction, type PhysicalState } from "../actions";
import { Alert } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";

const initialState: PhysicalState = {};

export function AddPhysicalForm({ waterPointId, max }: { waterPointId: string; max: number }) {
  const [state, action, pending] = useActionState(addPhysicalClientAction, initialState);
  return (
    <form action={action} className="mt-5 space-y-4">
      {state.error ? <Alert variant="danger">{state.error}</Alert> : null}
      {state.success ? <Alert variant="success">{state.success}</Alert> : null}
      <input type="hidden" name="waterPointId" value={waterPointId} />
      <Field label="Anarana (tsy voatery)">
        <Input name="physicalName" placeholder="Mpanjifa tonga" />
      </Field>
      <Field label="Telefaona (tsy voatery)">
        <Input name="physicalPhone" inputMode="tel" placeholder="034XXXXXXX" />
      </Field>
      <Field label="Isan&apos;ny siny" hint={`Fetra: ${max} siny.`}>
        <Input name="containersCount" type="number" min={1} max={max} defaultValue={1} required />
      </Field>
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Ampidirana..." : "Ampidiro amin&apos;ny filaharana"}
      </Button>
    </form>
  );
}
