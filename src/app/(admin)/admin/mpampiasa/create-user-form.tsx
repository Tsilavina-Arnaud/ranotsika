"use client";

import { useActionState, useState } from "react";
import { createUserAction, type AdminActionState } from "../actions";
import { ActionStateFeedback } from "@/components/admin/crud-ui";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";

const initialState: AdminActionState = {};

export function CreateUserForm() {
  const [state, action, pending] = useActionState(createUserAction, initialState);
  const [role, setRole] = useState("USER");

  return (
    <form action={action} className="space-y-4">
      <ActionStateFeedback state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Anarana feno">
          <Input name="fullName" required minLength={2} placeholder="Anarana sy anaran'ny ray" />
        </Field>
        <Field label="Laharan-telefaona">
          <Input name="phone" required inputMode="tel" placeholder="0341234567" />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Andraikitra">
          <Select name="role" value={role} onChange={(event) => setRole(event.target.value)}>
            <option value="USER">Mpampiasa</option>
            <option value="MANAGER">Tompon’andraikitra</option>
            <option value="SUPER_ADMIN">mpitantana ambony</option>
          </Select>
        </Field>
        <Field label="Tenimiafina vonjimaika" hint="Farafahakeliny 8 tarehin-tsoratra; tsy maintsy ovaina amin'ny fidirana voalohany.">
          <Input name="password" type="password" required minLength={8} />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Faritra"><Input name="region" placeholder="Analamanga" /></Field>
        <Field label="Distrika"><Input name="district" /></Field>
        <Field label="Kaominina"><Input name="commune" /></Field>
        <Field label="Fokontany"><Input name="fokontany" /></Field>
        <Field label="Fokontany / Faritra eo an-toerana"><Input name="neighborhood" /></Field>
      </div>
      {role === "SUPER_ADMIN" ? (
        <label className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning-soft px-4 py-3 text-xs font-medium leading-5 text-warning">
          <input type="checkbox" name="confirmSuperAdmin" className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#0755C9]" />
          <span>Ekona fa hanampy mpitantana ambony vaovao manana fidirana feno aho.</span>
        </label>
      ) : null}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Famoronana..." : "Hamorona kaonty"}
      </Button>
    </form>
  );
}
