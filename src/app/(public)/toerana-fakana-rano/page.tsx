export const instant = false;

import { PageHeader } from "@/components/shared/page";
import { WaterPointExplorer } from "@/components/water-points/water-point-explorer";
import { getDistricts, getPublicWaterPoints, getRegions } from "@/features/water-points/queries";

export default async function WaterPointsPage() {
  const [points, regions, districts] = await Promise.all([
    getPublicWaterPoints(),
    getRegions(),
    getDistricts(),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <PageHeader
        title="Toerana fakana rano"
        description="Karohy ny toerana akaiky anao, jereo ny fisokafana sy ny filaharana anio. Tsy voatery ny fametrahana toerana."
      />
      <div className="mt-8">
        <WaterPointExplorer points={points} regions={regions} districts={districts} />
      </div>
    </div>
  );
}
