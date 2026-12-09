"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Image, Spinner } from "@heroui/react";
import { ChevronLeftIcon } from "@heroicons/react/24/outline";

import { PhotoPost, fetchPostApi, getRelativeTime } from "@/apis/boardApi";

export default function BoardDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [post, setPost] = useState<PhotoPost | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const handleLoad = async () => {
      try {
        setPost(await fetchPostApi(id));
      } finally {
        setIsLoading(false);
      }
    };

    handleLoad();
  }, [id]);

  return (
    <div className="mx-auto max-w-3xl pb-4">
      <header className="flex items-center gap-1 py-2">
        <Link aria-label="목록으로" className="p-1 -ml-1" href="/board">
          <ChevronLeftIcon className="size-5" />
        </Link>
        <h1 className="text-lg font-bold text-[#005197] dark:text-blue-300">
          사진 게시판
        </h1>
      </header>

      {isLoading && (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      )}

      {!isLoading && !post && (
        <p className="py-20 text-center text-sm text-gray-400">
          게시글을 찾을 수 없어요.
        </p>
      )}

      {post && (
        <article className="mt-2 flex flex-col gap-3">
          <div>
            <h2 className="text-xl font-bold">{post.title}</h2>
            <p className="text-xs text-default-500">
              {post.author} · {getRelativeTime(post.createdAt)}
            </p>
          </div>
          <Image
            removeWrapper
            alt={post.title}
            className="w-full object-contain"
            radius="lg"
            src={post.imageUrl}
          />
          {post.content && (
            <p className="whitespace-pre-wrap text-sm leading-relaxed">
              {post.content}
            </p>
          )}
        </article>
      )}
    </div>
  );
}
