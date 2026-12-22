"use client";

import { useEffect } from "react";

/**
 * 서비스 워커(sw.js)를 켠다. 다음에 앱을 열 때 화면 파일을 이 기기에서 바로 꺼내 쓴다.
 * next-pwa 의 자동 등록은 app 폴더 방식(App Router)에서 동작하지 않아 직접 등록한다.
 * 첫 화면을 방해하지 않도록 화면이 다 뜬 뒤에 시작한다.
 */
export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    const register = () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
        // 등록하지 못해도 앱은 그대로 쓸 수 있다.
      });
    };

    if (document.readyState === "complete") {
      register();

      return;
    }
    window.addEventListener("load", register, { once: true });

    return () => window.removeEventListener("load", register);
  }, []);

  return null;
}
