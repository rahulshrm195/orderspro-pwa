// ═══════════════════════════════════════════════
//  OrdersPro Service Worker  —  sw.js
//  Version: v1.1.0
//  • Network-first fetch with offline fallback
//  • App shell pre-cached on install
//  • Push notification display + click handler
//  • Version messaging from app
// ═══════════════════════════════════════════════

const CACHE_NAME  = 'orderspro-v1.1.0';
const OFFLINE_URL = './index.html';

const PRECACHE = [
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

// ── SKIP REQUESTS that should never be cached ──
const BYPASS = [
  'firestore.googleapis.com',
  'firebase.googleapis.com',
  'identitytoolkit.googleapis.com',
  'securetoken.googleapis.com',
  'googleapis.com',
  'gstatic.com',
  'firebaseapp.com',
  'firebasestorage.app',
  'cdnjs.cloudflare.com',
  'fonts.googleapis.com',
  'fonts.gstatic.com'
];

// ── INSTALL: pre-cache app shell ──
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(PRECACHE.map(url => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

// ── ACTIVATE: clear old caches ──
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// ── FETCH: network-first, fallback to cache ──
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = event.request.url;
  if (BYPASS.some(b => url.includes(b))) return;

  event.respondWith(
    fetch(event.request)
      .then(response => {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => {
        return caches.match(event.request)
          .then(cached => cached || caches.match(OFFLINE_URL));
      })
  );
});

// ── PUSH: display notification ──
self.addEventListener('push', event => {
  let data = { title: 'OrdersPro', body: 'You have a new update.', tag: 'op-push', url: './' };
  try { Object.assign(data, event.data.json()); } catch {}
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: './icon-192.png',
      badge: './icon-192.png',
      tag: data.tag,
      renotify: true,
      vibrate: [200, 100, 200],
      data: { url: data.url }
    })
  );
});

// ── NOTIFICATION CLICK: open or focus app ──
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = event.notification.data?.url || './';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then(list => {
        for (const client of list) {
          if (client.url.includes(self.location.origin)) return client.focus();
        }
        return clients.openWindow(target);
      })
  );
});

// ── MESSAGE: version check from app ──
self.addEventListener('message', event => {
  if (event.data === 'GET_VERSION') event.source.postMessage({ version: CACHE_NAME });
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});
