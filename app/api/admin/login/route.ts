import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ADMIN_COOKIE, signToken, checkCooldown, recordFailure } from "@/lib/auth";
import { getData } from "@/lib/store";

export async function POST(req: Request) {
  const { password } = (await req.json().catch(() => ({}))) as {
    password?: string;
  };
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const cool = checkCooldown(`admin:${ip}`);
  if (cool.blocked) {
    return NextResponse.json(
      { ok: false, message: `请等 ${cool.wait} 秒后再试。` },
      { status: 429 },
    );
  }

  const data = await getData();
  if (!password || password !== data.config.admin_password) {
    recordFailure(`admin:${ip}`);
    return NextResponse.json(
      { ok: false, message: "管理口令不正确。" },
      { status: 401 },
    );
  }

  const jar = await cookies();
  jar.set(ADMIN_COOKIE, signToken("admin", 60 * 60 * 12), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  const jar = await cookies();
  jar.delete(ADMIN_COOKIE);
  return NextResponse.json({ ok: true });
}
