"use client";

import { ReactNode } from "react";

/** 탭 화면 맨 위의 큰 제목 (앱의 큰 제목처럼) */
export default function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <header className="flex items-end justify-between gap-2 pb-1 pt-2">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="app-large-title">{title}</h1>
        {description && <p className="app-subtitle">{description}</p>}
      </div>
      {action}
    </header>
  );
}
