import Link from "next/link";
import { PageHeader } from "@/components/shared/page";
import { buttonStyles } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";

export type ContentBlock = {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
};

export function ContentPage({
  title,
  description,
  intro,
  blocks,
  aside,
  cta,
}: {
  title: string;
  description: string;
  intro?: string;
  blocks: ContentBlock[];
  aside?: { title: string; items: string[] };
  cta?: { href: string; label: string };
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <PageHeader title={title} description={description} />
      {intro ? <p className="mt-8 max-w-3xl text-lg leading-8 text-heading">{intro}</p> : null}
      <div className={aside ? "mt-10 grid gap-8 lg:grid-cols-[1.5fr_0.8fr]" : "mt-10"}>
        <div className={aside ? "space-y-5" : "grid gap-5 lg:grid-cols-2"}>
          {blocks.map((block, index) => (
            <Reveal key={block.heading} delay={index * 60}>
              <section className="card-surface hover-lift h-full p-6 sm:p-7">
                <h2 className="text-xl font-bold tracking-[-0.02em] text-heading">{block.heading}</h2>
                {block.paragraphs?.map((paragraph) => (
                  <p key={paragraph} className="mt-3 text-sm leading-7 text-muted">{paragraph}</p>
                ))}
                {block.bullets?.length ? (
                  <ul className="mt-4 space-y-2.5">
                    {block.bullets.map((bullet) => (
                      <li key={bullet} className="flex gap-3 text-sm leading-7 text-muted">
                        <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-secondary" aria-hidden />
                        {bullet}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </section>
            </Reveal>
          ))}
          {cta ? (
            <Reveal delay={blocks.length * 60} className={aside ? "" : "lg:col-span-2"}>
              <div className="hover-lift rounded-[20px] bg-primary-deep p-7 text-white">
                <h2 className="text-xl font-bold">Vonona hanomboka ve ianao ?</h2>
                <p className="mt-2 text-sm text-blue-100">Mamorona kaonty ary makà laharana amin’ny toerana fakana rano akaiky anao.</p>
                <Link href={cta.href} className={`${buttonStyles({ variant: "accent", size: "md" })} mt-5`}>{cta.label}</Link>
              </div>
            </Reveal>
          ) : null}
        </div>
        {aside ? (
          <aside className="animate-rise lg:sticky lg:top-24 lg:self-start" style={{ animationDelay: "120ms" }}>
            <div className="card-surface hover-lift p-6">
              <h2 className="font-bold text-heading">{aside.title}</h2>
              <ul className="mt-4 space-y-3">
                {aside.items.map((item) => (
                  <li key={item} className="rounded-xl bg-background px-4 py-3 text-sm leading-6 text-muted">{item}</li>
                ))}
              </ul>
            </div>
          </aside>
        ) : null}
      </div>
    </div>
  );
}
