"use client";

import { useMemo, useState } from "react";
import type { GalleryItem } from "@/lib/types";
import PhotoWall from "./PhotoWall";

type Cabin = { id: string; name: string; year: string; note: string };

export default function CoasterCars({
  items,
  cabins,
  canEdit = false,
  initialNotes = {},
}: {
  items: GalleryItem[];
  cabins: Cabin[];
  /** 管理员才看得到「改说明」 */
  canEdit?: boolean;
  initialNotes?: Record<string, string>;
}) {
  const [active, setActive] = useState(cabins[0]?.id ?? "");
  const [notes, setNotes] = useState<Record<string, string>>(initialNotes);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);

  async function saveNote(id: string) {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/content", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          config: { cabin_notes: { ...initialNotes, ...notes, [id]: draft } },
        }),
      });
      const json = (await res.json()) as { ok: boolean; message?: string };
      if (!res.ok || !json.ok) throw new Error(json.message || "保存失败");
      setNotes((prev) => ({ ...prev, [id]: draft }));
      setEditing(null);
    } catch (e) {
      alert(e instanceof Error ? e.message : "保存失败");
    } finally {
      setSaving(false);
    }
  }
  const filtered = useMemo(
    () => items.filter((i) => i.sub_zone === active).sort((a, b) => a.order - b.order),
    [items, active],
  );
  const cabin = cabins.find((c) => c.id === active);

  return (
    <>
      <div className="coaster-track" role="tablist" aria-label="回忆车厢">
        {cabins.map((c, i) => {
          const n = items.filter((x) => x.sub_zone === c.id).length;
          return (
            <button
              key={c.id}
              role="tab"
              aria-selected={active === c.id}
              className={`coaster-car ${active === c.id ? "is-active" : ""}`}
              onClick={() => setActive(c.id)}
              style={{ ["--i" as string]: i }}
            >
              <span className="coaster-car__wheel" aria-hidden />
              <span className="coaster-car__body">
                <span className="coaster-car__year">{c.year}</span>
                <span className="coaster-car__name">{c.name}</span>
                <span className="coaster-car__count">{n} 张</span>
              </span>
            </button>
          );
        })}
      </div>

      {cabin ? (
        <div className="coaster-panel" key={cabin.id}>
          <div className="coaster-panel__head">
            <h2 className="zone-section__title">{cabin.name}</h2>
            {editing === cabin.id ? (
              <div className="coaster-note-edit">
                <textarea
                  className="coaster-note-edit__box"
                  rows={2}
                  value={draft}
                  autoFocus
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="写一句这一年的说明"
                />
                <div className="coaster-note-edit__actions">
                  <button className="mini-btn" disabled={saving} onClick={() => saveNote(cabin.id)}>
                    {saving ? "保存中…" : "保存"}
                  </button>
                  <button className="mini-btn" onClick={() => setEditing(null)}>
                    取消
                  </button>
                </div>
              </div>
            ) : (
              <p className="coaster-panel__note">
                {notes[cabin.id] ?? cabin.note}
                {canEdit ? (
                  <button
                    className="coaster-panel__edit"
                    onClick={() => {
                      setEditing(cabin.id);
                      setDraft(notes[cabin.id] ?? cabin.note);
                    }}
                  >
                    ✎ 改说明
                  </button>
                ) : null}
              </p>
            )}
          </div>
          <PhotoWall
            items={filtered}
            pageSize={15}
            emptyText="这一年的照片还在手机里躺着，我会慢慢搬过来。"
          />
        </div>
      ) : null}
    </>
  );
}
