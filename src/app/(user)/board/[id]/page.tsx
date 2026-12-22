"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button, Image, Spinner, Textarea } from "@heroui/react";

import {
  ETC_ALBUM_ID,
  PhotoPost,
  PHOTO_CAPTION_MAX_LENGTH,
  deletePhotoApi,
  fetchPostApi,
  getRelativeTime,
  updatePhotoCaptionApi,
} from "@/apis/boardApi";
import { canDeletePost } from "@/apis/postEditApi";
import BoardHeader from "@/components/board/BoardHeader";
import PostOwnerActions from "@/components/common/PostOwnerActions";
import { CommentSection, LikeButton } from "@/components/common/PostReactions";

export default function PhotoDetailPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const [photo, setPhoto] = useState<PhotoPost | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [caption, setCaption] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const handleLoad = async () => {
      try {
        setPhoto(await fetchPostApi(id));
      } finally {
        setIsLoading(false);
      }
    };

    handleLoad();
  }, [id]);

  const albumHref = `/board/albums/${photo?.albumId ?? ETC_ALBUM_ID}`;

  const handleSaveCaption = async () => {
    if (!photo) return;
    setIsSaving(true);
    try {
      setPhoto(await updatePhotoCaptionApi(photo, caption.trim()));
      setIsEditing(false);
    } catch (error) {
      alert((error as Error).message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!photo) return;
    await deletePhotoApi(photo);
    router.replace(albumHref);
  };

  return (
    <div className="mx-auto max-w-3xl pb-4">
      <BoardHeader backHref={albumHref} title="사진" />

      {isLoading && (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      )}

      {!isLoading && !photo && (
        <p className="py-20 text-center text-sm text-gray-400">
          사진을 찾을 수 없어요.
        </p>
      )}

      {photo && (
        <article className="mt-2 flex flex-col gap-3">
          <Image
            removeWrapper
            alt={photo.title}
            className="w-full object-contain"
            radius="lg"
            src={photo.imageUrl}
          />
          <p className="text-xs text-default-500">
            {photo.author} · {getRelativeTime(photo.createdAt)}
          </p>
          {isEditing && (
            <div className="flex flex-col gap-2">
              <Textarea
                label="설명"
                maxLength={PHOTO_CAPTION_MAX_LENGTH}
                minRows={3}
                placeholder="사진에 대해 이야기해 주세요. (선택)"
                value={caption}
                onValueChange={setCaption}
              />
              <div className="flex justify-end gap-2">
                <Button
                  isDisabled={isSaving}
                  size="sm"
                  variant="light"
                  onPress={() => setIsEditing(false)}
                >
                  취소
                </Button>
                <Button
                  color="primary"
                  isLoading={isSaving}
                  size="sm"
                  onPress={handleSaveCaption}
                >
                  저장하기
                </Button>
              </div>
            </div>
          )}
          {!isEditing && photo.content && (
            <p className="whitespace-pre-wrap text-sm leading-relaxed">
              {photo.content}
            </p>
          )}
          <div className="flex items-center justify-between">
            <LikeButton targetId={photo.id} targetType="photo" />
            {!isEditing && (
              <PostOwnerActions
                canDelete={canDeletePost(Boolean(photo.isMine))}
                canEdit={Boolean(photo.isMine)}
                label="사진"
                onDelete={handleDelete}
                onEdit={() => {
                  setCaption(photo.content);
                  setIsEditing(true);
                }}
              />
            )}
          </div>
          <hr className="border-default-200" />
          <CommentSection targetId={photo.id} targetType="photo" />
        </article>
      )}
    </div>
  );
}
