import { NextResponse } from "next/server";
import { isAdmin, isVisitor } from "@/lib/auth";
import { getData, updateData } from "@/lib/store";
import type { Letter } from "@/lib/types";

export async function GET() {
  const admin = await isAdmin();
  const visitor = await isVisitor();
  if (!admin && !visitor) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const data = await getData();
  const letters = admin
    ? data.letters
    : data.letters.filter((l) => l.direction === "to_her");
  return NextResponse.json({ ok: true, letters });
}

export async function POST(req: Request) {
  if (!(await isVisitor())) {
    return NextResponse.json({ ok: false, message: "请先入园。" }, { status: 401 });
  }
  const body = (await req.json().catch(() => ({}))) as {
    content?: string;
    author_label?: string;
  };
  const content = (body.content || "").trim();
  if (content.length < 1) {
    return NextResponse.json(
      { ok: false, message: "写点什么再投进去吧。" },
      { status: 400 },
    );
  }
  if (content.length > 800) {
    return NextResponse.json(
      { ok: false, message: "有点长啦，800 字以内好吗。" },
      { status: 400 },
    );
  }

  const letter: Letter = {
    id: `l-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    direction: "from_her",
    content,
    author_label: (body.author_label || "").trim().slice(0, 20) || undefined,
    status: "submitted",
    notified: false,
    created_at: new Date().toISOString(),
  };

  try {
    await updateData((draft) => {
      draft.letters.push(letter);
      draft.visits.push({
        id: `v-${Date.now()}`,
        kind: "letter",
        detail: "收到一封新的留言",
        at: new Date().toISOString(),
      });
    });
    return NextResponse.json({ ok: true, letter });
  } catch {
    return NextResponse.json(
      { ok: false, message: "投递失败，请稍后再试。" },
      { status: 500 },
    );
  }
}
