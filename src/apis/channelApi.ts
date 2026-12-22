import {
  deletePostRowApi,
  isMyPost,
  updatePostRowApi,
} from "@/apis/postEditApi";
import { getAuthHeaders, requireLogin } from "@/apis/supabaseAuth";
/**
 * 부서 채널 API (채널 공지 + 게시물)
 *
 * 사진 게시판과 같은 방식이다. NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY 가
 * 있으면 Supabase 의 channel_posts 테이블에 저장하고, 없으면 이 기기의 localStorage 에만
 * 저장하는 체험 모드로 동작한다. (체험 모드는 샘플 글로 시작한다)
 * 테이블 만들기는 supabase/channel.sql 참고.
 */

import {
  ChannelPost,
  ChannelPostType,
  sampleChannelPostList,
} from "@/data/channel";

export type NewChannelPost = {
  channelId: string;
  type: ChannelPostType;
  title: string;
  content: string;
  author: string;
};

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const TABLE_NAME = "channel_posts";
const LOCAL_STORAGE_KEY = "chuncheon-channel-posts";

export const isChannelConnected = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

type ChannelPostRow = {
  id: string;
  channel_id: string;
  type: ChannelPostType;
  title: string;
  content: string | null;
  author: string;
  created_at: string;
  user_id: string | null;
};

/** 로그인했으면 그 토큰으로 요청한다. (Supabase 정책이 작성자·관리자를 이 토큰으로 판단) */
const getHeaders = (extra: Record<string, string> = {}) => getAuthHeaders(extra);

const toChannelPost = (row: ChannelPostRow): ChannelPost => ({
  id: String(row.id),
  channelId: row.channel_id,
  type: row.type,
  title: row.title,
  content: row.content ?? "",
  author: row.author,
  createdAt: row.created_at,
  isMine: isMyPost(row.user_id),
});

const readLocalPostList = (): ChannelPost[] => {
  if (typeof window === "undefined") return [];
  const saved = localStorage.getItem(LOCAL_STORAGE_KEY);

  if (saved === null) return sampleChannelPostList;
  try {
    return JSON.parse(saved);
  } catch {
    return sampleChannelPostList;
  }
};

const getLocalPostList = (): ChannelPost[] =>
  readLocalPostList().map((post) => ({ ...post, isMine: true }));

const setLocalPostList = (postList: ChannelPost[]) => {
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(postList));
};

const getSortedList = (postList: ChannelPost[]) =>
  [...postList].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

/** channelId 를 주면 그 채널 글만, 안 주면 모든 채널 글을 최신순으로 가져온다. */
export const fetchChannelPostListApi = async (
  channelId?: string
): Promise<ChannelPost[]> => {
  if (!isChannelConnected) {
    const postList = getLocalPostList();

    return getSortedList(
      channelId ? postList.filter((post) => post.channelId === channelId) : postList
    );
  }

  const channelFilter = channelId
    ? `&channel_id=eq.${encodeURIComponent(channelId)}`
    : "";
  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/${TABLE_NAME}?select=*${channelFilter}&order=created_at.desc`,
    { headers: await getHeaders(), cache: "no-store" }
  );

  if (!response.ok) throw new Error("채널 글을 불러오지 못했어요.");

  const rowList: ChannelPostRow[] = await response.json();

  return rowList.map(toChannelPost);
};

export const fetchChannelPostApi = async (id: string): Promise<ChannelPost | null> => {
  if (!isChannelConnected) {
    return getLocalPostList().find((post) => post.id === id) ?? null;
  }

  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/${TABLE_NAME}?select=*&id=eq.${encodeURIComponent(id)}`,
    { headers: await getHeaders(), cache: "no-store" }
  );

  if (!response.ok) throw new Error("글을 불러오지 못했어요.");

  const rowList: ChannelPostRow[] = await response.json();

  return rowList[0] ? toChannelPost(rowList[0]) : null;
};

export const createChannelPostApi = async ({
  channelId,
  type,
  title,
  content,
  author,
}: NewChannelPost): Promise<ChannelPost> => {
  if (!isChannelConnected) {
    const post: ChannelPost = {
      id: crypto.randomUUID(),
      channelId,
      type,
      title,
      content,
      author,
      createdAt: new Date().toISOString(),
      isMine: true,
    };

    try {
      setLocalPostList([post, ...getLocalPostList()]);
    } catch {
      throw new Error("이 기기의 저장 공간이 가득 찼어요.");
    }

    return post;
  }

  await requireLogin();
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${TABLE_NAME}`, {
    method: "POST",
    headers: await getHeaders({
      "Content-Type": "application/json",
      Prefer: "return=representation",
    }),
    body: JSON.stringify({ channel_id: channelId, type, title, content, author }),
  });

  if (!response.ok) throw new Error("글을 저장하지 못했어요.");

  const rowList: ChannelPostRow[] = await response.json();

  return toChannelPost(rowList[0]);
};

export const updateChannelPostApi = async (
  id: string,
  body: Pick<NewChannelPost, "title" | "content" | "author">,
): Promise<void> => {
  if (!isChannelConnected) {
    setLocalPostList(
      getLocalPostList().map((post) =>
        post.id === id ? { ...post, ...body } : post,
      ),
    );

    return;
  }

  await updatePostRowApi(TABLE_NAME, id, body);
};

export const deleteChannelPostApi = async (id: string): Promise<void> => {
  if (!isChannelConnected) {
    setLocalPostList(getLocalPostList().filter((post) => post.id !== id));

    return;
  }

  await deletePostRowApi(TABLE_NAME, id);
};
