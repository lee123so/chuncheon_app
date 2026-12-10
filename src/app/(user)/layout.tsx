"use client";

import BottomNav from "@/components/common/NavBar";
import IosInstallBanner from "@/components/common/IosInstallBanner";
import LoginGuard from "@/components/common/LoginGuard";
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
      <div className="relative mx-auto min-h-dvh w-full max-w-md p-4 md:max-w-3xl md:px-8 lg:ml-60 lg:mr-auto lg:max-w-6xl lg:px-10 lg:py-8">
        <LoginGuard>{children}</LoginGuard>
        <IosInstallBanner />
        {/* Footer */}
        {/* 로그인하지 않았으면 LoginGuard 가 로그인 화면으로 보낸다. */}
        {!isAuthPage && <BottomNav />}
      </div>
    </div>
  );
}
