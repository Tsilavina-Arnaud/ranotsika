"use client";

import { useActionState } from "react";
import { updateWaterPointAction, type AdminActionState } from "../actions";
import { ActionStateFeedback } from "@/components/admin/crud-ui";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";

const initialState: AdminActionState = {};

export type EditableWaterPoint = {
  id: string;
  name: string;
  description: string | null;
  kind: string;
  status: string;
  managerPhone: string | null;
  address: string;
  region: string;
  district: string;
  commune: string;
  fokontany: string;
  neighborhood: string;
  latitude: number | null;
  longitude: number | null;
  maxContainersPerPerson: number;
  openingHours: string | null;
  openingDays: string | null;
  averageServiceMinutes: number | null;
  gracePeriodMinutes: number;
};

export function EditWaterPointForm({ point }: { point: EditableWaterPoint }) {
  const [state, action, pending] = useActionState(updateWaterPointAction, initialState);

  return (
    <form action={action} className="space-y-4">
      <ActionStateFeedback state={state} />
      <input type="hidden" name="id" value={point.id} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Anaran'ny toerana rano">
          <Input name="name" defaultValue={point.name} required minLength={2} />
        </Field>
        <Field label="Karazana">
          <Select name="kind" defaultValue={point.kind}>
            <option value="WATER_POINT">Toerana rano</option>
            <option value="PUMP">Pompe</option>
          </Select>
        </Field>
      </div>
      <Field label="Famaritana">
        <Textarea name="description" defaultValue={point.description ?? ""} className="min-h-20" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Sata">
          <Select name="status" defaultValue={point.status}>
            <option value="ACTIVE">Ampandehano</option>
            <option value="TEMP_CLOSED">Akatona vetivety</option>
            <option value="SUSPENDED">Atsaharo</option>
          </Select>
        </Field>
        <Field label="Laharan'ny tompon'andraikitra" hint="Raha fenoina dia ampifandraisina amin'ity toerana ity ilay tompon'andraikitra.">
          <Input name="managerPhone" defaultValue={point.managerPhone ?? ""} inputMode="tel" placeholder="0331234567" />
        </Field>
      </div>
      <Field label="Adiresy">
        <Input name="address" defaultValue={point.address} required />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Faritra"><Input name="region" defaultValue={point.region} required /></Field>
        <Field label="Distrika"><Input name="district" defaultValue={point.district} required /></Field>
        <Field label="Kaominina"><Input name="commune" defaultValue={point.commune} required /></Field>
        <Field label="Fokontany"><Input name="fokontany" defaultValue={point.fokontany} required /></Field>
        <Field label="Fokontany / Faritra eo an-toerana"><Input name="neighborhood" defaultValue={point.neighborhood} required /></Field>
        <Field label="Fetra siny isaky ny olona">
          <Input name="maxContainersPerPerson" type="number" min={1} max={50} defaultValue={point.maxContainersPerPerson} required />
        </Field>
        <Field label="Ora fisokafana"><Input name="openingHours" defaultValue={point.openingHours ?? ""} placeholder="05:00 - 18:00" /></Field>
        <Field label="Andro fisokafana"><Input name="openingDays" defaultValue={point.openingDays ?? ""} placeholder="Alatsinainy - Asabotsy" /></Field>
        <Field label="Latitude"><Input name="latitude" inputMode="decimal" defaultValue={point.latitude ?? ""} placeholder="-18.8792" /></Field>
        <Field label="Longitude"><Input name="longitude" inputMode="decimal" defaultValue={point.longitude ?? ""} placeholder="47.5079" /></Field>
        <Field label="Faharetana amin'ny antso (minitra)">
          <Input name="gracePeriodMinutes" type="number" min={1} max={120} defaultValue={point.gracePeriodMinutes} required />
        </Field>
        <Field label="Salan'isa ora fanompoana (minitra)">
          <Input name="averageServiceMinutes" type="number" min={1} defaultValue={point.averageServiceMinutes ?? ""} />
        </Field>
      </div>
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Fitehirizana..." : "Tehirizo ny fanovana"}
      </Button>
    </form>
  );
}
