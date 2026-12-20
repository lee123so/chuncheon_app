"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/** 앱이 켜져 있는 동안 새 버전이 있는지 확인하는 간격 */
const CHECK_INTERVAL_MS = 5 * 60 * 1000;
/** 이만큼 뒤로 가 있다가 돌아오면 새 버전을 바로 확인한다. */
const MIN_HIDDEN_MS = 10_000;

/**
 * 새 버전이 배포되면 이미 켜져 있는 앱(특히 홈 화면에 추가한 앱)도 곧바로 새 버전으로 바꾼다.
 *
 * 홈 화면 앱은 껐다 켜도 실제로는 뒤에 살아 있는 경우가 많아서, 그냥 두면
 * 예전 화면 코드를 며칠씩 계속 쓰기도 한다. 그래서
 * - 앱을 다시 앞으로 가져올 때와 5분마다 서버에 새 버전이 있는지 물어본다.
 * - 새 버전(서비스 워커)이 자리를 잡으면 화면을 한 번 새로 불러온다.
 *   단, 글을 쓰는 중에는 건드리지 않고, 다음에 화면을 옮기거나 앱을 뒤로 보낼 때 바꾼다.
 */
export default function AppUpdater() {
  const pathname = usePathname();
  const pendingReload = useRef(false);
  const firstPath = useRef(pathname);

  // 화면을 옮길 때 기다리던 새 버전이 있으면 그때 새로 불러온다.
  useEffect(() => {
    if (pathname === firstPath.current) return;
    firstPath.current = pathname;
    if (pendingReload.current) window.location.reload();
  }, [pathname]);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const sw = navigator.serviceWorker;
    // 처음 설치될 때(원래 서비스 워커가 없었을 때)는 새로 불러올 필요가 없다.
    let hadController = Boolean(sw.controller);
    let hiddenAt = 0;

    const isBusy = () => {
      const active = document.activeElement as HTMLElement | null;

      if (!active) return false;
      if (active.isContentEditable) return true;

      return ["INPUT", "TEXTAREA", "SELECT"].includes(active.tagName);
    };

    const reloadSoon = () => {
      if (document.visibilityState === "hidden" || !isBusy()) {
        window.location.reload();
      } else {
        pendingReload.current = true;
      }
    };

    const checkForUpdate = () => {
      sw.getRegistration()
        .then((registration) => registration?.update())
        .catch(() => {
          // 인터넷이 끊겼으면 다음에 다시 확인한다.
        });
    };

    const handleControllerChange = () => {
      if (!hadController) {
        hadController = true;

        return;
      }
      reloadSoon();
    };

    const handleVisibility = () => {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
        if (pendingReload.current) window.location.reload();

        return;
      }
      if (hiddenAt && Date.now() - hiddenAt > MIN_HIDDEN_MS) checkForUpdate();
    };

    sw.addEventListener("controllerchange", handleControllerChange);
    document.addEventListener("visibilitychange", handleVisibility);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") checkForUpdate();
    }, CHECK_INTERVAL_MS);

    return () => {
      sw.removeEventListener("controllerchange", handleControllerChange);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.clearInterval(timer);
    };
  }, []);

  return null;
}
