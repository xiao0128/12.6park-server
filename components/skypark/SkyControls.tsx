"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type ControlTarget = "auto" | "pig" | "bee" | "both";

const TARGETS: { id: ControlTarget; label: string }[] = [
  { id: "auto", label: "自动逛" },
  { id: "pig", label: "小猪" },
  { id: "bee", label: "蜜蜂" },
  { id: "both", label: "一起" },
];

type Props = {
  onMode: (mode: ControlTarget) => void;
  onMove: (x: number, z: number) => void;
  onJump: () => void;
  onAction: (kind: "spin" | "dance") => void;
};

export default function SkyControls({ onMode, onMove, onJump, onAction }: Props) {
  const [target, setTarget] = useState<ControlTarget>("auto");
  const pressed = useRef<Set<string>>(new Set());

  const sync = useCallback(() => {
    const k = pressed.current;
    let x = 0;
    let z = 0;
    if (k.has("a") || k.has("arrowleft")) x -= 1;
    if (k.has("d") || k.has("arrowright")) x += 1;
    if (k.has("w") || k.has("arrowup")) z -= 1;
    if (k.has("s") || k.has("arrowdown")) z += 1;
    onMove(x, z);
  }, [onMove]);

  useEffect(() => {
    if (target === "auto") return;

    const down = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
        e.preventDefault();
      }
      if (key === " ") {
        onJump();
        return;
      }
      if (key === "q") {
        onAction("spin");
        return;
      }
      if (key === "e") {
        onAction("dance");
        return;
      }
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
        pressed.current.add(key);
        sync();
      }
    };

    const up = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      pressed.current.delete(key);
      sync();
    };

    const blur = () => {
      pressed.current.clear();
      onMove(0, 0);
    };

    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      pressed.current.clear();
      onMove(0, 0);
    };
  }, [target, onAction, onJump, onMove, sync]);

  function pick(next: ControlTarget) {
    setTarget(next);
    onMode(next);
    pressed.current.clear();
    onMove(0, 0);
  }

  // 长按方向键
  const hold = (getDir: () => [number, number]) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
      const [x, z] = getDir();
      onMove(x, z);
    },
    onPointerUp: () => onMove(0, 0),
    onPointerCancel: () => onMove(0, 0),
    onPointerLeave: () => onMove(0, 0),
  });

  const disabled = target === "auto";

  return (
    <div className={`pad ${disabled ? "is-auto" : ""}`}>
      <div className="pad__head">
        <span className="pad__title">操控</span>
        <span className="pad__sub">
          {disabled ? "想自己走？先选一个角色" : "WASD / 方向键移动"}
        </span>
      </div>

      <div className="pad__targets">
        {TARGETS.map((t) => (
          <button
            key={t.id}
            className={`pad__chip ${target === t.id ? "is-active" : ""}`}
            onClick={() => pick(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="pad__body">
        <div className="pad__dpad">
          <button className="pad__btn pad__btn--up" {...hold(() => [0, -1])} disabled={disabled} aria-label="向前">
            ▲
          </button>
          <button className="pad__btn pad__btn--left" {...hold(() => [-1, 0])} disabled={disabled} aria-label="向左">
            ◀
          </button>
          <button className="pad__btn pad__btn--jump" onClick={onJump} disabled={disabled} aria-label="跳">
            跳
          </button>
          <button className="pad__btn pad__btn--right" {...hold(() => [1, 0])} disabled={disabled} aria-label="向右">
            ▶
          </button>
          <button className="pad__btn pad__btn--down" {...hold(() => [0, 1])} disabled={disabled} aria-label="向后">
            ▼
          </button>
        </div>

        <div className="pad__acts">
          <button className="pad__act" onClick={() => onAction("spin")} disabled={disabled}>
            转圈
          </button>
          <button className="pad__act" onClick={() => onAction("dance")} disabled={disabled}>
            跳舞
          </button>
        </div>
      </div>

      <p className="pad__hint">空格跳 · Q 转圈 · E 跳舞 · 拖动画布转视角</p>
    </div>
  );
}
