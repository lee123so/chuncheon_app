"use client";

import { useState } from "react";
import { Button, Card, CardBody, CardHeader, Progress } from "@heroui/react";
import { CheckCircleIcon, XCircleIcon } from "@heroicons/react/24/outline";

import PageHeader from "@/components/common/PageHeader";
import Section from "@/components/ui/Section";
import { attendanceRecords } from "@/data/sample";

export default function AttendancePage() {
  // 백엔드 연결 전이라 체크 상태는 이 화면에서만 유지돼요.
  const [checkedIn, setCheckedIn] = useState(false);

  const attendedCount = attendanceRecords.filter((r) => r.attended).length;
  const rate = Math.round((attendedCount / attendanceRecords.length) * 100);

  return (
    <div>
      <PageHeader
        description="모임에 참석했다면 출석을 체크해요."
        title="출석"
      />

      <div className="md:grid md:grid-cols-2 md:gap-x-6 lg:gap-x-8">
        <div>
          <Section>
            <Card className="w-full">
              <CardBody className="flex flex-col items-center gap-3 py-6">
                <p className="text-sm text-color_text_highlight">오늘의 모임</p>
                <p className="text-xl font-bold text-gray-800 dark:text-gray-50">
                  수요예배
                </p>
                <Button
                  className="w-full max-w-xs"
                  color={checkedIn ? "success" : "primary"}
                  isDisabled={checkedIn}
                  radius="full"
                  onPress={() => setCheckedIn(true)}
                >
                  {checkedIn ? "출석 완료" : "출석 체크하기"}
                </Button>
              </CardBody>
            </Card>
          </Section>

          <Section>
            <Card className="w-full px-2">
              <CardHeader className="pb-0">
                <p className="pt-2 text-sm font-semibold text-color_text_sub dark:text-color_light">
                  최근 출석률
                </p>
              </CardHeader>
              <CardBody>
                <Progress
                  aria-label="출석률"
                  color="primary"
                  showValueLabel
                  label={`${attendanceRecords.length}회 중 ${attendedCount}회 참석`}
                  value={rate}
                />
              </CardBody>
            </Card>
          </Section>
        </div>

        <Section>
          <p className="py-2 text-sm font-semibold text-color_text_sub dark:text-color_light">
            출석 기록
          </p>
          <Card className="w-full">
            <CardBody>
              <ul className="flex flex-col">
                {attendanceRecords.map((record) => (
                  <li
                    key={`${record.date}-${record.title}`}
                    className="flex items-center justify-between py-2"
                  >
                    <div>
                      <p className="text-sm text-gray-800 dark:text-gray-50">
                        {record.title}
                      </p>
                      <span className="text-xs font-light text-color_text_highlight">
                        {record.date.replaceAll("-", ".")}
                      </span>
                    </div>
                    {record.attended ? (
                      <span className="flex items-center gap-1 text-xs text-success">
                        <CheckCircleIcon className="size-5" /> 출석
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-xs text-gray-400">
                        <XCircleIcon className="size-5" /> 결석
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
        </Section>
      </div>
    </div>
  );
}
