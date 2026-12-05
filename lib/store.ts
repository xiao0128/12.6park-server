import { promises as fs } from "node:fs";
import path from "node:path";
import { seedData } from "./seed";
import type { SiteData } from "./types";

/**
 * 存储层：默认写本机 JSON 文件（data/store.json）。
 * 如果配置了 SUPABASE_URL + SUPABASE_KEY，会自动切换到 Supabase
 * （单行 JSON 文档表 park_state，建表语句见 README）。
 */

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "store.json");

let cache: SiteData | null = null;
let cacheAt = 0;
const CACHE_TTL = 2000; /* 毫秒：超过就重新读，保证后台改完前端很快能看到 */
let queue: Promise<unknown> = Promise.resolve();

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

function mergeWithSeed(raw: Partial<SiteData>): SiteData {
  return {
    config: { ...seedData.config, ...(raw.config || {}) },
    items: raw.items ?? clone(seedData.items),
    checklist: raw.checklist ?? clone(seedData.checklist),
    letters: raw.letters ?? clone(seedData.letters),
    visits: raw.visits ?? [],
  };
}

async function readLocal(): Promise<SiteData> {
  try {
    const txt = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(txt) as Partial<SiteData>;
    return mergeWithSeed(parsed);
  } catch {
    const initial = clone(seedData);
    await writeLocal(initial);
    return initial;
  }
}

async function writeLocal(data: SiteData): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2), "utf8");
}

/* ------------------------------ Supabase ------------------------------ */

function supabaseConfigured() {
  return Boolean(
    process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_KEY,
  );
}

async function readSupabase(): Promise<SiteData> {
  const { getSupabase } = await import("./supabase");
  const sb = getSupabase();
  const { data, error } = await sb
    .from("park_state")
    .select("data")
    .eq("id", "main")
    .maybeSingle();
  if (error) throw new Error(`Supabase 读取失败：${error.message}`);
  if (!data?.data) {
    /* 首次部署：优先用仓库里带的数据（真实照片、清单、信件）初始化 */
    let initial: SiteData;
    try {
      initial = await readLocal();
    } catch {
      initial = clone(seedData);
    }
    await sb.from("park_state").upsert({ id: "main", data: initial });
    return initial;
  }
  return mergeWithSeed(data.data as Partial<SiteData>);
}

async function writeSupabase(data: SiteData): Promise<void> {
  const { getSupabase } = await import("./supabase");
  const sb = getSupabase();
  const { error } = await sb
    .from("park_state")
    .upsert({ id: "main", data, updated_at: new Date().toISOString() });
  if (error) throw new Error(`Supabase 写入失败：${error.message}`);
}

/* -------------------------------- API -------------------------------- */

export function storeBackend() {
  return supabaseConfigured() ? "supabase" : "local";
}

export async function getData(): Promise<SiteData> {
  const fresh = Date.now() - cacheAt < CACHE_TTL;
  if (cache && fresh) return cache;
  if (supabaseConfigured()) {
    try {
      cache = await readSupabase();
    } catch (e) {
      /* 构建期或网络异常时兜底到本地数据，避免整站构建失败 */
      console.warn("Supabase 读取失败，先用本地数据兜底：", e instanceof Error ? e.message : e);
      cache = await readLocal();
    }
  } else {
    cache = await readLocal();
  }
  cacheAt = Date.now();
  return cache;
}

/**
 * 串行化的读-改-写，避免并发请求互相覆盖。
 */
export function updateData(
  mutator: (data: SiteData) => void | Promise<void>,
): Promise<SiteData> {
  const run = async () => {
    /* 写之前必须读最新的，绝不能用缓存：否则会把别人刚写的数据覆盖掉 */
    const current = supabaseConfigured() ? await readSupabase() : await readLocal();
    const draft = clone(current);
    await mutator(draft);
    if (supabaseConfigured()) await writeSupabase(draft);
    else await writeLocal(draft);
    cache = draft;
    cacheAt = Date.now();
    return draft;
  };
  queue = queue.then(run, run);
  return queue as Promise<SiteData>;
}

export function invalidateCache() {
  cache = null;
  cacheAt = 0;
}
