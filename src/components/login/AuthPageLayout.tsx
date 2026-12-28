import { ReactNode } from "react";
import Link from "next/link";

import AuthBackground from "@/components/login/AuthBackground";

/** 로그인으로 돌아가는 링크와 제목이 있는 인증 화면 틀 */
export default function AuthPageLayout({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="relative isolate flex flex-1 flex-col px-5 pb-10 pt-6">
      <AuthBackground />

      <div className="mx-auto w-full max-w-md">
        <header className="mb-6">
          <Link
            className="inline-flex items-center gap-1 text-sm text-zinc-500 dark:text-zinc-400"
            href="/auth/login"
          >
            <span aria-hidden>‹</span> 로그인으로
          </Link>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-zinc-800 dark:text-zinc-50">
            {title}
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            {description}
          </p>
        </header>

        {children}
      </div>
    </div>
  );
}
