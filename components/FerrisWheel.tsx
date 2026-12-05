"use client";

import { useEffect, useRef, useState } from "react";
import type { GalleryItem } from "@/lib/types";
import Lightbox from "./Lightbox";
import PhotoWall from "./PhotoWall";

export default function FerrisWheel({ items }: { items: GalleryItem[] }) {
  const cabins = items.slice(0, 10);
  const wheelRef = useRef<HTMLDivElement | null>(null);
  const rotRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const [playing, setPlaying] = useState(true);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  useEffect(() => {
    const el = wheelRef.current;
    if (!el) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(now - last, 60);
      last = now;
      if (playing) {
        rotRef.current = (rotRef.current + dt * 0.006) % 360;
        el.style.setProperty("--rot", `${rotRef.current}deg`);
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [playing]);

  function nudge(step: number) {
    setPlaying(false);
    rotRef.current = Math.round(rotRef.current / 36) * 36 + step * 36;
    wheelRef.current?.style.setProperty("--rot", `${rotRef.current}deg`);
  }

  return (
    <>
      <div className="ferris-stage">
        <div className="ferris-wheel" ref={wheelRef} style={{ ["--rot" as string]: "0deg" }}>
          <div className="ferris-wheel__hub" aria-hidden>
            <img src="/illust/pig.png" alt="" />
          </div>
          <div className="ferris-wheel__ring" aria-hidden />
          <div className="ferris-wheel__ring ferris-wheel__ring--inner" aria-hidden />
          {Array.from({ length: 10 }, (_, i) => (
            <span
              key={`spoke-${i}`}
              className="ferris-wheel__spoke"
              style={{ ["--a" as string]: `${i * 36}deg` }}
              aria-hidden
            />
          ))}
          {cabins.map((item, i) => (
            <button
              key={item.id}
              className="ferris-cabin"
              style={{ ["--a" as string]: `${i * 36}deg` }}
              onClick={() => {
                setPlaying(false);
                setOpenIndex(i);
              }}
              title={item.caption || "打开这张照片"}
            >
              <span className="ferris-cabin__box">
                <img src={item.thumb_url || item.url} alt={item.caption || "她的照片"} loading="lazy" />
              </span>
            </button>
          ))}
        </div>

        <div className="ferris-side">
          <p className="ferris-side__hint">
            摩天轮在慢慢转。点任意一个座舱，可以把那张照片放大看。
          </p>
          <div className="ferris-side__controls">
            <button className="icon-btn" onClick={() => nudge(-1)} aria-label="倒转一格">
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
                <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button
              className="btn btn--primary ferris-side__play"
              onClick={() => setPlaying((p) => !p)}
            >
              {playing ? "让它停下来" : "让它继续转"}
            </button>
            <button className="icon-btn" onClick={() => nudge(1)} aria-label="正转一格">
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
                <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
          <div className="ferris-side__note">
            <span className="seal seal--sm">主角</span>
            <p>这一轮里，没有合照，也没有别人。全部都是你。</p>
          </div>
        </div>
      </div>

      <div className="zone-section">
        <div className="zone-section__head">
          <h2 className="zone-section__title">座舱里的人</h2>
          <span className="zone-section__note">共 {items.length} 张 · 点开看大图</span>
        </div>
        <PhotoWall items={items} pageSize={12} />
      </div>

      {openIndex !== null ? (
        <Lightbox
          items={items}
          index={openIndex}
          onChange={setOpenIndex}
          onClose={() => setOpenIndex(null)}
        />
      ) : null}
    </>
  );
}
