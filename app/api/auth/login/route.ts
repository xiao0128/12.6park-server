import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  signToken,
  checkCooldown,
  recordFailure,
  clearFailures,
} from "@/lib/auth";
import { getData } from "@/lib/store";

export async function POST(req: Request) {
  const { password } = (await req.json().catch(() => ({}))) as {
    password?: string;
  };

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const cool = checkCooldown(ip);
  if (cool.blocked) {
    return NextResponse.json(
      { ok: false, message: `试太多次啦，请等 ${cool.wait} 秒再试。` },
      { status: 429 },
    );
  }

  const data = await getData();
  const expected = data.config.password;

  if (!password || password.trim() !== expected) {
    recordFailure(ip);
    return NextResponse.json(
      { ok: false, message: "口令好像不对，再试一次？" },
      { status: 401 },
    );
  }

  clearFailures(ip);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, signToken("visitor"), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return NextResponse.json({ ok: true });
}
