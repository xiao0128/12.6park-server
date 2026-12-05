"use client";

import { useEffect, useRef, useState } from "react";
import type { GalleryItem } from "@/lib/types";
import Lightbox from "./Lightbox";
import PhotoWall from "./PhotoWall";

export default function CarouselRing({ items }: { items: GalleryItem[] }) {
  const ringItems = items.slice(0, 9);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const rot = useRef(0);
  const raf = useRef<number | null>(null);
  const [playing, setPlaying] = useState(true);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  useEffect(() => {
    const el = innerRef.current;
    if (!el) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(now - last, 60);
      last = now;
      if (playing) {
        rot.current = (rot.current + dt * 0.012) % 360;
        el.style.setProperty("--rot", `${rot.current}deg`);
      }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [playing]);

  return (
    <>
      <div className="carousel-stage">
        <div
          className="carousel3d"
          onMouseEnter={() => setPlaying(false)}
          onMouseLeave={() => setPlaying(true)}
        >
          <div
            className="carousel3d__inner"
            ref={innerRef}
            style={{ ["--rot" as string]: "0deg" }}
          >
            {ringItems.map((item, i) => (
              <button
                key={item.id}
                className="carousel3d__item"
                style={{
                  ["--a" as string]: `${(360 / ringItems.length) * i}deg`,
                  ["--n" as string]: ringItems.length,
                }}
                onClick={() => {
                  setPlaying(false);
                  setOpenIndex(i);
                }}
                title={item.caption || "打开"}
              >
                <img src={item.thumb_url || item.url} alt={item.caption || "搞笑照片"} loading="lazy" />
                <span className="carousel3d__shine" aria-hidden />
              </button>
            ))}
          </div>
        </div>

        <div className="carousel-side">
          <p className="carousel-side__hint">
            木马一直转，照片也跟着转。鼠标停一下，它就停下来等你。
          </p>
          <button className="btn btn--primary" onClick={() => setPlaying((p) => !p)}>
            {playing ? "停一会儿" : "继续转"}
          </button>
          <div className="carousel-side__note">
            <span className="seal seal--sm">糗照</span>
            <p>这些照片我一张都舍不得删，希望你今天看了也别生气。</p>
          </div>
        </div>
      </div>

      <div className="zone-section">
        <div className="zone-section__head">
          <h2 className="zone-section__title">笑到扶不住的那些</h2>
          <span className="zone-section__note">共 {items.length} 张</span>
        </div>
        <PhotoWall items={items} pageSize={12} variant="grid" />
      </div>

      {openIndex !== null ? (
        <Lightbox
          items={ringItems}
          index={openIndex}
          onChange={setOpenIndex}
          onClose={() => setOpenIndex(null)}
        />
      ) : null}
    </>
  );
}
