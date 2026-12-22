import { ContentPage } from "@/components/layout/content-page";

export const metadata = { title: "Ny fomba fiasany" };

export default function HowItWorksPage() {
  return (
    <ContentPage
      title="Ny fomba fiasany"
      description="Famandrihana, laharana iombonana ary fahatongavana ara-batana: izany ny fomba fiasan'ny RANOTSIKA."
      intro="Ny tanjona dia ny hampihenana ny fiandrasana nefa tsy manova ny ara-drariny. Iray ihany ny filaharana: ny laharana nomen'ny mpitantana an'olona tonga mivantana sy ny an'ny olona namandrika lavitra dia mitovy lanja."
      blocks={[
        {
          heading: "Fizotran'ny mpanjifa",
          bullets: [
            "Misoratra anarana amin'ny laharan-telefaona malagasy.",
            "Mikaroka toerana fakana rano ary misafidy izay akaiky.",
            "Mamandrika toerana amin'ny isan'ny siny ilaina.",
            "Mahazo laharana R001, R002, sns., isaky ny toerana sy isan'andro.",
            "Araho ny toeranao sy ny fampandrenesana rehefa manakaiky ny anjaranao.",
            "Tonga ara-batana eny amin'ny toerana fakana rano vao karahina.",
          ],
        },
        {
          heading: "Fizotran'ny tompon'andraikitra",
          bullets: [
            "Misafidy ny toerana tantanany sy manokatra ny filaharana androany.",
            "Mampidirina ao amin'ny filaharana ireo olona tonga mivantana, miaraka amin'ny laharana omen'ny rafitra.",
            "Antsoina ny laharana manaraka ary hamarinina ny fahatongavana ara-batana.",
            "Afindra amin'ny sata manaraka ny laharana: tonga, karahina, vita na tsy tonga.",
            "Azo arahina ao amin'ny tatitra ny hetsika rehetra.",
          ],
        },
        {
          heading: "Fitsipiky ny filaharana iombonana",
          paragraphs: [
            "Isaky ny toerana fakana rano dia misy filaharana iray isan'andro. Ny laharana dia omen'ny mpitantana amin'ny filaharana ara-potoana, amin'ny alalan'ny transaction izay miantoka fa tsy misy laharana miverimberina. Roa na maromaro miaraka aza mangataka, tsy afaka mahazo laharana mitovy.",
          ],
          bullets: [
            "Ny laharana dia manomboka amin'ny R001 isan'andro, isaky ny toerana.",
            "Ny laharana nomerika dia tsy mandroso alohan'ny laharan'olona tonga mivantana.",
            "Ny famandrihana dia tsy porofon'ny fahatongavana: ny mpitantana no manamarina izany.",
            "Firy ny siny azo entina dia voafaritry ny toerana, mitovy ho an'ny rehetra.",
          ],
        },
        {
          heading: "Fandaminana ny fotoana",
          paragraphs: [
            "Ny andro fakana rano dia kajiana amin'ny fotoana eto Madagasikara (Africa/Antananarivo). Ny ora rehetra aseho amin'ny mpampiasa dia ora eo an-toerana; ny rafitra kosa mitahiry fotoana amin'ny UTC.",
          ],
        },
      ]}
      aside={{ title: "Fepetra takiana", items: ["Kaonty mavitrika", "Famandrihana mavitrika (maimaim-poana ihany koa)", "Famandrihana miisa iray mavitrika", "Fetra sinin'ny toerana voahaja"] }}
      cta={{ href: "/toerana-fakana-rano", label: "Jereo ny toerana fakana rano" }}
    />
  );
}
