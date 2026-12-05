import Link from "next/link";
import type { ZoneMeta } from "@/lib/types";

export default function ZoneHero({
  zone,
  stat,
  note,
}: {
  zone: ZoneMeta;
  stat?: string;
  note?: string;
}) {
  return (
    <section
      className="zone-hero"
      style={{ ["--accent" as string]: zone.accent }}
    >
      <div className="zone-hero__veil" aria-hidden />
      <div className="zone-hero__artwrap" aria-hidden>
        <img className="zone-hero__art" src={zone.heroIllust || zone.illust} alt="" />
      </div>
      <div className="zone-hero__inner">
        <Link href="/park" className="zone-hero__crumb">
          <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
            <path
              d="M10 3L5 8l5 5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          回中心广场
        </Link>
        <h1 className="zone-hero__title brush">
          {zone.name}
          <span className="zone-hero__role"> · {zone.role}</span>
        </h1>
        <div className="zone-hero__meta">
          {zone.tag ? <span className="tag">{zone.tag}</span> : null}
          {stat ? <span className="zone-hero__stat">{stat}</span> : null}
        </div>
        <p className="zone-hero__blurb">{note || zone.blurb}</p>
      </div>
    </section>
  );
}
