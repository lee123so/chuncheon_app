"use client";

import { FormEvent, ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { Button, Card, CardBody, Input } from "@heroui/react";

import { refreshMyRoleApi } from "@/apis/memberApi";
import { isSupabaseConnected } from "@/apis/supabaseAuth";

import PageHeader from "@/components/common/PageHeader";

/**
 * 관리자 화면 잠금.
 *
 * Supabase 가 연결되어 있으면 로그인한 회원의 역할(member_profiles.role = 'admin')로 판단한다.
 * 실제로 데이터를 지키는 건 Supabase 정책(supabase/roles.sql 의 is_admin())이다.
 *
 * Supabase 가 없는 체험 모드에서는 관리자 코드로 막는다.
 * 코드는 NEXT_PUBLIC_ADMIN_CODE 환경변수로 정하고, 없으면 체험용 "0000" 이다.
 */
const ADMIN_CODE = process.env.NEXT_PUBLIC_ADMIN_CODE || "0000";
const ADMIN_UNLOCK_KEY = "chuncheon-admin-unlocked";

export default function AdminGate({ children }: { children: ReactNode }) {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [code, setCode] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const [roleState, setRoleState] = useState<"loading" | "guest" | "member" | "admin">("loading");

  useEffect(() => {
    if (isSupabaseConnected) {
      refreshMyRoleApi().then((session) => {
        setRoleState(!session ? "guest" : session.isAdmin ? "admin" : "member");
        setIsReady(true);
      });

      return;
    }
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

  if (isSupabaseConnected) {
    if (roleState === "admin") return <>{children}</>;

    return (
      <div>
        <PageHeader description="임원만 들어올 수 있어요." title="관리자" />
        <Card className="mt-4 w-full">
          <CardBody className="flex flex-col gap-3 text-sm">
            <p>
              {roleState === "guest"
                ? "관리자 계정으로 로그인해 주세요."
                : "이 계정은 관리자 권한이 없어요. 회장단에 관리자 지정을 부탁해 주세요."}
            </p>
            {roleState === "guest" && (
              <Button as={Link} color="primary" href="/auth/login">
                로그인하러 가기
              </Button>
            )}
          </CardBody>
        </Card>
      </div>
    );
  }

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
