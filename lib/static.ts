/** 静态导出（GitHub Pages）时的开关，构建时注入 */
export const IS_STATIC = process.env.NEXT_PUBLIC_STATIC === "1";
export const STATIC_PASSWORD = process.env.NEXT_PUBLIC_PARK_PASSWORD || "";
export const STATIC_PASS_KEY = "park_static_pass";

export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";
