/**
 * 앱 전체 색 · 모서리 · 그림자.
 * 배경은 옅은 회색, 카드는 흰색(다크 모드는 검정 배경 + 짙은 회색 카드)으로
 * 휴대폰 앱처럼 카드가 또렷하게 떠 보이게 한다.
 */
const sharedLayout = {
  radius: { small: "10px", medium: "14px", large: "20px" },
  boxShadow: {
    small: "0 1px 2px rgba(15, 23, 42, 0.04)",
    medium:
      "0 1px 3px rgba(15, 23, 42, 0.05), 0 4px 16px rgba(15, 23, 42, 0.04)",
    large: "0 8px 30px rgba(15, 23, 42, 0.10)",
  },
};

export const hero_config = {
  layout: sharedLayout,
  themes: {
    light: {
      layout: {},
      colors: {
        default: { foreground: "#1C1917", DEFAULT: "#d4d4d8" },
        main: { foreground: "#FAFAF9", DEFAULT: "#002E62" },
        main_500: { foreground: "#FAFAF9", DEFAULT: "#002E62" },
        main_400: { foreground: "#FAFAF9", DEFAULT: "#4C6C91" },
        main_300: { foreground: "#292524", DEFAULT: "#99ABC0" },
        primary: { foreground: "#FAFAF9", DEFAULT: "#002E62" },
        secondary: { foreground: "#FAFAF9", DEFAULT: "#44638D" },
        success: { foreground: "#FAFAF9", DEFAULT: "#17c964" },
        warning: { foreground: "#292524", DEFAULT: "#facc15" },
        danger: { foreground: "#FAFAF9", DEFAULT: "#f31260" },
        background: "#F2F4F6",
        foreground: "#191F28",
        content1: { DEFAULT: "#FFFFFF", foreground: "#191F28" },
        content2: { DEFAULT: "#F4F5F7", foreground: "#191F28" },
        content3: { DEFAULT: "#E9EBEE", foreground: "#191F28" },
        content4: { DEFAULT: "#DDE0E4", foreground: "#191F28" },
        divider: "rgba(17, 24, 39, 0.08)",
        mono_000: "#ffffff",
        mono_050: "#FAFAF9",
        mono_100: "#F5F5F4",
        mono_200: "#E7E5E4",
        mono_300: "#A6A09B",
        mono_400: "#79716B",
        mono_500: "#57534D",
        mono_600: "#44403B",
        mono_700: "#292524",
        mono_800: "#1C1917",
        mono_900: "#0C0A09",
        focus: "#002E62",
        overlay: "#000000",
      },
    },
    dark: {
      layout: {
        boxShadow: {
          small: "none",
          medium: "none",
          large: "0 8px 30px rgba(0, 0, 0, 0.5)",
        },
      },
      colors: {
        default: { foreground: "#ffffff", DEFAULT: "#3A3A3C" },
        main: { foreground: "#F9F9F8", DEFAULT: "#002E62" },
        main_500: { foreground: "#F9F9F8", DEFAULT: "#002E62" },
        main_400: { foreground: "#F9F9F8", DEFAULT: "#4C6C91" },
        main_300: { foreground: "#292524", DEFAULT: "#99ABC0" },
        primary: { foreground: "#FFFFFF", DEFAULT: "#3B82F6" },
        secondary: { foreground: "#F9F9F8", DEFAULT: "#99ABC0" },
        success: { foreground: "#F9F9F8", DEFAULT: "#17c964" },
        warning: { foreground: "#292524", DEFAULT: "#facc15" },
        danger: { foreground: "#F9F9F8", DEFAULT: "#f31260" },
        background: "#000000",
        foreground: "#F2F2F7",
        content1: { DEFAULT: "#1C1C1E", foreground: "#F2F2F7" },
        content2: { DEFAULT: "#2C2C2E", foreground: "#F2F2F7" },
        content3: { DEFAULT: "#3A3A3C", foreground: "#F2F2F7" },
        content4: { DEFAULT: "#48484A", foreground: "#F2F2F7" },
        divider: "rgba(255, 255, 255, 0.10)",
        mono_000: "#000000",
        mono_050: "#141414",
        mono_100: "#1E1E1E",
        mono_200: "#2A2A2A",
        mono_300: "#7C746F",
        mono_400: "#B1AAA4",
        mono_500: "#D5D1CC",
        mono_600: "#E6E4E2",
        mono_700: "#F4F3F2",
        mono_800: "#F9F9F8",
        mono_900: "#F5F5F5",
        focus: "#3B82F6",
        overlay: "#000000",
      },
    },
  },
};
