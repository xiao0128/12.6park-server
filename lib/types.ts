/* ==========================================================================
   数据模型 —— 对应 PRD 第 15 节
   ========================================================================== */

export type MediaType = "image" | "video";

export type ZoneId =
  | "ferris"
  | "coaster"
  | "carousel"
  | "dessert"
  | "market"
  | "mailbox"
  | "claw"
  | "finale";

export interface GalleryItem {
  id: string;
  zone: ZoneId;
  /** 分区 / 站点 / 车厢 */
  sub_zone?: string;
  type: MediaType;
  url: string;
  thumb_url?: string;
  /** Live Photo 的动态部分（实况视频） */
  motion_url?: string;
  caption?: string;
  order: number;
  year?: string;
  /** 视频封面 */
  poster?: string;
  status?: "draft" | "published";
}

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
  memory_note?: string;
  order: number;
  updated_at?: string;
}

export interface VisitorCheckState {
  done: boolean;
  note: string;
  updated_at: string;
}

export interface Letter {
  id: string;
  direction: "to_her" | "from_her";
  content: string;
  author_label?: string;
  status: "draft" | "submitted" | "read" | "replied";
  notified: boolean;
  created_at: string;
}

export interface SiteConfig {
  her_name: string;
  his_name: string;
  title: string;
  subtitle: string;
  welcome_text: string;
  gate_hint: string;
  bless_title: string;
  bless_text: string;
  bless_signature: string;
  password: string;
  admin_password: string;
  music_url: string;
  /** 过山车车厢说明，按车厢 id 覆盖（c2019…c2026） */
  cabin_notes?: Record<string, string>;
  birthday: string;
  notify_channel: "backend_only" | "wechat_webhook" | "email";
  /** 中心广场上小蜜蜂的引导语 */
  plaza_guide: string;
  /** 各场馆页头的一句话（key 为场馆 id） */
  zone_notes: Record<string, string>;
  /** 中心广场大标题（整句） */
  plaza_title: string;
  /** 标题里要标红的片段 */
  plaza_title_highlight: string;
  /** 标题下面那行小字 */
  plaza_sub: string;
  /** 逛园三步卡片 */
  plaza_steps: { title: string; text: string }[];
  /** 底部导航的字（home / sky / 各场馆 id） */
  dock_labels: Record<string, string>;
  /** 各场馆的副标题，如「她的美照馆」 */
  zone_roles: Record<string, string>;
}

export interface Station {
  id: string;
  name: string;
  note: string;
  year: string;
}

export interface CoasterCar {
  id: string;
  name: string;
  year: string;
  note: string;
}

export interface SiteData {
  config: SiteConfig;
  items: GalleryItem[];
  checklist: ChecklistItem[];
  letters: Letter[];
  visits: VisitLog[];
}

export interface VisitLog {
  id: string;
  kind: "enter" | "zone" | "checklist" | "letter" | "finale";
  detail?: string;
  at: string;
}

export interface ZoneMeta {
  id: ZoneId;
  href: string;
  name: string;
  role: string;
  tag: string;
  illust: string;
  /** 场馆页头专用插画（不填就用 illust） */
  heroIllust?: string;
  accent: string;
  blurb: string;
  /** 地图上的位置（百分比） */
  x: number;
  y: number;
  /** 地图标记尺寸 */
  size: "sm" | "md" | "lg";
}

export const ZONES: ZoneMeta[] = [
  {
    id: "ferris",
    href: "/park/ferris",
    name: "摩天轮",
    role: "她的美照馆",
    tag: "你是主角",
    illust: "/illust/ferris.svg",
    accent: "#F9C3B8",
    blurb: "一格座舱，一张只有你的照片。转到最高处时，整个园区都在你脚下。",
    x: 21,
    y: 20,
    size: "lg",
  },
  {
    id: "coaster",
    href: "/park/coaster",
    name: "过山车",
    role: "回忆车厢",
    tag: "",
    illust: "/illust/coaster.svg",
    accent: "#E6DCF5",
    blurb: "一节车厢装一年。从 2019 一路俯冲到现在，风声里全是我们的合照。",
    x: 76,
    y: 16,
    size: "lg",
  },
  {
    id: "carousel",
    href: "/park/carousel",
    name: "旋转木马",
    role: "搞笑轮转馆",
    tag: "笑到扶不住",
    illust: "/illust/carousel.svg",
    accent: "#FFE9B8",
    blurb: "专门收藏你笑到表情管理失败的那些瞬间。转一圈，笑一次。",
    x: 15,
    y: 50,
    size: "md",
  },
  {
    id: "dessert",
    href: "/park/dessert",
    name: "甜品站",
    role: "纪念日与礼物",
    tag: "甜的那部分",
    illust: "/illust/dessert.svg",
    accent: "#FFD9D2",
    blurb: "互送过的小东西，和一起吃过的那些饭。甜的部分都记在这里。",
    x: 84,
    y: 48,
    size: "md",
  },
  {
    id: "market",
    href: "/park/market",
    name: "手作市集",
    role: "100 件小事",
    tag: "我们的清单",
    illust: "/illust/market.svg",
    accent: "#F0D5A7",
    blurb: "一百件想和你一起做的事。做到的盖章，没做到的留给你来勾。",
    x: 30,
    y: 68,
    size: "lg",
  },
  {
    id: "mailbox",
    href: "/park/mailbox",
    name: "许愿邮筒",
    role: "想说没说出口的",
    tag: "给彼此的信",
    illust: "/illust/mailbox.svg",
    accent: "#F7BDB2",
    blurb: "我给她的信一直放在里面。你的那封，投进去我就收得到。",
    x: 30,
    y: 71,
    size: "md",
  },
  {
    id: "claw",
    href: "/park/claw",
    name: "抓娃娃机",
    role: "手气与惊喜",
    tag: "抓一个给你",
    illust: "/illust/claw.svg",
    accent: "#FFD9D2",
    blurb: "投一个币，把娃娃抓上来。抓到的娃娃背后，是一张属于我们的照片。",
    x: 60,
    y: 73,
    size: "md",
  },
  {
    id: "finale",
    href: "/park/finale",
    name: "星空烟花广场",
    role: "终点祝福",
    tag: "最后一句",
    illust: "/illust/finale.svg",
    accent: "#CDC3E4",
    blurb: "逛完全园，天就黑了。有些话，我想在烟花底下慢慢说给你听。",
    x: 85,
    y: 76,
    size: "lg",
  },
];



