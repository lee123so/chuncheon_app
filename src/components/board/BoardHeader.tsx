"use client";

import { ReactNode } from "react";
import Link from "next/link";
import { ChevronLeftIcon } from "@heroicons/react/24/outline";

export default function BoardHeader({
  title,
  backHref,
  action,
}: {
  title: string;
  backHref: string;
  action?: ReactNode;
}) {
  return (
    <header className="flex items-center justify-between gap-2 py-2">
      <div className="flex min-w-0 items-center gap-1">
        <Link aria-label="뒤로" className="p-1 -ml-1" href={backHref}>
          <ChevronLeftIcon className="size-5" />
        </Link>
        <h1 className="truncate text-lg font-bold text-[#005197] dark:text-blue-300">
          {title}
        </h1>
      </div>
      {action}
    </header>
  );
}
