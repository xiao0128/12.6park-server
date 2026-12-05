"use client";

import { useEffect } from "react";
import { STATIC_PASS_KEY } from "@/lib/static";

/** 静态版没有服务端会话，用浏览器本地标记守门 */
export default function StaticGuard() {
  useEffect(() => {
    let ok = false;
    try {
      ok = localStorage.getItem(STATIC_PASS_KEY) === "1";
    } catch {}
    if (!ok) {
      const p = window.location.pathname;
      const i = p.indexOf("/park");
      window.location.replace((i >= 0 ? p.slice(0, i) : "") + "/");
    }
  }, []);
  return null;
}
