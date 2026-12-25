
const CACHE_NAME = "routine-v4";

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
    if (event.request.method !== "GET") return;

    if (new URL(event.request.url).origin !== self.location.origin) return;

    event.respondWith(
        caches.open(CACHE_NAME).then(async cache => {
            const response = await cache.match(
                event.request,
                { ignoreSearch: true }
            );

            if (response) return response;

            try {
                return await fetch(event.request);
            } catch (error) {
                if (event.request.mode === "navigate") {
                    const fallback = await cache.match("./index.html");
                    if (fallback) return fallback;
                }
                throw error;
            }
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
