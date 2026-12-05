import CoasterCars from "@/components/CoasterCars";
import GuestUpload from "@/components/GuestUpload";
import CoasterRide from "@/components/CoasterRide";
import ZoneHero from "@/components/ZoneHero";
import { getData } from "@/lib/store";
import { isAdmin } from "@/lib/auth";
import { IS_STATIC } from "@/lib/static";
import { SEED_CABINS } from "@/lib/seed";
import { ZONES } from "@/lib/types";

export default async function CoasterPage() {
  const data = await getData();
  const admin = IS_STATIC ? false : await isAdmin();
  const zone = ZONES.find((z) => z.id === "coaster")!;
  const items = data.items
    .filter((i) => i.zone === "coaster" && i.status !== "draft")
    .sort((a, b) => a.order - b.order);

  const cabinNotes = data.config.cabin_notes || {};
  const cabins = SEED_CABINS.map((c) => ({
    id: c.id,
    name: c.name,
    year: c.year,
    note: cabinNotes[c.id] ?? c.note,
  }));


  // 时光车厢每一站用的照片（每年取前 3 张）
  const rideYears = cabins.map((c) => ({
    year: c.year,
    name: c.name,
    note: c.note,
    photos: items
      .filter((i) => i.sub_zone === c.id && i.type === "image")
      .sort((a, b) => a.order - b.order)
      .map((i) => ({ url: i.url, thumb: i.thumb_url || i.url, caption: i.caption || "" })),
  }));

  return (
    <>
      <ZoneHero zone={zone} note={data.config.zone_notes?.[zone.id]} stat={`${items.length} 张合照 · ${cabins.length} 节车厢`} />
      <div className="zone-body wrap">
        <CoasterRide years={rideYears} />

        <div id="coaster-gallery">
          <CoasterCars items={items} cabins={cabins} canEdit={admin} initialNotes={cabinNotes} />
<GuestUpload zone="coaster" title="补一张进车厢" hint="这一年的照片，你也可以补一张进来。" />
        </div>

      </div>
    </>
  );
}
