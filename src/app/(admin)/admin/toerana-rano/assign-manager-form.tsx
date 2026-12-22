"use client";

import { useActionState } from "react";
import { assignManagerAction, type AdminActionState } from "../actions";
import { Alert } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";

const initialState: AdminActionState = {};

export function AssignManagerForm({ waterPoints }: { waterPoints: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(assignManagerAction, initialState);

  return (
    <form action={action} className="mt-5 space-y-4">
      {state.error ? <Alert variant="danger">{state.error}</Alert> : null}
      {state.success ? <Alert variant="success">{state.success}</Alert> : null}
      <Field label="Toerana rano">
        <Select name="waterPointId" required defaultValue="">
          <option value="" disabled>Safidio toerana</option>
          {waterPoints.map((point) => (
            <option key={point.id} value={point.id}>{point.name}</option>
          ))}
        </Select>
      </Field>
      <Field label="Anaran'ny tompon'andraikitra">
        <Input name="managerName" required minLength={2} />
      </Field>
      <Field label="Laharan-telefaona" hint="Raha eka mpampiasa izy dia hampiakatra andraikitra ho tompon'andraikitra.">
        <Input name="managerPhone" required inputMode="tel" placeholder="0331234567" />
      </Field>
      <Button type="submit" disabled={pending} className="w-full" variant="outline">
        {pending ? "Fanasendry..." : "Tendry tompon'andraikitra"}
      </Button>
      <p className="text-xs text-muted">Ny tenimiafina dia hamoronana ho azy ary tsy maintsy ovaina amin&apos;ny fidirana voalohany.</p>
    </form>
  );
}
