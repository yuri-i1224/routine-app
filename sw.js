
// =========================
// キャッシュ設定
// =========================

const CACHE_NAME = "routine-v6";

const APP_FILES = [
    "./",
    "./index.html",
    "./style.css",
    "./app.js",
    "./manifest.json",
    "./icon.png"
];


// =========================
// インストール
// =========================

self.addEventListener("install", event => {

    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                return cache.addAll(APP_FILES);
            })
            .then(() => self.skipWaiting())
    );
});


// =========================
// 古いキャッシュの削除
// =========================

self.addEventListener("activate", event => {

    event.waitUntil(
        caches.keys()
            .then(keys => {

                return Promise.all(
                    keys
                        .filter(key =>
                            key.startsWith("routine-") &&
                            key !== CACHE_NAME
                        )
                        .map(key => caches.delete(key))
                );

            })
            .then(() => self.clients.claim())
    );
});


// =========================
// オフライン対応
// =========================

self.addEventListener("fetch", event => {

    const request = event.request;

    // GET以外は対象外
    if (request.method !== "GET") return;

    // 外部サーバーへの通信は対象外
    const url = new URL(request.url);

    if (url.origin !== self.location.origin) {
        return;
    }

    event.respondWith(

        fetch(request)

            .then(async response => {

                if (response.ok) {

                    const cache = await caches.open(
                        CACHE_NAME
                    );

                    await cache.put(
                        request,
                        response.clone()
                    );
                }

                return response;
            })

            .catch(async () => {

                const cache = await caches.open(
                    CACHE_NAME
                );

                const cached = await cache.match(
                    request,
                    { ignoreSearch: true }
                );

                if (cached) return cached;

                if (request.mode === "navigate") {

                    const fallback = await cache.match(
                        "./index.html"
                    );

                    if (fallback) return fallback;
                }

                return Response.error();
            })
    );
});


// =========================
// プッシュ通知の受信
// =========================

self.addEventListener("push", event => {

    let data = {};

    if (event.data) {

        try {
            data = event.data.json();

        } catch {
            data = {
                body: event.data.text()
            };
        }
    }

    event.waitUntil(

        self.registration.showNotification(

            data.title || "Routine",

            {
                body: data.body ||
                    "ルーティンを確認しましょう。",

                icon: "./icon.png",
                badge: "./icon.png"
            }
        )
    );
});


// =========================
// 通知をタップした時の処理
// =========================

self.addEventListener(
    "notificationclick", event => {

        event.notification.close();

        event.waitUntil(

            self.clients.matchAll({
                type: "window",
                includeUncontrolled: true
            })

            .then(clients => {

                for (const client of clients) {

                    if (
                        client.url.startsWith(
                            self.registration.scope
                        ) &&
                        "focus" in client
                    ) {
                        return client.focus();
                    }
                }

                return self.clients.openWindow(
                    self.registration.scope
                );
            })
        );
    }
);
