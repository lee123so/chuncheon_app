/**
 * 푯대 말씀 API
 *
 * 홈 맨 위 카드에 보이는 말씀 하나를 Supabase 의 home_verse 테이블(id = 1 한 줄)에서 읽고 고친다.
 * 연결되지 않았거나 아직 테이블이 없으면 기본 말씀을 보여 준다. (supabase/verse.sql 참고)
 */

import {
  adminSelect,
  adminUpdate,
  eq,
  isAdminConnected,
} from "@/apis/adminApi";

export type HomeVerse = {
  content: string;
  reference: string;
};

export const VERSE_CONTENT_MAX_LENGTH = 300;
export const VERSE_REFERENCE_MAX_LENGTH = 50;

export const DEFAULT_HOME_VERSE: HomeVerse = {
  content: "여호와께서 너를 축복하시고\n지키시기 원하노라.",
  reference: "민수기 6:24",
};

const TABLE_NAME = "home_verse";

export const fetchHomeVerseApi = async (): Promise<HomeVerse> => {
  if (!isAdminConnected) return DEFAULT_HOME_VERSE;
  const [row] = await adminSelect<HomeVerse>(
    TABLE_NAME,
    `select=content,reference&${eq("id", "1")}`,
  );

  return row ?? DEFAULT_HOME_VERSE;
};

export const updateHomeVerseApi = async (verse: HomeVerse) => {
  const row = await adminUpdate<HomeVerse>(TABLE_NAME, eq("id", "1"), {
    ...verse,
    updated_at: new Date().toISOString(),
  });

  // 권한이 없으면 에러 없이 고쳐진 줄이 0개로 돌아온다.
  if (!row) throw new Error("저장하지 못했어요. 관리자 권한을 확인해 주세요.");
};
