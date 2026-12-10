/* App Vendedores — guarda o app no celular para abrir sem internet */
var CACHE = 'appv-casca-v2';
var ARQUIVOS = ['./', 'index.html', 'manifest.json', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ARQUIVOS); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // planilha, mapas, WhatsApp: direto pela internet
  var chave = req.mode === 'navigate' ? 'index.html' : req;
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(chave, { ignoreSearch: true }).then(function (guardado) {
      var daRede = fetch(req).then(function (r) {
        if (r && r.ok) c.put(chave, r.clone());
        return r;
      }).catch(function () { return guardado; });
      return guardado || daRede;
    });
  }));
});
