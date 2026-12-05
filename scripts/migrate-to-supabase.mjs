/**
 * 把本地 data/uploads 里的照片/视频/音乐上传到 Supabase Storage，
 * 并把 data/store.json 里所有 /api/uploads/xxx 换成 Supabase 的公开地址，
 * 最后把整份数据写进 Supabase 数据库（park_state）。
 *
 * 用法（在项目根目录）：
 *   set SUPABASE_URL=https://xxxx.supabase.co
 *   set SUPABASE_SERVICE_KEY=eyJ...
 *   node scripts/migrate-to-supabase.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const URL_BASE = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_KEY;
const BUCKET = process.env.SUPABASE_BUCKET || "uploads";

if (!URL_BASE || !KEY) {
  console.error("缺少环境变量 SUPABASE_URL / SUPABASE_SERVICE_KEY");
  process.exit(1);
}

const sb = createClient(URL_BASE, KEY, { auth: { persistSession: false } });

const STORE = path.join("data", "store.json");
const UPLOADS = path.join("data", "uploads");

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

function contentType(name) {
  const ext = path.extname(name).toLowerCase();
  return (
    {
      ".jpg": "image/jpeg",
      ".jpeg": "image/jpeg",
      ".png": "image/png",
      ".webp": "image/webp",
      ".gif": "image/gif",
      ".avif": "image/avif",
      ".heic": "image/heic",
      ".mp4": "video/mp4",
      ".webm": "video/webm",
      ".mov": "video/quicktime",
      ".mp3": "audio/mpeg",
      ".m4a": "audio/mp4",
      ".ogg": "audio/ogg",
      ".wav": "audio/wav",
    }[ext] || "application/octet-stream"
  );
}

async function main() {
  /* 1. 确保桶存在 */
  const { data: buckets } = await sb.storage.listBuckets();
  if (!buckets?.some((b) => b.name === BUCKET)) {
    const { error } = await sb.storage.createBucket(BUCKET, { public: true });
    if (error) console.warn("建桶失败（可能已存在）：", error.message);
  }

  /* 2. 上传文件 */
  const files = walk(UPLOADS);
  console.log(`准备上传 ${files.length} 个文件…`);
  const map = new Map();
  let ok = 0;
  for (const file of files) {
    const name = path.basename(file);
    const body = fs.readFileSync(file);
    const { error } = await sb.storage
      .from(BUCKET)
      .upload(name, body, { contentType: contentType(name), upsert: true });
    if (error) {
      console.error("上传失败", name, error.message);
      continue;
    }
    const { data } = sb.storage.from(BUCKET).getPublicUrl(name);
    map.set(`/api/uploads/${name}`, data.publicUrl);
    ok += 1;
    if (ok % 20 === 0) console.log(`  已上传 ${ok}/${files.length}`);
  }
  console.log(`完成：${ok} 个文件已上传`);

  /* 3. 改写数据 */
  if (!fs.existsSync(STORE)) {
    console.error("没有 data/store.json，跳过数据改写");
    return;
  }
  const raw = fs.readFileSync(STORE, "utf8");
  let data;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    console.error("store.json 解析失败", e.message);
    process.exit(1);
  }

  const swap = (v) => {
    if (typeof v === "string") return map.get(v) || v;
    if (Array.isArray(v)) return v.map(swap);
    if (v && typeof v === "object") {
      const o = {};
      for (const k of Object.keys(v)) o[k] = swap(v[k]);
      return o;
    }
    return v;
  };
  data = swap(data);

  /* 4. 写数据库 */
  const { error } = await sb.from("park_state").upsert({ id: "main", data });
  if (error) {
    console.error("写入数据库失败：", error.message);
    process.exit(1);
  }
  console.log("数据已写入 Supabase（park_state）");
  console.log("示例地址：", [...map.values()][0] || "（没有文件）");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
