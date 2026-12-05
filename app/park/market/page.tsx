import MarketBoard from "@/components/MarketBoard";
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
      </div>
    </>
  );
}
