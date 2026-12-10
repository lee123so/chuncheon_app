/**
 * 웹앱을 휴대폰 앱처럼 느껴지게 하는 작은 도우미 모음
 */

/** 홈 화면에 설치한 앱으로 실행 중인지 */
export const isStandalone = () => {
  if (typeof window === "undefined") return false;

  return (
    (window.navigator as Navigator & { standalone?: boolean }).standalone ===
      true || window.matchMedia("(display-mode: standalone)").matches
  );
};

/** 아이폰 · 아이패드인지 (데스크톱 UA 를 쓰는 iPadOS 포함) */
export const isIos = () => {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent.toLowerCase();

  return (
    /iphone|ipad|ipod/.test(ua) ||
    (ua.includes("macintosh") && navigator.maxTouchPoints > 1)
  );
};

/**
 * 짧은 진동으로 눌렀다는 느낌을 준다. (안드로이드에서만 동작, 아이폰은 조용히 무시)
 */
export const haptic = (pattern: number | number[] = 8) => {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(pattern);
    }
  } catch {
    // 진동을 지원하지 않으면 무시
  }
};
