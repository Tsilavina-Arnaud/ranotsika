"use client";

import { useActionState } from "react";
import { updatePlatformTextAction, type AdminActionState } from "../actions";
import { Alert } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/input";

const initialState: AdminActionState = {};

export function PlatformTextForm({ value }: { value: string }) {
  const [state, action, pending] = useActionState(updatePlatformTextAction, initialState);

  return (
    <form action={action} className="mt-5 space-y-4">
      {state.error ? <Alert variant="danger">{state.error}</Alert> : null}
      {state.success ? <Alert variant="success">{state.success}</Alert> : null}
      <input type="hidden" name="key" value="demo_notice" />
      <Field label="Fampitandremana demo" hint="Haseho amin'ny tontonana mpitantana ambony sy amin'ny sehatra mety ho voakasika.">
        <Textarea name="text" maxLength={500} defaultValue={value} placeholder="Angona demo — tsy fandoavana tena izy." />
      </Field>
      <Button type="submit" disabled={pending} className="w-full" variant="outline">
        {pending ? "Fitehirizana..." : "Tehirizo ny hafatra"}
      </Button>
    </form>
  );
}
