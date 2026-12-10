"use client";

import { ChangeEvent, FormEvent, Suspense, useEffect, useRef, useState } from "react";

import { getSession } from "@/apis/supabaseAuth";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, Input, Textarea } from "@heroui/react";
import { CameraIcon, XMarkIcon } from "@heroicons/react/24/solid";

import {
  AUTHOR_STORAGE_KEY,
  ETC_ALBUM_ID,
  PhotoAlbum,
  createPhotoListApi,
  fetchAlbumApi,
} from "@/apis/boardApi";
import BoardHeader from "@/components/board/BoardHeader";

const CAPTION_MAX_LENGTH = 1000;
const MAX_FILE_COUNT = 30;

type SelectedPhoto = { file: File; previewUrl: string };

function PhotoUploadForm() {
  const router = useRouter();
  const albumId = useSearchParams().get("album") ?? ETC_ALBUM_ID;
  const albumHref = `/board/albums/${albumId}`;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [album, setAlbum] = useState<PhotoAlbum | null>(null);
  const [selectedList, setSelectedList] = useState<SelectedPhoto[]>([]);
  const [author, setAuthor] = useState("");

  // 로그인했으면 이름을 미리 채워 둔다.
  useEffect(() => {
    const name = getSession()?.name;

    if (name) setAuthor((prev) => prev || name);
  }, []);
  const [caption, setCaption] = useState("");
  const [doneCount, setDoneCount] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    // 처음 쓰면 로그인한 회원 이름을 작성자로 채워 둔다.
    setAuthor(
      localStorage.getItem(AUTHOR_STORAGE_KEY) ?? getSession()?.name ?? "",
    );
    fetchAlbumApi(albumId)
      .then(setAlbum)
      .catch(() => setAlbum(null));
  }, [albumId]);

  useEffect(
    () => () =>
      selectedList.forEach((photo) => URL.revokeObjectURL(photo.previewUrl)),
    // 화면을 떠날 때만 미리보기 주소를 정리한다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(event.target.files ?? []);
    const addedList = fileList.map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
    }));

    setSelectedList((previous) =>
      [...previous, ...addedList].slice(0, MAX_FILE_COUNT),
    );
    event.target.value = "";
  };

  const handleRemove = (index: number) => {
    setSelectedList((previous) => {
      URL.revokeObjectURL(previous[index].previewUrl);

      return previous.filter((_, itemIndex) => itemIndex !== index);
    });
  };

  const hasRequiredFields = selectedList.length > 0 && Boolean(author.trim());

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!hasRequiredFields) return;

    setIsSubmitting(true);
    setErrorMessage("");
    setDoneCount(0);
    try {
      localStorage.setItem(AUTHOR_STORAGE_KEY, author.trim());
      await createPhotoListApi({
        albumId,
        albumTitle: album?.title ?? "사진",
        caption: caption.trim(),
        author: author.trim(),
        fileList: selectedList.map((photo) => photo.file),
        onProgress: setDoneCount,
      });
      router.replace(albumHref);
    } catch (error) {
      setErrorMessage((error as Error).message);
      setIsSubmitting(false);
    }
  };

  return (
    <form className="mx-auto flex max-w-2xl flex-col gap-4 pb-4" onSubmit={handleSubmit}>
      <BoardHeader backHref={albumHref} title="사진 올리기" />
      {album && (
        <p className="-mt-2 text-sm text-default-500">
          <b className="text-foreground">{album.title}</b> 앨범에 올려요
        </p>
      )}

      <ul className="grid grid-cols-3 gap-1">
        {selectedList.map((photo, index) => (
          <li key={photo.previewUrl} className="relative aspect-square">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              alt={`선택한 사진 ${index + 1}`}
              className="h-full w-full rounded-md object-cover"
              src={photo.previewUrl}
            />
            {!isSubmitting && (
              <button
                aria-label="사진 빼기"
                className="absolute right-1 top-1 rounded-full bg-black/60 p-0.5 text-white"
                type="button"
                onClick={() => handleRemove(index)}
              >
                <XMarkIcon className="size-4" />
              </button>
            )}
          </li>
        ))}
        {selectedList.length < MAX_FILE_COUNT && !isSubmitting && (
          <li>
            <button
              className="flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-md border-2 border-dashed border-gray-300 bg-gray-50 text-gray-400 dark:border-gray-700 dark:bg-slate-900"
              type="button"
              onClick={() => fileInputRef.current?.click()}
            >
              <CameraIcon className="size-7" />
              <span className="text-xs">
                {selectedList.length > 0 ? "더 고르기" : "사진 고르기"}
              </span>
            </button>
          </li>
        )}
      </ul>
      <p className="-mt-2 text-xs text-default-400">
        한 번에 {MAX_FILE_COUNT}장까지 올릴 수 있어요.
      </p>
      <input
        ref={fileInputRef}
        hidden
        multiple
        accept="image/*"
        type="file"
        onChange={handleFileChange}
      />

      <Input
        isRequired
        label="이름"
        placeholder="예: 이희수"
        value={author}
        onValueChange={setAuthor}
      />
      <Textarea
        label="설명"
        maxLength={CAPTION_MAX_LENGTH}
        minRows={3}
        placeholder="사진에 대해 이야기해 주세요. (선택)"
        value={caption}
        onValueChange={setCaption}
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
        {isSubmitting
          ? `올리는 중 ${doneCount}/${selectedList.length}`
          : `${selectedList.length || ""}${selectedList.length ? "장 " : ""}올리기`}
      </Button>
    </form>
  );
}

export default function PhotoUploadPage() {
  return (
    <Suspense>
      <PhotoUploadForm />
    </Suspense>
  );
}
