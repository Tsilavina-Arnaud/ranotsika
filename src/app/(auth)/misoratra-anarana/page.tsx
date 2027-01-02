export const instant = false;

import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { destinationForSession, getSession } from "@/lib/auth";
import { RegisterForm } from "./register-form";

export const metadata = { title: "Hisoratra anarana" };

export default async function RegisterPage() {
  const session = await getSession();
  if (session) redirect(destinationForSession(session));
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <span className="inline-flex rounded-full bg-secondary-soft px-3 py-1 text-xs font-bold text-secondary-dark">Fisoratana anarana</span>
        <h1 className="text-3xl font-extrabold leading-tight tracking-[-0.04em] text-heading sm:text-4xl">Hamorona kaonty RANOTSIKA</h1>
        <p className="text-sm leading-6 text-muted sm:text-base">Dingana telo fohy mba hahafahanao mamandrika laharana haingana.</p>
      </div>

      <Card className="p-6 sm:p-8">
        <RegisterForm />

        <div className="mt-6 flex flex-col gap-3 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted">Efa manana kaonty RANOTSIKA ?</p>
          <Link href="/miditra" className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline">
            Miditra <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </Card>
    </div>
  );
}
