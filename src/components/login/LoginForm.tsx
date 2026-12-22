"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Divider, Form, Input } from "@heroui/react";

import {
  fetchIsKakaoEnabledApi,
  getSafeNext,
  startKakaoLogin,
} from "@/apis/kakaoAuthApi";
import { isMemberConnected, loginApi } from "@/apis/memberApi";

/** 관리자 화면 등에서 넘어왔으면 그 화면으로 돌려보낸다. */
const getNextPath = () =>
  getSafeNext(new URLSearchParams(window.location.search).get("next"));

export default function LoginForm() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isPasswordChanged, setIsPasswordChanged] = useState(false);
  const [isKakaoEnabled, setIsKakaoEnabled] = useState(false);
  const [isKakaoLoading, setIsKakaoLoading] = useState(false);

  useEffect(() => {
    fetchIsKakaoEnabledApi().then(setIsKakaoEnabled);
    setIsPasswordChanged(
      new URLSearchParams(window.location.search).get("reset") === "done",
    );

    // 카카오 화면에서 뒤로 가기로 돌아오면 멈춰 있던 버튼을 되살린다.
    const handlePageShow = () => setIsKakaoLoading(false);

    window.addEventListener("pageshow", handlePageShow);

    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);

  const handleKakaoLogin = async () => {
    setIsKakaoLoading(true);
    setErrorMessage("");
    try {
      await startKakaoLogin(getNextPath());
    } catch {
      setErrorMessage("카카오 로그인을 열지 못했어요.");
      setIsKakaoLoading(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    setIsLoading(true);
    setErrorMessage("");
    try {
      await loginApi(
        String(formData.get("email")),
        String(formData.get("password")),
      );
      router.push(getNextPath());
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "로그인하지 못했어요.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Form
      className="flex w-full flex-col gap-5"
      validationBehavior="native"
      onSubmit={handleSubmit}
    >
      <Input
        isRequired
        autoComplete="email"
        errorMessage="이메일을 정확히 입력해주세요."
        label="이메일"
        labelPlacement="outside"
        name="email"
        placeholder="you@example.com"
        radius="sm"
        size="lg"
        type="email"
      />
      <Input
        isRequired
        autoComplete="current-password"
        errorMessage="비밀번호를 입력해주세요."
        label="비밀번호"
        labelPlacement="outside"
        name="password"
        placeholder="비밀번호를 입력해주세요"
        radius="sm"
        size="lg"
        type="password"
      />

      <Link
        className="-mt-2 self-end py-1 text-sm text-zinc-600 underline underline-offset-4 dark:text-zinc-300"
        href="/auth/forgot"
      >
        비밀번호를 잊으셨나요?
      </Link>

      {isPasswordChanged && !errorMessage && (
        <p className="w-full rounded-medium bg-success-50 px-3 py-2 text-sm text-success-700">
          비밀번호를 바꿨어요. 새 비밀번호로 로그인해주세요.
        </p>
      )}
      {errorMessage && (
        <p className="w-full rounded-medium bg-danger-50 px-3 py-2 text-sm text-danger">
          {errorMessage}
        </p>
      )}

      <div className="mt-3 flex w-full flex-col gap-2">
        <Button
          fullWidth
          color="primary"
          isLoading={isLoading}
          radius="sm"
          size="lg"
          type="submit"
        >
          로그인
        </Button>
        <Button
          fullWidth
          className="bg-[#FEE500] font-semibold text-black/85"
          isDisabled={!isKakaoEnabled}
          isLoading={isKakaoLoading}
          radius="sm"
          size="lg"
          startContent={
            !isKakaoLoading && (
              <Image alt="" height={16} src="/kakao.svg" width={16} />
            )
          }
          onPress={handleKakaoLogin}
        >
          {isKakaoEnabled ? "카카오 로그인" : "카카오 로그인 (준비 중)"}
        </Button>
      </div>

      <div className="mt-4 flex w-full items-center gap-3">
        <Divider className="flex-1" />
        <span className="text-xs text-zinc-400">아직 회원이 아니신가요?</span>
        <Divider className="flex-1" />
      </div>
      <Button
        fullWidth
        as={Link}
        href="/auth/registration"
        radius="sm"
        size="lg"
        variant="bordered"
      >
        회원가입
      </Button>

      {!isMemberConnected && (
        <p className="w-full text-center text-xs text-zinc-400">
          체험 모드: 가입 정보가 이 기기에만 저장돼요.
        </p>
      )}
    </Form>
  );
}
