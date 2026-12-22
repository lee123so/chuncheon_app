"use client";

import { FormEvent, Suspense, useEffect, useState } from "react";

import { getSession } from "@/apis/supabaseAuth";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, Checkbox, Input, Textarea } from "@heroui/react";
import { ChevronLeftIcon } from "@heroicons/react/24/outline";

import {
  PRAYER_CONTENT_MAX_LENGTH,
  createPrayerApi,
  fetchPrayerListApi,
  updatePrayerApi,
} from "@/apis/prayerApi";

// 사진 게시판과 같은 키를 써서 이름을 한 번만 입력하면 되게 한다.
const AUTHOR_STORAGE_KEY = "chuncheon-board-author";

function PrayerWriteForm() {
  const router = useRouter();
  const editId = useSearchParams().get("edit");
  const [content, setContent] = useState("");
  const [author, setAuthor] = useState("");

  // 로그인했으면 이름을 미리 채워 둔다.
  useEffect(() => {
    const name = getSession()?.name;

    if (name) setAuthor((prev) => prev || name);
  }, []);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [isEditReady, setIsEditReady] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    // 처음 쓰면 로그인한 회원 이름을 작성자로 채워 둔다.
    setAuthor(
      localStorage.getItem(AUTHOR_STORAGE_KEY) ?? getSession()?.name ?? "",
    );
  }, []);

  // 고치기로 들어왔으면 원래 글을 채운다.
  useEffect(() => {
    if (!editId) return;
    fetchPrayerListApi()
      .then((list) => {
        const prayer = list.find((item) => item.id === editId);

        if (!prayer?.isMine) {
          setErrorMessage("내가 쓴 글만 고칠 수 있어요.");

          return;
        }
        setContent(prayer.content);
        setIsAnonymous(prayer.isAnonymous);
        // 익명 글에는 이름이 없으므로 미리 채워 둔 내 이름을 그대로 둔다.
        if (!prayer.isAnonymous) setAuthor(prayer.author);
        setIsEditReady(true);
      })
      .catch((error: Error) => setErrorMessage(error.message));
  }, [editId]);

  const hasRequiredFields = Boolean(
    content.trim() &&
      (isAnonymous || author.trim()) &&
      (!editId || isEditReady),
  );

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!hasRequiredFields) return;

    setIsSubmitting(true);
    setErrorMessage("");
    try {
      const prayer = {
        content: content.trim(),
        author: author.trim(),
        isAnonymous,
      };

      if (!isAnonymous) localStorage.setItem(AUTHOR_STORAGE_KEY, prayer.author);
      if (editId) await updatePrayerApi(editId, prayer);
      else await createPrayerApi(prayer);
      router.replace("/prayer");
    } catch (error) {
      setErrorMessage((error as Error).message);
      setIsSubmitting(false);
    }
  };

  return (
    <form className="flex flex-col gap-4 pb-4" onSubmit={handleSubmit}>
      <header className="flex items-center gap-1 py-2">
        <Link aria-label="목록으로" className="app-back-btn" href="/prayer">
          <ChevronLeftIcon className="size-5" />
        </Link>
        <h1 className="app-nav-title">
          {editId ? "기도부탁 고치기" : "기도부탁 올리기"}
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
      {!isAnonymous && (
        <Input
          isRequired
          label="이름"
          maxLength={20}
          placeholder="예) 홍길동"
          value={author}
          onValueChange={setAuthor}
        />
      )}
      <Checkbox isSelected={isAnonymous} size="sm" onValueChange={setIsAnonymous}>
        익명으로 올리기 (이름을 남기지 않고, 관리자도 앱에서 볼 수 없어요)
      </Checkbox>

      {errorMessage && <p className="text-sm text-color_error">{errorMessage}</p>}

      <Button
        color="primary"
        isDisabled={!hasRequiredFields}
        isLoading={isSubmitting}
        size="lg"
        type="submit"
      >
        {editId ? "저장하기" : "올리기"}
      </Button>
    </form>
  );
}

export default function PrayerWritePage() {
  return (
    <Suspense>
      <PrayerWriteForm />
    </Suspense>
  );
}
