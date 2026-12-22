"use client";

import { useActionState } from "react";
import { createWaterPointAction, type AdminActionState } from "../actions";
import { Alert } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";

const initialState: AdminActionState = {};

export function CreateWaterPointForm() {
  const [state, action, pending] = useActionState(createWaterPointAction, initialState);

  return (
    <form action={action} className="mt-5 space-y-4">
      {state.error ? <Alert variant="danger">{state.error}</Alert> : null}
      {state.success ? <Alert variant="success">{state.success}</Alert> : null}
      <Field label="Anaran'ny toerana rano">
        <Input name="name" required minLength={2} placeholder="Toerana rano Ambohidratrimo" />
      </Field>
      <Field label="Famaritana">
        <Textarea name="description" placeholder="Famaritana fohy ny toerana" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Anaran'ny tompon'andraikitra">
          <Input name="managerName" required minLength={2} />
        </Field>
        <Field label="Laharan-telefaon'ny tompon'andraikitra">
          <Input name="managerPhone" required inputMode="tel" placeholder="0331234567" />
        </Field>
      </div>
      <Field label="Tenimiafina vonjimaikan'ny tompon'andraikitra" hint="Tsy maintsy ovainy amin'ny fidirana voalohany.">
        <Input name="managerPassword" type="password" required minLength={8} />
      </Field>
      <Field label="Adiresy">
        <Input name="address" required placeholder="Adiresy feno" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Faritra"><Input name="region" required /></Field>
        <Field label="Distrika"><Input name="district" required /></Field>
        <Field label="Kaominina"><Input name="commune" required /></Field>
        <Field label="Fokontany"><Input name="fokontany" required /></Field>
        <Field label="Fokontany / Faritra eo an-toerana"><Input name="neighborhood" required /></Field>
        <Field label="Fetra siny isaky ny olona">
          <Input name="maxContainersPerPerson" type="number" min={1} max={50} defaultValue={4} required />
        </Field>
        <Field label="Ora fisokafana"><Input name="openingHours" placeholder="05:00 - 18:00" /></Field>
        <Field label="Andro fisokafana"><Input name="openingDays" placeholder="Alatsinainy - Asabotsy" /></Field>
        <Field label="Latitude"><Input name="latitude" inputMode="decimal" placeholder="-18.8792" /></Field>
        <Field label="Longitude"><Input name="longitude" inputMode="decimal" placeholder="47.5079" /></Field>
        <Field label="Faharetana amin'ny antso (minitra)">
          <Input name="gracePeriodMinutes" type="number" min={1} max={120} defaultValue={10} required />
        </Field>
        <Field label="Salan'isa ora fanompoana (minitra)">
          <Input name="averageServiceMinutes" type="number" min={1} defaultValue={15} />
        </Field>
      </div>
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Mamorona..." : "Hamorona toerana rano"}
      </Button>
    </form>
  );
}
