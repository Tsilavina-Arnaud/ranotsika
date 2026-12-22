"use client";

import { useActionState } from "react";
import { changePasswordAction, type PasswordState } from "@/app/(auth)/hadino-tenimiafina/actions";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/feedback";

const initialState: PasswordState = {};

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, initialState);
  return (
    <form action={action} className="space-y-4">
      {state.error ? <Alert variant="danger">{state.error}</Alert> : null}
      <Field label="Tenimiafina ankehitriny">
        <Input name="currentPassword" type="password" required autoComplete="current-password" />
      </Field>
      <Field label="Tenimiafina vaovao" hint="Farafahakeliny tarehintsoratra 8.">
        <Input name="newPassword" type="password" required minLength={8} autoComplete="new-password" />
      </Field>
      <Field label="Averina ny tenimiafina vaovao">
        <Input name="confirmPassword" type="password" required minLength={8} autoComplete="new-password" />
      </Field>
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Manolova tenimiafina..." : "Manolova tenimiafina"}
      </Button>
    </form>
  );
}
