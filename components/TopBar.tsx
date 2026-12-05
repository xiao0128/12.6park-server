"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getMusic } from "@/lib/music";

export default function TopBar({
  title,
  herName,
  musicUrl,
}: {
  title: string;
  herName: string;
  musicUrl: string;
}) {
  const router = useRouter();
  const [playing, setPlaying] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  // 进门就有音乐：音量压到舒适值，浏览器若拦截则等第一次交互再起
  useEffect(() => {
    if (!musicUrl) return;
    const audio = getMusic(musicUrl);
    if (!audio) return;

    audio.volume = 0.28;
    let cancelled = false;

    // 已经在放（从别的页面切过来）：直接同步状态，不重新播
    if (!audio.paused) {
      setPlaying(true);
    }

    const start = () => {
      if (cancelled) return;
      audio
        .play()
        .then(() => setPlaying(true))
        .catch(() => {
          // 被自动播放策略拦下：等用户第一次触摸 / 按键再放
          const kick = () => {
            audio.volume = 0.28;
            audio.play().then(() => setPlaying(true)).catch(() => {});
            document.removeEventListener("pointerdown", kick);
            document.removeEventListener("keydown", kick);
          };
          document.addEventListener("pointerdown", kick, { once: true });
          document.addEventListener("keydown", kick, { once: true });
        });
    };

    // 稍等一拍，避免刚进页面就抢资源
    const t = setTimeout(start, 350);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [musicUrl]);

  function toggleMusic() {
    if (!musicUrl) {
      setToast("音乐还在准备中，先听听风声吧。");
      return;
    }
    const audio = getMusic(musicUrl);
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      audio
        .play()
        .then(() => setPlaying(true))
        .catch(() => {
          setToast(
            audio.error
              ? "这段音频打不开，检查一下地址是不是以 .mp3 结尾。"
              : "浏览器挡住了播放，再点一次试试。",
          );
        });
    }
  }

  async function leave() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <>
      <header className="topbar">
        <Link href="/park" className="topbar__brand">
          <span className="topbar__mark">
            <img src="/illust/favicon.svg" alt="" />
          </span>
          <span>
            <span className="topbar__title">{title}</span>
            <span className="topbar__sub">生日游园会 · welcome, {herName}</span>
          </span>
        </Link>

        <div className="topbar__actions">
          <button
            className="icon-btn"
            onClick={toggleMusic}
            aria-pressed={playing}
            title={musicUrl ? "背景音乐" : "背景音乐（待上传）"}
            aria-label="背景音乐开关"
          >
            {playing ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path d="M9 18V6l10-2v12" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                <circle cx="6.5" cy="18" r="2.6" stroke="currentColor" strokeWidth="1.7" />
                <circle cx="16.5" cy="16" r="2.6" stroke="currentColor" strokeWidth="1.7" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path d="M9 18V6l10-2v12" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                <circle cx="6.5" cy="18" r="2.6" stroke="currentColor" strokeWidth="1.7" />
                <circle cx="16.5" cy="16" r="2.6" stroke="currentColor" strokeWidth="1.7" />
                <path d="M3 3l18 18" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
              </svg>
            )}
          </button>

          <button className="icon-btn" onClick={leave} title="离园" aria-label="离园">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path
                d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 8l-4 4 4 4M6 12h9"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </header>

      {toast ? <div className="toast">{toast}</div> : null}
    </>
  );
}
