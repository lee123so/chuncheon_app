"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Image, Spinner } from "@heroui/react";

import {
  ETC_ALBUM_ID,
  PhotoPost,
  fetchPostApi,
  getRelativeTime,
} from "@/apis/boardApi";
import BoardHeader from "@/components/board/BoardHeader";
import { CommentSection, LikeButton } from "@/components/common/PostReactions";

export default function PhotoDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [photo, setPhoto] = useState<PhotoPost | null>(null);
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

  return (
    <div className="mx-auto max-w-3xl pb-4">
      <BoardHeader
        backHref={`/board/albums/${photo?.albumId ?? ETC_ALBUM_ID}`}
        title="사진"
      />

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
          {photo.content && (
            <p className="whitespace-pre-wrap text-sm leading-relaxed">
              {photo.content}
            </p>
          )}
          <div>
            <LikeButton targetId={photo.id} targetType="photo" />
          </div>
          <hr className="border-default-200" />
          <CommentSection targetId={photo.id} targetType="photo" />
        </article>
      )}
    </div>
  );
}
