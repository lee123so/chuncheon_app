"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { discardEmptyKakaoAccountApi } from "@/apis/kakaoAuthApi";
import { logout } from "@/apis/memberApi";
import { getSession } from "@/apis/supabaseAuth";
import AuthBackground from "@/components/login/AuthBackground";
import RegisterForm from "@/components/login/RegisterForm";

/** 카카오로 처음 로그인한 회원이 인적사항을 적는 화면 */
export default function CompleteProfilePage() {
  const router = useRouter();

  useEffect(() => {
    const session = getSession();

    if (!session) router.replace("/auth/login");
    else if (!session.needsProfile) router.replace("/home");
  }, [router]);

  const handleUseEmail = async () => {
    await discardEmptyKakaoAccountApi();
    await logout();
    router.replace("/auth/login?next=/profile");
  };

  return (
    <div className="relative isolate flex flex-1 flex-col px-5 pb-10 pt-6">
      <AuthBackground />

      <div className="mx-auto w-full max-w-md">
        <header className="mb-6">
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-zinc-800 dark:text-zinc-50">
            거의 다 됐어요
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            카카오 로그인이 됐어요. 청년회 활동에 필요한 정보만 적어주세요.
          </p>
          <div className="mt-4 rounded-large bg-white/70 p-4 text-sm text-zinc-600 dark:bg-zinc-900/60 dark:text-zinc-300">
            전에 이메일로 가입하셨나요? 여기서 새로 적지 말고 이메일로 로그인해
            주세요.
            <button
              className="mt-2 block font-semibold text-sky-700 dark:text-sky-300"
              type="button"
              onClick={handleUseEmail}
            >
              이메일로 로그인하기
            </button>
          </div>
        </header>

        <RegisterForm mode="complete" />
      </div>
    </div>
  );
}
