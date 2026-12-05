"use client";

import { useState } from "react";

export default function AdminLogin() {
  const [pw, setPw] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password: pw }),
      });
      const json = (await res.json()) as { ok: boolean; message?: string };
      if (!res.ok || !json.ok) {
        setMsg(json.message || "口令不正确");
        setLoading(false);
        return;
      }
      window.location.href = "/admin";
    } catch {
      setMsg("网络异常，请重试。");
      setLoading(false);
    }
  }

  return (
    <div className="admin-login">
      <form className="admin-login__card card" onSubmit={submit}>
        <span className="eyebrow">admin · 后台</span>
        <h1 className="brush admin-login__title">游乐园管理室</h1>
        <p className="admin-login__note">
          这里可以换照片、改文案、看留言。口令和访客门票是分开的。
        </p>
        <input
          type="password"
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          placeholder="管理口令"
          autoFocus
        />
        {msg ? <p className="admin-login__err">{msg}</p> : null}
        <button className="btn btn--ink" type="submit" disabled={loading}>
          {loading ? "验证中…" : "进入管理室"}
        </button>
        <a className="admin-login__back" href="/">
          ← 回到大门
        </a>
      </form>
    </div>
  );
}
