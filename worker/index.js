/* eslint-disable no-restricted-globals */
// next-pwa 가 이 파일을 서비스 워커(sw.js)에 함께 넣어 준다.
// 서버에서 보낸 푸시를 받아 알림으로 띄우고, 알림을 누르면 해당 화면을 연다.

self.addEventListener("push", (event) => {
  let data = {};

  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }

  const title = data.title || "백향 청년회";
  const options = {
    body: data.body || "",
    icon: "/icon512_rounded.png",
    badge: "/icon512_maskable.png",
    tag: data.tag || undefined,
    data: { url: data.url || "/home" },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const url = new URL(
    (event.notification.data && event.notification.data.url) || "/home",
    self.location.origin
  ).href;

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if ("focus" in client) {
            if ("navigate" in client) client.navigate(url);

            return client.focus();
          }
        }

        return self.clients.openWindow(url);
      })
  );
});
