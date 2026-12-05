import { redirect } from "next/navigation";
import TopBar from "@/components/TopBar";
import ZoneDock from "@/components/ZoneDock";
import { isVisitor } from "@/lib/auth";
import { IS_STATIC } from "@/lib/static";
import StaticGuard from "@/components/StaticGuard";
import { getData } from "@/lib/store";

/* 数据实时来自数据库：不做静态预渲染 */
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function ParkLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!IS_STATIC) {
    const authed = await isVisitor();
    if (!authed) redirect("/");
  }
  const data = await getData();

  return (
    <div className="park-layout">
      {IS_STATIC ? <StaticGuard /> : null}
      <TopBar
        title={data.config.title}
        herName={data.config.her_name}
        musicUrl={data.config.music_url}
      />
      <main className="park-main">{children}</main>
      <ZoneDock labels={data.config.dock_labels || {}} />
      <footer className="park-foot">
        {data.config.title} · 只为一个人开张
      </footer>
    </div>
  );
}
