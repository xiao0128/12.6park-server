"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ZONES } from "@/lib/types";

const SHORT: Record<string, string> = {
  ferris: "轮",
  coaster: "车",
  carousel: "马",
  garden: "园",
  dessert: "甜",
  market: "集",
  mailbox: "信",
  finale: "烟",
};

export default function ZoneDock({
  labels = {},
}: {
  labels?: Record<string, string>;
}) {
  const pathname = usePathname();
  const label = (id: string) => labels[id] || SHORT[id] || "";
  // 终点广场是收尾的一屏、云上乐园是全屏 3D，都不放底部导航
  if (pathname === "/park/finale" || pathname === "/park/sky") return null;
  return (
    <nav className="zone-dock" aria-label="场馆快速导航">
      <Link
        href="/park"
        className={`zone-dock__item zone-dock__home ${
          pathname === "/park" ? "is-active" : ""
        }`}
        title="中心广场"
        aria-label="中心广场"
      >
        {label("home") || "场"}
      </Link>
      <Link
        href="/park/sky"
        className="zone-dock__item zone-dock__sky"
        title="云上乐园 · 3D 全景"
        aria-label="云上乐园 3D 全景"
      >
        {label("sky") || "云"}
      </Link>
      {ZONES.map((z) => (
        <Link
          key={z.id}
          href={z.href}
          className={`zone-dock__item ${pathname === z.href ? "is-active" : ""}`}
          title={`${z.name} · ${z.role}`}
          aria-label={`${z.name} ${z.role}`}
        >
          {label(z.id)}
        </Link>
      ))}
    </nav>
  );
}
