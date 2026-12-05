import * as THREE from "three";

/* ----------------------------- 调色板 ----------------------------- */
export const PALETTE = {
  pink: "#FFA6C0",
  pinkDeep: "#F27FA4",
  mint: "#A2E2BB",
  mintDeep: "#74C296",
  yellow: "#FFDC7E",
  lavender: "#C9B2EC",
  cream: "#FFF3DF",
  grass: "#93D6A8",
  grassSide: "#7CC593",
  rock: "#CDB9A2",
  rockDeep: "#B3A089",
  wood: "#E7C9A4",
  // 新建筑用色
  coral: "#FF9277",
  sky: "#A8D8F0",
  butter: "#FFD27A",
  berry: "#F79BB5",
};

export type LightMode = "day" | "sunset" | "night";

export const mat = (
  color: string,
  opts: Partial<THREE.MeshStandardMaterialParameters> = {},
) =>
  new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: 0.86,
    metalness: 0.04,
    flatShading: false,
    ...opts,
  });

/* --------------------------- 贴图工具 --------------------------- */

export function makeGlowTexture() {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255,252,205,1)");
  g.addColorStop(0.35, "rgba(255,244,170,0.75)");
  g.addColorStop(0.7, "rgba(255,230,150,0.22)");
  g.addColorStop(1, "rgba(255,230,150,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeStripeTexture(colorA: string, colorB: string) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const stripes = 12;
  const w = c.width / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
    ctx.fillRect(i * w, 0, w, c.height);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

/** 夜景里会发光的灯泡材质工厂 */
export type GlowFactory = (
  color: string,
  intensity?: number,
) => THREE.MeshStandardMaterial;

export interface BuiltSpot {
  group: THREE.Group;
  bulbs: THREE.Mesh[];
  /** 会轻微浮动的装饰（信封、蝴蝶等） */
  floaters?: THREE.Object3D[];
  /** 夜景点光源位置（相对 group） */
  light?: { position: THREE.Vector3; color: string };
}

export const SPOT_HREF = {
  dessert: { href: "/park/dessert", label: "甜品站 · 纪念日与礼物" },
  market: { href: "/park/market", label: "手作市集 · 100 件小事" },
  mailbox: { href: "/park/mailbox", label: "许愿邮筒 · 给彼此的信" },
  claw: { href: "/park/claw", label: "抓娃娃机 · 手气与惊喜" },
} as const;

/** 新建筑在地面上的位置（半径约 11，避开三个设施与树林） */
export const SPOT_LAYOUT = {
  // 甜点站：左前
  dessert: new THREE.Vector3(-12.0, 1.05, 8.6),
  // 市集：右后
  market: new THREE.Vector3(6.0, 1.05, -13.6),
  // 邮筒：右侧
  mailbox: new THREE.Vector3(15.6, 1.05, -4.2),
  // 抓娃娃机：左后（原来花园的位置，补上空档）
  claw: new THREE.Vector3(-9.0, 1.05, -11.6),
} as const;

/** 中央广场台阶尺寸：从外到内 */
export const PLAZA_TIERS = [
  { r: 9.6, h: 0.1 },
  { r: 8.9, h: 0.22 },
  { r: 8.2, h: 0.34 },
] as const;

/** 站在广场上时的抬高量 */
export function plazaLift(x: number, z: number) {
  const r = Math.hypot(x, z);
  if (r <= 8.2) return 0.34;
  if (r <= 8.9) return 0.22;
  if (r <= 9.6) return 0.1;
  return 0;
}
