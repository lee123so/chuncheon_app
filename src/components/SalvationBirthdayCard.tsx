"use client";

import { useEffect, useState } from "react";
import { Avatar, Card, CardBody, Chip } from "@heroui/react";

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
    <Card className="w-full overflow-hidden" shadow="sm">
      <CardBody className="gap-3 bg-gradient-to-br from-amber-50 to-rose-50 p-4 dark:from-amber-950/30 dark:to-rose-950/20">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-color_text_sub dark:text-zinc-200">
            🎂 이번 달 구원생월자
          </p>
          {!isMemberConnected && (
            <span className="text-[10px] text-zinc-400">샘플 포함</span>
          )}
        </div>

        {isLoading && (
          <p className="py-2 text-xs text-zinc-400">불러오는 중…</p>
        )}
        {!isLoading && birthdayList.length === 0 && (
          <p className="py-2 text-xs text-zinc-400">
            이번 달 구원생월자가 아직 없어요.
          </p>
        )}

        <ul className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
          {birthdayList.map((item) => {
            const isToday = item.day === today;

            return (
              <li
                key={`${item.name}-${item.day}`}
                className="flex w-[72px] shrink-0 flex-col items-center gap-1 text-center"
              >
                <Avatar
                  classNames={{ name: "whitespace-nowrap text-xs" }}
                  className={isToday ? "ring-2 ring-rose-400" : ""}
                  getInitials={(name) => name.slice(-2)}
                  name={item.name}
                  size="md"
                />
                <span className="w-full truncate text-xs font-medium text-zinc-700 dark:text-zinc-100">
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
                  <span className="whitespace-nowrap text-[10px] text-zinc-400">
                    {item.month}.{item.day}
                    {item.years > 0 && ` · ${item.years}주년`}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </CardBody>
    </Card>
  );
}
