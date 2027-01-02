// Works offline: every app file is kept on the phone. Bump CACHE with VERSION in js/core.js.
// The other apps here share one domain, so only ever touch caches that start with PREFIX.
const PREFIX = 'skipper-v2-', CACHE = PREFIX + '2027-01-02-2';
const FILES = ['./', 'app.css', 'js/core.js', 'js/places.js', 'js/views.js', 'js/fish.js', 'js/out.js', 'js/pdf.js', 'js/sheets.js', 'js/ahead.js', 'js/people.js', 'js/plan.js', 'js/money.js', 'js/desk.js', 'js/points.js', 'js/stays.js', 'js/add.js', 'js/dining.js', 'js/sync.js', 'js/actions.js', 'js/move.js', 'js/bus.js', 'js/signup.js', 'js/cards.js', 'js/start.js', 'logo.svg', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), root = new URL('./', self.registration.scope);
  if (e.request.method !== 'GET') return;
  if (u.origin !== root.origin || u.searchParams.has('fresh') || !u.pathname.startsWith(root.pathname) || u.pathname.startsWith(root.pathname + 'mockup')) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true });
    if (hit) return hit;
    const r = await fetch(e.request);   // another app on this domain may have cleared our cache: put it back
    if (r.ok) c.put(e.request.mode === 'navigate' ? './' : e.request, r.clone());
    return r;
  }));
});
