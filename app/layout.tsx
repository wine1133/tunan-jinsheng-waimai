import type { Metadata, Viewport } from "next";
import "./globals.css";
import PwaConnect from "./components/pwa";

export const metadata: Metadata = {
  title: "兔南今生外卖 · 手机点餐 App",
  description: "兔南今生外卖：认真做饭，准时送到。支持手机安装、在线点餐、订单查询和商家经营。",
  applicationName: "兔南今生外卖",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "兔南外卖" },
  formatDetection: { telephone: false },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f7f2e8",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}<PwaConnect /></body>
    </html>
  );
}
