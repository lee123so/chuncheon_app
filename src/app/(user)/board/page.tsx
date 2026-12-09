"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button, Card, CardBody, CardFooter, Image, Spinner } from "@heroui/react";
import { ChevronLeftIcon, PhotoIcon, PlusIcon } from "@heroicons/react/24/outline";

import {
  PhotoPost,
  fetchPostListApi,
  getRelativeTime,
  isBoardConnected,
} from "@/apis/boardApi";

export default function BoardPage() {
  const [postList, setPostList] = useState<PhotoPost[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const handleLoad = async () => {
      try {
        setPostList(await fetchPostListApi());
      } catch (error) {
        setErrorMessage((error as Error).message);
      } finally {
        setIsLoading(false);
      }
    };

    handleLoad();
  }, []);

  return (
    <div className="pb-4">
      <header className="flex items-center justify-between py-2">
        <div className="flex items-center gap-1">
          <Link aria-label="홈으로" className="p-1 -ml-1" href="/home">
            <ChevronLeftIcon className="size-5" />
          </Link>
          <h1 className="text-lg font-bold text-[#005197] dark:text-blue-300">
            사진 게시판
          </h1>
        </div>
        <Button
          as={Link}
          color="primary"
          href="/board/write"
          radius="full"
          size="sm"
          startContent={<PlusIcon className="size-4" />}
        >
          글쓰기
        </Button>
      </header>

      {!isBoardConnected && (
        <p className="mt-2 rounded-xl bg-amber-50 dark:bg-amber-900/30 px-3 py-2 text-xs text-amber-700 dark:text-amber-200">
          체험 모드예요. 지금 올린 사진은 이 기기에만 저장되고 다른 사람에게는
          보이지 않아요.
        </p>
      )}

      {isLoading && (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      )}

      {errorMessage && (
        <p className="py-20 text-center text-sm text-color_error">{errorMessage}</p>
      )}

      {!isLoading && !errorMessage && postList.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-20 text-gray-400">
          <PhotoIcon className="size-12" />
          <p className="text-sm">아직 올라온 사진이 없어요.</p>
          <Button as={Link} color="primary" href="/board/write" variant="flat">
            첫 사진 올리기
          </Button>
        </div>
      )}

      <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-4">
        {postList.map((post) => (
          <li key={post.id}>
            <Card
              isPressable
              as={Link}
              className="w-full"
              href={`/board/${post.id}`}
              shadow="sm"
            >
              <CardBody className="overflow-visible p-0">
                <Image
                  removeWrapper
                  alt={post.title}
                  className="aspect-[4/3] h-auto w-full object-cover"
                  radius="lg"
                  src={post.imageUrl}
                />
              </CardBody>
              <CardFooter className="flex flex-col items-start gap-0.5 py-3 text-small">
                <b className="w-full line-clamp-1 text-left">{post.title}</b>
                <p className="text-xs text-default-500">
                  {post.author} · {getRelativeTime(post.createdAt)}
                </p>
              </CardFooter>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
