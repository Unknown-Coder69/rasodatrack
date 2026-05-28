const CACHE_NAME = 'rasodatrack-v1';
const ASSETS = [
  '/index.html',
  '/manifest.json'
];

// Install — cache core files
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

// Activate — clean old caches
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Fetch — serve from cache, fallback to network
self.addEventListener('fetch', e => {
  e.respondWith(
    caches.match(e.request).then(cached => cached || fetch(e.request))
  );
});

// ── PUSH NOTIFICATIONS ──────────────────────────────────────────
self.addEventListener('push', e => {
  const data = e.data ? e.data.json() : { title: 'RasodaTrack', body: 'Check your kitchen stock!' };
  e.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      vibrate: [200, 100, 200],
      tag: 'rasoda-alert',
      renotify: true,
      actions: [
        { action: 'open', title: '📦 Open App' },
        { action: 'dismiss', title: 'Dismiss' }
      ]
    })
  );
});

// Notification click → open app
self.addEventListener('notificationclick', e => {
  e.notification.close();
  if (e.action === 'open' || !e.action) {
    e.waitUntil(clients.openWindow('/index.html'));
  }
});

// ── DAILY BACKGROUND SYNC ───────────────────────────────────────
self.addEventListener('periodicsync', e => {
  if (e.tag === 'daily-stock-check') {
    e.waitUntil(checkStockLevels());
  }
});

async function checkStockLevels() {
  // Read from localStorage via client message or IndexedDB
  // Simplified: just fire a reminder notification
  const clients_list = await self.clients.matchAll();
  if (clients_list.length === 0) {
    // App is closed — show reminder
    await self.registration.showNotification('🥘 RasodaTrack Daily Check', {
      body: 'Open the app to check your kitchen stock levels.',
      icon: '/icons/icon-192.png',
      tag: 'daily-check'
    });
  }
}
