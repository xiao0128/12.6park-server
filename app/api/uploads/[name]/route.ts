import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

const TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".aac": "audio/aac",
  ".ogg": "audio/ogg",
  ".wav": "audio/wav",
};

/**
 * 上传文件的读取口
 * ---------------------------------------------------------------
 * 视频要能拖动进度条、要在 iOS 上正常播，必须支持 Range 请求（206）。
 * 这里按 Range 分段流式返回，不再整份读进内存。
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const { name } = await params;
  if (!/^[A-Za-z0-9._-]+$/.test(name) || name.includes("..")) {
    return new NextResponse("bad name", { status: 400 });
  }

  const dir = path.join(process.cwd(), "data", "uploads");
  const full = path.join(dir, name);
  if (!full.startsWith(dir)) {
    return new NextResponse("forbidden", { status: 403 });
  }

  const info = await stat(full).catch(() => null);
  if (!info || !info.isFile()) {
    return new NextResponse("not found", { status: 404 });
  }

  const ext = path.extname(name).toLowerCase();
  const type = TYPES[ext] || "application/octet-stream";
  const etag = `"${info.size.toString(16)}-${info.mtimeMs.toString(16)}"`;

  const headers: Record<string, string> = {
    "content-type": type,
    "accept-ranges": "bytes",
    "last-modified": info.mtime.toUTCString(),
    etag,
    // 文件名带随机串，内容不会变，可以长缓存
    "cache-control": "public, max-age=31536000, immutable",
  };

  // 浏览器可以直接用缓存
  if (req.headers.get("if-none-match") === etag) {
    return new NextResponse(null, { status: 304, headers });
  }

  const range = req.headers.get("range");
  if (!range) {
    const body = createReadStream(full) as unknown as ReadableStream;
    return new NextResponse(body, {
      status: 200,
      headers: { ...headers, "content-length": String(info.size) },
    });
  }

  const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!m) {
    return new NextResponse("bad range", { status: 416, headers });
  }

  let start = m[1] ? Number(m[1]) : 0;
  let end = m[2] ? Number(m[2]) : info.size - 1;

  // 形如 bytes=-500：取最后 500 字节
  if (!m[1] && m[2]) {
    start = Math.max(0, info.size - Number(m[2]));
    end = info.size - 1;
  }

  if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= info.size) {
    return new NextResponse("range not satisfiable", {
      status: 416,
      headers: { ...headers, "content-range": `bytes */${info.size}` },
    });
  }
  if (end >= info.size) end = info.size - 1;

  const body = createReadStream(full, { start, end }) as unknown as ReadableStream;
  return new NextResponse(body, {
    status: 206,
    headers: {
      ...headers,
      "content-range": `bytes ${start}-${end}/${info.size}`,
      "content-length": String(end - start + 1),
    },
  });
}
