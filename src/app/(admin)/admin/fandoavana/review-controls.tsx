"use client";

import { useActionState } from "react";
import { reviewPaymentAction, type AdminActionState } from "../actions";
import { Alert } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";

const initialState: AdminActionState = {};

export function ReviewPaymentControls({ paymentId }: { paymentId: string }) {
  const [state, action, pending] = useActionState(reviewPaymentAction, initialState);

  return (
    <div className="space-y-2">
      {state.error ? <Alert variant="danger">{state.error}</Alert> : null}
      {state.success ? <Alert variant="success">{state.success}</Alert> : null}
      <form action={action} className="flex flex-wrap gap-2">
        <input type="hidden" name="paymentId" value={paymentId} />
        <input type="hidden" name="decision" value="CONFIRMED" />
        <Button type="submit" size="sm" disabled={pending}>Hamarina</Button>
      </form>
      <form action={action} className="flex flex-wrap gap-2">
        <input type="hidden" name="paymentId" value={paymentId} />
        <input type="hidden" name="decision" value="REJECTED" />
        <Button type="submit" size="sm" variant="danger" disabled={pending}>Holavina</Button>
      </form>
    </div>
  );
}
