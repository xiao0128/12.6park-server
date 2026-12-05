"use client";

import { useMemo, useRef, useState, useEffect } from "react";
import type {
  ChecklistItem,
  GalleryItem,
  Letter,
  SiteConfig,
  SiteData,
  ZoneId,
} from "@/lib/types";
import { ZONES } from "@/lib/types";
import { SEED_CABINS } from "@/lib/seed";

type Tab = "config" | "plaza" | "media" | "checklist" | "letters" | "visits";

const TABS: { id: Tab; label: string }[] = [
  { id: "config", label: "站点与文案" },
  { id: "plaza", label: "广场与导航" },
  { id: "media", label: "照片素材" },
  { id: "checklist", label: "一百件小事" },
  { id: "letters", label: "留言" },
  { id: "visits", label: "访问记录" },
];

export default function AdminPanel({ data }: { data: SiteData }) {
  const [tab, setTab] = useState<Tab>("config");
  const [config, setConfig] = useState<SiteConfig>(data.config);
  const [items, setItems] = useState<GalleryItem[]>(data.items);
  const [checklist, setChecklist] = useState<ChecklistItem[]>(data.checklist);
  const lastSaved = useRef<string>(JSON.stringify(data.checklist));
  const [autoSavedAt, setAutoSavedAt] = useState<string>("");
  const [newCount, setNewCount] = useState(0);
  const [pulse, setPulse] = useState(false);
  const [letters, setLetters] = useState<Letter[]>(data.letters);
  const [toast, setToast] = useState("");
  const [saving, setSaving] = useState(false);
  const [zoneFilter, setZoneFilter] = useState<ZoneId | "all">("all");
  const [uploading, setUploading] = useState(false);
  const [musicUploading, setMusicUploading] = useState(false);
  const [batchOpen, setBatchOpen] = useState(false);
  const [batchText, setBatchText] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);
  const replaceRef = useRef<HTMLInputElement | null>(null);
  const musicRef = useRef<HTMLInputElement | null>(null);
  const replaceTarget = useRef<string | null>(null);

  const newFromHer = letters.filter((l) => l.direction === "from_her");
  const toHer = letters.filter((l) => l.direction === "to_her");

  /* 新增一封"你写给她"的信：条数不限，想加几封加几封 */
  function addLetter() {
    const now = new Date();
    const letter: Letter = {
      id: `l-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      direction: "to_her",
      content: "",
      author_label: "小蜜蜂",
      status: "submitted",
      notified: false,
      created_at: now.toISOString(),
    };
    setLetters((prev) => [letter, ...prev]);
  }

  const filteredItems = useMemo(() => {
    const list =
      zoneFilter === "all" ? items : items.filter((i) => i.zone === zoneFilter);
    return [...list].sort((a, b) => a.order - b.order);
  }, [items, zoneFilter]);

  function flash(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 2400);
  }


  /* 每 6 秒拉一次最新数据：新留言弹提示，信件实时同步 */
  useEffect(() => {
    let alive = true;
    let first = true;
    const known = new Set<string>(data.letters.map((l) => l.id));

    const tick = async () => {
      try {
        const res = await fetch("/api/admin/content", { cache: "no-store" });
        if (!res.ok) return;
        const json = (await res.json()) as {
          ok: boolean;
          data?: { letters: typeof data.letters; items: typeof data.items };
        };
        if (!alive || !json.ok || !json.data) return;

        /* 新增的访客上传：只追加，不覆盖已有编辑 */
        const fetchedItems = json.data.items || [];
        setItems((prev) => {
          if (fetchedItems.length <= prev.length) return prev;
          const have = new Set(prev.map((i) => i.id));
          const added = fetchedItems.filter((i) => !have.has(i.id));
          if (!added.length) return prev;
          flash(`有 ${added.length} 张新的访客上传，已放进「照片素材」`);
          return [...prev, ...added];
        });

        const incoming = json.data.letters.filter((l) => !known.has(l.id));
        if (incoming.length) {
          incoming.forEach((l) => known.add(l.id));
          setLetters(json.data.letters);
          const fromHer = incoming.filter((l) => l.direction === "from_her").length;
          if (!first) {
            setNewCount((n) => n + fromHer);
            setPulse(true);
            setTimeout(() => setPulse(false), 1600);
            flash(`收到 ${incoming.length} 条新内容，去「留言」看看`);
            if (
              typeof Notification !== "undefined" &&
              Notification.permission === "granted"
            ) {
              new Notification("游乐园：收到新留言", {
                body: String(incoming[0].content || "").slice(0, 40),
              });
            }
          }
        }
        first = false;
      } catch {
        /* 网络抖动忽略 */
      }
    };

    tick();
    const timer = setInterval(tick, 6000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* 清单改动后自动保存，掉线也不会丢 */
  useEffect(() => {
    const json = JSON.stringify(checklist);
    if (json === lastSaved.current) return;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/admin/content", {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ checklist }),
        });
        const json2 = (await res.json()) as { ok: boolean };
        if (res.ok && json2.ok) {
          lastSaved.current = json;
          localStorage.removeItem("park-checklist-draft");
          setAutoSavedAt(new Date().toLocaleTimeString("zh-CN", { hour12: false }));
        }
      } catch {
        /* 网络断了就留着草稿 */
      }
    }, 900);
    return () => clearTimeout(timer);
  }, [checklist]);

  /* 每次改动先写一份本地草稿，崩了还能捡回来 */
  useEffect(() => {
    if (JSON.stringify(checklist) === lastSaved.current) return;
    try {
      localStorage.setItem(
        "park-checklist-draft",
        JSON.stringify({ at: Date.now(), items: checklist }),
      );
    } catch {}
  }, [checklist]);

  /* 打开后台时，如果上次有没保存完的草稿就恢复 */
  useEffect(() => {
    try {
      const raw = localStorage.getItem("park-checklist-draft");
      if (!raw) return;
      const parsed = JSON.parse(raw) as { at: number; items: ChecklistItem[] };
      if (!Array.isArray(parsed.items) || parsed.items.length !== data.checklist.length) return;
      if (Date.now() - parsed.at > 7 * 864e5) return;
      if (JSON.stringify(parsed.items) === JSON.stringify(data.checklist)) {
        localStorage.removeItem("park-checklist-draft");
        return;
      }
      setChecklist(parsed.items);
      flash("已恢复上次没保存完的清单草稿，正在自动保存…");
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function save(patch: Record<string, unknown>) {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/content", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(patch),
      });
      const json = (await res.json()) as { ok: boolean; message?: string };
      if (!res.ok || !json.ok) throw new Error(json.message || "保存失败");
      flash("已保存，前台刷新即可看到。");
    } catch (e) {
      flash(e instanceof Error ? e.message : "保存失败");
    } finally {
      setSaving(false);
    }
  }

  type Uploaded = { url: string; type: "image" | "video" | "audio"; name: string };

  /** 一次可以传多个文件（视频也一样） */
  async function uploadFiles(files: File[]): Promise<Uploaded[]> {
    if (!files.length) return [];
    setUploading(true);
    try {
      const fd = new FormData();
      files.forEach((f) => fd.append("files", f));
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const json = (await res.json()) as {
        ok: boolean;
        files?: { url: string; type: "image" | "video" | "audio" }[];
        message?: string;
      };
      if (!res.ok || !json.ok || !json.files?.length) {
        throw new Error(json.message || "上传失败");
      }
      return json.files.map((f, i) => ({
        url: f.url,
        type: f.type,
        name: (json.files as { name?: string }[])[i]?.name || files[i]?.name || f.url,
      }));
    } finally {
      setUploading(false);
    }
  }

  /** 单个文件（音频、替换素材用） */
  async function upload(file: File) {
    const [one] = await uploadFiles([file]);
    if (!one) throw new Error("上传失败");
    return one;
  }

  async function onPickNew(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;
    try {
      const uploaded = await uploadFiles(files);
      /* Live Photo：同名的「图片 + 视频」自动配成一条，图片当封面，视频当实况 */
      const keyOf = (n: string) => n.replace(/\.[^.]+$/, "").toLowerCase();
      const groups = new Map<string, { still?: Uploaded; motion?: Uploaded }>();
      for (const u of uploaded) {
        if (u.type === "audio") continue;
        const slot = groups.get(keyOf(u.name)) || {};
        if (u.type === "video") slot.motion = u;
        else slot.still = u;
        groups.set(keyOf(u.name), slot);
      }

      const media: { url: string; type: "image" | "video"; motion?: string }[] = [];
      const used = new Set<Uploaded>();
      for (const slot of groups.values()) {
        if (slot.still && slot.motion) {
          media.push({ url: slot.still.url, type: "image", motion: slot.motion.url });
          used.add(slot.still);
          used.add(slot.motion);
        }
      }
      for (const u of uploaded) {
        if (u.type === "audio" || used.has(u)) continue;
        media.push({ url: u.url, type: u.type });
      }

      if (!media.length) {
        flash("选的都是音频，请用「站点与文案」里的上传音频入口。");
        return;
      }
      const base = Date.now();
      const added = media.map((m, i) => ({
        id: `n-${base}-${i}`,
        zone: (zoneFilter === "all" ? "ferris" : zoneFilter) as GalleryItem["zone"],
        type: m.type as GalleryItem["type"],
        url: m.url,
        thumb_url: m.url,
        motion_url: m.motion,
        caption: "",
        order: items.length + i,
        status: "published" as const,
      }));
      const next = [...items, ...added];
      setItems(next);
      // 传完直接存，省得忘了点保存、视频又没进前台
      await save({ items: next });
      const skipped = files.length - media.length;
      flash(
        `上传并保存了 ${media.length} 个素材${skipped ? `（跳过 ${skipped} 个音频）` : ""}，前台刷新就能看到。`,
      );
    } catch (err) {
      flash(err instanceof Error ? err.message : "上传失败");
    }
  }

  async function onPickMusic(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setMusicUploading(true);
    try {
      const { url } = await upload(file);
      setConfig((prev) => ({ ...prev, music_url: url }));
      flash("音频上传好了，记得点「保存站点设置」。");
    } catch (err) {
      flash(err instanceof Error ? err.message : "上传失败");
    } finally {
      setMusicUploading(false);
    }
  }

  async function onPickReplace(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    const id = replaceTarget.current;
    if (!file || !id) return;
    try {
      const { url, type } = await upload(file);
      const mediaType: "image" | "video" = type === "video" ? "video" : "image";
      setItems((prev) =>
        prev.map((it) =>
          it.id === id ? { ...it, url, thumb_url: url, type: mediaType } : it,
        ),
      );
      flash("已替换，别忘了点「保存素材」。");
    } catch (err) {
      flash(err instanceof Error ? err.message : "上传失败");
    }
  }

  function updateItem(id: string, patch: Partial<GalleryItem>) {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  }

  /** 批量导入：每行 `板块|分区|地址|描述|年份`，板块可写 id 或中文名 */
  function runBatch() {
    const lines = batchText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const added: GalleryItem[] = [];

    for (const line of lines) {
      const [zoneRaw = "", sub = "", url = "", caption = "", year = ""] = line
        .split("|")
        .map((s) => s.trim());
      const zone = ZONES.find((z) => z.id === zoneRaw || z.name === zoneRaw)?.id;
      if (!zone || !url) continue;
      const isVideo = /\.(mp4|webm|mov)(\?|$)/i.test(url);
      added.push({
        id: `b-${Date.now().toString(36)}-${added.length}`,
        zone,
        sub_zone: sub || undefined,
        type: isVideo ? "video" : "image",
        url,
        thumb_url: url,
        caption: caption || undefined,
        year: year || undefined,
        order: items.length + added.length,
        status: "published",
      });
    }

    if (!added.length) {
      flash("没解析出可用的行，检查一下格式和板块名。");
      return;
    }
    setItems((prev) => [...prev, ...added]);
    setBatchText("");
    freeze(`已添加 ${added.length} 条`);
  }

  function freeze(msg: string) {
    flash(`${msg}，记得点「保存素材」。`);
  }

  function removeItem(id: string) {
    setItems((prev) => prev.filter((it) => it.id !== id));
  }

  async function logout() {
    await fetch("/api/admin/login", { method: "DELETE" });
    window.location.href = "/";
  }

  return (
    <div className="admin">
      <header className="admin-bar">
        <div className="admin-bar__left">
          <span className="admin-bar__dot" />
          <strong>游乐园管理室 <em className="admin-ver">后台 v2 · 实时同步</em></strong>
          <span className="admin-bar__hint">改动会写进本机数据文件</span>
        </div>
        <div className="admin-bar__right">
          <a className="btn btn--ghost" href="/park">
            看前台
          </a>
          <button className="btn" onClick={logout}>
            退出
          </button>
        </div>
      </header>

      <nav className="admin-tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={`admin-tab ${tab === t.id ? "is-active" : ""} ${pulse && t.id === "letters" ? "is-pulse" : ""}`}
            onClick={() => {
              setTab(t.id);
              if (t.id === "letters") setNewCount(0);
            }}
          >
            {t.label}
            {t.id === "letters" && newFromHer.length ? (
              <em>{newFromHer.length}</em>
            ) : null}
          </button>
        ))}
      </nav>

      <main className="admin-main">
        {tab === "config" ? (
          <section className="admin-panel">
            <h2 className="admin-h2">站点与文案</h2>
            <p className="admin-note">
              这些字段直接决定前台显示的内容。修改后点保存。
            </p>
            <div className="admin-grid">
              <label>
                <span>她的昵称</span>
                <input
                  value={config.her_name}
                  onChange={(e) => setConfig({ ...config, her_name: e.target.value })}
                />
              </label>
              <label>
                <span>网站标题</span>
                <input
                  value={config.title}
                  onChange={(e) => setConfig({ ...config, title: e.target.value })}
                />
              </label>
              <label>
                <span>副标题</span>
                <input
                  value={config.subtitle}
                  onChange={(e) => setConfig({ ...config, subtitle: e.target.value })}
                />
              </label>
              <label>
                <span>生日日期</span>
                <input
                  value={config.birthday}
                  onChange={(e) => setConfig({ ...config, birthday: e.target.value })}
                />
              </label>
              <label className="admin-grid__wide">
                <span>大门欢迎语</span>
                <textarea
                  rows={2}
                  value={config.welcome_text}
                  onChange={(e) => setConfig({ ...config, welcome_text: e.target.value })}
                />
              </label>
              <label className="admin-grid__wide">
                <span>口令输入框上方的提示</span>
                <input
                  value={config.gate_hint}
                  onChange={(e) => setConfig({ ...config, gate_hint: e.target.value })}
                />
              </label>
              <label>
                <span>访客口令（留空不修改）</span>
                <input
                  value={config.password}
                  onChange={(e) => setConfig({ ...config, password: e.target.value })}
                  placeholder="当前口令已隐藏"
                />
              </label>
              <label>
                <span>管理口令（留空不修改）</span>
                <input
                  value={config.admin_password}
                  onChange={(e) => setConfig({ ...config, admin_password: e.target.value })}
                  placeholder="当前口令已隐藏"
                />
              </label>
              <label className="admin-grid__wide">
                <span>背景音乐（可留空；进门自动轻放，访客可点喇叭关掉）</span>
                <span className="admin-music">
                  <input
                    value={config.music_url}
                    onChange={(e) => setConfig({ ...config, music_url: e.target.value })}
                    placeholder="上传本地音频，或粘贴以 .mp3 结尾的直链"
                  />
                  <button
                    type="button"
                    className="mini-btn"
                    disabled={musicUploading}
                    onClick={() => musicRef.current?.click()}
                  >
                    {musicUploading ? "上传中…" : "上传音频"}
                  </button>
                  {config.music_url ? (
                    <button
                      type="button"
                      className="mini-btn mini-btn--danger"
                      onClick={() => setConfig({ ...config, music_url: "" })}
                    >
                      清空
                    </button>
                  ) : null}
                  <input
                    ref={musicRef}
                    type="file"
                    accept="audio/*,.mp3,.m4a,.aac,.ogg,.wav"
                    hidden
                    onChange={onPickMusic}
                  />
                </span>
                {config.music_url ? (
                  <audio className="admin-music__preview" src={config.music_url} controls preload="none" />
                ) : null}
              </label>
              <label>
                <span>祝福页标题</span>
                <input
                  value={config.bless_title}
                  onChange={(e) => setConfig({ ...config, bless_title: e.target.value })}
                />
              </label>
              <label className="admin-grid__wide">
                <span>终点祝福全文</span>
                <textarea
                  rows={12}
                  value={config.bless_text}
                  onChange={(e) => setConfig({ ...config, bless_text: e.target.value })}
                />
              </label>
              <label>
                <span>署名</span>
                <input
                  value={config.bless_signature}
                  onChange={(e) => setConfig({ ...config, bless_signature: e.target.value })}
                />
              </label>
            </div>
            <h3 className="admin-h3">过山车车厢说明</h3>
            <div className="admin-notes">
              {SEED_CABINS.map((c) => (
                <label key={c.id}>
                  <span>{c.year} 车厢</span>
                  <textarea
                    rows={2}
                    value={(config.cabin_notes || {})[c.id] ?? c.note}
                    placeholder={c.note}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        cabin_notes: {
                          ...(config.cabin_notes || {}),
                          [c.id]: e.target.value,
                        },
                      })
                    }
                  />
                </label>
              ))}
            </div>

            <div className="admin-actions">
              <button
                className="btn btn--ink"
                disabled={saving}
                onClick={() => save({ config })}
              >
                {saving ? "保存中…" : "保存站点设置"}
              </button>
              <span className="admin-actions__hint">
                广场标题、引导语、三步卡片、导航字、各馆副标题在「广场与导航」里改。
              </span>
            </div>
          </section>
        ) : null}

        {tab === "plaza" ? (
          <section className="admin-panel">
            <h2 className="admin-h2">广场与导航</h2>
            <p className="admin-note">
              这里改的都是中心广场和底部导航上出现的字。保存后前台刷新即可。
            </p>

            <div className="admin-grid">
              <label className="admin-grid__wide">
                <span>广场大标题</span>
                <input
                  value={config.plaza_title}
                  onChange={(e) => setConfig({ ...config, plaza_title: e.target.value })}
                />
              </label>
              <label>
                <span>标题中标红的那几个字</span>
                <input
                  value={config.plaza_title_highlight}
                  onChange={(e) =>
                    setConfig({ ...config, plaza_title_highlight: e.target.value })
                  }
                />
              </label>
              <label>
                <span>标题下面那行小字</span>
                <input
                  value={config.plaza_sub}
                  onChange={(e) => setConfig({ ...config, plaza_sub: e.target.value })}
                />
              </label>
              <label className="admin-grid__wide">
                <span>小蜜蜂的引导语（地图上方的气泡）</span>
                <textarea
                  rows={3}
                  value={config.plaza_guide}
                  onChange={(e) => setConfig({ ...config, plaza_guide: e.target.value })}
                />
              </label>
            </div>

            <h3 className="admin-h3">逛园三步卡片</h3>
            <div className="admin-steps">
              {[0, 1, 2].map((i) => {
                const step = config.plaza_steps?.[i] || { title: "", text: "" };
                const setStep = (patch: { title?: string; text?: string }) => {
                  const next = [...(config.plaza_steps || [])];
                  while (next.length < 3) next.push({ title: "", text: "" });
                  next[i] = { ...next[i], ...patch };
                  setConfig({ ...config, plaza_steps: next });
                };
                return (
                  <div className="admin-step" key={i}>
                    <span className="admin-step__no">0{i + 1}</span>
                    <input
                      value={step.title}
                      placeholder="卡片标题"
                      onChange={(e) => setStep({ title: e.target.value })}
                    />
                    <textarea
                      rows={2}
                      value={step.text}
                      placeholder="卡片正文"
                      onChange={(e) => setStep({ text: e.target.value })}
                    />
                  </div>
                );
              })}
            </div>

            <h3 className="admin-h3">底部导航的字（一个字最好看）</h3>
            <div className="admin-dock">
              {[
                { id: "home", name: "中心广场" },
                { id: "sky", name: "云上乐园 3D" },
                ...ZONES.map((z) => ({ id: z.id, name: z.name })),
              ].map((item) => (
                <label key={item.id}>
                  <input
                    maxLength={4}
                    value={(config.dock_labels || {})[item.id] || ""}
                    placeholder="场"
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        dock_labels: {
                          ...(config.dock_labels || {}),
                          [item.id]: e.target.value,
                        },
                      })
                    }
                  />
                  <span>{item.name}</span>
                </label>
              ))}
            </div>

            <h3 className="admin-h3">各场馆副标题（名称下面那行小字）</h3>
            <div className="admin-notes">
              {ZONES.map((z) => (
                <label key={z.id}>
                  <span>{z.name}</span>
                  <input
                    value={(config.zone_roles || {})[z.id] || ""}
                    placeholder={z.role}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        zone_roles: {
                          ...(config.zone_roles || {}),
                          [z.id]: e.target.value,
                        },
                      })
                    }
                  />
                </label>
              ))}
            </div>


            <h3 className="admin-h3">各场馆页头的一句话</h3>
            <div className="admin-notes">
              {ZONES.map((z) => (
                <label key={z.id}>
                  <span>{z.name}</span>
                  <textarea
                    rows={2}
                    value={(config.zone_notes || {})[z.id] || ""}
                    placeholder={z.blurb}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        zone_notes: {
                          ...(config.zone_notes || {}),
                          [z.id]: e.target.value,
                        },
                      })
                    }
                  />
                </label>
              ))}
            </div>

            <div className="admin-actions">
              <button
                className="btn btn--ink"
                disabled={saving}
                onClick={() => save({ config })}
              >
                {saving ? "保存中…" : "保存广场与导航"}
              </button>
            </div>
          </section>
        ) : null}

        {tab === "media" ? (
          <section className="admin-panel">
            <h2 className="admin-h2">照片素材</h2>
            <p className="admin-note">
              共 {items.length} 项。可以直接上传真实照片替换示例图，也可以按
              <code>板块|分区|地址|描述|年份</code> 批量导入。
            </p>

            <div className="admin-toolbar">
              <select
                value={zoneFilter}
                onChange={(e) => setZoneFilter(e.target.value as ZoneId | "all")}
              >
                <option value="all">全部板块</option>
                {ZONES.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name} · {z.role}
                  </option>
                ))}
              </select>
              <button
                className="btn btn--primary"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
              >
                {uploading ? "上传中…" : "上传照片 / 视频"}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*,video/*"
                multiple
                hidden
                onChange={onPickNew}
              />
              <input
                ref={replaceRef}
                type="file"
                accept="image/*,video/*"
                hidden
                onChange={onPickReplace}
              />
              <button
                className="btn btn--ghost"
                onClick={() => setBatchOpen((v) => !v)}
              >
                批量导入
              </button>
              <button className="btn btn--ink" disabled={saving} onClick={() => save({ items })}>
                {saving ? "保存中…" : "保存素材"}
              </button>
            </div>

            {batchOpen ? (
              <div className="admin-batch">
                <p className="admin-batch__hint">
                  每行一条，用竖线分隔：<code>板块|分区|地址|描述|年份</code>
                  <br />
                  板块可写 id（ferris / coaster / carousel / dessert / market / mailbox / finale）或中文名（摩天轮、过山车…）。
                  地址可以是本地路径（<code>/api/uploads/xxx.jpg</code>）或任意公网图片链接。
                  后四项可留空但竖线要保留。
                </p>
                <textarea
                  rows={5}
                  value={batchText}
                  placeholder={"甜品站|gift|/api/uploads/a.jpg|你送的杯子|2025\n手作市集||https://example.com/b.jpg|市集那天"}
                  onChange={(e) => setBatchText(e.target.value)}
                />
                <div className="admin-batch__foot">
                  <button className="btn btn--primary" onClick={runBatch}>
                    解析并添加
                  </button>
                  <button className="btn btn--ghost" onClick={() => setBatchText("")}>
                    清空
                  </button>
                </div>
              </div>
            ) : null}

            <div className="admin-media">
              {filteredItems.map((it) => (
                <div className="admin-media__row" key={it.id}>
                  <div className="admin-media__thumb">
                    {it.type === "video" ? (
                      <span className="admin-media__video">视频</span>
                    ) : (
                      <img src={it.thumb_url || it.url} alt="" loading="lazy" />
                    )}
                  </div>
                  <div className="admin-media__fields">
                    <div className="admin-media__top">
                      <select
                        value={it.zone}
                        onChange={(e) =>
                          updateItem(it.id, { zone: e.target.value as ZoneId })
                        }
                      >
                        {ZONES.map((z) => (
                          <option key={z.id} value={z.id}>
                            {z.name}
                          </option>
                        ))}
                      </select>
                      <input
                        className="admin-media__sub"
                        value={it.sub_zone || ""}
                        placeholder="分区 / 站点"
                        onChange={(e) => updateItem(it.id, { sub_zone: e.target.value })}
                      />
                      <input
                        className="admin-media__year"
                        value={it.year || ""}
                        placeholder="年份"
                        onChange={(e) => updateItem(it.id, { year: e.target.value })}
                      />
                    </div>
                    <input
                      className="admin-media__caption"
                      value={it.caption || ""}
                      placeholder="照片描述（可以留空）"
                      onChange={(e) => updateItem(it.id, { caption: e.target.value })}
                    />
                  </div>
                  <div className="admin-media__ops">
                    <button
                      className="mini-btn"
                      onClick={() => {
                        replaceTarget.current = it.id;
                        replaceRef.current?.click();
                      }}
                    >
                      换图
                    </button>
                    <button className="mini-btn mini-btn--danger" onClick={() => removeItem(it.id)}>
                      删除
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="admin-actions">
              <button className="btn btn--ink" disabled={saving} onClick={() => save({ items })}>
                {saving ? "保存中…" : "保存素材"}
              </button>
              <span className="admin-actions__hint">
                删除只会从前台移除，原图文件仍在你上传的位置。
              </span>
            </div>
          </section>
        ) : null}

        {tab === "checklist" ? (
          <section className="admin-panel">
            <h2 className="admin-h2">一百件小事</h2>
            <p className="admin-note">
              已盖章 {checklist.filter((x) => x.done).length} / {checklist.length}。
              可以直接改文案、勾选状态和回忆片段。
            </p>
            <div className="admin-checklist">
              {checklist.map((item, i) => (
                <div className="admin-check__row" key={item.id}>
                  <span className="admin-check__no">{String(item.order).padStart(3, "0")}</span>
                  <input
                    className="admin-check__text"
                    value={item.text}
                    onChange={(e) =>
                      setChecklist((prev) =>
                        prev.map((x, idx) =>
                          idx === i ? { ...x, text: e.target.value } : x,
                        ),
                      )
                    }
                  />
                  <label className="admin-check__done">
                    <input
                      type="checkbox"
                      checked={item.done}
                      onChange={(e) =>
                        setChecklist((prev) =>
                          prev.map((x, idx) =>
                            idx === i ? { ...x, done: e.target.checked } : x,
                          ),
                        )
                      }
                    />
                    盖章
                  </label>
                  <input
                    className="admin-check__note"
                    value={item.memory_note || ""}
                    placeholder="回忆片段"
                    onChange={(e) =>
                      setChecklist((prev) =>
                        prev.map((x, idx) =>
                          idx === i ? { ...x, memory_note: e.target.value } : x,
                        ),
                      )
                    }
                  />
                </div>
              ))}
            </div>
            <div className="admin-actions">
              <button
                className="btn btn--ink"
                disabled={saving}
                onClick={() => save({ checklist })}
              >
                {saving ? "保存中…" : "保存清单"}
              </button>
              <span className="admin-actions__hint">
                {autoSavedAt ? `已自动保存 ${autoSavedAt}` : "改完自动保存，不用手动点"}
              </span>
            </div>
          </section>
        ) : null}

        {tab === "letters" ? (
          <section className="admin-panel">
            <div className="admin-h2-row">
              <h2 className="admin-h2">留言</h2>
              <button
                className="mini-btn"
                onClick={async () => {
                  if (typeof Notification === "undefined") {
                    flash("这个浏览器不支持桌面提醒");
                    return;
                  }
                  const p2 = await Notification.requestPermission();
                  flash(p2 === "granted" ? "桌面提醒已开启，有新留言会弹窗" : "没有开启桌面提醒");
                }}
              >
                开启桌面提醒
              </button>
            </div>
            <p className="admin-note">
              她投进邮筒的信都会出现在这里。目前通知通道：
              {config.notify_channel === "backend_only" ? "仅后台可见" : config.notify_channel}。
            </p>

            <h3 className="admin-h3">她写给你的（{newFromHer.length}）</h3>
            {newFromHer.length ? (
              newFromHer.map((l) => (
                <article className="admin-letter" key={l.id}>
                  <header>
                    <span>{new Date(l.created_at).toLocaleString("zh-CN")}</span>
                    <span>{l.author_label || "未署名"}</span>
                    <button
                      className="mini-btn mini-btn--danger"
                      onClick={() => {
                        const next = letters.filter((x) => x.id !== l.id);
                        setLetters(next);
                        save({ letters: next });
                      }}
                    >
                      删除
                    </button>
                  </header>
                                    <textarea
                    className="admin-letter__edit"
                    rows={3}
                    value={l.content}
                    onChange={(e) =>
                      setLetters((prev) =>
                        prev.map((x) =>
                          x.id === l.id ? { ...x, content: e.target.value } : x,
                        ),
                      )
                    }
                  />
                </article>
              ))
            ) : (
              <p className="admin-empty">还没有新的来信。</p>
            )}

            <h3 className="admin-h3 admin-h3--row">
              <span>你写给她的（{toHer.length}）</span>
              <button type="button" className="mini-btn" onClick={addLetter}>
                ＋ 新增一封信
              </button>
            </h3>

            {toHer.length ? (
              toHer.map((l) => (
                <article className="admin-letter" key={l.id}>
                  <header>
                    <span>{new Date(l.created_at).toLocaleString("zh-CN")}</span>
                    <span>{l.author_label || "小蜜蜂"}</span>
                    <button
                      type="button"
                      className="mini-btn mini-btn--danger"
                      onClick={() => {
                        const next = letters.filter((x) => x.id !== l.id);
                        setLetters(next);
                        save({ letters: next });
                      }}
                    >
                      删除
                    </button>
                  </header>
                  <textarea
                    className="admin-letter__edit"
                    rows={3}
                    placeholder="写点什么吧…"
                    value={l.content}
                    onChange={(e) =>
                      setLetters((prev) =>
                        prev.map((x) =>
                          x.id === l.id ? { ...x, content: e.target.value } : x,
                        ),
                      )
                    }
                  />
                </article>
              ))
            ) : (
              <p className="admin-empty">
                邮筒里还没有信，点上面的「新增一封信」开始写。
              </p>
            )}

            <div className="admin-actions">
              <button
                className="btn btn--ink"
                disabled={saving}
                onClick={() => save({ letters })}
              >
                {saving ? "保存中…" : "保存留言"}
              </button>
              <span className="admin-actions__hint">
                改完记得保存；删除会立刻同步到后台。
              </span>
            </div>
          </section>
        ) : null}

        {tab === "visits" ? (
          <section className="admin-panel">
            <h2 className="admin-h2">访问记录</h2>
            <p className="admin-note">
              最近 {Math.min(data.visits.length, 200)} 条动作。用来确认她逛到了哪里。
            </p>
            <div className="admin-visits">
              {[...data.visits].reverse().slice(0, 200).map((v) => (
                <div className="admin-visit" key={v.id}>
                  <span className="admin-visit__kind">{v.kind}</span>
                  <span className="admin-visit__detail">{v.detail || "—"}</span>
                  <span className="admin-visit__at">
                    {new Date(v.at).toLocaleString("zh-CN")}
                  </span>
                </div>
              ))}
              {!data.visits.length ? <p className="admin-empty">还没有记录。</p> : null}
            </div>
          </section>
        ) : null}
      </main>

      {toast ? <div className="toast">{toast}</div> : null}
    </div>
  );
}
