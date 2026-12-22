export const instant = false;

import { Mail, MessageSquare, Phone } from "lucide-react";
import { PageHeader } from "@/components/shared/page";
import { ContactForm } from "@/components/forms/contact-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getPaymentNumbers } from "@/lib/config";

export const metadata = { title: "Fifandraisana" };

export default async function ContactPage() {
  const numbers = await getPaymentNumbers();
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <PageHeader title="Fifandraisana" description="Mametraha fanontaniana na mitatitra olana amin&apos;ny fampiasana RANOTSIKA." />
      <div className="mt-10 grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Fomba fifandraisana</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary"><MessageSquare className="h-5 w-5" aria-hidden /></span><div><p className="text-sm font-bold text-heading">Hafatra anaty sehatra</p><p className="mt-1 text-sm leading-6 text-muted">Alefaso ny endrika eto amin&apos;ity pejy ity. Voarakitra ao amin&apos;ny rafitra ny hafatrao.</p></div></div>
              <div className="flex gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary"><Phone className="h-5 w-5" aria-hidden /></span><div><p className="text-sm font-bold text-heading">Fandoavam-bola</p><p className="mt-1 text-sm leading-6 text-muted">MVola : {numbers.MVOLA || "tsy voapetraka"} • Airtel Money : {numbers.AIRTEL_MONEY || "tsy voapetraka"}</p></div></div>
              <div className="flex gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary"><Mail className="h-5 w-5" aria-hidden /></span><div><p className="text-sm font-bold text-heading">Fotoana hamaliana</p><p className="mt-1 text-sm leading-6 text-muted">Valiana araka ny filaharana sy ny fotoana iasan&apos;ny ekipa. Tsy misy fampanantenana valiny avy hatrany.</p></div></div>
            </CardContent>
          </Card>
        </div>
        <Card>
          <CardHeader><CardTitle>Alefaso hafatra</CardTitle></CardHeader>
          <CardContent><ContactForm /></CardContent>
        </Card>
      </div>
    </div>
  );
}
