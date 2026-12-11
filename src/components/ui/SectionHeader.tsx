import Link from "next/link";
import { ReactNode } from "react";

import { RightArrowIcon } from "@/config/icons";

/** 묶음 제목 + 오른쪽 "전체 보기" 링크 */
export default function SectionHeader({
  title,
  href,
  linkLabel = "전체 보기",
  action,
  className = "",
}: {
  title: ReactNode;
  href?: string;
  linkLabel?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex items-center justify-between pb-3 ${className}`}>
      <h2 className="app-section-title">{title}</h2>
      {href ? (
        <Link
          className="-mr-1 flex items-center gap-0.5 rounded-full px-1 py-1 text-[13px] font-medium text-default-500 active:opacity-60"
          href={href}
        >
          {linkLabel}
          <RightArrowIcon height={14} width={14} />
        </Link>
      ) : (
        action
      )}
    </div>
  );
}
