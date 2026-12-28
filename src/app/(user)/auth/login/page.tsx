import Image from "next/image";

import AuthBackground from "@/components/login/AuthBackground";
import LoginForm from "@/components/login/LoginForm";

export default function LoginPage() {
  return (
    <div className="relative isolate flex flex-1 flex-col px-6 pb-8 pt-16 md:justify-center md:py-10">
      <AuthBackground />

      <div className="mx-auto w-full max-w-md">
        <header className="flex flex-col items-center text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white shadow-md ring-1 ring-sky-100 dark:bg-zinc-900 dark:ring-zinc-800">
            <Image
              priority
              alt="춘천교회 청년회 로고"
              height={46}
              src="/logo1.svg"
              width={48}
            />
          </div>
          <h1 className="mt-5 text-2xl font-bold tracking-tight text-zinc-800 dark:text-zinc-50">
            춘천교회 청년회
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            청년회에서의 즐거운 교제, 함께해요
          </p>
        </header>

        <main className="mt-10">
          <LoginForm />
        </main>
      </div>
    </div>
  );
}
