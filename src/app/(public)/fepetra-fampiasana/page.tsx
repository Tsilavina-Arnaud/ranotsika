export const instant = false;

import { ContentPage } from "@/components/layout/content-page";

export const metadata = { title: "Fepetra fampiasana" };

export default function TermsPage() {
  return (
    <ContentPage
      title="Fepetra fampiasana"
      description="Fitsipika mifehy ny fampiasana ny sehatra RANOTSIKA sy ny filaharana."
      blocks={[
        { heading: "Fisoratana anarana", bullets: ["Laharan-telefaona malagasy manankery iray ihany", "Anarana sy fokontany marina", "Tenimiafina farafahakeliny 8 tarehintsoratra", "Fanekena ny fepetra fampiasana"] },
        { heading: "Filaharana", paragraphs: ["Ny famandrihana dia toerana ao amin'ny filaharana, tsy zo hahazo rano. Ny mpitantana eo an-toerana no manamarina ny fahatongavana sy ny filaharan'ny serivisy. Tsy azo ovaina malalaka ny filaharana; raha misy trangan'ny maningana dia arahina fomba voarakitra."] },
        { heading: "Famandrihana marina", paragraphs: ["Iray ihany ny famandrihana mavitrika isaky ny mpampiasa. Tsy azo atao ny mampiasa kaonty maro handaminana laharana maro miaraka."] },
        { heading: "Fandoavana", paragraphs: ["Ny fandoavam-bola dia voamarina amin'ny porofo sy ny fanamarinan'ny mpitantana ny sehatra. Ny sary tokana dia tsy porofo tsy azo iadian-kevitra. Tsy voaray ny PIN Mobile Money na ny tenimiafin'ny kaonty."] },
        { heading: "Fampiasana tsy ara-dalàna", bullets: ["Famoronana laharana ivelan'ny rafitra", "Fandikana ny filaharana na fanerena ny mpitantana", "Fampiasana angon'olon-kafa", "Fandefasana laharana fandoavana"] },
        { heading: "Fiovan'ny fepetra", paragraphs: ["Met hiova ny fepetra rehefa ilaina amin'ny fampandehanana ny sehatra. Haseho eto ny dikan-teny manankery."] },
      ]}
      aside={{ title: "Tsarovy", items: ["Mora, Tsotra, Mahomby", "Mitovy ny filaharana ho an'ny rehetra", "Ny mpitantana no manamarina ny fahatongavana"] }}
    />
  );
}
