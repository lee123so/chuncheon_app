"use client";

import { ReactNode } from "react";
import Link from "next/link";
import { ChevronLeftIcon } from "@heroicons/react/24/outline";

/** 탭 화면 맨 위의 큰 제목 (앱의 큰 제목처럼) */
export default function PageHeader({
  title,
  description,
  action,
  backHref,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  /** 하단 탭에 없는 화면이면 돌아갈 곳 (휴대폰 · 태블릿에서만 보인다) */
  backHref?: string;
}) {
  return (
    <header className="flex items-end justify-between gap-2 pb-1 pt-2">
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex items-center gap-1">
          {backHref && (
            <Link
              aria-label="뒤로"
              className="app-back-btn lg:hidden"
              href={backHref}
            >
              <ChevronLeftIcon className="size-5" />
            </Link>
          )}
          <h1 className="app-large-title">{title}</h1>
        </div>
        {description && <p className="app-subtitle">{description}</p>}
      </div>
      {action}
    </header>
  );
}
