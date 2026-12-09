import { NextResponse } from "next/server";

import {
  deleteSubscription,
  getMissingPushEnvList,
  isValidSubscription,
  saveSubscription,
} from "@/lib/pushServer";

const notReady = () =>
  NextResponse.json(
    { error: "푸시 알림 서버 설정이 아직 안 되어 있어요." },
    { status: 503 },
  );

/** 이 기기의 구독 정보를 저장한다. */
export async function POST(request: Request) {
  if (getMissingPushEnvList().length > 0) return notReady();

  const body = await request.json().catch(() => null);

  if (!isValidSubscription(body)) {
    return NextResponse.json(
      { error: "잘못된 구독 정보예요." },
      { status: 400 },
    );
  }

  try {
    await saveSubscription(body, request.headers.get("user-agent") ?? "");
  } catch {
    return NextResponse.json(
      { error: "구독을 저장하지 못했어요." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}

/** 이 기기의 구독을 지운다. */
export async function DELETE(request: Request) {
  if (getMissingPushEnvList().length > 0) return notReady();

  const body = await request.json().catch(() => null);
  const endpoint = (body as { endpoint?: unknown } | null)?.endpoint;

  if (typeof endpoint !== "string" || !endpoint) {
    return NextResponse.json(
      { error: "endpoint 가 필요해요." },
      { status: 400 },
    );
  }

  try {
    await deleteSubscription(endpoint);
  } catch {
    return NextResponse.json(
      { error: "구독을 지우지 못했어요." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}
