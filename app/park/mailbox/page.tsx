import MailboxClient from "@/components/MailboxClient";
import ZoneHero from "@/components/ZoneHero";
import { getData } from "@/lib/store";
import { ZONES } from "@/lib/types";
import type { Letter } from "@/lib/types";

export default async function MailboxPage() {
  const data = await getData();
  const zone = ZONES.find((z) => z.id === "mailbox")!;
  const toHer: Letter[] = data.letters
    .filter((l) => l.direction === "to_her")
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));

  /* 访客投进来的信，也摆到明面上 */
  const fromHer: Letter[] = data.letters
    .filter((l) => l.direction === "from_her")
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));

  return (
    <>
      <ZoneHero zone={zone} note={data.config.zone_notes?.[zone.id]} stat={`${toHer.length} 封给她的信`} />
      <div className="zone-body wrap">
        <MailboxClient letters={toHer} fromHer={fromHer} />
      </div>
    </>
  );
}
