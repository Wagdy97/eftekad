importScripts('core.js');
var V = 'eftekad-4';
var FILES = ['./', 'index.html', 'core.js', 'app.js', 'xlsx.js', 'map.js', 'map.png', 'style.css', 'ar.woff2', 'lat.woff2', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(V).then(function (c) {
    return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) {
    return Promise.all(k.filter(function (x) { return x !== V && x.indexOf('eftekad-') === 0; }).map(function (x) { return caches.delete(x); }));
  }).then(function () { return self.clients.claim(); }));
});
/* الصفحة بتفتح من الموبايل على طول، والنسخة الجديدة بتتحمل في الخلفية */
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(V).then(function (c) {
    var key = e.request.mode === 'navigate' ? 'index.html' : e.request;
    return c.match(key, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(e.request).then(function (r) { if (r.ok) c.put(key, r.clone()); return r; });
      if (hit) { e.waitUntil(net.catch(function () {})); return hit; }
      return net;
    });
  }));
});
/* أندرويد: لما النت يرجع بيبعت التعديلات حتى لو الصفحة مقفولة */
self.addEventListener('sync', function (e) {
  if (e.tag !== 'eftekad') return;
  e.waitUntil(Core.sync().then(function (r) {
    return self.clients.matchAll().then(function (cs) {
      cs.forEach(function (c) { c.postMessage('synced'); });
      if (!r.ok && (r.err === 'net' || r.err === 'busy')) throw new Error('retry');
      if (r.more) return Core.sync();
    });
  }));
});
