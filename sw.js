
const CACHE_NAME = "routine-v5";

const FILES = [
    "./",
    "./index.html",
    "./manifest.json",
    "./icon.png"
];

self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(FILES))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(
                keys
                    .filter(key =>
                        key.startsWith("routine-") &&
                        key !== CACHE_NAME
                    )
                    .map(key => caches.delete(key))
            ))
            .then(() => self.clients.claim())
    );
});


self.addEventListener("fetch", event => {
    const request = event.request;

    if (request.method !== "GET") return;

    if (new URL(request.url).origin !== self.location.origin) {
        return;
    }

    event.respondWith(
        fetch(request)
            .then(async response => {
                if (response.ok) {
                    const cache = await caches.open(CACHE_NAME);
                    await cache.put(request, response.clone());
                }
                return response;
            })
            .catch(async () => {
                const cached = await caches.match(request, {
                    ignoreSearch: true
                });

                if (cached) return cached;

                if (request.mode === "navigate") {
                    return caches.match("./index.html");
                }

                return Response.error();
            })
    );
});


// プッシュ通知を受信する
self.addEventListener("push", event => {
    let data = {};

    if (event.data) {
        try {
            data = event.data.json();
        } catch {
            data = { body: event.data.text() };
        }
    }

    event.waitUntil(
        self.registration.showNotification(
            data.title || "Routine",
            {
                body: data.body || "ルーティンを確認しましょう。",
                icon: "./icon.png",
                badge: "./icon.png"
            }
        )
    );
});

// 通知をタップしたときにアプリを開く
self.addEventListener("notificationclick", event => {
    event.notification.close();

    event.waitUntil(
        clients.openWindow(self.registration.scope)
    );
});
