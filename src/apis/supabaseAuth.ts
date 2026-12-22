/**
 * Supabase 로그인 세션 관리 (모든 API 가 같이 쓴다)
 *
 * - 로그인하면 accessToken / refreshToken 을 localStorage 에 보관한다.
 * - accessToken 은 1시간이면 만료되므로, 만료 1분 전부터는 refreshToken 으로 새로 받아 온다.
 * - getAuthHeaders() 는 로그인한 사람이면 그 토큰으로, 아니면 익명 키로 요청 헤더를 만든다.
 *   Supabase 정책(RLS)이 이 토큰으로 "누가 썼는지", "관리자인지"를 판단한다.
 */

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const isSupabaseConnected = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const SESSION_KEY = "chuncheon-session";

export type MemberRole = "member" | "admin";

export type MemberSession = {
  email: string;
  name: string;
  userId?: string;
  accessToken?: string;
  refreshToken?: string;
  /** accessToken 이 만료되는 시각 (ms) */
  expiresAt?: number;
  role?: MemberRole;
  isAdmin?: boolean;
  /** 카카오로 처음 들어와 아직 인적사항을 적지 않았으면 true */
  needsProfile?: boolean;
};

/** Supabase /auth/v1/token 응답 */
export type TokenResponse = {
  access_token: string;
  refresh_token: string;
  expires_in?: number;
  expires_at?: number;
  user?: { id?: string; email?: string; user_metadata?: { name?: string } };
};

const SESSION_EVENT = "chuncheon-session-change";

export const getSession = (): MemberSession | null => {
  if (typeof window === "undefined") return null;
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) ?? "null");
  } catch {
    return null;
  }
};

export const setSession = (session: MemberSession | null) => {
  if (typeof window === "undefined") return;
  if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  else localStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new Event(SESSION_EVENT));
};

/** 로그인/로그아웃이 바뀔 때마다 콜백을 부른다. 해제 함수를 돌려준다. */
export const onSessionChange = (callback: () => void) => {
  if (typeof window === "undefined") return () => {};
  const handleStorage = (event: StorageEvent) => {
    if (event.key === SESSION_KEY) callback();
  };

  window.addEventListener(SESSION_EVENT, callback);
  window.addEventListener("storage", handleStorage);

  return () => {
    window.removeEventListener(SESSION_EVENT, callback);
    window.removeEventListener("storage", handleStorage);
  };
};

/** 토큰 응답을 세션 모양으로 바꾼다. (이메일·이름·역할은 이전 값을 유지) */
export const toSession = (
  body: TokenResponse,
  base: Partial<MemberSession> = {},
): MemberSession => ({
  email: String(body.user?.email ?? base.email ?? ""),
  // 카카오 회원의 user_metadata.name 은 별명이라, 이미 아는 이름이 있으면 그걸 쓴다.
  name: String(base.name || body.user?.user_metadata?.name || ""),
  userId: body.user?.id ?? base.userId,
  accessToken: body.access_token,
  refreshToken: body.refresh_token,
  expiresAt: body.expires_at
    ? body.expires_at * 1000
    : Date.now() + (body.expires_in ?? 3600) * 1000,
  role: base.role,
  isAdmin: base.isAdmin,
  needsProfile: base.needsProfile,
});

let refreshPromise: Promise<MemberSession | null> | null = null;

const refreshSession = async (
  session: MemberSession,
): Promise<MemberSession | null> => {
  if (!session.refreshToken) return null;

  const response = await fetch(
    `${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`,
    {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: session.refreshToken }),
    },
  );

  if (!response.ok) {
    // 다른 탭이 이미 갱신했을 수 있으니 저장된 값을 한 번 더 본다.
    const latest = getSession();

    if (latest?.refreshToken && latest.refreshToken !== session.refreshToken) {
      return latest;
    }
    // refreshToken 도 만료됐으면 로그아웃 상태로 돌린다.
    if (response.status === 400 || response.status === 401) setSession(null);

    return null;
  }

  const next = toSession(await response.json(), session);

  setSession(next);

  return next;
};

/** 유효한 accessToken (필요하면 갱신). 로그인하지 않았으면 빈 문자열. */
export const getAccessToken = async (): Promise<string> => {
  if (!isSupabaseConnected) return "";
  const session = getSession();

  if (!session?.accessToken) return "";
  if (!session.expiresAt || session.expiresAt - Date.now() > 60_000) {
    return session.accessToken;
  }

  refreshPromise ??= refreshSession(session).finally(() => {
    refreshPromise = null;
  });
  const next = await refreshPromise;

  return next?.accessToken ?? "";
};

/** 로그인했으면 그 토큰, 아니면 익명 키로 Supabase 요청 헤더를 만든다. */
export const getAuthHeaders = async (
  extra: Record<string, string> = {},
): Promise<Record<string, string>> => {
  const accessToken = await getAccessToken();

  return {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${accessToken || SUPABASE_ANON_KEY}`,
    ...extra,
  };
};

/** 글쓰기처럼 로그인이 꼭 필요한 요청 전에 부른다. */
export const requireLogin = async () => {
  if (!isSupabaseConnected) return;
  if (!(await getAccessToken())) {
    throw new Error("로그인한 회원만 쓸 수 있어요. 먼저 로그인해 주세요.");
  }
};

export const isAdminSession = () => Boolean(getSession()?.isAdmin);
