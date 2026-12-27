export const instant = false;

import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getDistricts, getPublicWaterPoints, getRegions } from "@/features/water-points/queries";
import { PageHeader } from "@/components/shared/page";
import { buttonStyles } from "@/components/ui/button";
import { WaterPointExplorer } from "@/components/water-points/water-point-explorer";

export default async function UserWaterPointsPage() {
  const session = await getSession();
  if (!session) redirect("/miditra");
  if (session.role !== "USER") redirect(session.role === "SUPER_ADMIN" ? "/admin" : "/mpitantana");
  if (session.mustChangePassword) redirect("/ovaina-tenimiafina");

  const [points, regions, districts] = await Promise.all([getPublicWaterPoints(), getRegions(), getDistricts()]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Toerana fakana rano"
        description="Jereo ny toerana misokatra, ny isan’ny olona miandry, ary ampiasao ny toeranao hahitana izay akaiky indrindra."
        actions={
          <Link href="/app/famandrihana-vaovao" className={buttonStyles()}>
            Hamandrika laharana
          </Link>
        }
      />

      <WaterPointExplorer points={points} regions={regions} districts={districts} detailBasePath="/app/toerana-rano" detailKey="id" />
    </div>
  );
}
