// Garde l'application sur le téléphone. Aucune donnée personnelle ne passe par ici.
const CACHE = 'cap-f262c56d2dc0', TOOLS = 'cap-outils-d203dec0', FILES = ["./","boot.js","app.4e7f9a06f156.js","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png","favicon.png"];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('cap-') && x !== CACHE && x !== TOOLS).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // Outils de lecture : gardés après leur première utilisation, puis disponibles hors connexion.
  if (u.pathname.includes('/outils/')) {
    e.respondWith(caches.open(TOOLS).then((c) => c.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request).then((n) => { if (n.ok) e.waitUntil(c.put(e.request, n.clone()).catch(() => {})); return n; }))));
    return;
  }
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
