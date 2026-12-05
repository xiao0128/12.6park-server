"use client";

import { IS_STATIC } from "@/lib/static";

import { useMemo, useState } from "react";
import type { ChecklistItem } from "@/lib/types";

type Filter = "all" | "done" | "todo" | "story";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "全部" },
  { id: "done", label: "已盖章" },
  { id: "todo", label: "还没做" },
  { id: "story", label: "写过的" },
];

export default function MarketBoard({ initial }: { initial: ChecklistItem[] }) {
  const [list, setList] = useState(initial);
  const [filter, setFilter] = useState<Filter>("all");
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [justStamped, setJustStamped] = useState<string | null>(null);

  const doneCount = list.filter((x) => x.done).length;
  const storyCount = list.filter((x) => (x.memory_note || "").trim()).length;
  const percent = Math.round((doneCount / Math.max(list.length, 1)) * 100);

  const shown = useMemo(() => {
    if (filter === "done") return list.filter((x) => x.done);
    if (filter === "todo") return list.filter((x) => !x.done);
    if (filter === "story") return list.filter((x) => (x.memory_note || "").trim());
    return list;
  }, [list, filter]);

  function flash(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 2200);
  }

  async function toggle(item: ChecklistItem) {
    if (busy === item.id) return;
    const nextDone = !item.done;
    setBusy(item.id);
    setList((prev) =>
      prev.map((x) => (x.id === item.id ? { ...x, done: nextDone } : x)),
    );
    if (nextDone) {
      setJustStamped(item.id);
      setTimeout(() => setJustStamped(null), 900);
    }
    try {
      if (IS_STATIC) return; /* 静态版不写数据 */
  const res = await fetch("/api/checklist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: item.id, done: nextDone }),
      });
      if (!res.ok) throw new Error("fail");
    } catch {
      setList((prev) =>
        prev.map((x) => (x.id === item.id ? { ...x, done: item.done } : x)),
      );
      flash("没存上，等一下再试一次？");
    } finally {
      setBusy(null);
    }
  }

  async function saveNote(item: ChecklistItem) {
    const note = draft.trim().slice(0, 200);
    const previous = item.memory_note || "";
    setList((prev) =>
      prev.map((x) => (x.id === item.id ? { ...x, memory_note: note } : x)),
    );
    setEditing(null);
    try {
      if (IS_STATIC) return; /* 静态版不写数据 */
  const res = await fetch("/api/checklist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: item.id, note }),
      });
      if (!res.ok) throw new Error("fail");
      flash(note ? "已经记在你的那一栏了。" : "已清空。");
    } catch {
      setList((prev) =>
        prev.map((x) => (x.id === item.id ? { ...x, memory_note: previous } : x)),
      );
      flash("没存上，草稿还在，再试一次？");
    }
  }

  return (
    <div className="market-shell">
      <div className="market-progress">
        <div className="market-progress__left">
          <span className="market-progress__num brush">
            {doneCount}
            <em>/ {list.length}</em>
          </span>
          <span className="market-progress__label">件小事已经盖过章</span>
        </div>
        <div className="market-progress__bar">
          <span style={{ width: `${percent}%` }} />
          <i style={{ left: `${percent}%` }} />
        </div>
        <div className="market-progress__right">
          <span>{percent}%</span>
          <span className="market-progress__story">{storyCount} 条写下了回忆</span>
        </div>
      </div>

      <div className="market-filters">
        {FILTERS.map((f) => {
          const n =
            f.id === "all"
              ? list.length
              : f.id === "done"
                ? doneCount
                : f.id === "todo"
                  ? list.length - doneCount
                  : storyCount;
          return (
            <button
              key={f.id}
              className={`chip ${filter === f.id ? "is-active" : ""}`}
              onClick={() => setFilter(f.id)}
            >
              {f.label}
              <em>{n}</em>
            </button>
          );
        })}
      </div>

      <ul className="market-list">
        {shown.map((item, idx) => {
          const hasNote = Boolean((item.memory_note || "").trim());
          const isEditing = editing === item.id;
          return (
            <li
              key={item.id}
              className={`market-item ${item.done ? "is-done" : ""} ${
                justStamped === item.id ? "is-stamping" : ""
              }`}
              style={{ animationDelay: `${Math.min(idx, 14) * 26}ms` }}
            >
              <button
                className="market-item__check"
                onClick={() => toggle(item)}
                aria-pressed={item.done}
                aria-label={item.done ? "取消勾选" : "勾选这件小事"}
              >
                {item.done ? (
                  <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden>
                    <path
                      d="M4 10.5l4 4 8-9"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : null}
                <span className="market-item__stamp" aria-hidden>
                  章
                </span>
              </button>

              <div className="market-item__body">
                <p className="market-item__text">
                  <span className="market-item__no">
                    {String(item.order).padStart(3, "0")}
                  </span>
                  {item.text}
                </p>

                {hasNote && !isEditing ? (
                  <p className="market-item__note">{item.memory_note}</p>
                ) : null}

                {isEditing ? (
                  <div className="market-item__editor">
                    <textarea
                      value={draft}
                      maxLength={200}
                      rows={3}
                      placeholder="记一点那天的细节吧——天气、地点、谁先笑出声。"
                      onChange={(e) => setDraft(e.target.value)}
                      autoFocus
                    />
                    <div className="market-item__editorfoot">
                      <span>{draft.length} / 200</span>
                      <span className="market-item__editorbtns">
                        <button className="btn btn--ghost" onClick={() => setEditing(null)}>
                          算了
                        </button>
                        <button className="btn btn--primary" onClick={() => saveNote(item)}>
                          记下来
                        </button>
                      </span>
                    </div>
                  </div>
                ) : (
                  <button
                    className="market-item__edit"
                    onClick={() => {
                      setEditing(item.id);
                      setDraft(item.memory_note || "");
                    }}
                  >
                    {hasNote ? "改一改这段回忆" : "补一句回忆"}
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {!shown.length ? (
        <div className="empty-state empty-state--mini">
          <p className="empty-state__title">这一类还没有</p>
          <p className="empty-state__text">换一个筛选看看。</p>
        </div>
      ) : null}

      {toast ? <div className="toast">{toast}</div> : null}
    </div>
  );
}
