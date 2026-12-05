import FerrisWheel from "@/components/FerrisWheel";
import ZoneHero from "@/components/ZoneHero";
import { getData } from "@/lib/store";
import { ZONES } from "@/lib/types";

export default async function FerrisPage() {
  const data = await getData();
  const zone = ZONES.find((z) => z.id === "ferris")!;
  const items = data.items
    .filter((i) => i.zone === "ferris" && i.status !== "draft")
    .sort((a, b) => a.order - b.order);

  return (
    <>
      <ZoneHero zone={zone} note={data.config.zone_notes?.[zone.id]} stat={`${items.length} 张照片`} />
      <div className="zone-body wrap">
        <FerrisWheel items={items} />
      </div>
    </>
  );
}
