"use client";

import { FormEvent, ReactNode, useEffect, useState } from "react";
import { Button, Card, CardBody, Input } from "@heroui/react";

import PageHeader from "@/components/common/PageHeader";

/**
 * 관리자 화면 잠금.
 *
 * 아직 회원 역할(관리자/일반)이 없어서 관리자 코드로만 막는다.
 * 코드는 NEXT_PUBLIC_ADMIN_CODE 환경변수로 정하고, 없으면 체험용 "0000" 이다.
 * 브라우저에서 확인하는 간단한 잠금이라 보안 장치는 아니다.
 * 실제로 데이터를 지키는 건 Supabase 정책(supabase/carpool.sql)이다.
 */
const ADMIN_CODE = process.env.NEXT_PUBLIC_ADMIN_CODE || "0000";
const ADMIN_UNLOCK_KEY = "chuncheon-admin-unlocked";

export default function AdminGate({ children }: { children: ReactNode }) {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [code, setCode] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    setIsUnlocked(sessionStorage.getItem(ADMIN_UNLOCK_KEY) === "true");
    setIsReady(true);
  }, []);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (code !== ADMIN_CODE) {
      setErrorMessage("관리자 코드가 맞지 않아요.");

      return;
    }
    sessionStorage.setItem(ADMIN_UNLOCK_KEY, "true");
    setIsUnlocked(true);
  };

  if (!isReady) return null;
  if (isUnlocked) return <>{children}</>;

  return (
    <div>
      <PageHeader description="임원만 들어올 수 있어요." title="관리자" />
      <Card className="mt-4 w-full">
        <CardBody>
          <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
            <Input
              errorMessage={errorMessage}
              inputMode="numeric"
              isInvalid={Boolean(errorMessage)}
              label="관리자 코드"
              type="password"
              value={code}
              onValueChange={(value) => {
                setCode(value);
                setErrorMessage("");
              }}
            />
            {!process.env.NEXT_PUBLIC_ADMIN_CODE && (
              <p className="text-xs text-color_text_highlight">
                체험 모드 코드는 0000 이에요.
              </p>
            )}
            <Button color="primary" type="submit">
              들어가기
            </Button>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
