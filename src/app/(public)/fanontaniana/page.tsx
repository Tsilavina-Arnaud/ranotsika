export const instant = false;

import { ContentPage } from "@/components/layout/content-page";

export const metadata = { title: "Fanontaniana" };

export default function FaqPage() {
  return (
    <ContentPage
      title="Fanontaniana mahazatra"
      description="Valiny mazava momba ny filaharana, ny famandrihana ary ny fandoavam-bola."
      blocks={[
        { heading: "Mahazo laharam-pahamehana ve ny famandrihana ?", paragraphs: ["Tsia. Ny filaharana dia ara-potoana ho an'ny rehetra. Ny famandrihana dia mandoa ny serivisy nomerika ihany."] },
        { heading: "Afaka mamandrika mihoatra ny iray ve aho ?", paragraphs: ["Tsia. Misy famandrihana mavitrika iray ihany isaky ny mpampiasa. Rehefa vita na foanana ilay izy dia afaka mamandrika hafa ianao."] },
        { heading: "Azo antoka ve ny laharako ?", paragraphs: ["Ny laharana dia omen'ny rafitra amin'ny mpitantana, isaky ny toerana sy isan'andro. Tsy azo atao anaty navigateur izany."] },
        { heading: "Nahoana no mbola mila tonga eny an-toerana ?", paragraphs: ["Ny famandrihana dia mitahiry toerana ao amin'ny filaharana, fa tsy manome rano. Ny mpitantana no tsy maintsy manamarina ny fahatongavana ara-batana."] },
        { heading: "Firy ny siny azo ?", paragraphs: ["Miankina amin'ny fetran'ny toerana fakana rano izany. Mitovy ho an'ny mpampiasa rehetra, na namandrika na tonga mivantana."] },
        { heading: "Rahoviana no mavitrika ny famandrihana rehefa nandoa ?", paragraphs: ["Rehefa voamarina ny fandoavam-bola ataon'ny mpitantana ambony. Tsy misy fampahavitrihana mandeha ho azy raha tsy misy fanamarinana."] },
        { heading: "Inona no mitranga raha tsy tonga aho ?", paragraphs: ["Ny mpitantana dia afaka manamarika tsy tonga ary mirakitra antony. Azo arahina ao amin'ny tantaran'ny famandrihana izany."] },
      ]}
      aside={{ title: "Fitsipika fototra", items: ["Filaharana iray", "Laharana isan'andro", "Fahatongavana ara-batana", "Fandoavana voamarina"] }}
      cta={{ href: "/fifandraisana", label: "Mametraha fanontaniana" }}
    />
  );
}
