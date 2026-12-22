"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button, Spinner } from "@heroui/react";

import { finishKakaoLoginApi } from "@/apis/kakaoAuthApi";
import { getSession } from "@/apis/supabaseAuth";

/** 카카오 로그인을 마치고 돌아오는 화면 */
export default function AuthCallbackPage() {
  const router = useRouter();
  const isStarted = useRef(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    // code 는 한 번만 쓸 수 있어서 두 번 부르지 않게 막는다.
    if (isStarted.current) return;
    isStarted.current = true;

    finishKakaoLoginApi(window.location.search, window.location.hash)
      .then(({ next, needsProfile }) =>
        router.replace(needsProfile ? "/auth/complete" : next),
      )
      .catch((error) =>
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "카카오 로그인을 하지 못했어요.",
        ),
      );
  }, [router]);

  if (!errorMessage) {
    return (
      <div className="flex min-h-[70dvh] items-center justify-center">
        <Spinner label="카카오로 로그인하고 있어요" />
      </div>
    );
  }

  // 이미 로그인한 채로 카카오를 연결하다 실패했으면 내 정보로 돌려보낸다.
  const isLoggedIn = Boolean(getSession()?.accessToken);

  return (
    <div className="flex min-h-[70dvh] flex-col items-center justify-center gap-5 px-4 text-center">
      <p className="text-sm text-zinc-700 dark:text-zinc-200">{errorMessage}</p>
      <Button
        as={Link}
        color="primary"
        href={isLoggedIn ? "/profile" : "/auth/login"}
        radius="sm"
      >
        {isLoggedIn ? "내 정보로 돌아가기" : "로그인으로 돌아가기"}
      </Button>
    </div>
  );
}
