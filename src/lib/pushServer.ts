/**
 * 푸시 알림 서버 전용 코드 (API 라우트에서만 import 하세요)
 *
 * 필요한 환경변수 (supabase/README.md 의 "푸시 알림" 참고)
 * - NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT
 * - NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
 * - PUSH_ADMIN_SECRET (알림 보내기 비밀번호)
 */
import webpush from "web-push";

export type PushMessage = {
  title: string;
  body: string;
  /** 알림을 눌렀을 때 열 주소. 예: "/home" */
  url?: string;
  /** 같은 tag 의 알림은 새 알림이 덮어쓴다. */
  tag?: string;
};

export type PushSubscriptionInput = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
};

type SubscriptionRow = {
  endpoint: string;
  p256dh: string;
  auth: string;
};

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY ?? "";
const VAPID_SUBJECT = process.env.VAPID_SUBJECT ?? "";
const TABLE_URL = `${SUPABASE_URL}/rest/v1/push_subscriptions`;

/** 빠진 환경변수 이름 목록. 비어 있으면 준비 완료. */
export const getMissingPushEnvList = () =>
  Object.entries({
    NEXT_PUBLIC_SUPABASE_URL: SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: SERVICE_ROLE_KEY,
    NEXT_PUBLIC_VAPID_PUBLIC_KEY: VAPID_PUBLIC_KEY,
    VAPID_PRIVATE_KEY: VAPID_PRIVATE_KEY,
    VAPID_SUBJECT: VAPID_SUBJECT,
  })
    .filter(([, value]) => !value)
    .map(([name]) => name);

const getHeaders = (extra: Record<string, string> = {}) => ({
  apikey: SERVICE_ROLE_KEY,
  Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
  ...extra,
});

export const isValidSubscription = (
  value: unknown
): value is PushSubscriptionInput => {
  const sub = value as PushSubscriptionInput | null;

  return Boolean(
    sub &&
      typeof sub.endpoint === "string" &&
      sub.endpoint.startsWith("https://") &&
      typeof sub.keys?.p256dh === "string" &&
      typeof sub.keys?.auth === "string"
  );
};

export const saveSubscription = async (
  sub: PushSubscriptionInput,
  userAgent: string
) => {
  const response = await fetch(`${TABLE_URL}?on_conflict=endpoint`, {
    method: "POST",
    headers: getHeaders({
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=minimal",
    }),
    body: JSON.stringify({
      endpoint: sub.endpoint,
      p256dh: sub.keys.p256dh,
      auth: sub.keys.auth,
      user_agent: userAgent.slice(0, 300),
    }),
  });

  if (!response.ok) throw new Error(await response.text());
};

export const deleteSubscription = async (endpoint: string) => {
  const response = await fetch(
    `${TABLE_URL}?endpoint=eq.${encodeURIComponent(endpoint)}`,
    { method: "DELETE", headers: getHeaders() }
  );

  if (!response.ok) throw new Error(await response.text());
};

const fetchSubscriptionList = async (): Promise<SubscriptionRow[]> => {
  const response = await fetch(`${TABLE_URL}?select=endpoint,p256dh,auth`, {
    headers: getHeaders(),
    cache: "no-store",
  });

  if (!response.ok) throw new Error(await response.text());

  return response.json();
};

/**
 * 구독한 모든 기기에 알림을 보낸다.
 * 공지/일정을 저장하는 서버 코드에서 바로 불러 써도 된다.
 */
export const sendPushToAll = async (message: PushMessage) => {
  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

  const subList = await fetchSubscriptionList();
  const payload = JSON.stringify(message);
  let sent = 0;
  let removed = 0;
  let failed = 0;

  await Promise.all(
    subList.map(async (sub) => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          payload,
          { TTL: 60 * 60 * 24 }
        );
        sent += 1;
      } catch (error) {
        const statusCode = (error as { statusCode?: number }).statusCode;

        // 앱을 지웠거나 알림을 끈 기기는 목록에서 뺀다.
        if (statusCode === 404 || statusCode === 410) {
          removed += 1;
          await deleteSubscription(sub.endpoint).catch(() => undefined);
        } else {
          failed += 1;
        }
      }
    })
  );

  return { total: subList.length, sent, removed, failed };
};
