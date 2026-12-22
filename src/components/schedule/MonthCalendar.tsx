"use client";

import { Button, Card, CardBody } from "@heroui/react";
import { ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import clsx from "clsx";

import { getScheduleCategoryLabel } from "@/apis/scheduleApi";
import { ScheduleItem } from "@/data/sample";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

export const categoryDotColor: Record<ScheduleItem["category"], string> = {
  예배: "bg-blue-500",
  교제: "bg-green-500",
  봉사: "bg-amber-400",
  모임: "bg-purple-400",
};

export const toDateKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;

type Props = {
  month: Date; // 보여 줄 달의 1일
  today: string; // YYYY-MM-DD
  selectedDate: string;
  eventsByDate: Record<string, ScheduleItem[]>;
  onMonthChange: (month: Date) => void;
  onSelectDate: (date: string) => void;
};

export default function MonthCalendar({
  month,
  today,
  selectedDate,
  eventsByDate,
  onMonthChange,
  onSelectDate,
}: Props) {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const firstWeekday = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;

  const cells = Array.from({ length: cellCount }, (_, i) => {
    const day = i - firstWeekday + 1;

    return day >= 1 && day <= daysInMonth
      ? new Date(year, monthIndex, day)
      : null;
  });

  const moveMonth = (offset: number) =>
    onMonthChange(new Date(year, monthIndex + offset, 1));

  const goToday = () => {
    const [y, m] = today.split("-").map(Number);

    onMonthChange(new Date(y, m - 1, 1));
    onSelectDate(today);
  };

  return (
    <Card className="w-full">
      <CardBody className="p-3 md:p-5">
        <div className="flex items-center justify-between pb-3">
          <Button
            isIconOnly
            aria-label="이전 달"
            radius="full"
            size="sm"
            variant="light"
            onPress={() => moveMonth(-1)}
          >
            <ChevronLeftIcon className="size-5" />
          </Button>
          <div className="flex items-center gap-2">
            <p className="text-base font-bold text-gray-800 dark:text-gray-50 md:text-lg">
              {year}년 {monthIndex + 1}월
            </p>
            {today && (
              <Button
                className="h-6 min-w-0 px-2 text-xs"
                radius="full"
                size="sm"
                variant="flat"
                onPress={goToday}
              >
                오늘
              </Button>
            )}
          </div>
          <Button
            isIconOnly
            aria-label="다음 달"
            radius="full"
            size="sm"
            variant="light"
            onPress={() => moveMonth(1)}
          >
            <ChevronRightIcon className="size-5" />
          </Button>
        </div>

        <div className="grid grid-cols-7 text-center text-xs font-medium">
          {WEEKDAYS.map((w, i) => (
            <span
              key={w}
              className={clsx(
                "pb-2",
                i === 0 && "text-rose-500 dark:text-rose-400",
                i === 6 && "text-blue-500 dark:text-blue-400",
                i > 0 && i < 6 && "text-gray-400",
              )}
            >
              {w}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-y-1">
          {cells.map((date, i) => {
            if (!date) return <span key={`empty-${i}`} />;
            const key = toDateKey(date);
            const events = eventsByDate[key] ?? [];
            const isSelected = key === selectedDate;
            const isToday = key === today;
            const weekday = date.getDay();

            return (
              <button
                key={key}
                aria-label={`${monthIndex + 1}월 ${date.getDate()}일${
                  events.length ? `, 일정 ${events.length}개` : ""
                }`}
                aria-pressed={isSelected}
                className={clsx(
                  "flex h-12 flex-col items-center justify-start gap-1 rounded-xl pt-1.5 transition-colors md:h-[4.5rem] lg:h-20",
                  isSelected
                    ? "bg-primary text-white"
                    : "hover:bg-gray-100 dark:hover:bg-white/5",
                )}
                type="button"
                onClick={() => onSelectDate(key)}
              >
                <span
                  className={clsx(
                    "flex size-6 items-center justify-center rounded-full text-sm",
                    isToday &&
                      !isSelected &&
                      "bg-blue-100 font-bold dark:bg-content3",
                    !isSelected &&
                      weekday === 0 &&
                      "text-rose-500 dark:text-rose-400",
                    !isSelected &&
                      weekday === 6 &&
                      "text-blue-500 dark:text-blue-400",
                    !isSelected &&
                      weekday > 0 &&
                      weekday < 6 &&
                      "text-gray-700 dark:text-gray-200",
                  )}
                >
                  {date.getDate()}
                </span>
                {/* 휴대폰: 점 표시 / 태블릿·데스크톱: 일정 제목 표시 */}
                <span className="flex gap-0.5 md:hidden">
                  {events.slice(0, 3).map((e) => (
                    <span
                      key={e.title}
                      className={clsx(
                        "size-1.5 rounded-full",
                        isSelected ? "bg-white" : categoryDotColor[e.category],
                      )}
                    />
                  ))}
                </span>
                <span className="hidden w-full flex-col gap-0.5 px-1 md:flex">
                  {events.slice(0, 2).map((e) => (
                    <span
                      key={e.title}
                      className={clsx(
                        "truncate rounded px-1 text-left text-[10px] leading-4",
                        isSelected
                          ? "bg-white/20 text-white"
                          : "bg-gray-100 text-gray-600 dark:bg-content2 dark:text-gray-300",
                      )}
                    >
                      {e.title}
                    </span>
                  ))}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap justify-center gap-3 border-t border-gray-100 pt-3 text-xs text-gray-500 dark:border-white/10">
          {(Object.keys(categoryDotColor) as ScheduleItem["category"][]).map(
            (c) => (
              <span key={c} className="flex items-center gap-1">
                <span
                  className={clsx("size-2 rounded-full", categoryDotColor[c])}
                />
                {getScheduleCategoryLabel(c)}
              </span>
            ),
          )}
        </div>
      </CardBody>
    </Card>
  );
}
