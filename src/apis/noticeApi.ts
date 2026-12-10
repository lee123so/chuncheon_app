/**
 * 공지사항 API
 *
 * NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY 가 설정되어 있으면
 * Supabase 의 notices 테이블에서 읽어 온다. 연결되지 않은 체험 모드에서만
 * 샘플 공지(src/data/sample.ts)를 보여 준다. 테이블 만드는 방법은 supabase/notices.sql 참고.
 */

import { getAuthHeaders } from "@/apis/supabaseAuth";
import { Notice, NoticeCategory, noticeList } from "@/data/sample";

export type { Notice, NoticeCategory };

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const TABLE_NAME = "notices";

const isConnected = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

type NoticeRow = {
  id: string;
  title: string;
  content: string | null;
  category: NoticeCategory;
  author: string;
  is_pinned: boolean;
  created_at: string;
};

const toNotice = (row: NoticeRow): Notice => ({
  id: String(row.id),
  title: row.title,
  content: row.content ?? "",
  category: row.category,
  author: row.author,
  isPinned: row.is_pinned,
  createdAt: row.created_at,
});

/** 고정 공지를 위로, 그다음 최신순 */
const sortNotices = (list: Notice[]) =>
  [...list].sort(
    (a, b) =>
      Number(b.isPinned) - Number(a.isPinned) ||
      b.createdAt.localeCompare(a.createdAt),
  );

const fetchRemoteList = async (): Promise<Notice[]> => {
  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/${TABLE_NAME}?select=*&order=is_pinned.desc,created_at.desc`,
    { headers: await getAuthHeaders(), cache: "no-store" },
  );

  if (!response.ok) throw new Error("공지사항을 불러오지 못했어요.");
  const rows = (await response.json()) as NoticeRow[];

  return rows.map(toNotice);
};

export const fetchNoticeListApi = async (): Promise<Notice[]> =>
  sortNotices(isConnected ? await fetchRemoteList() : noticeList);

export const fetchNoticeApi = async (id: string): Promise<Notice | null> =>
  (await fetchNoticeListApi()).find((notice) => notice.id === id) ?? null;

export const formatNoticeDate = (isoDate: string) => {
  const d = new Date(isoDate);

  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(
    d.getDate(),
  ).padStart(2, "0")}`;
};

/** 3일 이내에 올라온 공지는 N 표시 */
export const isNewNotice = (isoDate: string) =>
  Date.now() - new Date(isoDate).getTime() < 3 * 24 * 60 * 60 * 1000;
