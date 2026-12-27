"use client";

import { useActionState, useState } from "react";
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
  plans: { code: string; name: string; durationDays: number | null }[];
}) {
  const [subscriptionState, subscriptionAction, subscriptionPending] = useActionState(assignSubscriptionAction, initialState);
  const [accessState, accessAction, accessPending] = useActionState(setUserAccessAction, initialState);
  const [selectedPlan, setSelectedPlan] = useState(planCode ?? "FREE");
  const [selectedRole, setSelectedRole] = useState(role);
  const [selectedStatus, setSelectedStatus] = useState(status);
  const [confirmed, setConfirmed] = useState(false);
  const isQuotaOnly = plans.find((plan) => plan.code === selectedPlan)?.durationDays == null;
  const needsConfirm = (selectedRole !== role && selectedRole !== "USER") || selectedStatus === "SUSPENDED";

  return (
    <div className="space-y-3">
      <form action={subscriptionAction} className="space-y-3">
        {subscriptionState.error ? <Alert variant="danger">{subscriptionState.error}</Alert> : null}
        {subscriptionState.success ? <Alert variant="success">{subscriptionState.success}</Alert> : null}
        <input type="hidden" name="userId" value={userId} />
        <Field label="Famandrihana">
          <Select
            name="planCode"
            value={selectedPlan}
            onChange={(event) => setSelectedPlan(event.target.value)}
            className="h-9 text-xs"
          >
            {plans.map((plan) => (
              <option key={plan.code} value={plan.code}>{plan.name}</option>
            ))}
          </Select>
        </Field>
        {isQuotaOnly ? (
          <p className="text-xs text-muted">Tsy misy fetr’andro: mandra-pahalany ny isa famandrihana.</p>
        ) : (
          <Field label="Faharetana">
            <Select name="months" defaultValue="1" className="h-9 text-xs">
              <option value="1">1 volana</option>
              <option value="3">3 volana</option>
              <option value="6">6 volana</option>
              <option value="12">12 volana</option>
            </Select>
          </Field>
        )}
        <Button type="submit" size="sm" variant="secondary" disabled={subscriptionPending} className="w-full">
          {subscriptionPending ? "Fanasendry..." : "Omeo famandrihana"}
        </Button>
      </form>

      <form action={accessAction} className="space-y-3 border-t pt-3">
        {accessState.error ? <Alert variant="danger">{accessState.error}</Alert> : null}
        {accessState.success ? <Alert variant="success">{accessState.success}</Alert> : null}
        <input type="hidden" name="userId" value={userId} />
        <Field label="Andraikitra">
          <Select
            name="role"
            value={selectedRole}
            onChange={(event) => setSelectedRole(event.target.value)}
            className="h-9 text-xs"
          >
            <option value="USER">Mpampiasa</option>
            <option value="MANAGER">Tompon’andraikitra</option>
            <option value="SUPER_ADMIN">mpitantana ambony</option>
          </Select>
        </Field>
        <Field label="Sata">
          <Select
            name="status"
            value={selectedStatus}
            onChange={(event) => setSelectedStatus(event.target.value)}
            className="h-9 text-xs"
          >
            <option value="ACTIVE">Mavitrika</option>
            <option value="SUSPENDED">Natsahatra</option>
          </Select>
        </Field>
        {needsConfirm ? (
          <label className="flex items-start gap-2 text-xs font-medium leading-5 text-warning">
            <input
              type="checkbox"
              name="confirm"
              checked={confirmed}
              onChange={(event) => setConfirmed(event.target.checked)}
              className="mt-1 h-4 w-4 shrink-0 rounded accent-[#0755C9]"
            />
            <span>Tsoina ny sary fampitandremana mba tantera sy mba mameno ny sata.</span>
          </label>
        ) : null}
        <Button type="submit" size="sm" variant="outline" disabled={accessPending || (needsConfirm && !confirmed)} className="w-full">
          {accessPending ? "Fanovana..." : "Havaozy ny kaonty"}
        </Button>
      </form>
    </div>
  );
}
