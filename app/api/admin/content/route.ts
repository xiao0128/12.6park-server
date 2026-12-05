import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { getData, updateData } from "@/lib/store";
import type { ChecklistItem, GalleryItem, Letter, SiteConfig } from "@/lib/types";

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const data = await getData();
  return NextResponse.json({ ok: true, data });
}

export async function PUT(req: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, message: "未登录" }, { status: 401 });
  }
  const body = (await req.json().catch(() => ({}))) as {
    config?: Partial<SiteConfig>;
    items?: GalleryItem[];
    checklist?: ChecklistItem[];
    letters?: Letter[];
  };

  try {
    const data = await updateData((draft) => {
      if (body.config) {
        const next = { ...draft.config, ...body.config };
        next.her_name = (next.her_name || "猪婷").slice(0, 20);
        next.title = (next.title || "").slice(0, 40);
        next.subtitle = (next.subtitle || "").slice(0, 60);
        next.bless_text = (next.bless_text || "").slice(0, 4000);
        next.bless_signature = (next.bless_signature || "").slice(0, 60);
        next.welcome_text = (next.welcome_text || "").slice(0, 300);
        next.gate_hint = (next.gate_hint || "").slice(0, 60);
        next.password = (next.password || "").trim().slice(0, 40) || draft.config.password;
        next.admin_password =
          (next.admin_password || "").trim().slice(0, 40) || draft.config.admin_password;
        draft.config = next;
      }
      if (Array.isArray(body.items)) {
        draft.items = body.items
          .filter((it) => it && it.url)
          .map((it, i) => ({ ...it, order: it.order ?? i, status: it.status || "published" }));
      }
      if (Array.isArray(body.checklist)) {
        draft.checklist = body.checklist.map((it, i) => ({
          ...it,
          order: it.order ?? i,
        }));
      }
      if (Array.isArray(body.letters)) {
        draft.letters = body.letters;
      }
    });
    return NextResponse.json({ ok: true, data });
  } catch (e) {
    return NextResponse.json(
      { ok: false, message: e instanceof Error ? e.message : "保存失败" },
      { status: 500 },
    );
  }
}
