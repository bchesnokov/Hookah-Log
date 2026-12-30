const CACHE_NAME = 'hookah-diary-v63';
const ASSETS = [
    './',
    './index.html',
    './style.css',
    './ui.js',
    './catalog.js',
    './storage.js',
    './tab-constructor.js',
    './tab-journal.js',
    './tab-inventory.js',
    './tab-garage.js',
    './app.js',
    './manifest.json',
    './icon-512.png',
	'./share.js',
	'./tab-venue.js', 
	'./settings.js',
	'./qrcode.min.js',
	'./venue-api.js',
	'./tab-warehouse.js',
	'./cloud.js',
	'./qr-guest.js',
	'./tab-friends.js',
	'./privacy.html',
	'./snow.js',
	'./timer.js',
	'./achievements.js',
	'./guide.js'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
    );
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
        )
    );
    self.clients.claim();
});

self.addEventListener('fetch', (event) => {
    if (!event.request.url.startsWith(self.location.origin)) {
        return;
    }

    event.respondWith(
        caches.match(event.request).then((cached) => {
            return cached || fetch(event.request).catch(() => caches.match('./index.html'));
        })
    );
});
