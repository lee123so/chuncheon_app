export type AppTheme = "light" | "dark";

/** 지금 앱에 보이는 테마를 서버(manifest)에 알려 주는 쿠키 */
export const THEME_COOKIE = "app-theme";

/**
 * manifest 를 읽기 전에 쿠키를 맞춰 두는 스크립트.
 * 처음 연 사람도 휴대폰 설정에 맞는 색으로 앱이 설치되게 한다.
 * ("theme" 은 next-themes 가 고른 값을 저장하는 이름)
 */
export const themeCookieScript = `try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.cookie="${THEME_COOKIE}="+t+"; path=/; max-age=31536000; samesite=lax"}catch(e){}`;

export const themeColors: Record<
  AppTheme,
  { background: string; bottomBar: string }
> = {
  // background: 화면 배경 · 상태 표시줄
  // bottomBar: 하단 탭이 배경 위에 비쳐 보이는 색 (NavBar 의 배경색과 맞춘다)
  light: { background: "#F2F4F6", bottomBar: "#FDFDFE" },
  dark: { background: "#000000", bottomBar: "#18181A" },
};
