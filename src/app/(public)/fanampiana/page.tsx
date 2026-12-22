import { ContentPage } from "@/components/layout/content-page";

export const metadata = { title: "Fanampiana" };

export default function HelpPage() {
  return (
    <ContentPage
      title="Fanampiana"
      description="Torolàlana fohy amin'ny fampiasana RANOTSIKA, na amin'ny finday na eny amin'ny toerana fakana rano."
      blocks={[
        { heading: "Ahoana no ahazoana laharana ?", bullets: ["Misoratra anarana na midira.", "Sokafy ny pejy Toerana fakana rano.", "Safidio ny toerana ary tsindrio Hamandrika toerana.", "Fantaro ny isan'ny siny, hamarino ny fampahalalana ary alefaso."] },
        { heading: "Ahoana no ahafantarana ny toerako ?", paragraphs: ["Sokafy ny Filaharana na Ny famandrihanako. Haseho eo ny laharanao, ny toeranao sy ny olona eo alohanao. Rehefa manakaiky ny anjaranao dia mahazo fampandrenesana ianao."] },
        { heading: "Inona no atao rehefa tonga eny an-toerana ?", paragraphs: ["Asehoy ny laharanao amin'ny tompon'andraikitra. Izy no manamarina ny fahatongavana ara-batana ary mampihetsika ny laharana. Ny famandrihana amin'ny finday dia tsy porofon'ny fahatongavana."] },
        { heading: "Tsy manana finday ?", paragraphs: ["Ny tompon'andraikitra eo amin'ny toerana fakana rano dia afaka mampiditra mpanjifa tonga mivantana ao amin'ny filaharana iray ihany, tsy mila kaonty."] },
        { heading: "Ahoana ny fandoavam-bola ?", paragraphs: ["Safidio ny drafitra, ny mpamatsy Mobile Money ary alefaso ny porofon'ny famindrana. Miandry fanamarinana ny fandoavana vao mavitrika ny famandrihana."] },
      ]}
      aside={{ title: "Rohy ilaina", items: ["Ny fomba fiasany", "Vidiny sy famandrihana", "Fanontaniana mahazatra", "Fifandraisana"] }}
      cta={{ href: "/app/fanampiana", label: "Mandehana any amin'ny fanampiana" }}
    />
  );
}
