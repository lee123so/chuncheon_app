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
export const isPrayerConnected = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

type PrayerRow = {
  id: string;
  content: string;
  author: string;
  is_anonymous: boolean;
  pray_count: number;
  created_at: string;
};

/** 로그인했으면 그 토큰으로 요청한다. (Supabase 정책이 작성자·관리자를 이 토큰으로 판단) */
const getHeaders = (extra: Record<string, string> = {}) => getAuthHeaders(extra);

const toPrayer = (row: PrayerRow): PrayerRequest => ({
  id: String(row.id),
  content: row.content,
  author: row.author,
  isAnonymous: row.is_anonymous,
  prayCount: row.pray_count,
  createdAt: row.created_at,
});

const readLocal = <T>(key: string, fallback: T): T => {
  if (typeof window === "undefined") return fallback;
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null") ?? fallback;
  } catch {
    return fallback;
  }
};

const getLocalPrayerList = () => readLocal<PrayerRequest[]>(LOCAL_STORAGE_KEY, []);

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
  prayer.isAnonymous ? "익명" : prayer.author;

export const fetchPrayerListApi = async (): Promise<PrayerRequest[]> => {
  if (!isPrayerConnected) return getLocalPrayerList();

  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/${TABLE_NAME}?select=*&order=created_at.desc`,
    { headers: await getHeaders(), cache: "no-store" }
  );

  if (!response.ok) throw new Error("기도부탁을 불러오지 못했어요.");

  const rowList: PrayerRow[] = await response.json();

  return rowList.map(toPrayer);
};

export const createPrayerApi = async ({
  content,
  author,
  isAnonymous,
}: NewPrayerRequest): Promise<PrayerRequest> => {
  if (!isPrayerConnected) {
    const prayer: PrayerRequest = {
      id: crypto.randomUUID(),
      content,
      author,
      isAnonymous,
      prayCount: 0,
      createdAt: new Date().toISOString(),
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

  return toPrayer(rowList[0]);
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
