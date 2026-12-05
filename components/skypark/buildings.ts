import * as THREE from "three";
import {
  PALETTE,
  SPOT_HREF,
  mat,
  makeStripeTexture,
  type BuiltSpot,
  type GlowFactory,
} from "./kit";

/* 统一的小工具 */
function box(
  w: number,
  h: number,
  d: number,
  color: string,
  opts: Partial<THREE.MeshStandardMaterialParameters> = {},
) {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, opts));
}

function cyl(
  rt: number,
  rb: number,
  h: number,
  color: string,
  seg = 16,
  opts: Partial<THREE.MeshStandardMaterialParameters> = {},
) {
  return new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color, opts));
}

/* =====================================================================
   甜品站
   ===================================================================== */
export function buildDessertShop(makeGlow: GlowFactory): BuiltSpot {
  const group = new THREE.Group();
  const bulbs: THREE.Mesh[] = [];

  const platform = box(4.6, 0.25, 3.6, "#F5E5CC");
  platform.position.y = 0.12;
  group.add(platform);

  // 店身
  const body = box(3.8, 2.4, 2.6, "#FFF7EA");
  body.position.y = 1.45;
  group.add(body);

  // 柜台
  const counter = box(4.0, 0.5, 0.8, "#F7CDBE");
  counter.position.set(0, 1.0, 1.5);
  group.add(counter);

  // 条纹雨棚（探出柜台）
  const stripe = makeStripeTexture(PALETTE.berry, "#FFF6E6");
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.14, 1.5),
    new THREE.MeshStandardMaterial({ map: stripe, roughness: 0.8 }),
  );
  awning.position.set(0, 3.0, 1.5);
  awning.rotation.x = -0.2;
  group.add(awning);

  // 平屋顶
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.24, 3.0),
    mat(PALETTE.pink, { roughness: 0.8 }),
  );
  roof.position.y = 2.86;
  group.add(roof);

  // 屋顶大蛋糕
  const cakeBase = cyl(0.85, 0.95, 0.6, "#FFE7C2", 20);
  cakeBase.position.y = 3.3;
  group.add(cakeBase);
  const frosting = new THREE.Mesh(
    new THREE.SphereGeometry(0.85, 18, 12),
    mat(PALETTE.berry, { roughness: 0.65 }),
  );
  frosting.scale.set(1, 0.62, 1);
  frosting.position.y = 3.68;
  group.add(frosting);
  const cherry = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 12, 10),
    mat("#F2646E", { roughness: 0.5 }),
  );
  cherry.position.y = 4.1;
  group.add(cherry);

  // 橱窗暖光
  const windowMat = makeGlow("#FFD98A", 0.25);
  const win = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.1, 0.12), windowMat);
  win.position.set(-1.05, 1.6, 1.33);
  group.add(win);
  bulbs.push(win);

  const win2 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 0.12), windowMat.clone());
  win2.position.set(1.2, 1.6, 1.33);
  group.add(win2);
  bulbs.push(win2);

  // 雨棚小灯
  for (let i = 0; i < 5; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), makeGlow("#FFE28A", 0.2));
    b.position.set(-1.7 + i * 0.85, 2.72, 2.16);
    group.add(b);
    bulbs.push(b);
  }

  // 门口小圆桌 + 冰淇淋立牌
  const tableTop = cyl(0.5, 0.5, 0.1, "#FFF0DC", 16);
  tableTop.position.set(2.6, 0.9, 0.9);
  group.add(tableTop);
  const tableLeg = cyl(0.07, 0.1, 0.8, "#D9B98A", 8);
  tableLeg.position.set(2.6, 0.5, 0.9);
  group.add(tableLeg);

  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 0.7, 12),
    mat("#E9C08B"),
  );
  cone.position.set(-2.7, 1.15, 1.4);
  group.add(cone);
  const scoop = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 14, 10),
    mat(PALETTE.mint),
  );
  scoop.position.set(-2.7, 1.62, 1.4);
  group.add(scoop);

  group.userData = { ...SPOT_HREF.dessert };
  return {
    group,
    bulbs,
    light: { position: new THREE.Vector3(0, 2.6, 2.2), color: "#FFD08A" },
  };
}

/* =====================================================================
   手作市集
   ===================================================================== */
export function buildMarketStall(makeGlow: GlowFactory): BuiltSpot {
  const group = new THREE.Group();
  const bulbs: THREE.Mesh[] = [];

  const platform = box(5.2, 0.22, 3.4, "#F2E2C8");
  platform.position.y = 0.11;
  group.add(platform);

  // 四根柱子
  const posts: [number, number][] = [
    [-2.1, -1.2],
    [2.1, -1.2],
    [-2.1, 1.2],
    [2.1, 1.2],
  ];
  posts.forEach(([x, z]) => {
    const p = cyl(0.11, 0.13, 3.2, "#D9B98A", 8);
    p.position.set(x, 1.7, z);
    group.add(p);
  });

  // 布篷
  const cloth = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 0.12, 3.0),
    new THREE.MeshStandardMaterial({
      map: makeStripeTexture(PALETTE.butter, "#FFF6E6"),
      roughness: 0.9,
    }),
  );
  cloth.position.y = 3.3;
  cloth.rotation.z = 0.04;
  group.add(cloth);

  // 篷边垂布
  const valance = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 0.45, 0.08),
    mat(PALETTE.berry, { roughness: 0.9 }),
  );
  valance.position.set(0, 3.0, 1.5);
  group.add(valance);

  // 长桌
  const table = box(4.0, 0.18, 1.3, "#FFF3E2");
  table.position.set(0, 1.15, 0.55);
  group.add(table);
  const tableBody = box(3.8, 0.9, 1.1, "#F5E0C4");
  tableBody.position.set(0, 0.65, 0.55);
  group.add(tableBody);

  // 摊位上的小物
  const itemColors = [PALETTE.mint, PALETTE.berry, PALETTE.lavender, PALETTE.butter, PALETTE.coral];
  for (let i = 0; i < 7; i++) {
    const item = box(0.34, 0.3, 0.34, itemColors[i % itemColors.length], { roughness: 0.7 });
    item.position.set(-1.5 + (i % 4) * 0.9, 1.39, 0.35 + Math.floor(i / 4) * 0.45);
    item.rotation.y = i * 0.6;
    group.add(item);
  }

  // 挂架上的三个小牌子
  for (let i = 0; i < 3; i++) {
    const card = box(0.5, 0.6, 0.04, "#FFFDF6");
    card.position.set(-1.2 + i * 1.2, 2.3, 1.55);
    card.rotation.z = (i - 1) * 0.06;
    group.add(card);
  }

  // 串灯
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), makeGlow("#FFE28A", 0.2));
    b.position.set(-2.2 + i * 0.88, 2.85, 1.45);
    group.add(b);
    bulbs.push(b);
  }

  // 侧边木箱
  const crate = box(0.8, 0.8, 0.8, "#E3C3A0");
  crate.position.set(2.9, 0.5, -0.4);
  crate.rotation.y = 0.3;
  group.add(crate);
  const crate2 = box(0.6, 0.6, 0.6, "#EFD6B8");
  crate2.position.set(2.95, 1.15, -0.35);
  crate2.rotation.y = -0.2;
  group.add(crate2);

  group.userData = { ...SPOT_HREF.market };
  return {
    group,
    bulbs,
    light: { position: new THREE.Vector3(0, 2.8, 2.0), color: "#FFDE9A" },
  };
}

/* =====================================================================
   许愿邮筒
   ===================================================================== */
export function buildPostbox(makeGlow: GlowFactory): BuiltSpot {
  const group = new THREE.Group();
  const bulbs: THREE.Mesh[] = [];
  const floaters: THREE.Object3D[] = [];

  // 底座
  const base = cyl(1.5, 1.7, 0.35, "#F3E2C8", 24);
  base.position.y = 0.18;
  group.add(base);

  // 柱
  const post = cyl(0.22, 0.26, 1.2, "#DCC3A2", 10);
  post.position.y = 0.95;
  group.add(post);

  // 箱体
  const bodyMat = mat(PALETTE.coral, { roughness: 0.6 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.7, 1.15), bodyMat);
  body.position.y = 2.35;
  group.add(body);

  // 顶盖
  const roof = new THREE.Mesh(
    new THREE.CylinderGeometry(0.86, 0.86, 1.62, 16, 1, false, 0, Math.PI),
    mat("#FFB4A2", { roughness: 0.6 }),
  );
  roof.rotation.z = Math.PI / 2;
  roof.rotation.y = Math.PI / 2;
  roof.position.y = 3.2;
  group.add(roof);

  // 投信口
  const slot = box(0.86, 0.14, 0.1, "#7A4A44");
  slot.position.set(0, 2.86, 0.58);
  group.add(slot);

  // 小旗
  const flagPole = cyl(0.035, 0.035, 0.9, "#C8A581", 6);
  flagPole.position.set(0.85, 3.0, 0);
  group.add(flagPole);
  const flag = box(0.34, 0.22, 0.04, PALETTE.butter);
  flag.position.set(1.02, 3.3, 0);
  group.add(flag);

  // 心形锁牌
  const heart = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 12, 10),
    makeGlow("#FFB7A0", 0.25),
  );
  heart.scale.set(1, 0.85, 0.5);
  heart.position.set(0, 2.3, 0.6);
  group.add(heart);
  bulbs.push(heart);

  // 飘出的信封
  const envelopeMat = mat("#FFFDF6", { side: THREE.DoubleSide });
  for (let i = 0; i < 3; i++) {
    const env = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.34), envelopeMat);
    env.position.set(
      (i - 1) * 0.9 + 0.3,
      3.7 + i * 0.34,
      0.5 - i * 0.2,
    );
    env.rotation.set(-0.3 + i * 0.2, 0.4 - i * 0.3, i * 0.15);
    env.userData = { baseY: env.position.y, phase: i * 1.1, amp: 0.22 };
    group.add(env);
    floaters.push(env);
  }

  group.userData = { ...SPOT_HREF.mailbox };
  return {
    group,
    bulbs,
    floaters,
    light: { position: new THREE.Vector3(0, 2.6, 0.9), color: "#FFC29A" },
  };
}


/* =====================================================================
   抓娃娃机：玻璃柜 + 爪子 + 顶上的小招牌
   ===================================================================== */
export function buildClawMachine(makeGlow: GlowFactory): BuiltSpot {
  const group = new THREE.Group();
  const bulbs: THREE.Mesh[] = [];

  // 底座
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.5, 2.4),
    mat("#F7B9B0", { roughness: 0.8 }),
  );
  base.position.y = 0.25;
  group.add(base);

  // 柜体
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(2.9, 2.6, 2.1),
    mat("#FFD9D2", { roughness: 0.7 }),
  );
  body.position.y = 1.8;
  group.add(body);

  // 玻璃
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 1.7, 1.7),
    mat("#DFF1FB", { roughness: 0.1, transparent: true, opacity: 0.55 }),
  );
  glass.position.y = 2.0;
  group.add(glass);

  // 里面的娃娃（几颗小球）
  const dollColors = ["#FFC9C6", "#FFD23F", "#D9B08C", "#FFF7F9", "#FFE08A"];
  for (let i = 0; i < 6; i++) {
    const d = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 12, 10),
      mat(dollColors[i % dollColors.length], { roughness: 0.75 }),
    );
    d.position.set(-0.9 + (i % 3) * 0.9, 1.28, -0.45 + Math.floor(i / 3) * 0.7);
    group.add(d);
  }

  // 爪子
  const clawHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 10, 8),
    mat("#E2BCAE", { roughness: 0.6 }),
  );
  clawHead.position.set(0, 2.6, 0);
  group.add(clawHead);
  [-1, 0, 1].forEach((k) => {
    const arm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 0.42, 6),
      mat("#D9A99C", { roughness: 0.6 }),
    );
    arm.position.set(k * 0.12, 2.3, 0);
    arm.rotation.z = k * 0.18;
    group.add(arm);
  });

  // 顶部招牌
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(3.0, 0.6, 0.24),
    mat("#FFF3E4", { roughness: 0.7 }),
  );
  sign.position.set(0, 3.5, 1.0);
  group.add(sign);

  // 招牌小灯
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), makeGlow("#FFE08A"));
    b.position.set(-1.15 + i * 0.78, 3.5, 1.14);
    group.add(b);
    bulbs.push(b);
  }

  group.userData = { ...SPOT_HREF.claw };
  return { group, bulbs };
}
