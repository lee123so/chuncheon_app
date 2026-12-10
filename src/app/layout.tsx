import type { Metadata, Viewport } from "next";

import "@/styles/globals.css";
import { Providers } from "./providers";

// 아이폰 홈 화면 앱을 켤 때 보이는 시작 화면 (기기 크기별)
// [CSS 너비, CSS 높이, 배율]
const IOS_SPLASH: [number, number, number][] = [
  [440, 956, 3],
  [402, 874, 3],
  [430, 932, 3],
  [393, 852, 3],
  [428, 926, 3],
  [390, 844, 3],
  [414, 896, 3],
  [375, 812, 3],
  [414, 896, 2],
  [375, 667, 2],
];

export const metadata: Metadata = {
  title: "백향 청년회",
  description: "백향 청년회를 위하여",
  applicationName: "백향 청년회",
  appleWebApp: {
    capable: true,
    title: "백향 청년회",
    statusBarStyle: "black-translucent",
    startupImage: IOS_SPLASH.map(([w, h, r]) => ({
      url: `/splash/splash-${w * r}x${h * r}.png`,
      media: `(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${r}) and (orientation: portrait)`,
    })),
  },
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
  // 전화번호 · 주소처럼 보이는 글자에 자동으로 링크가 붙지 않게
  formatDetection: { telephone: false, address: false, email: false },
  other: { "mobile-web-app-capable": "yes" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // 키보드가 올라오면 화면 높이를 줄여 입력창이 가려지지 않게
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html suppressHydrationWarning lang="ko">
      <head>
        {/* Vercel 미리보기(로그인 보호)에서도 manifest 를 읽을 수 있게 쿠키를 같이 보낸다 */}
        <link
          crossOrigin="use-credentials"
          href="/manifest.json"
          rel="manifest"
        />
      </head>
      <body className="font-pretendard text-foreground bg-background">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
