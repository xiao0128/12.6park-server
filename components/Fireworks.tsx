"use client";

/**
 * 烟花粒子系统
 * ---------------------------------------------------------------
 * 纯 Canvas 2D 绘制，不依赖任何库，可直接嵌到页面任意容器里。
 *
 * 行为：
 *   1. 火箭从底部随机位置升空，带拖尾
 *   2. 到顶点炸开，粒子沿四周散开
 *   3. 粒子受重力缓慢下落、逐渐熄灭
 *   4. 自动按舒适节奏连续放，不会刺眼闪烁
 *
 * 想调手感，改下面的 OPTIONS 即可。
 */

import { useEffect, useRef } from "react";

type FireworksOptions = {
  /** 自动发射间隔（毫秒），实际会在上下限之间随机 */
  spawnMin: number;
  spawnMax: number;
  /** 同时存在的火箭上限 */
  maxRockets: number;
  /** 爆炸粒子数范围 */
  particlesMin: number;
  particlesMax: number;
  /** 粒子寿命范围（毫秒） */
  lifeMin: number;
  lifeMax: number;
  /** 重力（像素 / 秒²） */
  gravity: number;
  /** 阻力，越大减速越快 */
  drag: number;
  /** 整体透明度 */
  alpha: number;
};

const OPTIONS: FireworksOptions = {
  spawnMin: 900,
  spawnMax: 2100,
  maxRockets: 3,
  particlesMin: 40,
  particlesMax: 66,
  lifeMin: 1400,
  lifeMax: 2300,
  gravity: 62,
  drag: 0.965,
  alpha: 0.92,
};

/** 柔和配色：粉、橙、黄、浅蓝、紫、薄荷 */
const PALETTE = [
  "#FFB3C7", // 粉
  "#FFC7A1", // 橙
  "#FFE08A", // 黄
  "#A8D8F0", // 浅蓝
  "#C9B2EC", // 紫
  "#A8E6C3", // 薄荷
  "#FFF0E0", // 暖白
];

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
};

type Rocket = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  color: string;
  trail: { x: number; y: number }[];
};

function rand(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export default function Fireworks({
  burst = 0,
  className = "",
}: {
  /** 每次 +1 会立刻多放一簇（"再看一次烟花"用） */
  burst?: number;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const state = useRef({
    rockets: [] as Rocket[],
    particles: [] as Particle[],
    nextSpawn: 0,
    w: 0,
    h: 0,
    dpr: 1,
  });
  const burstRef = useRef(burst);

  useEffect(() => {
    burstRef.current = burst;
  }, [burst]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const s = state.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* ---------- 尺寸 ---------- */
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      s.dpr = 1; // 烟花是柔光，1 倍分辨率足够，省一大截填充开销
      s.w = rect.width;
      s.h = rect.height;
      canvas.width = Math.round(rect.width * s.dpr);
      canvas.height = Math.round(rect.height * s.dpr);
      ctx.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    /* ---------- 发射 ---------- */
    const launch = () => {
      if (s.rockets.length >= OPTIONS.maxRockets) return;
      const x = rand(s.w * 0.12, s.w * 0.88);
      const startY = s.h + 8;
      const peakY = rand(s.h * 0.12, s.h * 0.42);
      const dist = startY - peakY;
      const speed = rand(0.42, 0.62) * Math.sqrt(dist) * 12; // 让弹道时间接近
      s.rockets.push({
        x,
        y: startY,
        vx: rand(-12, 12),
        vy: -speed,
        targetY: peakY,
        color: pick(PALETTE),
        trail: [],
      });
    };

    /* ---------- 爆炸 ---------- */
    const explode = (x: number, y: number, baseColor: string) => {
      const count = Math.round(rand(OPTIONS.particlesMin, OPTIONS.particlesMax));
      // 主色 + 一点点邻近色，颜色更自然
      const colors = [baseColor, baseColor, pick(PALETTE)];
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + rand(-0.05, 0.05);
        const speed = rand(135, 420) * (0.65 + Math.random() * 0.6);
        const life = rand(OPTIONS.lifeMin, OPTIONS.lifeMax);
        s.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life,
          maxLife: life,
          color: pick(colors),
          size: rand(2.8, 5.6),
        });
      }
    };

    /* ---------- 主循环 ---------- */
    let raf = 0;
    let last = performance.now();

    const frame = (now: number) => {
      // 不在可视区（或页面隐藏、被隐藏）时直接跳过绘制，别空转烧 CPU
      if (canvas.offsetParent === null || document.hidden) {
        last = now;
        raf = requestAnimationFrame(frame);
        return;
      }
      const dt = Math.min(now - last, 48);
      last = now;
      const sec = dt / 1000;

      // 拖尾：不是盖黑，而是"擦掉"一点点上一帧，露出下面的夜空
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0, 0, 0, 0.14)";
      ctx.fillRect(0, 0, s.w, s.h);

      // 镜头光晕叠加
      ctx.globalCompositeOperation = "lighter";

      // 火箭
      if (reduce) {
        s.rockets.length = 0;
      } else {
        s.nextSpawn -= dt;
        if (s.nextSpawn <= 0) {
          launch();
          if (Math.random() < 0.28) setTimeout(launch, rand(160, 420));
          s.nextSpawn = rand(OPTIONS.spawnMin, OPTIONS.spawnMax);
        }
      }

      for (let i = s.rockets.length - 1; i >= 0; i--) {
        const r = s.rockets[i];
        r.vy += OPTIONS.gravity * 0.35 * sec;
        r.x += r.vx * sec;
        r.y += r.vy * sec;
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 9) r.trail.shift();

        // 拖尾
        for (let t = 0; t < r.trail.length; t++) {
          const p = r.trail[t];
          const a = (t / r.trail.length) * 0.55;
          ctx.fillStyle = withAlpha(r.color, a);
          ctx.beginPath();
          ctx.arc(p.x, p.y, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }

        // 弹头
        ctx.fillStyle = withAlpha(r.color, 0.95);
        ctx.beginPath();
        ctx.arc(r.x, r.y, 3.6, 0, Math.PI * 2);
        ctx.fill();

        if (r.vy >= -12 || r.y <= r.targetY) {
          explode(r.x, r.y, r.color);
          s.rockets.splice(i, 1);
        }
      }

      // 粒子
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const p = s.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          s.particles.splice(i, 1);
          continue;
        }
        p.vx *= OPTIONS.drag;
        p.vy = p.vy * OPTIONS.drag + OPTIONS.gravity * sec * 0.6;
        p.x += p.vx * sec;
        p.y += p.vy * sec;

        const t = p.life / p.maxLife;
        // 先亮后暗，尾部慢慢消失，不会有生硬的闪烁
        const a = Math.pow(t, 0.85) * OPTIONS.alpha;
        const glow = p.size * (0.55 + t * 0.75);

        ctx.fillStyle = withAlpha(p.color, a * 0.22);
        ctx.beginPath();
        ctx.arc(p.x, p.y, glow * 2.1, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = withAlpha(p.color, a);
        ctx.beginPath();
        ctx.arc(p.x, p.y, glow, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalCompositeOperation = "source-over";
      raf = requestAnimationFrame(frame);
    };

    /* 十六进制颜色加透明度 */
    function withAlpha(hex: string, a: number) {
      const n = parseInt(hex.slice(1), 16);
      const r = (n >> 16) & 255;
      const g = (n >> 8) & 255;
      const b = n & 255;
      return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, a))})`;
    }

    // 首帧清空（避免残留上一页的痕迹）
    ctx.clearRect(0, 0, s.w, s.h);
    s.nextSpawn = 500;
    raf = requestAnimationFrame(frame);

    // 页面切走时暂停，回来继续
    const onVisibility = () => {
      if (document.hidden) cancelAnimationFrame(raf);
      else {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  /* "再看一次烟花"：立刻补几发 */
  useEffect(() => {
    if (!burst) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const s = state.current;
    for (let i = 0; i < 3; i++) {
      setTimeout(() => {
        if (!s.w) return;
        const x = rand(s.w * 0.2, s.w * 0.8);
        const y = rand(s.h * 0.15, s.h * 0.4);
        s.particles.push(
          ...Array.from({ length: 70 }, () => {
            const angle = Math.random() * Math.PI * 2;
            const speed = rand(135, 430);
            const life = rand(OPTIONS.lifeMin, OPTIONS.lifeMax);
            return {
              x,
              y,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed,
              life,
              maxLife: life,
              color: pick(PALETTE),
              size: rand(2.8, 5.6),
            };
          }),
        );
      }, i * 220);
    }
  }, [burst]);

  return <canvas ref={canvasRef} className={`fireworks-canvas ${className}`} aria-hidden />;
}
