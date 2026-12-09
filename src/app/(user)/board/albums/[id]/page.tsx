"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Button, Spinner } from "@heroui/react";
import { PhotoIcon, PlusIcon } from "@heroicons/react/24/outline";

import {
  ETC_ALBUM_ID,
  PhotoAlbum,
  PhotoPost,
  fetchAlbumApi,
  fetchAlbumPhotoListApi,
} from "@/apis/boardApi";
import BoardHeader from "@/components/board/BoardHeader";

export default function AlbumDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [album, setAlbum] = useState<PhotoAlbum | null>(null);
  const [photoList, setPhotoList] = useState<PhotoPost[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const handleLoad = async () => {
      try {
        const [loadedAlbum, loadedPhotoList] = await Promise.all([
          fetchAlbumApi(id),
          fetchAlbumPhotoListApi(id),
        ]);

        setAlbum(loadedAlbum);
        setPhotoList(loadedPhotoList);
      } catch (error) {
        setErrorMessage((error as Error).message);
      } finally {
        setIsLoading(false);
      }
    };

    handleLoad();
  }, [id]);

  const uploadHref = `/board/write?album=${id}`;
  const hasAlbum = Boolean(album) || id === ETC_ALBUM_ID;

  return (
    <div className="mx-auto max-w-3xl pb-4">
      <BoardHeader
        action={
          hasAlbum && (
            <Button
              as={Link}
              color="primary"
              href={uploadHref}
              radius="full"
              size="sm"
              startContent={<PlusIcon className="size-4" />}
            >
              사진 올리기
            </Button>
          )
        }
        backHref="/board"
        title={album?.title ?? "앨범"}
      />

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

      {!isLoading && !errorMessage && !hasAlbum && (
        <p className="py-20 text-center text-sm text-gray-400">
          앨범을 찾을 수 없어요.
        </p>
      )}

      {album && (
        <div className="mt-1 text-xs text-default-500">
          {album.description && (
            <p className="whitespace-pre-wrap text-sm text-foreground">
              {album.description}
            </p>
          )}
          <p className="mt-1">
            {album.author && `${album.author} · `}사진 {album.photoCount}장
          </p>
        </div>
      )}

      {!isLoading && hasAlbum && photoList.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-20 text-gray-400">
          <PhotoIcon className="size-12" />
          <p className="text-sm">아직 사진이 없어요.</p>
          <Button as={Link} color="primary" href={uploadHref} variant="flat">
            첫 사진 올리기
          </Button>
        </div>
      )}

      <ul className="mt-4 grid grid-cols-3 gap-1 md:grid-cols-4 lg:grid-cols-5">
        {photoList.map((photo) => (
          <li key={photo.id}>
            <Link
              className="block aspect-square overflow-hidden rounded-md bg-gray-100 dark:bg-slate-800"
              href={`/board/${photo.id}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt={photo.title}
                className="h-full w-full object-cover"
                loading="lazy"
                src={photo.imageUrl}
              />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
