"use client";

import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Input, Textarea } from "@heroui/react";
import { CameraIcon, ChevronLeftIcon } from "@heroicons/react/24/outline";

import { createPostApi } from "@/apis/boardApi";

const AUTHOR_STORAGE_KEY = "chuncheon-board-author";
const TITLE_MAX_LENGTH = 50;
const CONTENT_MAX_LENGTH = 1000;

export default function BoardWritePage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [content, setContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    setAuthor(localStorage.getItem(AUTHOR_STORAGE_KEY) ?? "");
  }, []);

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);

    setPreviewUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [file]);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];

    if (selectedFile) setFile(selectedFile);
  };

  const hasRequiredFields = Boolean(file && title.trim() && author.trim());

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!file || !hasRequiredFields) return;

    setIsSubmitting(true);
    setErrorMessage("");
    try {
      localStorage.setItem(AUTHOR_STORAGE_KEY, author.trim());
      const post = await createPostApi({
        file,
        title: title.trim(),
        author: author.trim(),
        content: content.trim(),
      });

      router.replace(`/board/${post.id}`);
    } catch (error) {
      setErrorMessage((error as Error).message);
      setIsSubmitting(false);
    }
  };

  return (
    <form className="mx-auto flex max-w-2xl flex-col gap-4 pb-4" onSubmit={handleSubmit}>
      <header className="flex items-center gap-1 py-2">
        <Link aria-label="목록으로" className="p-1 -ml-1" href="/board">
          <ChevronLeftIcon className="size-5" />
        </Link>
        <h1 className="text-lg font-bold text-[#005197] dark:text-blue-300">
          사진 올리기
        </h1>
      </header>

      <button
        className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50 dark:border-gray-700 dark:bg-slate-900"
        type="button"
        onClick={() => fileInputRef.current?.click()}
      >
        {previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img alt="선택한 사진" className="h-full w-full object-cover" src={previewUrl} />
        ) : (
          <span className="flex flex-col items-center gap-2 text-gray-400">
            <CameraIcon className="size-10" />
            <span className="text-sm">사진 선택하기</span>
          </span>
        )}
      </button>
      <input
        ref={fileInputRef}
        hidden
        accept="image/*"
        type="file"
        onChange={handleFileChange}
      />

      <Input
        isRequired
        label="제목"
        maxLength={TITLE_MAX_LENGTH}
        value={title}
        onValueChange={setTitle}
      />
      <Input
        isRequired
        label="이름"
        placeholder="예: 이희수"
        value={author}
        onValueChange={setAuthor}
      />
      <Textarea
        label="내용"
        maxLength={CONTENT_MAX_LENGTH}
        minRows={4}
        placeholder="사진에 대해 이야기해 주세요. (선택)"
        value={content}
        onValueChange={setContent}
      />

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
