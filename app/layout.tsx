import type { Metadata, Viewport } from "next";
import "./styles/base.css";
import "./styles/gate.css";
import "./styles/park.css";
import "./styles/zones.css";
import "./styles/skypark.css";
import "./styles/clay.css";
import "./styles/ride.css";
import "./styles/admin.css";
import "./styles/claw.css";
import "./styles/mobile.css";

export const metadata: Metadata = {
  title: "小猪与蜜蜂的游乐园 · 生日游园会",
  description: "一张只为你留着的门票。",
  robots: { index: false, follow: false, nocache: true },
  icons: { icon: "/illust/favicon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#FFF7EC",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Ma+Shan+Zheng&family=Noto+Serif+SC:wght@300;400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <div className="paper-bg" aria-hidden />
        {children}
      </body>
    </html>
  );
}
