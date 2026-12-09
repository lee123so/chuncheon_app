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
};

export type NewMember = MemberProfile & {
  email: string;
  password: string;
};

export type MemberSession = {
  email: string;
  name: string;
  accessToken?: string;
};

export type SignUpResult = {
  /** 이메일 확인이 켜진 Supabase 프로젝트면 메일 확인 후에 로그인할 수 있다. */
  isEmailConfirmationRequired: boolean;
};

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const LOCAL_MEMBER_KEY = "chuncheon-members";
const SESSION_KEY = "chuncheon-session";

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
    new TextEncoder().encode(password)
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

const setSession = (session: MemberSession) => {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
};

export const getSession = (): MemberSession | null => {
  if (typeof window === "undefined") return null;
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) ?? "null");
  } catch {
    return null;
  }
};

export const logout = () => {
  localStorage.removeItem(SESSION_KEY);
};

/** Supabase 에러 응답을 사람이 읽을 수 있는 문장으로 바꾼다. */
const getErrorMessage = async (response: Response, fallback: string) => {
  try {
    const body = await response.json();
    const raw = String(body.msg ?? body.error_description ?? body.message ?? "");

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
      JSON.stringify([...memberList, member])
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
  password: string
): Promise<MemberSession> => {
  const normalizedEmail = getNormalizedEmail(email);

  if (!isMemberConnected) {
    const passwordHash = await getPasswordHash(password);
    const member = getLocalMemberList().find(
      (item) =>
        item.email === normalizedEmail && item.passwordHash === passwordHash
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
    }
  );

  if (!response.ok) {
    throw new Error(await getErrorMessage(response, "로그인하지 못했어요."));
  }

  const body = await response.json();
  const session = {
    email: normalizedEmail,
    name: String(body.user?.user_metadata?.name ?? ""),
    accessToken: String(body.access_token),
  };

  setSession(session);

  return session;
};
