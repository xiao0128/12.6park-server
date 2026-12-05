import FinaleScene from "@/components/FinaleScene";
import { getData } from "@/lib/store";

export default async function FinalePage() {
  const data = await getData();
  const c = data.config;

  return (
    <FinaleScene
      title={c.bless_title}
      text={c.bless_text}
      signature={c.bless_signature}
      herName={c.her_name}
    />
  );
}
