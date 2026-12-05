import { NextResponse } from "next/server";
import { isVisitor } from "@/lib/auth";
import { getData, updateData } from "@/lib/store";

/** 手账：勾选 / 取消 / 写回忆片段 */
export async function POST(req: Request) {
  if (!(await isVisitor())) {
    return NextResponse.json({ ok: false, message: "请先入园。" }, { status: 401 });
  }
  const body = (await req.json().catch(() => ({}))) as {
    id?: string;
    done?: boolean;
    note?: string;
  };
  if (!body.id) {
    return NextResponse.json({ ok: false, message: "缺少条目。" }, { status: 400 });
  }
  const note = typeof body.note === "string" ? body.note.slice(0, 200) : undefined;

  try {
    const data = await updateData((draft) => {
      const item = draft.checklist.find((x) => x.id === body.id);
      if (!item) throw new Error("找不到这条小事");
      if (typeof body.done === "boolean") item.done = body.done;
      if (note !== undefined) item.memory_note = note;
      item.updated_at = new Date().toISOString();
    });
    const item = data.checklist.find((x) => x.id === body.id);
    const doneCount = data.checklist.filter((x) => x.done).length;
    return NextResponse.json({ ok: true, item, doneCount });
  } catch (e) {
    return NextResponse.json(
      { ok: false, message: e instanceof Error ? e.message : "保存失败" },
      { status: 500 },
    );
  }
}

export async function GET() {
  if (!(await isVisitor())) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const data = await getData();
  return NextResponse.json({ ok: true, checklist: data.checklist });
}
