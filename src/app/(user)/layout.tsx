"use client";

import BottomNav from "@/components/common/NavBar";
import IosInstallBanner from "@/components/common/IosInstallBanner";
import { usePathname } from "next/navigation";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // 로그인 · 회원가입 화면에서는 하단 탭을 숨긴다.
  const isAuthPage = usePathname().startsWith("/auth");

  return (
    <div className="flex">
      {/* <div>flex</div> */}
      <div className="max-w-md w-full  min-h-dvh p-4 relative ">
        {children}
        <IosInstallBanner />
        {/* Footer */}
        {!isAuthPage && <BottomNav />}
      </div>
    </div>
  );
}
