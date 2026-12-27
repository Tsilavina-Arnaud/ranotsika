export const instant = false;

import { ContentPage } from "@/components/layout/content-page";

export const metadata = { title: "Politika ny tsiambaratelo" };

export default function PrivacyPage() {
  return (
    <ContentPage
      title="Politika ny tsiambaratelo"
      description="Ny angona manokana dia ampiasaina handaminana ny filaharana sy ny kaonty, tsy hamidy ary tsy haseho amin'ny mpanjifa hafa."
      blocks={[
        { heading: "Angona voaangona", bullets: ["Anarana feno sy laharan-telefaona", "Fokontany sy toerana voafaritra", "Famandrihana, laharana ary tantaran'ny filaharana", "Laharan’ny fandoavana sy daty voasoratra"] },
        { heading: "Fampiasana ny angona", paragraphs: ["Ampidirina ao amin'ny filaharana ny famandrihana, ampandrenesina ny mpampiasa rehefa manakaiky ny anjarany, ary hamarinina ny fandoavam-bola. Tsy ampiasaina amin'ny dokam-barotra ny angona."] },
        { heading: "Fisehoan'ny angona", paragraphs: ["Ny filaharana hitan'ny mponina dia ahitana laharana sy sata ihany. Tsy aseho ny anarana sy ny laharan-telefaon'ny mpanjifa hafa. Ny mpitantana dia mahita ny angon'ny mpanjifa ao amin'ny toerana tantanany ihany."] },
        { heading: "Fiarovana", bullets: ["Tenimiafina voahashy, tsy voatahiry amin'ny endrika mazava", "Fidirana araka ny andraikitra (RBAC)", "Firaketana ny hetsika ara-pitantanana", "Porofon'ny fandoavana voatahiry manokana"] },
        { heading: "Fitehirizana sy famafana", paragraphs: ["Tehirizina mandritra ny fotoana ilana ny serivisy ny angona. Ny mpampiasa dia afaka mangataka fanitsiana na famafana ny kaontiny amin'ny alalan'ny pejy Ny kaontiko na amin'ny fifandraisana amin'ny sehatra."] },
        { heading: "Ireo rafitra ivelany", paragraphs: ["Ny SMS, e-mail, Mobile Money ary fampandrenesana push dia miasa raha voapetraka ny fanalahidy ofisialy. Raha tsy izany, mijanona amin'ny fomba tanana ny rafitra; tsy misy angona alefa any amin'ny mpamatsy tsy voapetraka."] },
      ]}
      aside={{ title: "Zon'ny mpampiasa", items: ["Mahita sy manitsy ny angonao", "Mangataka famafana kaonty", "Misafidy fampandrenesana", "Mitatitra olana amin'ny fiarovana"] }}
    />
  );
}
