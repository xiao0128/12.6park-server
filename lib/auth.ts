import crypto from "node:crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "park_pass";
export const ADMIN_COOKIE = "park_admin";
const VISITOR_TTL = 60 * 60 * 24 * 30; // 30 天
const ADMIN_TTL = 60 * 60 * 12; // 12 小时

function secret() {
  return (
    process.env.PARK_SECRET ||
    "pig-and-bee-park-2026-1206-a-quiet-little-secret"
  );
}

export function signToken(role: "visitor" | "admin", ttl = VISITOR_TTL) {
  const exp = Date.now() + ttl * 1000;
  const payload = `${role}.${exp}`;
  const sig = crypto
    .createHmac("sha256", secret())
    .update(payload)
    .digest("base64url")
    .slice(0, 32);
  return `${payload}.${sig}`;
}

export function verifyToken(
  token: string | undefined,
  role: "visitor" | "admin",
): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [r, exp, sig] = parts;
  if (r !== role) return false;
  const expected = crypto
    .createHmac("sha256", secret())
    .update(`${r}.${exp}`)
    .digest("base64url")
    .slice(0, 32);
  if (sig.length !== expected.length) return false;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected)))
    return false;
  return Number(exp) > Date.now();
}

/** 服务端读取登录态（用于服务端组件 / 路由） */
export async function isVisitor() {
  const jar = await cookies();
  return verifyToken(jar.get(SESSION_COOKIE)?.value, "visitor");
}

export async function isAdmin() {
  const jar = await cookies();
  return verifyToken(jar.get(ADMIN_COOKIE)?.value, "admin");
}

/* --------------------------- 简单的失败冷却 --------------------------- */

type Attempt = { count: number; blockedUntil: number };
const attempts = new Map<string, Attempt>();

export function checkCooldown(key: string) {
  const a = attempts.get(key);
  if (!a) return { blocked: false, wait: 0 };
  const wait = a.blockedUntil - Date.now();
  if (wait > 0) return { blocked: true, wait: Math.ceil(wait / 1000) };
  return { blocked: false, wait: 0 };
}

export function recordFailure(key: string) {
  const a = attempts.get(key) || { count: 0, blockedUntil: 0 };
  a.count += 1;
  if (a.count >= 5) {
    a.blockedUntil = Date.now() + 60_000;
    a.count = 0;
  }
  attempts.set(key, a);
  return a;
}

export function clearFailures(key: string) {
  attempts.delete(key);
}
