import "@/styles/globals.css";
import { Providers } from "./providers";
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html suppressHydrationWarning lang="ko">
      <head>
        {/* manifest.json 파일 연결 */}
        <link
          rel="manifest"
          href="/manifest.json"
          crossOrigin="use-credentials"
        ></link>
        {/* 테마 색상 설정 */}
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, viewport-fit=cover"
        />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta
          name="apple-mobile-web-app-status-bar-style"
          content="black-translucent"
        />
        {/* 추가적인 메타 태그들 */}
      </head>
      <body className=" font-pretendard text-foreground bg-background">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
