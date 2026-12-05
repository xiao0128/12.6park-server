import AdminLogin from "@/components/AdminLogin";
import AdminPanel from "@/components/AdminPanel";
import { isAdmin } from "@/lib/auth";
import { getData } from "@/lib/store";
import { IS_STATIC } from "@/lib/static";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (IS_STATIC) {
    return (
      <main style={{ padding: "80px 24px", textAlign: "center", fontFamily: "serif", color: "#6d5347" }}>
        <h1 style={{ fontSize: 22, marginBottom: 12 }}>这是静态导出版</h1>
        <p style={{ lineHeight: 1.9, fontSize: 14 }}>
          GitHub Pages 只能放静态文件，后台需要服务器，所以这里没有后台上。
          <br />
          需要改内容的话，在本地运行项目、打开 /admin 修改后重新导出即可。
        </p>
      </main>
    );
  }

  const admin = await isAdmin();
  if (!admin) return <AdminLogin />;

  const data = await getData();
  const safe = {
    ...data,
    config: {
      ...data.config,
      password: "",
      admin_password: "",
    },
  };

  return <AdminPanel data={safe} />;
}
