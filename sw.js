
const CACHE_NAME = "routine-v2";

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
