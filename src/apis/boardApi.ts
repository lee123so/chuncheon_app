import {
  deletePostRowApi,
  isMyPost,
  updatePostRowApi,
} from "@/apis/postEditApi";
import { getAuthHeaders, requireLogin } from "@/apis/supabaseAuth";
/**
 * 사진 앨범 API (밴드처럼 앨범을 만들고 그 안에 사진을 올린다)
 *
 * NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY 가 설정되어 있으면
 * Supabase(DB + Storage)에 저장하고, 없으면 이 기기의 localStorage 에만 저장하는
 * 체험 모드로 동작한다. Supabase 준비 방법은 supabase/README.md 참고.
 */

export type PhotoPost = {
  id: string;
  albumId: string | null;
  title: string;
  content: string;
  author: string;
  imageUrl: string;
  createdAt: string;
  /** 내가 올린 사진인지 (수정 · 삭제 버튼) */
  isMine?: boolean;
};

export type PhotoAlbum = {
  id: string;
  title: string;
  description: string;
  author: string;
  createdAt: string;
  photoCount: number;
  coverUrl: string;
};

export type NewPhotoAlbum = {
  title: string;
  description: string;
  author: string;
};

export type NewPhotoList = {
  albumId: string;
  albumTitle: string;
  caption: string;
  author: string;
  fileList: File[];
  onProgress?: (doneCount: number) => void;
};

/** 앨범이 생기기 전에 올라온 사진들을 모아 보여주는 가상 앨범 */
export const ETC_ALBUM_ID = "etc";

export const PHOTO_CAPTION_MAX_LENGTH = 1000;

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const BUCKET_NAME = "board-photos";
const POST_TABLE_NAME = "photo_posts";
const ALBUM_TABLE_NAME = "photo_albums";
const LOCAL_POST_KEY = "chuncheon-photo-posts";
const LOCAL_ALBUM_KEY = "chuncheon-photo-albums";
const MAX_IMAGE_SIZE = 1280;
const LOCAL_MAX_IMAGE_SIZE = 720;
const JPEG_QUALITY = 0.82;

export const isBoardConnected = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

type PostRow = {
  id: string;
  album_id: string | null;
  title: string;
  content: string | null;
  author: string;
  image_url: string;
  created_at: string;
  user_id: string | null;
};

type AlbumRow = {
  id: string;
  title: string;
  description: string | null;
  author: string;
  created_at: string;
};

type StoredAlbum = Omit<PhotoAlbum, "photoCount" | "coverUrl">;

/** 로그인했으면 그 토큰으로 요청한다. (Supabase 정책이 작성자·관리자를 이 토큰으로 판단) */
const getHeaders = (extra: Record<string, string> = {}) => getAuthHeaders(extra);

const toPost = (row: PostRow): PhotoPost => ({
  id: String(row.id),
  albumId: row.album_id,
  title: row.title,
  content: row.content ?? "",
  author: row.author,
  imageUrl: row.image_url,
  createdAt: row.created_at,
  isMine: isMyPost(row.user_id),
});

const toAlbum = (row: AlbumRow): StoredAlbum => ({
  id: String(row.id),
  title: row.title,
  description: row.description ?? "",
  author: row.author,
  createdAt: row.created_at,
});

const fetchRowListApi = async <T>(query: string, errorMessage: string) => {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${query}`, {
    headers: await getHeaders(),
    cache: "no-store",
  });

  if (!response.ok) throw new Error(errorMessage);

  return (await response.json()) as T[];
};

const insertRowApi = async <T>(
  table: string,
  body: object,
  errorMessage: string,
) => {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
    method: "POST",
    headers: await getHeaders({
      "Content-Type": "application/json",
      Prefer: "return=representation",
    }),
    body: JSON.stringify(body),
  });

  if (!response.ok) throw new Error(errorMessage);

  return ((await response.json()) as T[])[0];
};

/** 업로드 전에 사진을 줄여서 JPEG Blob 으로 만든다. (휴대폰 원본 사진은 너무 크다) */
const getResizedImage = async (file: File, maxSize: number): Promise<Blob> => {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");

  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY),
  );

  if (!blob) throw new Error("사진을 변환하지 못했어요.");

  return blob;
};

const getBlobAsDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

const getLocalList = <T>(key: string): T[] => {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(key) ?? "[]");
  } catch {
    return [];
  }
};

const setLocalList = <T>(key: string, list: T[]) => {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    throw new Error("이 기기의 저장 공간이 가득 찼어요.");
  }
};

/** 앨범별 사진 수와 표지(가장 최근 사진)를 붙인다. */
const getAlbumListWithPhotos = (
  albumList: StoredAlbum[],
  postList: Pick<PhotoPost, "albumId" | "imageUrl">[],
): PhotoAlbum[] => {
  const getAlbumPhotoList = (albumId: string | null) =>
    postList.filter((post) => post.albumId === albumId);
  const result: PhotoAlbum[] = albumList.map((album) => {
    const photoList = getAlbumPhotoList(album.id);

    return {
      ...album,
      photoCount: photoList.length,
      coverUrl: photoList[0]?.imageUrl ?? "",
    };
  });
  const etcPhotoList = postList.filter(
    (post) =>
      !post.albumId || !albumList.some((album) => album.id === post.albumId),
  );

  if (etcPhotoList.length > 0) {
    result.push({
      id: ETC_ALBUM_ID,
      title: "기타 사진",
      description: "앨범 없이 올라온 사진이에요.",
      author: "",
      createdAt: "",
      photoCount: etcPhotoList.length,
      coverUrl: etcPhotoList[0].imageUrl,
    });
  }

  return result;
};

export const fetchAlbumListApi = async (): Promise<PhotoAlbum[]> => {
  if (!isBoardConnected) {
    return getAlbumListWithPhotos(
      getLocalList<StoredAlbum>(LOCAL_ALBUM_KEY),
      getLocalList<PhotoPost>(LOCAL_POST_KEY),
    );
  }

  const [albumRowList, postRowList] = await Promise.all([
    fetchRowListApi<AlbumRow>(
      `${ALBUM_TABLE_NAME}?select=*&order=created_at.desc`,
      "앨범을 불러오지 못했어요.",
    ),
    fetchRowListApi<Pick<PostRow, "album_id" | "image_url">>(
      `${POST_TABLE_NAME}?select=album_id,image_url&order=created_at.desc`,
      "사진을 불러오지 못했어요.",
    ),
  ]);

  return getAlbumListWithPhotos(
    albumRowList.map(toAlbum),
    postRowList.map((row) => ({
      albumId: row.album_id,
      imageUrl: row.image_url,
    })),
  );
};

export const fetchAlbumApi = async (
  albumId: string,
): Promise<PhotoAlbum | null> => {
  const albumList = await fetchAlbumListApi();

  return albumList.find((album) => album.id === albumId) ?? null;
};

export const createAlbumApi = async (
  album: NewPhotoAlbum,
): Promise<StoredAlbum> => {
  if (!isBoardConnected) {
    const newAlbum: StoredAlbum = {
      ...album,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };

    setLocalList(LOCAL_ALBUM_KEY, [
      newAlbum,
      ...getLocalList<StoredAlbum>(LOCAL_ALBUM_KEY),
    ]);

    return newAlbum;
  }

  await requireLogin();
  const row = await insertRowApi<AlbumRow>(
    ALBUM_TABLE_NAME,
    album,
    "앨범을 만들지 못했어요.",
  );

  return toAlbum(row);
};

export const fetchAlbumPhotoListApi = async (
  albumId: string,
): Promise<PhotoPost[]> => {
  if (!isBoardConnected) {
    const albumIdList = getLocalList<StoredAlbum>(LOCAL_ALBUM_KEY).map(
      (album) => album.id,
    );

    return getLocalList<PhotoPost>(LOCAL_POST_KEY).filter((post) =>
      albumId === ETC_ALBUM_ID
        ? !post.albumId || !albumIdList.includes(post.albumId)
        : post.albumId === albumId,
    );
  }

  const filter =
    albumId === ETC_ALBUM_ID
      ? "album_id=is.null"
      : `album_id=eq.${encodeURIComponent(albumId)}`;
  const rowList = await fetchRowListApi<PostRow>(
    `${POST_TABLE_NAME}?select=*&${filter}&order=created_at.desc`,
    "사진을 불러오지 못했어요.",
  );

  return rowList.map(toPost);
};

export const fetchPostApi = async (id: string): Promise<PhotoPost | null> => {
  if (!isBoardConnected) {
    const post = getLocalList<PhotoPost>(LOCAL_POST_KEY).find(
      (item) => item.id === id,
    );

    return post ? { ...post, isMine: true } : null;
  }

  const rowList = await fetchRowListApi<PostRow>(
    `${POST_TABLE_NAME}?select=*&id=eq.${encodeURIComponent(id)}`,
    "사진을 불러오지 못했어요.",
  );

  return rowList[0] ? toPost(rowList[0]) : null;
};

const uploadImageApi = async (file: File) => {
  const image = await getResizedImage(file, MAX_IMAGE_SIZE);
  const path = `${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.jpg`;
  const response = await fetch(
    `${SUPABASE_URL}/storage/v1/object/${BUCKET_NAME}/${path}`,
    {
      method: "POST",
      headers: await getHeaders({
        "Content-Type": "image/jpeg",
        // 파일 이름이 매번 새로 만들어져 내용이 바뀌지 않으므로 오래 저장해 둔다.
        "Cache-Control": "max-age=31536000",
      }),
      body: image,
    },
  );

  if (!response.ok) throw new Error("사진을 올리지 못했어요.");

  return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET_NAME}/${path}`;
};

/** 여러 장을 한 장씩 차례로 올린다. 진행 상황은 onProgress 로 알려준다. */
export const createPhotoListApi = async ({
  albumId,
  albumTitle,
  caption,
  author,
  fileList,
  onProgress,
}: NewPhotoList): Promise<void> => {
  const targetAlbumId = albumId === ETC_ALBUM_ID ? null : albumId;
  const title = caption || albumTitle;

  if (isBoardConnected) await requireLogin();

  for (let index = 0; index < fileList.length; index += 1) {
    const file = fileList[index];

    if (isBoardConnected) {
      await insertRowApi<PostRow>(
        POST_TABLE_NAME,
        {
          album_id: targetAlbumId,
          title,
          content: caption,
          author,
          image_url: await uploadImageApi(file),
        },
        "사진을 저장하지 못했어요.",
      );
    } else {
      const image = await getResizedImage(file, LOCAL_MAX_IMAGE_SIZE);
      const post: PhotoPost = {
        id: crypto.randomUUID(),
        albumId: targetAlbumId,
        title,
        content: caption,
        author,
        imageUrl: await getBlobAsDataUrl(image),
        createdAt: new Date().toISOString(),
      };

      setLocalList(LOCAL_POST_KEY, [
        post,
        ...getLocalList<PhotoPost>(LOCAL_POST_KEY),
      ]);
    }
    onProgress?.(index + 1);
  }
};

/** 사진 설명을 고친다. 바뀐 사진을 돌려준다. */
export const updatePhotoCaptionApi = async (
  photo: PhotoPost,
  caption: string,
): Promise<PhotoPost> => {
  // 제목은 화면에서 사진 설명(대체 글)으로만 쓰인다.
  const body = { title: caption || "사진", content: caption };

  if (!isBoardConnected) {
    setLocalList(
      LOCAL_POST_KEY,
      getLocalList<PhotoPost>(LOCAL_POST_KEY).map((post) =>
        post.id === photo.id ? { ...post, ...body } : post,
      ),
    );
  } else {
    await updatePostRowApi(POST_TABLE_NAME, photo.id, body);
  }

  return { ...photo, ...body };
};

/** 저장소의 사진 파일을 지운다. 실패해도 게시글은 이미 지워졌으니 넘어간다. */
export const deletePhotoFileApi = async (imageUrl: string): Promise<void> => {
  const marker = `/storage/v1/object/public/${BUCKET_NAME}/`;
  const index = imageUrl.indexOf(marker);

  if (index < 0) return;
  try {
    await fetch(
      `${SUPABASE_URL}/storage/v1/object/${BUCKET_NAME}/${imageUrl.slice(index + marker.length)}`,
      { method: "DELETE", headers: await getHeaders() },
    );
  } catch {
    // 파일이 남아도 화면에는 보이지 않는다.
  }
};

export const deletePhotoApi = async (photo: PhotoPost): Promise<void> => {
  if (!isBoardConnected) {
    setLocalList(
      LOCAL_POST_KEY,
      getLocalList<PhotoPost>(LOCAL_POST_KEY).filter(
        (post) => post.id !== photo.id,
      ),
    );

    return;
  }

  await deletePostRowApi(POST_TABLE_NAME, photo.id);
  await deletePhotoFileApi(photo.imageUrl);
};

/** "3분 전", "2일 전" 처럼 보여준다. */
export const getRelativeTime = (isoDate: string) => {
  const minutes = Math.floor(
    (Date.now() - new Date(isoDate).getTime()) / 60000,
  );

  if (minutes < 1) return "방금 전";
  if (minutes < 60) return `${minutes}분 전`;
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)}시간 전`;
  if (minutes < 60 * 24 * 7) return `${Math.floor(minutes / 60 / 24)}일 전`;

  return new Date(isoDate).toLocaleDateString("ko-KR");
};

export const AUTHOR_STORAGE_KEY = "chuncheon-board-author";
