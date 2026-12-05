import FerrisWheel from "@/components/FerrisWheel";
import GuestUpload from "@/components/GuestUpload";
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
        <GuestUpload zone="ferris" title="你也可以放一张进来" hint="这里本来只收你的照片。你也可以塞一张进来，写一句话。" />
      </div>
    </>
  );
}
