"use client";

import { IS_STATIC } from "@/lib/static";

import { useEffect, useState } from "react";
import type { Letter } from "@/lib/types";

export default function MailboxClient({
  letters,
  fromHer = [],
}: {
  letters: Letter[];
  fromHer?: Letter[];
}) {
  const [content, setContent] = useState("");
  const [name, setName] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [msg, setMsg] = useState("");
  const [sentText, setSentText] = useState("");
  const [openLetter, setOpenLetter] = useState<string | null>(
    letters[0]?.id ?? null,
  );

  useEffect(() => {
    try {
      const draft = localStorage.getItem("park_letter_draft");
      if (draft) setContent(draft);
      const who = localStorage.getItem("park_letter_name");
      if (who) setName(who);
    } catch {
      /* 忽略隐私模式下的存储异常 */
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("park_letter_draft", content);
      localStorage.setItem("park_letter_name", name);
    } catch {
      /* ignore */
    }
  }, [content, name]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (state === "sending") return;
    if (!content.trim()) {
      setMsg("空白的信也很有意义，但这次还是写两句吧。");
      return;
    }
    setState("sending");
    setMsg("");
    try {
      if (IS_STATIC) {
        /* 静态版没有服务器：先存在这台设备里，并让 TA 可以一键复制走 */
        try {
          const raw = localStorage.getItem("park_letters_local") || "[]";
          const list = JSON.parse(raw) as unknown[];
          list.unshift({
            id: `local-${Date.now()}`,
            content: content.trim(),
            name: name.trim(),
            at: new Date().toISOString(),
          });
          localStorage.setItem("park_letters_local", JSON.stringify(list.slice(0, 50)));
          localStorage.removeItem("park_letter_draft");
        } catch {
          /* ignore */
        }
        setSentText(content.trim());
        setState("sent");
        setContent("");
        return;
      }

      const res = await fetch("/api/letters", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ content, author_label: name }),
      });
      const json = (await res.json()) as { ok: boolean; message?: string };
      if (!res.ok || !json.ok) throw new Error(json.message || "投递失败");
      setState("sent");
      setContent("");
      try {
        localStorage.removeItem("park_letter_draft");
      } catch {
        /* ignore */
      }
    } catch (err) {
      setState("error");
      setMsg(err instanceof Error ? err.message : "投递失败，草稿还在，再试一次。");
    }
  }

  const dateOf = (iso: string) => {
    const d = new Date(iso);
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(
      d.getDate(),
    ).padStart(2, "0")}`;
  };

  return (
    <div className="mail-shell">
      <section className="mail-letters">
        <div className="zone-section__head">
          <h2 className="zone-section__title">放在邮筒里的信</h2>
          <span className="zone-section__note">{letters.length} 封 · 都是给你的</span>
        </div>

        <div className="mail-stack">
          {letters.map((l, i) => {
            const open = openLetter === l.id;
            return (
              <article
                key={l.id}
                className={`letter ${open ? "is-open" : ""}`}
                style={{ ["--i" as string]: i }}
              >
                <button
                  className="letter__head"
                  onClick={() => setOpenLetter(open ? null : l.id)}
                  aria-expanded={open}
                >
                  <span className="letter__left">
                    <span className="letter__date">{dateOf(l.created_at)}</span>
                    <span className="letter__preview">
                      {l.content.slice(0, 26)}
                      {l.content.length > 26 ? "…" : ""}
                    </span>
                  </span>
                  <span className="letter__seal seal seal--sm">信</span>
                </button>
                {open ? (
                  <div className="letter__body">
                    <p>{l.content}</p>
                    <span className="letter__sign">—— {l.author_label || "小蜜蜂"}</span>
                  </div>
                ) : null}
              </article>
            );
          })}
          {!letters.length ? (
            <div className="empty-state empty-state--mini">
              <p className="empty-state__title">邮筒空着</p>
              <p className="empty-state__text">等他写过信来，这里就会有东西。</p>
            </div>
          ) : null}
        </div>
      </section>

      {fromHer.length ? (
        <section className="mail-letters mail-letters--in">
          <div className="zone-section__head">
            <h2 className="zone-section__title">信箱里收到的新信</h2>
            <span className="zone-section__note">{fromHer.length} 封 · 大家写来的</span>
          </div>
          <div className="mail-stack">
            {fromHer.map((l, i) => (
              <article className="letter is-open" key={l.id} style={{ ["--i" as string]: i }}>
                <div className="letter__head" style={{ cursor: "default" }}>
                  <span className="letter__left">
                    <span className="letter__date">{dateOf(l.created_at)}</span>
                    <span className="letter__preview">
                      {l.author_label ? `${l.author_label} 写：` : "匿名写："}
                      {l.content.slice(0, 20)}
                      {l.content.length > 20 ? "…" : ""}
                    </span>
                  </span>
                </div>
                <div className="letter__body">
                  <p className="letter__text">{l.content}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      <section className="mail-form">
        <div className="mail-form__head">
          <h2 className="zone-section__title">写一封回去</h2>
          <p>
            想说什么都行，长一点短一点都行。投进去之后，小蜜蜂那边会收到提醒。
          </p>
        </div>

        {state === "sent" ? (
          <div className="mail-sent">
            <span className="seal">已寄</span>
            <h3>信已经写好了</h3>
            {IS_STATIC ? (
              <>
                <p>这封信已经存在这台设备里了。网页版没有服务器，想让他真的收到，点下面复制，发给他就好。</p>
                <div className="mail-form__done">
                  <button
                    className="btn btn--primary"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(sentText);
                        setMsg("已复制，去微信里发给他吧。");
                      } catch {
                        setMsg("复制失败，长按上面信的内容手动复制。");
                      }
                    }}
                  >
                    复制这封信
                  </button>
                  <button className="btn btn--ghost" onClick={() => setState("idle")}>
                    再写一封
                  </button>
                </div>
              </>
            ) : (
              <>
                <p>他打开手机的时候会看到。谢谢你愿意写。</p>
                <button className="btn btn--ghost" onClick={() => setState("idle")}>
                  再写一封
                </button>
              </>
            )}
          </div>
        ) : (
          <form className="mail-form__form" onSubmit={submit}>
            <label className="sr-only" htmlFor="letter-content">
              留言内容
            </label>
            <textarea
              id="letter-content"
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                if (state === "error") setState("idle");
              }}
              rows={7}
              maxLength={800}
              placeholder={"猪婷：\n\n今天我来逛了这座园子……"}
            />
            <div className="mail-form__row">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="署名（可留空）"
                maxLength={20}
              />
              <span className="mail-form__count">{content.length} / 800</span>
            </div>
            {msg ? <p className="mail-form__msg">{msg}</p> : null}
            <button
              className="btn btn--primary mail-form__submit"
              type="submit"
              disabled={state === "sending"}
            >
              {state === "sending" ? "投递中…" : "投进邮筒"}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
