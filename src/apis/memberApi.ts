/**
 * 회원가입 · 로그인 API
 *
 * NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY 가 설정되어 있으면
 * Supabase Auth 로 가입·로그인하고 인적사항은 member_profiles 테이블에 저장한다.
 * (사진 게시판과 같은 Supabase 프로젝트를 쓴다. 준비 방법은 supabase/README.md)
 *
 * 환경변수가 없으면 이 기기의 localStorage 에만 저장하는 체험 모드로 동작한다.
 * 체험 모드에서도 비밀번호는 원문이 아니라 SHA-256 해시로만 저장한다.
 *
 * 개인정보가 담기므로 이 파일에서는 입력값을 console 에 찍지 않는다.
 */

export type Gender = "male" | "female";
export type MaritalStatus = "single" | "married";

export type MemberProfile = {
  name: string;
  phone: string;
  birthDate: string;
  gender: Gender;
  hasCar: boolean;
  carSeats: number | null;
  maritalStatus: MaritalStatus;
  /** 구원받은 날 (YYYY-MM-DD). 모르면 빈 문자열. */
  salvationDate: string;
};

export type NewMember = MemberProfile & {
  email: string;
  password: string;
};

import {
  MemberRole,
  MemberSession,
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
  TokenResponse,
  getAuthHeaders,
  getSession,
  setSession,
  toSession,
} from "@/apis/supabaseAuth";

export type { MemberSession } from "@/apis/supabaseAuth";
export { getSession } from "@/apis/supabaseAuth";

export type SignUpResult = {
  /** 이메일 확인이 켜진 Supabase 프로젝트면 메일 확인 후에 로그인할 수 있다. */
  isEmailConfirmationRequired: boolean;
};

const LOCAL_MEMBER_KEY = "chuncheon-members";

export const isMemberConnected = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const CAR_SEAT_OPTION_LIST = [2, 4, 5, 7, 9, 11, 12] as const;

type LocalMember = MemberProfile & {
  email: string;
  passwordHash: string;
  createdAt: string;
};

const getHeaders = () => ({
  apikey: SUPABASE_ANON_KEY,
  "Content-Type": "application/json",
});

const getNormalizedEmail = (email: string) => email.trim().toLowerCase();

const getPasswordHash = async (password: string) => {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(password),
  );

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
};

const getLocalMemberList = (): LocalMember[] => {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(LOCAL_MEMBER_KEY) ?? "[]");
  } catch {
    return [];
  }
};

export const logout = async () => {
  const session = getSession();

  setSession(null);
  if (isMemberConnected && session?.accessToken) {
    // 서버 쪽 refreshToken 도 무효로 만든다. 실패해도 이 기기에서는 이미 로그아웃됐다.
    await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${session.accessToken}`,
      },
    }).catch(() => undefined);
  }
};

/** 로그인한 사람의 역할(관리자/일반)을 받아 온다. roles.sql 을 아직 안 돌렸으면 member. */
export const fetchMyRoleApi = async (
  accessToken: string,
): Promise<MemberRole> => {
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/my_member_role`, {
      method: "POST",
      headers: {
        ...getHeaders(),
        Authorization: `Bearer ${accessToken}`,
      },
      body: "{}",
    });

    if (!response.ok) return "member";

    return (await response.json()) === "admin" ? "admin" : "member";
  } catch {
    return "member";
  }
};

/** 방금 로그인한 회원의 저장된 이름과 전화번호. 읽지 못하면 null */
export const fetchSavedProfileApi = async (
  body: TokenResponse,
): Promise<{ name: string; phone: string | null } | null> => {
  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/member_profiles?select=name,phone&id=eq.${body.user?.id}`,
      {
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${body.access_token}`,
        },
        cache: "no-store",
      },
    );

    if (!response.ok) return null;

    return (await response.json())[0] ?? null;
  } catch {
    return null;
  }
};

/** 저장된 세션의 역할을 다시 확인한다. (관리자 지정 직후 새로고침용) */
export const refreshMyRoleApi = async (): Promise<MemberSession | null> => {
  const session = getSession();

  if (!isMemberConnected || !session?.accessToken) return session;
  const headers = await getAuthHeaders();
  const accessToken = headers.Authorization.replace("Bearer ", "");
  const role = await fetchMyRoleApi(accessToken);
  const latest = getSession();

  if (!latest) return null;
  const next = { ...latest, role, isAdmin: role === "admin" };

  setSession(next);

  return next;
};

/** Supabase 에러 응답을 사람이 읽을 수 있는 문장으로 바꾼다. */
const getErrorMessage = async (response: Response, fallback: string) => {
  try {
    const body = await response.json();
    const raw = String(
      body.msg ?? body.error_description ?? body.message ?? "",
    );

    if (/already registered|already exists/i.test(raw)) {
      return "이미 가입된 이메일이에요.";
    }
    if (/invalid login credentials/i.test(raw)) {
      return "이메일 또는 비밀번호가 맞지 않아요.";
    }
    if (/email not confirmed/i.test(raw)) {
      return "가입 확인 메일의 링크를 먼저 눌러주세요.";
    }
    if (/password/i.test(raw)) {
      return "비밀번호가 너무 짧거나 쉬워요. 다른 비밀번호를 써주세요.";
    }
  } catch {
    // 응답이 JSON 이 아니면 기본 문구를 쓴다.
  }

  return fallback;
};

export const signUpApi = async ({
  email,
  password,
  ...profile
}: NewMember): Promise<SignUpResult> => {
  const normalizedEmail = getNormalizedEmail(email);

  if (!isMemberConnected) {
    const memberList = getLocalMemberList();

    if (memberList.some((member) => member.email === normalizedEmail)) {
      throw new Error("이미 가입된 이메일이에요.");
    }

    const member: LocalMember = {
      ...profile,
      email: normalizedEmail,
      passwordHash: await getPasswordHash(password),
      createdAt: new Date().toISOString(),
    };

    localStorage.setItem(
      LOCAL_MEMBER_KEY,
      JSON.stringify([...memberList, member]),
    );

    return { isEmailConfirmationRequired: false };
  }

  // 인적사항은 user metadata 로 같이 보내고, DB 트리거가 member_profiles 에 옮겨 담는다.
  const response = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({
      email: normalizedEmail,
      password,
      data: {
        name: profile.name,
        phone: profile.phone,
        birth_date: profile.birthDate,
        gender: profile.gender,
        has_car: profile.hasCar,
        car_seats: profile.carSeats,
        marital_status: profile.maritalStatus,
        salvation_date: profile.salvationDate,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(await getErrorMessage(response, "가입하지 못했어요."));
  }

  const body = await response.json();

  return { isEmailConfirmationRequired: !body.access_token };
};

export const loginApi = async (
  email: string,
  password: string,
): Promise<MemberSession> => {
  const normalizedEmail = getNormalizedEmail(email);

  if (!isMemberConnected) {
    const passwordHash = await getPasswordHash(password);
    const member = getLocalMemberList().find(
      (item) =>
        item.email === normalizedEmail && item.passwordHash === passwordHash,
    );

    if (!member) throw new Error("이메일 또는 비밀번호가 맞지 않아요.");

    const session = { email: member.email, name: member.name };

    setSession(session);

    return session;
  }

  const response = await fetch(
    `${SUPABASE_URL}/auth/v1/token?grant_type=password`,
    {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ email: normalizedEmail, password }),
    },
  );

  if (!response.ok) {
    throw new Error(await getErrorMessage(response, "로그인하지 못했어요."));
  }

  const body: TokenResponse = await response.json();
  const [role, savedProfile] = await Promise.all([
    fetchMyRoleApi(body.access_token),
    fetchSavedProfileApi(body),
  ]);
  const session = toSession(body, {
    email: normalizedEmail,
    // 가입한 뒤 이름을 고쳤을 수 있으니, 가입할 때 적은 이름보다 저장된 이름을 먼저 쓴다.
    name: savedProfile?.name,
    role,
    isAdmin: role === "admin",
  });

  setSession(session);

  return session;
};

export type SalvationBirthday = {
  name: string;
  month: number;
  day: number;
  /** 올해로 몇 주년인지 */
  years: number;
};

/** 체험 모드에서 위젯이 비어 보이지 않게 보여 줄 샘플 */
const SAMPLE_SALVATION_LIST = [
  { name: "김요한", day: 3, yearsAgo: 5 },
  { name: "박마리아", day: 11, yearsAgo: 12 },
  { name: "이다윗", day: 18, yearsAgo: 2 },
  { name: "최에스더", day: 27, yearsAgo: 8 },
];

const getYearsSince = (year: number, baseYear: number) =>
  Math.max(baseYear - year, 0);

/** 이번 달(또는 지정한 달)에 구원생일이 있는 사람 목록, 날짜순 */
export const fetchSalvationBirthdayListApi = async (
  baseDate: Date = new Date(),
): Promise<SalvationBirthday[]> => {
  const month = baseDate.getMonth() + 1;
  const year = baseDate.getFullYear();

  if (!isMemberConnected) {
    const sampleList = SAMPLE_SALVATION_LIST.map((item) => ({
      name: item.name,
      month,
      day: item.day,
      years: item.yearsAgo,
    }));
    const memberList = getLocalMemberList()
      .filter((member) => member.salvationDate)
      .map((member) => {
        const [salvationYear, salvationMonth, salvationDay] =
          member.salvationDate.split("-").map(Number);

        return {
          name: member.name,
          month: salvationMonth,
          day: salvationDay,
          years: getYearsSince(salvationYear, year),
        };
      })
      .filter((item) => item.month === month);

    return [...memberList, ...sampleList].sort((a, b) => a.day - b.day);
  }

  // 인적사항 테이블은 본인만 읽을 수 있어서, 이름과 날짜만 돌려주는 함수를 부른다.
  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/rpc/salvation_birthdays_of_month`,
    {
      method: "POST",
      // 로그인한 회원의 토큰으로 부른다. (비회원에게는 보여 주지 않는다)
      headers: await getAuthHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ target_month: month }),
    },
  );

  if (!response.ok) throw new Error("구원생월자를 불러오지 못했어요.");

  const rowList: { name: string; salvation_date: string }[] =
    await response.json();

  return rowList.map((row) => {
    const [salvationYear, , salvationDay] = row.salvation_date
      .split("-")
      .map(Number);

    return {
      name: row.name,
      month,
      day: salvationDay,
      years: getYearsSince(salvationYear, year),
    };
  });
};

/** 내 정보 화면 · 홈 인사말에 쓰는 내 인적사항 */
export type MyProfile = {
  name: string;
  gender: Gender | null;
  /** 형제 / 자매 (성별을 모르면 빈 문자열) */
  title: string;
  /** 부서 id (departments.id, 부서 채널 id 와 같다). 배정 전이면 빈 문자열 */
  departmentId: string;
  /** 가입한 날 (ISO) */
  joinedAt: string;
};

export const getMemberTitle = (gender: Gender | null | undefined) =>
  gender === "male" ? "형제" : gender === "female" ? "자매" : "";

/** 로그인한 회원 본인의 인적사항. 로그인하지 않았으면 null */
export const fetchMyProfileApi = async (): Promise<MyProfile | null> => {
  const session = getSession();

  if (!session) return null;

  if (!isMemberConnected) {
    const member = getLocalMemberList().find(
      (item) => item.email === session.email,
    );

    return {
      name: member?.name ?? session.name,
      gender: member?.gender ?? null,
      title: getMemberTitle(member?.gender),
      departmentId: "",
      joinedAt: member?.createdAt ?? "",
    };
  }

  const headers = await getAuthHeaders();
  const userId = getSession()?.userId;

  if (!userId) return null;

  // department_id 는 관리자 화면에서 부서를 정해 줄 때 생기는 칸이다.
  // 아직 그 칸이 없는 DB 에서도 동작하도록, 실패하면 기본 칸만 다시 읽는다.
  const fetchRow = (columns: string) =>
    fetch(
      `${SUPABASE_URL}/rest/v1/member_profiles?select=${columns}&id=eq.${userId}`,
      { headers, cache: "no-store" },
    );

  let response = await fetchRow("name,gender,created_at,department_id");

  if (!response.ok) response = await fetchRow("name,gender,created_at");
  if (!response.ok) throw new Error("내 정보를 불러오지 못했어요.");

  const [row] = (await response.json()) as {
    name: string;
    gender: Gender | null;
    created_at: string;
    department_id?: string | null;
  }[];

  if (!row) {
    return {
      name: session.name,
      gender: null,
      title: "",
      departmentId: "",
      joinedAt: "",
    };
  }

  return {
    name: row.name || session.name,
    gender: row.gender,
    title: getMemberTitle(row.gender),
    departmentId: row.department_id ?? "",
    joinedAt: row.created_at,
  };
};

/** 수정 화면에 채워 넣을 값. 아직 적지 않은 칸은 빈 문자열이다. */
export type EditableProfile = Omit<
  MemberProfile,
  "gender" | "maritalStatus"
> & {
  gender: Gender | "";
  maritalStatus: MaritalStatus | "";
};

/** member_profiles 의 칸 이름 */
const PROFILE_COLUMN: Record<keyof MemberProfile, string> = {
  name: "name",
  phone: "phone",
  birthDate: "birth_date",
  gender: "gender",
  hasCar: "has_car",
  carSeats: "car_seats",
  maritalStatus: "marital_status",
  salvationDate: "salvation_date",
};

/** 내 정보 수정 화면에 채워 넣을 내 인적사항 전체 */
export const fetchMyEditableProfileApi = async (): Promise<EditableProfile> => {
  const session = getSession();

  if (!session) throw new Error("먼저 로그인해주세요.");

  if (!isMemberConnected) {
    const member = getLocalMemberList().find(
      (item) => item.email === session.email,
    );

    if (!member) throw new Error("내 정보를 불러오지 못했어요.");

    return member;
  }

  const headers = await getAuthHeaders();
  const columns = Object.values(PROFILE_COLUMN).join(",");
  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/member_profiles?select=${columns}&id=eq.${session.userId}`,
    { headers, cache: "no-store" },
  );
  const [row] = response.ok ? await response.json() : [];

  if (!row) throw new Error("내 정보를 불러오지 못했어요.");

  return {
    name: row.name ?? "",
    phone: row.phone ?? "",
    birthDate: row.birth_date ?? "",
    gender: row.gender ?? "",
    hasCar: Boolean(row.has_car),
    carSeats: row.car_seats,
    maritalStatus: row.marital_status ?? "",
    salvationDate: row.salvation_date ?? "",
  };
};

/** 게시판 글쓰기 화면이 기억해 두는 작성자 이름 */
const AUTHOR_STORAGE_KEY = "chuncheon-board-author";

/** 로그인한 회원이 자기 인적사항을 고친다. 넘긴 칸만 바뀐다. */
export const updateMyProfileApi = async (
  patch: Partial<MemberProfile>,
): Promise<MemberSession> => {
  const session = getSession();

  if (!session) throw new Error("먼저 로그인해주세요.");

  if (!isMemberConnected) {
    localStorage.setItem(
      LOCAL_MEMBER_KEY,
      JSON.stringify(
        getLocalMemberList().map((member) =>
          member.email === session.email ? { ...member, ...patch } : member,
        ),
      ),
    );
  } else {
    const headers = await getAuthHeaders({
      "Content-Type": "application/json",
      Prefer: "return=representation",
    });
    const body = Object.fromEntries(
      Object.entries(patch).map(([key, value]) => [
        PROFILE_COLUMN[key as keyof MemberProfile],
        // 날짜 칸은 빈 문자열을 받지 않는다.
        value === "" ? null : value,
      ]),
    );
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/member_profiles?select=id&id=eq.${session.userId}`,
      { method: "PATCH", headers, body: JSON.stringify(body) },
    );

    if (!response.ok || (await response.json()).length === 0) {
      throw new Error("인적사항을 저장하지 못했어요. 다시 시도해주세요.");
    }
  }

  // 토큰이 그사이 새로 바뀌었을 수 있어서 세션을 다시 읽는다.
  const latest = getSession() ?? session;
  const next = {
    ...latest,
    name: patch.name ?? latest.name,
    needsProfile: false,
  };

  // 이름을 바꿨으면 글쓰기 화면에 예전 이름이 채워지지 않게 한다.
  if (next.name !== latest.name) localStorage.removeItem(AUTHOR_STORAGE_KEY);
  setSession(next);

  return next;
};
