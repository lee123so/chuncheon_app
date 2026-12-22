import {
  SUPABASE_URL,
  getAuthHeaders,
  isAdminSession,
  isSupabaseConnected,
  requireLogin,
} from "@/apis/supabaseAuth";
import { getMyUserId } from "@/apis/commentApi";

/**
 * 내 글 수정 · 삭제 공통 (기도부탁, 사진, 부서 채널 글)
 *
 * 누가 고치고 지울 수 있는지는 Supabase 정책이 정하고, 화면은 버튼을 보일지만 정한다.
 * (supabase/post_edit.sql 참고)
 */

type PostTable = "prayer_requests" | "photo_posts" | "channel_posts";

/** 이 글을 내가 썼는지. 체험 모드의 글은 모두 이 기기에서 쓴 것이다. */
export const isMyPost = (userId: string | null | undefined) =>
  !isSupabaseConnected || Boolean(userId && userId === getMyUserId());

/** 지우기는 본인과 관리자가 할 수 있다. */
export const canDeletePost = (isMine: boolean) => isMine || isAdminSession();

const requestRow = async <T>(
  table: PostTable,
  id: string,
  init: { method: "PATCH" | "DELETE"; body?: string },
  errorMessage: string,
): Promise<T> => {
  await requireLogin();
  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/${table}?id=eq.${encodeURIComponent(id)}`,
    {
      ...init,
      headers: await getAuthHeaders({
        "Content-Type": "application/json",
        Prefer: "return=representation",
      }),
    },
  );

  if (!response.ok) throw new Error(errorMessage);

  const rowList = (await response.json()) as T[];

  // 권한이 없거나 이미 지워진 글이면 오류 없이 0개가 바뀐다.
  if (rowList.length === 0) throw new Error(errorMessage);

  return rowList[0];
};

export const updatePostRowApi = <T>(
  table: PostTable,
  id: string,
  body: object,
) =>
  requestRow<T>(
    table,
    id,
    { method: "PATCH", body: JSON.stringify(body) },
    "글을 고치지 못했어요. 이미 지워진 글인지 확인해 주세요.",
  );

export const deletePostRowApi = async (table: PostTable, id: string) => {
  await requestRow(
    table,
    id,
    { method: "DELETE" },
    "글을 지우지 못했어요. 이미 지워진 글인지 확인해 주세요.",
  );
};
