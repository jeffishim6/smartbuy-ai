import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SmartBuy AI — 智能购物优化平台",
  description: "Find the smartest way to shop. Save more with AI.",
  other: {
    "impact-site-verification": "9cfb7639-efb9-4fdb-b878-141e2036758d",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
