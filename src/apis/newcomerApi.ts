/**
 * 새가족 관리 API (관리자 전용)
 *
 * newcomers · newcomer_notes 테이블은 supabase/newcomers.sql 에서 만든다.
 * 읽기 · 쓰기 모두 Supabase 정책(is_admin())이 관리자만 허용한다.
 */

import {
  adminDelete,
  adminInsert,
  adminSelect,
  adminUpdate,
  eq,
} from "@/apis/adminApi";

export type NewcomerStage =
  | "first_visit"
  | "contacted"
  | "education"
  | "assigned"
  | "settled";

/** 정착 단계. 순서대로 진행한다. */
export const NEWCOMER_STAGE_LIST: {
  key: NewcomerStage;
  label: string;
  description: string;
  color: "default" | "primary" | "secondary" | "warning" | "success";
}[] = [
  {
    key: "first_visit",
    label: "첫 방문",
    description: "처음 왔어요",
    color: "default",
  },
  {
    key: "contacted",
    label: "연락",
    description: "환영 연락을 했어요",
    color: "primary",
  },
  {
    key: "education",
    label: "새가족 교육",
    description: "교육을 받고 있어요",
    color: "secondary",
  },
  {
    key: "assigned",
    label: "부서 배치",
    description: "부서에 들어갔어요",
    color: "warning",
  },
  {
    key: "settled",
    label: "정착",
    description: "잘 정착했어요",
    color: "success",
  },
];

export const getStageInfo = (stage: NewcomerStage) =>
  NEWCOMER_STAGE_LIST.find((item) => item.key === stage) ??
  NEWCOMER_STAGE_LIST[0];

export const getNextStage = (stage: NewcomerStage) => {
  const index = NEWCOMER_STAGE_LIST.findIndex((item) => item.key === stage);

  return NEWCOMER_STAGE_LIST[index + 1]?.key ?? null;
};

export type NewcomerRow = {
  id: string;
  name: string;
  phone: string | null;
  gender: "male" | "female" | null;
  birth_year: number | null;
  member_id: string | null;
  first_visit_date: string;
  invited_by: string | null;
  stage: NewcomerStage;
  caretaker_id: string | null;
  department_id: string | null;
  next_contact_date: string | null;
  education_done_date: string | null;
  settled_date: string | null;
  memo: string | null;
  created_at: string;
  updated_at: string;
};

/** 정착 전이고 다음 연락일이 오늘이거나 지났는지 */
export const isContactDue = (row: NewcomerRow, today: string) =>
  row.stage !== "settled" &&
  Boolean(row.next_contact_date) &&
  (row.next_contact_date as string) <= today;

export type NewcomerInput = Omit<
  NewcomerRow,
  "id" | "created_at" | "updated_at"
>;

export type NewcomerNoteKind = "call" | "visit" | "education" | "memo";

export const NEWCOMER_NOTE_KIND_LIST: {
  key: NewcomerNoteKind;
  label: string;
  emoji: string;
}[] = [
  { key: "call", label: "전화·문자", emoji: "📞" },
  { key: "visit", label: "만남", emoji: "☕" },
  { key: "education", label: "교육", emoji: "📖" },
  { key: "memo", label: "메모", emoji: "📝" },
];

export type NewcomerNoteRow = {
  id: string;
  newcomer_id: string;
  kind: NewcomerNoteKind;
  content: string;
  note_date: string;
  author_id: string | null;
  created_at: string;
};

export const fetchNewcomerListApi = () =>
  adminSelect<NewcomerRow>(
    "newcomers",
    "select=*&order=first_visit_date.desc,created_at.desc",
  );

export const createNewcomerApi = (input: NewcomerInput) =>
  adminInsert<NewcomerRow>("newcomers", input);

export const updateNewcomerApi = (id: string, patch: Partial<NewcomerInput>) =>
  adminUpdate<NewcomerRow>("newcomers", eq("id", id), patch);

export const deleteNewcomerApi = (id: string) =>
  adminDelete("newcomers", eq("id", id));

export const fetchNewcomerNoteListApi = (newcomerId: string) =>
  adminSelect<NewcomerNoteRow>(
    "newcomer_notes",
    `${eq("newcomer_id", newcomerId)}&select=*&order=note_date.desc,created_at.desc`,
  );

export const createNewcomerNoteApi = (
  input: Pick<
    NewcomerNoteRow,
    "newcomer_id" | "kind" | "content" | "note_date"
  >,
) => adminInsert<NewcomerNoteRow>("newcomer_notes", input);

export const deleteNewcomerNoteApi = (id: string) =>
  adminDelete("newcomer_notes", eq("id", id));
