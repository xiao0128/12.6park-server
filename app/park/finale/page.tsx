import FinaleScene from "@/components/FinaleScene";
import GuestUpload from "@/components/GuestUpload";
import { getData } from "@/lib/store";

export default async function FinalePage() {
  const data = await getData();
  const c = data.config;

  return (
    <>
      <FinaleScene
        title={c.bless_title}
        text={c.bless_text}
        signature={c.bless_signature}
        herName={c.her_name}
      />
      <div className="zone-body wrap">
        <GuestUpload zone="finale" title="放一张到这里" hint="烟花下拍到的，也可以留在这里。" />
      </div>
    </>
  );
}
