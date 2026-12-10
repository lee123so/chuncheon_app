"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button, Card, CardBody, Chip, Spinner, Switch } from "@heroui/react";
import {
  ArrowLeftIcon,
  ArrowsPointingOutIcon,
} from "@heroicons/react/24/outline";
import QRCode from "qrcode";

import {
  adminRpc,
  adminSelect,
  adminUpdate,
  eq,
  formatDate,
} from "@/apis/adminApi";
import { buildQrCheckUrl } from "@/apis/attendanceApi";
import { Notice } from "@/components/admin/AdminUi";

/** QR 을 새로 바꾸는 간격. 코드 자체는 90초 동안 유효해서 찍는 도중에 바뀌어도 괜찮다. */
const REFRESH_SECONDS = 20;
const ATTENDEE_POLL_MS = 4000;

type SessionRow = {
  id: string;
  title: string;
  session_date: string;
  is_open: boolean;
  qr_only?: boolean;
};

type AttendeeRow = {
  member_id: string;
  method: string;
  checked_at: string;
  member_profiles: { name: string } | null;
};

const METHOD_LABEL: Record<string, string> = {
  qr: "QR",
  self: "본인 체크",
  admin: "임원 체크",
};

export default function AdminAttendanceQrPage() {
  const [sessionId, setSessionId] = useState("");
  const [session, setSession] = useState<SessionRow | null>(null);
  const [qrImage, setQrImage] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(REFRESH_SECONDS);
  const [attendeeList, setAttendeeList] = useState<AttendeeRow[]>([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSessionId(
      new URLSearchParams(window.location.search).get("session") ?? "",
    );
  }, []);

  /* 모임 정보 */
  useEffect(() => {
    if (!sessionId) {
      setIsLoading(false);

      return;
    }
    adminSelect<SessionRow>(
      "attendance_sessions",
      `select=*&${eq("id", sessionId)}`,
    )
      .then((rows) => setSession(rows[0] ?? null))
      .catch((error: Error) => setErrorMessage(error.message))
      .finally(() => setIsLoading(false));
  }, [sessionId]);

  /* QR 코드: 20초마다 새로 받기 */
  const issue = useCallback(async () => {
    if (!sessionId) return;
    try {
      const issued = await adminRpc<{ token: string }>("attendance_qr_issue", {
        p_session_id: sessionId,
      });
      const url = buildQrCheckUrl(window.location.origin, issued.token);

      setQrImage(
        await QRCode.toDataURL(url, {
          width: 720,
          margin: 2,
          errorCorrectionLevel: "M",
        }),
      );
      setErrorMessage("");
    } catch (error) {
      setQrImage("");
      setErrorMessage(
        (error as Error).message === "불러오지 못했어요."
          ? "QR 을 만들지 못했어요. 출석이 마감됐거나 supabase/attendance_qr.sql 이 아직 실행되지 않았을 수 있어요."
          : (error as Error).message,
      );
    }
    setSecondsLeft(REFRESH_SECONDS);
  }, [sessionId]);

  useEffect(() => {
    if (!session?.is_open) return;
    issue();
    const refreshTimer = window.setInterval(issue, REFRESH_SECONDS * 1000);
    const countTimer = window.setInterval(
      () => setSecondsLeft((left) => Math.max(0, left - 1)),
      1000,
    );

    return () => {
      window.clearInterval(refreshTimer);
      window.clearInterval(countTimer);
    };
  }, [session?.is_open, issue]);

  /* 출석한 사람: 몇 초마다 새로 보기 */
  useEffect(() => {
    if (!sessionId) return;
    const load = () =>
      adminSelect<AttendeeRow>(
        "attendance_records",
        `select=member_id,method,checked_at,member_profiles(name)&${eq("session_id", sessionId)}&order=checked_at.desc`,
      )
        .then(setAttendeeList)
        .catch(() => undefined);

    load();
    const timer = window.setInterval(load, ATTENDEE_POLL_MS);

    return () => window.clearInterval(timer);
  }, [sessionId]);

  const updateSession = async (body: Partial<SessionRow>) => {
    if (!session) return;
    try {
      await adminUpdate("attendance_sessions", eq("id", session.id), body);
      setSession({ ...session, ...body });
    } catch (error) {
      setErrorMessage((error as Error).message);
    }
  };

  const enterFullscreen = () => {
    stageRef.current?.requestFullscreen?.().catch(() => undefined);
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex flex-col items-center gap-3 py-16">
        <p className="text-sm text-gray-500">
          {errorMessage || "모임을 찾지 못했어요."}
        </p>
        <Button as={Link} href="/admin/attendance" variant="flat">
          출석 관리로 돌아가기
        </Button>
      </div>
    );
  }

  return (
    <div className="pb-24 lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-8">
      <div>
        <div className="flex items-center justify-between pb-3">
          <Button
            as={Link}
            href="/admin/attendance"
            size="sm"
            startContent={<ArrowLeftIcon className="size-4" />}
            variant="light"
          >
            출석 관리
          </Button>
          <Button
            size="sm"
            startContent={<ArrowsPointingOutIcon className="size-4" />}
            variant="flat"
            onPress={enterFullscreen}
          >
            전체 화면
          </Button>
        </div>

        <div
          ref={stageRef}
          className="flex flex-col items-center gap-3 rounded-2xl bg-white p-6 text-center dark:bg-slate-900 [&:fullscreen]:justify-center"
        >
          <p className="text-sm text-gray-500">
            {formatDate(session.session_date)}
          </p>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-50 md:text-3xl">
            {session.title} 출석
          </h2>

          {session.is_open ? (
            qrImage ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  alt="출석 QR 코드"
                  className="aspect-square w-full max-w-[min(80vw,70vh)] rounded-xl bg-white"
                  src={qrImage}
                />
                <p className="text-sm text-gray-500">
                  휴대폰 카메라로 찍으면 출석돼요 · {secondsLeft}초 뒤 새 QR
                </p>
              </>
            ) : (
              <div className="flex aspect-square w-full max-w-sm items-center justify-center">
                {errorMessage ? (
                  <p className="px-6 text-sm text-danger">{errorMessage}</p>
                ) : (
                  <Spinner />
                )}
              </div>
            )
          ) : (
            <div className="flex aspect-square w-full max-w-sm flex-col items-center justify-center gap-3">
              <p className="text-sm text-gray-500">출석이 마감된 모임이에요.</p>
              <Button
                color="primary"
                onPress={() => updateSession({ is_open: true })}
              >
                다시 열기
              </Button>
            </div>
          )}

          <p className="text-4xl font-bold text-[#005197] dark:text-sky-400">
            {attendeeList.length}명
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 pt-6 lg:pt-12">
        <Card className="w-full">
          <CardBody className="flex flex-col gap-3">
            <Switch
              isSelected={Boolean(session.qr_only)}
              size="sm"
              onValueChange={(qr_only) => updateSession({ qr_only })}
            >
              <span className="text-sm">QR 로만 출석 받기</span>
            </Switch>
            <p className="text-xs text-gray-400">
              켜면 회원이 출석 탭의 버튼으로는 체크할 수 없고, 현장의 QR 을
              찍어야 출석돼요. QR 은 {REFRESH_SECONDS}초마다 바뀌고 90초가
              지나면 쓸 수 없어서 사진으로 돌려 찍기 어려워요.
            </p>
            {session.is_open && (
              <Button
                size="sm"
                variant="flat"
                onPress={() => updateSession({ is_open: false })}
              >
                출석 마감
              </Button>
            )}
          </CardBody>
        </Card>
        <Notice tone="error">
          {session.is_open && qrImage ? errorMessage : ""}
        </Notice>

        <p className="pt-2 text-sm font-semibold text-color_text_sub dark:text-color_light">
          방금 출석한 사람
        </p>
        <Card className="w-full">
          <CardBody>
            {attendeeList.length === 0 ? (
              <p className="py-6 text-center text-sm text-gray-400">
                아직 출석한 사람이 없어요.
              </p>
            ) : (
              <ul className="flex flex-col">
                {attendeeList.map((attendee) => (
                  <li
                    key={attendee.member_id}
                    className="flex items-center justify-between py-1.5"
                  >
                    <span className="text-sm text-gray-800 dark:text-gray-50">
                      {attendee.member_profiles?.name ?? "이름 없음"}
                    </span>
                    <span className="flex items-center gap-2">
                      <Chip
                        color={attendee.method === "qr" ? "primary" : "default"}
                        size="sm"
                        variant="flat"
                      >
                        {METHOD_LABEL[attendee.method] ?? attendee.method}
                      </Chip>
                      <span className="text-xs text-gray-400">
                        {new Date(attendee.checked_at).toLocaleTimeString(
                          "ko-KR",
                          {
                            hour: "2-digit",
                            minute: "2-digit",
                            timeZone: "Asia/Seoul",
                          },
                        )}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
