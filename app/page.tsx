import { redirect } from "next/navigation";
import Gate from "@/components/Gate";
import { isVisitor } from "@/lib/auth";
import { IS_STATIC } from "@/lib/static";
import { getData } from "@/lib/store";

/* 数据实时来自数据库：不做静态预渲染 */
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function GatePage() {
  const data = await getData();
  const authed = IS_STATIC ? false : await isVisitor();
  const c = data.config;

  return (
    <Gate
      herName={c.her_name}
      title={c.title}
      subtitle={c.subtitle}
      welcome={c.welcome_text}
      hint={c.gate_hint}
      birthday={c.birthday}
      authed={authed}
    />
  );
}
