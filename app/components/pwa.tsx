"use client";

import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export default function PwaConnect() {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [iosHint, setIosHint] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const isMobile = /iphone|ipad|android|mobile/i.test(navigator.userAgent);
    const dismissed = localStorage.getItem("tunan-install-dismissed") === "1";
    if (isMobile && !standalone && !dismissed) {
      if (/iphone|ipad/i.test(navigator.userAgent)) {
        setIosHint(true);
        setVisible(true);
      }
    }
    const handler = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
      if (!dismissed) setVisible(true);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  async function install() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setVisible(false);
    setInstallPrompt(null);
  }

  function close() {
    setVisible(false);
    localStorage.setItem("tunan-install-dismissed", "1");
  }

  if (!visible) return null;

  return (
    <div className="install-app-banner" role="dialog" aria-label="安装兔南外卖 App">
      <span className="install-app-icon">🐰</span>
      <div>
        <strong>把兔南装到手机桌面</strong>
        <small>{iosHint ? "点浏览器“分享” → “添加到主屏幕”" : "下次点餐更快，像原生 App 一样使用"}</small>
      </div>
      {!iosHint && <button type="button" className="install-app-button" onClick={() => void install()}><Download size={15} /> 安装</button>}
      <button type="button" className="install-app-close" onClick={close} aria-label="关闭安装提示"><X size={15} /></button>
    </div>
  );
}
