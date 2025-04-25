
import '@/styles/globals.css'
import { Providers } from './providers';
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html suppressHydrationWarning lang="ko">
         <head>
        {/* manifest.json 파일 연결 */}
        <link rel="manifest" href="/manifest.json" crossOrigin="use-credentials"></link>
        {/* 테마 색상 설정 */}
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <meta name="theme-color" content="#9aa7f9" />
        {/* 추가적인 메타 태그들 */}
      </head>
      <body className=" font-pretendard text-foreground bg-background">
        <Providers >{children}</Providers></body>
    </html>
  );
}
