/**
 * 背景音乐单例
 * ---------------------------------------------------------------
 * 把 <audio> 放在 React 树里的话，路由一换（比如从云上乐园回到园区）
 * 元素会被重新创建，歌就从头开始。这里把它挂在模块上：
 * 全站只有这一个 Audio 对象，翻页面时播放不中断。
 */

let el: HTMLAudioElement | null = null;

export function getMusic(url: string): HTMLAudioElement | null {
  if (typeof window === "undefined" || !url) return null;

  if (!el) {
    el = new Audio();
    el.loop = true;
    el.preload = "auto";
    el.volume = 0.28;
    el.crossOrigin = "anonymous";
  }

  const abs = new URL(url, window.location.href).href;
  if (el.src !== abs) {
    el.src = abs;
    el.load();
  }
  // 方便调试/自测：
  (window as unknown as { __bgm?: HTMLAudioElement }).__bgm = el;
  return el;
}
