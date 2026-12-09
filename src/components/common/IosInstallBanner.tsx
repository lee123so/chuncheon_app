"use client";

import { useEffect, useState } from "react";

const DISMISS_KEY = "iosInstallBannerDismissed";

// iPhone/iPod, 그리고 데스크톱 UA를 쓰는 iPadOS 13+ 까지 감지
const isIos = () => {
  const ua = window.navigator.userAgent.toLowerCase();

  return (
    /iphone|ipad|ipod/.test(ua) ||
    (ua.includes("macintosh") && navigator.maxTouchPoints > 1)
  );
};

// 이미 홈 화면 앱으로 실행 중인지
const isInStandaloneMode = () =>
  (window.navigator as Navigator & { standalone?: boolean }).standalone ===
    true || window.matchMedia("(display-mode: standalone)").matches;

export default function IosInstallBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let dismissed = false;

    try {
      dismissed = localStorage.getItem(DISMISS_KEY) === "1";
    } catch {
      // 사파리 개인정보 보호 모드 등에서 localStorage 접근이 막힐 수 있음
    }
    if (!dismissed && isIos() && !isInStandaloneMode()) {
      setVisible(true);
    }
  }, []);

  const dismiss = () => {
    setVisible(false);
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // 저장에 실패해도 이번 방문에서는 닫힌 상태로 둠
    }
  };

  if (!visible) return null;

  return (
    <div
      aria-label="앱 설치 안내"
      className="fixed left-0 right-0 z-50 mx-auto max-w-md px-4 md:max-w-xl"
      role="dialog"
      style={{ bottom: "calc(env(safe-area-inset-bottom) + 4.8rem)" }}
    >
      <div className="relative rounded-xl bg-blue-500 p-4 pr-10 text-sm text-white shadow-lg">
        <p className="font-bold">홈 화면에 앱을 추가해 보세요</p>
        <p className="mt-1 leading-relaxed">
          Safari 아래쪽의 공유 버튼을 누른 뒤 &quot;홈 화면에 추가&quot;를
          선택하면 앱처럼 바로 열 수 있어요.
        </p>
        <button
          aria-label="안내 닫기"
          className="absolute right-2 top-2 h-8 w-8 rounded-full text-lg leading-none hover:bg-white/20"
          type="button"
          onClick={dismiss}
        >
          ×
        </button>
      </div>
    </div>
  );
}
