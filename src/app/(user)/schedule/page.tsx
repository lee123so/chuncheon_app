"use client";

import { Card, CardBody, Chip } from "@heroui/react";

import PageHeader from "@/components/common/PageHeader";
import Section from "@/components/ui/Section";
import { scheduleList, ScheduleItem } from "@/data/sample";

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

export default function SchedulePage() {
  const grouped = scheduleList.reduce<Record<string, ScheduleItem[]>>(
    (acc, item) => {
      (acc[item.date] ||= []).push(item);

      return acc;
    },
    {},
  );

  return (
    <div>
      <PageHeader description="청년회 다가오는 일정이에요." title="일정" />
      <Section>
        <div className="flex flex-col gap-4">
          {Object.entries(grouped).map(([date, items]) => {
            const { month, day, weekday } = formatDate(date);

            return (
              <div key={date}>
                <p className="pb-2 text-sm font-semibold text-color_text_sub dark:text-color_light">
                  {month}월 {day}일 ({weekday})
                </p>
                <div className="flex flex-col gap-2">
                  {items.map((item) => (
                    <Card key={`${date}-${item.title}`} className="w-full">
                      <CardBody className="flex flex-row items-center gap-3">
                        <div className="flex h-12 w-14 flex-col items-center justify-center rounded-2xl bg-gray-100 dark:bg-slate-800">
                          <span className="text-sm font-bold text-[#005197] dark:text-color_light">
                            {item.time}
                          </span>
                        </div>
                        <div className="flex flex-1 flex-col">
                          <p className="font-semibold text-gray-800 dark:text-gray-50">
                            {item.title}
                          </p>
                          <span className="text-xs font-light text-color_text_highlight">
                            {item.place}
                          </span>
                        </div>
                        <Chip
                          color={categoryColor[item.category]}
                          size="sm"
                          variant="flat"
                        >
                          {item.category}
                        </Chip>
                      </CardBody>
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Section>
    </div>
  );
}
