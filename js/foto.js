// Rozpoznání jídla z fotky a čárové kódy. Jen tady aplikace komunikuje s internetem.
import { ZIVINY } from './vypocty.js';

const POKYN = `Na fotce je jídlo, které se chystám sníst. Rozpoznej jednotlivé části (maso, příloha, omáčka, nápoj…) a odhadni jejich hmotnost podle velikosti talíře a příboru. Počítej s českou kuchyní a běžnou restaurační porcí, včetně tuku použitého při přípravě. Názvy piš česky. U každé části uveď hodnoty za CELOU odhadnutou porci, ne na 100 g: kcal, b = bílkoviny g, s = sacharidy g, c = cukry g, vc = z toho přidaný cukr g, t = tuky g, n = nasycené tuky g, v = vláknina g, sul = sůl g. Do pole poznamka napiš jednou krátkou větou, čím si nejsi jistý. Když na fotce jídlo není, vrať prázdný seznam jidla.`;

const TVAR = '{"jidla":[{"nazev":"Kuřecí řízek","gramy":150,"kcal":375,"b":30,"s":21,"c":1,"vc":0,"t":19,"n":3,"v":1,"sul":1.6}],"poznamka":"…"}';

const sPoznamkou = (p) => (p ? `\n\nUpřesnění ode mě: ${p}` : '');
export const textProClaude = (poznamka) =>
  `${POKYN}${sPoznamkou(poznamka)}\n\nOdpověz POUZE tímto JSON, bez dalšího textu, ať to můžu vložit do aplikace:\n${TVAR}`;

// Zmenší fotku na 1024 px, ať se posílá rychle. Zároveň tím zmizí údaje o místě pořízení.
export async function zmensi(soubor, max = 1024) {
  const obr = await createImageBitmap(soubor, { imageOrientation: 'from-image' });
  const m = Math.min(1, max / Math.max(obr.width, obr.height));
  const platno = document.createElement('canvas');
  platno.width = Math.round(obr.width * m);
  platno.height = Math.round(obr.height * m);
  platno.getContext('2d').drawImage(obr, 0, 0, platno.width, platno.height);
  const blob = await new Promise((ok) => platno.toBlob(ok, 'image/jpeg', 0.85));
  return { blob, url: platno.toDataURL('image/jpeg', 0.85) };
}

// Převede odpověď (z adresy i vloženou ručně) na jídla s hodnotami na 100 g.
export function prectiOdpoved(text) {
  const t = String(text);
  const od = t.indexOf('{'), doo = t.lastIndexOf('}');
  if (od < 0 || doo <= od) throw new Error('V textu není odpověď, kterou bych uměl přečíst. Zkopíruj celou odpověď od Claude.');
  let data;
  try { data = JSON.parse(t.slice(od, doo + 1).replace(/[“”„]/g, '"')); }
  catch { throw new Error('Odpověď je neúplná nebo poškozená. Zkopíruj ji prosím znovu celou.'); }
  if (!Array.isArray(data.jidla)) throw new Error('Odpověď neobsahuje seznam jídel.');
  const jidla = data.jidla.slice(0, 20).map((j) => {
    const cis = (x, max) => Math.min(max, Math.max(0, Number(x) || 0));
    const g = cis(j.gramy, 3000);
    const kcal = cis(j.kcal, 6000);
    if (!g || !String(j.nazev || '').trim()) return null;
    const o = { nazev: String(j.nazev).trim().slice(0, 80), g };
    for (const k of ZIVINY) o[k] = (cis(j[k], 6000) / g) * 100;
    // Když kalorie nesedí s živinami o víc než třetinu, věř živinám (kromě alkoholu, kde kalorie bývají vyšší).
    const zeZivin = 4 * o.b + 4 * o.s + 9 * o.t;
    if (!kcal || zeZivin > o.kcal * 1.35) o.kcal = zeZivin;
    return o;
  }).filter(Boolean);
  return { jidla, poznamka: String(data.poznamka || '').slice(0, 300) };
}

// Stránka „Jídlo z fotky“ v Claude (zdroj v claude/fotka.html). Je soukromá, otevře ji jen její majitel.
export const STRANKA = 'https://claude.ai/artifact/Rwj2uWepHsUQXAykKxyRoK';

// Na Androidu by odkaz otevřela aplikace Claude a ta z webové stránky pustí jen galerii, ne foťák.
// Zápis intent:// s balíčkem Chromu ho otevře v Chromu, kde foťák funguje.
export const adresaStranky = (ua = navigator.userAgent) => (/Android/i.test(ua)
  ? `intent://${STRANKA.slice(8)}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(STRANKA)};end` : STRANKA);

// Výsledek, který stránka vrátí v adrese (#jidlo=…). Null, když v adrese nic takového není.
export function zAdresy(hash) {
  const m = /^#jidlo=(.+)$/s.exec(hash || '');
  if (!m) return null;
  let text;
  try { text = decodeURIComponent(m[1]); } catch { text = m[1]; }
  return prectiOdpoved(text);
}

// ---------- čárový kód (databáze Open Food Facts) ----------
export function zProduktu(p, kod) {
  const n = p.nutriments || {};
  // Hotová jídla mívají hodnoty jen „po přípravě“, proto se zkusí i ty.
  const pripona = ['_100g', '_prepared_100g'].find((q) => ['energy-kcal', 'energy'].some((k) => Number.isFinite(Number(n[k + q] ?? NaN))));
  if (!pripona) return null;
  const x = (k) => Math.max(0, Number(n[k + pripona]) || 0);
  const kcal = x('energy-kcal') || x('energy') / 4.184;
  const nazev = [p.product_name_cs || p.product_name, (p.brands || '').split(',')[0]].filter(Boolean).join(', ').slice(0, 80);
  const porceG = Number(p.serving_quantity);
  const cukry = x('sugars');
  return {
    id: 'ean:' + kod, nazev: nazev || 'Výrobek ' + kod, kategorie: 'Moje',
    kcal, b: x('proteins'), s: x('carbohydrates'), c: cukry,
    // Etiketa přidaný cukr nerozlišuje; bez údaje ho nepočítáme a výrobek jde opravit ručně.
    vc: Math.min(cukry, x('added-sugars')),
    t: x('fat'), n: x('saturated-fat'), v: x('fiber'), sul: x('salt'),
    porce: [...(porceG > 0 && porceG < 2000 ? [{ nazev: 'porce', g: porceG }] : []), { nazev: '100 g', g: 100 }],
    znacky: '',
  };
}
export async function podleKodu(kod) {
  let odp;
  try {
    odp = await fetch(`https://world.openfoodfacts.org/api/v2/product/${kod}.json?fields=product_name,product_name_cs,brands,nutriments,serving_quantity`,
      { signal: AbortSignal.timeout(15000) });
  } catch { throw new Error('Nejde se připojit k databázi výrobků.'); }
  if (odp.status === 404) return null;
  if (!odp.ok) throw new Error('Databáze výrobků teď neodpovídá.');
  const d = await odp.json();
  return d.product ? zProduktu(d.product, kod) : null;
}
