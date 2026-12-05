import CarouselRing from "@/components/CarouselRing";
import GuestUpload from "@/components/GuestUpload";
import ZoneHero from "@/components/ZoneHero";
import { getData } from "@/lib/store";
import { ZONES } from "@/lib/types";

export default async function CarouselPage() {
  const data = await getData();
  const zone = ZONES.find((z) => z.id === "carousel")!;
  const items = data.items
    .filter((i) => i.zone === "carousel" && i.status !== "draft")
    .sort((a, b) => a.order - b.order);

  return (
    <>
      <ZoneHero zone={zone} note={data.config.zone_notes?.[zone.id]} stat={`${items.length} 张糗照`} />
      <div className="zone-body wrap">
        <CarouselRing items={items} />
        <GuestUpload zone="carousel" title="你也可以放一张糗照" hint="笑到表情管理失败的那种，欢迎投稿。" />
      </div>
    </>
  );
}
