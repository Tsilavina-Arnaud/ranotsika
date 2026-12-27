import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/feedback";
import { VerifyAccountForm } from "./verify-form";

export const metadata = { title: "Manamarina kaonty" };
export const instant = false;

export default async function VerifyAccountPage({ searchParams }: { searchParams: Promise<{ phone?: string }> }) {
  const sp = await searchParams;
  const phone = sp.phone ?? "";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl tracking-[-0.03em]">Manamarina ny kaontinao</CardTitle>
        <CardDescription>Ampidiro ny kaody nalefa mba hanamarina ny laharan-telefaonao.</CardDescription>
      </CardHeader>
      <CardContent>
        {phone ? <VerifyAccountForm phone={phone} /> : (
          <div className="space-y-5">
            <Alert variant="warning">Tsy voalaza ny laharan-telefaona. Miverina amin’ny fisoratana anarana na miditra.</Alert>
            <Link href="/misoratra-anarana" className="inline-flex h-11 items-center justify-center rounded-xl bg-primary-solid px-5 text-sm font-semibold text-on-primary">Hisoratra anarana</Link>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
