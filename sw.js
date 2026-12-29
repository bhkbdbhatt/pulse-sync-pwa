const CACHE_NAME = 'spanda-v12-commercial';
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
    './dist/sound-studio.js',
    './dist/spanda.js',
    './dist/spanda-i18n.js',
    './dist/nada.js',
    './dist/sparsha.js',
    './dist/shvasa.js',
    './dist/jnana.js',
    './dist/sakshi.js',
    './dist/mauna.js',
    './dist/personalization.js',
    './dist/commercial.js',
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
    const request = event.request;
    if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
    event.respondWith(fetch(request).catch(async () => {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(request);
        if (cached) return cached;
        if (request.mode === 'navigate') {
            const shell = await cache.match('./index.html');
            if (shell) return shell;
        }
        return new Response('Offline resource unavailable', {status:503,headers:{'Content-Type':'text/plain'}});
    }));
});
