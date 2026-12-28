"use client";

import { usePathname } from "next/navigation";
import clsx from "clsx";

import BottomNav from "@/components/common/NavBar";
import IosInstallBanner from "@/components/common/IosInstallBanner";
import LoginGuard from "@/components/common/LoginGuard";
import NativeGestures from "@/components/common/NativeGestures";
import ServiceWorkerRegister from "@/components/common/ServiceWorkerRegister";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // 로그인 · 회원가입 화면에서는 메뉴를 숨기고, 메뉴 자리도 비우지 않는다.
  const isAuthPage = usePathname().startsWith("/auth");

  return (
    <div className="flex">
      {/* <div>flex</div> */}
      <div
        className={clsx(
          "relative min-h-dvh w-full min-w-0",
          isAuthPage
            ? "flex flex-col pt-[env(safe-area-inset-top)] [&>.app-page-enter]:flex [&>.app-page-enter]:flex-1 [&>.app-page-enter]:flex-col"
            : "mx-auto max-w-md p-4 pt-[calc(env(safe-area-inset-top)+1rem)] md:max-w-3xl md:px-8 lg:ml-60 lg:mr-auto lg:max-w-6xl lg:px-10 lg:py-8",
        )}
      >
        {/* 당겨서 새로고침 · 밀어서 뒤로 가기 */}
        <NativeGestures />
        <ServiceWorkerRegister />
        {/* 아이폰 상태 표시줄(시계 · 배터리) 뒤로 글이 비쳐 보이지 않게 가린다 */}
        <div
          aria-hidden
          className="pointer-events-none fixed inset-x-0 top-0 z-40 bg-background/90 backdrop-blur-md"
          style={{ height: "env(safe-area-inset-top)" }}
        />
        <LoginGuard>{children}</LoginGuard>
        <IosInstallBanner />
        {/* Footer */}
        {/* 로그인하지 않았으면 LoginGuard 가 로그인 화면으로 보낸다. */}
        {!isAuthPage && <BottomNav />}
      </div>
    </div>
  );
}
