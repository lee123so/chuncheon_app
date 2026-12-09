import Link from "next/link";

import AuthBackground from "@/components/login/AuthBackground";
import RegisterForm from "@/components/login/RegisterForm";

export default function RegistrationPage() {
  return (
    <div className="relative isolate -mx-4 -mt-4 flex min-h-dvh flex-col px-5 pb-10 pt-6">
      <AuthBackground />

      <header className="mb-6">
        <Link
          className="inline-flex items-center gap-1 text-sm text-zinc-500 dark:text-zinc-400"
          href="/auth/login"
        >
          <span aria-hidden>‹</span> 로그인으로
        </Link>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-zinc-800 dark:text-zinc-50">
          회원가입
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          청년회 활동에 필요한 정보만 받아요.
        </p>
      </header>

      <RegisterForm />
    </div>
  );
}
