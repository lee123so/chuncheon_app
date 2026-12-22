import {
  deletePostRowApi,
  isMyPost,
  updatePostRowApi,
} from "@/apis/postEditApi";
import { getAuthHeaders, requireLogin } from "@/apis/supabaseAuth";
/**
 * 기도부탁 API
 *
 * NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY 가 설정되어 있으면
 * Supabase 에 저장하고, 없으면 이 기기의 localStorage 에만 저장하는 체험 모드로 동작한다.
 * Supabase 준비 방법은 supabase/README.md 참고. (테이블은 supabase/prayer.sql)
 */

export type PrayerRequest = {
  id: string;
  content: string;
  author: string;
  isAnonymous: boolean;
  prayCount: number;
  createdAt: string;
  isMine: boolean;
};

export type NewPrayerRequest = {
  content: string;
  author: string;
  isAnonymous: boolean;
};

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const TABLE_NAME = "prayer_requests";
const LOCAL_STORAGE_KEY = "chuncheon-prayer-requests";
const PRAYED_STORAGE_KEY = "chuncheon-prayer-prayed";

export const PRAYER_CONTENT_MAX_LENGTH = 500;
/** 익명 글에 이름 대신 저장하는 말 */
const ANONYMOUS_AUTHOR = "익명";
const OWNER_TABLE_NAME = "prayer_request_owners";

export const isPrayerConnected = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

type PrayerRow = {
  id: string;
  content: string;
  author: string;
  is_anonymous: boolean;
  pray_count: number;
  created_at: string;
  user_id: string | null;
};

/** 로그인했으면 그 토큰으로 요청한다. (Supabase 정책이 작성자·관리자를 이 토큰으로 판단) */
const getHeaders = (extra: Record<string, string> = {}) => getAuthHeaders(extra);

const toPrayer = (row: PrayerRow, isMine: boolean): PrayerRequest => ({
  id: String(row.id),
  content: row.content,
  author: row.author,
  isAnonymous: row.is_anonymous,
  prayCount: row.pray_count,
  createdAt: row.created_at,
  isMine,
});

const readLocal = <T>(key: string, fallback: T): T => {
  if (typeof window === "undefined") return fallback;
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null") ?? fallback;
  } catch {
    return fallback;
  }
};

const getLocalPrayerList = () =>
  readLocal<PrayerRequest[]>(LOCAL_STORAGE_KEY, []).map((prayer) => ({
    ...prayer,
    isMine: true,
  }));

const setLocalPrayerList = (prayerList: PrayerRequest[]) => {
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(prayerList));
};

/** 이 기기에서 "함께 기도해요"를 누른 글 id 목록 */
export const getPrayedIdList = () => readLocal<string[]>(PRAYED_STORAGE_KEY, []);

const setPrayedIdList = (idList: string[]) => {
  localStorage.setItem(PRAYED_STORAGE_KEY, JSON.stringify(idList));
};

/** 익명 글은 이름 대신 "익명"으로 보여준다. */
export const getDisplayAuthor = (prayer: PrayerRequest) =>
  prayer.isAnonymous ? ANONYMOUS_AUTHOR : prayer.author;

/** 익명 글은 이름을 서버로 보내지 않는다. */
const getSavedAuthor = ({ author, isAnonymous }: NewPrayerRequest) =>
  isAnonymous ? ANONYMOUS_AUTHOR : author;

/**
 * 내가 익명으로 올린 글 id 목록.
 * 익명 글에는 계정이 남지 않아서, 본인만 읽을 수 있는 표에서 따로 가져온다.
 */
const fetchMyAnonymousIdListApi = async (): Promise<string[]> => {
  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/${OWNER_TABLE_NAME}?select=request_id`,
      { headers: await getHeaders(), cache: "no-store" },
    );

    if (!response.ok) return [];

    return ((await response.json()) as { request_id: string }[]).map((row) =>
      String(row.request_id),
    );
  } catch {
    // 못 가져와도 목록은 보여 준다. (내 익명 글의 수정 버튼만 안 보인다)
    return [];
  }
};

export const fetchPrayerListApi = async (): Promise<PrayerRequest[]> => {
  if (!isPrayerConnected) return getLocalPrayerList();

  const headers = await getHeaders();
  const [response, myAnonymousIdList] = await Promise.all([
    fetch(
      `${SUPABASE_URL}/rest/v1/${TABLE_NAME}?select=*&order=created_at.desc`,
      { headers, cache: "no-store" },
    ),
    fetchMyAnonymousIdListApi(),
  ]);

  if (!response.ok) throw new Error("기도부탁을 불러오지 못했어요.");

  const rowList: PrayerRow[] = await response.json();

  return rowList.map((row) =>
    toPrayer(row, isMyPost(row.user_id) || myAnonymousIdList.includes(row.id)),
  );
};

export const updatePrayerApi = async (
  id: string,
  prayer: NewPrayerRequest,
): Promise<void> => {
  const { content, isAnonymous } = prayer;
  const author = getSavedAuthor(prayer);

  if (!isPrayerConnected) {
    setLocalPrayerList(
      getLocalPrayerList().map((item) =>
        item.id === id ? { ...item, content, author, isAnonymous } : item,
      ),
    );

    return;
  }

  await updatePostRowApi(TABLE_NAME, id, {
    content,
    author,
    is_anonymous: isAnonymous,
  });
};

export const deletePrayerApi = async (id: string): Promise<void> => {
  if (!isPrayerConnected) {
    setLocalPrayerList(getLocalPrayerList().filter((item) => item.id !== id));

    return;
  }

  await deletePostRowApi(TABLE_NAME, id);
};

export const createPrayerApi = async (
  newPrayer: NewPrayerRequest,
): Promise<PrayerRequest> => {
  const { content, isAnonymous } = newPrayer;
  const author = getSavedAuthor(newPrayer);

  if (!isPrayerConnected) {
    const prayer: PrayerRequest = {
      id: crypto.randomUUID(),
      content,
      author,
      isAnonymous,
      prayCount: 0,
      createdAt: new Date().toISOString(),
      isMine: true,
    };

    setLocalPrayerList([prayer, ...getLocalPrayerList()]);

    return prayer;
  }

  await requireLogin();
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${TABLE_NAME}`, {
    method: "POST",
    headers: await getHeaders({
      "Content-Type": "application/json",
      Prefer: "return=representation",
    }),
    body: JSON.stringify({ content, author, is_anonymous: isAnonymous }),
  });

  if (!response.ok) throw new Error("기도부탁을 저장하지 못했어요.");

  const rowList: PrayerRow[] = await response.json();

  return toPrayer(rowList[0], true);
};

/**
 * "함께 기도해요"를 누르거나 취소한다. 바뀐 숫자를 돌려준다.
 * 같은 기기에서 한 글에 한 번만 셀 수 있게 기기에 기록해 둔다.
 */
export const togglePrayApi = async (
  prayer: PrayerRequest
): Promise<{ prayCount: number; hasPrayed: boolean }> => {
  const prayedIdList = getPrayedIdList();
  const hasPrayed = prayedIdList.includes(prayer.id);
  const delta = hasPrayed ? -1 : 1;
  let prayCount = Math.max(0, prayer.prayCount + delta);

  if (isPrayerConnected) {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/rpc/pray_for_request`,
      {
        method: "POST",
        headers: await getHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ request_id: prayer.id, delta }),
      }
    );

    if (!response.ok) throw new Error("잠시 후 다시 눌러 주세요.");

    const result = await response.json();

    if (typeof result === "number") prayCount = result;
  } else {
    setLocalPrayerList(
      getLocalPrayerList().map((item) =>
        item.id === prayer.id ? { ...item, prayCount } : item
      )
    );
  }

  setPrayedIdList(
    hasPrayed
      ? prayedIdList.filter((id) => id !== prayer.id)
      : [...prayedIdList, prayer.id]
  );

  return { prayCount, hasPrayed: !hasPrayed };
};
