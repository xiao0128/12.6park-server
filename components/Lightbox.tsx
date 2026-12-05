"use client";

import { useCallback, useEffect, useRef } from "react";
import type { GalleryItem } from "@/lib/types";

export default function Lightbox({
  items,
  index,
  onClose,
  onChange,
}: {
  items: GalleryItem[];
  index: number;
  onClose: () => void;
  onChange: (next: number) => void;
}) {
  const item = items[index];
  const touchX = useRef<number | null>(null);

  const prev = useCallback(() => {
    onChange((index - 1 + items.length) % items.length);
  }, [index, items.length, onChange]);

  const next = useCallback(() => {
    onChange((index + 1) % items.length);
  }, [index, items.length, onChange]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose, prev, next]);

  if (!item) return null;

  return (
    <div
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label="照片详情"
      onClick={onClose}
      onTouchStart={(e) => {
        touchX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 56) {
          if (dx > 0) prev();
          else next();
        }
        touchX.current = null;
      }}
    >
      <div className="lightbox__panel" onClick={(e) => e.stopPropagation()}>
        <button className="lightbox__close" onClick={onClose} aria-label="关闭">
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
            <path
              d="M3 3l10 10M13 3L3 13"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
          </svg>
        </button>

        <div className="lightbox__media">
          {item.motion_url ? (
            <video
              key={item.id}
              src={item.motion_url}
              poster={/\.heic$|\.heif$/i.test(item.url) ? undefined : item.url}
              controls
              autoPlay
              loop
              muted
              playsInline
              preload="metadata"
            />
          ) : item.type === "video" ? (
            <video
              key={item.id}
              src={item.url}
              poster={item.poster || undefined}
              controls
              autoPlay
              playsInline
              preload="metadata"
            />
          ) : (
            <img key={item.id} src={item.url} alt={item.caption || "回忆照片"} />
          )}
        </div>

        <div className="lightbox__side">
          <span className="lightbox__index">
            {String(index + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}
          </span>
          <p className="lightbox__caption">
            {item.caption || "这张没有写说明，但那天我记得。"}
          </p>
          

          <div className="lightbox__meta">
            <span>{item.year ? `${item.year} 年` : "游乐园收藏"}</span>
            <span className="lightbox__nav">
              <button className="btn btn--ghost" onClick={prev} aria-label="上一张">
                上一张
              </button>
              <button className="btn btn--primary" onClick={next} aria-label="下一张">
                下一张
              </button>
            </span>
          </div>
        </div>

        <button
          className="lightbox__arrow lightbox__arrow--prev"
          onClick={(e) => {
            e.stopPropagation();
            prev();
          }}
          aria-label="上一张"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
            <path
              d="M15 5l-7 7 7 7"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <button
          className="lightbox__arrow lightbox__arrow--next"
          onClick={(e) => {
            e.stopPropagation();
            next();
          }}
          aria-label="下一张"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
            <path
              d="M9 5l7 7-7 7"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}
