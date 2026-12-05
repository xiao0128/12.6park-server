import { NextResponse } from "next/server";
import { isVisitor } from "@/lib/auth";
import { updateData } from "@/lib/store";
import type { VisitLog } from "@/lib/types";

/** 轻量埋点：入园、进入场馆、到达终点 */
export async function POST(req: Request) {
  if (!(await isVisitor())) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const body = (await req.json().catch(() => ({}))) as {
    kind?: VisitLog["kind"];
    detail?: string;
  };
  const kinds: VisitLog["kind"][] = ["enter", "zone", "checklist", "letter", "finale"];
  if (!body.kind || !kinds.includes(body.kind)) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const log: VisitLog = {
    id: `v-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    kind: body.kind,
    detail: (body.detail || "").slice(0, 60),
    at: new Date().toISOString(),
  };
  try {
    await updateData((draft) => {
      draft.visits.push(log);
      if (draft.visits.length > 500) draft.visits = draft.visits.slice(-500);
    });
  } catch {
    /* 埋点失败不影响主流程 */
  }
  return NextResponse.json({ ok: true });
}
