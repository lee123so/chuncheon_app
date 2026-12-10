"use client";

import { ReactNode } from "react";

/** 홈의 바로가기 카드 (출석 체크 · 오늘의 만나) */
export default function SubCard({
  title,
  contnet,
  icon,
  tone = "blue",
}: {
  title: string;
  contnet: ReactNode;
  icon: ReactNode;
  tone?: "blue" | "amber";
}) {
  return (
    <div className="app-card app-pressable flex h-full min-h-[148px] flex-col justify-between p-4 active:!scale-[0.97] active:!opacity-90">
      <div
        className={
          tone === "blue"
            ? "flex size-11 items-center justify-center rounded-2xl bg-[#E8F1FF] text-[#2B6CD4] dark:bg-[#2B6CD4]/20 dark:text-[#7DB0FF]"
            : "flex size-11 items-center justify-center rounded-2xl bg-[#FFF4DC] text-[#E8A317] dark:bg-[#E8A317]/20 dark:text-[#FFC94D]"
        }
      >
        {icon}
      </div>
      <div className="mt-3">
        <p className="text-[17px] font-bold tracking-[-0.01em] text-foreground">
          {title}
        </p>
        <p className="mt-1 whitespace-pre-line text-[13px] leading-snug text-default-500">
          {contnet}
        </p>
      </div>
    </div>
  );
}
