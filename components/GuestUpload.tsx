"use client";

import { useRef, useState } from "react";
import { IS_STATIC } from "@/lib/static";

/** 甜品站底部：访客也能上传一张自己的照片（需要服务器） */
export default function GuestUpload({
  zone = "dessert",
  title = "你也可以放一张进来",
  hint = "这里的东西都是互送的。你也可以塞一张进来，写一句话，他就会看到。",
}: {
  zone?: string;
  title?: string;
  hint?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [caption, setCaption] = useState("");
  const [done, setDone] = useState(0);
  const fileRef = useRef<HTMLInputElement | null>(null);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    setMsg("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("caption", caption);
      fd.append("zone", zone);
      const res = await fetch("/api/guest/upload", { method: "POST", body: fd });
      const json = (await res.json()) as { ok: boolean; message?: string };
      if (!res.ok || !json.ok) throw new Error(json.message || "上传失败");
      setDone((n) => n + 1);
      setCaption("");
      setMsg("放好啦，谢谢你～刷新一下就能看到。");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "上传失败，稍后再试");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="guest-upload">
      <div className="guest-upload__head">
        <h3>{title}</h3>
        <p>{hint}</p>
      </div>

      {IS_STATIC ? (
        <p className="guest-upload__offline">
          线上静态版没有服务器，暂时收不了图片。等把站点部署到服务器（或在本机打开）就能用。
        </p>
      ) : (
        <div className="guest-upload__body">
          <input
            className="guest-upload__cap"
            value={caption}
            maxLength={120}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="想写的话（可留空）"
          />
          <button
            className="btn btn--primary"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
          >
            {busy ? "上传中…" : "选一张照片"}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={onPick}
          />
          {msg ? <p className="guest-upload__msg">{msg}</p> : null}
          {done > 0 ? <p className="guest-upload__msg">已经收到 {done} 张啦。</p> : null}
        </div>
      )}
    </section>
  );
}
