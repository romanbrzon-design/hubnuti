// Díky tomuhle aplikace běží i bez signálu. Nejdřív zkusí novou verzi ze sítě, jinak vezme uloženou.
const SKLAD = 'hubnuti-v2';
const SOUBORY = ['./', 'index.html', 'styl.css', 'manifest.webmanifest', 'js/app.js', 'js/vypocty.js', 'js/databaze.js',
  'js/foto.js', 'js/chuze.js', 'js/jidelnicek.js', 'js/fotky.js', 'ikony/ikona-192.png', 'ikony/ikona-180.png', 'ikony/ikona-512.png', 'ikony/ikona-maska-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SKLAD).then((c) => c.addAll(SOUBORY.map((s) => new Request(s, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  // Mažou se jen vlastní staré sklady; na stejné adrese běží i jiné aplikace.
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('hubnuti-') && x !== SKLAD).map((x) => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const sklad = await caches.open(SKLAD);
    const ulozene = () => sklad.match(e.request, { ignoreSearch: true });
    const sit = fetch(e.request, { cache: 'no-cache' }).then((o) => { if (o.ok) sklad.put(e.request, o.clone()); return o; });
    const cekani = new Promise((ok) => setTimeout(ok, 2500)).then(ulozene);
    try { return (await Promise.race([sit, cekani])) || (await sit); }
    catch { return (await ulozene()) || Response.error(); }
  })());
});
