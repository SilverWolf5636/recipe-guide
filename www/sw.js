/* Offline helper (service worker) TEMPLATE, from Amber's app sw.js v2.
   The page opens from the saved copy at once (works with no signal), then checks for a newer copy
   in the background and tells the page "update ready". Big helpers in lib/ are saved the first time
   they are used. Everything else: network first, saved copy when offline.
   CHANGE: CACHE name. Bump the number (v1 -> v2) when this file changes OR any file in lib/ changes
   (lib files are kept forever once saved). Both icon files must exist, or the helper never installs. */
const CACHE = 'recipeguide-v1';
const MSG = 'app-update';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())) });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())) });
const ver = r => r && (r.headers.get('etag') || r.headers.get('last-modified'));
const notify = () => self.clients.matchAll().then(cs => cs.forEach(c => c.postMessage(MSG)));
const save = (r, res) => { if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)) } return res };
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;            // other sites: let the browser handle it
  const page = r.mode === 'navigate' || /\/(index\.html)?$/.test(u.pathname);
  if (page) {
    e.respondWith(caches.match('index.html', { ignoreSearch: true }).then(cached => {
      let changed = false;
      const net = fetch(u.href, { cache: 'no-cache' }).then(res => {
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put('index.html', copy)); const a = ver(cached), b = ver(res); if (cached && a && b && a !== b) changed = true }
        return res }).catch(() => null);
      if (cached) { e.waitUntil(net.then(() => changed ? new Promise(ok => setTimeout(ok, 1500)).then(notify) : 0)); return cached }
      return net.then(x => x || new Response('Offline', { status: 503 }))
    }));
    return;
  }
  if (/\/lib\//.test(u.pathname)) { e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => save(r, res)))); return }
  if (/\.json$/.test(u.pathname)) { const k = u.origin + u.pathname;   // robot data: fresh first, ONE saved copy per file (ignore ?t=...)
    e.respondWith(fetch(r).then(res => save(k, res)).catch(() => caches.match(k))); return }
  e.respondWith(fetch(r).then(res => save(r, res)).catch(() => caches.match(r).then(m => m || caches.match('index.html'))));
});
