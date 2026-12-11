/* App Vendedores — guarda o app no celular para abrir sem internet (v6) */
var CACHE = 'appv-casca-v6';
var ARQUIVOS = ['./', 'index.html', 'manifest.json', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ARQUIVOS.map(function (u) { return new Request(u, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function ehInicio(url) {
  var p = url.pathname;
  return /\/$/.test(p) || /\/index\.html$/.test(p);
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // planilha, mapas, WhatsApp: direto pela internet

  if (req.mode === 'navigate') {
    if (!ehInicio(url)) return; // outras páginas (ex.: teste) vão direto pela internet
    // tela inicial: tenta a internet por até 5 s; sem sinal, abre a guardada
    e.respondWith(caches.open(CACHE).then(function (c) {
      var rede = fetch(url.href, { cache: 'no-cache', credentials: 'same-origin' }).then(function (r) { if (r && r.ok) c.put('index.html', r.clone()); return r; });
      var espera = new Promise(function (ok) { setTimeout(ok, 5000); }).then(function () { return c.match('index.html'); });
      return Promise.race([rede.catch(function () { return c.match('index.html'); }), espera.then(function (g) { return g || rede; })]);
    }));
    return;
  }

  if (ARQUIVOS.indexOf(url.pathname.split('/').pop()) < 0) return;
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(function (g) { return g || fetch(req); }));
});
