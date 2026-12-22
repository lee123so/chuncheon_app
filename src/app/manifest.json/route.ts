import { NextRequest, NextResponse } from "next/server";

import { THEME_COOKIE, themeColors } from "@/config/themeColors";

const manifest = {
  id: "/home",
  name: "백향 청년회",
  short_name: "백향 청년회",
  description: "백향 청년회를 위하여",
  lang: "ko-KR",
  dir: "ltr",
  start_url: "/home",
  scope: "/",
  display: "standalone",
  display_override: ["standalone", "minimal-ui"],
  orientation: "any",
  categories: ["lifestyle", "social"],
  icons: [
    {
      src: "/icon192.png",
      sizes: "192x192",
      type: "image/png",
      purpose: "any",
    },
    {
      src: "/icon512_rounded.png",
      sizes: "512x512",
      type: "image/png",
      purpose: "any",
    },
    {
      src: "/icon192_maskable.png",
      sizes: "192x192",
      type: "image/png",
      purpose: "maskable",
    },
    {
      src: "/icon512_maskable.png",
      sizes: "512x512",
      type: "image/png",
      purpose: "maskable",
    },
  ],
  shortcuts: [
    {
      name: "일정",
      url: "/schedule",
      icons: [
        {
          src: "/icon192.png",
          sizes: "192x192",
        },
      ],
    },
    {
      name: "차량",
      url: "/carpool",
      icons: [
        {
          src: "/icon192.png",
          sizes: "192x192",
        },
      ],
    },
    {
      name: "출석",
      url: "/attendance",
      icons: [
        {
          src: "/icon192.png",
          sizes: "192x192",
        },
      ],
    },
    {
      name: "공지사항",
      url: "/notice",
      icons: [
        {
          src: "/icon192.png",
          sizes: "192x192",
        },
      ],
    },
  ],
};

/**
 * 갤럭시(안드로이드)에 설치한 앱은 하단 탭 아래 제스처 막대 자리를
 * 화면의 theme-color 가 아니라 manifest 의 theme_color 로 칠한다.
 * 그 자리가 띠처럼 보이지 않게 앱에서 고른 테마의 하단 탭 색을 내려 준다.
 */
export function GET(request: NextRequest) {
  const theme =
    request.cookies.get(THEME_COOKIE)?.value === "light" ? "light" : "dark";
  const { background, bottomBar } = themeColors[theme];

  return NextResponse.json(
    { ...manifest, theme_color: bottomBar, background_color: background },
    {
      headers: {
        "Content-Type": "application/manifest+json; charset=utf-8",
        "Cache-Control": "private, no-cache",
        Vary: "Cookie",
      },
    },
  );
}
