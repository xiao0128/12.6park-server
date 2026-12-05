"use client";

import { useMemo, useState } from "react";
import type { GalleryItem } from "@/lib/types";
import Lightbox from "./Lightbox";

type Props = {
  items: GalleryItem[];
  pageSize?: number;
  variant?: "masonry" | "grid" | "strip";
  emptyText?: string;
  hideEnd?: boolean;
};

export default function PhotoWall({
  items,
  pageSize = 18,
  variant = "masonry",
  emptyText = "这里的回忆还在慢慢筹备中。",
  hideEnd = false,
}: Props) {
  const [visible, setVisible] = useState(pageSize);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [failed, setFailed] = useState<Record<string, boolean>>({});

  const shown = useMemo(() => items.slice(0, visible), [items, visible]);
  const hasMore = visible < items.length;

  if (!items.length) {
    return (
      <div className="empty-state">
        <img src="/illust/bee.png" alt="" />
        <p className="empty-state__title">还在筹备中</p>
        <p className="empty-state__text">{emptyText}</p>
      </div>
    );
  }

  return (
    <>
      <div className={`photo-wall photo-wall--${variant}`}>
        {shown.map((item, i) => (
          <button
            key={item.id}
            className="photo-card"
            onClick={() => setOpenIndex(i)}
            style={{ animationDelay: `${Math.min(i, 12) * 45}ms` }}
          >
            <span className="photo-card__frame">
              {failed[item.id] ? (
                <span className="photo-card__fail">
                  <img src="/illust/bee.png" alt="" />
                  <em>这张暂时打不开</em>
                </span>
              ) : item.motion_url ? (
                /* Live Photo：图片当封面，角标提示可以按住看实况 */
                <>
                  {/\.heic$|\.heif$/i.test(item.url) ? (
                    <video
                      className="photo-card__poster"
                      src={item.motion_url}
                      preload="metadata"
                      muted
                      playsInline
                      onError={() => setFailed((f) => ({ ...f, [item.id]: true }))}
                    />
                  ) : (
                    <img
                      src={item.thumb_url || item.url}
                      alt={item.caption || "实况照片"}
                      loading="lazy"
                      onError={() => setFailed((f) => ({ ...f, [item.id]: true }))}
                    />
                  )}
                  <span className="photo-card__live">LIVE</span>
                  <span className="photo-card__play" aria-hidden>
                    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
                      <path d="M9 6l10 6-10 6z" fill="currentColor" />
                    </svg>
                  </span>
                </>
              ) : item.type === "video" ? (
                <>
                  {item.poster ? (
                    <img
                      src={item.poster}
                      alt={item.caption || "视频"}
                      loading="lazy"
                      onError={() => setFailed((f) => ({ ...f, [item.id]: true }))}
                    />
                  ) : (
                    /* 没有封面时直接拿视频取第一帧，避免 <img> 指向 mp4 打不开 */
                    <video
                      className="photo-card__poster"
                      src={item.url}
                      preload="metadata"
                      muted
                      playsInline
                      onError={() => setFailed((f) => ({ ...f, [item.id]: true }))}
                    />
                  )}
                  <span className="photo-card__play" aria-hidden>
                    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
                      <path d="M9 6l10 6-10 6z" fill="currentColor" />
                    </svg>
                  </span>
                </>
              ) : (
                <img
                  src={item.thumb_url || item.url}
                  alt={item.caption || "回忆照片"}
                  loading="lazy"
                  onError={() => setFailed((f) => ({ ...f, [item.id]: true }))}
                />
              )}
            </span>
            <span className="photo-card__cap">
              {item.caption || "\u00a0"}
            </span>
            {item.year ? <span className="photo-card__year">{item.year}</span> : null}
          </button>
        ))}
      </div>

      {hasMore ? (
        <div className="photo-wall__more">
          <button className="btn btn--ghost" onClick={() => setVisible((v) => v + pageSize)}>
            再看一些回忆 · 还有 {items.length - visible} 张
          </button>
        </div>
      ) : hideEnd ? null : (
        <p className="photo-wall__end">— 到这里就是全部了 —</p>
      )}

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
