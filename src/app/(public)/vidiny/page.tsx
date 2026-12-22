import Link from "next/link";
import { Check, Info } from "lucide-react";
import { PageHeader } from "@/components/shared/page";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { formatAriary } from "@/lib/format";

export const metadata = { title: "Vidiny" };

const plans = [
  { code: "MAIMAIM-POANA", price: 0, quota: "5 isam-bolana", description: "Ho an&apos;ny fanombohana sy ny fampiasana andavanandro.", features: ["5 famandrihana isam-bolana", "Fijerena ny filaharana", "Fampandrenesana fototra"], featured: false },
  { code: "RANOTSIKA PLUS", price: 5000, quota: "20 isam-bolana", description: "Ho an'ireo mampiasa matetika ny famandrihana lavitra.", features: ["20 famandrihana isam-bolana", "Fampandrenesana feno", "Tantaran&apos;ny famandrihana"], featured: true },
  { code: "RANOTSIKA UNLIMITED", price: 7000, quota: "Tsy voafetra", description: "Ho an'ireo mila famandrihana matetika isam-bolana.", features: ["Famandrihana tsy voafetra isam-bolana", "Fampandrenesana feno", "Fanohanana laharam-pahamehana"], featured: false },
];

export default function PricesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <PageHeader title="Vidiny" description="Famandrihana ho an&apos;ny serivisy nomerika RANOTSIKA. Mitovy ny filaharana ho an&apos;ny rehetra, na inona na inona drafitra." />

      <div className="mt-10 grid gap-5 lg:grid-cols-3">
        {plans.map((plan) => (
          <div key={plan.code} className={`relative flex flex-col rounded-[20px] border p-7 ${plan.featured ? "border-primary bg-primary-deep text-white shadow-[0_12px_32px_rgba(8,43,99,0.18)]" : "card-surface"}`}>
            {plan.featured ? <Badge variant="accent" className="absolute -top-3 right-6">Be mpampiasa</Badge> : null}
            <p className={`text-xs font-bold tracking-[0.1em] ${plan.featured ? "text-secondary" : "text-primary"}`}>{plan.code}</p>
            <p className={`mt-5 text-4xl font-extrabold tracking-[-0.04em] ${plan.featured ? "text-white" : "text-heading"}`}>{formatAriary(plan.price)}<span className={`ml-1 text-sm font-medium ${plan.featured ? "text-blue-200" : "text-muted"}`}>/ volana</span></p>
            <p className={`mt-3 text-sm ${plan.featured ? "text-blue-100" : "text-muted"}`}>{plan.description}</p>
            <div className={`mt-5 rounded-xl px-4 py-3 text-sm font-bold ${plan.featured ? "bg-white/10 text-secondary-light" : "bg-secondary-soft text-secondary-dark"}`}>{plan.quota}</div>
            <ul className="mt-6 flex-1 space-y-3 text-sm">
              {plan.features.map((feature) => (
                <li key={feature} className={`flex gap-2.5 ${plan.featured ? "text-blue-100" : "text-muted"}`}><Check className={`h-4 w-4 shrink-0 ${plan.featured ? "text-secondary" : "text-success"}`} aria-hidden />{feature}</li>
              ))}
            </ul>
            <Link href="/misoratra-anarana" className={`${buttonStyles({ variant: plan.featured ? "accent" : "outline", size: "md" })} mt-7 w-full`}>Misafidiana</Link>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <Alert variant="info">
          <span className="flex items-start gap-2"><Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /><span>Tsy manome laharam-pahamehana amin&apos;ny filaharana ny famandrihana. Mitovy ny filaharana ho an&apos;ny rehetra.</span></span>
        </Alert>
        <Alert variant="warning">
          <span className="flex items-start gap-2"><Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /><span>Ny famandrihana dia mandoa ny serivisy nomerika, tsy mividy rano. Mety hiova araka ny faritra ny vidin&apos;ny rano; RANOTSIKA tsy mamaritra izany.</span></span>
        </Alert>
      </div>

      <div className="card-surface mt-8 overflow-hidden">
        <div className="border-b px-6 py-5"><h2 className="text-lg font-bold text-heading">Fitsipika fampiasana sy fanavaozana</h2></div>
        <div className="grid gap-0 md:grid-cols-2">
          {[
            ["Fampiasana", "Ny famandrihana voamarina sy namoronana laharana ihany no mampihena ny isa sisa. Ny famandrihana tsy neken'ny rafitra dia tsy miisa."],
            ["Fanafoanana", "Ny fanafoanana alohan&apos;ny fanombohan&apos;ny serivisy dia afaka mamerina isa araka ny politika voafaritra; tsy mandeha ho azy foana."],
            ["Lany daty", "Rehefa lany daty ny famandrihana dia tsy afaka mamandrika vaovao ianao raha tsy manavao na mahazo fanomezana avy amin&apos;ny mpitantana ambony."],
            ["Fandoavana", "Famindrana tanana: alefa ny porofo, hamarinin'ny mpitantana ambony vao mavitrika. Tsy ekena ho porofo irery ny sary porofo."],
          ].map(([title, text]) => (
            <div key={title} className="border-b p-6 last:border-0 md:odd:border-r">
              <h3 className="text-sm font-bold text-primary-dark">{title}</h3>
              <p className="mt-2 text-sm leading-7 text-muted">{text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
