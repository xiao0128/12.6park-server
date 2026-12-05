import { promises as fs } from "node:fs";
import path from "node:path";

export type UploadResult = { url: string; name: string; storage: "supabase" | "local" };

const BUCKET = process.env.SUPABASE_BUCKET || "uploads";

function supabaseReady() {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_KEY);
}

/**
 * 保存上传文件：
 * - 配了 Supabase -> 传到 Storage，返回公开 URL（Vercel 等无盘环境必须用这个）
 * - 没配 -> 写本机 data/uploads，返回 /api/uploads/xxx（本机开发用）
 */
export async function saveUpload(file: File, prefix = "u"): Promise<UploadResult> {
  const ext = path.extname(file.name || "").toLowerCase() || ".jpg";
  const name = `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}${ext}`;
  const buf = Buffer.from(await file.arrayBuffer());

  if (supabaseReady()) {
    const { getSupabase } = await import("./supabase");
    const sb = getSupabase();
    const { error } = await sb.storage.from(BUCKET).upload(name, buf, {
      contentType: file.type || "application/octet-stream",
      upsert: false,
    });
    if (error) throw new Error(`上传到 Supabase 失败：${error.message}`);
    const { data } = sb.storage.from(BUCKET).getPublicUrl(name);
    return { url: data.publicUrl, name, storage: "supabase" };
  }

  const dir = path.join(process.cwd(), "data", "uploads");
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, name), buf);
  return { url: `/api/uploads/${name}`, name, storage: "local" };
}
