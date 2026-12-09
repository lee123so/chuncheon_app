/**
 * 사진 게시판 API
 *
 * NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY 가 설정되어 있으면
 * Supabase(DB + Storage)에 저장하고, 없으면 이 기기의 localStorage 에만 저장하는
 * 체험 모드로 동작한다. Supabase 준비 방법은 supabase/README.md 참고.
 */

export type PhotoPost = {
  id: string;
  title: string;
  content: string;
  author: string;
  imageUrl: string;
  createdAt: string;
};

export type NewPhotoPost = {
  title: string;
  content: string;
  author: string;
  file: File;
};

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const BUCKET_NAME = "board-photos";
const TABLE_NAME = "photo_posts";
const LOCAL_STORAGE_KEY = "chuncheon-photo-posts";
const MAX_IMAGE_SIZE = 1280;
const LOCAL_MAX_IMAGE_SIZE = 720;
const JPEG_QUALITY = 0.82;

export const isBoardConnected = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

type PostRow = {
  id: string;
  title: string;
  content: string | null;
  author: string;
  image_url: string;
  created_at: string;
};

const getHeaders = (extra: Record<string, string> = {}) => ({
  apikey: SUPABASE_ANON_KEY,
  Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
  ...extra,
});

const toPost = (row: PostRow): PhotoPost => ({
  id: String(row.id),
  title: row.title,
  content: row.content ?? "",
  author: row.author,
  imageUrl: row.image_url,
  createdAt: row.created_at,
});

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
    canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY)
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

const getLocalPostList = (): PhotoPost[] => {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY) ?? "[]");
  } catch {
    return [];
  }
};

const setLocalPostList = (postList: PhotoPost[]) => {
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(postList));
};

export const fetchPostListApi = async (): Promise<PhotoPost[]> => {
  if (!isBoardConnected) return getLocalPostList();

  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/${TABLE_NAME}?select=*&order=created_at.desc`,
    { headers: getHeaders(), cache: "no-store" }
  );

  if (!response.ok) throw new Error("게시글을 불러오지 못했어요.");

  const rowList: PostRow[] = await response.json();

  return rowList.map(toPost);
};

export const fetchPostApi = async (id: string): Promise<PhotoPost | null> => {
  if (!isBoardConnected) {
    return getLocalPostList().find((post) => post.id === id) ?? null;
  }

  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/${TABLE_NAME}?select=*&id=eq.${encodeURIComponent(id)}`,
    { headers: getHeaders(), cache: "no-store" }
  );

  if (!response.ok) throw new Error("게시글을 불러오지 못했어요.");

  const rowList: PostRow[] = await response.json();

  return rowList[0] ? toPost(rowList[0]) : null;
};

export const createPostApi = async ({
  title,
  content,
  author,
  file,
}: NewPhotoPost): Promise<PhotoPost> => {
  if (!isBoardConnected) {
    const image = await getResizedImage(file, LOCAL_MAX_IMAGE_SIZE);
    const post: PhotoPost = {
      id: crypto.randomUUID(),
      title,
      content,
      author,
      imageUrl: await getBlobAsDataUrl(image),
      createdAt: new Date().toISOString(),
    };

    try {
      setLocalPostList([post, ...getLocalPostList()]);
    } catch {
      throw new Error("이 기기의 저장 공간이 가득 찼어요.");
    }

    return post;
  }

  const image = await getResizedImage(file, MAX_IMAGE_SIZE);
  const path = `${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.jpg`;

  const uploadResponse = await fetch(
    `${SUPABASE_URL}/storage/v1/object/${BUCKET_NAME}/${path}`,
    {
      method: "POST",
      headers: getHeaders({ "Content-Type": "image/jpeg" }),
      body: image,
    }
  );

  if (!uploadResponse.ok) throw new Error("사진을 올리지 못했어요.");

  const insertResponse = await fetch(`${SUPABASE_URL}/rest/v1/${TABLE_NAME}`, {
    method: "POST",
    headers: getHeaders({
      "Content-Type": "application/json",
      Prefer: "return=representation",
    }),
    body: JSON.stringify({
      title,
      content,
      author,
      image_url: `${SUPABASE_URL}/storage/v1/object/public/${BUCKET_NAME}/${path}`,
    }),
  });

  if (!insertResponse.ok) throw new Error("게시글을 저장하지 못했어요.");

  const rowList: PostRow[] = await insertResponse.json();

  return toPost(rowList[0]);
};

/** "3분 전", "2일 전" 처럼 보여준다. */
export const getRelativeTime = (isoDate: string) => {
  const minutes = Math.floor((Date.now() - new Date(isoDate).getTime()) / 60000);

  if (minutes < 1) return "방금 전";
  if (minutes < 60) return `${minutes}분 전`;
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)}시간 전`;
  if (minutes < 60 * 24 * 7) return `${Math.floor(minutes / 60 / 24)}일 전`;

  return new Date(isoDate).toLocaleDateString("ko-KR");
};
