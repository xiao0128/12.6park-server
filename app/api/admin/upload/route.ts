import { NextResponse } from "next/server";
import { promises as fs } from "node:fs";
import path from "node:path";
import { isAdmin } from "@/lib/auth";
import { saveUpload } from "@/lib/storage";

const MAX_IMAGE = 12 * 1024 * 1024;
const MAX_VIDEO = 200 * 1024 * 1024;
const MAX_AUDIO = 24 * 1024 * 1024;
/** 一次最多传多少个文件 */
const MAX_FILES = 20;

const EXT_OK = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".gif",
  ".avif",
  ".heic",
  ".heif",
  ".mp4",
  ".webm",
  ".mov",
  ".m4v",
  ".mp3",
  ".m4a",
  ".aac",
  ".ogg",
  ".wav",
]);

type UploadKind = "image" | "video" | "audio";

type Saved = {
  ok: true;
  url: string;
  type: UploadKind;
  size: number;
  name: string;
};

type Failed = { ok: false; name: string; message: string };

function kindOf(file: File): UploadKind {
  const byType = file.type || "";
  if (byType.startsWith("video")) return "video";
  if (byType.startsWith("audio")) return "audio";
  if (byType.startsWith("image")) return "image";
  const ext = path.extname(file.name || "").toLowerCase();
  if ([".mp4", ".webm", ".mov", ".m4v"].includes(ext)) return "video";
  if ([".mp3", ".m4a", ".aac", ".ogg", ".wav"].includes(ext)) return "audio";
  return "image";
}

export async function POST(req: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, message: "未登录" }, { status: 401 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ ok: false, message: "读取上传内容失败" }, { status: 400 });
  }

  /* 支持一次传多个：files 里放多个，兼容旧版的单个 file */
  const many = form.getAll("files").filter((f): f is File => f instanceof File);
  const one = form.get("file");
  const list = many.length ? many : one instanceof File ? [one] : [];

  if (!list.length) {
    return NextResponse.json({ ok: false, message: "没有选择文件" }, { status: 400 });
  }
  if (list.length > MAX_FILES) {
    return NextResponse.json(
      { ok: false, message: `一次最多 ${MAX_FILES} 个文件` },
      { status: 400 },
    );
  }

  const dir = path.join(process.cwd(), "data", "uploads");
  await fs.mkdir(dir, { recursive: true });

  const saved: Saved[] = [];
  const failed: Failed[] = [];

  for (const file of list) {
    const kind = kindOf(file);
    const limit = kind === "video" ? MAX_VIDEO : kind === "audio" ? MAX_AUDIO : MAX_IMAGE;
    const label = kind === "video" ? "视频" : kind === "audio" ? "音频" : "图片";

    if (file.size > limit) {
      failed.push({
        ok: false,
        name: file.name,
        message: `${label}超过 ${Math.round(limit / 1024 / 1024)}MB`,
      });
      continue;
    }

    const ext =
      path.extname(file.name || "").toLowerCase() ||
      (kind === "video" ? ".mp4" : kind === "audio" ? ".mp3" : ".jpg");
    if (!EXT_OK.has(ext)) {
      failed.push({ ok: false, name: file.name, message: `不支持的格式 ${ext}` });
      continue;
    }

    try {
      const up = await saveUpload(file, "a");
      saved.push({
        ok: true,
        url: up.url,
        type: kind,
        size: file.size,
        name: file.name,
      });
    } catch {
      failed.push({ ok: false, name: file.name, message: "写入失败" });
    }
  }

  if (!saved.length) {
    return NextResponse.json(
      { ok: false, message: failed[0]?.message || "上传失败", failed },
      { status: 400 },
    );
  }

  /* 兼容旧调用：同时返回第一个文件的 url/type */
  return NextResponse.json({
    ok: true,
    url: saved[0].url,
    type: saved[0].type,
    size: saved[0].size,
    files: saved,
    failed,
  });
}
