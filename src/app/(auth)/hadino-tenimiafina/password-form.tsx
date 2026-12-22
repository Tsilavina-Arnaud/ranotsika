"use client";

import { useActionState, useState } from "react";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { Field, Input } from "@/components/ui/input";
import { requestPasswordResetAction, resetPasswordAction, type PasswordState } from "./actions";

const initial: PasswordState = {};

export function ResetPasswordForm() {
  const [phone, setPhone] = useState("");
  const [requestState, requestAction, requesting] = useActionState(requestPasswordResetAction, initial);
  const [resetState, resetAction, resetting] = useActionState(resetPasswordAction, initial);
  const devCode = requestState.devCode;

  return (
    <div className="mt-6 space-y-6">
      {requestState.error ? <Alert variant="danger">{requestState.error}</Alert> : null}
      {requestState.success ? <Alert variant="success">{requestState.success}</Alert> : null}
      {resetState.error ? <Alert variant="danger">{resetState.error}</Alert> : null}
      {devCode ? <Alert variant="warning" title="Fampiasana fitsapana">Kaody demo: <span className="font-mono text-base font-bold tracking-[0.2em]">{devCode}</span></Alert> : null}

      <form action={requestAction} className="space-y-4">
        <Field label="Laharan-telefaona" hint="Ny laharana nampiasana rehetra nisoratra anarana.">
          <Input name="phone" required inputMode="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="034xxxxxxxx" />
        </Field>
        <Button type="submit" variant="primary" size="md" disabled={requesting} className="w-full">
          {requesting ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : null}
          Mangataha kaody
        </Button>
      </form>

      <div className="border-t pt-6">
        <h2 className="text-sm font-bold text-heading">Ampidiro ny kaody sy ny tenimiafina vaovao</h2>
        <form action={resetAction} className="mt-4 space-y-4">
          <input type="hidden" name="phone" value={phone} />
          <Field label="Kaody 6 isa"><Input name="code" required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} placeholder="123456" className="text-center font-mono tracking-[0.3em]" /></Field>
          <Field label="Tenimiafina vaovao" hint="Farafahakeliny tarehintsoratra 8"><Input name="newPassword" type="password" required minLength={8} autoComplete="new-password" /></Field>
          <Field label="Hamarino ny tenimiafina"><Input name="confirmPassword" type="password" required minLength={8} autoComplete="new-password" /></Field>
          <Button type="submit" variant="accent" size="lg" disabled={resetting} className="w-full">
            {resetting ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : null}
            Avereno tenimiafina <ArrowRight className="h-4 w-4" aria-hidden />
          </Button>
        </form>
      </div>
    </div>
  );
}
