"use client";

import { useEffect, useMemo, useState } from "react";
import { Card, CardBody, Chip } from "@heroui/react";
import { CalendarDaysIcon } from "@heroicons/react/24/outline";

import PageHeader from "@/components/common/PageHeader";
import MonthCalendar, { toDateKey } from "@/components/schedule/MonthCalendar";
import Section from "@/components/ui/Section";
import {
  fetchScheduleListApi,
  getScheduleCategoryLabel,
  isScheduleConnected,
  ScheduleItem,
} from "@/apis/scheduleApi";
import { scheduleList } from "@/data/sample";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

const categoryColor: Record<
  ScheduleItem["category"],
  "primary" | "success" | "warning" | "secondary"
> = {
  예배: "primary",
  교제: "success",
  봉사: "warning",
  모임: "secondary",
};

function formatDate(date: string) {
  const d = new Date(`${date}T00:00:00`);

  return {
    month: d.getMonth() + 1,
    day: d.getDate(),
    weekday: WEEKDAYS[d.getDay()],
  };
}

function ScheduleCard({ item }: { item: ScheduleItem }) {
  return (
    <Card className="w-full">
      <CardBody className="flex flex-row items-center gap-3">
        <div className="flex h-12 w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-gray-100 dark:bg-content2">
          <span className="text-sm font-bold text-[#005197] dark:text-color_light">
            {item.time || "종일"}
          </span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="truncate font-semibold text-gray-800 dark:text-gray-50">
            {item.title}
          </p>
          <span className="text-xs font-light text-color_text_highlight">
            {item.place}
          </span>
          {item.memo && (
            <p className="whitespace-pre-line break-words pt-1 text-sm text-gray-600 dark:text-gray-300">
              {item.memo}
            </p>
          )}
        </div>
        <Chip color={categoryColor[item.category]} size="sm" variant="flat">
          {getScheduleCategoryLabel(item.category)}
        </Chip>
      </CardBody>
    </Card>
  );
}

export default function SchedulePage() {
  // 서버와 기기의 날짜가 달라 생기는 화면 깜빡임을 막으려고 오늘 날짜는 기기에서 정한다.
  const [today, setToday] = useState("");
  const [month, setMonth] = useState(() => {
    const [y, m] = scheduleList[0].date.split("-").map(Number);

    return new Date(y, m - 1, 1);
  });
  const [errorMessage, setErrorMessage] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  // Supabase 가 연결되어 있으면 불러오기 전까지 샘플을 보여 주지 않는다.
  const [eventList, setEventList] = useState<ScheduleItem[]>(
    isScheduleConnected ? [] : scheduleList,
  );

  useEffect(() => {
    fetchScheduleListApi()
      .then(({ list }) => setEventList(list))
      .catch((error: Error) => setErrorMessage(error.message));
  }, []);

  useEffect(() => {
    const now = new Date();
    const key = toDateKey(now);

    setToday(key);
    setSelectedDate(key);
    setMonth(new Date(now.getFullYear(), now.getMonth(), 1));
  }, []);

  const eventsByDate = useMemo(
    () =>
      eventList.reduce<Record<string, ScheduleItem[]>>((acc, item) => {
        (acc[item.date] ||= []).push(item);

        return acc;
      }, {}),
    [eventList],
  );

  const upcoming = Object.entries(eventsByDate).filter(
    ([date]) => !today || date >= today,
  );
  const selectedEvents = eventsByDate[selectedDate] ?? [];
  const selected = selectedDate ? formatDate(selectedDate) : null;

  return (
    <div>
      <PageHeader description="청년회 일정을 달력으로 확인해요." title="일정" />

      <div className="lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-8">
        <div>
          <Section>
            <MonthCalendar
              eventsByDate={eventsByDate}
              month={month}
              selectedDate={selectedDate}
              today={today}
              onMonthChange={setMonth}
              onSelectDate={setSelectedDate}
            />
          </Section>

          {selected && (
            <Section className="pt-0 lg:pt-4">
              <p className="pb-2 app-group-label">
                {selected.month}월 {selected.day}일 ({selected.weekday})
                {selectedDate === today && " · 오늘"}
              </p>
              {selectedEvents.length ? (
                <div className="flex flex-col gap-2">
                  {selectedEvents.map((item) => (
                    <ScheduleCard
                      key={`${item.time}-${item.title}`}
                      item={item}
                    />
                  ))}
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-2xl bg-content1 px-4 py-3.5 text-sm text-default-500">
                  <CalendarDaysIcon className="size-5" />이 날은 일정이 없어요.
                </div>
              )}
            </Section>
          )}
        </div>

        <Section>
          <p className="app-section-title pb-3">
            다가오는 일정
          </p>
          {upcoming.length === 0 && (
            <p className="py-8 text-center text-sm text-gray-400">
              {errorMessage || "예정된 일정이 없어요."}
            </p>
          )}
          <div className="flex flex-col gap-4 md:grid md:grid-cols-2 lg:flex">
            {upcoming.map(([date, items]) => {
              const { month: m, day, weekday } = formatDate(date);

              return (
                <div key={date}>
                  <button
                    className="pb-2 text-sm font-semibold text-color_text_sub hover:underline dark:text-color_light"
                    type="button"
                    onClick={() => {
                      const d = new Date(`${date}T00:00:00`);

                      setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
                      setSelectedDate(date);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    {m}월 {day}일 ({weekday})
                  </button>
                  <div className="flex flex-col gap-2">
                    {items.map((item) => (
                      <ScheduleCard
                        key={`${date}-${item.time}-${item.title}`}
                        item={item}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </Section>
      </div>
    </div>
  );
}
