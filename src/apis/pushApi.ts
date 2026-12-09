/**
 * 푸시 알림 (브라우저 쪽)
 *
 * - 서비스 워커는 next-pwa 가 /sw.js 로 자동 등록한다. 푸시 처리 코드는 worker/index.js.
 * - 아이폰은 iOS 16.4 이상에서, 홈 화면에 추가한 앱으로 열었을 때만 알림을 받을 수 있다.
 */

export const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

export type PushStatus =
  | "unsupported" // 이 브라우저는 푸시를 못 받음
  | "ios-needs-install" // 아이폰인데 홈 화면 앱이 아님
  | "denied" // 사용자가 알림을 차단함
  | "off"
  | "on";

const isIos = () => {
  const ua = window.navigator.userAgent.toLowerCase();

  return (
    /iphone|ipad|ipod/.test(ua) ||
    (ua.includes("macintosh") && navigator.maxTouchPoints > 1)
  );
};

const isStandalone = () =>
  (window.navigator as Navigator & { standalone?: boolean }).standalone ===
    true || window.matchMedia("(display-mode: standalone)").matches;

const isPushSupported = () =>
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window;

/** base64url VAPID 키를 PushManager 가 받는 형태로 바꾼다. */
const getKeyBytes = (base64: string) => {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4))
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const raw = window.atob(padded);
  const bytes = new Uint8Array(raw.length);

  for (let i = 0; i < raw.length; i += 1) bytes[i] = raw.charCodeAt(i);

  return bytes;
};

/**
 * 서비스 워커를 등록하고 준비될 때까지 기다린다.
 * next-pwa 의 자동 등록은 App Router 에서 동작하지 않아서 여기서 직접 등록한다.
 */
const getRegistration = async () => {
  const existing = await navigator.serviceWorker.getRegistration("/");

  if (!existing) await navigator.serviceWorker.register("/sw.js", { scope: "/" });

  const timeout = new Promise<never>((_, reject) =>
    setTimeout(
      () =>
        reject(
          new Error("서비스 워커를 찾지 못했어요. 배포된 앱에서 다시 시도해 주세요."),
        ),
      10000,
    ),
  );

  return Promise.race([navigator.serviceWorker.ready, timeout]);
};

export const getPushStatus = async (): Promise<PushStatus> => {
  if (isIos() && !isStandalone()) return "ios-needs-install";
  if (!isPushSupported()) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  if (Notification.permission !== "granted") return "off";

  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();

  return subscription ? "on" : "off";
};

/** 알림 권한을 묻고, 이 기기를 서버에 구독으로 저장한다. */
export const subscribePushApi = async () => {
  if (!VAPID_PUBLIC_KEY) {
    throw new Error("아직 알림 서버 설정이 안 되어 있어요. 관리자에게 알려 주세요.");
  }

  const permission = await Notification.requestPermission();

  if (permission !== "granted") {
    throw new Error("알림이 허용되지 않았어요. 기기 설정에서 알림을 켜 주세요.");
  }

  const registration = await getRegistration();
  const subscription =
    (await registration.pushManager.getSubscription()) ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: getKeyBytes(VAPID_PUBLIC_KEY),
    }));

  const response = await fetch("/api/push/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(subscription.toJSON()),
  });

  if (!response.ok) {
    await subscription.unsubscribe().catch(() => undefined);
    throw new Error("알림 신청을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.");
  }
};

/** 이 기기의 알림을 끈다. */
export const unsubscribePushApi = async () => {
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();

  if (!subscription) return;

  await fetch("/api/push/subscribe", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ endpoint: subscription.endpoint }),
  }).catch(() => undefined);
  await subscription.unsubscribe();
};

/** 서버를 거치지 않고 이 기기에만 시험 알림을 띄운다. */
export const showTestNotification = async () => {
  if (Notification.permission !== "granted") {
    const permission = await Notification.requestPermission();

    if (permission !== "granted") throw new Error("알림이 허용되지 않았어요.");
  }

  const registration = await getRegistration();

  await registration.showNotification("백향 청년회", {
    body: "알림이 잘 도착했어요! 🙌",
    icon: "/icon512_rounded.png",
    data: { url: "/profile" },
  });
};

/** 관리자 알림 보내기 */
export const sendPushApi = async (
  secret: string,
  message: { title: string; body: string; url?: string }
) => {
  const response = await fetch("/api/push/send", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-push-secret": secret },
    body: JSON.stringify(message),
  });
  const result = await response.json().catch(() => ({}));

  if (!response.ok) throw new Error(result.error ?? "알림을 보내지 못했어요.");

  return result as { total: number; sent: number; removed: number; failed: number };
};
