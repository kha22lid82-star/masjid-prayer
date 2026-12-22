const CACHE = 'masjid-multi-v1';
const FILES = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES).catch(()=>{})));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const req = e.request;
  // طلبات مزامنة الوقت (HEAD ?clk=) وأي طلب غير GET تذهب للشبكة مباشرة دون كاش
  if(req.method !== 'GET' || req.url.indexOf('clk=') !== -1) return;
  e.respondWith(
    caches.open(CACHE).then(async cache => {
      const cached = await cache.match(req);
      const networkFetch = fetch(req).then(res => {
        if(res && res.status === 200) cache.put(req, res.clone());
        return res;
      }).catch(() => null);
      if(cached){ networkFetch; return cached; }
      const fresh = await networkFetch;
      return fresh || new Response('Offline', {status: 503});
    })
  );
});
