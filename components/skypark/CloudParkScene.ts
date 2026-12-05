import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import {
  PALETTE,
  PLAZA_TIERS,
  SPOT_LAYOUT,
  mat,
  plazaLift,
  makeGlowTexture,
  makeStripeTexture,
  type LightMode,
} from "./kit";
import {
  buildDessertShop,
  buildMarketStall,
  buildPostbox,
  buildClawMachine,
} from "./buildings";
import { Roamer, createBee, createPig, type RoamStop } from "./characters";

export type { LightMode };

type PickHandler = (href: string, label: string) => void;

const MODE_PRESET: Record<
  LightMode,
  {
    skyTop: string;
    skyBottom: string;
    skyExp: number;
    hemi: number;
    hemiColor: string;
    groundColor: string;
    dir: number;
    dirColor: string;
    dirPos: [number, number, number];
    ambient: number;
    ambientColor: string;
    lamp: number;
    bulb: number;
    firefly: number;
    bloom: number;
    bloomRadius: number;
    bloomThreshold: number;
    fog: { color: string; near: number; far: number } | null;
  }
> = {
  day: {
    skyTop: "#45A9EC",
    skyBottom: "#FFE7BE",
    skyExp: 0.34,
    hemi: 0.64,
    hemiColor: "#FFFBF0",
    groundColor: "#FFD79F",
    dir: 2.6,
    dirColor: "#FFF4D8",
    dirPos: [38, 46, 24],
    ambient: 0.22,
    ambientColor: "#FFF6E8",
    lamp: 0,
    bulb: 0.15,
    firefly: 0,
    bloom: 0,
    bloomRadius: 0.4,
    bloomThreshold: 1.2,
    fog: null,
  },
  sunset: {
    skyTop: "#F9A7BF",
    skyBottom: "#FF8C4C",
    skyExp: 0.78,
    hemi: 0.34,
    hemiColor: "#FFD2A8",
    groundColor: "#A87FBE",
    dir: 1.55,
    dirColor: "#FFB347",
    dirPos: [52, 9, 16],
    ambient: 0.3,
    ambientColor: "#C9A6D8",
    lamp: 0.85,
    bulb: 0.95,
    firefly: 0.75,
    bloom: 0.5,
    bloomRadius: 0.5,
    bloomThreshold: 0.86,
    fog: { color: "#FFC7A4", near: 150, far: 360 },
  },
  night: {
    skyTop: "#241033",
    skyBottom: "#6E4C82",
    skyExp: 0.85,
    hemi: 0.2,
    hemiColor: "#9CB4E8",
    groundColor: "#2A2340",
    dir: 0.18,
    dirColor: "#B6C8F0",
    dirPos: [-28, 34, -20],
    ambient: 0.09,
    ambientColor: "#7A6798",
    lamp: 1,
    bulb: 1,
    firefly: 1,
    bloom: 0.72,
    bloomRadius: 0.5,
    bloomThreshold: 0.9,
    fog: { color: "#2A1E3C", near: 170, far: 420 },
  },
};

const CELESTIAL: Record<
  LightMode,
  { pos: [number, number, number]; color: string; scale: number; glow: number }
> = {
  day: { pos: [72, 96, -150], color: "#FFF7DC", scale: 1, glow: 0.4 },
  sunset: { pos: [-92, 15, -148], color: "#FFB45C", scale: 1.75, glow: 0.95 },
  night: { pos: [-14, 20, -150], color: "#EDF2FF", scale: 0.75, glow: 0.45 },
};

export class CloudParkScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private composer: EffectComposer | null = null;
  private bloom: UnrealBloomPass | null = null;
  private lastTime = 0;
  private elapsed = 0;
  private raf = 0;
  private disposed = false;

  private skyMat!: THREE.ShaderMaterial;
  private celestial!: THREE.Group;
  private celestialDisc!: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  private celestialGlow!: THREE.Sprite;
  private hemi!: THREE.HemisphereLight;
  private dirLight!: THREE.DirectionalLight;
  private ambient!: THREE.AmbientLight;

  private wheel!: THREE.Group;
  private carousel!: THREE.Group;
  private coaster!: THREE.Group;
  private cart!: THREE.Mesh;
  private coasterCurve!: THREE.CatmullRomCurve3;
  private clouds: THREE.Group[] = [];
  private balloons: THREE.Group[] = [];
  private fireflies!: THREE.Points;
  private lampBulbs: THREE.Mesh[] = [];
  private cabinBulbs: THREE.Mesh[] = [];
  private emissiveMats: THREE.MeshStandardMaterial[] = [];
  private roamers: Roamer[] = [];
  private pigRoamer?: Roamer;
  private beeRoamer?: Roamer;
  private controlMode: "auto" | "pig" | "bee" | "both" = "auto";
  private floaters: THREE.Object3D[] = [];
  private spotLights: THREE.PointLight[] = [];

  private pickables: THREE.Object3D[] = [];
  private pointer = new THREE.Vector2(-10, -10);
  private raycaster = new THREE.Raycaster();
  private onPick: PickHandler | null = null;
  private hovered: string | null = null;

  private mode: LightMode = "day";
  private target = MODE_PRESET.day;
  private current = {
    skyTop: new THREE.Color(MODE_PRESET.day.skyTop),
    skyBottom: new THREE.Color(MODE_PRESET.day.skyBottom),
    skyExp: MODE_PRESET.day.skyExp,
    hemi: MODE_PRESET.day.hemi,
    dir: MODE_PRESET.day.dir,
    ambient: MODE_PRESET.day.ambient,
    lamp: 0,
    bulb: 0.15,
    firefly: 0,
    bloom: 0,
    fogNear: 0,
    fogFar: 0,
  };

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.camera = new THREE.PerspectiveCamera(45, 1, 0.1, 800);
    this.camera.position.set(37, 24, 44);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.target.set(0, 2.5, 0);
    this.controls.minDistance = 30;
    this.controls.maxDistance = 118;
    this.controls.maxPolarAngle = Math.PI * 0.52;
    this.controls.minPolarAngle = Math.PI * 0.12;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.32;
    this.controls.enablePan = false;

    this.buildSky();
    this.buildCelestial();
    this.buildLights();
    this.buildIsland();
    this.buildTrees();
    this.buildFerrisWheel();
    this.buildCarousel();
    this.buildCoaster();
    this.buildClouds();
    this.buildBalloons();
    this.buildLamps();
    this.buildFireflies();
    this.buildSpots();
    this.buildCharacters();
    this.buildComposer();
    this.enableShadows();

    this.scene.fog = new THREE.Fog(new THREE.Color("#FFF3E3"), 320, 620);

    this.resize();
    this.setMode("day", true);
    this.bindEvents();
    this.loop();
  }

  /* ------------------------------ 天空 ------------------------------ */
  private buildSky() {
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(MODE_PRESET.day.skyTop) },
        bottomColor: { value: new THREE.Color(MODE_PRESET.day.skyBottom) },
        offset: { value: 52 },
        exponent: { value: MODE_PRESET.day.skyExp },
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        uniform float offset;
        uniform float exponent;
        varying vec3 vWorldPosition;
        void main() {
          float h = normalize(vWorldPosition + vec3(0.0, offset, 0.0)).y;
          float t = pow(max(h, 0.0), exponent);
          gl_FragColor = vec4(mix(bottomColor, topColor, t), 1.0);
          #include <colorspace_fragment>
        }
      `,
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(360, 40, 24), this.skyMat);
    sky.name = "sky";
    this.scene.add(sky);
  }

  /* ---------------------------- 日 / 月 ---------------------------- */
  private buildCelestial() {
    const group = new THREE.Group();

    const disc = new THREE.Mesh(
      new THREE.SphereGeometry(9, 32, 24),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(CELESTIAL.day.color),
        fog: false,
        toneMapped: false,
      }),
    );
    disc.name = "celestial";
    group.add(disc);

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: makeGlowTexture(),
        color: new THREE.Color(CELESTIAL.day.color),
        transparent: true,
        opacity: CELESTIAL.day.glow,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      }),
    );
    glow.scale.setScalar(96);
    group.add(glow);

    group.position.set(...CELESTIAL.day.pos);
    group.scale.setScalar(CELESTIAL.day.scale);

    this.celestial = group;
    this.celestialDisc = disc;
    this.celestialGlow = glow;
    this.scene.add(group);
  }

  private enableShadows() {    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!(m as THREE.Mesh).isMesh) return;
      if (m.name === "sky" || m.name === "cloudPuff" || m.name === "celestial") return;
      m.castShadow = true;
      m.receiveShadow = true;
    });
  }

  /* ------------------------------ 树与路径 ------------------------------ */
  private buildTrees() {
    const trunkMat = mat("#C8A581", { roughness: 1 });
    const leafColors = ["#9ED3AE", "#B7E0BE", "#F6C1CE", "#CBE6C9", "#E8D6A8"];
    const spots: [number, number][] = [
      [-18.5, -12], [-11, -18.5], [-3.5, -19.5], [19, -11],
      [17.5, 4.5], [13.5, 14.5], [2, 18.5], [-9, 16.5],
      [-19.5, 2], [-14.5, 9.5], [21, -3], [7, -17],
    ];
    const blocked = [
      { x: 0, z: 0, r: 7.2 },
      { x: 13.6, z: 4.6, r: 8 },
      { x: SPOT_LAYOUT.dessert.x, z: SPOT_LAYOUT.dessert.z, r: 6.4 },
      { x: SPOT_LAYOUT.market.x, z: SPOT_LAYOUT.market.z, r: 6.4 },
      { x: SPOT_LAYOUT.mailbox.x, z: SPOT_LAYOUT.mailbox.z, r: 5 },
      { x: SPOT_LAYOUT.claw.x, z: SPOT_LAYOUT.claw.z, r: 6 },
    ];

    spots
      .filter(
        ([x, z]) =>
          !blocked.some((b) => Math.hypot(x - b.x, z - b.z) < b.r),
      )
      .forEach(([x, z], i) => {
      const tree = new THREE.Group();
      const h = 1.5 + (i % 3) * 0.35;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, h, 8), trunkMat);
      trunk.position.y = h / 2;
      tree.add(trunk);

      const canopyColor = leafColors[i % leafColors.length];
      const canopyCount = i % 4 === 0 ? 3 : 1;
      for (let k = 0; k < canopyCount; k++) {
        const r = 1.05 - k * 0.18;
        const canopy =
          i % 3 === 0
            ? new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat(canopyColor, { roughness: 0.95 }))
            : new THREE.Mesh(new THREE.ConeGeometry(r * 1.15, 1.9, 12), mat(canopyColor, { roughness: 0.95 }));
        canopy.position.set(
          k === 0 ? 0 : (k - 1) * 0.7,
          h + 0.75 + (i % 3 === 0 ? k * 1.15 : 0),
          k === 0 ? 0 : 0.4 * (k % 2),
        );
        tree.add(canopy);
      }
      tree.position.set(x, 1.05, z);
      tree.rotation.y = i * 0.8;
      const s = 0.85 + ((i * 37) % 30) / 100;
      tree.scale.setScalar(s);
      this.scene.add(tree);
    });

    // 灌木
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 12.5 + Math.random() * 9.5;
      const bush = new THREE.Mesh(
        new THREE.SphereGeometry(0.5 + Math.random() * 0.45, 12, 8),
        mat(leafColors[i % leafColors.length], { roughness: 1 }),
      );
      bush.position.set(Math.cos(a) * r, 1.35, Math.sin(a) * r);
      bush.scale.y = 0.78;
      this.scene.add(bush);
    }
  }

  private buildLights() {
    this.hemi = new THREE.HemisphereLight(MODE_PRESET.day.hemiColor, MODE_PRESET.day.groundColor, MODE_PRESET.day.hemi);
    this.scene.add(this.hemi);

    this.dirLight = new THREE.DirectionalLight(MODE_PRESET.day.dirColor, MODE_PRESET.day.dir);
    this.dirLight.position.set(...MODE_PRESET.day.dirPos);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(2048, 2048);
    this.dirLight.shadow.camera.near = 1;
    this.dirLight.shadow.camera.far = 190;
    this.dirLight.shadow.camera.left = -46;
    this.dirLight.shadow.camera.right = 46;
    this.dirLight.shadow.camera.top = 46;
    this.dirLight.shadow.camera.bottom = -46;
    this.dirLight.shadow.bias = -0.0006;
    this.dirLight.shadow.normalBias = 0.03;
    this.dirLight.shadow.radius = 2.4;
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    this.ambient = new THREE.AmbientLight(MODE_PRESET.day.ambientColor, MODE_PRESET.day.ambient);
    this.scene.add(this.ambient);
  }

  /* ------------------------------ 浮岛 ------------------------------ */
  private buildIsland() {
    const island = new THREE.Group();

    // 草地顶面
    const grassGeo = new THREE.CylinderGeometry(24.4, 24.9, 1.6, 64, 1);
    const grass = new THREE.Mesh(grassGeo, mat(PALETTE.grass, { roughness: 1 }));
    grass.position.y = 0.2;
    island.add(grass);

    // 草地侧边（略深，做出厚度）
    const rimGeo = new THREE.CylinderGeometry(24.9, 24.2, 1.1, 64, 1);
    const rim = new THREE.Mesh(rimGeo, mat(PALETTE.grassSide, { roughness: 1 }));
    rim.position.y = -0.9;
    island.add(rim);

    // 岩石底座：上宽下尖，再扰动成不规则岩体
    const rockGeo = new THREE.CylinderGeometry(24.1, 2.6, 17, 40, 8);
    const pos = rockGeo.attributes.position as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const yNorm = (v.y + 8.5) / 17; // 0 底部 / 1 顶部
      const theta = Math.atan2(v.z, v.x);
      const wobble =
        1 +
        0.09 * Math.sin(theta * 3.0 + yNorm * 5.0) +
        0.05 * Math.sin(theta * 7.0 - yNorm * 9.0) +
        0.03 * Math.cos(theta * 11.0 + yNorm * 13.0);
      const rScale = THREE.MathUtils.lerp(0.82, 1.0, 1 - yNorm) * wobble;
      v.x *= rScale;
      v.z *= rScale;
      // 底部再往下拉一点，做出尖锐感
      if (yNorm < 0.35) v.y -= (0.35 - yNorm) * 3.2 * (0.6 + 0.4 * Math.sin(theta * 5.0));
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    rockGeo.computeVertexNormals();
    const rock = new THREE.Mesh(
      rockGeo,
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(PALETTE.rock),
        roughness: 1,
        metalness: 0,
        flatShading: true,
      }),
    );
    rock.position.y = -9.6;
    island.add(rock);

    // 下层岩层（深一点的颜色）
    const layerGeo = new THREE.CylinderGeometry(17.4, 9.5, 8, 28, 2);
    const layer = new THREE.Mesh(
      layerGeo,
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(PALETTE.rockDeep),
        roughness: 1,
        flatShading: true,
      }),
    );
    layer.position.y = -13.4;
    island.add(layer);

    // 漂浮碎石
    const chips: [number, number, number, number][] = [
      [16, -21, 6, 1.7],
      [-14, -24, -9, 2.3],
      [4, -27, -4, 1.3],
      [-8, -18.5, 12, 1.1],
      [19, -15, -12, 0.9],
    ];
    chips.forEach(([x, y, z, s], i) => {
      const chip = new THREE.Mesh(
        new THREE.IcosahedronGeometry(s, 0),
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(i % 2 ? PALETTE.rock : PALETTE.rockDeep),
          roughness: 1,
          flatShading: true,
        }),
      );
      chip.position.set(x, y, z);
      chip.rotation.set(i * 0.7, i * 1.3, i * 0.5);
      chip.name = "chip";
      island.add(chip);
    });

    // 中央广场：三级台阶，角色可以走上去
    PLAZA_TIERS.forEach((tier, i) => {
      const step = new THREE.Mesh(
        new THREE.CylinderGeometry(tier.r, tier.r + 0.12, tier.h, 64),
        mat(i === 2 ? "#FDF4E4" : i === 1 ? "#F8E9D2" : "#F2DFC4", {
          roughness: 1,
        }),
      );
      step.position.y = 1.05 + tier.h / 2;
      island.add(step);

      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(tier.r + 0.1, 0.05, 6, 64),
        mat("#E4CBA8", { roughness: 1 }),
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 1.05 + tier.h - 0.02;
      island.add(rim);
    });

    // 环形小路
    const pathRing = new THREE.Mesh(
      new THREE.RingGeometry(10.9, 11.9, 64),
      mat("#F6E3C6", { roughness: 1, side: THREE.DoubleSide }),
    );
    pathRing.rotation.x = -Math.PI / 2;
    pathRing.position.y = 1.04;
    island.add(pathRing);

    // 通向两侧设施的小径
    const walkGeo = new THREE.PlaneGeometry(2.2, 6.5);
    [
      [-0.32, 10.5, -9.4],
      [1.05, 10.4, 8.6],
    ].forEach(([rot, x, z]) => {
      const walk = new THREE.Mesh(walkGeo, mat("#F6E3C6", { roughness: 1 }));
      walk.rotation.x = -Math.PI / 2;
      walk.rotation.z = rot;
      walk.position.set(x, 1.04, z);
      island.add(walk);
    });

    // 草地上的小花
    const flowerColors = [PALETTE.pinkDeep, PALETTE.yellow, "#FFFFFF", PALETTE.lavender];
    for (let i = 0; i < 46; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 13 + Math.random() * 10.5;
      const petal = new THREE.Mesh(
        new THREE.SphereGeometry(0.24 + Math.random() * 0.18, 8, 6),
        mat(flowerColors[i % flowerColors.length], { roughness: 1 }),
      );
      petal.position.set(Math.cos(a) * r, 1.16, Math.sin(a) * r);
      petal.scale.y = 0.7;
      island.add(petal);
    }

    this.scene.add(island);
  }

  private glow(color: string, intensity = 1) {
    const m = new THREE.MeshStandardMaterial({
      color: new THREE.Color(color),
      emissive: new THREE.Color(color),
      emissiveIntensity: intensity,
      roughness: 0.4,
    });
    this.emissiveMats.push(m);
    return m;
  }

  /* ----------------------------- 摩天轮 ----------------------------- */
  private buildFerrisWheel() {
    const group = new THREE.Group();
    group.position.set(0, 1.39, 0);
    group.rotation.y = 0.72;

    const hubY = 8.6;
    const radius = 6.6;

    const standMat = mat("#E9B7A6");
    // 支架
    [-1, 1].forEach((s) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, hubY, 10), standMat);
      leg.position.set(s * 2.1, hubY / 2, 0);
      leg.rotation.z = s * -0.24;
      group.add(leg);
    });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.7, 0.5, 20), mat("#E7C9A4"));
    base.position.y = 0.1;
    group.add(base);

    const wheel = new THREE.Group();
    wheel.position.y = hubY;

    // 外圈
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.17, 10, 72),
      mat(PALETTE.pinkDeep),
    );
    wheel.add(ring);

    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.86, 0.07, 8, 64),
      mat("#F6D3C6"),
    );
    wheel.add(innerRing);

    // 辐条
    const spokeMat = mat("#F0C9B6");
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, radius, 6), spokeMat);
      spoke.position.set((Math.cos(a) * radius) / 2, (Math.sin(a) * radius) / 2, 0);
      spoke.rotation.z = a - Math.PI / 2;
      wheel.add(spoke);
    }

    // 轮毂
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.9, 20), mat("#F3C9B8"));
    hub.rotation.x = Math.PI / 2;
    wheel.add(hub);
    const hubGlow = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12), this.glow("#FFD966", 0.2));
    hubGlow.position.z = 0.5;
    wheel.add(hubGlow);
    this.lampBulbs.push(hubGlow);

    // 座舱
    const cabinColors = [PALETTE.pink, PALETTE.mint, PALETTE.yellow, PALETTE.lavender, "#FFD9C7"];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const cabin = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 1.35, 1.15),
        mat(cabinColors[i % cabinColors.length], { roughness: 0.7 }),
      );
      cabin.add(body);
      const roof = new THREE.Mesh(
        new THREE.CylinderGeometry(0.82, 0.82, 0.22, 12),
        mat("#FFF6E6", { roughness: 0.6 }),
      );
      roof.position.y = 0.78;
      cabin.add(roof);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), this.glow("#FFE28A", 0.2));
      bulb.position.y = -0.82;
      cabin.add(bulb);
      this.cabinBulbs.push(bulb);

      cabin.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
      wheel.add(cabin);
    }

    group.add(wheel);
    group.userData = { href: "/park/ferris", label: "摩天轮 · 她的美照馆" };
    this.wheel = wheel;
    this.pickables.push(group);
    this.scene.add(group);
  }

  /* ---------------------------- 旋转木马 ---------------------------- */
  private buildCarousel() {
    const group = new THREE.Group();
    group.position.set(12.5, 1.05, 6.5);
    group.scale.setScalar(0.8);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.9, 0.5, 32), mat("#EBD3B4"));
    base.position.y = 0.25;
    group.add(base);

    const deck = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.2, 0.3, 32), mat("#FFF1DC"));
    deck.position.y = 0.62;
    group.add(deck);

    const spin = new THREE.Group();
    spin.position.y = 0.75;

    // 中央柱
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 5.2, 16), mat("#F6D8BE"));
    pillar.position.y = 2.6;
    spin.add(pillar);

    // 顶棚（条纹贴图）
    const roofTex = makeStripeTexture(PALETTE.pink, "#FFF6E6");
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(5.9, 2.6, 24, 1, true),
      new THREE.MeshStandardMaterial({
        map: roofTex,
        roughness: 0.85,
        side: THREE.DoubleSide,
      }),
    );
    roof.position.y = 5.4;
    spin.add(roof);

    const roofTrim = new THREE.Mesh(
      new THREE.TorusGeometry(5.9, 0.16, 8, 48),
      mat(PALETTE.pinkDeep),
    );
    roofTrim.rotation.x = Math.PI / 2;
    roofTrim.position.y = 4.15;
    spin.add(roofTrim);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 10), this.glow("#FFD966", 0.2));
    finial.position.y = 6.9;
    spin.add(finial);
    this.lampBulbs.push(finial);

    // 木马
    const horseColors = [PALETTE.mint, PALETTE.yellow, "#FFD9C7", PALETTE.lavender, PALETTE.mint, PALETTE.pink];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 4.4, 8), mat("#DCC3A2"));
      pole.position.set(Math.cos(a) * 3.7, 2.85, Math.sin(a) * 3.7);
      spin.add(pole);

      const horse = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.42, 0.95, 6, 10),
        mat(horseColors[i], { roughness: 0.7 }),
      );
      body.rotation.z = Math.PI / 2;
      horse.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), mat(horseColors[i]));
      head.position.set(0.72, 0.36, 0);
      horse.add(head);
      const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.62), mat(PALETTE.pinkDeep));
      saddle.position.y = 0.4;
      horse.add(saddle);
      horse.position.set(Math.cos(a) * 3.7, 2.3 + (i % 2) * 0.35, Math.sin(a) * 3.7);
      horse.rotation.y = -a + Math.PI / 2;
      spin.add(horse);
    }

    // 顶棚小灯
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), this.glow("#FFE28A", 0.2));
      bulb.position.set(Math.cos(a) * 5.75, 4.05, Math.sin(a) * 5.75);
      spin.add(bulb);
      this.cabinBulbs.push(bulb);
    }

    group.add(spin);
    group.userData = { href: "/park/carousel", label: "旋转木马 · 搞笑轮转馆" };
    this.carousel = spin;
    this.pickables.push(group);
    this.scene.add(group);
  }

  /* ----------------------------- 过山车 ----------------------------- */
  private buildCoaster() {
    const group = new THREE.Group();

    const points: THREE.Vector3[] = [
      new THREE.Vector3(-20.5, 3.4, -11.3),
      new THREE.Vector3(-7.6, 8.8, -19.7),
      new THREE.Vector3(7.6, 4.2, -20.7),
      new THREE.Vector3(19.2, 9.6, -7.6),
      new THREE.Vector3(21.6, 3.2, 10.4),
      new THREE.Vector3(7.6, 7.4, 19.7),
      new THREE.Vector3(-6.5, 3.6, 20.7),
      new THREE.Vector3(-19.4, 8.4, 9.1),
    ];
    const curve = new THREE.CatmullRomCurve3(points, true, "catmullrom", 0.4);
    this.coasterCurve = curve;

    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 320, 0.24, 8, true),
      mat(PALETTE.lavender, { roughness: 0.55 }),
    );
    group.add(tube);

    // 双轨：再复制一条稍微抬高的细轨
    const railPoints = points.map((p) => p.clone().setY(p.y + 0.5));
    const railCurve = new THREE.CatmullRomCurve3(railPoints, true, "catmullrom", 0.4);
    const rail = new THREE.Mesh(
      new THREE.TubeGeometry(railCurve, 260, 0.08, 6, true),
      mat("#C9B6E4"),
    );
    group.add(rail);

    // 支柱
    const supportMat = mat("#D9C6AE");
    for (let i = 0; i < 14; i++) {
      const t = i / 14;
      const p = curve.getPointAt(t);
      if (p.y < 2) continue;
      const h = p.y - 1.1;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, h, 6), supportMat);
      pole.position.set(p.x, 1.1 + h / 2, p.z);
      group.add(pole);
    }

    // 车厢
    const cartGroup = new THREE.Group();
    const cartBody = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.72, 1.05), mat(PALETTE.pinkDeep, { roughness: 0.6 }));
    cartGroup.add(cartBody);
    const cartTop = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.22, 0.9), mat("#FFF6E6"));
    cartTop.position.y = 0.45;
    cartGroup.add(cartTop);
    group.add(cartGroup);
    this.cart = cartBody;
    (group as THREE.Group & { cartGroup?: THREE.Group }).cartGroup = cartGroup;

    group.userData = { href: "/park/coaster", label: "过山车 · 回忆车厢" };
    this.coaster = group;
    this.pickables.push(group);
    this.scene.add(group);
  }

  /* ------------------------------ 云 ------------------------------ */
  private buildClouds() {
    const cloudMats = [
      new THREE.MeshStandardMaterial({
        color: new THREE.Color("#FFFFFF"),
        roughness: 1,
        transparent: true,
        opacity: 0.94,
      }),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color("#FFF4F8"),
        roughness: 1,
        transparent: true,
        opacity: 0.9,
      }),
    ];

    for (let i = 0; i < 26; i++) {
      const cloud = new THREE.Group();
      const puffs = 5 + Math.floor(Math.random() * 4);
      for (let j = 0; j < puffs; j++) {
        const r = 2.2 + Math.random() * 2.6;
        const puff = new THREE.Mesh(
          new THREE.SphereGeometry(r, 14, 10),
          cloudMats[j % 2],
        );
        puff.name = "cloudPuff";
        puff.position.set(
          (Math.random() - 0.5) * 9,
          (Math.random() - 0.5) * 2.4,
          (Math.random() - 0.5) * 7,
        );
        puff.scale.y = 0.72;
        cloud.add(puff);
      }
      const a = (i / 26) * Math.PI * 2 + Math.random() * 0.3;
      const rad = 56 + Math.random() * 40;
      // 一部分放在岛的下方，填满画面下缘
      const below = i % 4 === 0;
      const finalRad = below ? rad * 1.05 : rad;
      cloud.position.set(
        Math.cos(a) * finalRad,
        below ? -40 - Math.random() * 12 : -12 + Math.random() * 26,
        Math.sin(a) * finalRad,
      );
      const s = 0.8 + Math.random() * 0.9;
      cloud.scale.setScalar(s);
      cloud.userData = {
        a,
        rad,
        y: cloud.position.y,
        speed: 0.006 + Math.random() * 0.01,
        phase: Math.random() * Math.PI * 2,
      };
      this.clouds.push(cloud);
      this.scene.add(cloud);
    }
  }

  /* ---------------------------- 热气球 ---------------------------- */
  private buildBalloons() {
    const colors = [PALETTE.pink, PALETTE.mint, PALETTE.yellow, PALETTE.lavender, "#FFD9C7"];
    const spots: [number, number, number][] = [
      [-42, 24, -34],
      [38, 30, -30],
      [46, 17, 24],
      [-36, 16, 36],
      [9, 36, 42],
    ];

    spots.forEach(([x, y, z], i) => {
      const balloon = new THREE.Group();
      const envelope = new THREE.Mesh(
        new THREE.SphereGeometry(1.7, 20, 16),
        mat(colors[i % colors.length], { roughness: 0.75 }),
      );
      envelope.scale.y = 1.15;
      balloon.add(envelope);

      const stripe = new THREE.Mesh(
        new THREE.TorusGeometry(2.05, 0.12, 8, 32),
        mat("#FFF6E6"),
      );
      stripe.rotation.x = Math.PI / 2;
      stripe.position.y = -0.1;
      balloon.add(stripe);

      const basket = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.9), mat(PALETTE.wood));
      basket.position.y = -3.1;
      balloon.add(basket);

      const ropeMat = new THREE.LineBasicMaterial({ color: 0xdcc3a2 });
      for (let k = 0; k < 3; k++) {
        const ang = (k / 3) * Math.PI * 2;
        const g = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(Math.cos(ang) * 0.42, -2.8, Math.sin(ang) * 0.42),
          new THREE.Vector3(Math.cos(ang) * 0.3, -1.9, Math.sin(ang) * 0.3),
        ]);
        balloon.add(new THREE.Line(g, ropeMat));
      }

      balloon.position.set(x, y, z);
      balloon.userData = { baseY: y, phase: Math.random() * Math.PI * 2, speed: 0.4 + Math.random() * 0.4 };
      this.balloons.push(balloon);
      this.scene.add(balloon);
    });
  }

  /* ----------------------------- 路灯 ----------------------------- */
  private buildLamps() {
    const count = 8;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + 0.2;
      const r = 18.2;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.9, 8), mat("#DCC3A2"));
      pole.position.set(x, 2.55, z);
      this.scene.add(pole);

      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), this.glow("#FFD966", 0.2));
      bulb.position.set(x, 4.1, z);
      this.scene.add(bulb);
      this.lampBulbs.push(bulb);

      const glowSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: makeGlowTexture(),
          color: 0xffe9a8,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      glowSprite.position.set(x, 4.1, z);
      glowSprite.scale.setScalar(3.4);
      glowSprite.name = "lampGlow";
      this.scene.add(glowSprite);
    }
  }

  /* ---------------------------- 萤火虫 ---------------------------- */
  private buildFireflies() {
    const count = 260;
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 6 + Math.random() * 26;
      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 1] = 1.5 + Math.random() * 18;
      positions[i * 3 + 2] = Math.sin(a) * r;
      seeds[i * 2] = Math.random() * Math.PI * 2;
      seeds[i * 2 + 1] = 0.4 + Math.random() * 1.1;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("seed", new THREE.BufferAttribute(seeds, 2));

    const material = new THREE.PointsMaterial({
      size: 1.05,
      map: makeGlowTexture(),
      color: new THREE.Color("#FFFACD"),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });

    this.fireflies = new THREE.Points(geo, material);
    this.fireflies.name = "fireflies";
    this.scene.add(this.fireflies);
  }


  /* -------------------------- 四个可点建筑 -------------------------- */
  private buildSpots() {
    const makeGlow = (c: string, i = 0.2) => this.glow(c, i);
    const defs = [
      { build: buildDessertShop, pos: SPOT_LAYOUT.dessert, scale: 1.3 },
      { build: buildMarketStall, pos: SPOT_LAYOUT.market, scale: 1.3 },
      { build: buildPostbox, pos: SPOT_LAYOUT.mailbox, scale: 1.35 },
      { build: buildClawMachine, pos: SPOT_LAYOUT.claw, scale: 1.15 },
    ];

    defs.forEach(({ build, pos, scale }) => {
      const spot = build(makeGlow);
      spot.group.position.copy(pos);
      // 正面朝向广场
      spot.group.rotation.y = Math.atan2(-pos.x, -pos.z);
      spot.group.scale.setScalar(scale);

      // 透明点击盒：点建筑周围一点也能命中
      const hitbox = new THREE.Mesh(
        new THREE.BoxGeometry(5.4, 5, 5.4),
        new THREE.MeshBasicMaterial({
          transparent: true,
          opacity: 0,
          depthWrite: false,
        }),
      );
      hitbox.position.y = 2.6;
      spot.group.add(hitbox);

      this.scene.add(spot.group);
      this.pickables.push(spot.group);

      spot.bulbs.forEach((b) => this.cabinBulbs.push(b));

      spot.floaters?.forEach((f) => {
        f.userData.baseY = f.position.y;
        f.userData.phase = (f.userData.phase as number) ?? Math.random() * 6.28;
        f.userData.amp = (f.userData.amp as number) ?? 0.18;
        this.floaters.push(f);
      });

      if (spot.light) {
        const lamp = new THREE.PointLight(new THREE.Color(spot.light.color), 0, 16, 2);
        lamp.position.copy(pos).add(spot.light.position);
        this.scene.add(lamp);
        this.spotLights.push(lamp);
      }
    });
  }

  /* --------------------------- 两个角色 --------------------------- */
  private buildCharacters() {
    const inward = (base: THREE.Vector3, dist: number) => {
      const dir = new THREE.Vector3(-base.x, 0, -base.z).normalize();
      return base.clone().add(dir.multiplyScalar(dist));
    };

    const stops: RoamStop[] = [
      { pos: inward(SPOT_LAYOUT.dessert, 3.9), dwell: 6.5, behavior: "peek", label: "甜品站" },
      { pos: inward(SPOT_LAYOUT.market, 4.1), dwell: 5.5, behavior: "sway", label: "手作市集" },
      { pos: inward(SPOT_LAYOUT.mailbox, 3.4), dwell: 4.5, behavior: "bob", label: "许愿邮筒" },
      { pos: inward(SPOT_LAYOUT.claw, 3.6), dwell: 5, behavior: "bob", label: "抓娃娃机" },
      { pos: new THREE.Vector3(6.5, 0, 5.5), dwell: 3, behavior: "bob" },
      { pos: new THREE.Vector3(-6.5, 0, 6.5), dwell: 3, behavior: "bob" },
      { pos: new THREE.Vector3(-2, 0, -6.6), dwell: 2.5, behavior: "sway" },
      { pos: new THREE.Vector3(2.4, 0, 7.6), dwell: 2.5, behavior: "bob" },
      { pos: new THREE.Vector3(7.6, 0, -2.2), dwell: 3, behavior: "bob" },
      { pos: new THREE.Vector3(-7.2, 0, -2.4), dwell: 3, behavior: "sway" },
    ];
    stops.forEach((s) => {
      s.pos.y = 1.05;
    });

    const beeStops: RoamStop[] = stops.map((s, i) => ({
      ...s,
      pos: s.pos.clone().add(new THREE.Vector3(i % 2 ? 0.9 : -0.9, 0, i % 2 ? -0.7 : 0.7)),
      dwell: Math.max(3, s.dwell - 1.2),
      behavior: i === 0 ? "bob" : s.behavior,
    }));

    const obstacles = [
      // 摩天轮搬到正中，站位要让开
      { pos: new THREE.Vector3(0, 0, 0), radius: 4.6 },
      { pos: new THREE.Vector3(12.5, 0, 6.5), radius: 5.2 },
      { pos: SPOT_LAYOUT.dessert.clone(), radius: 3.6 },
      { pos: SPOT_LAYOUT.market.clone(), radius: 3.6 },
      { pos: SPOT_LAYOUT.mailbox.clone(), radius: 2.6 },
      { pos: SPOT_LAYOUT.claw.clone(), radius: 3.2 },
    ];

    const pig = createPig();
    this.scene.add(pig.group);
    this.pigRoamer = new Roamer(pig, stops, obstacles, {
      speed: 1.45,
      minRadius: 3.2,
      maxRadius: 20,
      scale: 1.5,
      phase: 0,
      groundAt: plazaLift,
    });
    this.roamers.push(this.pigRoamer);

    const bee = createBee();
    this.scene.add(bee.group);
    this.beeRoamer = new Roamer(bee, beeStops, obstacles, {
      speed: 1.85,
      minRadius: 3.2,
      maxRadius: 20.5,
      flyHeight: 0.85,
      scale: 1.3,
      phase: 2,
      groundAt: plazaLift,
    });
    this.roamers.push(this.beeRoamer);
  }

  private buildComposer() {
    const size = this.renderer.getSize(new THREE.Vector2());
    this.composer = new EffectComposer(this.renderer);
    this.composer.setSize(size.x, size.y);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(
      new THREE.Vector2(size.x, size.y),
      MODE_PRESET.day.bloom,
      MODE_PRESET.day.bloomRadius,
      MODE_PRESET.day.bloomThreshold,
    );
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
  }

  /* ------------------------------ 交互 ------------------------------ */
  private bindEvents() {
    this.canvas.addEventListener("pointermove", this.handlePointerMove);
    this.canvas.addEventListener("pointerdown", this.handlePointerDown);
    window.addEventListener("resize", this.resize);
  }

  private handlePointerMove = (e: PointerEvent) => {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  };

  private handlePointerDown = () => {
    if (!this.hovered || !this.onPick) return;
    const hit = this.pickables.find((p) => p.userData.href === this.hovered);
    if (!hit) return;
    this.onPick(hit.userData.href as string, hit.userData.label as string);
  };

  setOnPick(cb: PickHandler) {
    this.onPick = cb;
  }

  setAutoRotate(on: boolean) {
    this.controls.autoRotate = on;
  }

  /* --------------------------- 角色操控 --------------------------- */
  setControlMode(mode: "auto" | "pig" | "bee" | "both") {
    this.controlMode = mode;
    const pigOn = mode === "pig" || mode === "both";
    const beeOn = mode === "bee" || mode === "both";
    this.pigRoamer?.setManual(pigOn);
    this.beeRoamer?.setManual(beeOn);
  }

  setMoveInput(x: number, z: number) {
    if (this.controlMode === "pig" || this.controlMode === "both") {
      this.pigRoamer?.setInput(x, z);
    }
    if (this.controlMode === "bee" || this.controlMode === "both") {
      this.beeRoamer?.setInput(x, z);
    }
  }

  jumpCharacter() {
    if (this.controlMode === "pig" || this.controlMode === "both") this.pigRoamer?.jump();
    if (this.controlMode === "bee" || this.controlMode === "both") this.beeRoamer?.jump();
  }

  actCharacter(kind: "spin" | "dance") {
    if (this.controlMode === "pig" || this.controlMode === "both") this.pigRoamer?.play(kind);
    if (this.controlMode === "bee" || this.controlMode === "both") this.beeRoamer?.play(kind);
  }

  /* ------------------------------ 模式 ------------------------------ */
  setMode(mode: LightMode, instant = false) {
    this.mode = mode;
    this.target = MODE_PRESET[mode];

    if (instant) {
      this.current.skyTop.set(this.target.skyTop);
      this.current.skyBottom.set(this.target.skyBottom);
      this.current.skyExp = this.target.skyExp;
      this.current.hemi = this.target.hemi;
      this.current.dir = this.target.dir;
      this.current.ambient = this.target.ambient;
      this.current.lamp = this.target.lamp;
      this.current.bulb = this.target.bulb;
      this.current.firefly = this.target.firefly;
      this.current.bloom = this.target.bloom;
      this.current.fogNear = this.target.fog?.near ?? 0;
      this.current.fogFar = this.target.fog?.far ?? 0;
      this.applyCurrent(true);
    }
  }

  private applyCurrent(k: number | boolean = 1) {
    const t = typeof k === "number" ? k : k ? 1 : 0;

    this.skyMat.uniforms.topColor.value.copy(this.current.skyTop);
    this.skyMat.uniforms.bottomColor.value.copy(this.current.skyBottom);
    this.skyMat.uniforms.exponent.value = this.current.skyExp;

    this.hemi.intensity = this.current.hemi;
    this.dirLight.intensity = this.current.dir;
    this.ambient.intensity = this.current.ambient;

    const bulbs = [...this.lampBulbs, ...this.cabinBulbs];
    const emissive = 0.4 + this.current.bulb * 3.4;
    bulbs.forEach((b) => {
      const m = b.material as THREE.MeshStandardMaterial;
      if (m.emissiveIntensity !== undefined) m.emissiveIntensity = emissive;
    });

    const fireMat = this.fireflies.material as THREE.PointsMaterial;
    fireMat.opacity = this.current.firefly * 0.95;
    this.fireflies.visible = this.current.firefly > 0.02;

    this.scene.traverse((o) => {
      if (o.name === "lampGlow") {
        const m = (o as THREE.Sprite).material as THREE.SpriteMaterial;
        m.opacity = this.current.lamp * 0.5;
        o.visible = this.current.lamp > 0.02;
      }
    });

    for (const l of this.spotLights) {
      l.intensity = this.current.lamp * 15;
      l.visible = this.current.lamp > 0.02;
    }

    if (this.bloom) {
      this.bloom.strength = this.current.bloom;
      this.bloom.radius = THREE.MathUtils.lerp(this.bloom.radius, this.target.bloomRadius, t);
      this.bloom.threshold = THREE.MathUtils.lerp(
        this.bloom.threshold,
        this.target.bloomThreshold,
        t,
      );
    }

    // 雾：始终存在，按模式平滑过渡；无雾模式把远平面推到很远，等于没有
    const fog = this.scene.fog as THREE.Fog | null;
    if (fog) {
      if (this.target.fog) {
        fog.color.lerp(new THREE.Color(this.target.fog.color), t);
        fog.near = THREE.MathUtils.lerp(fog.near, this.target.fog.near, t);
        fog.far = THREE.MathUtils.lerp(fog.far, this.target.fog.far, t);
      } else {
        fog.color.lerp(new THREE.Color("#FFF3E3"), t);
        fog.near = THREE.MathUtils.lerp(fog.near, 320, t);
        fog.far = THREE.MathUtils.lerp(fog.far, 620, t);
      }
    }

    // 日 / 月
    if (this.celestial) {
      const cel = CELESTIAL[this.mode];
      const targetPos = new THREE.Vector3(...cel.pos);
      this.celestial.position.lerp(targetPos, t);
      const s = THREE.MathUtils.lerp(this.celestial.scale.x, cel.scale, t);
      this.celestial.scale.setScalar(s);
      this.celestialDisc.material.color.lerp(new THREE.Color(cel.color), t);
      const glowMat = this.celestialGlow.material as THREE.SpriteMaterial;
      glowMat.color.lerp(new THREE.Color(cel.color), t);
      glowMat.opacity = THREE.MathUtils.lerp(glowMat.opacity, cel.glow, t);
    }
  }

  private lerpToward(k: number) {
    const t = this.target;
    this.current.skyTop.lerp(new THREE.Color(t.skyTop), k);
    this.current.skyBottom.lerp(new THREE.Color(t.skyBottom), k);
    this.current.skyExp = THREE.MathUtils.lerp(this.current.skyExp, t.skyExp, k);
    this.current.hemi = THREE.MathUtils.lerp(this.current.hemi, t.hemi, k);
    this.current.dir = THREE.MathUtils.lerp(this.current.dir, t.dir, k);
    this.current.ambient = THREE.MathUtils.lerp(this.current.ambient, t.ambient, k);
    this.current.lamp = THREE.MathUtils.lerp(this.current.lamp, t.lamp, k);
    this.current.bulb = THREE.MathUtils.lerp(this.current.bulb, t.bulb, k);
    this.current.firefly = THREE.MathUtils.lerp(this.current.firefly, t.firefly, k);
    this.current.bloom = THREE.MathUtils.lerp(this.current.bloom, t.bloom, k);
    this.skyMat.uniforms.topColor.value.copy(this.current.skyTop);
    this.skyMat.uniforms.bottomColor.value.copy(this.current.skyBottom);
  }

  /* ------------------------------ 循环 ------------------------------ */
  private loop = () => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    const now = performance.now();
    const dt = this.lastTime ? Math.min((now - this.lastTime) / 1000, 0.1) : 0.016;
    this.lastTime = now;
    this.elapsed += dt;
    const time = this.elapsed;

    const blend = 1 - Math.exp(-dt * 4.6);
    this.lerpToward(blend);
    this.applyCurrent(blend);

    // 摩天轮 & 木马
    if (this.wheel) this.wheel.rotation.z -= dt * 0.18;
    if (this.carousel) this.carousel.rotation.y += dt * 0.22;

    // 过山车车厢
    if (this.coasterCurve) {
      const t = (time * 0.045) % 1;
      const p = this.coasterCurve.getPointAt(t);
      const cartGroup = (this.coaster as unknown as { cartGroup?: THREE.Group }).cartGroup;
      if (cartGroup) {
        cartGroup.position.copy(p);
        const tangent = this.coasterCurve.getTangentAt(t);
        cartGroup.lookAt(p.clone().add(tangent));
      }
    }

    // 云朵漂移
    for (const cloud of this.clouds) {
      const d = cloud.userData as { a: number; rad: number; y: number; speed: number; phase: number };
      d.a += dt * d.speed;
      cloud.position.x = Math.cos(d.a) * d.rad;
      cloud.position.z = Math.sin(d.a) * d.rad;
      cloud.position.y = d.y + Math.sin(time * 0.5 + d.phase) * 0.9;
    }

    // 热气球上下
    for (const b of this.balloons) {
      const d = b.userData as { baseY: number; phase: number; speed: number };
      b.position.y = d.baseY + Math.sin(time * d.speed + d.phase) * 1.6;
      b.rotation.z = Math.sin(time * d.speed * 0.6 + d.phase) * 0.05;
    }

    // 萤火虫流动
    if (this.fireflies.visible) {
      const pos = this.fireflies.geometry.attributes.position as THREE.BufferAttribute;
      const seeds = this.fireflies.geometry.attributes.seed as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const s = seeds.getX(i);
        const amp = seeds.getY(i);
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        pos.setXYZ(
          i,
          x + Math.sin(time * 0.6 * amp + s) * 0.012,
          y + Math.cos(time * 0.9 * amp + s * 1.7) * 0.016,
          z + Math.cos(time * 0.5 * amp + s * 0.6) * 0.012,
        );
        // 偶尔闪一下
        void y;
      }
      pos.needsUpdate = true;
      (this.fireflies.material as THREE.PointsMaterial).opacity =
        this.current.firefly * (0.75 + Math.sin(time * 2.2) * 0.2);
    }

    // 角色漫游
    for (const r of this.roamers) r.update(dt, time);

    // 两只角色互相推开，避免叠模
    if (this.pigRoamer && this.beeRoamer) {
      const a = this.pigRoamer.position;
      const b = this.beeRoamer.position;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const d = Math.hypot(dx, dz);
      const min = 1.15;
      if (d > 0.0001 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const nz = dz / d;
        a.x -= nx * push;
        a.z -= nz * push;
        b.x += nx * push;
        b.z += nz * push;
      }
    }

    // 漂浮装饰（信封、蝴蝶）
    for (const f of this.floaters) {
      const d = f.userData as { baseY: number; phase: number; amp: number };
      f.position.y = d.baseY + Math.sin(time * 1.5 + d.phase) * d.amp;
      f.rotation.z = Math.sin(time * 0.9 + d.phase) * 0.14;
    }

    // 拾取
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.pickables, true);
    let nextHover: string | null = null;
    let nextLabel: string | null = null;
    if (hits.length) {
      let o: THREE.Object3D | null = hits[0].object;
      while (o && !o.userData.href) o = o.parent;
      if (o?.userData.href) {
        nextHover = o.userData.href as string;
        nextLabel = (o.userData.label as string) || nextHover;
      }
    }
    if (nextHover !== this.hovered) {
      this.hovered = nextHover;
      this.canvas.style.cursor = nextHover ? "pointer" : "grab";
      this.canvas.dispatchEvent(
        new CustomEvent("park-hover", { detail: nextLabel }),
      );
    }

    this.controls.update();

    if (this.composer && this.current.bloom > 0.02) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  };

  resize = () => {
    const w = this.canvas.clientWidth || 1;
    const h = this.canvas.clientHeight || 1;
    const aspect = w / h;
    this.camera.aspect = aspect;
    // 竖屏时放宽视野，避免浮岛被裁掉
    this.camera.fov = THREE.MathUtils.clamp(45 / Math.min(1, aspect * 1.15), 45, 66);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.composer?.setSize(w, h);
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.canvas.removeEventListener("pointermove", this.handlePointerMove);
    this.canvas.removeEventListener("pointerdown", this.handlePointerDown);
    window.removeEventListener("resize", this.resize);
    this.controls.dispose();
    this.scene.traverse((o) => {
      const anyO = o as THREE.Mesh;
      if (anyO.geometry) anyO.geometry.dispose();
      const m = (anyO as THREE.Mesh).material;
      if (Array.isArray(m)) m.forEach((mm) => mm.dispose());
      else if (m) (m as THREE.Material).dispose();
    });
    this.composer?.dispose();
    this.renderer.dispose();
  }
}










