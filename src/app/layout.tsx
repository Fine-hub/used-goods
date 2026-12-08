import type { Metadata, Viewport } from "next";
import "./globals.css";
import { assertProductionSecrets } from "@/security/production";

assertProductionSecrets();

export const metadata: Metadata = {
  title: "同城二手家具",
  description: "小区二手家具交易：发帖、购买、物业审核、送货与广告",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "二手家具" },
};

export const viewport: Viewport = {
  themeColor: "#c46a2d",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
