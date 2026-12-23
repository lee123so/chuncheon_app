"use client";

import { FormEvent, Suspense, useEffect, useState } from "react";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, Checkbox, Textarea } from "@heroui/react";
import { ChevronLeftIcon } from "@heroicons/react/24/outline";

import {
  PRAYER_CONTENT_MAX_LENGTH,
  createPrayerApi,
  fetchPrayerListApi,
  updatePrayerApi,
} from "@/apis/prayerApi";
import AuthorField from "@/components/common/AuthorField";
import { useAuthor } from "@/hooks/useAuthor";

function PrayerWriteForm() {
  const router = useRouter();
  const editId = useSearchParams().get("edit");
  const [content, setContent] = useState("");
  const { author, setAuthor, saveAuthor } = useAuthor();
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [isEditReady, setIsEditReady] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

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

      if (!isAnonymous) saveAuthor();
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
        <AuthorField value={author} onValueChange={setAuthor} />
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
