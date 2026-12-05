"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ZONES } from "@/lib/types";

type Stats = Record<string, string>;

/** 逛园顺序：摩天轮 → 过山车 → 旋转木马 → 甜品站 → 手作市集 → 许愿邮筒 → 抓娃娃机 → 烟花广场 */
const ORDER = [
  "ferris",
  "coaster",
  "carousel",
  "dessert",
  "market",
  "mailbox",
  "claw",
  "finale",
] as const;

const POS: Record<string, { x: number; y: number }> = {
  ferris: { x: 18, y: 25 },
  coaster: { x: 46, y: 17 },
  carousel: { x: 78, y: 26 },
  dessert: { x: 90, y: 53 },
  market: { x: 63, y: 77 },
  mailbox: { x: 38, y: 80 },
  claw: { x: 13, y: 57 },
  finale: { x: 46, y: 46 },
};

const W = 1200;
const H = 560;

/** 入口（与 .map-entry 的定位一致） */
const ENTRY = { x: 8, y: 17 };

/** 把一串点连成平滑曲线（Catmull-Rom 转三次贝塞尔） */
function smoothPath(points: { x: number; y: number }[], tension = 0.9) {
  if (points.length < 2) return "";
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] || points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || points[i + 1];
    const c1x = p1.x + ((p2.x - p0.x) / 6) * tension;
    const c1y = p1.y + ((p2.y - p0.y) / 6) * tension;
    const c2x = p2.x - ((p3.x - p1.x) / 6) * tension;
    const c2y = p2.y - ((p3.y - p1.y) / 6) * tension;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x} ${p2.y}`;
  }
  return d;
}

const ROUTE = smoothPath([
  { x: (ENTRY.x / 100) * W, y: (ENTRY.y / 100) * H },
  ...ORDER.map((id) => ({
    x: (POS[id].x / 100) * W,
    y: (POS[id].y / 100) * H,
  })),
]);

export default function PlazaMap({
  stats,
  guide,
  notes = {},
  roles = {},
}: {
  stats: Stats;
  guide: string;
  notes?: Record<string, string>;
  roles?: Record<string, string>;
}) {
  const pathRef = useRef<SVGPathElement | null>(null);
  const pigRef = useRef<HTMLImageElement | null>(null);
  const beeRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const path = pathRef.current;
    if (!path) return;
    const total = path.getTotalLength();
    let raf = 0;
    let last = performance.now();
    let p = 0.06;
    let dir = 1;

    const place = (el: HTMLImageElement | null, t: number, lift: number) => {
      if (!el) return;
      const clamped = Math.min(1, Math.max(0, t));
      const pt = path.getPointAtLength(clamped * total);
      el.style.left = `${(pt.x / W) * 100}%`;
      el.style.top = `${(pt.y / H) * 100 - lift}%`;
    };

    const tick = (now: number) => {
      const dt = Math.min(now - last, 64);
      last = now;

      p += dt * 0.000028 * dir;
      if (p >= 1) {
        p = 1;
        dir = -1;
      } else if (p <= 0) {
        p = 0;
        dir = 1;
      }

      place(pigRef.current, p, 3.2);
      place(beeRef.current, p + 0.014 * dir, 6);

      // 朝向前进方向
      const a = path.getPointAtLength(p * total);
      const b = path.getPointAtLength(
        Math.min(1, Math.max(0, p + 0.01 * dir)) * total,
      );
      const facing = (b.x - a.x) * dir >= 0 ? 1 : -1;
      if (pigRef.current) {
        pigRef.current.style.transform = `translate(-50%, -50%) scaleX(${facing})`;
      }
      if (beeRef.current) {
        beeRef.current.style.transform = `translate(-50%, -50%) scaleX(${facing})`;
      }

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const ordered = ORDER.map((id, i) => ({
    zone: ZONES.find((z) => z.id === id)!,
    no: i + 1,
    pos: POS[id],
  }));

  return (
    <>
      <div className="map-stage">
        <img
          className="map-stage__img"
          src="/illust/plaza-map.svg"
          alt="游乐园导览地图"
        />

        {/* 奶油小道 */}
        <svg
          className="map-route"
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          aria-hidden
        >
          <path d={ROUTE} className="map-route__shadow" />
          <path d={ROUTE} className="map-route__edge" />
          <path d={ROUTE} className="map-route__road" />
          <path d={ROUTE} className="map-route__dots" />
          <path ref={pathRef} d={ROUTE} className="map-route__hit" />
        </svg>

        {/* 入口 */}
        <div className="map-entry">
          <img src="/illust/entrance.svg" alt="" />
          <span>入口</span>
        </div>

        {/* 沿路走的小猪与蜜蜂 */}
        <img
          ref={pigRef}
          className="map-walker map-walker--pig"
          src="/illust/pig.png"
          alt=""
          aria-hidden
        />
        <img
          ref={beeRef}
          className="map-walker map-walker--bee"
          src="/illust/bee.png"
          alt=""
          aria-hidden
        />

        {/* 编号站点 */}
        {ordered.map(({ zone, no, pos }) => (
          <Link
            key={zone.id}
            href={zone.href}
            className={`map-stop map-stop--${zone.size}`}
            style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
          >
            <span className="map-stop__body">
              <span className="map-stop__no">{no}</span>
              <span
                className="map-stop__thumb"
                style={{ background: `${zone.accent}55` }}
              >
                <img src={zone.illust} alt="" />
              </span>
              <span className="map-stop__text">
                <span className="map-stop__name">{zone.name}</span>
                <span className="map-stop__role">{roles[zone.id] || zone.role}</span>
              </span>
            </span>
            {stats[zone.id] ? (
              <span className="map-stop__foot">{stats[zone.id]}</span>
            ) : null}
          </Link>
        ))}
      </div>

      {/* 窄屏：把地图改成一条从上往下的游览小径 */}
      <ol className="trail">
        <li className="trail__head">
          <span className="trail__gate">
            <img src="/illust/entrance.svg" alt="" />
          </span>
          <span className="trail__gatetext">
            <b>入口</b>
            <i>顺着小路往下走，一站一站逛</i>
          </span>
        </li>

        {ordered.map(({ zone, no }, i) => (
          <li
            key={zone.id}
            className={`trail__item ${i % 2 === 0 ? "is-left" : "is-right"}`}
          >
            {/* 连接上一站的小路 */}
            <span className="trail__link" aria-hidden>
              <svg viewBox="0 0 100 54" preserveAspectRatio="none">
                <path
                  d={
                    i % 2 === 0
                      ? "M68,0 C68,26 32,26 32,54"
                      : "M32,0 C32,26 68,26 68,54"
                  }
                  fill="none"
                  stroke="#ddb98d"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeDasharray="1 6"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            </span>

            <div className="trail__body">
              <Link href={zone.href} className="trail__card">
                <span className="trail__no">{no}</span>

                <span className="trail__thumb" style={{ background: `${zone.accent}66` }}>
                  <img src={zone.illust} alt="" />
                </span>

                <span className="trail__text">
                  <span className="trail__name">{zone.name}</span>
                  <span className="trail__role">{roles[zone.id] || zone.role}</span>
                </span>
              </Link>

            </div>

            {/* 说明放在卡片外面：一行到底，可以比路牌长 */}
            <span className="trail__blurb">{notes[zone.id] || zone.blurb}</span>

            {stats[zone.id] ? <span className="trail__stat">{stats[zone.id]}</span> : null}
          </li>
        ))}

        <li className="trail__end">
          <span className="trail__flag" />
          祝福在等你
        </li>
      </ol>
    </>
  );
}
