// Procházka: čas podle uložené značky začátku (přežije zhasnutí i zavření aplikace), rychlost z polohy.
// Prohlížeč při zhasnutém displeji polohu nedává. Rychlost se proto bere jen ze změřené části a platí pro celý čas.
const KLIC = 'hubnuti.prochazka';
const MEZERA = 60000;      // delší výpadek polohy se nepočítá do vzdálenosti ani do měřeného času
const NEJVIC_MS = 5;       // rychlejší přesun (18 km/h) je skok polohy nebo jízda

export function vzdalenost(a, b) {
  const r = Math.PI / 180, x = (b.lon - a.lon) * r * Math.cos(((a.lat + b.lat) / 2) * r), y = (b.lat - a.lat) * r;
  return Math.hypot(x, y) * 6371000;
}
// Přidá jedno určení polohy. Drží si jen poslední bod, celá trasa se nikam neukládá.
export function pridejPolohu(p, bod) {
  if (!(bod.acc <= 40) || (p.fix && bod.t <= p.fix)) return p;
  if (!p.kotva || bod.t - p.fix > MEZERA) return { ...p, kotva: bod, fix: bod.t };
  const n = { ...p, s: p.s + (bod.t - p.fix) / 1000, fix: bod.t };
  const d = vzdalenost(p.kotva, bod);
  if (d < Math.max(10, bod.acc)) return n;       // stání a chvění polohy
  if (d / ((bod.t - p.kotva.t) / 1000) > NEJVIC_MS) return { ...n, kotva: bod };
  return { ...n, m: p.m + d, kotva: bod };
}
// Průměrná rychlost včetně zastávek; null, když je změřeno málo.
export const rychlost = (p) => (p.s >= 120 && p.m >= 80 ? (p.m / p.s) * 3.6 : null);
export const minuty = (p, ted = Date.now()) => Math.max(0, (ted - p.od) / 60000);

export function nacti() {
  try {
    const p = JSON.parse(localStorage.getItem(KLIC));
    return p && p.od > 0 && p.od <= Date.now() ? p : null;
  } catch { return null; }
}
const uloz = (p) => { try { localStorage.setItem(KLIC, JSON.stringify(p)); } catch { /* měří se dál v paměti */ } };

let stav = null, sledovani = null, pri = () => {};
export let chybaPolohy = '';
export const bezi = () => stav;
export function sleduj(zmena) {
  if (zmena) pri = zmena;
  stav ||= nacti();
  if (!stav || sledovani !== null || !navigator.geolocation) return;
  sledovani = navigator.geolocation.watchPosition((g) => {
    if (!stav) return;
    chybaPolohy = '';
    stav = pridejPolohu(stav, { lat: g.coords.latitude, lon: g.coords.longitude, acc: g.coords.accuracy, t: g.timestamp });
    uloz(stav); pri();
  }, (e) => { chybaPolohy = e.code === 1 ? 'Poloha není povolená, měřím jen čas.' : 'Hledám polohu…'; pri(); },
  { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 });
}
export function zacni(zmena) { stav = { od: Date.now(), m: 0, s: 0 }; uloz(stav); chybaPolohy = ''; sleduj(zmena); }
export function skonci() {
  if (sledovani !== null) navigator.geolocation.clearWatch(sledovani);
  sledovani = null; stav = null; localStorage.removeItem(KLIC);
}

// Kapesní režim: černá obrazovka, která nezhasne a nereaguje na dotyk v kapse. Zruší ji podržení prstu.
export function doKapsy() {
  if (document.querySelector('#kapsa')) return;
  const el = document.createElement('div');
  el.id = 'kapsa'; el.innerHTML = '<p>Měřím procházku. Displej nezhasínej.<br>Zpátky: podrž prst 2 sekundy.</p>';
  let zamek = null, casovac = null;
  const zamkni = async () => { try { if (!document.hidden) zamek = await navigator.wakeLock.request('screen'); } catch { el.firstChild.textContent = 'Displej se tu nedá udržet zapnutý. Čas ale běží dál.'; } };
  const pusti = () => {
    document.removeEventListener('visibilitychange', zamkni); zamek?.release().catch(() => {});
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    el.remove();
  };
  el.addEventListener('pointerdown', () => { clearTimeout(casovac); casovac = setTimeout(pusti, 2000); });
  for (const u of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(u, () => clearTimeout(casovac));
  for (const u of ['click', 'touchmove', 'contextmenu']) el.addEventListener(u, (e) => { e.preventDefault(); e.stopPropagation(); }, { passive: false });
  document.body.append(el);
  document.documentElement.requestFullscreen?.().catch(() => {});
  document.addEventListener('visibilitychange', zamkni); zamkni();
}
