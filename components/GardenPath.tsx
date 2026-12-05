"use client";

import { useState } from "react";
import type { GalleryItem } from "@/lib/types";
import PhotoWall from "./PhotoWall";

type Station = { id: string; name: string; note: string; year: string };

export default function GardenPath({
  items,
  stations,
}: {
  items: GalleryItem[];
  stations: Station[];
}) {
  const [open, setOpen] = useState<string | null>(stations[0]?.id ?? null);

  return (
    <div className="garden-shell">
      <div className="garden-pathline" aria-hidden />

      <ol className="garden-stations">
        {stations.map((s, i) => {
          const photos = items
            .filter((x) => x.sub_zone === s.id)
            .sort((a, b) => a.order - b.order);
          const isOpen = open === s.id;
          return (
            <li
              key={s.id}
              className={`garden-stop ${isOpen ? "is-open" : ""}`}
              style={{ ["--i" as string]: i }}
            >
              <button
                className="garden-stop__head"
                onClick={() => setOpen(isOpen ? null : s.id)}
                aria-expanded={isOpen}
              >
                <span className="garden-stop__badge">{String(i + 1).padStart(2, "0")}</span>
                <span className="garden-stop__text">
                  <span className="garden-stop__name">
                    {s.name}
                    <em>{s.year}</em>
                  </span>
                  <span className="garden-stop__note">{s.note}</span>
                </span>
                <span className="garden-stop__count">{photos.length} 张</span>
                <span className="garden-stop__chev" aria-hidden>
                  <svg width="16" height="16" viewBox="0 0 24 24">
                    <path
                      d="M6 9l6 6 6-6"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </button>

              {isOpen ? (
                <div className="garden-stop__photos">
                  {photos.length ? (
                    <PhotoWall items={photos} pageSize={8} variant="strip" hideEnd />
                  ) : (
                    <div className="empty-state empty-state--mini">
                      <p className="empty-state__title">这一站的照片还没到</p>
                      <p className="empty-state__text">先把这个地方记在小本子上。</p>
                    </div>
                  )}
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>

      <div className="garden-end">
        <span className="seal">同行</span>
        <p>
          从初中到现在，走散过很多次，但每次都又走回来了。
          <br />
          这一条路还没走完，下一站留着。
        </p>
      </div>
    </div>
  );
}
