/**
 * 일정(달력) API
 *
 * Supabase 가 연결되어 있으면 schedule_events 테이블(supabase/admin.sql)에서 읽는다.
 * 일정은 관리자 화면(/admin/schedule)에서 관리한다.
 * Supabase 가 연결되지 않은 체험 모드에서만 샘플 일정(src/data/sample.ts)을 보여 준다.
 * 연결되어 있으면 일정이 비어 있어도 샘플을 섞지 않는다. (진짜 일정과 헷갈리지 않게)
 */

import { getAuthHeaders } from "@/apis/supabaseAuth";
import { ScheduleItem, scheduleList } from "@/data/sample";

export type { ScheduleItem };
export type ScheduleCategory = ScheduleItem["category"];

export const SCHEDULE_CATEGORY_LIST: ScheduleCategory[] = [
  "예배",
  "교제",
  "봉사",
  "모임",
];

/** DB 에는 분류가 "예배"로 저장되어 있고(check 제약), 화면에는 "말씀"으로 보여 준다. */
export const getScheduleCategoryLabel = (category: ScheduleCategory) =>
  category === "예배" ? "말씀" : category;

export type ScheduleEventRow = {
  id: string;
  title: string;
  event_date: string;
  start_time: string | null;
  place: string | null;
  category: ScheduleCategory;
  memo: string | null;
  created_at: string;
};

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const isScheduleConnected = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const toScheduleItem = (row: ScheduleEventRow): ScheduleItem => ({
  date: row.event_date,
  time: row.start_time ?? "",
  title: row.title,
  place: row.place ?? "",
  category: row.category,
  memo: row.memo?.trim() ?? "",
});

export const fetchScheduleListApi = async (): Promise<{
  list: ScheduleItem[];
  isSample: boolean;
}> => {
  if (!isScheduleConnected) return { list: scheduleList, isSample: true };

  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/schedule_events?select=*&order=event_date.asc,start_time.asc`,
    { headers: await getAuthHeaders(), cache: "no-store" },
  );

  if (!response.ok) throw new Error("일정을 불러오지 못했어요.");
  const rowList = (await response.json()) as ScheduleEventRow[];

  return { list: rowList.map(toScheduleItem), isSample: false };
};

/** 오늘(한국 시간) 이후 가장 가까운 일정 하나. 없으면 null */
export const fetchNextScheduleApi = async (
  todayKey: string,
): Promise<ScheduleItem | null> => {
  const { list } = await fetchScheduleListApi();

  return list.find((item) => item.date >= todayKey) ?? null;
};
