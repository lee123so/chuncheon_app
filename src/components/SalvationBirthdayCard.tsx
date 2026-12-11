"use client";

import { useEffect, useState } from "react";
import { Avatar, Chip } from "@heroui/react";

import {
  SalvationBirthday,
  fetchSalvationBirthdayListApi,
  isMemberConnected,
} from "@/apis/memberApi";

/** 홈 화면 위젯: 이번 달 구원생월자 */
export default function SalvationBirthdayCard() {
  const [birthdayList, setBirthdayList] = useState<SalvationBirthday[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const today = new Date().getDate();

  useEffect(() => {
    fetchSalvationBirthdayListApi()
      .then(setBirthdayList)
      .catch(() => setBirthdayList([]))
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <div className="app-card w-full overflow-hidden">
      <div className="flex flex-col gap-3 p-5">
        <div className="flex items-center justify-between">
          <h2 className="app-section-title">이번 달 구원생월자</h2>
          {!isMemberConnected && (
            <span className="rounded-full bg-content2 px-2 py-0.5 text-[11px] text-default-500">
              샘플 포함
            </span>
          )}
        </div>

        {isLoading && (
          <p className="py-2 text-sm text-default-500">불러오는 중…</p>
        )}
        {!isLoading && birthdayList.length === 0 && (
          <p className="py-2 text-sm text-default-500">
            이번 달 구원생월자가 아직 없어요.
          </p>
        )}

        <ul className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
          {birthdayList.map((item) => {
            const isToday = item.day === today;

            return (
              <li
                key={`${item.name}-${item.day}`}
                className="flex w-[72px] shrink-0 flex-col items-center gap-1 text-center"
              >
                <Avatar
                  className={
                    isToday
                      ? "bg-[#FFECEC] text-[#F04452] ring-2 ring-[#F04452] ring-offset-2 ring-offset-content1"
                      : "bg-[#FFF4DC] text-[#B87A00] dark:bg-[#E8A317]/20 dark:text-[#FFC94D]"
                  }
                  classNames={{ name: "whitespace-nowrap text-xs" }}
                  getInitials={(name) => name.slice(-2)}
                  name={item.name}
                  size="lg"
                />
                <span className="w-full truncate text-[13px] font-semibold text-foreground">
                  {item.name}
                </span>
                {isToday ? (
                  <Chip
                    className="h-4 px-1 text-[10px]"
                    color="danger"
                    size="sm"
                  >
                    오늘
                  </Chip>
                ) : (
                  <span className="whitespace-nowrap text-[11px] text-default-500">
                    {item.month}.{item.day}
                    {item.years > 0 && ` · ${item.years}주년`}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
