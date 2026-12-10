"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Button, Card, CardBody, Chip, Spinner } from "@heroui/react";
import { ChevronLeftIcon } from "@heroicons/react/24/outline";

import { Notice, fetchNoticeApi, formatNoticeDate } from "@/apis/noticeApi";
import { noticeCategoryColor } from "@/components/notice/NoticeListItem";

export default function NoticeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [notice, setNotice] = useState<Notice | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchNoticeApi(id)
      .then(setNotice)
      .catch(() => setNotice(null))
      .finally(() => setIsLoading(false));
  }, [id]);

  return (
    <div className="mx-auto max-w-3xl pb-4">
      <header className="flex items-center gap-1 py-2">
        <Link aria-label="목록으로" className="-ml-1 p-1" href="/notice">
          <ChevronLeftIcon className="size-5" />
        </Link>
        <h1 className="text-lg font-bold text-[#005197] dark:text-blue-300">
          공지사항
        </h1>
      </header>

      {isLoading && (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      )}

      {!isLoading && !notice && (
        <div className="flex flex-col items-center gap-3 py-20">
          <p className="text-sm text-gray-400">공지를 찾을 수 없어요.</p>
          <Button as={Link} color="primary" href="/notice" variant="flat">
            목록으로
          </Button>
        </div>
      )}

      {notice && (
        <Card className="mt-2 w-full">
          <CardBody className="flex flex-col gap-4 p-5 md:p-8">
            <div className="flex flex-col gap-2 border-b border-gray-100 pb-4 dark:border-slate-800">
              <Chip
                className="self-start"
                color={noticeCategoryColor[notice.category]}
                size="sm"
                variant="flat"
              >
                {notice.isPinned ? `📌 ${notice.category}` : notice.category}
              </Chip>
              <h2 className="text-xl font-bold text-gray-800 dark:text-gray-50 md:text-2xl">
                {notice.title}
              </h2>
              <p className="text-xs text-color_text_highlight">
                {notice.author} · {formatNoticeDate(notice.createdAt)}
              </p>
            </div>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-700 dark:text-gray-200 md:text-base">
              {notice.content}
            </p>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
