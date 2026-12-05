import { redirect } from "next/navigation";
import Gate from "@/components/Gate";
import { isVisitor } from "@/lib/auth";
import { IS_STATIC } from "@/lib/static";
import { getData } from "@/lib/store";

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
