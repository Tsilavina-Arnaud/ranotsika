"use client";

import { useActionState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Alert } from "@/components/ui/feedback";
import { submitContactAction, type ContactFormState } from "@/server/actions/public";

const initial: ContactFormState = {};

export function ContactForm() {
  const [state, action, pending] = useActionState(submitContactAction, initial);

  if (state.ok) {
    return (
      <Alert variant="success" title="Voaray ny hafatrao">
        <p>Hohenoina ny hafatrao. Raha mila valiny haingana ianao dia ampiasao ny laharan-telefaona voalaza etsy ambony.</p>
      </Alert>
    );
  }

  return (
    <form action={action} className="space-y-4">
      {state.error ? <Alert variant="danger">{state.error}</Alert> : null}
      <Field label="Anarana feno"><Input name="fullName" required minLength={2} autoComplete="name" /></Field>
      <Field label="Laharan-telefaona"><Input name="phone" required placeholder="03xxxxxxxx" inputMode="tel" autoComplete="tel" /></Field>
      <Field label="Lohahevitra"><Input name="subject" required minLength={3} /></Field>
      <Field label="Hafatra"><Textarea name="message" required minLength={10} /></Field>
      <Button type="submit" variant="accent" size="lg" disabled={pending} className="w-full">
        {pending ? "Alefaso…" : "Alefaso ny hafatra"} <CheckCircle2 className="h-4 w-4" />
      </Button>
    </form>
  );
}
