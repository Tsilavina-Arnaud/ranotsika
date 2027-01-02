"use client";

import { useActionState } from "react";
import { reserveTicketAction, type ReservationState } from "../../actions";
import { Alert } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";

const initialState: ReservationState = {};

export function ReserveForm({ waterPointId, max, tomorrow = false }: { waterPointId: string; max: number; tomorrow?: boolean }) {
  const [state, action, pending] = useActionState(reserveTicketAction, initialState);
  return (
    <form action={action} className="mt-5 space-y-4">
      {state.error ? <Alert variant="danger">{state.error}</Alert> : null}
      {state.success ? (
        <Alert variant="success" title="Famandrihana voaray">
          {state.success} {state.ticketCode ? <strong className="font-extrabold">{state.ticketCode}</strong> : null}
        </Alert>
      ) : null}
      <input type="hidden" name="waterPointId" value={waterPointId} />
      <Field label="Isan’ny siny" hint={`Fetra: ${max} siny isaky ny olona.`}>
        <Input name="containersCount" type="number" min={1} max={max} defaultValue={1} required />
      </Field>
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Mandefa..." : tomorrow ? "Hamandrika laharana rahampitso" : "Hamandrika laharana"}
      </Button>
      <p className="text-xs leading-5 text-muted">
        {tomorrow ? "Aorian’ny ora fetran’ny famandrihana dia ho an’ny filaharana rahampitso ny laharanao. " : ""}
        Laharana iray mavitrika isaky ny fotoana. Ny famandrihanao dia miditra amin’ny filaharana tokana, mitovy amin’ny olona tonga mivantana.
      </p>
    </form>
  );
}
