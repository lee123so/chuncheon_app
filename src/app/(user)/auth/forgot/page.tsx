"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Form, Input } from "@heroui/react";

import { requestPasswordResetApi } from "@/apis/passwordApi";
import AuthPageLayout from "@/components/login/AuthPageLayout";

/** 비밀번호를 새로 정하는 링크를 메일로 받는 화면 */
export default function ForgotPasswordPage() {
  const router = useRouter();
  const [isSent, setIsSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // 메일 앱에 다녀오면 화면이 새로 그려질 수 있어서, 보냈다는 표시를 주소에 남긴다.
  useEffect(() => {
    setIsSent(new URLSearchParams(window.location.search).has("sent"));
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    setIsLoading(true);
    setErrorMessage("");
    try {
      await requestPasswordResetApi(String(formData.get("email")));
      setIsSent(true);
      router.replace("/auth/forgot?sent=1");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "메일을 보내지 못했어요.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (isSent) {
    return (
      <AuthPageLayout
        description="가입한 이메일이 맞다면 곧 메일이 도착해요."
        title="메일을 확인해주세요"
      >
        <div className="flex flex-col gap-4">
          <ul className="list-disc rounded-large bg-white/70 p-4 pl-8 text-sm leading-relaxed text-zinc-700 dark:bg-zinc-900/60 dark:text-zinc-200">
            <li>메일의 링크를 누르면 새 비밀번호를 정할 수 있어요.</li>
            <li>보낸 사람은 Supabase로 보일 수 있어요.</li>
            <li>몇 분이 지나도 안 오면 스팸함도 봐주세요.</li>
          </ul>
          <Button
            fullWidth
            radius="sm"
            size="lg"
            variant="bordered"
            onPress={() => {
              setIsSent(false);
              router.replace("/auth/forgot");
            }}
          >
            다시 보내기
          </Button>
        </div>
      </AuthPageLayout>
    );
  }

  return (
    <AuthPageLayout
      description="가입한 이메일로 비밀번호를 새로 정하는 링크를 보내드려요."
      title="비밀번호 찾기"
    >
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
          메일 받기
        </Button>
      </Form>
    </AuthPageLayout>
  );
}
