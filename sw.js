/*
 * Kill-switch service worker.
 * The previous version cached every file cache-first and never updated,
 * so returning visitors kept seeing the old site. Browsers re-fetch sw.js
 * on navigation; this version clears those caches, unregisters itself and
 * reloads open tabs so they load the live site. Safe to delete this file
 * a few months after deploy.
 */
self.addEventListener('install', function () {
    self.skipWaiting();
});

self.addEventListener('activate', function (event) {
    event.waitUntil(
        caches.keys()
            .then(function (keys) { return Promise.all(keys.map(function (k) { return caches.delete(k); })); })
            .then(function () { return self.registration.unregister(); })
            .then(function () { return self.clients.matchAll({ type: 'window' }); })
            .then(function (clients) { clients.forEach(function (c) { c.navigate(c.url); }); })
    );
});
