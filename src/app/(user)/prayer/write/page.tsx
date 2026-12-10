"use client";

import { FormEvent, useEffect, useState } from "react";

import { getSession } from "@/apis/supabaseAuth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Checkbox, Input, Textarea } from "@heroui/react";
import { ChevronLeftIcon } from "@heroicons/react/24/outline";

import { PRAYER_CONTENT_MAX_LENGTH, createPrayerApi } from "@/apis/prayerApi";

// 사진 게시판과 같은 키를 써서 이름을 한 번만 입력하면 되게 한다.
const AUTHOR_STORAGE_KEY = "chuncheon-board-author";

export default function PrayerWritePage() {
  const router = useRouter();
  const [content, setContent] = useState("");
  const [author, setAuthor] = useState("");

  // 로그인했으면 이름을 미리 채워 둔다.
  useEffect(() => {
    const name = getSession()?.name;

    if (name) setAuthor((prev) => prev || name);
  }, []);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    // 처음 쓰면 로그인한 회원 이름을 작성자로 채워 둔다.
    setAuthor(
      localStorage.getItem(AUTHOR_STORAGE_KEY) ?? getSession()?.name ?? "",
    );
  }, []);

  const hasRequiredFields = Boolean(content.trim() && author.trim());

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!hasRequiredFields) return;

    setIsSubmitting(true);
    setErrorMessage("");
    try {
      localStorage.setItem(AUTHOR_STORAGE_KEY, author.trim());
      await createPrayerApi({
        content: content.trim(),
        author: author.trim(),
        isAnonymous,
      });
      router.replace("/prayer");
    } catch (error) {
      setErrorMessage((error as Error).message);
      setIsSubmitting(false);
    }
  };

  return (
    <form className="flex flex-col gap-4 pb-4" onSubmit={handleSubmit}>
      <header className="flex items-center gap-1 py-2">
        <Link aria-label="목록으로" className="p-1 -ml-1" href="/prayer">
          <ChevronLeftIcon className="size-5" />
        </Link>
        <h1 className="text-lg font-bold text-[#005197] dark:text-blue-300">
          기도부탁 올리기
        </h1>
      </header>

      <Textarea
        isRequired
        description={`${content.length}/${PRAYER_CONTENT_MAX_LENGTH}`}
        label="기도제목"
        maxLength={PRAYER_CONTENT_MAX_LENGTH}
        minRows={6}
        placeholder="함께 기도해 주었으면 하는 내용을 적어 주세요."
        value={content}
        onValueChange={setContent}
      />
      <Input
        isRequired
        label="이름"
        maxLength={20}
        placeholder="예) 홍길동"
        value={author}
        onValueChange={setAuthor}
      />
      <Checkbox isSelected={isAnonymous} size="sm" onValueChange={setIsAnonymous}>
        익명으로 올리기 (목록에 이름 대신 &lsquo;익명&rsquo;으로 보여요)
      </Checkbox>

      {errorMessage && <p className="text-sm text-color_error">{errorMessage}</p>}

      <Button
        color="primary"
        isDisabled={!hasRequiredFields}
        isLoading={isSubmitting}
        size="lg"
        type="submit"
      >
        올리기
      </Button>
    </form>
  );
}
