"use client";

import { FormEvent, useEffect, useState } from "react";
import { Button, Card, CardBody, Input, Textarea } from "@heroui/react";

import {
  formatPassageReference,
  loadBibleChapter,
  parseBibleReference,
} from "@/apis/bibleApi";
import {
  DEFAULT_HOME_VERSE,
  HomeVerse,
  VERSE_CONTENT_MAX_LENGTH,
  VERSE_REFERENCE_MAX_LENGTH,
  fetchHomeVerseApi,
  updateHomeVerseApi,
} from "@/apis/verseApi";
import {
  AdminListState,
  AdminTitle,
  Notice,
  useAdminData,
} from "@/components/admin/AdminUi";
import { VerseCardView } from "@/components/VerseCard";

export default function AdminVersePage() {
  const { data, isLoading, errorMessage, reload } = useAdminData<HomeVerse>(
    fetchHomeVerseApi,
    DEFAULT_HOME_VERSE,
  );
  const [form, setForm] = useState<HomeVerse>(DEFAULT_HOME_VERSE);
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingPassage, setIsLoadingPassage] = useState(false);

  useEffect(() => setForm(data), [data]);

  const handleChange = (patch: Partial<HomeVerse>) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setMessage("");
    setFormError("");
  };

  /** 적어 둔 장절(예: 민 6:24)의 본문을 앱 안의 성경에서 가져온다. */
  const handleLoadPassage = async () => {
    setMessage("");
    setFormError("");
    const passage = parseBibleReference(form.reference);

    if (!passage || passage.verses.length === 0) {
      setFormError("장절을 '민수기 6:24' 처럼 절까지 적어 주세요.");

      return;
    }
    setIsLoadingPassage(true);
    try {
      const chapter = await loadBibleChapter(passage.book.id, passage.chapter);

      if (passage.verses.some((verse) => !chapter[verse - 1])) {
        setFormError("그 장에 없는 절이에요. 장절을 확인해 주세요.");

        return;
      }
      const content = passage.verses
        .map((verse) => chapter[verse - 1])
        .join("\n");

      if (content.length > VERSE_CONTENT_MAX_LENGTH) {
        setFormError("말씀이 너무 길어요. 절 수를 줄여 주세요.");

        return;
      }
      setForm({ content, reference: formatPassageReference(passage) });
    } catch (error) {
      setFormError((error as Error).message);
    } finally {
      setIsLoadingPassage(false);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setMessage("");
    setFormError("");
    const verse = {
      content: form.content.trim(),
      reference: form.reference.trim(),
    };

    if (!verse.content) {
      setFormError("말씀을 적어 주세요.");

      return;
    }
    setIsSaving(true);
    try {
      await updateHomeVerseApi(verse);
      setMessage("푯대 말씀을 바꿨어요. 홈에 바로 보여요.");
      reload();
    } catch (error) {
      setFormError((error as Error).message);
    }
    setIsSaving(false);
  };

  const isReady = !isLoading && !errorMessage;

  return (
    <div className="pb-8">
      <AdminTitle
        description="홈 맨 위 카드에 보이는 말씀이에요. 저장하면 모든 회원에게 보여요."
        title="푯대 말씀"
      />
      <AdminListState
        emptyText=""
        errorMessage={errorMessage}
        isEmpty={false}
        isLoading={isLoading && !message}
      />
      {(isReady || message) && (
        <div className="mt-3 flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-start lg:gap-8">
          <div>
            <p className="pb-2 text-sm font-semibold text-default-500">
              홈 미리보기
            </p>
            <VerseCardView {...form} />
          </div>
          <Card className="w-full">
            <CardBody>
              <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
                <div className="flex items-center gap-2">
                  <Input
                    label="장절"
                    maxLength={VERSE_REFERENCE_MAX_LENGTH}
                    placeholder="민수기 6:24"
                    value={form.reference}
                    onValueChange={(reference) => handleChange({ reference })}
                  />
                  <Button
                    className="h-14 shrink-0"
                    isLoading={isLoadingPassage}
                    variant="flat"
                    onPress={handleLoadPassage}
                  >
                    본문 가져오기
                  </Button>
                </div>
                <Textarea
                  isRequired
                  description={`줄을 바꾸면 홈에서도 그대로 바뀌어요. (${form.content.length}/${VERSE_CONTENT_MAX_LENGTH}자)`}
                  label="말씀"
                  maxLength={VERSE_CONTENT_MAX_LENGTH}
                  minRows={4}
                  value={form.content}
                  onValueChange={(content) => handleChange({ content })}
                />
                <Notice>{message}</Notice>
                <Notice tone="error">{formError}</Notice>
                <Button color="primary" isLoading={isSaving} type="submit">
                  저장
                </Button>
              </form>
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  );
}
