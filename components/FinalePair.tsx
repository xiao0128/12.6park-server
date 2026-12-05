"use client";

/**
 * 烟花广场 · 可拖动的互动气泡
 * ---------------------------------------------------------------
 * - 两个角色直接浮在夜空中（没有底板），可以按住拖动位置
 * - 点右下角的"气泡"按钮，展开一圈互动选项，选一个就演给你看
 * - 角色形象始终使用设定图（public/illust/pig.png / bee.png），
 *   动画只改变位置、悬浮、旋转，不重绘角色本身
 */

import { useCallback, useEffect, useRef, useState } from "react";

type SceneId = "idle" | "ear" | "nose" | "blow" | "orbit" | "snuggle" | "hide";

type Scene = {
  id: SceneId;
  label: string;
  caption: string;
  hold: number;
};

const SCENES: Scene[] = [
  { id: "idle", label: "待着", caption: "它俩先在夜空里等着", hold: 6000 },
  { id: "ear", label: "停耳朵", caption: "小蜜蜂落在小猪耳朵上歇一会儿", hold: 6500 },
  { id: "nose", label: "落鼻尖", caption: "顺着鼻尖滑下来，停在最软的地方", hold: 6000 },
  { id: "blow", label: "吹口气", caption: "小猪轻轻吹一口气，把蜜蜂托起来", hold: 7000 },
  { id: "orbit", label: "绕圈飞", caption: "小蜜蜂绕着小猪，慢慢地飞一圈", hold: 9000 },
  { id: "snuggle", label: "依偎", caption: "小猪躺下来，蜜蜂落在它身上", hold: 8000 },
  { id: "hide", label: "捉迷藏", caption: "躲到小猪身后，又从两边探出头", hold: 7600 },
];

/** 选项围成一圈，从正上方开始顺时针排 */
const RING_RADIUS = 88;
const RING_START = -90;

export default function FinalePair() {
  const [scene, setScene] = useState<SceneId>("idle");
  const [auto, setAuto] = useState(true);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [ringR, setRingR] = useState(RING_RADIUS);

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const beeRef = useRef<HTMLImageElement | null>(null);
  const rafRef = useRef<number>(0);
  const drag = useRef<{ dx: number; dy: number; moved: boolean } | null>(null);
  const petRef = useRef<HTMLElement | null>(null);

  const current = SCENES.find((s) => s.id === scene) ?? SCENES[0];

  /* 初始位置：没拖过就固定在左侧；拖过就还原上次的位置 */
  useEffect(() => {
    const clampPos = (p: { x: number; y: number }) => {
      const el = petRef.current;
      const w = el?.offsetWidth ?? 300;
      const h = el?.offsetHeight ?? 200;
      return {
        x: Math.min(Math.max(8, p.x), Math.max(8, window.innerWidth - w - 8)),
        y: Math.min(Math.max(70, p.y), Math.max(70, window.innerHeight - h - 12)),
      };
    };

    const defaultPos = () => {
      const el = petRef.current;
      const w = el?.offsetWidth ?? 300;
      const h = el?.offsetHeight ?? 200;
      const narrow = window.innerWidth < 640;
      return clampPos({ x: narrow ? 6 : 26, y: Math.round((window.innerHeight - h) / 2) });
    };

    const place = () => {
      setRingR(window.innerWidth < 640 ? 72 : RING_RADIUS);
      const saved = window.sessionStorage.getItem("pet-pos");
      if (saved) {
        try {
          setPos(clampPos(JSON.parse(saved) as { x: number; y: number }));
          return;
        } catch {
          /* 存的东西坏了就忽略 */
        }
      }
      setPos(defaultPos());
    };

    place();

    // 窗口尺寸变了：有记录就把它拉回可视区，没记录就回到左侧
    const onResize = () => {
      setRingR(window.innerWidth < 640 ? 72 : RING_RADIUS);
      setPos((p) => (p ? clampPos(p) : defaultPos()));
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
    // 只在挂载时跑一次：之后位置由拖动决定
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------------- 自动播放 ---------------- */
  useEffect(() => {
    if (!auto) return;
    timer.current = setTimeout(() => {
      const i = SCENES.findIndex((s) => s.id === scene);
      setScene(SCENES[(i + 1) % SCENES.length].id);
    }, current.hold);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [scene, auto, current.hold]);

  /* ---------------- 绕圈飞 ---------------- */
  useEffect(() => {
    const bee = beeRef.current;
    const stage = stageRef.current;
    if (!bee || !stage) return;

    if (scene !== "orbit") {
      bee.classList.remove("is-orbiting");
      bee.style.transform = "";
      cancelAnimationFrame(rafRef.current);
      return;
    }

    bee.classList.add("is-orbiting");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    const turn = reduce ? 26000 : 13000;

    const tick = (now: number) => {
      const rect = stage.getBoundingClientRect();
      const rx = rect.width * 0.24;
      const ry = rect.height * 0.15;
      const t = ((now - start) / turn) * Math.PI * 2;
      const x = Math.cos(t) * rx;
      const y = Math.sin(t) * ry;
      const tilt = Math.sin(t) * 8 - 4;
      bee.style.transform = `translate(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${y.toFixed(
        1,
      )}px)) scale(0.62) rotate(${tilt.toFixed(1)}deg)`;
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [scene]);

  /* ---------------- 拖动 ---------------- */
  const onPointerDown = (e: React.PointerEvent) => {
    const el = petRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    drag.current = { dx: e.clientX - rect.left, dy: e.clientY - rect.top, moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    const el = petRef.current;
    if (!d || !el) return;
    if (Math.abs(e.movementX) + Math.abs(e.movementY) > 0) d.moved = true;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    setPos({
      x: Math.min(Math.max(8, e.clientX - d.dx), window.innerWidth - w - 8),
      y: Math.min(Math.max(70, e.clientY - d.dy), window.innerHeight - h - 12),
    });
  };

  const onPointerUp = () => {
    if (drag.current) {
      // 记住这次拖到的位置，刷新后还在原地
      setPos((p) => {
        if (p) window.sessionStorage.setItem("pet-pos", JSON.stringify(p));
        return p;
      });
    }
    drag.current = null;
  };

  const pick = useCallback(
    (id: SceneId) => {
      setScene(id);
      setOpen(false);
      if (!auto) setAuto(true);
    },
    [auto],
  );

  /* 扇形坐标 */
  const total = SCENES.length + 1; // 再加一个"自动"开关
  const items = SCENES.map((s, i) => {
    const deg = RING_START + (360 / total) * i;
    const rad = (deg * Math.PI) / 180;
    return {
      scene: s,
      deg,
      x: Math.cos(rad) * ringR,
      y: Math.sin(rad) * ringR,
    };
  });

  const autoDeg = RING_START + (360 / total) * SCENES.length;
  const autoRad = (autoDeg * Math.PI) / 180;

  return (
    <aside
      ref={petRef}
      className={`pet ${open ? "is-open" : ""}`}
      style={pos ? { left: pos.x, top: pos.y } : { visibility: "hidden" }}
    >
      {/* 展开时点空白处收起 */}
      <span className="pet__scrim" onClick={() => setOpen(false)} aria-hidden />

      {/* 角色：直接浮在夜空上，按住可拖动 */}
      <div
        className="clay-stage pet__stage"
        data-scene={scene}
        ref={stageRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div className="cl-pig">
          <img className="cl-pig__breathe" src="/illust/pig.png" alt="小猪" draggable={false} />
        </div>

        <img className="cl-bee" ref={beeRef} src="/illust/bee.png" alt="小蜜蜂" draggable={false} />

        <span className="cl-puff" aria-hidden />
        <span className="cl-hearts" aria-hidden>
          <i />
          <i />
          <i />
        </span>

        <span className="pet__caption">{current.caption}</span>
      </div>

      {/* 展开的选项：一根细线拉到每个小气泡 */}
      <div className="pet__fan" aria-hidden={!open}>
        {items.map((it) => (
          <span
            key={`line-${it.scene.id}`}
            className="pet__spoke"
            style={{
              left: "calc(100% - 18px)",
              top: "calc(100% - 18px)",
              width: ringR,
              transform: `rotate(${it.deg}deg)`,
              opacity: open ? 0.5 : 0,
            }}
          />
        ))}

        {items.map((it) => (
          <button
            key={it.scene.id}
            className={`pet__opt ${scene === it.scene.id ? "is-active" : ""}`}
            style={{
              left: `calc(100% - 18px + ${it.x}px)`,
              top: `calc(100% - 18px + ${it.y}px)`,
              transform: `translate(-50%, -50%) scale(${open ? 1 : 0.3})`,
              opacity: open ? 1 : 0,
              pointerEvents: open ? "auto" : "none",
            }}
            tabIndex={open ? 0 : -1}
            onClick={() => pick(it.scene.id)}
          >
            {it.scene.label}
          </button>
        ))}

        <button
          className={`pet__auto ${auto ? "is-on" : ""}`}
          style={{
            left: `calc(100% - 18px + ${Math.cos(autoRad) * ringR}px)`,
            top: `calc(100% - 18px + ${Math.sin(autoRad) * ringR}px)`,
            transform: `translate(-50%, -50%) scale(${open ? 1 : 0.3})`,
            opacity: open ? 1 : 0,
            pointerEvents: open ? "auto" : "none",
          }}
          tabIndex={open ? 0 : -1}
          onClick={() => setAuto((v) => !v)}
        >
          {auto ? "自动" : "手动"}
        </button>
      </div>

      {/* 气泡开关 */}
      <button
        className={`pet__hub ${open ? "is-open" : ""}`}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? "收起互动" : "打开互动"}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden>
          <path
            d="M12 4c4.4 0 8 2.9 8 6.5S16.4 17 12 17c-.9 0-1.8-.1-2.6-.4L5 18l1.1-3.2C4.8 13.5 4 12.1 4 10.5 4 6.9 7.6 4 12 4z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </aside>
  );
}
