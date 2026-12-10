"use client";

import { FormEvent, useEffect, useState } from "react";

import { getSession } from "@/apis/supabaseAuth";
import { useRouter } from "next/navigation";
import { Button, Input, Textarea } from "@heroui/react";

import { AUTHOR_STORAGE_KEY, createAlbumApi } from "@/apis/boardApi";
import BoardHeader from "@/components/board/BoardHeader";

const TITLE_MAX_LENGTH = 50;
const DESCRIPTION_MAX_LENGTH = 300;

export default function AlbumCreatePage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [author, setAuthor] = useState("");

  // 로그인했으면 이름을 미리 채워 둔다.
  useEffect(() => {
    const name = getSession()?.name;

    if (name) setAuthor((prev) => prev || name);
  }, []);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    // 처음 쓰면 로그인한 회원 이름을 작성자로 채워 둔다.
    setAuthor(
      localStorage.getItem(AUTHOR_STORAGE_KEY) ?? getSession()?.name ?? "",
    );
  }, []);

  const hasRequiredFields = Boolean(title.trim() && author.trim());

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!hasRequiredFields) return;

    setIsSubmitting(true);
    setErrorMessage("");
    try {
      localStorage.setItem(AUTHOR_STORAGE_KEY, author.trim());
      const album = await createAlbumApi({
        title: title.trim(),
        description: description.trim(),
        author: author.trim(),
      });

      router.replace(`/board/albums/${album.id}`);
    } catch (error) {
      setErrorMessage((error as Error).message);
      setIsSubmitting(false);
    }
  };

  return (
    <form className="mx-auto flex max-w-2xl flex-col gap-4 pb-4" onSubmit={handleSubmit}>
      <BoardHeader backHref="/board" title="앨범 만들기" />
      <Input
        isRequired
        label="앨범 이름"
        maxLength={TITLE_MAX_LENGTH}
        placeholder="예: 2026 여름 수련회"
        value={title}
        onValueChange={setTitle}
      />
      <Textarea
        label="설명"
        maxLength={DESCRIPTION_MAX_LENGTH}
        minRows={3}
        placeholder="어떤 사진을 모으는 앨범인가요? (선택)"
        value={description}
        onValueChange={setDescription}
      />
      <Input
        isRequired
        label="만든 사람"
        placeholder="예: 이희수"
        value={author}
        onValueChange={setAuthor}
      />
      {errorMessage && (
        <p className="text-sm text-color_error">{errorMessage}</p>
      )}
      <Button
        color="primary"
        isDisabled={!hasRequiredFields}
        isLoading={isSubmitting}
        size="lg"
        type="submit"
      >
        만들기
      </Button>
    </form>
  );
}
