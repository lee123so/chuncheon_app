import { timingSafeEqual } from "crypto";

import { NextResponse } from "next/server";

import { getMissingPushEnvList, sendPushToAll } from "@/lib/pushServer";

const ADMIN_SECRET = process.env.PUSH_ADMIN_SECRET ?? "";
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** (선택) 스크립트용 비밀번호. PUSH_ADMIN_SECRET 이 있을 때만 쓴다. */
const isSecretValid = (secret: string) => {
  if (!ADMIN_SECRET || !secret) return false;
  const a = Buffer.from(secret);
  const b = Buffer.from(ADMIN_SECRET);

  return (
    a.length === b.length &&
    timingSafeEqual(new Uint8Array(a), new Uint8Array(b))
  );
};

/** 로그인 토큰으로 Supabase 에 관리자(is_admin)인지 물어본다. */
const isAdminToken = async (authorization: string) => {
  if (
    !authorization.startsWith("Bearer ") ||
    !SUPABASE_URL ||
    !SUPABASE_ANON_KEY
  ) {
    return false;
  }
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/is_admin`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: authorization,
        "Content-Type": "application/json",
      },
      body: "{}",
      cache: "no-store",
    });

    return response.ok && (await response.json()) === true;
  } catch {
    return false;
  }
};

/**
 * 구독한 모든 기기에 알림을 보낸다.
 *
 * POST /api/push/send
 * 인증: 관리자 회원의 로그인 토큰 (Authorization: Bearer <access_token>)
 *       또는 x-push-secret: <PUSH_ADMIN_SECRET> (환경변수를 넣은 경우만)
 * 본문: { "title": "새 공지", "body": "내용", "url": "/home" }
 */
export async function POST(request: Request) {
  const missing = getMissingPushEnvList();

  if (missing.length > 0) {
    return NextResponse.json(
      { error: "푸시 알림 서버 설정이 아직 안 되어 있어요.", missing },
      { status: 503 },
    );
  }

  const isAuthorized =
    isSecretValid(request.headers.get("x-push-secret") ?? "") ||
    (await isAdminToken(request.headers.get("authorization") ?? ""));

  if (!isAuthorized) {
    return NextResponse.json(
      { error: "관리자 계정으로 로그인해야 알림을 보낼 수 있어요." },
      { status: 401 },
    );
  }

  const body = (await request.json().catch(() => null)) as {
    title?: unknown;
    body?: unknown;
    url?: unknown;
  } | null;
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const text = typeof body?.body === "string" ? body.body.trim() : "";
  const url =
    typeof body?.url === "string" && body.url.startsWith("/")
      ? body.url
      : "/home";

  if (!title || title.length > 60 || text.length > 200) {
    return NextResponse.json(
      { error: "제목(60자 이내)과 내용(200자 이내)을 확인해 주세요." },
      { status: 400 },
    );
  }

  try {
    const result = await sendPushToAll({ title, body: text, url });

    return NextResponse.json({ ok: true, ...result });
  } catch {
    return NextResponse.json(
      { error: "알림을 보내지 못했어요." },
      { status: 500 },
    );
  }
}
