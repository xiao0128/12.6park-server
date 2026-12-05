"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import SkyControls from "./SkyControls";
import { useEffect, useRef, useState } from "react";
import type { CloudParkScene as SceneType, LightMode } from "./CloudParkScene";

const MODES: { id: LightMode; label: string; icon: React.ReactNode }[] = [
  {
    id: "day",
    label: "白天",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
        <circle cx="12" cy="12" r="4.4" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <g stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6" />
        </g>
      </svg>
    ),
  },
  {
    id: "sunset",
    label: "黄昏",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
        <path d="M3.4 16.6h17.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M6.6 16.6a5.4 5.4 0 0 1 10.8 0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <g stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <path d="M12 4.2v2M4.9 8.3l1.4 1.4M19.1 8.3l-1.4 1.4" />
        </g>
        <path d="M6.6 19.8h10.8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" opacity="0.6" />
      </svg>
    ),
  },
  {
    id: "night",
    label: "夜晚",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
        <path
          d="M20 14.4A8.4 8.4 0 0 1 9.6 4a8.6 8.6 0 1 0 10.4 10.4z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
];

export default function SkyParkCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<SceneType | null>(null);
  const [mode, setMode] = useState<LightMode>("day");
  const [hover, setHover] = useState<string | null>(null);
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);

  useEffect(() => {
    let disposed = false;
    let scene: SceneType | null = null;

    (async () => {
      try {
        const mod = await import("./CloudParkScene");
        if (disposed || !canvasRef.current) return;
        scene = new mod.CloudParkScene(canvasRef.current);
        sceneRef.current = scene;
        (window as unknown as { __skyScene?: SceneType }).__skyScene = scene;
        // 用客户端路由跳转：整页不刷新，背景音乐才能一直放
        scene.setOnPick((href) => {
          router.push(href);
        });
        canvasRef.current.addEventListener("park-hover", (e) => {
          const detail = (e as CustomEvent<string | null>).detail;
          setHover(detail);
        });

        // 支持 ?mode=day|sunset|night 直接进入某个光照状态
        const param = new URLSearchParams(window.location.search).get("mode");
        if (param === "sunset" || param === "night" || param === "day") {
          setMode(param);
          scene.setMode(param, true);
        }

        setReady(true);
      } catch (err) {
        console.error(err);
        setFailed(true);
      }
    })();

    return () => {
      disposed = true;
      scene?.dispose();
      sceneRef.current = null;
    };
  }, []);

  function changeMode(next: LightMode) {
    setMode(next);
    sceneRef.current?.setMode(next);
  }

  return (
    <section className="sky-stage">
      <canvas ref={canvasRef} className="sky-canvas" aria-label="云上乐园三维场景" />

      {!ready && !failed ? (
        <div className="sky-loading">
          <span className="sky-loading__dot" />
          <p>正在把整座园子搬到云上……</p>
        </div>
      ) : null}

      {failed ? (
        <div className="sky-loading sky-loading--fail">
          <p>这台设备的浏览器暂时画不出 3D 场景。</p>
          <p className="sky-loading__sub">不影响逛园，可以直接去各场馆看看。</p>
          <Link className="btn btn--primary" href="/park">
            回中心广场
          </Link>
        </div>
      ) : null}

      <header className="sky-head">
        <div className="sky-head__left">
          <Link href="/park" className="sky-back">
            <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
              <path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            回中心广场
          </Link>
          <h1 className="sky-title brush">云上乐园</h1>
          <p className="sky-sub">整座园子的立体全景 · 拖动旋转，滚轮缩放</p>
        </div>

        <div className="sky-modes" role="group" aria-label="光照模式">
          {MODES.map((m) => (
            <button
              key={m.id}
              className={`sky-mode ${mode === m.id ? "is-active" : ""}`}
              onClick={() => changeMode(m.id)}
              aria-pressed={mode === m.id}
              title={m.label}
            >
              {m.icon}
              <span>{m.label}</span>
            </button>
          ))}
          <span className="sky-modes__sep" aria-hidden />
          <button
            className={`sky-mode sky-mode--icon ${autoRotate ? "is-active" : ""}`}
            onClick={() => {
              const next = !autoRotate;
              setAutoRotate(next);
              sceneRef.current?.setAutoRotate(next);
            }}
            title="自动环绕"
            aria-pressed={autoRotate}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
              <path
                d="M20 12a8 8 0 1 1-2.6-5.9M20 4.4V9h-4.6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </header>

      <SkyControls
        onMode={(m) => sceneRef.current?.setControlMode(m)}
        onMove={(x, z) => sceneRef.current?.setMoveInput(x, z)}
        onJump={() => sceneRef.current?.jumpCharacter()}
        onAction={(k) => sceneRef.current?.actCharacter(k)}
      />

      <footer className="sky-foot">
        <span className="sky-tip">
          <i className="sky-tip__dot" />
          点一下摩天轮 / 木马 / 过山车，直接进那个场馆
        </span>
        {hover ? <span className="sky-hover">{hover}</span> : null}
      </footer>
    </section>
  );
}
