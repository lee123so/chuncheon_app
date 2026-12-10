"use client";

import { ReactNode, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Spinner } from "@heroui/react";

import {
  getSession,
  isSupabaseConnected,
  onSessionChange,
} from "@/apis/supabaseAuth";

/** 로그인 없이 볼 수 있는 화면 (로그인 · 회원가입) */
const isPublicPath = (pathname: string) => pathname.startsWith("/auth");

/**
 * 회원 전용 화면 잠금.
 *
 * 로그인 · 회원가입 화면을 뺀 모든 화면은 로그인한 회원만 볼 수 있다.
 * 로그인하지 않았으면 /auth/login?next=지금화면 으로 보내고,
 * 로그인하면 원래 보던 화면으로 돌아온다.
 * 로그아웃하거나 로그인이 만료되면 그 자리에서 바로 로그인 화면으로 보낸다.
 *
 * 화면을 가려도 데이터는 Supabase 정책(RLS)이 따로 지킨다.
 * Supabase 가 연결되지 않은 체험 모드에서는 잠그지 않는다.
 */
export default function LoginGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isPublic = isPublicPath(pathname);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);

  useEffect(() => {
    const sync = () => setIsLoggedIn(Boolean(getSession()?.accessToken));

    sync();

    return onSessionChange(sync);
  }, []);

  const isLocked = isSupabaseConnected && !isPublic && isLoggedIn === false;

  useEffect(() => {
    if (!isLocked) return;
    const next = `${pathname}${window.location.search}`;

    router.replace(`/auth/login?next=${encodeURIComponent(next)}`);
  }, [isLocked, pathname, router]);

  if (!isSupabaseConnected || isPublic) return <>{children}</>;

  if (!isLoggedIn) {
    return (
      <div className="flex justify-center py-20">
        <Spinner
          label={
            isLoggedIn === false
              ? "로그인 화면으로 이동하고 있어요"
              : "로그인 정보를 확인하고 있어요"
          }
        />
      </div>
    );
  }

  return <>{children}</>;
}
