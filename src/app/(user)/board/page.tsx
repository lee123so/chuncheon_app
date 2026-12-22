"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button, Spinner } from "@heroui/react";
import { PhotoIcon, PlusIcon } from "@heroicons/react/24/outline";

import PhotoThumb from "@/components/board/PhotoThumb";
import { PhotoAlbum, fetchAlbumListApi } from "@/apis/boardApi";
import BoardHeader from "@/components/board/BoardHeader";
import DemoModeNotice from "@/components/board/DemoModeNotice";

export default function AlbumListPage() {
  const [albumList, setAlbumList] = useState<PhotoAlbum[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const handleLoad = async () => {
      try {
        setAlbumList(await fetchAlbumListApi());
      } catch (error) {
        setErrorMessage((error as Error).message);
      } finally {
        setIsLoading(false);
      }
    };

    handleLoad();
  }, []);

  return (
    <div className="mx-auto max-w-3xl pb-4">
      <BoardHeader
        action={
          <Button
            as={Link}
            color="primary"
            href="/board/albums/new"
            radius="full"
            size="sm"
            startContent={<PlusIcon className="size-4" />}
          >
            앨범 만들기
          </Button>
        }
        backHref="/home"
        title="사진첩"
      />
      <DemoModeNotice />

      {isLoading && (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      )}

      {errorMessage && (
        <p className="py-20 text-center text-sm text-color_error">
          {errorMessage}
        </p>
      )}

      {!isLoading && !errorMessage && albumList.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-20 text-gray-400">
          <PhotoIcon className="size-12" />
          <p className="text-sm">아직 앨범이 없어요.</p>
          <Button
            as={Link}
            color="primary"
            href="/board/albums/new"
            variant="flat"
          >
            첫 앨범 만들기
          </Button>
        </div>
      )}

      <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-3 lg:grid-cols-4">
        {albumList.map((album) => (
          <li key={album.id}>
            <Link className="block" href={`/board/albums/${album.id}`}>
              <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-gray-100 dark:bg-content2">
                {album.coverUrl ? (
                  <PhotoThumb
                    alt={album.title}
                    sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
                    src={album.coverUrl}
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-gray-300 dark:text-gray-600">
                    <PhotoIcon className="size-10" />
                  </div>
                )}
              </div>
              <p className="mt-2 line-clamp-1 text-sm font-semibold">
                {album.title}
              </p>
              <p className="text-xs text-default-500">
                사진 {album.photoCount}장
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
