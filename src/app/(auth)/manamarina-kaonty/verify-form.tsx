"use client";

import { useActionState } from "react";
import { ArrowRight, LoaderCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { Field, Input } from "@/components/ui/input";
import { resendVerificationAction, verifyAccountAction, type OtpState } from "./actions";

const initial: OtpState = {};

export function VerifyAccountForm({ phone }: { phone: string }) {
  const [state, action, pending] = useActionState(verifyAccountAction, initial);
  const [resendState, resendAction, resending] = useActionState(resendVerificationAction, initial);
  const devCode = state.devCode ?? resendState.devCode;

  return (
    <div className="mt-6 space-y-5">
      {state.error ? <Alert variant="danger">{state.error}</Alert> : null}
      {resendState.error ? <Alert variant="danger">{resendState.error}</Alert> : null}
      {state.success || resendState.success ? <Alert variant="success">{resendState.success || state.success}</Alert> : null}
      {devCode ? <Alert variant="warning" title="Fampiasana fitsapana">Kaody demo: <span className="font-mono text-base font-bold tracking-[0.2em]">{devCode}</span></Alert> : null}

      <form action={action} className="space-y-5">
        <input type="hidden" name="phone" value={phone} />
        <Field label="Laharan-telefaona"><Input value={phone} disabled /></Field>
        <Field label="Kaody fanamarinana" hint="Kaody 6 isa nalefa tamin'ny finday na naseho eto amin'ny fitsapana.">
          <Input name="code" required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} placeholder="123456" className="text-center font-mono text-lg tracking-[0.3em]" />
        </Field>
        <Button type="submit" variant="primary" size="lg" disabled={pending} className="w-full">
          {pending ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : null}
          Hanamarina kaonty <ArrowRight className="h-4 w-4" aria-hidden />
        </Button>
      </form>

      <form action={resendAction} className="border-t pt-5">
        <input type="hidden" name="phone" value={phone} />
        <Button type="submit" variant="ghost" disabled={resending} className="w-full">
          <RefreshCw className={`h-4 w-4 ${resending ? "animate-spin" : ""}`} aria-hidden /> Alefaso indray ny kaody
        </Button>
      </form>
    </div>
  );
}
