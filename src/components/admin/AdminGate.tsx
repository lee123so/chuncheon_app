"use client";

import Link from "next/link";
import { ReactNode, useEffect, useState } from "react";
import { Button, Card, CardBody, Spinner } from "@heroui/react";
import { LockClosedIcon } from "@heroicons/react/24/outline";

import { checkIsAdminApi, isAdminConnected } from "@/apis/adminApi";
import { getSession } from "@/apis/supabaseAuth";

/**
 * 관리자 화면 잠금.
 *
 * Supabase 가 연결되어 있으면 로그인한 회원의 역할(member_profiles.role)이
 * 'admin' 인지 Supabase 에 물어보고, 관리자일 때만 화면을 보여 준다.
 * 화면을 가려도 데이터는 Supabase 정책(is_admin())이 따로 지킨다.
 *
 * Supabase 가 연결되지 않은 체험 모드에서는 누구나 들어와 둘러볼 수 있다.
 */
type GateState = "checking" | "demo" | "no-login" | "not-admin" | "admin";

export default function AdminGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GateState>("checking");

  useEffect(() => {
    if (!isAdminConnected) {
      setState("demo");

      return;
    }
    if (!getSession()) {
      setState("no-login");

      return;
    }
    checkIsAdminApi().then((isAdmin) =>
      setState(isAdmin ? "admin" : "not-admin"),
    );
  }, []);

  if (state === "checking") {
    return (
      <div className="flex justify-center py-20">
        <Spinner label="관리자 권한을 확인하고 있어요" />
      </div>
    );
  }

  if (state === "admin" || state === "demo") {
    return (
      <>
        {state === "demo" && (
          <p className="mb-3 rounded-xl bg-amber-50 px-4 py-2 text-xs text-amber-700 dark:bg-amber-900/30 dark:text-amber-200">
            체험 모드예요. Supabase 를 연결하면 관리자 역할을 가진 회원만 들어올
            수 있어요.
          </p>
        )}
        {children}
      </>
    );
  }

  return (
    <Card className="mx-auto mt-10 w-full max-w-md">
      <CardBody className="flex flex-col items-center gap-3 py-8 text-center">
        <LockClosedIcon className="size-10 text-gray-400" />
        <p className="font-semibold text-gray-800 dark:text-gray-50">
          {state === "no-login"
            ? "관리자 화면은 로그인 후에 들어올 수 있어요."
            : "관리자 권한이 없는 계정이에요."}
        </p>
        <p className="text-xs text-color_text_highlight">
          {state === "no-login"
            ? "임원 계정으로 로그인해 주세요."
            : "권한이 필요하면 다른 관리자에게 임원 지정을 부탁해 주세요."}
        </p>
        <Button
          as={Link}
          color="primary"
          href={state === "no-login" ? "/auth/login?next=/admin" : "/home"}
          radius="full"
        >
          {state === "no-login" ? "로그인하러 가기" : "홈으로"}
        </Button>
      </CardBody>
    </Card>
  );
}
