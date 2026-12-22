import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { RegisterForm } from "./register-form";

export const metadata = { title: "Hisoratra anarana" };

export default function RegisterPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold leading-tight tracking-[-0.04em] text-heading sm:text-4xl">Hamorona kaonty RANOTSIKA</h1>
        <p className="text-sm leading-6 text-muted sm:text-base">Fenoy ny mombamomba ilaina mba hahafahanao mamandrika laharana haingana.</p>
      </div>

      <Card>
        <CardContent className="p-6 sm:p-7">
          <RegisterForm />
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3 rounded-xl border border-border bg-primary-soft px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-primary-dark">Efa manana kaonty ianao ?</p>
        <Link href="/miditra" className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline">
          Miditra <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </div>
  );
}
