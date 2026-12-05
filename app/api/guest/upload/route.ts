import { NextResponse } from "next/server";
import path from "node:path";
import { updateData } from "@/lib/store";
import { saveUpload } from "@/lib/storage";

const MAX_SIZE = 12 * 1024 * 1024;
const OK_EXT = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif", ".heic"]);

/**
 * 访客上传：甜品站「你也可以放一张进来」
 * 只有部署了服务器（本地 next start / Vercel 等）才可用；GitHub Pages 是静态站，没有这个接口。
 */
export async function POST(req: Request) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ ok: false, message: "读取上传内容失败" }, { status: 400 });
  }

  const file = form.get("file");
  const caption = String(form.get("caption") || "").slice(0, 200).trim();
  const zoneRaw = String(form.get("zone") || "dessert");
  const ALLOWED = ["ferris", "coaster", "carousel", "dessert", "market", "mailbox", "finale"];
  const zone = (ALLOWED.includes(zoneRaw) ? zoneRaw : "dessert") as (typeof ALLOWED)[number];

  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, message: "没有选择图片" }, { status: 400 });
  }
  if (file.size > MAX_SIZE) {
    return NextResponse.json({ ok: false, message: "图片请控制在 12MB 以内" }, { status: 413 });
  }

  const ext = path.extname(file.name || "").toLowerCase() || ".jpg";
  if (!OK_EXT.has(ext)) {
    return NextResponse.json({ ok: false, message: `暂不支持 ${ext} 格式` }, { status: 415 });
  }

  const up = await saveUpload(file, "guest");
  const url = up.url;
  await updateData((d) => {
    d.items.push({
      id: `guest-${Date.now()}`,
      zone,
      type: "image",
      url,
      thumb_url: url,
      caption,
      order: d.items.length,
      status: "published",
    } as (typeof d.items)[number]);
  });

  return NextResponse.json({ ok: true, url });
}
