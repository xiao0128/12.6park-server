import ClawGame from "@/components/ClawGame";
import type { ClawPhoto } from "@/components/ClawGame";
import ZoneHero from "@/components/ZoneHero";
import { getData } from "@/lib/store";
import { ZONES } from "@/lib/types";

export default async function ClawPage() {
  const data = await getData();
  const zone = ZONES.find((z) => z.id === "claw")!;

  /* 全园的照片都能当奖品：从每个场馆里抽 */
  const photos: ClawPhoto[] = data.items
    .filter(
      (i) =>
        i.type === "image" &&
        i.status !== "draft" &&
        (i.caption || "").trim() &&
        /* 只用真实上传的照片（本地 /api/uploads/ 或 Supabase 存储），示例图 /demo/ 不参与 */
        /\/uploads\//.test(i.url || ""),
    )
    .map((i) => ({
      id: i.id,
      url: i.thumb_url || i.url,
      caption: (i.caption || "").trim(),
      zoneName: ZONES.find((z) => z.id === i.zone)?.name ?? "游乐园",
    }));

  return (
    <>
      <ZoneHero
        zone={zone}
        note={data.config.zone_notes?.[zone.id]}
        stat={`${photos.length} 张照片当奖品`}
      />
      <div className="zone-body wrap">
        <ClawGame photos={photos} />
      </div>
    </>
  );
}
