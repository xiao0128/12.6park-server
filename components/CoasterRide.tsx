"use client";

/**
 * 过山车 · 时光车厢（第一人称视角）
 * ---------------------------------------------------------------
 * 视角参考真实过山车 POV：脚下是两条红轨 + 枕木，向远处收束到地平线，
 * 两侧是草地、树和湖面。车速由 CSS 动画控制，到站会停下来。
 *
 * 流程：
 *   询问 → 俯冲(2.6s) → 穿光门(0.9s) → 2019 站
 *   每一站停下，用户用左右箭头决定「回上一站 / 去下一站」
 */

import { useCallback, useEffect, useRef, useState } from "react";

export type RideYear = {
  year: string;
  name: string;
  note: string;
  photos: { url: string; thumb: string; caption: string }[];
};

type Stage = "ask" | "ride" | "station" | "done";

const RIDE_MS = 2600;
const PORTAL_MS = 900;
const HOP_MS = 900;

/* 轨道两侧的树，位置固定，避免每次渲染乱跳 */
const TREES = [
  { x: 6, s: 1.05, d: 0.1 },
  { x: 14, s: 0.7, d: 1.4 },
  { x: 23, s: 0.9, d: 2.2 },
  { x: 31, s: 0.6, d: 0.7 },
  { x: 69, s: 0.62, d: 1.9 },
  { x: 76, s: 0.88, d: 0.4 },
  { x: 85, s: 0.72, d: 2.6 },
  { x: 93, s: 1.02, d: 1.1 },
];

export default function CoasterRide({ years }: { years: RideYear[] }) {
  const [stage, setStage] = useState<Stage>("ask");
  const [zoom, setZoom] = useState<number | null>(null);
  const [idx, setIdx] = useState(0);
  const [moving, setMoving] = useState(false);
  const [portal, setPortal] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  /* 卸载时清掉所有定时器 */
  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  };

  /* 出发：俯冲 2.6s → 光门 0.9s → 第一站 */
  const go = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setIdx(0);
    setPortal(false);
    setStage("ride");
    later(() => setPortal(true), RIDE_MS);
    later(() => {
      setPortal(false);
      setStage("station");
    }, RIDE_MS + PORTAL_MS);
  }, []);

  const start = go;
  const replay = go;

  /* 换站：先"开一段"再停 */
  const hop = useCallback(
    (dir: -1 | 1) => {
      setMoving(true);
      later(() => {
        setIdx((i) => {
          const next = i + dir;
          if (next < 0) return 0;
          if (next > years.length - 1) {
            setStage("done");
            return years.length - 1;
          }
          return next;
        });
        setMoving(false);
      }, HOP_MS);
    },
    [years.length],
  );

  const current = years[idx];
  /* 换站时自动关掉放大图 */
  useEffect(() => {
    setZoom(null);
  }, [idx]);
  const atStart = idx === 0;
  const atEnd = idx === years.length - 1;

  return (
    <section
      className={`pov pov--${stage} ${moving ? "is-moving" : ""}`}
      aria-label="回忆车厢·第一人称时光旅行"
    >
      {/* ---------------- 远景 ---------------- */}
      <div className="pov__sky" aria-hidden />
      <div className="pov__sun" aria-hidden />
      <div className="pov__lake" aria-hidden />
      <div className="pov__hills pov__hills--far" aria-hidden />
      <div className="pov__hills pov__hills--near" aria-hidden />

      <div className="pov__trees" aria-hidden>
        {TREES.map((t, i) => (
          <span
            key={i}
            className="pov__tree"
            style={{
              left: `${t.x}%`,
              ["--s" as string]: t.s,
              ["--d" as string]: `${t.d}s`,
            }}
          />
        ))}
      </div>

      {/* ---------------- 轨道 ---------------- */}
      <div className="pov__track" aria-hidden>
        <div className="pov__ties" />
        <div className="pov__rails" />
        <div className="pov__shine" />
      </div>

      {/* ---------------- 车头 ---------------- */}
      <div className="pov__car" aria-hidden>
        <span className="pov__nose" />
        <span className="pov__bar pov__bar--l" />
        <span className="pov__bar pov__bar--r" />
        <img className="pov__pig" src="/illust/pig.png" alt="" draggable={false} />
        <img className="pov__bee" src="/illust/bee.png" alt="" draggable={false} />
      </div>

      {/* ---------------- 光门 ---------------- */}
      <div className={`pov__portal ${portal ? "is-on" : ""}`} aria-hidden />

      {/* ---------------- 出发前 ---------------- */}
      {stage === "ask" ? (
        <div className="pov__panel">
          <p className="pov__eyebrow">TIME TRAVEL · 时光车厢</p>
          <h2 className="pov__question">准备好开始我们的时光旅行了吗？</h2>
          <p className="pov__hint">坐稳，大概 3 秒到第一站。</p>
          <div className="pov__actions">
            <button className="pov__go" onClick={start}>
              出发
            </button>
            <a className="pov__later" href="#coaster-gallery">
              先看看照片
            </a>
          </div>
        </div>
      ) : null}

      {/* ---------------- 到站 ---------------- */}
      {stage === "station" && current ? (
        <div className="pov__station">
          <div className="pov__yearbox">
            <p className="pov__eyebrow">
              第 {idx + 1} 站 / {years.length}
            </p>
            <h2 className="pov__year">{current.year}</h2>
            <p className="pov__note">{current.note}</p>
          </div>

          <div className="pov__photos" key={current.year}>
            {current.photos.map((p, i) => (
              <button
                type="button"
                className="pov__photo"
                key={p.url + i}
                style={{ ["--i" as string]: i }}
                onClick={() => setZoom(i)}
                aria-label={p.caption || "放大看这张"}
              >
                <img src={p.thumb} alt={p.caption} loading="lazy" />
                <span className="pov__photo-cap">{p.caption}</span>
              </button>
            ))}
            {!current.photos.length ? <p className="pov__nophoto">这一站的照片还在路上</p> : null}
          </div>

          {zoom !== null && current.photos[zoom] ? (
            <div className="pov__zoom" role="dialog" aria-label="放大查看">
              <button className="pov__zoom-backdrop" onClick={() => setZoom(null)} aria-label="关闭" />
              <img className="pov__zoom-img" src={current.photos[zoom].url} alt={current.photos[zoom].caption} />
              <p className="pov__zoom-cap">{current.photos[zoom].caption}</p>
              <button
                className="pov__zoom-nav pov__zoom-nav--prev"
                onClick={() =>
                  setZoom((z) =>
                    z === null ? z : (z - 1 + current.photos.length) % current.photos.length,
                  )
                }
                aria-label="上一张"
              >
                ‹
              </button>
              <button
                className="pov__zoom-nav pov__zoom-nav--next"
                onClick={() => setZoom((z) => (z === null ? z : (z + 1) % current.photos.length))}
                aria-label="下一张"
              >
                ›
              </button>
              <span className="pov__zoom-count">
                {zoom + 1} / {current.photos.length}
              </span>
              <button className="pov__zoom-x" onClick={() => setZoom(null)} aria-label="关闭">
                ✕
              </button>
            </div>
          ) : null}

          {/* 左右箭头：回上一站 / 去下一站 */}
          <button
            className="pov__arrow pov__arrow--prev"
            onClick={() => hop(-1)}
            disabled={atStart || moving}
            aria-label="回到上一站"
          >
            <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden>
              <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <i>上一站</i>
          </button>

          <button
            className="pov__arrow pov__arrow--next"
            onClick={() => hop(1)}
            disabled={moving}
            aria-label={atEnd ? "结束旅程" : "去下一站"}
          >
            <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden>
              <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <i>{atEnd ? "到站了" : "下一站"}</i>
          </button>

          <div className="pov__dots" aria-hidden>
            {years.map((y, i) => (
              <span key={y.year} className={i === idx ? "is-on" : ""} />
            ))}
          </div>
        </div>
      ) : null}

      {/* ---------------- 终点 ---------------- */}
      {stage === "done" ? (
        <div className="pov__panel">
          <p className="pov__eyebrow">THE END · 回到现在</p>
          <h2 className="pov__question">八站都走完了</h2>
          <p className="pov__hint">照片都留在下面，想坐一次也随时可以。</p>
          <div className="pov__actions">
            <button className="pov__go" onClick={replay}>
              再坐一次
            </button>
            <a className="pov__later" href="#coaster-gallery">
              去看照片
            </a>
          </div>
        </div>
      ) : null}

      {stage === "station" ? (
        <button className="pov__skip" onClick={() => setStage("done")}>
          结束旅程
        </button>
      ) : null}
    </section>
  );
}
