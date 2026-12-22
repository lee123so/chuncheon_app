"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Form, Input, Spinner } from "@heroui/react";

import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  resetPasswordApi,
  takeRecoveryToken,
} from "@/apis/passwordApi";
import AuthPageLayout from "@/components/login/AuthPageLayout";

/** 메일 링크로 들어와 새 비밀번호를 정하는 화면 */
export default function ResetPasswordPage() {
  const router = useRouter();
  const [isLinkValid, setIsLinkValid] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [passwordCheck, setPasswordCheck] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const isMismatch = passwordCheck.length > 0 && password !== passwordCheck;

  useEffect(() => setIsLinkValid(takeRecoveryToken()), []);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (password !== passwordCheck) return;

    setIsLoading(true);
    setErrorMessage("");
    try {
      await resetPasswordApi(password);
      router.replace("/auth/login?reset=done");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "비밀번호를 바꾸지 못했어요.",
      );
      // 그사이 링크가 만료됐으면 메일을 다시 받는 화면으로 바꾼다.
      setIsLinkValid(takeRecoveryToken());
      setIsLoading(false);
    }
  };

  if (isLinkValid === null) {
    return (
      <div className="flex min-h-[70dvh] items-center justify-center">
        <Spinner label="링크를 확인하고 있어요" />
      </div>
    );
  }

  if (!isLinkValid) {
    return (
      <AuthPageLayout
        description="링크가 만료됐거나 이미 사용됐어요."
        title="메일을 다시 받아주세요"
      >
        <Button
          fullWidth
          as={Link}
          color="primary"
          href="/auth/forgot"
          radius="sm"
          size="lg"
        >
          메일 다시 받기
        </Button>
      </AuthPageLayout>
    );
  }

  return (
    <AuthPageLayout
      description="바꾸면 모든 기기에서 로그아웃되고, 새 비밀번호로 다시 로그인해요."
      title="새 비밀번호 정하기"
    >
      <Form
        className="flex w-full flex-col gap-5"
        validationBehavior="native"
        onSubmit={handleSubmit}
      >
        <Input
          isRequired
          autoComplete="new-password"
          description={`${PASSWORD_MIN_LENGTH}~${PASSWORD_MAX_LENGTH}자로 입력해주세요.`}
          errorMessage={`${PASSWORD_MIN_LENGTH}~${PASSWORD_MAX_LENGTH}자로 입력해주세요.`}
          label="새 비밀번호"
          labelPlacement="outside"
          maxLength={PASSWORD_MAX_LENGTH}
          minLength={PASSWORD_MIN_LENGTH}
          placeholder="새 비밀번호"
          radius="sm"
          size="lg"
          type="password"
          value={password}
          onValueChange={setPassword}
        />
        <Input
          isRequired
          autoComplete="new-password"
          errorMessage="비밀번호가 일치하지 않아요."
          isInvalid={isMismatch}
          label="새 비밀번호 확인"
          labelPlacement="outside"
          placeholder="한 번 더 입력해주세요"
          radius="sm"
          size="lg"
          type="password"
          value={passwordCheck}
          onValueChange={setPasswordCheck}
        />
        {errorMessage && (
          <p className="w-full rounded-medium bg-danger-50 px-3 py-2 text-sm text-danger">
            {errorMessage}
          </p>
        )}
        <Button
          fullWidth
          color="primary"
          isLoading={isLoading}
          radius="sm"
          size="lg"
          type="submit"
        >
          비밀번호 바꾸기
        </Button>
      </Form>
    </AuthPageLayout>
  );
}
