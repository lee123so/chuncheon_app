/**
 * 공지사항 API
 *
 * NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY 가 설정되어 있으면
 * Supabase 의 notices 테이블에서 읽어 오고, 없거나 테이블이 비어 있으면
 * 샘플 공지(src/data/sample.ts)를 보여 준다. 테이블 만드는 방법은 supabase/notices.sql 참고.
 */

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

const fetchRemoteList = async (): Promise<Notice[] | null> => {
  if (!isConnected) return null;
  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/${TABLE_NAME}?select=*&order=is_pinned.desc,created_at.desc`,
      {
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        },
      },
    );

    if (!response.ok) return null;
    const rows = (await response.json()) as NoticeRow[];

    return rows.length ? rows.map(toNotice) : null;
  } catch {
    return null;
  }
};

export const fetchNoticeListApi = async (): Promise<Notice[]> =>
  sortNotices((await fetchRemoteList()) ?? noticeList);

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
