"use client";

import Link from "next/link";
import { Chip } from "@heroui/react";
import { MegaphoneIcon } from "@heroicons/react/24/outline";

import { Notice, formatNoticeDate, isNewNotice } from "@/apis/noticeApi";

export const noticeCategoryColor: Record<
  Notice["category"],
  "primary" | "success" | "warning" | "secondary"
> = {
  공지: "primary",
  행사: "secondary",
  회비: "warning",
  봉사: "success",
};

export default function NoticeListItem({
  notice,
  compact = false,
}: {
  notice: Notice;
  compact?: boolean;
}) {
  return (
    <Link
      className="flex items-center gap-3 py-3 transition-opacity hover:opacity-70"
      href={`/notice/${notice.id}`}
    >
      <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-gray-100 dark:bg-slate-800">
        <MegaphoneIcon
          className={
            notice.isPinned
              ? "size-6 text-color_warning dark:text-rose-300"
              : "size-6 text-gray-400"
          }
        />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <Chip
            className="h-5 px-0.5 text-[11px]"
            color={noticeCategoryColor[notice.category]}
            size="sm"
            variant="flat"
          >
            {notice.isPinned ? `📌 ${notice.category}` : notice.category}
          </Chip>
          {isNewNotice(notice.createdAt) && (
            <span className="text-[11px] font-bold text-color_error">N</span>
          )}
        </div>
        <p className="mt-0.5 line-clamp-1 text-sm text-gray-800 dark:text-gray-50">
          {notice.title}
        </p>
        {!compact && (
          <span className="text-xs font-light text-color_text_highlight">
            {notice.author} · {formatNoticeDate(notice.createdAt)}
          </span>
        )}
      </div>
    </Link>
  );
}
