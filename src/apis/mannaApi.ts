/**
 * 오늘의 만나 · 만나 랭킹 API
 *
 * 회원이 오늘(한국 시간) 만나를 남기면 supabase 의 manna_entries 에 하루 한 줄로 저장되고,
 * 만나를 남긴 날 수가 그대로 만나 랭킹(manna_ranking 함수)에 반영된다.
 * 테이블·함수는 supabase/manna.sql.
 *
 * Supabase 가 연결되지 않았으면 이 기기에만 저장하는 체험 모드로 동작한다.
 */

import { getAuthHeaders, getSession, requireLogin } from "@/apis/supabaseAuth";
import { rankData } from "@/data/test";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const LOCAL_STORAGE_KEY = "chuncheon-manna-entries";

export const isMannaConnected = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
export const MANNA_CONTENT_MAX_LENGTH = 2000;

export type MannaEntry = {
  id: string;
  date: string;
  content: string;
  updatedAt: string;
};

export type MannaRank = {
  memberId: string;
  name: string;
  sex: "male" | "female" | null;
  count: number;
  rank: number;
};

export type MyMannaStats = { count: number; rank: number | null };

type EntryRow = {
  id: string;
  entry_date: string;
  content: string;
  updated_at: string;
};

const toEntry = (row: EntryRow): MannaEntry => ({
  id: String(row.id),
  date: row.entry_date,
  content: row.content,
  updatedAt: row.updated_at,
});

export const getMannaTodayKey = () =>
  new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });

/** 로그인 토큰(JWT)에서 회원 id 를 꺼낸다. 로그인하지 않았으면 빈 문자열. */
const getUserId = (headers: Record<string, string>) => {
  const token = (headers.Authorization ?? "").replace("Bearer ", "");

  if (!token || token === SUPABASE_ANON_KEY) return "";
  try {
    const payload = JSON.parse(
      atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
    );

    return payload.role === "authenticated" ? String(payload.sub ?? "") : "";
  } catch {
    return "";
  }
};

// 체험 모드 ------------------------------------------------------------------

const getLocalEntryList = (): MannaEntry[] => {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY) ?? "[]") ?? [];
  } catch {
    return [];
  }
};

const setLocalEntryList = (entryList: MannaEntry[]) => {
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(entryList));
};

/** 체험 모드 랭킹: 샘플 랭킹에 이 기기에서 남긴 만나를 "나"로 더해 다시 줄 세운다. */
const getLocalRanking = (): MannaRank[] => {
  const myName = getSession()?.name || "나";
  const myCount = getLocalEntryList().length;
  const list = rankData
    .filter((item) => item.name !== myName)
    .map((item) => ({
      memberId: item.name,
      name: item.name,
      sex: item.sex as MannaRank["sex"],
      count: item.count,
      rank: 0,
    }));

  if (myCount > 0) {
    list.push({
      memberId: "me",
      name: myName,
      sex: null,
      count: myCount,
      rank: 0,
    });
  }

  return assignRank(list.sort((a, b) => b.count - a.count));
};

/** 횟수가 같으면 같은 순위 (1, 2, 2, 4 ...) */
const assignRank = (list: MannaRank[]) =>
  list.map((item) => ({
    ...item,
    rank: list.filter((other) => other.count > item.count).length + 1,
  }));

// API ----------------------------------------------------------------------

/** 내가 남긴 만나 (최근 순) */
export const fetchMyMannaListApi = async (
  limit = 30,
): Promise<MannaEntry[]> => {
  if (!isMannaConnected) {
    return getLocalEntryList()
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, limit);
  }

  const headers = await getAuthHeaders();
  const userId = getUserId(headers);

  if (!userId) return [];

  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/manna_entries?select=id,entry_date,content,updated_at&member_id=eq.${userId}&order=entry_date.desc&limit=${limit}`,
    { headers, cache: "no-store" },
  );

  if (!response.ok) throw new Error("만나 기록을 불러오지 못했어요.");

  return ((await response.json()) as EntryRow[]).map(toEntry);
};

/** 오늘의 만나를 저장한다. 오늘 이미 남겼으면 내용을 고친다. */
export const saveTodayMannaApi = async (
  content: string,
): Promise<MannaEntry> => {
  const trimmed = content.trim();

  if (!trimmed) throw new Error("만나 내용을 적어 주세요.");
  const today = getMannaTodayKey();

  if (!isMannaConnected) {
    const entry: MannaEntry = {
      id: today,
      date: today,
      content: trimmed,
      updatedAt: new Date().toISOString(),
    };

    setLocalEntryList([
      entry,
      ...getLocalEntryList().filter((item) => item.date !== today),
    ]);

    return entry;
  }

  await requireLogin();
  const headers = await getAuthHeaders();
  const userId = getUserId(headers);
  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/manna_entries?on_conflict=member_id,entry_date`,
    {
      method: "POST",
      headers: {
        ...headers,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=representation",
      },
      body: JSON.stringify({
        member_id: userId,
        entry_date: today,
        content: trimmed,
        updated_at: new Date().toISOString(),
      }),
    },
  );

  if (!response.ok) throw new Error("만나를 저장하지 못했어요.");

  const [row] = (await response.json()) as EntryRow[];

  return toEntry(row);
};

/** 만나 랭킹. since(YYYY-MM-DD)를 주면 그날부터만 센다. */
export const fetchMannaRankingApi = async (
  limit = 10,
  since?: string,
): Promise<MannaRank[]> => {
  if (!isMannaConnected) return getLocalRanking().slice(0, limit);

  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/manna_ranking`, {
    method: "POST",
    headers: await getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ limit_count: limit, since: since ?? null }),
    cache: "no-store",
  });

  if (!response.ok) throw new Error("만나 랭킹을 불러오지 못했어요.");

  const rowList: {
    member_id: string;
    name: string;
    gender: string | null;
    count: number;
    rank: number;
  }[] = await response.json();

  return rowList.map((row) => ({
    memberId: row.member_id,
    name: row.name,
    sex: row.gender === "male" || row.gender === "female" ? row.gender : null,
    count: Number(row.count),
    rank: Number(row.rank),
  }));
};

/** 내 만나 횟수와 순위. 로그인하지 않았으면 null. */
export const fetchMyMannaStatsApi = async (): Promise<MyMannaStats | null> => {
  if (!isMannaConnected) {
    const ranking = getLocalRanking();
    const me = ranking.find((item) => item.memberId === "me");

    return { count: me?.count ?? 0, rank: me?.rank ?? null };
  }

  const headers = await getAuthHeaders({ "Content-Type": "application/json" });

  if (!getUserId(headers)) return null;

  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/my_manna_stats`, {
    method: "POST",
    headers,
    body: "{}",
    cache: "no-store",
  });

  if (!response.ok) return null;

  const [row] = (await response.json()) as {
    count: number;
    rank: number | null;
  }[];

  return {
    count: Number(row?.count ?? 0),
    rank: row?.rank == null ? null : Number(row.rank),
  };
};
