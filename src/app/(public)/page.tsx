export const instant = false;

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  Check,
  Clock3,
  Droplets,
  MapPin,
  ShieldCheck,
  Users,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { serviceDayStart, formatAriary } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { SectionHeading } from "@/components/shared/page";

const heroPhoto = "https://images.unsplash.com/photo-1714327676794-7f8863501daf?auto=format&fit=crop&w=1400&q=80";

const steps = [
  { title: "Misoratra anarana", text: "Ampidiro ny anaranao, ny laharan-telefaonao sy ny fokontaninao.", icon: Users },
  { title: "Misafidiana toerana", text: "Jereo ireo toerana fakana rano akaiky anao sy ny satany.", icon: MapPin },
  { title: "Mamandrika toerana", text: "Raiso ny laharanao amin&apos;ny filaharana tokana, tsy mila mijanona eny an-toerana.", icon: Droplets },
  { title: "Araho ny filaharana", text: "Fantaro ny anjaranao ary tongava rehefa manakaiky ny tour.", icon: BellRing },
];

const plans = [
  {
    name: "MAIMAIM-POANA",
    price: formatAriary(0),
    period: "/ volana",
    quota: "5 famandrihana isam-bolana",
    features: ["Famandrihana lavitra", "Fijerena ny filaharana", "Fampandrenesana fototra"],
    featured: false,
  },
  {
    name: "RANOTSIKA PLUS",
    price: formatAriary(5000),
    period: "/ volana",
    quota: "20 famandrihana isam-bolana",
    features: ["Famandrihana lavitra", "Fampandrenesana feno", "Tantaran&apos;ny famandrihana"],
    featured: true,
  },
  {
    name: "RANOTSIKA UNLIMITED",
    price: formatAriary(7000),
    period: "/ volana",
    quota: "Famandrihana tsy voafetra isam-bolana",
    features: ["Famandrihana lavitra", "Fampandrenesana feno", "Fanohanana laharam-pahamehana"],
    featured: false,
  },
];

export default async function HomePage() {
  let waterPoints: { id: string; name: string; address: string; fokontany: string; region: string; status: string; maxContainersPerPerson: number; waiting: number }[] = [];
  try {
    const points = await prisma.waterPoint.findMany({
      where: { status: "ACTIVE" },
      orderBy: { name: "asc" },
      take: 3,
    });
    const queueDate = await serviceDayStart();
    waterPoints = await Promise.all(
      points.map(async (point) => {
        const queue = await prisma.queue.findUnique({ where: { waterPointId_queueDate: { waterPointId: point.id, queueDate } } });
        const waiting = queue
          ? await prisma.queueEntry.count({ where: { queueId: queue.id, status: { in: ["WAITING", "NOTIFIED", "NOTIFYING", "APPROACHING", "PRESENT", "SERVING"] as never } } })
          : 0;
        return {
          id: point.id,
          name: point.name,
          address: point.address,
          fokontany: point.fokontany,
          region: point.region,
          status: point.status,
          maxContainersPerPerson: point.maxContainersPerPerson,
          waiting,
        };
      }),
    );
  } catch {
    waterPoints = [];
  }

  return (
    <>
      <section className="overflow-hidden border-b border-border bg-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[1.08fr_0.92fr] lg:px-8 lg:py-20">
          <div>
            <Badge variant="accent" className="border border-secondary/60">Vahaolana nomerika ho an&apos;ny rehetra</Badge>
            <h1 className="mt-6 max-w-3xl text-[2.5rem] font-extrabold leading-[1.08] tracking-[-0.045em] text-heading sm:text-6xl lg:text-[4.1rem]">
              Makà toerana amin&apos;ny filaharana, <span className="text-primary">tsy mila miandry ela</span>
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-8 text-muted sm:text-lg">
              Amin&apos;ny RANOTSIKA, afaka mamandrika mialoha ny toeranao amin&apos;ny toerana fakana rano akaiky anao ianao. Araho ny filaharana ary fantaro rehefa anjaranao.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/misoratra-anarana" className={buttonStyles({ variant: "accent", size: "lg" })}>
                Hanomboka izao <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/ny-fomba-fiasany" className={buttonStyles({ variant: "outline", size: "lg" })}>
                Hijery ny fomba fiasany
              </Link>
            </div>
            <ul className="mt-10 grid gap-x-6 gap-y-3 border-t pt-6 text-sm font-medium text-heading sm:grid-cols-2">
              {["Famandrihana lavitra", "Fampandrenesana ara-potoana", "Filaharana iray sy ara-drariny", "Fanarahana ny toerana misy anao"].map((item) => (
                <li key={item} className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-success-soft text-success"><Check className="h-3.5 w-3.5" /></span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative mx-auto w-full max-w-md">
            <div className="absolute -left-10 -top-8 hidden h-32 w-32 rounded-full bg-secondary-soft sm:block" aria-hidden />
            <div className="relative overflow-hidden rounded-[28px] border bg-primary-soft p-5 shadow-[0_18px_50px_rgba(8,43,99,0.16)]">
              <div className="relative mb-5 h-44 overflow-hidden rounded-2xl">
                <Image src={heroPhoto} alt="Sary ohatra: olona maka rano sy mitondra siny" fill sizes="(max-width: 1024px) 100vw, 420px" className="object-cover" priority />
                <span className="absolute bottom-2 left-2 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold text-heading">Sary ohatra</span>
              </div>
              <div className="rounded-[22px] border border-border bg-white p-4 shadow-[0_4px_18px_rgba(8,43,99,0.08)]">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Ny laharanao</p>
                  <Badge variant="success">Efa tonga</Badge>
                </div>
                <p className="mt-1 text-3xl font-extrabold tracking-[-0.04em] text-primary-deep">R-007</p>
                <p className="mt-1 text-xs text-muted">Toerana rano Ambohidratrimo</p>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-primary-soft p-3">
                    <p className="text-[11px] text-muted">Toerana</p>
                    <p className="text-lg font-extrabold text-primary-dark">3</p>
                  </div>
                  <div className="rounded-xl bg-secondary-soft p-3">
                    <p className="text-[11px] text-secondary-dark">Eo alohanao</p>
                    <p className="text-lg font-extrabold text-secondary-dark">2</p>
                  </div>
                </div>
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#cfe2ff] bg-[#f4f9ff] p-3 text-xs leading-5 text-primary-deep">
                  <BellRing className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  <span><strong>Manakaiky ny anjaranao.</strong> Miomàna handeha any amin&apos;ny toerana fakana rano.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <SectionHeading title="Ahoana ny fiasany" description="Dingana efatra tsotra, mazava ho an&apos;ny rehetra — na manana finday ianao na tonga mivantana." />
        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <div key={step.title} className="card-surface p-6">
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary"><step.icon className="h-5 w-5" aria-hidden /></span>
                <span className="text-xs font-bold text-muted">{String(index + 1).padStart(2, "0")}</span>
              </div>
              <h3 className="mt-5 text-base font-bold text-heading">{step.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-border bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <SectionHeading title="Toerana fakana rano akaiky anao" description="Ny angona eto dia avy amin&apos;ny sehatra. Jereo ny satan'izy ireo sy ny isan'olona miandry." action={<Link href="/toerana-fakana-rano" className={buttonStyles({ variant: "outline", size: "sm" })}>Jereo rehetra <ArrowRight className="h-4 w-4" /></Link>} />
          {waterPoints.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-dashed border-border bg-background p-10 text-center text-sm text-muted">
              Tsy mbola misy toerana fakana rano voasoratra. Jereo ny pejy <Link className="font-semibold text-primary hover:underline" href="/toerana-fakana-rano">Toerana fakana rano</Link>.
            </div>
          ) : (
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {waterPoints.map((point) => (
                <article key={point.id} className="card-surface overflow-hidden">
                  <div className="flex h-28 items-center justify-center bg-primary-soft">
                    <Droplets className="h-12 w-12 text-primary" aria-hidden />
                  </div>
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-heading">{point.name}</h3>
                      <Badge variant="success">Misokatra</Badge>
                    </div>
                    <p className="mt-2 flex items-start gap-1.5 text-sm leading-6 text-muted"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />{point.address}, {point.fokontany}</p>
                    <div className="mt-4 flex items-center justify-between border-t pt-4 text-xs text-muted">
                      <span className="flex items-center gap-1.5"><Users className="h-4 w-4" /> {point.waiting} miandry</span>
                      <span>{point.maxContainersPerPerson} siny / olona</span>
                    </div>
                    <Link href={`/toerana-fakana-rano/${point.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`} className={`${buttonStyles({ variant: "secondary", size: "sm" })} mt-4 w-full`}>
                      Hijery antsipiriany
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <SectionHeading title="Natao hanamora ny fakana rano" description="Lava ny fiandrasana eny amin&apos;ny toerana fakana rano. RANOTSIKA dia mampifandray ny mponina sy ny tompon'andraikitra ao amin&apos;ny filaharana iray." />
        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {["Mihena ny fiandrasana", "Filaharana voalamina", "Fampandrenesana mazava", "Fitantanana mora"].map((title, index) => (
            <div key={title} className="rounded-2xl border-l-4 border-primary bg-white p-5 shadow-[0_2px_12px_rgba(8,43,99,0.05)]">
              <p className="text-xs font-bold text-secondary-dark">{String(index + 1).padStart(2, "0")}</p>
              <h3 className="mt-2 font-bold text-heading">{title}</h3>
              <p className="mt-1 text-sm leading-6 text-muted">Filaharana tokana, azo arahina, ary tantanana amin&apos;ny fomba mangarahara.</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-border bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <SectionHeading title="Vidiny mazava" description="Famandrihana ho an&apos;ny serivisy nomerika. Tsy mividy rano, tsy mahazo laharam-pahamehana amin&apos;ny filaharana." action={<Link href="/vidiny" className={buttonStyles({ variant: "outline", size: "sm" })}>Jereo ny vidiny</Link>} />
          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            {plans.map((plan) => (
              <div key={plan.name} className={`relative rounded-[20px] border p-6 ${plan.featured ? "border-primary bg-primary-deep text-white shadow-[0_12px_32px_rgba(8,43,99,0.18)]" : "card-surface"}`}>
                {plan.featured ? <Badge variant="accent" className="absolute -top-3 right-5">Malaza indrindra</Badge> : null}
                <h3 className={`text-sm font-bold tracking-[0.08em] ${plan.featured ? "text-secondary" : "text-primary"}`}>{plan.name}</h3>
                <p className={`mt-4 text-3xl font-extrabold tracking-[-0.04em] ${plan.featured ? "text-white" : "text-heading"}`}>{plan.price}<span className={`ml-1 text-sm font-medium ${plan.featured ? "text-blue-200" : "text-muted"}`}>{plan.period}</span></p>
                <p className={`mt-4 rounded-xl px-3 py-2 text-sm font-semibold ${plan.featured ? "bg-white/10 text-secondary-light" : "bg-secondary-soft text-secondary-dark"}`}>{plan.quota}</p>
                <ul className="mt-5 space-y-3 text-sm">
                  {plan.features.map((feature) => (
                    <li key={feature} className={`flex items-center gap-2 ${plan.featured ? "text-blue-100" : "text-muted"}`}>
                      <Check className={`h-4 w-4 ${plan.featured ? "text-secondary" : "text-success"}`} aria-hidden />{feature}
                    </li>
                  ))}
                </ul>
                <Link href="/misoratra-anarana" className={`${buttonStyles({ variant: plan.featured ? "accent" : "outline", size: "md" })} mt-6 w-full`}>
                  Manomboka
                </Link>
              </div>
            ))}
          </div>
          <p className="mt-6 flex items-start gap-2 text-sm leading-6 text-muted"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />Tsy manome laharam-pahamehana amin&apos;ny filaharana ny famandrihana. Mitovy ny filaharana ho an&apos;ny rehetra.</p>
        </div>
      </section>

      <section className="bg-primary-soft">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_auto] lg:items-center lg:px-8">
          <div>
            <Badge variant="info">Fahatokisana</Badge>
            <h2 className="mt-4 section-title">Vonona hanamora ny fakana rano ve ianao ?</h2>
            <p className="mt-3 max-w-2xl text-base leading-7 text-muted">
              RANOTSIKA miaro ny angon&apos;ny mpampiasa, manazava ny filaharana ary manamarina ny fandoavam-bola alohan&apos;ny hampavitrika famandrihana.
            </p>
            <div className="mt-4 flex flex-wrap gap-4 text-sm font-medium text-heading">
              <span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-primary" /> Fiarovana ny angona</span>
              <span className="flex items-center gap-2"><Clock3 className="h-4 w-4 text-primary" /> Filaharana azo arahina</span>
              <span className="flex items-center gap-2"><Check className="h-4 w-4 text-primary" /> Fandoavana voamarina</span>
            </div>
          </div>
          <Link href="/misoratra-anarana" className={buttonStyles({ variant: "primary", size: "lg" })}>
            Hanomboka hampiasa RANOTSIKA <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
