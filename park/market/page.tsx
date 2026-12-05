import MarketBoard from "@/components/MarketBoard";
import GuestUpload from "@/components/GuestUpload";
import ZoneHero from "@/components/ZoneHero";
import { getData } from "@/lib/store";
import { ZONES } from "@/lib/types";

export default async function MarketPage() {
  const data = await getData();
  const zone = ZONES.find((z) => z.id === "market")!;
  const checklist = [...data.checklist].sort((a, b) => a.order - b.order);
  const done = checklist.filter((x) => x.done).length;

  return (
    <>
      <ZoneHero
        zone={zone}
        stat={`${done} / ${checklist.length} 已盖章`}
        note={data.config.zone_notes?.[zone.id]}
      />
      <div className="zone-body wrap">
        <MarketBoard initial={checklist} />
        <GuestUpload zone="market" title="你也可以放一张" hint="一百件小事之外的照片，也可以放进来。" />
      </div>
    </>
  );
}
