/**
 * 관리자 화면 API
 *
 * 관리자 화면은 로그인한 회원의 Supabase 토큰으로 REST 를 직접 부른다.
 * 누가 무엇을 할 수 있는지는 화면이 아니라 Supabase 정책이 정한다.
 * (member_profiles.role = 'admin' 인 회원만 public.is_admin() 이 true.
 *  roles.sql / admin.sql 참고)
 *
 * 이 파일은 공통 요청 함수와, 회원·대시보드처럼 관리자만 쓰는 함수를 모아 둔다.
 */

import type { DepartmentRow } from "@/apis/departmentApi";

import { getAuthHeaders } from "@/apis/supabaseAuth";

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const isAdminConnected = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

const getErrorText = async (response: Response, fallback: string) => {
  if (response.status === 401)
    return "로그인이 풀렸어요. 다시 로그인해 주세요.";
  if (response.status === 403) return "관리자 권한이 없어요.";
  try {
    const body = await response.json();
    const raw = String(body.message ?? body.msg ?? "");

    if (/row-level security|permission denied/i.test(raw)) {
      return "관리자 권한이 없어요.";
    }
    if (/does not exist|schema cache/i.test(raw)) {
      return "Supabase 에 테이블이 아직 없어요. supabase/admin.sql 을 실행해 주세요.";
    }
  } catch {
    // JSON 이 아니면 기본 문구
  }

  return fallback;
};

const request = async <T>(
  path: string,
  init: RequestInit & { fallback: string },
): Promise<T> => {
  const { fallback, headers, ...rest } = init;
  const authHeaders = await getAuthHeaders();
  const response = await fetch(`${SUPABASE_URL}${path}`, {
    ...rest,
    cache: "no-store",
    headers: {
      ...authHeaders,
      "Content-Type": "application/json",
      ...(headers as Record<string, string>),
    },
  });

  if (!response.ok) throw new Error(await getErrorText(response, fallback));
  if (response.status === 204) return undefined as T;

  const text = await response.text();

  return (text ? JSON.parse(text) : undefined) as T;
};

/** GET /rest/v1/{table}?{query} */
export const adminSelect = <T>(table: string, query = "select=*") =>
  request<T[]>(`/rest/v1/${table}?${query}`, {
    method: "GET",
    fallback: "목록을 불러오지 못했어요.",
  });

export const adminInsert = async <T>(table: string, body: object) =>
  (
    await request<T[]>(`/rest/v1/${table}`, {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify(body),
      fallback: "저장하지 못했어요.",
    })
  )[0];

export const adminUpdate = async <T>(
  table: string,
  filter: string,
  body: object,
) =>
  (
    await request<T[]>(`/rest/v1/${table}?${filter}`, {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify(body),
      fallback: "고치지 못했어요.",
    })
  )[0];

export const adminDelete = (table: string, filter: string) =>
  request<void>(`/rest/v1/${table}?${filter}`, {
    method: "DELETE",
    fallback: "지우지 못했어요.",
  });

export const adminRpc = <T>(name: string, args: object = {}) =>
  request<T>(`/rest/v1/rpc/${name}`, {
    method: "POST",
    body: JSON.stringify(args),
    fallback: "불러오지 못했어요.",
  });

export const eq = (column: string, value: string) =>
  `${column}=eq.${encodeURIComponent(value)}`;

/** 지금 로그인한 사람이 관리자인지 Supabase 에 물어본다. */
export const checkIsAdminApi = async () => {
  try {
    return Boolean(await adminRpc<boolean>("is_admin"));
  } catch {
    return false;
  }
};

/* ── 대시보드 ─────────────────────────────────────────── */

export type AdminDashboard = {
  member_count: number;
  admin_count: number;
  new_member_count: number;
  car_owner_count: number;
  married_count: number;
  salvation_this_month: number;
  notice_count: number;
  upcoming_event_count: number;
  prayer_week_count: number;
  album_count: number;
  photo_count: number;
  channel_post_week_count: number;
  latest_session: {
    id: string;
    title: string;
    session_date: string;
    attended: number;
  } | null;
  push_subscriber_count: number | null;
};

export const fetchAdminDashboardApi = () =>
  adminRpc<AdminDashboard>("admin_dashboard");

/* ── 회원 ─────────────────────────────────────────────── */

export type MemberRole = "member" | "admin";

export type AdminMember = {
  id: string;
  /** 카카오로만 가입했고 이메일 제공에 동의하지 않았으면 null */
  email: string | null;
  name: string;
  phone: string | null;
  birth_date: string | null;
  gender: "male" | "female" | null;
  has_car: boolean;
  car_seats: number | null;
  marital_status: "single" | "married" | null;
  salvation_date: string | null;
  role: MemberRole;
  department_id: string | null;
  grade_id: string | null;
  /** 등급(직분) 배지. 한 사람에게 여러 개 달 수 있다. */
  grade_ids: string[];
  created_at: string;
  last_sign_in_at: string | null;
};

export type AdminMemberPatch = Partial<
  Pick<
    AdminMember,
    | "name"
    | "phone"
    | "birth_date"
    | "gender"
    | "has_car"
    | "car_seats"
    | "marital_status"
    | "salvation_date"
    | "role"
    | "department_id"
    | "grade_ids"
  >
>;

export const fetchAdminMemberListApi = async () => {
  const [memberList, badgeList] = await Promise.all([
    adminRpc<Omit<AdminMember, "grade_ids">[]>("admin_members"),
    adminRpc<{ id: string; grade_ids: string[] | null }[]>(
      "admin_member_badges",
    ).catch(() => []),
  ]);
  const badgeById = new Map(
    badgeList.map((row) => [row.id, row.grade_ids ?? []]),
  );

  return memberList.map((member) => ({
    ...member,
    grade_ids:
      badgeById.get(member.id) ?? (member.grade_id ? [member.grade_id] : []),
  }));
};

export const updateAdminMemberApi = (id: string, patch: AdminMemberPatch) =>
  adminUpdate<AdminMember>("member_profiles", eq("id", id), patch);

/* ── 부서 · 등급 ───────────────────────────────────────── */

export type MemberGrade = {
  id: string;
  name: string;
  description: string | null;
  sort_order: number;
  /** 나중에 등급별 관리자 메뉴 권한을 나눌 때 쓴다. (메뉴 경로 목록) */
  permissions: string[];
  created_at: string;
};

export const fetchMemberGradeListApi = () =>
  adminSelect<MemberGrade>(
    "member_grades",
    "select=*&order=sort_order.asc,created_at.asc",
  );

export const fetchAdminDepartmentListApi = () =>
  adminSelect<DepartmentRow>(
    "departments",
    "select=*&order=sort_order.asc,created_at.asc",
  );

/* ── 공통 표시 ────────────────────────────────────────── */

export const formatDate = (iso: string | null | undefined) => {
  if (!iso) return "-";
  const date = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);

  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, "0")}.${String(
    date.getDate(),
  ).padStart(2, "0")}`;
};

export const formatDateTime = (iso: string | null | undefined) => {
  if (!iso) return "-";
  const date = new Date(iso);

  return `${formatDate(iso)} ${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes(),
  ).padStart(2, "0")}`;
};

/** 한국 시간 기준 오늘 (YYYY-MM-DD) */
export const getTodayKey = () =>
  new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });
