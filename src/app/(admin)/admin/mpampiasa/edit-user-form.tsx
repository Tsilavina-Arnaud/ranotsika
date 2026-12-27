"use client";

import { useActionState, useState } from "react";
import { updateUserAction, type AdminActionState } from "../actions";
import { ActionStateFeedback } from "@/components/admin/crud-ui";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";

const initialState: AdminActionState = {};

export type EditableUser = {
  id: string;
  fullName: string;
  phone: string;
  role: string;
  status: string;
  isPhoneVerified: boolean;
  region: string | null;
  district: string | null;
  commune: string | null;
  fokontany: string | null;
  neighborhood: string | null;
};

export function EditUserForm({ user, isSelf }: { user: EditableUser; isSelf: boolean }) {
  const [state, action, pending] = useActionState(updateUserAction, initialState);
  const [role, setRole] = useState(user.role);
  const [status, setStatus] = useState(user.status);
  const [confirmed, setConfirmed] = useState(false);
  const roleChanged = role !== user.role;
  const needsConfirm = (roleChanged && (role !== "USER" || user.role === "SUPER_ADMIN")) || status === "SUSPENDED";

  return (
    <form action={action} className="space-y-4">
      <ActionStateFeedback state={state} />
      <input type="hidden" name="userId" value={user.id} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Anarana feno">
          <Input name="fullName" defaultValue={user.fullName} required minLength={2} />
        </Field>
        <Field label="Laharan-telefaona">
          <Input name="phone" defaultValue={user.phone} required inputMode="tel" />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Andraikitra">
          <Select name="role" value={role} onChange={(event) => setRole(event.target.value)} disabled={isSelf}>
            <option value="USER">Mpampiasa</option>
            <option value="MANAGER">Tompon’andraikitra</option>
            <option value="SUPER_ADMIN">mpitantana ambony</option>
          </Select>
        </Field>
        <Field label="Sata">
          <Select name="status" value={status} onChange={(event) => setStatus(event.target.value)} disabled={isSelf}>
            <option value="ACTIVE">Mavitrika</option>
            <option value="SUSPENDED">Natsahatra</option>
          </Select>
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Faritra"><Input name="region" defaultValue={user.region ?? ""} /></Field>
        <Field label="Distrika"><Input name="district" defaultValue={user.district ?? ""} /></Field>
        <Field label="Kaominina"><Input name="commune" defaultValue={user.commune ?? ""} /></Field>
        <Field label="Fokontany"><Input name="fokontany" defaultValue={user.fokontany ?? ""} /></Field>
        <Field label="Fokontany / Faritra eo an-toerana"><Input name="neighborhood" defaultValue={user.neighborhood ?? ""} /></Field>
        <Field label="Tenimiafina vaovao" hint="Avelao foana raha tsy hanova tenimiafina.">
          <Input name="password" type="password" minLength={8} />
        </Field>
      </div>
      <Field label="Fanamarinana ny laharana">
        <Select name="isPhoneVerified" defaultValue={user.isPhoneVerified ? "true" : "false"}>
          <option value="true">Voamarina</option>
          <option value="false">Tsy mbola voamarina</option>
        </Select>
      </Field>
      {needsConfirm ? (
        <label className="flex items-start gap-2 text-xs font-medium leading-5 text-warning">
          <input
            type="checkbox"
            name="confirm"
            checked={confirmed}
            onChange={(event) => setConfirmed(event.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#0755C9]"
          />
          <span>Tsoina ity boaty ity mba hanamafisana ny fiovan’ny andraikitra na ny fampiatoana ny kaonty.</span>
        </label>
      ) : null}
      <Button type="submit" disabled={pending || (needsConfirm && !confirmed)} className="w-full">
        {pending ? "Fitehirizana..." : "Tehirizo ny fanovana"}
      </Button>
    </form>
  );
}
