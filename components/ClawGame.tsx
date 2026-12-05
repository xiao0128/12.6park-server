"use client";

/**
 * 抓娃娃机
 * ---------------------------------------------------------------
 * 真的能玩：左右移动爪子 → 下爪 → 抓取 → 提起来 → 送回取物口。
 * 抓空、滑落都会失败；抓到之后从全园照片里随机抽一张当奖品。
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { BLESSINGS } from "@/lib/blessings";

export type ClawPhoto = {
  id: string;
  url: string;
  caption: string;
  zoneName: string;
};

type Phase = "ready" | "down" | "lift" | "carry" | "drop" | "win" | "lose";

type DollKind = "pig" | "bee" | "bear" | "rabbit" | "star";

type Doll = {
  id: number;
  kind: DollKind;
  x: number; // 百分比
  y: number; // 底部堆叠顺序（px 偏移）
  rot: number;
  taken?: boolean;
};

const KINDS: DollKind[] = ["pig", "bee", "bear", "rabbit", "star"];

const START_DOLLS: Doll[] = [
  { id: 1, kind: "pig", x: 30, y: 0, rot: -6 },
  { id: 2, kind: "bee", x: 45, y: 6, rot: 4 },
  { id: 3, kind: "bear", x: 62, y: 0, rot: 7 },
  { id: 4, kind: "rabbit", x: 52, y: 18, rot: -3 },
  { id: 5, kind: "star", x: 38, y: 24, rot: 8 },
  { id: 6, kind: "pig", x: 70, y: 16, rot: -8 },
  { id: 7, kind: "bee", x: 22, y: 20, rot: 5 },
];

const TRY_LIMIT = 5;

function DollArt({ kind }: { kind: DollKind }) {
  if (kind === "pig")
    return (
      <svg viewBox="0 0 60 60" width="100%" height="100%">
        <circle cx="30" cy="34" r="20" fill="#FFC9C6" />
        <path d="M13 22c-4-6-2-11 3-11 4 0 6 4 7 8z" fill="#F7A9A4" />
        <path d="M47 22c4-6 2-11-3-11-4 0-6 4-7 8z" fill="#F7A9A4" />
        <circle cx="24" cy="32" r="3" fill="#3B2C28" />
        <circle cx="36" cy="32" r="3" fill="#3B2C28" />
        <ellipse cx="30" cy="41" rx="8" ry="6" fill="#F79C97" />
        <circle cx="27" cy="41" r="1.4" fill="#C97A75" />
        <circle cx="33" cy="41" r="1.4" fill="#C97A75" />
        <path d="M20 50c5 4 15 4 20 0" stroke="#8CCBE8" strokeWidth="6" fill="none" strokeLinecap="round" />
      </svg>
    );
  if (kind === "bee")
    return (
      <svg viewBox="0 0 60 60" width="100%" height="100%">
        <ellipse cx="17" cy="30" rx="11" ry="7" fill="#FFF" opacity="0.75" transform="rotate(-22 17 30)" />
        <ellipse cx="43" cy="30" rx="11" ry="7" fill="#FFF" opacity="0.75" transform="rotate(22 43 30)" />
        <ellipse cx="30" cy="38" rx="17" ry="15" fill="#FFD23F" />
        <path d="M15 34h30M16 44h28" stroke="#3A2E2A" strokeWidth="5" strokeLinecap="round" />
        <circle cx="30" cy="22" r="15" fill="#FFDB55" />
        <circle cx="25" cy="21" r="3.6" fill="#2E2320" />
        <circle cx="35" cy="21" r="3.6" fill="#2E2320" />
        <path d="M25 12c-1-5 1-8 4-8" stroke="#3A2E2A" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <path d="M35 12c2-4 5-6 8-6" stroke="#3A2E2A" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      </svg>
    );
  if (kind === "bear")
    return (
      <svg viewBox="0 0 60 60" width="100%" height="100%">
        <circle cx="30" cy="34" r="19" fill="#D9B08C" />
        <circle cx="17" cy="20" r="7" fill="#C89B79" />
        <circle cx="43" cy="20" r="7" fill="#C89B79" />
        <circle cx="24" cy="32" r="2.8" fill="#3B2C28" />
        <circle cx="36" cy="32" r="2.8" fill="#3B2C28" />
        <ellipse cx="30" cy="41" rx="7" ry="5.5" fill="#F0D8BF" />
        <circle cx="30" cy="39" r="1.8" fill="#5A4034" />
        <path d="M20 50c5 3 15 3 20 0" stroke="#8FD7B0" strokeWidth="5" fill="none" strokeLinecap="round" />
      </svg>
    );
  if (kind === "rabbit")
    return (
      <svg viewBox="0 0 60 60" width="100%" height="100%">
        <ellipse cx="23" cy="16" rx="5" ry="13" fill="#FFF3F6" />
        <ellipse cx="37" cy="16" rx="5" ry="13" fill="#FFF3F6" />
        <circle cx="30" cy="36" r="18" fill="#FFF7F9" />
        <circle cx="24" cy="34" r="2.8" fill="#3B2C28" />
        <circle cx="36" cy="34" r="2.8" fill="#3B2C28" />
        <ellipse cx="30" cy="42" rx="4.5" ry="3.6" fill="#FFC2CE" />
        <path d="M20 50c4 3 16 3 20 0" stroke="#C9B2EC" strokeWidth="5" fill="none" strokeLinecap="round" />
      </svg>
    );
  return (
    <svg viewBox="0 0 60 60" width="100%" height="100%">
      <path d="M30 10l6 13 14 2-10 10 3 14-13-7-13 7 3-14-10-10 14-2z" fill="#FFE08A" stroke="#EFC463" strokeWidth="2" />
      <circle cx="26" cy="32" r="2.2" fill="#B98A3E" />
      <circle cx="34" cy="32" r="2.2" fill="#B98A3E" />
      <path d="M26 38c2.6 2.6 5.4 2.6 8 0" stroke="#B98A3E" strokeWidth="1.8" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export default function ClawGame({ photos }: { photos: ClawPhoto[] }) {
  const [phase, setPhase] = useState<Phase>("ready");
  const [clawX, setClawX] = useState(50);
  const [depth, setDepth] = useState(0); // 0 = 顶部，1 = 到底
  const [dolls, setDolls] = useState<Doll[]>(START_DOLLS);
  const [held, setHeld] = useState<Doll | null>(null);
  const [tries, setTries] = useState(TRY_LIMIT);
  const [prize, setPrize] = useState<ClawPhoto | null>(null);
  const [blessing, setBlessing] = useState<string | null>(null);
  const [msg, setMsg] = useState("先左右移动爪子，对准一个娃娃再按「下爪」");

  const dir = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const busy = phase === "down" || phase === "lift" || phase === "carry" || phase === "drop";

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);

  useEffect(() => {
    return () => timers.current.forEach(clearTimeout);
  }, []);

  /* 按住方向键 / 按钮，爪子连续移动 */
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      if (dir.current !== 0 && !busy) {
        setClawX((x) => Math.min(92, Math.max(8, x + dir.current * 0.22)));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [busy]);

  useEffect(() => {
    const set = (v: number) => () => (dir.current = v);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a") dir.current = -1;
      if (e.key === "ArrowRight" || e.key === "d") dir.current = 1;
      if (e.key === " " || e.key === "ArrowDown") {
        e.preventDefault();
        drop();
      }
      if (["ArrowLeft", "ArrowRight", "ArrowDown", " "].includes(e.key)) e.preventDefault();
    };
    const offKey = (e: KeyboardEvent) => {
      if (["ArrowLeft", "ArrowRight", "a", "d"].includes(e.key)) dir.current = 0;
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", offKey);

    /* 手指一抬就走停：避免松开时没点中按钮导致爪子一直漂 */
    const stop = () => {
      dir.current = 0;
    };
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    window.addEventListener("blur", stop);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", offKey);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
      window.removeEventListener("blur", stop);
      void set;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  /* 下爪 */
  function drop() {
    if (phase !== "ready" || tries <= 0) return;
    /* 下爪那一刻的位置就是抓取位置：停住漂移，锁定目标 */
    const aim = clawX;
    dir.current = 0;
    setClawX(aim);
    setMsg("下爪中…");
    setPhase("down");
    setDepth(1);

    later(() => {
      // 抓到的判定：和爪子中心足够近
      const hit = dolls
        .filter((d) => !d.taken)
        .map((d) => ({ d, dist: Math.abs(d.x - aim) }))
        .filter((o) => o.dist <= 5)
        .sort((a, b) => a.dist - b.dist)[0];

      const luck = Math.random();
      if (!hit || luck < 0.18) {
        setMsg(hit ? "爪子滑了一下，没夹住…" : "抓空了，再对准一点");
        setPhase("lift");
        setDepth(0);
        later(() => finish(false), 950);
        return;
      }

      setHeld(hit.d);
      setDolls((prev) => prev.map((d) => (d.id === hit.d.id ? { ...d, taken: true } : d)));
      setPhase("lift");
      setDepth(0);

      later(() => {
        // 上升途中可能滑落
        if (Math.random() < 0.28) {
          setMsg("哎呀，半路掉回去了！");
          setHeld(null);
          setDolls((prev) =>
            prev.map((d) =>
              d.id === hit.d.id
                ? { ...d, taken: false, x: Math.min(88, Math.max(12, d.x + (Math.random() * 16 - 8))) }
                : d,
            ),
          );
          later(() => finish(false), 700);
          return;
        }
        setMsg("抓到了！正在送进取物口…");
        setPhase("carry");
        setClawX(14);
        later(() => {
          setPhase("drop");
          later(() => {
            setHeld(null);
            finish(true);
          }, 620);
        }, 900);
      }, 950);
    }, 950);
  }

  function finish(ok: boolean) {
    setTries((t) => t - 1);
    if (ok) {
      /* 一半概率抽照片，一半概率抽祝福 */
      if (Math.random() < 0.5 && photos.length) {
        setBlessing(null);
        setPrize(photos[Math.floor(Math.random() * photos.length)]);
        setMsg("抓到啦！这次奖品是一张照片 🎉");
      } else {
        setPrize(null);
        setBlessing(BLESSINGS[Math.floor(Math.random() * BLESSINGS.length)]);
        setMsg("抓到啦！这次抽到一句祝福 🎉");
      }
      setPhase("win");
    } else {
      setPhase("lose");
      setMsg((m) => m || "差一点点，再来一次吧");
    }
  }

  function reset(keepPrize = false) {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setPhase("ready");
    setClawX(50);
    setDepth(0);
    setHeld(null);
    setDolls(START_DOLLS.map((d) => ({ ...d, taken: false })));
    setTries(TRY_LIMIT);
    setMsg("先左右移动爪子，对准一个娃娃再按「下爪」");
    if (!keepPrize) { setPrize(null); setBlessing(null); }
  }

  const IS_STATIC_LINK = "/park/finale";

  const tired = tries <= 0 && (phase === "lose" || phase === "win");

  return (
    <div className="claw">
      <div className="claw__bar">
        <span className="claw__tries">
          剩余 <b>{Math.max(0, tries)}</b> 次
        </span>
        <span className="claw__msg">{msg}</span>
      </div>

      <div className="claw__cabinet">
        <div className="claw__glass">
          {/* 顶轨与爪子 */}
          <div className="claw__rail" />
          <div
            className={`claw__head ${held ? "is-holding" : ""}`}
            style={{ ["--x" as string]: `${clawX}%`, ["--depth" as string]: depth }}
          >
            <span className="claw__knob" />
            <span className={`claw__arms ${held ? "is-closed" : ""}`}>
              <i />
              <i />
              <i />
            </span>
            {held ? (
              <span className="claw__held">
                <DollArt kind={held.kind} />
              </span>
            ) : null}
          </div>

          {/* 娃娃堆 */}
          <div className="claw__floor">
            {dolls
              .filter((d) => !d.taken)
              .map((d) => (
                <span
                  key={d.id}
                  className="claw__doll"
                  style={{
                    ["--x" as string]: `${d.x}%`,
                    ["--y" as string]: `${d.y}px`,
                    ["--r" as string]: `${d.rot}deg`,
                  }}
                >
                  <DollArt kind={d.kind} />
                </span>
              ))}
          </div>

          <span className="claw__chute" aria-hidden />
        </div>

        <div className="claw__deck">
          <button
            className="claw__btn"
            onPointerDown={(e) => {
              e.preventDefault();
              dir.current = -1;
            }}
            onPointerUp={() => (dir.current = 0)}
            onPointerLeave={() => (dir.current = 0)}
            onPointerCancel={() => (dir.current = 0)}
            aria-label="左移"
          >
            ←
          </button>
          <button className="claw__go" onClick={drop} disabled={phase !== "ready" || tries <= 0}>
            下爪
          </button>
          <button
            className="claw__btn"
            onPointerDown={(e) => {
              e.preventDefault();
              dir.current = 1;
            }}
            onPointerUp={() => (dir.current = 0)}
            onPointerLeave={() => (dir.current = 0)}
            onPointerCancel={() => (dir.current = 0)}
            aria-label="右移"
          >
            →
          </button>
        </div>
      </div>

      <p className="claw__hint">键盘 ← → 移动，空格下爪</p>

      {/* 结果 */}
      {phase === "win" && blessing ? (
        <div className="claw__prize claw__prize--bless">
          <p className="claw__prize-kicker">祝福到手</p>
          <p className="claw__bless">{blessing}</p>
          <div className="claw__prize-actions">
            <button className="btn btn--primary" onClick={() => reset()}>
              再抓一次
            </button>
            <a className="btn btn--ghost" href={IS_STATIC_LINK}>
              去烟花广场
            </a>
          </div>
        </div>
      ) : null}

      {phase === "win" && prize ? (
        <div className="claw__prize">
          <p className="claw__prize-kicker">奖品到手</p>
          <figure className="claw__prize-photo">
            <img src={prize.url} alt={prize.caption} />
          </figure>
          <p className="claw__prize-cap">{prize.caption}</p>
          <span className="claw__prize-zone">来自 · {prize.zoneName}</span>
          <div className="claw__prize-actions">
            <button className="btn btn--primary" onClick={() => reset()}>
              再抓一次
            </button>
            <a className="btn btn--ghost" href="/park/ferris">
              去摩天轮看
            </a>
          </div>
        </div>
      ) : null}

      {phase === "lose" && tries > 0 ? (
        <p className="claw__retry">
          差一点点～
          <button onClick={() => setPhase("ready")}>再来一次</button>
        </p>
      ) : null}

      {tired && tries <= 0 ? (
        <p className="claw__retry">
          次数用完啦
          <button onClick={() => reset()}>重新开始</button>
        </p>
      ) : null}
    </div>
  );
}
