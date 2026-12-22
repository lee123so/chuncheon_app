/**
 * 카카오 로그인 API (Supabase Auth 의 Kakao provider)
 *
 * 1. startKakaoLogin() 이 카카오 로그인 화면으로 보낸다.
 * 2. 카카오 → Supabase 를 거쳐 /auth/callback?code=... 으로 돌아온다.
 * 3. finishKakaoLoginApi() 가 code 를 로그인 토큰으로 바꿔 세션을 저장한다.
 *
 * code 를 가로채도 쓸 수 없도록 PKCE 방식을 쓴다. 이 기기에만 있는 verifier 가 있어야 토큰이 나온다.
 * 연결 방법은 supabase/README.md 의 "카카오 로그인 연결하기".
 */

import {
  fetchMyRoleApi,
  fetchSavedProfileApi,
  isMemberConnected,
} from "@/apis/memberApi";
import {
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
  TokenResponse,
  getAuthHeaders,
  setSession,
  toSession,
} from "@/apis/supabaseAuth";

const PENDING_KEY = "chuncheon-kakao-pending";

type KakaoMode = "login" | "link";

type PendingLogin = {
  verifier: string;
  mode: KakaoMode;
  /** 로그인한 뒤 돌아갈 화면 */
  next: string;
};

export type KakaoLoginResult = {
  mode: KakaoMode;
  next: string;
  needsProfile: boolean;
};

/** 같은 사이트 안의 경로만 돌려준다. 아니면 홈. */
export const getSafeNext = (next: string | null | undefined) =>
  next && /^\/(?![/\\])/.test(next) ? next : "/home";

const getBase64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...Array.from(bytes)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

/** verifier 를 만들어 이 기기에 보관하고, 카카오로 보낼 주소의 파라미터를 만든다. */
const createAuthorizeParams = async (mode: KakaoMode, next: string) => {
  const verifier = getBase64Url(crypto.getRandomValues(new Uint8Array(32)));
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(verifier),
  );
  const pending: PendingLogin = { verifier, mode, next: getSafeNext(next) };

  localStorage.setItem(PENDING_KEY, JSON.stringify(pending));

  return new URLSearchParams({
    provider: "kakao",
    redirect_to: `${window.location.origin}/auth/callback`,
    code_challenge: getBase64Url(new Uint8Array(digest)),
    code_challenge_method: "s256",
  });
};

const takePendingLogin = (): PendingLogin | null => {
  try {
    const pending = JSON.parse(localStorage.getItem(PENDING_KEY) ?? "null");

    localStorage.removeItem(PENDING_KEY);

    return pending;
  } catch {
    return null;
  }
};

/** Supabase 에 카카오가 켜져 있는지. 켜지 않았으면 버튼을 '준비 중'으로 둔다. */
export const fetchIsKakaoEnabledApi = async (): Promise<boolean> => {
  if (!isMemberConnected) return false;
  try {
    const response = await fetch(`${SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: SUPABASE_ANON_KEY },
    });

    if (!response.ok) return false;

    return Boolean((await response.json()).external?.kakao);
  } catch {
    return false;
  }
};

export const startKakaoLogin = async (next: string) => {
  const params = await createAuthorizeParams("login", next);

  window.location.assign(`${SUPABASE_URL}/auth/v1/authorize?${params}`);
};

/** 이메일로 가입한 회원이 지금 계정에 카카오를 이어 붙인다. */
export const startKakaoLinkApi = async () => {
  const headers = await getAuthHeaders();
  const params = await createAuthorizeParams("link", "/profile");

  params.set("skip_http_redirect", "true");
  const response = await fetch(
    `${SUPABASE_URL}/auth/v1/user/identities/authorize?${params}`,
    { headers },
  );

  if (!response.ok) throw new Error("카카오톡을 연결하지 못했어요.");

  window.location.assign((await response.json()).url);
};

export const fetchIsKakaoLinkedApi = async (): Promise<boolean> => {
  const response = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: await getAuthHeaders(),
  });

  if (!response.ok) throw new Error("계정 정보를 불러오지 못했어요.");
  const body: { identities?: { provider: string }[] } = await response.json();

  return Boolean(body.identities?.some((item) => item.provider === "kakao"));
};

const getCallbackErrorMessage = (params: URLSearchParams) => {
  const code = params.get("error_code") ?? "";

  if (code === "identity_already_exists") {
    return "이 카카오톡은 이미 다른 계정에 연결되어 있어요. 관리자에게 알려주세요.";
  }
  if (params.get("error") === "access_denied") {
    return "카카오 로그인을 취소했어요.";
  }

  return "카카오 로그인을 하지 못했어요. 잠시 후 다시 시도해주세요.";
};

/** /auth/callback 으로 돌아온 주소를 처리해 로그인을 끝낸다. */
export const finishKakaoLoginApi = async (
  search: string,
  hash: string,
): Promise<KakaoLoginResult> => {
  const pending = takePendingLogin();
  const params = new URLSearchParams(search);
  const hashParams = new URLSearchParams(hash.replace(/^#/, ""));

  if (params.get("error")) throw new Error(getCallbackErrorMessage(params));
  if (hashParams.get("error")) {
    throw new Error(getCallbackErrorMessage(hashParams));
  }

  const code = params.get("code");

  if (!code || !pending) {
    throw new Error("로그인 정보가 만료됐어요. 다시 로그인해주세요.");
  }

  const response = await fetch(
    `${SUPABASE_URL}/auth/v1/token?grant_type=pkce`,
    {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        auth_code: code,
        code_verifier: pending.verifier,
      }),
    },
  );

  if (!response.ok) {
    throw new Error("카카오 로그인을 하지 못했어요. 다시 시도해주세요.");
  }

  const body: TokenResponse = await response.json();
  const [role, profile] = await Promise.all([
    fetchMyRoleApi(body.access_token),
    fetchSavedProfileApi(body),
  ]);
  // 회원가입 양식에서 꼭 받는 전화번호가 없으면 아직 인적사항을 적지 않은 회원이다.
  const needsProfile = Boolean(profile && !profile.phone);

  setSession(
    toSession(body, {
      // 카카오 별명 대신 우리 앱에 저장된 이름을 쓴다.
      name: profile?.name,
      role,
      isAdmin: role === "admin",
      needsProfile,
    }),
  );

  return { mode: pending.mode, next: getSafeNext(pending.next), needsProfile };
};

/**
 * 이메일 회원이 실수로 만든 빈 카카오 계정을 지운다. (supabase/kakao.sql)
 * 지워야 나중에 원래 계정에 카카오를 연결할 수 있다. 실패해도 로그인에는 지장이 없다.
 */
export const discardEmptyKakaoAccountApi = async () => {
  await fetch(`${SUPABASE_URL}/rest/v1/rpc/discard_my_empty_kakao_account`, {
    method: "POST",
    headers: await getAuthHeaders({ "Content-Type": "application/json" }),
    body: "{}",
  }).catch(() => undefined);
};
