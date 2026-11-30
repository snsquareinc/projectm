// Service worker: lets the tracker install to the home screen and open without a connection.
// Online, it always asks the network first, so you still get the latest version.
// Offline, it serves the last copy it saved. Supabase data requests are never cached here;
// the app keeps its own offline copies of project data and queued saves.
const VERSION = 'sn-tracker-v2';
const SHELL = ['./', 'index.html', '../config.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const LIBS = ['https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(VERSION).then(c =>
    Promise.all([...SHELL, ...LIBS].map(u => c.add(u).catch(() => {})))
  ));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) { e.respondWith(networkFirst(req)); return; }
  // The PDF reader and the database library are pinned to exact versions, so cache them once.
  if (url.hostname === 'cdn.jsdelivr.net') e.respondWith(cacheFirst(req));
});

async function networkFirst(req){
  const cache = await caches.open(VERSION);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(req) || (req.mode === 'navigate' ? await cache.match(new URL('index.html', self.registration.scope).href) : null);
    if (hit) return hit;
    throw err;
  }
}

async function cacheFirst(req){
  const cache = await caches.open(VERSION);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
  return res;
}
