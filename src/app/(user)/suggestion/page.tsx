"use client";

import { FormEvent, useEffect, useState } from "react";
import { Button, Card, CardBody, Chip, Textarea } from "@heroui/react";
import { EyeSlashIcon, UserIcon } from "@heroicons/react/24/outline";
import clsx from "clsx";

import { formatDate } from "@/apis/adminApi";
import {
  SUGGESTION_MAX_LENGTH,
  SuggestionRow,
  deleteSuggestionApi,
  fetchMySuggestionListApi,
  isSuggestionConnected,
  submitSuggestionApi,
} from "@/apis/suggestionApi";
import PageHeader from "@/components/common/PageHeader";

const MODE_LIST = [
  {
    isAnonymous: true,
    label: "익명",
    icon: EyeSlashIcon,
    description:
      "이름과 계정을 저장하지 않아요. 관리자도 누가 썼는지 알 수 없고, 보낸 뒤에는 나도 다시 보거나 지울 수 없어요.",
  },
  {
    isAnonymous: false,
    label: "실명",
    icon: UserIcon,
    description:
      "회원 정보의 이름과 함께 관리자에게 전해져요. 확인했는지 아래에서 볼 수 있어요.",
  },
];

export default function SuggestionPage() {
  const [content, setContent] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [myList, setMyList] = useState<SuggestionRow[]>([]);

  const loadMyList = () =>
    fetchMySuggestionListApi()
      .then(setMyList)
      .catch(() => {});

  useEffect(() => {
    loadMyList();
  }, []);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!content.trim() || isSubmitting) return;
    setIsSubmitting(true);
    setMessage("");
    setErrorMessage("");
    try {
      await submitSuggestionApi(content.trim(), isAnonymous);
      setContent("");
      setMessage(
        isAnonymous ? "익명으로 건의를 보냈어요." : "실명으로 건의를 보냈어요.",
      );
      if (!isAnonymous) await loadMyList();
    } catch (error) {
      setErrorMessage((error as Error).message);
    }
    setIsSubmitting(false);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("이 건의를 지울까요? 되돌릴 수 없어요.")) return;
    try {
      await deleteSuggestionApi(id);
      setMyList((list) => list.filter((item) => item.id !== id));
    } catch (error) {
      setErrorMessage((error as Error).message);
    }
  };

  return (
    <div className="flex flex-col gap-4 pb-4">
      <PageHeader
        backHref="/home"
        description="청년회에 바라는 점을 편하게 적어 주세요. 관리자만 읽어요."
        title="건의사항"
      />

      {!isSuggestionConnected && (
        <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:bg-amber-900/30 dark:text-amber-200">
          체험 모드예요. 지금 보낸 건의는 관리자에게 전해지지 않아요.
        </p>
      )}

      <Card className="w-full" shadow="sm">
        <CardBody as="form" className="gap-4 p-4" onSubmit={handleSubmit}>
          <div
            aria-label="이름 공개 방식"
            className="grid grid-cols-2 gap-1 rounded-2xl bg-default-100 p-1"
            role="radiogroup"
          >
            {MODE_LIST.map((mode) => {
              const isSelected = mode.isAnonymous === isAnonymous;

              return (
                <label
                  key={mode.label}
                  className={clsx(
                    "flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 text-[15px] font-semibold transition-colors focus-within:ring-2 focus-within:ring-primary",
                    isSelected
                      ? "bg-white text-primary shadow-sm dark:bg-[#48484A] dark:text-white"
                      : "text-default-500",
                  )}
                >
                  <input
                    checked={isSelected}
                    className="sr-only"
                    name="mode"
                    type="radio"
                    onChange={() => setIsAnonymous(mode.isAnonymous)}
                  />
                  <mode.icon className="size-5" />
                  {mode.label}
                </label>
              );
            })}
          </div>
          <p className="text-[13px] leading-relaxed text-default-500">
            {
              MODE_LIST.find((mode) => mode.isAnonymous === isAnonymous)
                ?.description
            }
          </p>
          <Textarea
            aria-label="건의 내용"
            description={`${content.length}/${SUGGESTION_MAX_LENGTH}`}
            maxLength={SUGGESTION_MAX_LENGTH}
            minRows={6}
            placeholder="예) 모임 시간을 30분 늦추면 좋겠어요."
            value={content}
            onValueChange={(value) => {
              setContent(value);
              setMessage("");
            }}
          />
          {message && (
            <p
              className="rounded-xl bg-green-50 px-4 py-2 text-sm text-green-700 dark:bg-green-900/30 dark:text-green-300"
              role="status"
            >
              {message}
            </p>
          )}
          {errorMessage && (
            <p className="text-sm text-color_error" role="alert">
              {errorMessage}
            </p>
          )}
          <Button
            color="primary"
            isDisabled={!content.trim()}
            isLoading={isSubmitting}
            size="lg"
            type="submit"
          >
            {isAnonymous ? "익명으로 보내기" : "실명으로 보내기"}
          </Button>
        </CardBody>
      </Card>

      {myList.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="app-section-title">내가 실명으로 보낸 건의</h2>
          <ul className="flex flex-col gap-2">
            {myList.map((item) => (
              <li key={item.id}>
                <Card className="w-full" shadow="sm">
                  <CardBody className="gap-2 p-4">
                    <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed">
                      {item.content}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-default-500">
                      <span>{formatDate(item.created_on)}</span>
                      <Chip
                        color={item.is_checked ? "success" : "default"}
                        size="sm"
                        variant="flat"
                      >
                        {item.is_checked ? "관리자 확인함" : "확인 전"}
                      </Chip>
                      <Button
                        className="ml-auto"
                        color="danger"
                        size="sm"
                        variant="light"
                        onPress={() => handleDelete(item.id)}
                      >
                        삭제
                      </Button>
                    </div>
                  </CardBody>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
