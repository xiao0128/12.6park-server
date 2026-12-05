import * as THREE from "three";
import { PALETTE, mat } from "./kit";

/* =====================================================================
   角色模型
   约定：模型朝 +Z 方向为"前方"
   ===================================================================== */

export interface CharacterModel {
  group: THREE.Group;
  /** 需要摆动的小腿 */
  legs: THREE.Object3D[];
  /** 需要扇动的翅膀 */
  wings?: THREE.Object3D[];
  /** 会点头的脑袋 */
  head?: THREE.Object3D;
  /** 身体上下浮动的基准高度 */
  baseY: number;
}

/* ------------------------------- 小猪 ------------------------------- */
/** 站立的小猪，双脚着地（model 原点在脚底） */
export function createPig(): CharacterModel {
  const group = new THREE.Group();
  const skin = PALETTE.pink;
  const skinDeep = "#F09A97";
  const scarfColor = "#7CBEE0";

  const legMat = mat(skinDeep, { roughness: 0.8 });
  const skinMat = mat(skin, { roughness: 0.72 });

  // 两条腿（站立）
  const legs: THREE.Object3D[] = [];
  [-0.17, 0.17].forEach((x) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.115, 0.26, 10), legMat);
    leg.position.set(x, 0.13, 0);
    group.add(leg);
    legs.push(leg);

    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), legMat);
    foot.scale.set(1, 0.62, 1.25);
    foot.position.set(x, 0.045, 0.03);
    group.add(foot);
  });

  // 身体
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.38, 22, 18), skinMat);
  body.scale.set(0.98, 1.06, 0.9);
  body.position.y = 0.56;
  group.add(body);

  // 手臂
  [-1, 1].forEach((s) => {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.18, 6, 10), skinMat);
    arm.position.set(s * 0.36, 0.6, 0.02);
    arm.rotation.z = s * 0.22;
    group.add(arm);
  });

  // 蓝色三角巾
  const scarf = new THREE.Mesh(
    new THREE.TorusGeometry(0.26, 0.055, 8, 22),
    mat(scarfColor, { roughness: 0.7 }),
  );
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.83;
  scarf.scale.set(1, 0.85, 1);
  group.add(scarf);

  const knot = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.26, 4), mat("#6FB8DC", { roughness: 0.7 }));
  knot.position.set(0, 0.72, 0.24);
  knot.rotation.x = Math.PI;
  group.add(knot);

  // 头
  const head = new THREE.Group();
  head.position.set(0, 1.06, 0);
  group.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 20), skinMat);
  skull.scale.set(1, 0.96, 0.96);
  head.add(skull);

  // 耳朵
  [-1, 1].forEach((s) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.3, 10), mat(skinDeep, { roughness: 0.8 }));
    ear.position.set(s * 0.29, 0.3, 0.02);
    ear.rotation.z = s * -0.5;
    ear.rotation.x = -0.25;
    ear.scale.set(1, 1, 0.6);
    head.add(ear);
  });

  // 猪鼻
  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.14, 14), mat("#F7A9A4", { roughness: 0.7 }));
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.02, 0.38);
  head.add(snout);
  [-1, 1].forEach((s) => {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), mat("#C97A75"));
    nostril.position.set(s * 0.055, -0.02, 0.45);
    head.add(nostril);
  });

  // 眼睛 + 腮红
  [-1, 1].forEach((s) => {
    const white = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), mat("#FFFFFF", { roughness: 0.3 }));
    white.scale.set(1, 1, 0.5);
    white.position.set(s * 0.15, 0.06, 0.37);
    head.add(white);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), mat("#2C2320", { roughness: 0.35 }));
    eye.position.set(s * 0.155, 0.06, 0.4);
    head.add(eye);

    const cheek = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 10, 8),
      mat("#F58E80", { transparent: true, opacity: 0.5, roughness: 1 }),
    );
    cheek.scale.set(1, 0.72, 0.35);
    cheek.position.set(s * 0.27, -0.05, 0.29);
    head.add(cheek);
  });

  // 尾巴
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.02, 6, 12, Math.PI * 1.5), mat(skinDeep));
  tail.position.set(0.03, 0.62, -0.34);
  tail.rotation.y = Math.PI / 2;
  group.add(tail);

  return { group, legs, head, baseY: 0 };
}

/* ------------------------------ 小蜜蜂 ------------------------------ */
/** 大头蜜蜂，站在地上（由 Roamer 抬高做悬浮） */
export function createBee(): CharacterModel {
  const group = new THREE.Group();
  const yellow = mat(PALETTE.yellow, { roughness: 0.6 });
  const dark = mat("#3A2E2A", { roughness: 0.7 });

  // 腿
  const legs: THREE.Object3D[] = [];
  [-0.09, 0.09].forEach((x) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 8), dark);
    leg.position.set(x, 0.09, 0.02);
    group.add(leg);
    legs.push(leg);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), dark);
    foot.position.set(x, 0.02, 0.05);
    group.add(foot);
  });

  // 身体（带条纹）
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 16), yellow);
  body.scale.set(1, 1.05, 0.95);
  body.position.y = 0.42;
  group.add(body);

  [0.34, 0.46, 0.56].forEach((y, i) => {
    const stripe = new THREE.Mesh(
      new THREE.TorusGeometry(0.245 - i * 0.02, 0.045, 8, 22),
      dark,
    );
    stripe.rotation.x = Math.PI / 2;
    stripe.position.y = y;
    stripe.scale.set(1, 1, 0.96);
    group.add(stripe);
  });

  // 手臂
  [-1, 1].forEach((s) => {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.12, 6, 8), dark);
    arm.position.set(s * 0.25, 0.44, 0.04);
    arm.rotation.z = s * 0.35;
    group.add(arm);
  });

  // 头
  const head = new THREE.Group();
  head.position.set(0, 0.76, 0);
  group.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.3, 22, 18), yellow);
  head.add(skull);

  // 触角
  [-1, 1].forEach((s) => {
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.22, 6), dark);
    antenna.position.set(s * 0.11, 0.28, 0.04);
    antenna.rotation.z = s * -0.35;
    head.add(antenna);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), dark);
    tip.position.set(s * 0.16, 0.39, 0.04);
    head.add(tip);
  });

  // 大眼睛
  [-1, 1].forEach((s) => {
    const white = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 12), mat("#FFFFFF", { roughness: 0.28 }));
    white.scale.set(1, 1.1, 0.6);
    white.position.set(s * 0.12, 0.02, 0.22);
    head.add(white);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), mat("#2C2320", { roughness: 0.3 }));
    eye.position.set(s * 0.125, 0.02, 0.27);
    head.add(eye);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), mat("#FFFFFF"));
    glint.position.set(s * 0.145, 0.055, 0.3);
    head.add(glint);

    const cheek = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 10, 8),
      mat("#F58E80", { transparent: true, opacity: 0.42, roughness: 1 }),
    );
    cheek.scale.set(1, 0.7, 0.4);
    cheek.position.set(s * 0.21, -0.06, 0.19);
    head.add(cheek);
  });

  // 笑
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 14, Math.PI), dark);
  smile.position.set(0, -0.06, 0.285);
  smile.rotation.x = Math.PI;
  head.add(smile);

  // 翅膀
  const wings: THREE.Object3D[] = [];
  [-1, 1].forEach((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.14, 0.62, -0.08);
    const wing = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 12, 8),
      mat("#FFFFFF", { transparent: true, opacity: 0.5, roughness: 0.3 }),
    );
    wing.scale.set(1, 0.1, 1.5);
    wing.position.set(s * 0.16, 0, -0.08);
    pivot.add(wing);
    group.add(pivot);
    wings.push(pivot);
  });

  // 小花篮
  const basket = new THREE.Group();
  const basketBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.075, 0.12, 10),
    mat("#D9B27A", { roughness: 0.9 }),
  );
  basket.add(basketBody);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.014, 6, 14), mat("#C39A63", { roughness: 0.9 }));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.06;
  basket.add(rim);
  ["#FF9BB8", "#FFD84D", "#8FD7B0", "#FFFFFF"].forEach((c, i) => {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), mat(c, { roughness: 0.7 }));
    f.position.set((i - 1.5) * 0.045, 0.09 + (i % 2) * 0.02, (i % 2) * 0.03 - 0.01);
    basket.add(f);
  });
  basket.position.set(0.26, 0.38, 0.12);
  group.add(basket);

  return { group, legs, wings, head, baseY: 0 };
}

/* =====================================================================
   漫游控制器
   ===================================================================== */

export type DwellBehavior = "bob" | "circle" | "sway" | "peek";

export interface RoamStop {
  pos: THREE.Vector3;
  dwell: number;
  behavior: DwellBehavior;
  label?: string;
}

interface Obstacle {
  pos: THREE.Vector3;
  radius: number;
}

export class Roamer {
  mode: "auto" | "manual" = "auto";
  private target: THREE.Vector3;
  private state: "walk" | "dwell" = "dwell";
  private input = new THREE.Vector2();
  private jumpY = 0;
  private jumpV = 0;
  private action: "none" | "spin" | "dance" = "none";
  private actionT = 0;
  private timer = 0;
  private heading = 0;
  private walkPhase = 0;
  private circles = 0;

  constructor(
    private model: CharacterModel,
    private stops: RoamStop[],
    private obstacles: Obstacle[],
    private opts: {
      speed: number;
      minRadius: number;
      maxRadius: number;
      flyHeight?: number;
      scale?: number;
      phase?: number;
      groundAt?: (x: number, z: number) => number;
    },
  ) {
    this.model.group.scale.setScalar(opts.scale ?? 1);
    this.target = stops[0].pos.clone();
    this.state = "walk";
    this.timer = 0;
    this.circles = 0;
    this.walkPhase = opts.phase ?? 0;
    this.model.group.position.copy(stops[0].pos);
  }

  get position() {
    return this.model.group.position;
  }

  /** 脚下地面高度（台阶、广场会抬高） */
  private ground() {
    const g = this.model.group;
    const base = this.opts.groundAt ? this.opts.groundAt(g.position.x, g.position.z) : 0;
    return 1.05 + base;
  }

  /** 换一个目的地：优先挑离当前位置较远、且不是刚才那个的点 */
  private pickNext() {
    const idx = Math.floor(Math.random() * this.stops.length);
    let next = this.stops[idx];
    if (next.pos.distanceTo(this.target) < 3 && this.stops.length > 2) {
      next = this.stops[(idx + 1) % this.stops.length];
    }
    return next;
  }

  private currentStop() {
    let best = this.stops[0];
    let bestD = Infinity;
    for (const s of this.stops) {
      const d = s.pos.distanceToSquared(this.target);
      if (d < bestD) {
        bestD = d;
        best = s;
      }
    }
    return best;
  }

  setManual(on: boolean) {
    this.mode = on ? "manual" : "auto";
    this.input.set(0, 0);
    this.jumpY = 0;
    this.jumpV = 0;
    this.action = "none";
    this.actionT = 0;
    if (!on) {
      // 交还自动：立刻挑个新目的地，别愣在原地
      this.state = "walk";
      this.timer = 0;
      this.target.copy(this.pickNext().pos);
    }
  }

  setInput(x: number, z: number) {
    this.input.set(x, z);
  }

  jump() {
    if (this.jumpV === 0 && this.jumpY <= 0.001) this.jumpV = 4.8;
  }

  play(action: "spin" | "dance") {
    this.action = action;
    this.actionT = action === "spin" ? 1.2 : 2.6;
  }

  /** 被建筑挡住时直接推出去，避免卡死 */
  private resolveObstacles() {
    const g = this.model.group;
    for (const o of this.obstacles) {
      const dx = g.position.x - o.pos.x;
      const dz = g.position.z - o.pos.z;
      const d = Math.hypot(dx, dz);
      const min = o.radius + 0.85;
      if (d < min && d > 0.0001) {
        g.position.x = o.pos.x + (dx / d) * min;
        g.position.z = o.pos.z + (dz / d) * min;
      }
    }
    const r = Math.hypot(g.position.x, g.position.z);
    const maxR = this.opts.maxRadius;
    const minR = this.opts.minRadius;
    if (r > maxR) {
      g.position.x *= maxR / r;
      g.position.z *= maxR / r;
    } else if (r < minR && r > 0.0001) {
      g.position.x *= minR / r;
      g.position.z *= minR / r;
    }
  }

  private updateManual(dt: number, time: number) {
    const g = this.model.group;
    const fly = this.opts.flyHeight ?? 0;
    const speed = 4.1;

    if (this.input.lengthSq() > 0.0001) {
      const dir = this.input.clone().normalize();
      g.position.x += dir.x * speed * dt;
      g.position.z += dir.y * speed * dt;

      const want = Math.atan2(dir.x, dir.y);
      let diff = want - this.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.heading += diff * Math.min(1, dt * 10);

      this.walkPhase += dt * 10;
      const step = Math.sin(this.walkPhase);
      this.model.legs.forEach((leg, i) => {
        leg.rotation.x = step * (i % 2 === 0 ? 0.6 : -0.6);
      });
    } else {
      this.walkPhase *= 0.9;
      this.model.legs.forEach((leg) => {
        leg.rotation.x *= 0.85;
      });
    }

    // 跳跃
    if (this.jumpV !== 0 || this.jumpY > 0) {
      this.jumpV -= 14 * dt;
      this.jumpY = Math.max(0, this.jumpY + this.jumpV * dt);
      if (this.jumpY === 0) this.jumpV = 0;
    }

    this.resolveObstacles();

    // 动作
    let spinExtra = 0;
    let dancy = 0;
    if (this.actionT > 0) {
      this.actionT -= dt;
      if (this.action === "spin") spinExtra = dt * 11;
      if (this.action === "dance") {
        dancy = Math.abs(Math.sin(time * 9)) * 0.55;
        spinExtra = Math.sin(time * 6) * dt * 2.2;
      }
      if (this.actionT <= 0) this.action = "none";
    }

    g.rotation.y = this.heading + spinExtra;
    g.position.y = this.ground() + fly + this.jumpY + dancy * 0.5 + Math.abs(Math.sin(time * 2)) * 0.04;
    if (this.action === "dance") {
      this.model.legs.forEach((leg, i) => {
        leg.rotation.x = Math.sin(time * 12 + i) * 0.6;
      });
    }

    if (this.model.wings) {
      const fast = this.input.lengthSq() > 0.0001 || this.jumpY > 0 ? 34 : 22;
      this.model.wings.forEach((w, i) => {
        w.rotation.z = Math.sin(time * fast + i) * 0.5 + (i === 0 ? 0.22 : -0.22);
      });
    }
    if (this.model.head) {
      this.model.head.rotation.x = Math.sin(time * 2.2) * 0.06;
      this.model.head.rotation.y = Math.sin(time * 1.3) * 0.12;
    }
  }

  update(dt: number, time: number) {
    if (this.mode === "manual") {
      this.updateManual(dt, time);
      return;
    }
    const g = this.model.group;
    const fly = this.opts.flyHeight ?? 0;

    if (this.state === "walk") {
      const to = new THREE.Vector3().subVectors(this.target, g.position);
      to.y = 0;
      const dist = to.length();

      if (dist < 0.35) {
        this.state = "dwell";
        this.timer = this.currentStop().dwell;
        this.circles += 1;
        return;
      }

      const dir = to.normalize();

      // 简易避障：靠近设施时产生一个侧向推力
      const push = new THREE.Vector3();
      for (const o of this.obstacles) {
        const d = new THREE.Vector3().subVectors(g.position, o.pos);
        d.y = 0;
        const dd = d.length();
        const range = o.radius + 1.4;
        if (dd < range && dd > 0.001) {
          push.add(d.normalize().multiplyScalar((1 - dd / range) * 1.8));
        }
      }
      const steer = dir.clone().add(push).normalize();

      g.position.addScaledVector(steer, this.opts.speed * dt);

      // 不许走出浮岛
      const r = Math.hypot(g.position.x, g.position.z);
      if (r > this.opts.maxRadius) {
        const k = this.opts.maxRadius / r;
        g.position.x *= k;
        g.position.z *= k;
      }
      if (r < this.opts.minRadius) {
        const k = (this.opts.minRadius + 0.01) / r;
        g.position.x *= k;
        g.position.z *= k;
      }

      // 朝向
      const want = Math.atan2(steer.x, steer.z);
      let diff = want - this.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.heading += diff * Math.min(1, dt * 7);
      g.rotation.y = this.heading;

      // 走路动画
      this.walkPhase += dt * (fly > 0 ? 9 : 8);
      const step = Math.sin(this.walkPhase);
      g.position.y = this.ground() + fly + Math.abs(step) * (fly > 0 ? 0.18 : 0.07);

      this.model.legs.forEach((leg, i) => {
        leg.rotation.x = step * (i % 2 === 0 ? 0.5 : -0.5);
      });
      if (this.model.wings) {
        this.model.wings.forEach((w, i) => {
          w.rotation.z = Math.sin(time * 26 + i) * 0.5 + (i === 0 ? 0.25 : -0.25);
        });
      }
      if (this.model.head) this.model.head.rotation.x = step * 0.05;
      return;
    }

    /* ---------------- 停留：按行为做小动作 ---------------- */
    this.timer -= dt;
    const stop = this.currentStop();
    const g0 = g.position;
    g0.y = this.ground() + fly + Math.sin(time * 2.2) * (fly > 0 ? 0.05 : 0.02);

    if (this.model.wings) {
      this.model.wings.forEach((w, i) => {
        w.rotation.z = Math.sin(time * 22 + i) * 0.45 + (i === 0 ? 0.2 : -0.2);
      });
    }
    this.model.legs.forEach((leg) => {
      leg.rotation.x *= 0.9;
    });

    switch (stop.behavior) {
      case "circle": {
        // 绕着摊位转小圈，像在逛
        const a = time * 0.7 + this.circles;
        const cx = this.target.x + Math.cos(a) * 1.1;
        const cz = this.target.z + Math.sin(a) * 1.1;
        g0.x += (cx - g0.x) * Math.min(1, dt * 2.5);
        g0.z += (cz - g0.z) * Math.min(1, dt * 2.5);
        g.rotation.y += dt * 0.8;
        break;
      }
      case "sway": {
        g.rotation.y = this.heading + Math.sin(time * 1.6) * 0.5;
        if (this.model.head) this.model.head.rotation.y = Math.sin(time * 1.6) * 0.4;
        break;
      }
      case "peek": {
        if (this.model.head) {
          this.model.head.rotation.x = Math.sin(time * 1.4) * 0.18 - 0.05;
          this.model.head.rotation.y = Math.sin(time * 0.8) * 0.35;
        }
        g.position.y += Math.sin(time * 3.4) * 0.035;
        break;
      }
      default: {
        g.position.y += Math.abs(Math.sin(time * 3)) * 0.06;
        if (this.model.head) this.model.head.rotation.x = Math.sin(time * 2) * 0.08;
      }
    }

    if (this.timer <= 0) {
      const next = this.pickNext();
      this.target = next.pos.clone();
      this.state = "walk";
    }
  }
}
