"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button, Card, CardBody, Spinner } from "@heroui/react";
import {
  CheckCircleIcon,
  ExclamationCircleIcon,
} from "@heroicons/react/24/outline";

import { QrCheckInResult, checkInWithQrApi } from "@/apis/attendanceApi";
import PageHeader from "@/components/common/PageHeader";
import Section from "@/components/ui/Section";

// QR 을 읽는 부품은 카메라를 켤 때만 불러온다.
const QrScanner = dynamic(() => import("@/components/attendance/QrScanner"), {
  ssr: false,
});

/**
 * QR 출석 화면.
 *
 * - 휴대폰 기본 카메라로 QR 을 찍으면 /attendance/check?t=코드 로 바로 들어와 출석된다.
 * - 코드 없이 들어오면(출석 탭의 'QR 스캔') 앱 안에서 카메라를 켠다.
 * - 로그인하지 않았으면 LoginGuard 가 로그인 뒤 이 화면으로 돌려보낸다.
 */
export default function AttendanceCheckPage() {
  const [token, setToken] = useState<string | null>(null);
  const [result, setResult] = useState<QrCheckInResult | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const requestedRef = useRef("");

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("t") ?? "";

    setToken(t);
    if (!t) setIsScanning(true);
  }, []);

  useEffect(() => {
    if (!token || requestedRef.current === token) return;
    requestedRef.current = token;
    setErrorMessage("");
    setResult(null);
    checkInWithQrApi(token)
      .then(setResult)
      .catch((error: Error) => setErrorMessage(error.message));
    // 주소창에 코드가 남지 않게 지운다. (뒤로 가기·새로고침으로 다시 쓰지 않도록)
    window.history.replaceState(null, "", "/attendance/check");
  }, [token]);

  const handleToken = useCallback((scanned: string) => {
    setIsScanning(false);
    setToken(scanned);
  }, []);

  const restartScan = () => {
    requestedRef.current = "";
    setToken("");
    setResult(null);
    setErrorMessage("");
    setIsScanning(true);
  };

  return (
    <div>
      <PageHeader description="모임 QR 을 찍어 출석해요." title="QR 출석" />

      <div className="mx-auto max-w-md">
        <Section>
          <Card className="w-full">
            <CardBody className="flex flex-col items-center gap-4 py-6">
              {isScanning ? (
                <QrScanner onToken={handleToken} />
              ) : result ? (
                <>
                  <CheckCircleIcon className="size-16 text-success" />
                  <p className="text-sm text-color_text_highlight">
                    {result.sessionDate.replaceAll("-", ".")}
                  </p>
                  <p className="text-xl font-bold text-gray-800 dark:text-gray-50">
                    {result.title}
                  </p>
                  <p className="text-base font-semibold text-success">
                    {result.already ? "이미 출석했어요" : "출석 완료!"}
                  </p>
                </>
              ) : errorMessage ? (
                <>
                  <ExclamationCircleIcon className="size-16 text-danger" />
                  <p className="text-center text-sm text-danger">
                    {errorMessage}
                  </p>
                  <Button
                    className="w-full max-w-xs"
                    color="primary"
                    radius="full"
                    onPress={restartScan}
                  >
                    다시 스캔하기
                  </Button>
                </>
              ) : (
                <Spinner label="출석하고 있어요" />
              )}
            </CardBody>
          </Card>
        </Section>

        <div className="flex justify-center pb-24">
          <Button as={Link} href="/attendance" radius="full" variant="light">
            내 출석 기록 보기
          </Button>
        </div>
      </div>
    </div>
  );
}
