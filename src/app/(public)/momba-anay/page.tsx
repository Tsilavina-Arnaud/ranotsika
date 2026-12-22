import { ContentPage } from "@/components/layout/content-page";

export const metadata = { title: "Momba anay" };

export default function AboutPage() {
  return (
    <ContentPage
      title="Momba anay"
      description="RANOTSIKA dia sehatra nomerika malagasy natokana hanamorana ny fakana rano sy ny fitantanana ny filaharana."
      intro="Eny amin'ny toerana fakana rano maro, ny olona dia miandry ela alohan'ny hahazoana siny. RANOTSIKA dia mamorona filaharana tokana, azo arahina, ary mitovy ho an'ny rehetra."
      blocks={[
        {
          heading: "Ny olana voavahantsika",
          paragraphs: [
            "Ny fiandrasana lava eny amin'ny toerana fakana rano dia manakana ny mponina hanao ny asany andavanandro. Tsy misy fomba mazava ahafantarana ny anjaranao, ary sarotra amin'ny tompon'andraikitra ny mandamina ny olona tonga sy ireo efa namandrika.",
          ],
        },
        {
          heading: "Ny iraka",
          paragraphs: [
            "Mamandrika toerana mialoha. Fadio ny fiandrasana lava. Izany no fototry ny RANOTSIKA: mamela ny mponina hisafidy toerana sy hahazo laharana mialoha, sady manome ny mpitantana fitaovana mora ampiasaina.",
          ],
          bullets: [
            "Mamandrika lavitra avy amin'ny finday",
            "Filaharana iray ho an'ny olona tonga sy ireo namandrika",
            "Fampandrenesana rehefa manakaiky ny anjaranao",
            "Fijery mazava ho an'ny tompon'andraikitra sy ny mpitantana ambony",
          ],
        },
        {
          heading: "Ny fahitana",
          paragraphs: [
            "Any amin'ny toerana fakana rano rehetra, ny mponina dia afaka mahazo rano amin'ny filaharana ara-drariny, tsy mila miandry ela, ary mahafantatra mazava ny toerany.",
          ],
        },
        {
          heading: "Ny soatoavina",
          bullets: [
            "Ara-drariny: tsy misy laharam-pahamehana azo vidiana amin'ny filaharana.",
            "Mangarahara: hita ny laharana, ny sata ary ny fitsipika.",
            "Azo itokisana: ny mpitantana no manamarina ny fahatongavana ara-batana.",
            "Tsotra: mora ampiasaina na dia amin'ny finday tsotra aza.",
          ],
        },
        {
          heading: "Zava-dehibe tokony hazavaina",
          paragraphs: [
            "RANOTSIKA dia tsy mizara rano ary tsy tompon'ny toerana fakana rano. Ny sehatra dia mandrindra ny filaharana ihany. Ny famandrihana dia mandoa serivisy nomerika, fa tsy mividy rano ary tsy manome laharam-pahamehana.",
          ],
        },
      ]}
      aside={{ title: "Fampahalalana fototra", items: ["Anarana ofisialy: RANOTSIKA", "Slogan: Mora, Tsotra, Mahomby", "Fiteny: Malagasy", "Fari-potoana: Africa/Antananarivo"] }}
      cta={{ href: "/misoratra-anarana", label: "Hisoratra anarana" }}
    />
  );
}
