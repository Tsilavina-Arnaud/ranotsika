"use client";

import { useActionState } from "react";
import { reviewManagerPaymentAction, type ManagerPaymentState } from "./actions";
import { Alert } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";

const initialState: ManagerPaymentState = {};

export function ManagerReviewControls({ paymentId }: { paymentId: string }) {
  const [state, action, pending] = useActionState(reviewManagerPaymentAction, initialState);

  return (
    <div className="space-y-2">
      {state.error ? <Alert variant="danger">{state.error}</Alert> : null}
      {state.success ? <Alert variant="success">{state.success}</Alert> : null}
      <form action={action} className="flex flex-col gap-2">
        <input type="hidden" name="paymentId" value={paymentId} />
        <Textarea name="reviewNote" minLength={5} rows={2} placeholder="Sesona na fanamafisana (ilaina)" required />
        <div className="flex flex-wrap gap-2">
          <input type="hidden" name="decision" value="CONFIRMED" />
          <Button type="submit" size="sm" disabled={pending}>Hamarina</Button>
          <input type="hidden" name="decision" value="REJECTED" />
          <Button type="submit" size="sm" variant="danger" disabled={pending}>Holavina</Button>
        </div>
      </form>
    </div>
  );
}