"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Progress,
  Spinner,
} from "@heroui/react";
import {
  CheckCircleIcon,
  QrCodeIcon,
  XCircleIcon,
} from "@heroicons/react/24/outline";

import {
  MyAttendance,
  checkInApi,
  fetchMyAttendanceApi,
} from "@/apis/attendanceApi";
import PageHeader from "@/components/common/PageHeader";
import Section from "@/components/ui/Section";

export default function AttendancePage() {
  const [attendance, setAttendance] = useState<MyAttendance | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const load = () =>
    fetchMyAttendanceApi()
      .then(setAttendance)
      .catch((error: Error) => setErrorMessage(error.message));

  useEffect(() => {
    load();
  }, []);

  const handleCheckIn = async () => {
    if (!attendance?.todaySession) return;
    setIsChecking(true);
    setErrorMessage("");
    try {
      await checkInApi(attendance.todaySession.id);
      if (attendance.isSample) {
        setAttendance({ ...attendance, isTodayChecked: true });
      } else {
        await load();
      }
    } catch (error) {
      setErrorMessage((error as Error).message);
    }
    setIsChecking(false);
  };

  if (!attendance && !errorMessage) {
    return (
      <div>
        <PageHeader
          description="모임에 참석했다면 출석을 체크해요."
          title="출석"
        />
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      </div>
    );
  }

  const recordList = attendance?.recordList ?? [];
  const attendedCount = recordList.filter((r) => r.attended).length;
  const rate = recordList.length
    ? Math.round((attendedCount / recordList.length) * 100)
    : 0;
  const todaySession = attendance?.todaySession;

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
                {attendance &&
                !attendance.isLoggedIn &&
                !attendance.isSample ? (
                  <>
                    <p className="text-sm text-color_text_highlight">
                      출석 체크는 로그인 후에 할 수 있어요.
                    </p>
                    <Button
                      as={Link}
                      className="w-full max-w-xs"
                      color="primary"
                      href="/auth/login?next=/attendance"
                      radius="full"
                    >
                      로그인하기
                    </Button>
                  </>
                ) : todaySession ? (
                  <>
                    <p className="text-sm text-color_text_highlight">
                      오늘의 모임
                    </p>
                    <p className="text-xl font-bold text-gray-800 dark:text-gray-50">
                      {todaySession.title}
                    </p>
                    {attendance?.isTodayChecked ? (
                      <Button
                        isDisabled
                        className="w-full max-w-xs"
                        color="success"
                        radius="full"
                      >
                        출석 완료
                      </Button>
                    ) : todaySession.qrOnly ? (
                      <>
                        <Button
                          as={Link}
                          className="w-full max-w-xs"
                          color="primary"
                          href="/attendance/check"
                          radius="full"
                          startContent={<QrCodeIcon className="size-5" />}
                        >
                          QR 찍고 출석하기
                        </Button>
                        <p className="text-xs text-gray-400">
                          이 모임은 현장의 QR 로만 출석할 수 있어요.
                        </p>
                      </>
                    ) : (
                      <>
                        <Button
                          className="w-full max-w-xs"
                          color="primary"
                          isLoading={isChecking}
                          radius="full"
                          onPress={handleCheckIn}
                        >
                          출석 체크하기
                        </Button>
                        <Button
                          as={Link}
                          className="w-full max-w-xs"
                          href="/attendance/check"
                          radius="full"
                          startContent={<QrCodeIcon className="size-5" />}
                          variant="flat"
                        >
                          QR 스캔
                        </Button>
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <p className="text-sm text-color_text_highlight">
                      오늘의 모임
                    </p>
                    <p className="text-base font-semibold text-gray-500">
                      오늘은 출석 받는 모임이 없어요.
                    </p>
                    <Button
                      as={Link}
                      href="/attendance/check"
                      radius="full"
                      size="sm"
                      startContent={<QrCodeIcon className="size-4" />}
                      variant="flat"
                    >
                      QR 스캔
                    </Button>
                  </>
                )}
                {errorMessage && (
                  <p className="text-xs text-danger">{errorMessage}</p>
                )}
              </CardBody>
            </Card>
          </Section>

          {recordList.length > 0 && (
            <Section>
              <Card className="w-full px-2">
                <CardHeader className="pb-0">
                  <p className="pt-2 text-sm font-semibold text-color_text_sub dark:text-color_light">
                    최근 출석률
                  </p>
                </CardHeader>
                <CardBody>
                  <Progress
                    showValueLabel
                    aria-label="출석률"
                    color="primary"
                    label={`${recordList.length}회 중 ${attendedCount}회 참석`}
                    value={rate}
                  />
                </CardBody>
              </Card>
            </Section>
          )}
        </div>

        <Section>
          <p className="py-2 text-sm font-semibold text-color_text_sub dark:text-color_light">
            출석 기록
          </p>
          <Card className="w-full">
            <CardBody>
              {recordList.length === 0 && (
                <p className="py-6 text-center text-sm text-gray-400">
                  아직 출석 기록이 없어요.
                </p>
              )}
              <ul className="flex flex-col">
                {recordList.map((record) => (
                  <li
                    key={record.sessionId}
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
