/**
 * 일정(달력) API
 *
 * Supabase 가 연결되어 있으면 schedule_events 테이블(supabase/admin.sql)에서 읽는다.
 * 일정은 관리자 화면(/admin/schedule)에서 관리한다.
 * 연결이 안 되었거나 일정이 하나도 없으면 샘플 일정(src/data/sample.ts)을 보여 준다.
 */

import { ScheduleItem, scheduleList } from "@/data/sample";

export type { ScheduleItem };
export type ScheduleCategory = ScheduleItem["category"];

export const SCHEDULE_CATEGORY_LIST: ScheduleCategory[] = [
  "예배",
  "교제",
  "봉사",
  "모임",
];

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
});

export const fetchScheduleListApi = async (): Promise<{
  list: ScheduleItem[];
  isSample: boolean;
}> => {
  if (!isScheduleConnected) return { list: scheduleList, isSample: true };
  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/schedule_events?select=*&order=event_date.asc,start_time.asc`,
      {
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        },
        cache: "no-store",
      },
    );

    if (!response.ok) return { list: scheduleList, isSample: true };
    const rowList = (await response.json()) as ScheduleEventRow[];

    return rowList.length
      ? { list: rowList.map(toScheduleItem), isSample: false }
      : { list: scheduleList, isSample: true };
  } catch {
    return { list: scheduleList, isSample: true };
  }
};
