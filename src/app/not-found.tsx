import Link from "next/link";
import { Droplets } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { buttonStyles } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
      <Logo compact />
      <span className="mt-8 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-soft text-primary"><Droplets className="h-8 w-8" aria-hidden /></span>
      <p className="mt-6 text-5xl font-extrabold tracking-[-0.05em] text-heading">404</p>
      <h1 className="mt-2 text-xl font-bold text-heading">Tsy hita ny pejy</h1>
      <p className="mt-2 max-w-md text-sm leading-7 text-muted">Mety diso adiresy, na efa nofafana ilay pejy. Miverina any amin&apos;ny fandraisana ianao.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/" className={buttonStyles({ variant: "primary" })}>Miverina any amin&apos;ny fandraisana</Link>
        <Link href="/fanampiana" className={buttonStyles({ variant: "outline" })}>Fanampiana</Link>
      </div>
    </div>
  );
}
