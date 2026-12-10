"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Card, CardBody, Spinner } from "@heroui/react";
import { ChevronLeftIcon } from "@heroicons/react/24/outline";
import clsx from "clsx";

import { Notice, NoticeCategory, fetchNoticeListApi } from "@/apis/noticeApi";
import NoticeListItem from "@/components/notice/NoticeListItem";

const FILTERS: ("전체" | NoticeCategory)[] = [
  "전체",
  "공지",
  "행사",
  "회비",
  "봉사",
];

export default function NoticePage() {
  const [noticeList, setNoticeList] = useState<Notice[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("전체");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    fetchNoticeListApi()
      .then(setNoticeList)
      .catch((error: Error) => setErrorMessage(error.message))
      .finally(() => setIsLoading(false));
  }, []);

  const filteredList = useMemo(
    () =>
      filter === "전체"
        ? noticeList
        : noticeList.filter((notice) => notice.category === filter),
    [filter, noticeList],
  );

  return (
    <div className="pb-4 lg:max-w-4xl">
      <header className="flex items-center gap-1 py-2">
        <Link aria-label="홈으로" className="-ml-1 p-1 lg:hidden" href="/home">
          <ChevronLeftIcon className="size-5" />
        </Link>
        <div>
          <h1 className="text-lg font-bold text-[#005197] dark:text-blue-300">
            공지사항
          </h1>
          <p className="text-xs font-light text-color_text_highlight">
            청년회 소식을 한눈에 확인해요.
          </p>
        </div>
      </header>

      <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
        {FILTERS.map((item) => (
          <button
            key={item}
            className={clsx(
              "shrink-0 rounded-full px-3.5 py-1.5 text-sm transition-colors",
              filter === item
                ? "bg-[#005197] text-white dark:bg-blue-500"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-slate-800 dark:text-gray-300",
            )}
            type="button"
            onClick={() => setFilter(item)}
          >
            {item}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      ) : (
        <Card className="mt-4 w-full">
          <CardBody className="py-1">
            {filteredList.length === 0 ? (
              <p className="py-16 text-center text-sm text-gray-400">
                {errorMessage || "아직 등록된 공지가 없어요."}
              </p>
            ) : (
              <ul className="flex flex-col divide-y divide-gray-100 dark:divide-slate-800">
                {filteredList.map((notice) => (
                  <li key={notice.id}>
                    <NoticeListItem notice={notice} />
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      )}
    </div>
  );
}
