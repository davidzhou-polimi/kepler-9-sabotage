const CACHE = 'nova-v84';
const TIMEOUT_MS = 2500;
const SHELL = [
  './', './index.html', './css/style.css', './css/console.css', './fonts/fonts.css',
  './js/app.js', './js/ui.js', './js/console.js', './js/generator.js', './js/shapes.js', './js/texts.js', './js/portraits.js',
  './js/fonts.js', './js/typing.js', './js/winfx.js', './js/history.js',
  './img/crew/hana.png', './img/crew/doyun.png', './img/crew/mira.png', './img/crew/echo.png',
  './fonts/IBMPlexMono-400.woff2', './fonts/IBMPlexMono-500.woff2', './fonts/IBMPlexMono-600.woff2',
  './fonts/IBMPlexSans-400.woff2', './fonts/IBMPlexSans-400i.woff2', './fonts/IBMPlexSans-500.woff2', './fonts/IBMPlexSans-600.woff2',
  './fonts/Jersey10-400.woff2', './fonts/PixelifySans-400.woff2', './fonts/PixelifySans-700.woff2',
  './fonts/PressStart2P-400.woff2', './fonts/Silkscreen-400.woff2', './fonts/Silkscreen-700.woff2',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const fresh = req.mode === 'navigate' ? new Request(req.url, { cache: 'no-cache' }) : new Request(req, { cache: 'no-cache' });
    const network = fetch(fresh).then((res) => {
      if (res.ok) cache.put(req, res.clone());
      return res;
    });
    network.catch(() => {});
    const timeout = new Promise((resolve) => setTimeout(resolve, TIMEOUT_MS, null));
    try {
      const res = await Promise.race([network, timeout]);
      if (res) return res;
    } catch {   }
    const cached = await cache.match(req, { ignoreSearch: true });
    return cached || network;
  })());
});
