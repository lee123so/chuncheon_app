/**
 * 비밀번호 찾기 API (Supabase Auth 의 recovery 메일)
 *
 * 1. requestPasswordResetApi() 가 이메일로 링크를 보낸다.
 * 2. 링크를 누르면 /auth/reset#access_token=... 으로 돌아온다.
 * 3. resetPasswordApi() 가 그 토큰으로 새 비밀번호를 저장한다.
 *
 * 카카오 로그인과 달리 PKCE 를 쓰지 않는다. 설치한 앱에서 요청하고 메일 앱의 브라우저에서
 * 링크를 여는 일이 많은데, PKCE 는 요청한 브라우저에서만 끝낼 수 있기 때문이다.
 */

import {
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
  getSession,
  isSupabaseConnected,
  setSession,
} from "@/apis/supabaseAuth";

export const PASSWORD_MIN_LENGTH = 6;
export const PASSWORD_MAX_LENGTH = 20;

/** 링크로 받은 토큰. 화면이 다시 그려져도 이어서 쓰도록 이 탭에만 잠깐 둔다. */
const RECOVERY_KEY = "chuncheon-password-recovery";

const EXPIRED_MESSAGE =
  "링크가 만료됐거나 이미 사용됐어요. 메일을 다시 받아주세요.";

const getErrorCode = async (response: Response): Promise<string> => {
  try {
    const body = await response.json();

    return String(body.error_code ?? body.code ?? "");
  } catch {
    return "";
  }
};

/** 비밀번호를 새로 정하는 링크를 메일로 보낸다. 가입하지 않은 이메일이어도 오류가 나지 않는다. */
export const requestPasswordResetApi = async (email: string) => {
  if (!isSupabaseConnected) {
    throw new Error("체험 모드에서는 메일을 보낼 수 없어요.");
  }

  const params = new URLSearchParams({
    redirect_to: `${window.location.origin}/auth/reset`,
  });
  const response = await fetch(`${SUPABASE_URL}/auth/v1/recover?${params}`, {
    method: "POST",
    headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ email: email.trim().toLowerCase() }),
  });

  if (response.ok) return;
  if (response.status === 429) {
    throw new Error("지금은 메일을 더 보낼 수 없어요. 잠시 후 다시 해주세요.");
  }
  throw new Error(
    "메일을 보내지 못했어요. 계속 안 되면 관리자에게 알려주세요.",
  );
};

/** 메일 링크로 들어온 주소에서 토큰을 꺼내 보관한다. 쓸 수 있는 링크면 true */
export const takeRecoveryToken = (): boolean => {
  const params = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const token = params.get("access_token");

  if (token && params.get("type") === "recovery") {
    sessionStorage.setItem(RECOVERY_KEY, token);
  } else if (params.get("error")) {
    sessionStorage.removeItem(RECOVERY_KEY);
  }
  // 토큰이 주소창과 방문 기록에 남지 않게 지운다.
  if (window.location.hash) {
    window.history.replaceState(
      window.history.state,
      "",
      window.location.pathname,
    );
  }

  return Boolean(sessionStorage.getItem(RECOVERY_KEY));
};

export const resetPasswordApi = async (password: string) => {
  const token = sessionStorage.getItem(RECOVERY_KEY);

  if (!token) throw new Error(EXPIRED_MESSAGE);

  const headers = {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
  const response = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    method: "PUT",
    headers,
    body: JSON.stringify({ password }),
  });

  if (!response.ok) {
    const code = await getErrorCode(response);

    if (code === "same_password") {
      throw new Error("전에 쓰던 비밀번호와 같아요. 다른 비밀번호를 써주세요.");
    }
    if (code === "weak_password") {
      throw new Error("비밀번호가 너무 쉬워요. 다른 비밀번호를 써주세요.");
    }
    if (response.status === 401 || response.status === 403) {
      sessionStorage.removeItem(RECOVERY_KEY);
      throw new Error(EXPIRED_MESSAGE);
    }
    throw new Error("비밀번호를 바꾸지 못했어요. 다시 시도해주세요.");
  }

  const user: { id?: string } = await response.json();

  sessionStorage.removeItem(RECOVERY_KEY);
  // 비밀번호를 아는 다른 사람이 들어와 있을 수 있으니 모든 기기에서 로그아웃한다.
  await fetch(`${SUPABASE_URL}/auth/v1/logout?scope=global`, {
    method: "POST",
    headers,
  }).catch(() => undefined);
  if (getSession()?.userId === user.id) setSession(null);
};
