"use client";

import type { ThemeProviderProps } from "next-themes";

import * as React from "react";
import { HeroUIProvider } from "@heroui/system";
import { useRouter } from "next/navigation";
import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";

import AppUpdater from "@/components/common/AppUpdater";
import { THEME_COOKIE, themeColors } from "@/config/themeColors";

export interface ProvidersProps {
  children: React.ReactNode;
  themeProps?: ThemeProviderProps;
}

declare module "@react-types/shared" {
  interface RouterConfig {
    routerOptions: NonNullable<
      Parameters<ReturnType<typeof useRouter>["push"]>[1]
    >;
  }
}

/**
 * 휴대폰 상태 표시줄 · 주소창 색을 지금 앱에 보이는 테마(밝게/어둡게)에 맞춘다.
 * ("휴대폰 설정대로"면 휴대폰을, 직접 골랐으면 고른 테마를 따라간다)
 */
function ThemeColorSync() {
  const { resolvedTheme } = useTheme();

  React.useEffect(() => {
    if (!resolvedTheme) return;
    const theme = resolvedTheme === "dark" ? "dark" : "light";
    const color = themeColors[theme].background;

    document
      .querySelectorAll('meta[name="theme-color"]')
      .forEach((meta) => meta.setAttribute("content", color));
    // 설치한 앱의 제스처 막대 색은 manifest 로만 정할 수 있어 지금 테마를 알려 둔다.
    document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=31536000; samesite=lax`;
  }, [resolvedTheme]);

  return null;
}

export function Providers({ children, themeProps }: ProvidersProps) {
  const router = useRouter();

  return (
    <HeroUIProvider navigate={router.push}>
      <NextThemesProvider enableSystem attribute="class" defaultTheme="system">
        <ThemeColorSync />
        <AppUpdater />
        {children}
      </NextThemesProvider>
    </HeroUIProvider>
  );
}
