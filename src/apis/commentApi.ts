import {
  SUPABASE_URL,
  getAuthHeaders,
  getSession,
  isSupabaseConnected,
  requireLogin,
} from "@/apis/supabaseAuth";

/**
 * 댓글 · 좋아요 API (사진, 기도부탁, 부서 채널 글에 같이 쓴다)
 *
 * Supabase 가 연결돼 있으면 post_comments / post_likes 테이블에 저장하고,
 * 없으면 이 기기의 localStorage 에만 저장하는 체험 모드로 동작한다.
 * 테이블 만들기는 supabase/comments.sql 참고.
 */

export type CommentTargetType = "photo" | "prayer" | "channel";

export type PostComment = {
  id: string;
  targetType: CommentTargetType;
  targetId: string;
  content: string;
  author: string;
  userId: string;
  createdAt: string;
};

export type LikeState = { likeCount: number; hasLiked: boolean };

export const COMMENT_MAX_LENGTH = 500;

const COMMENT_TABLE = "post_comments";
const LIKE_TABLE = "post_likes";
const LOCAL_COMMENT_KEY = "chuncheon-post-comments";
const LOCAL_LIKE_KEY = "chuncheon-post-likes";
const LOCAL_USER_ID = "local";

type CommentRow = {
  id: string;
  target_type: CommentTargetType;
  target_id: string;
  content: string;
  author: string;
  user_id: string;
  created_at: string;
};

type LocalLike = { targetType: CommentTargetType; targetId: string };

const toComment = (row: CommentRow): PostComment => ({
  id: String(row.id),
  targetType: row.target_type,
  targetId: String(row.target_id),
  content: row.content,
  author: row.author,
  userId: row.user_id,
  createdAt: row.created_at,
});

const readLocal = <T>(key: string): T[] => {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(key) ?? "[]");
  } catch {
    return [];
  }
};

const writeLocal = <T>(key: string, list: T[]) => {
  localStorage.setItem(key, JSON.stringify(list));
};

const restUrl = (query: string) => `${SUPABASE_URL}/rest/v1/${query}`;

const targetFilter = (targetType: CommentTargetType, targetId: string) =>
  `target_type=eq.${targetType}&target_id=eq.${encodeURIComponent(targetId)}`;

/** 지금 로그인한 사람의 id (체험 모드는 이 기기를 한 사람으로 본다) */
export const getMyUserId = () =>
  isSupabaseConnected ? (getSession()?.userId ?? "") : LOCAL_USER_ID;

export const fetchCommentListApi = async (
  targetType: CommentTargetType,
  targetId: string,
): Promise<PostComment[]> => {
  if (!isSupabaseConnected) {
    return readLocal<PostComment>(LOCAL_COMMENT_KEY).filter(
      (comment) =>
        comment.targetType === targetType && comment.targetId === targetId,
    );
  }

  const response = await fetch(
    restUrl(
      `${COMMENT_TABLE}?select=*&${targetFilter(targetType, targetId)}&order=created_at.asc`,
    ),
    { headers: await getAuthHeaders(), cache: "no-store" },
  );

  if (!response.ok) throw new Error("댓글을 불러오지 못했어요.");

  return ((await response.json()) as CommentRow[]).map(toComment);
};

/** 여러 글의 댓글 수를 한 번에 센다. { 글id: 개수 } */
export const fetchCommentCountMapApi = async (
  targetType: CommentTargetType,
): Promise<Record<string, number>> => {
  let idList: string[];

  if (!isSupabaseConnected) {
    idList = readLocal<PostComment>(LOCAL_COMMENT_KEY)
      .filter((comment) => comment.targetType === targetType)
      .map((comment) => comment.targetId);
  } else {
    const response = await fetch(
      restUrl(`${COMMENT_TABLE}?select=target_id&target_type=eq.${targetType}`),
      { headers: await getAuthHeaders(), cache: "no-store" },
    );

    if (!response.ok) return {};
    idList = ((await response.json()) as { target_id: string }[]).map((row) =>
      String(row.target_id),
    );
  }

  return idList.reduce<Record<string, number>>((countMap, id) => {
    countMap[id] = (countMap[id] ?? 0) + 1;

    return countMap;
  }, {});
};

export const createCommentApi = async (
  targetType: CommentTargetType,
  targetId: string,
  content: string,
): Promise<PostComment> => {
  const author = getSession()?.name || "회원";

  if (!isSupabaseConnected) {
    const comment: PostComment = {
      id: crypto.randomUUID(),
      targetType,
      targetId,
      content,
      author,
      userId: LOCAL_USER_ID,
      createdAt: new Date().toISOString(),
    };

    writeLocal(LOCAL_COMMENT_KEY, [
      ...readLocal<PostComment>(LOCAL_COMMENT_KEY),
      comment,
    ]);

    return comment;
  }

  await requireLogin();
  const response = await fetch(restUrl(COMMENT_TABLE), {
    method: "POST",
    headers: await getAuthHeaders({
      "Content-Type": "application/json",
      Prefer: "return=representation",
    }),
    body: JSON.stringify({
      target_type: targetType,
      target_id: targetId,
      content,
      author: author.slice(0, 20),
    }),
  });

  if (!response.ok) throw new Error("댓글을 저장하지 못했어요.");

  return toComment(((await response.json()) as CommentRow[])[0]);
};

export const deleteCommentApi = async (commentId: string): Promise<void> => {
  if (!isSupabaseConnected) {
    writeLocal(
      LOCAL_COMMENT_KEY,
      readLocal<PostComment>(LOCAL_COMMENT_KEY).filter(
        (comment) => comment.id !== commentId,
      ),
    );

    return;
  }

  const response = await fetch(
    restUrl(`${COMMENT_TABLE}?id=eq.${encodeURIComponent(commentId)}`),
    {
      method: "DELETE",
      headers: await getAuthHeaders({ Prefer: "return=representation" }),
    },
  );

  if (!response.ok) throw new Error("댓글을 지우지 못했어요.");

  // 권한이 없으면 오류 없이 0개가 지워진다.
  if (((await response.json()) as unknown[]).length === 0) {
    throw new Error("본인 댓글이나 관리자만 지울 수 있어요.");
  }
};

export const fetchLikeStateApi = async (
  targetType: CommentTargetType,
  targetId: string,
): Promise<LikeState> => {
  if (!isSupabaseConnected) {
    const hasLiked = readLocal<LocalLike>(LOCAL_LIKE_KEY).some(
      (like) => like.targetType === targetType && like.targetId === targetId,
    );

    return { likeCount: hasLiked ? 1 : 0, hasLiked };
  }

  const response = await fetch(
    restUrl(
      `${LIKE_TABLE}?select=user_id&${targetFilter(targetType, targetId)}`,
    ),
    { headers: await getAuthHeaders(), cache: "no-store" },
  );

  if (!response.ok) return { likeCount: 0, hasLiked: false };

  const rowList = (await response.json()) as { user_id: string }[];
  const myUserId = getMyUserId();

  return {
    likeCount: rowList.length,
    hasLiked:
      Boolean(myUserId) && rowList.some((row) => row.user_id === myUserId),
  };
};

/** 좋아요를 누르거나 취소하고, 바뀐 상태를 돌려준다. */
export const toggleLikeApi = async (
  targetType: CommentTargetType,
  targetId: string,
  current: LikeState,
): Promise<LikeState> => {
  if (!isSupabaseConnected) {
    const likeList = readLocal<LocalLike>(LOCAL_LIKE_KEY).filter(
      (like) => !(like.targetType === targetType && like.targetId === targetId),
    );

    if (!current.hasLiked) likeList.push({ targetType, targetId });
    writeLocal(LOCAL_LIKE_KEY, likeList);

    return fetchLikeStateApi(targetType, targetId);
  }

  await requireLogin();
  const response = current.hasLiked
    ? await fetch(
        restUrl(
          `${LIKE_TABLE}?${targetFilter(targetType, targetId)}&user_id=eq.${getMyUserId()}`,
        ),
        { method: "DELETE", headers: await getAuthHeaders() },
      )
    : await fetch(restUrl(LIKE_TABLE), {
        method: "POST",
        headers: await getAuthHeaders({
          "Content-Type": "application/json",
          // 이미 눌러져 있으면(다른 기기) 오류 없이 넘어간다.
          Prefer: "resolution=ignore-duplicates",
        }),
        body: JSON.stringify({ target_type: targetType, target_id: targetId }),
      });

  if (!response.ok) throw new Error("잠시 후 다시 눌러 주세요.");

  return fetchLikeStateApi(targetType, targetId);
};
