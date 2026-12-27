export const instant = false;

import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ResetPasswordForm } from "./password-form";

export const metadata = { title: "Hadino tenimiafina" };

export default function ForgotPasswordPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl tracking-[-0.03em]">Hadino tenimiafina</CardTitle>
        <CardDescription>Mangataha kaody fanamarinana, dia mamorona tenimiafina vaovao.</CardDescription>
      </CardHeader>
      <CardContent>
        <ResetPasswordForm />
        <p className="mt-6 text-center text-sm text-muted">Mahatsiaro ny tenimiafina ? <Link href="/miditra" className="font-bold text-primary hover:underline">Miditra</Link></p>
      </CardContent>
    </Card>
  );
}
