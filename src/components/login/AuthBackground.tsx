import Image from "next/image";

/** 로그인 · 회원가입 화면 뒤에 깔리는 은은한 배경 (그라데이션 + 큰 로고 워터마크) */
export default function AuthBackground() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
    >
      <div className="absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-sky-100/80 via-sky-50/40 to-transparent dark:from-sky-900/30 dark:via-sky-950/10" />
      <div className="absolute -top-20 -left-16 h-56 w-56 rounded-full bg-sky-200/40 blur-3xl dark:bg-sky-700/20" />
      <Image
        alt=""
        className="absolute -right-16 top-6 opacity-[0.08] dark:opacity-[0.06]"
        height={208}
        src="/logo1.svg"
        width={220}
      />
    </div>
  );
}
