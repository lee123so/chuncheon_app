export type AppTheme = "light" | "dark";

/** 앱에서 고른 테마를 서버(manifest)에 알려 주는 쿠키 */
export const THEME_COOKIE = "app-theme";

export const themeColors: Record<
  AppTheme,
  { background: string; bottomBar: string }
> = {
  // background: 화면 배경 · 상태 표시줄
  // bottomBar: 하단 탭이 배경 위에 비쳐 보이는 색 (NavBar 의 배경색과 맞춘다)
  light: { background: "#F2F4F6", bottomBar: "#FDFDFE" },
  dark: { background: "#000000", bottomBar: "#18181A" },
};
