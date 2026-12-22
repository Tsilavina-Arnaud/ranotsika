"use client";

import { useActionState } from "react";
import { assignSubscriptionAction, setUserAccessAction, type AdminActionState } from "../actions";
import { Alert } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/input";

const initialState: AdminActionState = {};

export function UserControls({
  userId,
  role,
  status,
  planCode,
  plans,
}: {
  userId: string;
  role: string;
  status: string;
  planCode?: string;
  plans: { code: string; name: string }[];
}) {
  const [subscriptionState, subscriptionAction, subscriptionPending] = useActionState(assignSubscriptionAction, initialState);
  const [accessState, accessAction, accessPending] = useActionState(setUserAccessAction, initialState);

  return (
    <div className="space-y-3">
      <form action={subscriptionAction} className="space-y-3">
        {subscriptionState.error ? <Alert variant="danger">{subscriptionState.error}</Alert> : null}
        {subscriptionState.success ? <Alert variant="success">{subscriptionState.success}</Alert> : null}
        <input type="hidden" name="userId" value={userId} />
        <Field label="Famandrihana">
          <Select name="planCode" defaultValue={planCode ?? "FREE"} className="h-9 text-xs">
            {plans.map((plan) => (
              <option key={plan.code} value={plan.code}>{plan.name}</option>
            ))}
          </Select>
        </Field>
        <Field label="Faharetana">
          <Select name="months" defaultValue="1" className="h-9 text-xs">
            <option value="1">1 volana</option>
            <option value="3">3 volana</option>
            <option value="6">6 volana</option>
            <option value="12">12 volana</option>
          </Select>
        </Field>
        <Button type="submit" size="sm" variant="secondary" disabled={subscriptionPending} className="w-full">
          {subscriptionPending ? "Fanasendry..." : "Omeo famandrihana"}
        </Button>
      </form>

      <form action={accessAction} className="space-y-3 border-t pt-3">
        {accessState.error ? <Alert variant="danger">{accessState.error}</Alert> : null}
        {accessState.success ? <Alert variant="success">{accessState.success}</Alert> : null}
        <input type="hidden" name="userId" value={userId} />
        <Field label="Andraikitra">
          <Select name="role" defaultValue={role} className="h-9 text-xs">
            <option value="USER">Mpampiasa</option>
            <option value="MANAGER">Tompon&apos;andraikitra</option>
            <option value="SUPER_ADMIN">mpitantana ambony</option>
          </Select>
        </Field>
        <Field label="Sata">
          <Select name="status" defaultValue={status} className="h-9 text-xs">
            <option value="ACTIVE">Mavitrika</option>
            <option value="SUSPENDED">Natsahatra</option>
          </Select>
        </Field>
        <Button type="submit" size="sm" variant="outline" disabled={accessPending} className="w-full">
          {accessPending ? "Fanovana..." : "Havaozy ny kaonty"}
        </Button>
      </form>
    </div>
  );
}
