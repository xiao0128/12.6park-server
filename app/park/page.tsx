import Link from "next/link";
import PlazaMap from "@/components/PlazaMap";
import { getData } from "@/lib/store";

export default async function PlazaPage() {
  const data = await getData();
  const c = data.config;

  const count = (zone: string) =>
    data.items.filter((i) => i.zone === zone).length;

  const doneCount = data.checklist.filter((x) => x.done).length;
  const stats: Record<string, string> = {
    ferris: `${count("ferris")} 张照片`,
    coaster: `${count("coaster")} 张合照`,
    carousel: `${count("carousel")} 张糗照`,
    dessert: `${count("dessert")} 张甜品`,
    market: `${doneCount} / ${data.checklist.length} 件`,
    mailbox: `${data.letters.filter((l) => l.direction === "to_her").length} 封信`,
    finale: "祝福在等你",
  };

  const title = c.plaza_title || `欢迎来到${c.her_name}的游乐园`;
  const hl = c.plaza_title_highlight || "";
  const at = hl ? title.indexOf(hl) : -1;
  const titleNode =
    at >= 0 ? (
      <>
        {title.slice(0, at)}
        <em>{hl}</em>
        {title.slice(at + hl.length)}
      </>
    ) : (
      title
    );

  const steps =
    c.plaza_steps && c.plaza_steps.length
      ? c.plaza_steps
      : [
          { title: "随便逛", text: "九个场馆都在地图上，点哪个都行。" },
          { title: "留点东西", text: "手作市集的一百件小事可以勾选，也可以写下你的注解。" },
          { title: "去广场", text: "逛完之后，到星空烟花广场看那段话。" },
        ];

  return (
    <div className="plaza wrap">
      <header className="plaza__head">
        <span className="eyebrow">park map · 园区导览</span>
        <h1 className="plaza__title">{titleNode}</h1>
        <p className="plaza__desc">{c.plaza_sub || c.welcome_text}</p>
      </header>

      <div className="plaza-top">
        <div className="plaza-hint">
          <div className="plaza-hint__chars" aria-hidden>
            <img src="/illust/pig.png" alt="" />
            <img src="/illust/bee.png" alt="" />
          </div>
          <p className="plaza-hint__bubble">{c.plaza_guide}</p>
        </div>

        <Link href="/park/sky" className="sky-entry">
          <span className="sky-entry__text">
            <span className="sky-entry__kicker">3D · 云上全景</span>
            <span className="sky-entry__title">从云上看看整座园子</span>
            <span className="sky-entry__desc">
              浮在云上的小岛，设施都在上面转。白天、黄昏、夜晚三种光可以换。
            </span>
          </span>
          <span className="btn btn--primary sky-entry__btn">升到云上 →</span>
        </Link>
      </div>

      <PlazaMap
        stats={stats}
        guide={c.plaza_guide}
        notes={c.zone_notes || {}}
        roles={c.zone_roles || {}}
      />

      <section className="plaza-steps">
        {steps.map((s, i) => (
          <div className="plaza-step" key={i}>
            <span className="plaza-step__no">0{i + 1}</span>
            <h3>{s.title}</h3>
            <p>{s.text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
