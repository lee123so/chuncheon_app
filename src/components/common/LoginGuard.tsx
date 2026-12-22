"use client";

import { Fragment, ReactNode, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Spinner } from "@heroui/react";

import {
  getSession,
  isSupabaseConnected,
  onSessionChange,
} from "@/apis/supabaseAuth";
import { DATA_CACHE_EVENT, installDataCache } from "@/lib/dataCache";

// 탭을 옮길 때 이전에 받은 내용을 바로 보여 주도록 fetch 캐시를 켠다.
installDataCache();

/** 화면에 들어온 뒤 이 시간 안에 새 내용이 오면 화면을 새로 그린다. */
const REFRESH_WINDOW_MS = 6_000;

/**
 * 캐시로 먼저 보여 준 화면에 새 내용이 도착하면 화면을 한 번 새로 그린다.
 * 단, 사람이 이미 뭔가를 만지거나(입력·탭·스크롤) 창을 띄워 둔 상태면 건드리지 않는다.
 * (그 경우 새 내용은 다음에 들어올 때 보인다)
 */
const useFreshDataKey = (pathname: string) => {
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const enteredAt = Date.now();
    let touched = false;
    const markTouched = () => {
      // 화면에 들어온 직후의 이벤트(탭 버튼을 누른 손가락)는 무시한다.
      if (Date.now() - enteredAt > 300) touched = true;
    };
    const handleUpdate = () => {
      if (touched) return;
      if (Date.now() - enteredAt > REFRESH_WINDOW_MS) return;
      if (window.scrollY > 80) return;
      if (document.querySelector('[role="dialog"]')) return;
      setRefreshKey((key) => key + 1);
    };
    const events = ["pointerdown", "keydown", "input"] as const;

    events.forEach((name) =>
      window.addEventListener(name, markTouched, { capture: true }),
    );
    window.addEventListener(DATA_CACHE_EVENT, handleUpdate);

    return () => {
      events.forEach((name) =>
        window.removeEventListener(name, markTouched, { capture: true }),
      );
      window.removeEventListener(DATA_CACHE_EVENT, handleUpdate);
    };
  }, [pathname]);

  return refreshKey;
};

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
  const [needsProfile, setNeedsProfile] = useState(false);
  const refreshKey = useFreshDataKey(pathname);

  useEffect(() => {
    const sync = () => {
      const session = getSession();

      setIsLoggedIn(Boolean(session?.accessToken));
      setNeedsProfile(Boolean(session?.needsProfile));
    };

    sync();

    return onSessionChange(sync);
  }, []);

  const isLocked = isSupabaseConnected && !isPublic && isLoggedIn === false;

  useEffect(() => {
    if (!isLocked) return;
    const next = `${pathname}${window.location.search}`;

    router.replace(`/auth/login?next=${encodeURIComponent(next)}`);
  }, [isLocked, pathname, router]);

  // 카카오로 처음 들어온 회원은 인적사항을 먼저 적는다.
  const isProfileMissing = !isPublic && isLoggedIn === true && needsProfile;

  useEffect(() => {
    if (isProfileMissing) router.replace("/auth/complete");
  }, [isProfileMissing, router]);

  const page = <Fragment key={refreshKey}>{children}</Fragment>;

  if (!isSupabaseConnected || isPublic) return page;

  if (!isLoggedIn || isProfileMissing) {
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

  return page;
}
