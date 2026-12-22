/**
 * 건의사항 API
 *
 * suggestions 테이블과 submit_suggestion 함수는 supabase/suggestions.sql 에서 만든다.
 * 익명 건의는 DB 에 작성자를 아예 저장하지 않으므로, 쓴 사람도 다시 볼 수 없다.
 * Supabase 가 없으면 실명 건의만 이 기기의 localStorage 에 저장하는 체험 모드로 동작한다.
 */

import {
  adminDelete,
  adminSelect,
  adminUpdate,
  eq,
  getTodayKey,
} from "@/apis/adminApi";
import {
  SUPABASE_URL,
  getAuthHeaders,
  getSession,
  isSupabaseConnected,
  requireLogin,
} from "@/apis/supabaseAuth";

export type SuggestionRow = {
  id: string;
  content: string;
  is_anonymous: boolean;
  /** 익명이면 항상 null */
  author: string | null;
  is_checked: boolean;
  /** 보낸 날짜 (YYYY-MM-DD). 시각은 저장하지 않는다. */
  created_on: string;
};

export const SUGGESTION_MAX_LENGTH = 1000;
export const isSuggestionConnected = isSupabaseConnected;

const LOCAL_STORAGE_KEY = "chuncheon-suggestions";
const COLUMNS = "id,content,is_anonymous,author,is_checked,created_on";

const getLocalList = (): SuggestionRow[] => {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY) ?? "null") ?? [];
  } catch {
    return [];
  }
};

const setLocalList = (list: SuggestionRow[]) =>
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(list));

export const submitSuggestionApi = async (
  content: string,
  isAnonymous: boolean,
) => {
  if (!isSuggestionConnected) {
    if (isAnonymous) return;
    setLocalList([
      {
        id: crypto.randomUUID(),
        content,
        is_anonymous: false,
        author: getSession()?.name || "나",
        is_checked: false,
        created_on: getTodayKey(),
      },
      ...getLocalList(),
    ]);

    return;
  }

  await requireLogin();
  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/rpc/submit_suggestion`,
    {
      method: "POST",
      headers: await getAuthHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ body: content, anonymous: isAnonymous }),
    },
  );

  if (response.status === 404) {
    throw new Error("건의함이 아직 준비되지 않았어요. 관리자에게 알려 주세요.");
  }
  if (!response.ok) throw new Error("건의를 보내지 못했어요.");
};

/** 내가 실명으로 보낸 건의. (익명은 누가 썼는지 몰라서 돌려줄 수 없다) */
export const fetchMySuggestionListApi = async (): Promise<SuggestionRow[]> => {
  if (!isSuggestionConnected) return getLocalList();
  const userId = getSession()?.userId;

  if (!userId) return [];

  // 관리자는 정책상 모두 읽을 수 있으므로 내 것만 거른다.
  return adminSelect<SuggestionRow>(
    "suggestions",
    `select=${COLUMNS}&${eq("user_id", userId)}&order=created_on.desc,id`,
  );
};

export const deleteSuggestionApi = async (id: string) => {
  if (!isSuggestionConnected) {
    setLocalList(getLocalList().filter((item) => item.id !== id));

    return;
  }
  await adminDelete("suggestions", eq("id", id));
};

/* ── 관리자 ─────────────────────────────────────────── */

export const fetchAdminSuggestionListApi = () =>
  adminSelect<SuggestionRow>(
    "suggestions",
    `select=${COLUMNS}&order=created_on.desc,id&limit=300`,
  );

/** 아직 확인하지 않은 건의 개수 */
export const fetchUncheckedSuggestionCountApi = async () =>
  (
    await adminSelect<{ id: string }>(
      "suggestions",
      "select=id&is_checked=eq.false",
    )
  ).length;

export const checkSuggestionApi = (id: string, isChecked: boolean) =>
  adminUpdate<SuggestionRow>(
    "suggestions",
    `${eq("id", id)}&select=${COLUMNS}`,
    { is_checked: isChecked },
  );
