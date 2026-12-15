const CACHE_NAME = 'my-job-solution-offline-v1';
self.addEventListener('install', event => {
  self.skipWaiting();
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'CACHE_PAGE' && event.data.url) {
    event.waitUntil((async () => {
      const cache = await caches.open(CACHE_NAME);
      try { await cache.add(event.data.url); } catch (e) {}
    })());
  }
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(req);
      if (response && (response.ok || response.type === 'opaque')) {
        try { await cache.put(req, response.clone()); } catch (e) {}
      }
      return response;
    } catch (e) {
      const cached = await cache.match(req);
      if (cached) return cached;
      if (req.mode === 'navigate') {
        const all = await cache.keys();
        const page = all.find(k => k.url.includes('.html'));
        if (page) return cache.match(page);
      }
      return new Response('Offline: এই রিসোর্সটি আগে ক্যাশ করা হয়নি।', {status: 503, headers: {'Content-Type':'text/plain; charset=utf-8'}});
    }
  })());
});
