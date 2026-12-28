const CACHE_NAME = 'pulse-sync-v7';
const ASSETS_TO_CACHE = [
    './',
    './index.html',
    './manifest.json',
    './pulse.svg',
    './css/styles.css',
    './dist/app.js',
    './dist/studio.js',
    './dist/phone-haptics.js',
    './dist/production-tools.js',
    './dist/lib/mapper/index.js',
    './dist/lib/safety/index.js',
    './dist/lib/sync/index.js',
    './dist/lib/sync/clock.js',
    './dist/lib/testing/index.js',
    './dist/lib/transport/index.js',
    './dist/lib/transport/worker.js',
    './dist/lib/transport/audio.js'
];

// Install Event - Pre-cache core shell
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(ASSETS_TO_CACHE);
        })
    );
    self.skipWaiting();
});

// Activate Event - Clear old caches
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) => {
            return Promise.all(
                keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
            );
        })
    );
    self.clients.claim();
});

// Fetch Event - Network-First Strategy with Offline Cache Fallback
self.addEventListener('fetch', (event) => {
    event.respondWith(
        fetch(event.request).catch(() => caches.match(event.request))
    );
});
