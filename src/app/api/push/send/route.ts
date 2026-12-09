import { timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";

import { getMissingPushEnvList, sendPushToAll } from "@/lib/pushServer";

const ADMIN_SECRET = process.env.PUSH_ADMIN_SECRET ?? "";

const isAuthorized = (secret: string) => {
  if (!ADMIN_SECRET) return false;
  const a = Buffer.from(secret);
  const b = Buffer.from(ADMIN_SECRET);

  return a.length === b.length && timingSafeEqual(new Uint8Array(a), new Uint8Array(b));
};

/**
 * 구독한 모든 기기에 알림을 보낸다.
 *
 * POST /api/push/send
 * 헤더: x-push-secret: <PUSH_ADMIN_SECRET>
 * 본문: { "title": "새 공지", "body": "내용", "url": "/home" }
 */
export async function POST(request: Request) {
  const missing = getMissingPushEnvList();

  if (!ADMIN_SECRET) missing.push("PUSH_ADMIN_SECRET");
  if (missing.length > 0) {
    return NextResponse.json(
      { error: "푸시 알림 서버 설정이 아직 안 되어 있어요.", missing },
      { status: 503 }
    );
  }

  if (!isAuthorized(request.headers.get("x-push-secret") ?? "")) {
    return NextResponse.json({ error: "비밀번호가 맞지 않아요." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    title?: unknown;
    body?: unknown;
    url?: unknown;
  } | null;
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const text = typeof body?.body === "string" ? body.body.trim() : "";
  const url =
    typeof body?.url === "string" && body.url.startsWith("/") ? body.url : "/home";

  if (!title || title.length > 60 || text.length > 200) {
    return NextResponse.json(
      { error: "제목(60자 이내)과 내용(200자 이내)을 확인해 주세요." },
      { status: 400 }
    );
  }

  try {
    const result = await sendPushToAll({ title, body: text, url });

    return NextResponse.json({ ok: true, ...result });
  } catch {
    return NextResponse.json({ error: "알림을 보내지 못했어요." }, { status: 500 });
  }
}
