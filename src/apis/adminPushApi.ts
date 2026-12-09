/**
 * 관리자 화면에서 푸시 알림 보내기.
 *
 * /api/push/send 서버 라우트에 로그인 토큰을 같이 보내면,
 * 서버가 Supabase 에 그 회원이 관리자(is_admin)인지 확인한 뒤에 보낸다.
 */

import { getAuthHeaders } from "@/apis/supabaseAuth";

export type PushMessage = {
  title: string;
  body: string;
  /** 알림을 누르면 열 앱 안의 경로 (예: /notice) */
  url: string;
};

export type PushSendResult = {
  total: number;
  sent: number;
  removed: number;
  failed: number;
};

export const PUSH_TITLE_MAX_LENGTH = 60;
export const PUSH_BODY_MAX_LENGTH = 200;

export const sendAdminPushApi = async (
  message: PushMessage,
): Promise<PushSendResult> => {
  const { Authorization } = await getAuthHeaders();
  const response = await fetch("/api/push/send", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization },
    body: JSON.stringify(message),
  });
  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    const missing: string[] = body.missing ?? [];

    throw new Error(
      missing.length
        ? `푸시 알림 서버 설정이 아직 안 되어 있어요. (Vercel 환경변수: ${missing.join(", ")})`
        : String(body.error ?? "알림을 보내지 못했어요."),
    );
  }

  return body as PushSendResult;
};

/** 공지 제목처럼 긴 글을 알림 길이에 맞게 자른다. */
export const clip = (text: string, max: number) =>
  text.length > max ? `${text.slice(0, max - 1)}…` : text;
