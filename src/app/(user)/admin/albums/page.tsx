"use client";

import { useEffect, useState } from "react";
import { Button, Card, CardBody, Spinner } from "@heroui/react";
import { TrashIcon } from "@heroicons/react/24/outline";

import {
  SUPABASE_URL,
  adminDelete,
  adminSelect,
  eq,
  formatDate,
} from "@/apis/adminApi";
import { getAuthHeaders } from "@/apis/supabaseAuth";
import {
  AdminListState,
  AdminTitle,
  Notice,
  confirmAction,
  useAdminData,
} from "@/components/admin/AdminUi";

type AlbumRow = {
  id: string;
  title: string;
  description: string | null;
  author: string;
  created_at: string;
  photo_posts: { count: number }[];
};

type PhotoRow = {
  id: string;
  title: string;
  author: string;
  image_url: string;
  created_at: string;
};

/** 앨범에 속하지 않은 사진 묶음 */
const ETC_ID = "etc";
const BUCKET = "board-photos";

const loadAlbumList = () =>
  adminSelect<AlbumRow>(
    "photo_albums",
    "select=*,photo_posts(count)&order=created_at.desc",
  );

/** 저장소의 사진 파일도 지운다. 실패해도 게시글은 이미 지워졌으니 넘어간다. */
const deleteStorageFile = async (imageUrl: string) => {
  const marker = `/storage/v1/object/public/${BUCKET}/`;
  const index = imageUrl.indexOf(marker);

  if (index < 0) return;
  try {
    await fetch(
      `${SUPABASE_URL}/storage/v1/object/${BUCKET}/${imageUrl.slice(index + marker.length)}`,
      { method: "DELETE", headers: await getAuthHeaders() },
    );
  } catch {
    // 파일이 남아도 화면에는 보이지 않는다.
  }
};

export default function AdminAlbumsPage() {
  const { data, isLoading, errorMessage, reload } = useAdminData<AlbumRow[]>(
    loadAlbumList,
    [],
  );
  const [selectedId, setSelectedId] = useState("");
  const [photoList, setPhotoList] = useState<PhotoRow[]>([]);
  const [isPhotoLoading, setIsPhotoLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [actionError, setActionError] = useState("");

  const selectedAlbum = data.find((album) => album.id === selectedId);

  useEffect(() => {
    if (!selectedId) return;
    setIsPhotoLoading(true);
    adminSelect<PhotoRow>(
      "photo_posts",
      `select=id,title,author,image_url,created_at&${
        selectedId === ETC_ID ? "album_id=is.null" : eq("album_id", selectedId)
      }&order=created_at.desc`,
    )
      .then(setPhotoList)
      .catch((error: Error) => setActionError(error.message))
      .finally(() => setIsPhotoLoading(false));
  }, [selectedId]);

  const handleDeletePhoto = async (photo: PhotoRow) => {
    if (!confirmAction("이 사진을 지울까요? 되돌릴 수 없어요.")) return;
    setActionError("");
    try {
      await adminDelete("photo_posts", eq("id", photo.id));
      await deleteStorageFile(photo.image_url);
      setPhotoList((list) => list.filter((item) => item.id !== photo.id));
      setMessage("사진을 지웠어요.");
      reload();
    } catch (error) {
      setActionError((error as Error).message);
    }
  };

  const handleDeleteAlbum = async (album: AlbumRow) => {
    const count = album.photo_posts?.[0]?.count ?? 0;

    if (
      !confirmAction(
        `'${album.title}' 앨범${count ? `과 안에 있는 사진 ${count}장` : ""}을 모두 지울까요? 되돌릴 수 없어요.`,
      )
    ) {
      return;
    }
    setActionError("");
    try {
      const albumPhotoList = await adminSelect<PhotoRow>(
        "photo_posts",
        `select=id,image_url&${eq("album_id", album.id)}`,
      );

      await adminDelete("photo_posts", eq("album_id", album.id));
      await Promise.all(
        albumPhotoList.map((photo) => deleteStorageFile(photo.image_url)),
      );
      await adminDelete("photo_albums", eq("id", album.id));
      setSelectedId("");
      setPhotoList([]);
      setMessage("앨범을 지웠어요.");
      reload();
    } catch (error) {
      setActionError((error as Error).message);
    }
  };

  return (
    <div className="pb-8">
      <AdminTitle
        description="앨범을 눌러 사진을 보고, 부적절한 사진이나 앨범을 지워요."
        title={`사진첩 앨범 ${data.length ? `${data.length}개` : ""}`}
      />
      <div className="flex flex-col gap-2 pb-3">
        <Notice>{message}</Notice>
        <Notice tone="error">{actionError}</Notice>
      </div>
      <AdminListState
        emptyText="아직 만든 앨범이 없어요."
        errorMessage={errorMessage}
        isEmpty={false}
        isLoading={isLoading}
      />
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-4">
        {[
          ...data,
          {
            id: ETC_ID,
            title: "앨범 없는 사진",
            description: null,
            author: "",
            created_at: "",
            photo_posts: [],
          } as AlbumRow,
        ].map((album) => (
          <Card
            key={album.id}
            isPressable
            className={
              album.id === selectedId
                ? "w-full border-2 border-[#005197]"
                : "w-full border-2 border-transparent"
            }
            onPress={() => setSelectedId(album.id)}
          >
            <CardBody className="gap-0.5">
              <p className="truncate text-sm font-semibold text-gray-800 dark:text-gray-50">
                {album.title}
              </p>
              <span className="text-xs text-gray-400">
                {album.id === ETC_ID
                  ? "기타"
                  : `${album.photo_posts?.[0]?.count ?? 0}장 · ${album.author} · ${formatDate(album.created_at)}`}
              </span>
            </CardBody>
          </Card>
        ))}
      </div>

      {selectedId && (
        <div className="pt-6">
          <AdminTitle
            action={
              selectedAlbum && (
                <Button
                  color="danger"
                  size="sm"
                  variant="flat"
                  onPress={() => handleDeleteAlbum(selectedAlbum)}
                >
                  앨범 통째로 삭제
                </Button>
              )
            }
            description={selectedAlbum?.description ?? undefined}
            title={selectedAlbum?.title ?? "앨범 없는 사진"}
          />
          {isPhotoLoading ? (
            <div className="flex justify-center py-10">
              <Spinner size="sm" />
            </div>
          ) : photoList.length === 0 ? (
            <p className="py-10 text-center text-sm text-gray-400">
              사진이 없어요.
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-2 md:grid-cols-4 lg:grid-cols-6">
              {photoList.map((photo) => (
                <div
                  key={photo.id}
                  className="group relative aspect-square overflow-hidden rounded-xl bg-gray-100 dark:bg-slate-800"
                >
                  {/* 외부 저장소 사진이라 next/image 최적화를 쓰지 않는다. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    alt={photo.title}
                    className="size-full object-cover"
                    loading="lazy"
                    src={photo.image_url}
                  />
                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-black/50 px-2 py-1">
                    <span className="truncate text-[11px] text-white">
                      {photo.author}
                    </span>
                    <button
                      aria-label="사진 삭제"
                      className="text-white hover:text-red-300"
                      type="button"
                      onClick={() => handleDeletePhoto(photo)}
                    >
                      <TrashIcon className="size-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
