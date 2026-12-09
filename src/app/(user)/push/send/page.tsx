"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { Button, Input, Textarea } from "@heroui/react";
import { ChevronLeftIcon } from "@heroicons/react/24/outline";

import { sendPushApi } from "@/apis/pushApi";

const TITLE_MAX_LENGTH = 60;
const BODY_MAX_LENGTH = 200;

/** 임원진용 알림 보내기 화면. 나중에 관리자 화면으로 옮겨도 된다. */
export default function PushSendPage() {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [url, setUrl] = useState("/home");
  const [secret, setSecret] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [resultMessage, setResultMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setIsSending(true);
    setResultMessage("");
    setErrorMessage("");
    try {
      const result = await sendPushApi(secret, {
        title: title.trim(),
        body: body.trim(),
        url: url.trim() || "/home",
      });

      setResultMessage(
        `${result.total}대 중 ${result.sent}대에 보냈어요.` +
          (result.removed ? ` (알림을 끈 ${result.removed}대는 목록에서 뺐어요)` : "") +
          (result.failed ? ` 실패 ${result.failed}대` : "")
      );
    } catch (error) {
      setErrorMessage((error as Error).message);
    }
    setIsSending(false);
  };

  return (
    <form className="flex flex-col gap-4 pb-24" onSubmit={handleSubmit}>
      <header className="flex items-center gap-1 py-2">
        <Link aria-label="내 정보로" className="p-1 -ml-1" href="/profile">
          <ChevronLeftIcon className="size-5" />
        </Link>
        <h1 className="text-lg font-bold text-[#005197] dark:text-blue-300">
          알림 보내기
        </h1>
      </header>

      <p className="text-sm text-color_text_highlight">
        알림을 켜 둔 모든 회원에게 푸시 알림을 보내요.
      </p>

      <Input
        isRequired
        label="제목"
        maxLength={TITLE_MAX_LENGTH}
        placeholder="예: 새 공지가 올라왔어요"
        value={title}
        onValueChange={setTitle}
      />
      <Textarea
        label="내용"
        maxLength={BODY_MAX_LENGTH}
        minRows={3}
        placeholder="예: 이번 주 토요일 수련회 안내를 확인해 주세요."
        value={body}
        onValueChange={setBody}
      />
      <Input
        description="알림을 눌렀을 때 열 화면이에요. 예: /home, /schedule"
        label="열 화면"
        value={url}
        onValueChange={setUrl}
      />
      <Input
        isRequired
        autoComplete="off"
        label="보내기 비밀번호"
        type="password"
        value={secret}
        onValueChange={setSecret}
      />

      {resultMessage && <p className="text-sm text-success">{resultMessage}</p>}
      {errorMessage && <p className="text-sm text-color_error">{errorMessage}</p>}

      <Button
        color="primary"
        isDisabled={!title.trim() || !secret}
        isLoading={isSending}
        size="lg"
        type="submit"
      >
        보내기
      </Button>
    </form>
  );
}
