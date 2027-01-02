"use client";

import { useActionState } from "react";
import { resetManagerPasswordAction, type AdminActionState } from "../actions";
import { Alert } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";

const initialState: AdminActionState = {};

export function ResetManagerPasswordForm({ userId }: { userId: string }) {
  const [state, action, pending] = useActionState(resetManagerPasswordAction, initialState);

  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="userId" value={userId} />
      {state.error ? <Alert variant="danger">{state.error}</Alert> : null}
      {state.success ? <Alert variant="success">{state.success}</Alert> : null}
      {state.temporaryPassword ? (
        <Alert variant="warning" title="Tenimiafina vonjimaika">
          Aiza io onektainy ihany: <strong className="font-mono">{state.temporaryPassword}</strong>
        </Alert>
      ) : null}
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {pending ? "Mamerina..." : "Mamerina tenimiafina"}
      </Button>
    </form>
  );
}