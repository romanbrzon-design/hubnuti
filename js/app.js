import * as V from './vypocty.js';
import { JIDLA, KATEGORIE, SUROVINY, hledej, bezDiakritiky } from './databaze.js';
import * as J from './jidelnicek.js';
import * as FP from './fotky.js';
import * as F from './foto.js';
import * as CH from './chuze.js';

// ---------- pomůcky ----------
class Html { constructor(t) { this.t = t; } toString() { return this.t; } }
const esc = (x) => String(x).replace(/[&<>"']/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
const vloz = (x) => (x instanceof Html ? x.t : Array.isArray(x) ? x.map(vloz).join('') : x === null || x === undefined || x === false ? '' : esc(x));
// Vše vkládané do stránky se automaticky ošetří; bez úprav projde jen další html``.
const html = (s, ...h) => new Html(s.reduce((a, t, i) => a + vloz(h[i - 1]) + t));
const $ = (s, kde = document) => kde.querySelector(s);
const cislo = (x) => { const n = parseFloat(String(x ?? '').replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
const f0 = (x) => Math.round(x).toLocaleString('cs-CZ');
const f1 = (x) => (Math.round(x * 10) / 10).toLocaleString('cs-CZ');
const naInput = (x) => (x === null || x === undefined ? '' : String(Math.round(x * 100) / 100).replace('.', ','));
const datumCesky = (d, sRokem) => new Date(d + 'T12:00').toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric', ...(sRokem && { year: 'numeric' }) });
const denCesky = (d) => (d === dnes() ? 'Dnes' : d === V.posunDen(dnes(), -1) ? 'Včera'
  : new Date(d + 'T12:00').toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'numeric' }));
const dnes = () => V.denText();
const hodina = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
const chodNazev = (id) => V.CHODY.find((c) => c.id === id)?.nazev || '';

const ikona = {
  dnes: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/>',
  prehled: '<path d="M5 20v-7M12 20V5M19 20v-10"/>',
  vaha: '<rect x="3.5" y="4" width="17" height="16" rx="4"/><path d="M8 9.5a5.5 5.5 0 0 1 8 0M12 11.5l1.8-3"/>',
  profil: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20c.8-4 3.7-6 7.5-6s6.7 2 7.5 6"/>',
  foto: '<path d="M4 8h3.500l1.5-2.500h6L16.5 8H20a1 1 0 0 1 1 1v9.500a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
  kod: '<path d="M4 6v12M8 6v12M11 6v12M15 6v12M17.5 6v12M20.5 6v12"/>',
  vlastni: '<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>',
  recept: '<path d="M4 11h16v3a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6zM8 7c0-2 2-2 2-4M13 7c0-2 2-2 2-4"/>',
  sestava: '<rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="M8 12l3 3 5-6"/>',
  rychle: '<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>',
  zpet: '<path d="M15 5l-7 7 7 7"/>', dal: '<path d="M9 5l7 7-7 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
};
const ik = (n) => new Html(`<svg viewBox="0 0 24 24" aria-hidden="true">${ikona[n]}</svg>`);

// ---------- uložená data (jen v tomto telefonu) ----------
const KLIC = 'hubnuti.data', KLIC_FOTO = 'hubnuti.fotka';
const prazdna = () => ({ verze: 1, profil: null, cil: null, vahy: [], dny: {}, moje: [], oblibene: [], korekce: 1, nast: { foto: true, vyrovnat: true },
  sestavy: [], pas: [], plan: null, nechci: [] });
let data = nacti();
function nacti() {
  try {
    const d = JSON.parse(localStorage.getItem(KLIC));
    return d ? { ...prazdna(), ...d, nast: { ...prazdna().nast, ...d.nast } } : prazdna();
  } catch { return prazdna(); }
}
function uloz() {
  const d = data.dny[dnes()];
  if (d && data.profil) d.cil = cileDne(dnes(), true);
  try { localStorage.setItem(KLIC, JSON.stringify(data)); }
  catch { hlaska('Nejde uložit, v telefonu došlo místo.'); }
}
const den = (d) => data.dny[d] || { j: [], voda: 0, pohyb: [] };
function denKZapisu(d) { return (data.dny[d] ||= { j: [], voda: 0, pohyb: [] }); }

const kg = () => V.aktualniVaha(data.vahy);
const planTed = (cil = data.cil) => V.plan(data.profil, cil, kg(), V.posledniTuk(data.vahy), dnes(), data.korekce);
// Cíle dne bez pohybu navíc. U minulých dnů platí, co platilo tehdy.
function cileDne(d, znovu) {
  if (d < dnes() && !znovu && data.dny[d]?.cil) return data.dny[d].cil;
  const p = planTed(), v = d === dnes() ? vyrovnaniDnes(p).kcal : 0;
  const c = V.ziviny(data.profil, kg(), p.kcal - v);
  return v ? { ...c, vyr: v } : c;
}
const vyrovnaniDnes = (p = planTed()) => (data.nast.vyrovnat ? V.vyrovnani(data.dny, dnes(), p, data.profil) : { kcal: 0 });
function cileSPohybem(d) {
  const c = cileDne(d), b = V.bonusZaPohyb(den(d).pohyb);
  return { ...c, kcal: c.kcal + b, s: c.s + Math.round(b / 4) };
}
const vypito = (x) => (x.voda || 0) + x.j.reduce((a, p) => a + (p.piti || 0), 0);
const vsechnaJidla = () => [...data.moje, ...JIDLA];
const najdi = (id) => data.moje.find((j) => j.id === id) || JIDLA.find((j) => j.id === id);

// ---------- obrazovky a listy ----------
let zalozka = 'dnes', datum = dnes(), rozsahVahy = 90, michani = 0, instalace = null;
const listy = [];

function kresli() {
  const o = $('#obrazovka');
  $('#nav').hidden = !data.profil;
  if (!data.profil) o.innerHTML = uvod().t;
  else {
    o.innerHTML = { dnes: obrDnes, prehled: obrPrehled, vaha: obrVaha, profil: obrProfil }[zalozka]().t;
    $('#nav').innerHTML = [['dnes', 'Dnes'], ['prehled', 'Přehled'], ['vaha', 'Váha'], ['profil', 'Profil']]
      .map(([id, n]) => html`<button data-a="zalozka" data-x="${id}" ${new Html(id === zalozka ? 'aria-current="page"' : '')}>${ik(id)}${n}</button>`.t).join('');
  }
  zapojGrafy(o);
}
function kresliList(nechPosun) {
  const l = $('#list'), v = listy[listy.length - 1];
  const posun = l.scrollTop;
  l.hidden = !v;
  document.body.style.overflow = v ? 'hidden' : '';
  if (!v) { l.innerHTML = ''; return; }
  const r = v.pohled(v.s);
  l.innerHTML = html`<div class="obsah"><div class="zahlavi"><button class="kulate" data-a="zpet" aria-label="Zpět">${ik('zpet')}</button><h1>${r.nadpis}</h1>${r.vpravo}</div>${r.telo}</div>`.t;
  l.scrollTop = nechPosun ? posun : 0;
  r.po?.(l);
}
function otevri(pohled, s = {}) {
  listy.push({ pohled, s });
  history.pushState({ h: listy.length }, '');
  kresliList();
}
const zpet = (n = 1) => { if (listy.length) history.go(-Math.min(n, listy.length)); };
addEventListener('popstate', (e) => {
  const h = Math.min(e.state?.h || 0, listy.length);
  while (listy.length > h) listy.pop().s.uklid?.();
  kresliList(); kresli();
});
let casHlasky;
let poHlasce = null;
// Hláška může mít jedno tlačítko, třeba Vrátit.
function hlaska(t, tlacitko, fn) {
  const h = $('#hlaska');
  h.innerHTML = html`${t}${tlacitko && html` <button data-a="hlaskaTl">${tlacitko}</button>`}`.t;
  poHlasce = fn; h.classList.add('je');
  clearTimeout(casHlasky); casHlasky = setTimeout(() => h.classList.remove('je'), tlacitko ? 6000 : 2600);
}
const stavListu = () => listy[listy.length - 1]?.s;

// ---------- úvod a formulář profilu ----------
const volba = (jm, hod, nazev, popis, vybr) => html`<label><input type="radio" name="${jm}" value="${hod}" required ${new Html(vybr ? 'checked' : '')}><span>${nazev}${popis && html`<small>${popis}</small>`}</span></label>`;
const pole = (jm, popisek, hod, dalsi = '', napoveda = '') => html`<label class="pole">${popisek}${napoveda && html`<small>${napoveda}</small>`}<input name="${jm}" value="${hod ?? ''}" inputmode="decimal" autocomplete="off" ${new Html(dalsi)}></label>`;

function castiProfilu(p = {}) {
  return html`
  <section class="karta"><h2>Kdo jsi</h2>
    <label class="pole">Jméno<input name="jmeno" value="${p.jmeno || ''}" autocomplete="given-name" maxlength="40"></label>
    <div class="volby vedle">${volba('pohlavi', 'm', 'Muž', '', p.pohlavi === 'm')}${volba('pohlavi', 'z', 'Žena', '', p.pohlavi === 'z')}</div>
    <div class="dva">${pole('rok', 'Rok narození', p.rok, 'required maxlength="4" placeholder="např. 1985"')}${pole('vyska', 'Výška (cm)', p.vyska, 'required placeholder="např. 178"')}</div>
    <label class="zaskrt"><input type="checkbox" name="tehotenstvi" ${new Html(p.tehotenstvi ? 'checked' : '')}><span>Jsem těhotná nebo kojím</span></label>
  </section>
  <section class="karta"><h2>Jakou máš práci</h2>
    <div class="volby">${Object.entries(V.PRACE).map(([k, x]) => volba('prace', k, x.nazev, x.popis, p.prace === k))}</div>
  </section>
  <section class="karta"><h2>Sport za běžný týden</h2>
    <p><small>Kolik hodin týdně. Když nesportuješ, nech prázdné.</small></p>
    ${Object.entries(V.SPORT).map(([k, x]) => pole('sport_' + k, x.nazev + ' (h týdně)', p.sport?.[k] || '', 'placeholder="0"', x.popis))}
  </section>`;
}
const DOBY = [[1, '1 měsíc'], [2, '2 měsíce'], [3, '3 měsíce'], [4, '4 měsíce'], [6, 'půl roku'], [9, '9 měsíců'], [12, '1 rok'], [18, 'rok a půl'], [24, '2 roky']];
const poleCile = (kolik = '', mesicu = 6) => html`<div class="dva">${pole('kolik', 'Chci zhubnout (kg)', kolik, 'placeholder="např. 5"')}
  <label class="pole">Za jak dlouho<select name="mesicu">${DOBY.map(([m, n]) => html`<option value="${m}" ${new Html(m === mesicu ? 'selected' : '')}>${n}</option>`)}</select></label></div>`;
const poleVahy = (z = {}) => html`<div class="dva">
  ${pole('tuk', 'Tuk (%)', naInput(z.tuk))}${pole('voda', 'Voda (%)', naInput(z.voda))}
  ${pole('svaly', 'Svaly (kg)', naInput(z.svaly))}${pole('kosti', 'Kosti (kg)', naInput(z.kosti))}
  ${pole('visc', 'Viscerální tuk', naInput(z.visc))}</div>`;

const uvod = () => html`<form data-f="uvod" novalidate>
  <h1>Hubnutí</h1>
  <p class="ink2">Vyplň pár údajů a aplikace spočítá, kolik můžeš denně sníst. Všechno zůstává jen v tomhle telefonu.</p>
  ${castiProfilu()}
  <section class="karta"><h2>Váha</h2>
    ${pole('kg', 'Kolik teď vážíš (kg)', '', 'required placeholder="např. 84,5"')}
    <details><summary>Údaje z chytré váhy</summary>${poleVahy()}</details>
  </section>
  <section class="karta"><h2>Cíl</h2>${poleCile()}<small>Můžeš nechat prázdné a jen hlídat váhu.</small></section>
  <p class="chyba" hidden></p>
  <button class="tl hlavni siroke">Spočítat můj plán</button>
  <p style="margin-top:14px"><small>Při cukrovce, nemoci ledvin nebo srdce, poruše příjmu potravy nebo při pravidelných lécích se o hubnutí nejdřív poraď s lékařem. Už mám data z jiného telefonu: <button type="button" class="odkaz" data-a="importovat">nahrát zálohu</button></small></p>
</form>`;

function ctiProfil(fd) {
  const p = {
    jmeno: String(fd.get('jmeno') || '').trim(), pohlavi: fd.get('pohlavi'), rok: cislo(fd.get('rok')), vyska: cislo(fd.get('vyska')),
    prace: fd.get('prace'), tehotenstvi: fd.get('pohlavi') === 'z' && !!fd.get('tehotenstvi'), sport: {},
  };
  const rok = new Date().getFullYear();
  if (!p.pohlavi) throw 'Vyber, jestli jsi muž, nebo žena.';
  if (!(p.rok >= rok - 105 && p.rok <= rok - 10)) throw 'Zkontroluj rok narození.';
  p.rok = Math.round(p.rok);
  if (!(p.vyska >= 120 && p.vyska <= 230)) throw 'Zkontroluj výšku, patří sem centimetry.';
  if (!V.PRACE[p.prace]) throw 'Vyber, jakou máš práci.';
  for (const k of Object.keys(V.SPORT)) {
    const h = cislo(fd.get('sport_' + k)) || 0;
    if (h < 0 || h > 40) throw 'Zkontroluj hodiny sportu za týden.';
    p.sport[k] = h;
  }
  return p;
}
function ctiVazeni(fd, d) {
  const v = { d, kg: cislo(fd.get('kg')) };
  if (!(v.kg >= 30 && v.kg <= 300)) throw 'Zkontroluj váhu v kilogramech.';
  const meze = { tuk: [3, 70, 'tuk'], voda: [20, 80, 'vodu'], svaly: [10, 150, 'svaly'], kosti: [0.5, 10, 'kosti'], visc: [1, 60, 'viscerální tuk'] };
  for (const [k, [a, b, n]] of Object.entries(meze)) {
    const x = cislo(fd.get(k));
    if (x === null) continue;
    if (x < a || x > b) throw `Zkontroluj ${n}, má to být mezi ${naInput(a)} a ${b}.`;
    v[k] = x;
  }
  return v;
}
function ctiCil(fd, vaha, vyska) {
  const kolik = cislo(fd.get('kolik'));
  if (!kolik) return null;
  if (kolik < 0) throw 'Kolik chceš zhubnout, zadej jako kladné číslo.';
  const cil = Math.round((vaha - kolik) * 10) / 10, min = V.nejnizsiVaha(vyska);
  if (cil < min) throw `Tolik ne: ${f1(cil)} kg by byla podváha. Při tvé výšce je zdravé minimum ${f1(min)} kg.`;
  const d = new Date(), m = Number(fd.get('mesicu'));
  const konec = new Date(d.getFullYear(), d.getMonth() + m, 1);
  konec.setDate(Math.min(d.getDate(), new Date(konec.getFullYear(), konec.getMonth() + 1, 0).getDate()));
  return { vaha: cil, datum: V.denText(konec), od: { d: dnes(), kg: Math.round(vaha * 10) / 10 }, mesicu: m };
}

function tempoCile(p) {
  const pct = `${f1((p.tydne / p.kg) * 100)} % váhy`, klid = p.klidneDatum && `V klidu to vyjde do ${datumCesky(p.klidneDatum, true)}.`;
  const zdrava = V.bmi(p.kg, data.profil.vyska) < 25;
  const [typ, text] = {
    klidne: ['ano', `Tempo je v pohodě. ${pct} týdně tělo zvládne a váha se líp udrží.`],
    svizne: ['pozor', `Jde to, ale je to svižnější tempo (${pct} týdně). Hlídej bílkoviny a posiluj, ať neubývají svaly. ${klid || ''}`],
    rychle: ['pozor', `Tohle je na hraně, ${pct} týdně. Budeš mít hlad a ubývat můžou i svaly. Radši si dej delší termín. ${klid || ''}`],
  }[p.tempo];
  return html`<div class="rada ${typ}">${text}</div>
    ${zdrava && html`<p style="margin-top:8px"><small>Zdravou váhu už máš, proto počítám s pomalejším tempem než u nadváhy.</small></p>`}
    ${p.podil > 10 && html`<p style="margin-top:8px"><small>Je to ${f0(p.podil)} % tvojí váhy. Rozděl si to na menší kroky, i prvních 5 až 10 % zdraví hodně pomůže.</small></p>`}`;
}
function popisPlanu(p, cil) {
  const texty = {
    stiha: () => html`<p>Do ${datumCesky(cil.datum, true)} zhubneš na ${f1(cil.vaha)} kg, asi ${f0(p.tydne * 1000)} g týdně.</p>${tempoCile(p)}`,
    'moc-rychle': () => html`<div class="rada pozor">Do ${datumCesky(cil.datum, true)} to zdravě nejde. Rychlejší hubnutí bere svaly, zvyšuje riziko žlučových kamenů a kila se snáz vrátí. Plán je proto omezený na bezpečné tempo${p.datum && html`, na ${f1(cil.vaha)} kg se dostaneš kolem ${datumCesky(p.datum, true)}`}.${p.klidneDatum && ` V klidu to vyjde do ${datumCesky(p.klidneDatum, true)}.`}</div>`,
    'po-terminu': () => html`<div class="rada pozor">Termín cíle už uplynul. Zatím jedeme mírným tempem, nastav si nové datum.</div>`,
    splneno: () => html`<div class="rada ano">Cíl je splněný. Teď tolik, aby sis váhu udržel${data.profil.pohlavi === 'z' ? 'a' : ''}.</div>`,
    'bez-hubnuti': () => html`<div class="rada pozor">V dospívání, těhotenství a při kojení aplikace hubnutí nepočítá, jen udržení váhy. Poraď se s lékařem.</div>`,
    udrzovani: () => html`<p>Bez cíle počítám příjem na udržení váhy.</p>`,
  };
  return texty[p.stav]();
}

// ---------- Dnes ----------
const pruh = (x, z) => html`<div class="pruh ${x > z * 1.03 ? 'pres' : ''}"><i style="width:${Math.min(100, z ? (x / z) * 100 : 0)}%"></i></div>`;
const makro = (nazev, x, z, barva, mez = '') => html`<div><div class="nazev">${nazev}</div><b class="cisla">${f0(x)}</b> <small class="cisla">/ ${mez}${f0(z)} g</small><div class="pruh"><i style="width:${Math.min(100, (x / z) * 100)}%;background:var(--${barva})"></i></div></div>`;

function obrDnes() {
  const d = den(datum), c = cileSPohybem(datum), s = V.soucet(d.j), jeDnes = datum === dnes();
  const zbyva = c.kcal - s.kcal, bonus = V.bonusZaPohyb(d.pohyb);
  return html`
  <div class="radek mezi" style="margin-bottom:8px">
    <button class="kulate" data-a="den" data-x="-1" aria-label="Předchozí den">${ik('zpet')}</button>
    <div class="datum">${denCesky(datum)}</div>
    <button class="kulate" data-a="den" data-x="1" aria-label="Další den" ${new Html(jeDnes ? 'disabled style="opacity:.3"' : '')}>${ik('dal')}</button>
  </div>
  ${instalace && jeDnes && html`<div class="karta radek"><div class="roste">Dej si aplikaci na plochu, ať ji máš po ruce.</div><button class="tl hlavni" data-a="instalovat">Přidat</button></div>`}
  <section class="karta">
    <div class="radek mezi" style="align-items:flex-end">
      <div><div class="ink2">${zbyva >= 0 ? 'Ještě můžeš' : 'Nad plánem'}</div>
      <div class="zbyva cisla ${zbyva < -20 ? 'pres' : ''}">${f0(Math.abs(zbyva))}<small style="font-size:1rem;letter-spacing:0"> kcal</small></div></div>
      <button class="odkaz" data-a="procTolik">Proč tolik?</button>
    </div>
    ${pruh(s.kcal, c.kcal)}
    <small class="cisla">Snědeno ${f0(s.kcal)} z ${f0(c.kcal)} kcal${bonus > 0 && `, z toho ${f0(bonus)} za pohyb`}</small>
    ${c.vyr > 0 && html`<div class="rada">Dnes o ${f0(c.vyr)} kcal míň. Po troškách se vyrovnává přejedení z minulých dnů, víc už neubírej.</div>`}
    <div class="makra">${makro('Bílkoviny', s.b, c.b, 'rada1')}${makro('Sacharidy', s.s, c.s, 'rada2')}${makro('Tuky', s.t, c.t, 'rada3')}${makro('Vláknina', s.v, c.v, 'rada4', 'aspoň ')}</div>
    <details><summary>Cukr, nasycené tuky, sůl</summary><div class="meze cisla">
      <div><span>Přidaný cukr</span><span>${f0(s.vc)} / max ${c.vc} g</span></div>
      <div><span>Nasycené tuky</span><span>${f0(s.n)} / max ${c.n} g</span></div>
      <div><span>Sůl</span><span>${f1(s.sul)} / max ${c.sul} g</span></div>
    </div></details>
  </section>
  ${jeDnes && new Date().getDay() === 0 && kartaTydne()}
  ${jeDnes && kartaRad(d, c, s)}
  ${V.CHODY.map((ch) => kartaChodu(ch, d))}
  <section class="karta radek">
    <div class="roste"><h2>Pití</h2><small class="cisla">${f1(vypito(d) / 1000)} z ${f1(c.voda / 1000)} l</small></div>
    <button class="kulate" data-a="voda" data-x="-250" aria-label="Ubrat sklenici">${ik('minus')}</button>
    <button class="tl" data-a="voda" data-x="250">+ sklenice</button>
  </section>
  <section class="karta">
    <div class="radek"><div class="roste"><h2>Pohyb navíc</h2><small>Jen to, co není v běžném týdnu v profilu</small></div>
    <button class="kulate" data-a="pohyb" aria-label="Přidat pohyb">${ik('plus')}</button></div>
    ${CH.bezi() ? html`<button class="tl hlavni siroke" style="margin-top:10px" data-a="prochazka">Procházka běží, <span data-chuze="min">${f0(CH.minuty(CH.bezi()))}</span> min</button>`
      : jeDnes && html`<button class="tl siroke" style="margin-top:10px" data-a="zacniChuzi">Začít procházku</button>`}
    ${(d.pohyb || []).map((p, i) => html`<div class="polozka"><div class="roste">${p.nazev}<small>${p.min} min</small></div><span class="cisla">${p.kcal} kcal</span><button class="odkaz" data-a="smazPohyb" data-x="${i}">Smazat</button></div>`)}
  </section>
  <div class="pridat">
    <button class="tl hlavni roste" data-a="pridat" data-x="">${ik('plus')} Přidat jídlo</button>
    ${data.nast.foto && html`<button class="tl hlavni" data-a="foto" aria-label="Vyfotit jídlo">${ik('foto')}</button>`}
  </div>`;
}

function kartaRad(d, c, s) {
  const h = hodina(), dalsi = V.dalsiChod(d.j, c.kcal - s.kcal, h);
  const tipy = V.doporuc(vsechnaJidla().filter((j) => !data.nechci.includes(j.id)), s, c, dalsi, michani);
  return html`<section class="karta">
    <div class="radek mezi"><h2>Co teď</h2>${tipy.length > 0 && html`<button class="odkaz" data-a="jineTipy">Jiné tipy</button>`}</div>
    ${dalsi.kcal >= 40
      ? html`<p style="margin:4px 0 0">${dalsi.chod ? html`${dalsi.chod.nazev}: vejde se <b class="cisla">${f0(dalsi.kcal)} kcal</b>${dalsi.dalsich > 0 && html`<small>, zbytek zůstane na později</small>`}` : html`Dnes ti ještě zbývá <b class="cisla">${f0(dalsi.kcal)} kcal</b>`}</p>`
      : html`<p style="margin:4px 0 0">Pro dnešek je to všechno.</p>`}
    ${V.rady(s, c, h, vypito(d)).map((r) => html`<div class="rada ${r.typ}">${r.text}</div>`)}
    ${tipy.length > 0 && html`<div style="margin-top:12px"><small>Hodilo by se třeba</small>${tipy.map((t) => html`
      <button class="polozka" data-a="detail" data-x="${t.jidlo.id}" data-g="${t.porce.g}" data-chod="${dalsi.chod?.id || ''}">
        <span class="roste n">${t.jidlo.nazev}<small class="cisla">${popisMnozstvi(t.jidlo, t.porce.g)}, ${f0(t.b)} g bílkovin</small></span><span class="kc cisla">${f0(t.kcal)} kcal</span></button>`)}</div>`}
    <button class="tl siroke" style="margin-top:12px" data-a="jidelnicek">Jídelníček a nákup</button>
  </section>`;
}
function tyden() {
  const p = planTed();
  return V.shrnutiTydne(data.dny, dnes(), p, V.ziviny(data.profil, kg(), p.kcal), (id) => najdi(id)?.kategorie);
}
function kartaTydne() {
  const t = tyden(), v = vyrovnaniDnes();
  if (!t.hotovo) return html`<section class="karta"><h2>Shrnutí týdne</h2><p style="margin:6px 0 0">Za posledních 7 dní jsou celé zapsané ${t.dnu} ${t.dnu === 1 ? 'den' : t.dnu > 1 && t.dnu < 5 ? 'dny' : 'dnů'}. Shrnutí ukážu od čtyř.</p></section>`;
  const g = Math.abs(t.celkem) / V.KCAL_NA_KG * 1000;
  return html`<section class="karta"><h2>Shrnutí týdne</h2>
    <p style="margin:6px 0 0">${Math.abs(t.rozdil) < 0.03 * t.prumer ? 'Za týden to vychází podle plánu.'
      : html`Za týden jsi <b class="cisla">${f0(Math.abs(t.celkem))} kcal</b> ${t.celkem > 0 ? 'nad plánem' : 'pod plánem'}, to je asi ${f0(Math.round(g / 10) * 10)} g tuku.`} Podle plánu ${t.dobre} z ${t.dnu} dnů.</p>
    ${t.pochvala && html`<div class="rada ano">${t.pochvala}</div>`}
    ${t.zlepsit.map((x) => html`<div class="rada tip">${x}</div>`)}
    ${v.kcal > 0 && html`<p style="margin:10px 0 0"><small>Přebytek se vyrovnává po troškách, dnes o ${f0(v.kcal)} kcal. Co se za týden nevyrovná, se odpustí.</small></p>`}</section>`;
}
function popisMnozstvi(j, g) {
  const p = j?.porce?.find((x) => Math.abs(x.g - g) < 0.5);
  const u = j?.ml ? 'ml' : 'g';
  return p && p.nazev !== '100 g' ? `${p.nazev} (${f0(g)} ${u})` : `${f0(g)} ${u}`;
}
function kartaChodu(ch, d) {
  const pol = d.j.map((p, i) => ({ p, i })).filter((x) => x.p.chod === ch.id);
  const vcera = den(V.posunDen(datum, -1)).j.filter((p) => p.chod === ch.id);
  return html`<section class="karta chod">
    <div class="radek hlava"><h2 class="roste">${ch.nazev}</h2>${pol.length > 0 && html`<span class="kc cisla ink2">${f0(V.soucet(pol.map((x) => x.p)).kcal)} kcal</span>`}
      <button class="kulate" data-a="pridat" data-x="${ch.id}" aria-label="Přidat: ${ch.nazev}">${ik('plus')}</button></div>
    ${pol.map(({ p, i }) => html`<button class="polozka" data-a="uprav" data-x="${i}"><span class="roste n">${p.nazev}<small class="cisla">${p.bezG ? 'zadáno ručně' : popisMnozstvi(najdi(p.id) || { ml: p.ml }, p.g)}</small></span><span class="kc cisla">${f0(p.kcal)} kcal</span></button>`)}
    ${pol.length > 1 && html`<button class="odkaz" data-a="ulozChod" data-x="${ch.id}">Uložit celé na příště</button>`}
    ${!pol.length && [planChodu(datum, ch.id)].filter((x) => x.length).map((x) => html`<button class="polozka" data-a="zPlanu" data-x="${ch.id}"><span class="roste n">Podle jídelníčku<small>${x.map((q) => q.j.nazev).join(', ')}</small></span><span class="kc cisla">+ ${f0(kcalPol(x))} kcal</span></button>`)}
    ${!pol.length && data.sestavy.filter((x) => x.chod === ch.id).slice(0, 3).map((x) => radekSestavy(x, ch.id))}
    ${!pol.length && vcera.length > 0 && html`<button class="odkaz" data-a="jakoVcera" data-x="${ch.id}">Stejné jako den předtím (${f0(V.soucet(vcera).kcal)} kcal)</button>`}
  </section>`;
}

// ---------- celá jídla a recepty ----------
// Složka = jídlo s hodnotami na 100 g a gramy. Drží si hodnoty, i když se původní jídlo smaže.
function slozka(j, g) {
  const o = { id: j.id, nazev: j.nazev, g };
  for (const k of V.ZIVINY) o[k] = j[k] || 0;
  if (j.ml) o.ml = true;
  if (j.kategorie === 'Nápoje') o.piti = true;
  return o;
}
function zDeniku(p) {
  const o = { id: p.id, nazev: p.nazev, g: p.g };
  for (const k of V.ZIVINY) o[k] = p.g ? (p[k] / p.g) * 100 : 0;
  for (const k of ['ml', 'bezG']) if (p[k]) o[k] = true;
  if (p.piti) o.piti = true;
  return o;
}
const kcalSlozek = (pol) => pol.reduce((a, x) => a + (x.kcal * x.g) / 100, 0);
const kcalPol = (pol) => pol.reduce((a, x) => a + (x.j.kcal * x.g) / 100, 0);
const radekSestavy = (x, chod) => html`<button class="polozka" data-a="zapisSestavu" data-x="${x.id}" data-chod="${chod}"><span class="roste n">${x.nazev}<small>${x.pol.map((p) => p.nazev).join(', ')}</small></span><span class="kc cisla">+ ${f0(kcalSlozek(x.pol))} kcal</span></button>`;
// Zapíše víc položek najednou a nabídne vrácení.
function zapisVse(polozky, chod, co) {
  const den = datum, nove = polozky.map((x) => {
    const p = { id: x.id, nazev: x.nazev, g: x.g, chod, ...V.zGramu(x, x.g) };
    for (const k of ['ml', 'bezG']) if (x[k]) p[k] = true;
    if (x.piti) p.piti = x.g;
    return p;
  });
  denKZapisu(den).j.push(...nove);
  poZapisu(co, 'Vrátit', () => { const j = denKZapisu(den).j; data.dny[den].j = j.filter((p) => !nove.includes(p)); uloz(); kresli(); });
}
// Upravuje recept (suroviny a porce) i celé jídlo (položky zapsané najednou).
const listSlozeni = (s) => ({
  nadpis: s.druh === 'recept' ? (s.id ? 'Upravit recept' : 'Nový recept') : (s.id ? 'Upravit celé jídlo' : 'Celé jídlo'),
  telo: html`<section class="karta"><label class="pole">Název<input data-sl="nazev" maxlength="80" value="${s.nazev}" placeholder="${s.druh === 'recept' ? 'např. Kuře na paprice' : 'např. Moje snídaně'}"></label>
    ${s.druh === 'recept' ? html`<label class="pole">Na kolik porcí to je<input data-sl="porci" inputmode="decimal" value="${naInput(s.porci)}"></label>`
      : html`<label class="pole">Kdy ho obvykle jíš<select data-sl="chod">${V.CHODY.map((c) => html`<option value="${c.id}" ${new Html(c.id === s.chod ? 'selected' : '')}>${c.nazev}</option>`)}</select></label>`}</section>
  <section class="karta"><h2>${s.druh === 'recept' ? 'Suroviny na celé vaření' : 'Co v něm je'}</h2>
    ${s.pol.map((x, i) => html`<div class="polozka"><div class="roste n">${x.nazev}<small class="cisla"><span id="sk${i}">${f0((x.kcal * x.g) / 100)} kcal</span>${napovedaKusu(x)}</small></div>
      ${!x.bezG && html`<input data-sl="g" data-i="${i}" inputmode="decimal" style="width:84px;margin:0;text-align:center" value="${naInput(x.g)}" aria-label="Gramy: ${x.nazev}">${x.ml ? 'ml' : 'g'}`}
      <button class="kulate" data-a="slozeniSmaz" data-x="${i}" aria-label="Odebrat ${x.nazev}">×</button></div>`)}
    <button class="tl siroke" style="margin-top:10px" data-a="slozeniPridat">${ik('plus')} ${s.druh === 'recept' ? 'Přidat surovinu' : 'Přidat jídlo'}</button></section>
  <div id="slozeniSoucet">${souhrnSlozeni(s)}</div>
  ${s.druh === 'recept' && html`<details ${new Html(s.hotovo ? 'open' : '')}><summary>Zvážit hotové jídlo</summary><section class="karta"><label class="pole">Hotové jídlo váží (g)<small>Nepovinné, bez hrnce. Potom si můžeš nabírat na gramy, ne jen na porce.</small><input data-sl="hotovo" inputmode="decimal" value="${naInput(s.hotovo)}"></label></section></details>`}
  <p class="chyba" ${new Html(s.chyba ? '' : 'hidden')} role="alert">${s.chyba}</p>
  <button class="tl hlavni siroke" data-a="slozeniUloz">Uložit</button>
  ${s.id && html`<button class="tl siroke nebezpeci" style="margin-top:12px" data-a="slozeniZrus">Smazat</button>`}`,
  po: (l) => { if (s.fokus === undefined) return; const i = $(`[data-sl=g][data-i="${s.fokus}"]`, l); delete s.fokus; i?.scrollIntoView({ block: 'center' }); i?.focus(); i?.select(); },
});
function napovedaKusu(x) {
  const p = najdi(x.id)?.porce?.[0];
  return p && !['100 g', 'porce'].includes(p.nazev) ? `, ${p.nazev} = ${f0(p.g)} ${x.ml ? 'ml' : 'g'}` : '';
}
function souhrnSlozeni(s) {
  if (!s.pol.length) return html``;
  const r = J.spocitejRecept({ suroviny: s.pol, porci: s.porci || 1, hotovo: s.hotovo }), x = s.druh === 'recept' ? r.porce : r.celek;
  return html`<section class="karta"><div class="radek mezi"><span>${s.druh === 'recept' ? 'Jedna porce' : 'Celkem'}</span><b class="cisla" style="font-size:1.4rem">${f0(x.kcal)} kcal</b></div>
    <small class="cisla">bílkoviny ${f0(x.b)} g, sacharidy ${f0(x.s)} g, tuky ${f0(x.t)} g, vláknina ${f0(x.v)} g</small></section>`;
}
// Vyhledání jídla pro recept, celé jídlo nebo jídelníček; s.vyber(jidlo) dostane výsledek.
const listVyber = (s) => ({
  nadpis: s.vareni ? 'Přidat surovinu' : 'Přidat jídlo',
  telo: html`<input type="search" id="hledatVyber" placeholder="${s.vareni ? 'např. mouka, kuřecí prsa' : 'Hledat jídlo'}" value="${s.q || ''}" aria-label="Hledat" autocomplete="off" enterkeyhint="search"><div id="vyberVysledky" style="margin-top:12px">${vysledkyVyberu(s)}</div>`,
  po: (l) => $('#hledatVyber', l).focus(),
});
function vysledkyVyberu(s) {
  const n = s.q ? hledej(s.q, vsechnaJidla().filter((j) => !s.vareni || !j.recept), 40, s.vareni)
    : s.vareni ? JIDLA.filter((j) => j.kategorie === SUROVINY) : [...data.moje, ...data.oblibene.map(najdi).filter(Boolean), ...naposledy().map((x) => x.j)].filter((j, i, a) => a.indexOf(j) === i);
  return html`<section class="karta">${n.map((j) => html`<button class="polozka" data-a="vyber" data-x="${j.id}"><span class="roste n">${j.nazev}</span><span class="cisla ink2">${f0(j.kcal)} kcal / 100 ${j.ml ? 'ml' : 'g'}</span></button>`)}
    ${!n.length && html`<p>${s.q ? `„${s.q}“ v seznamu není.` : 'Napiš, co hledáš.'}</p>`}${s.q && html`<button class="tl siroke" style="margin-top:10px" data-a="vyberVlastni">Zadat podle obalu</button>`}</section>`;
}
const novySlozeni = (druh, x = {}) => otevri(listSlozeni, { druh, nazev: '', porci: 4, hotovo: null, chod: 'snidane', ...x, pol: (x.pol || []).map((p) => ({ ...p })) });
const receptKUprave = (j) => ({ druh: 'recept', id: j.id, nazev: j.nazev, porci: j.recept.porci, hotovo: j.recept.hotovo, pol: j.recept.suroviny.map((p) => ({ ...p })) });
function upravJidlo(j) {
  if (j.recept) return otevri(listSlozeni, receptKUprave(j));
  otevri(listVlastni, { jidlo: j, uprav: true });
}

// ---------- jídelníček a nákup ----------
const planDne = (d) => data.plan?.dny.find((x) => x.d === d);
const planChodu = (d, chod) => (planDne(d)?.j || []).filter((x) => x.chod === chod).map((x) => ({ j: najdi(x.id), g: x.g })).filter((x) => x.j);
// Co člověk rád jí: oblíbené, časté z deníku, vlastní recepty a celá jídla.
function vkus() {
  const obliba = new Map(data.oblibene.map((id) => [id, 0.6])), chodyJidla = new Map();
  for (const x of Object.values(data.dny)) for (const p of x.j) {
    obliba.set(p.id, Math.min(1, (obliba.get(p.id) || 0) + 0.15));
    if (!chodyJidla.has(p.id)) chodyJidla.set(p.id, new Set());
    chodyJidla.get(p.id).add(p.chod);
  }
  const vlastni = [];
  for (const s of data.sestavy) { const pol = s.pol.map((x) => ({ j: najdi(x.id), g: x.g })); if (pol.length && pol.every((x) => x.j)) vlastni.push({ pol, chody: [s.chod] }); }
  for (const j of data.moje) {
    const chody = [...(chodyJidla.get(j.id) || [])];
    if (chody.length || j.recept) vlastni.push({ pol: [{ j, g: j.porce[0].g }], chody: chody.length ? chody : ['obed', 'vecere'] });
  }
  return { obliba, vlastni, nechci: data.nechci };
}
function dnyPlanu(od, dnu) {
  const zaklad = V.ziviny(data.profil, kg(), planTed().kcal);
  return Array.from({ length: dnu }, (_, i) => {
    const d = V.posunDen(od, i);
    if (d !== dnes()) return { d, cile: zaklad };
    const x = den(d), mam = new Set(x.j.map((p) => p.chod)), odChodu = V.CHODY.findIndex((c) => c.id === V.chodPodleHodiny(hodina()));
    return { d, cile: cileSPohybem(d), snedeno: V.soucet(x.j).kcal, chody: V.CHODY.filter((c, k) => k >= odChodu && !mam.has(c.id)).map((c) => c.id) };
  });
}
const listNovyPlan = () => ({
  nadpis: 'Nový jídelníček',
  telo: html`<form data-f="novyPlan"><section class="karta"><div class="dva">
      <label class="pole">Od kdy<select name="od"><option value="1">zítra</option><option value="0">dneska</option></select></label>
      <label class="pole">Na kolik dnů<select name="dnu">${[1, 2, 3, 4, 5, 6, 7].map((n) => html`<option ${new Html(n === 3 ? 'selected' : '')}>${n}</option>`)}</select></label></div>
    ${pole('lidi', 'Pro kolik lidí nakoupit', data.plan?.lidi || 1)}
    <label class="zaskrt"><input type="checkbox" name="dvakrat" ${new Html(data.plan?.dvakrat ? 'checked' : '')}><span>Oběd vařit vždycky na dva dny</span></label></section>
    <p><small>Skládá se podle tvého denního limitu. Přednost mají tvoje recepty, celá jídla, oblíbené a to, co často zapisuješ.</small></p>
    ${data.nechci.length > 0 && html`<section class="karta"><h2>Nenabízím</h2><div class="cipy">${data.nechci.map((id) => html`<button type="button" class="cip" data-a="zaseNabizet" data-x="${id}">${najdi(id)?.nazev || id} ×</button>`)}</div></section>`}
    <p class="chyba" hidden></p><button class="tl hlavni siroke">Sestavit</button></form>`,
});
const listPlan = () => {
  if (!data.plan) return listNovyPlan();
  const dny = data.plan.dny.filter((x) => x.d >= dnes());
  if (!dny.length) return listNovyPlan();
  return {
    nadpis: 'Jídelníček',
    vpravo: html`<button class="odkaz" data-a="novyPlan">Nový</button>`,
    telo: html`<button class="tl hlavni siroke" style="margin-bottom:12px" data-a="nakup">Nákupní seznam</button>
      ${dny.map((x) => { const vse = V.CHODY.flatMap((c) => planChodu(x.d, c.id)); return html`<section class="karta"><div class="radek mezi"><h2>${x.d === V.posunDen(dnes(), 1) ? 'Zítra' : denCesky(x.d)}</h2><span class="cisla ink2">${f0(kcalPol(vse))} kcal, ${f0(vse.reduce((a, q) => a + (q.j.b * q.g) / 100, 0))} g bílkovin</span></div>
        ${V.CHODY.map((c) => [c, planChodu(x.d, c.id)]).filter(([, p]) => p.length || x.d > dnes()).map(([c, p]) => html`<div class="planChod"><div class="radek"><b class="roste">${c.nazev}</b><button class="odkaz" data-a="planJine" data-x="${x.d}|${c.id}">Jiné</button><button class="kulate" data-a="planPridat" data-x="${x.d}|${c.id}" aria-label="Přidat: ${c.nazev}">${ik('plus')}</button></div>
          ${p.map((q) => html`<div class="radek"><span class="roste n">${q.j.nazev}<small class="cisla"> ${popisMnozstvi(q.j, q.g)}, ${f0((q.j.kcal * q.g) / 100)} kcal</small></span><button class="kulate" data-a="planSmaz" data-x="${x.d}|${c.id}|${q.j.id}" aria-label="Odebrat ${q.j.nazev}">×</button></div>`)}</div>`)}</section>`; })}
      <p><small>Na obrazovce Dnes pak každé jídlo zapíšeš jedním klepnutím na „Podle jídelníčku“.</small></p>`,
  };
};
const seznamNakupu = () => J.nakup((data.plan?.dny || []).filter((x) => x.d >= dnes()).flatMap((x) => V.CHODY.flatMap((c) => planChodu(x.d, c.id))), data.plan?.lidi || 1);
const listNakup = () => {
  const n = seznamNakupu(), mam = new Set(data.plan.koupeno);
  return {
    nadpis: 'Nákupní seznam',
    telo: html`<p><small>Pro ${f0(data.plan.lidi)} ${data.plan.lidi === 1 ? 'osobu' : data.plan.lidi < 5 ? 'osoby' : 'osob'}, na dny od dneška do ${datumCesky(data.plan.dny.at(-1).d)} Co máš doma, odškrtni. Množství surovin u hotových jídel jsou odhad.</small></p>
      ${J.ODDELENI.map((o) => [o, n.filter((x) => x.oddeleni === o)]).filter(([, x]) => x.length).map(([o, x]) => html`<section class="karta"><h2>${o}</h2>${x.map((q) => html`<label class="polozka nakup"><input type="checkbox" data-koupeno="${q.klic}" ${new Html(mam.has(q.klic) ? 'checked' : '')}><span class="roste n">${q.nazev}</span><span class="cisla ink2">${q.mnozstvi}</span></label>`)}</section>`)}
      ${!n.length && html`<section class="karta"><p>V jídelníčku nic není.</p></section>`}
      <button class="tl siroke" data-a="nakupPoslat">Poslat seznam</button>`,
  };
};

// ---------- přidání jídla ----------
function naposledy() {
  const videno = new Map();
  for (const d of Object.keys(data.dny).sort().reverse()) {
    for (const p of [...data.dny[d].j].reverse()) if (!p.bezG && !videno.has(p.id) && najdi(p.id)) videno.set(p.id, p.g);
    if (videno.size >= 12) break;
  }
  return [...videno].slice(0, 12).map(([id, g]) => ({ j: najdi(id), g }));
}
const radekJidla = (j, g) => html`<button class="polozka" data-a="detail" data-x="${j.id}" data-g="${g}"><span class="roste n">${j.nazev}<small class="cisla">${popisMnozstvi(j, g)}</small></span><span class="kc cisla">${f0((j.kcal * g) / 100)} kcal</span></button>`;

function vysledky(s) {
  if (s.q) {
    const n = hledej(s.q, vsechnaJidla()), q = bezDiakritiky(s.q), cela = data.sestavy.filter((x) => bezDiakritiky(x.nazev).includes(q));
    if (cela.length) return html`<section class="karta">${cela.map((x) => radekSestavy(x, s.chod))}${n.map((j) => radekJidla(j, j.porce[0].g))}</section>`;
    return n.length ? html`<section class="karta">${n.map((j) => radekJidla(j, j.porce[0].g))}</section>`
      : html`<section class="karta"><p>„${s.q}“ v seznamu není.</p><button class="tl siroke" data-a="vlastni" data-x="${s.q}">Přidat jako vlastní jídlo</button></section>`;
  }
  if (s.kat) {
    const n = s.kat === 'Moje' ? data.moje : JIDLA.filter((j) => j.kategorie === s.kat);
    return html`<section class="karta">${n.map((j) => radekJidla(j, j.porce[0].g))}${!n.length && html`<p>Zatím tu nic není. Vlastní jídlo přidáš tlačítkem nahoře.</p>`}</section>`;
  }
  const obl = data.oblibene.map(najdi).filter(Boolean), nap = naposledy();
  const cela = [...data.sestavy].sort((a, b) => (b.chod === s.chod) - (a.chod === s.chod));
  return html`${cela.length > 0 && html`<section class="karta"><h2>Celá jídla</h2>${cela.map((x) => radekSestavy(x, s.chod))}</section>`}
    ${obl.length > 0 && html`<section class="karta"><h2>Oblíbené</h2>${obl.map((j) => radekJidla(j, j.porce[0].g))}</section>`}
    ${nap.length > 0 && html`<section class="karta"><h2>Naposledy</h2>${nap.map((x) => radekJidla(x.j, x.g))}</section>`}
    <section class="karta"><h2>Kategorie</h2><div class="cipy">${['Moje', ...KATEGORIE].map((k) => html`<button class="cip" data-a="kategorie" data-x="${k}">${k}</button>`)}</div></section>`;
}
const listPridat = (s) => ({
  nadpis: 'Přidat jídlo',
  telo: html`
    <select data-z="chod" aria-label="K jakému jídlu dne">${V.CHODY.map((c) => html`<option value="${c.id}" ${new Html(c.id === s.chod ? 'selected' : '')}>${c.nazev}</option>`)}</select>
    <input type="search" id="hledat" placeholder="Hledat jídlo" value="${s.q || ''}" aria-label="Hledat jídlo" autocomplete="off" enterkeyhint="search">
    <div class="nastroje">
      ${data.nast.foto && html`<button data-a="foto">${ik('foto')}Vyfotit</button>`}
      <button data-a="kod">${ik('kod')}Čárový kód</button><button data-a="vlastni" data-x="">${ik('vlastni')}Podle obalu</button><button data-a="rychle">${ik('rychle')}Jen kalorie</button><button data-a="novyRecept">${ik('recept')}Recept</button><button data-a="novaSestava">${ik('sestava')}Celé jídlo</button></div>
    ${s.kat && !s.q && html`<div class="radek mezi"><h2>${s.kat}</h2><button class="odkaz" data-a="kategorie" data-x="">Všechny kategorie</button></div>`}
    <div id="vysledky">${vysledky(s)}</div>`,
});

function pridejPolozku(j, g, chod) {
  const p = { id: j.id, nazev: j.nazev, g, chod, ...V.zGramu(j, g) };
  if (j.ml) p.ml = true;
  if (j.kategorie === 'Nápoje') p.piti = g;
  denKZapisu(datum).j.push(p);
}

const listDetail = (s) => {
  const j = s.jidlo, g = s.g || 0, u = j.ml ? 'ml' : 'g';
  return {
    nadpis: j.nazev,
    vpravo: j.id && najdi(j.id) && html`<button class="cip" data-a="oblibene" aria-pressed="${data.oblibene.includes(j.id)}">${data.oblibene.includes(j.id) ? 'Oblíbené' : 'Do oblíbených'}</button>`,
    telo: html`<section class="karta">
      <div class="cipy">${j.porce.map((p) => html`<button class="cip" data-a="porce" data-x="${p.g}" aria-pressed="${Math.abs(p.g - g) < 0.5}">${p.nazev}${p.nazev !== '100 g' && ` (${f0(p.g)} ${u})`}</button>`)}</div>
      <div class="mnozstvi"><button class="kulate" data-a="gramy" data-x="-1" aria-label="Ubrat">${ik('minus')}</button>
        <input id="gramy" inputmode="decimal" value="${naInput(g)}" aria-label="Množství"><b>${u}</b>
        <button class="kulate" data-a="gramy" data-x="1" aria-label="Přidat">${ik('plus')}</button></div>
      <div id="hodnoty">${hodnotyDetailu(s)}</div>
    </section>
    <select data-z="chod" aria-label="K jakému jídlu dne">${V.CHODY.map((c) => html`<option value="${c.id}" ${new Html(c.id === s.chod ? 'selected' : '')}>${c.nazev}</option>`)}</select>
    <button class="tl hlavni siroke" style="margin:12px 0" data-a="ulozDetail">${s.index === undefined ? 'Přidat' : 'Uložit změnu'}</button>
    ${s.index !== undefined && html`<button class="tl siroke nebezpeci" data-a="smazPolozku">Smazat z deníku</button>`}
    ${j.kategorie === 'Moje' && s.index === undefined && html`<button class="tl siroke" data-a="upravMoje">Upravit moje jídlo</button>`}`,
  };
};
function hodnotyDetailu(s) {
  const z = V.zGramu(s.jidlo, s.g || 0), c = cileSPohybem(datum);
  const bez = den(datum).j.filter((_, i) => i !== s.index), sn = V.soucet(bez);
  const naChod = V.dalsiChod(bez, c.kcal - sn.kcal, hodina());
  const ps = V.posudek(s.jidlo, s.g || 0, sn, c, naChod.chod?.id === s.chod ? naChod.kcal : 0);
  return html`<div class="zbyva cisla" style="font-size:2.2rem">${f0(z.kcal)}<small style="font-size:1rem"> kcal</small></div>
    <div class="meze cisla"><div><span>Bílkoviny</span><span>${f1(z.b)} g</span></div><div><span>Sacharidy</span><span>${f1(z.s)} g</span></div>
    <div><span>Tuky</span><span>${f1(z.t)} g</span></div><div><span>z toho cukry</span><span>${f1(z.c)} g</span></div>
    <div><span>Vláknina</span><span>${f1(z.v)} g</span></div><div><span>Sůl</span><span>${f1(z.sul)} g</span></div></div>
    <div class="rada ${ps.typ}" style="margin-top:14px">${ps.text}${ps.typ === 'ne' && ps.vejdeSe >= 20 && html` <button class="odkaz" data-a="porce" data-x="${ps.vejdeSe}">Nastavit</button>`}</div>`;
}

const listRychle = (s) => ({
  nadpis: s.index === undefined ? 'Jen kalorie' : 'Upravit zápis',
  telo: html`<form data-f="rychle"><section class="karta">
    <label class="pole">Co to bylo<input name="nazev" value="${s.p?.nazev || ''}" maxlength="80" placeholder="např. Oběd u mámy"></label>
    ${pole('kcal', 'Kalorie (kcal)', s.p ? f0(s.p.kcal).replace(/\s/g, '') : '', 'required')}
    <div class="tri">${pole('b', 'Bílkoviny', naInput(s.p?.b))}${pole('s', 'Sacharidy', naInput(s.p?.s))}${pole('t', 'Tuky', naInput(s.p?.t))}</div><small>Gramy živin nejsou povinné.</small></section>
    <p class="chyba" hidden></p><button class="tl hlavni siroke">Uložit</button>
    ${s.index !== undefined && html`<button type="button" class="tl siroke nebezpeci" style="margin-top:12px" data-a="smazPolozku">Smazat z deníku</button>`}</form>`,
});

const listVlastni = (s) => {
  const j = s.jidlo || {}, p = j.porce?.[0];
  return {
    nadpis: s.uprav ? 'Upravit moje jídlo' : 'Vlastní jídlo',
    telo: html`<form data-f="vlastni"><section class="karta">
      <label class="pole">Název<input name="nazev" required maxlength="80" value="${j.nazev || s.nazev || ''}"></label>
      <p><small>Hodnoty opiš z obalu, na 100 g nebo 100 ml.</small></p>
      <div class="dva">${pole('kcal', 'Energie (kcal)', naInput(j.kcal), 'required')}${pole('b', 'Bílkoviny (g)', naInput(j.b))}
      ${pole('s', 'Sacharidy (g)', naInput(j.s))}${pole('c', 'z toho cukry (g)', naInput(j.c))}
      ${pole('t', 'Tuky (g)', naInput(j.t))}${pole('n', 'z toho nasycené (g)', naInput(j.n))}
      ${pole('v', 'Vláknina (g)', naInput(j.v))}${pole('sul', 'Sůl (g)', naInput(j.sul))}</div>
      <label class="zaskrt"><input type="checkbox" name="sladke" ${new Html(j.vc > 0 ? 'checked' : '')}><span>Je to doslazované (cukry se počítají jako přidaný cukr)</span></label></section>
      <section class="karta"><h2>Obvyklá porce</h2><div class="dva"><label class="pole">Jak jí říkat<input name="porceNazev" value="${p?.nazev || 'porce'}" maxlength="30"></label>${pole('porceG', 'Kolik gramů', naInput(p?.g || 100))}</div></section>
      <p class="chyba" hidden></p><button class="tl hlavni siroke">Uložit</button>
      ${s.uprav && html`<button type="button" class="tl siroke nebezpeci" style="margin-top:12px" data-a="smazMoje">Smazat moje jídlo</button>`}</form>`,
  };
};

// ---------- fotka ----------
const listFoto = (s) => {
  if (s.jidla) return {
    nadpis: 'Co je na talíři',
    telo: html`${s.url && html`<img class="fotka" src="${s.url}" alt="Vyfocené jídlo">`}
      <section class="karta" style="margin-top:12px">${s.jidla.map((j, i) => html`<div class="polozka"><div class="roste n">${j.nazev}<small class="cisla" id="fk${i}">${f0((j.kcal * j.g) / 100)} kcal</small></div>
        <input data-g="${i}" inputmode="decimal" style="width:84px;margin:0;text-align:center" value="${f0(j.g).replace(/\s/g, '')}" aria-label="Gramy: ${j.nazev}">g
        <button class="kulate" data-a="fotoSmaz" data-x="${i}" aria-label="Odebrat ${j.nazev}">×</button></div>`)}
        ${!s.jidla.length && html`<p>Na fotce jsem žádné jídlo nepoznal. Zkus jinou, nebo ho vyber ze seznamu.</p>`}</section>
      ${s.poznamka && html`<div class="rada">${s.poznamka}</div>`}
      ${s.jidla.length > 0 && html`<div id="fotoSoucet">${fotoSoucet(s)}</div>
        <select data-z="chod" aria-label="K jakému jídlu dne">${V.CHODY.map((c) => html`<option value="${c.id}" ${new Html(c.id === s.chod ? 'selected' : '')}>${c.nazev}</option>`)}</select>
        <button class="tl hlavni siroke" style="margin:12px 0" data-a="fotoUloz">Přidat do deníku</button>`}
      <p><small>Odhad z fotky se běžně mýlí i o čtvrtinu, hlavně u omáček a tuku. Gramy můžeš opravit.</small></p>`,
  };
  return {
    nadpis: 'Jídlo z fotky',
    telo: html`
      ${s.url ? html`<img class="fotka" src="${s.url}" alt="Vyfocené jídlo">
        <label class="pole">Upřesnění <small>nepovinné, např. „půlka porce“</small><input id="fotoPozn" value="${s.pozn || ''}" maxlength="200"></label>
        <button class="tl hlavni siroke" data-a="fotoSdilet">Poslat do Claude</button>
        <p style="margin-top:10px"><small>Vyber Claude a zprávu odešli. V odpovědi pak klepni na „Přidat do Hubnutí“ a výsledek se otevře tady.</small></p>`
      : html`<p>Vyfoť talíř šikmo shora, ať je vidět celý, nejlíp i s příborem kvůli velikosti.</p>`}
      ${s.chyba && html`<p class="chyba" role="alert">${s.chyba}</p>`}
      <div class="dva" style="margin:12px 0;gap:10px"><label class="tl ${s.url ? '' : 'hlavni'}">${s.url ? 'Vyfotit znovu' : 'Vyfotit'}<input type="file" accept="image/*" capture="environment" hidden data-foto></label>
        <label class="tl">Z galerie<input type="file" accept="image/*" hidden data-foto></label></div>
      <details ${new Html(s.rucne ? 'open' : '')}><summary>Nejde to? Jiná cesta</summary>
        ${s.url && html`<button class="tl siroke" data-a="fotoStranka">Uložit fotku a otevřít stránku Jídlo z fotky</button>
          <p style="margin-top:10px"><small>Na té stránce dej „Vybrat z galerie“, fotka bude první mezi nedávnými.</small></p>`}
        <button class="tl siroke" data-a="fotoVloz">Vložit zkopírovanou odpověď</button>
        <label class="pole">Nebo ji vlož ručně<textarea id="fotoText" rows="3"></textarea></label><button class="tl siroke" data-a="fotoText">Použít</button></details>`,
  };
};
function fotoSoucet(s) {
  const z = V.soucet(s.jidla.map((j) => V.zGramu(j, j.g))), c = cileSPohybem(datum), zb = c.kcal - V.soucet(den(datum).j).kcal;
  return html`<section class="karta"><div class="radek mezi"><h2>Celkem</h2><b class="cisla">${f0(z.kcal)} kcal</b></div>
    <small class="cisla">Bílkoviny ${f0(z.b)} g, sacharidy ${f0(z.s)} g (cukry ${f0(z.c)} g), tuky ${f0(z.t)} g, vláknina ${f0(z.v)} g</small>
    <div class="rada ${z.kcal > zb ? 'ne' : 'ano'}">${z.kcal > zb ? (zb > 50 ? `Celé se to nevejde, je to o ${f0(z.kcal - zb)} kcal víc. Sněz asi ${Math.max(5, Math.floor((zb / z.kcal) * 20) * 5)} % porce.` : 'Dnešní kalorie už máš vyčerpané.') : `Vejde se. Potom ti zbude ${f0(zb - z.kcal)} kcal.`}</div></section>`;
}
function fotoVysledek(s, r) { Object.assign(s, { jidla: r.jidla, poznamka: r.poznamka, chyba: '' }); }

// ---------- čárový kód ----------
const listKod = (s) => ({
  nadpis: 'Čárový kód',
  telo: html`${s.hleda ? html`<div class="toci"></div><p style="text-align:center">Hledám výrobek ${s.kod}</p>` : html`
    ${'BarcodeDetector' in window && !s.bezKamery && html`<video id="kamera" autoplay playsinline muted></video><p style="text-align:center">Namiř na čárový kód.</p>`}
    ${s.chyba && html`<p class="chyba" role="alert">${s.chyba}</p>${s.nenasel && html`<button class="tl siroke" data-a="vlastni" data-x="">Přidat jako vlastní jídlo</button>`}`}
    <form data-f="kod">${pole('kod', 'Nebo kód opiš', '', 'maxlength="14"')}<button class="tl siroke">Najít</button></form>
    <p style="margin-top:14px"><small>Výrobky jsou z veřejné databáze Open Food Facts, doplňují je lidé. Čísla porovnej s obalem.</small></p>`}`,
  po: (l) => { const v = $('#kamera', l); if (v) spustKameru(v, s); },
});
async function spustKameru(video, s) {
  let proud;
  try { proud = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); }
  catch { s.bezKamery = true; s.chyba = 'Kamera není povolená. Kód opiš ručně.'; if (stavListu() === s) kresliList(); return; }
  s.uklid?.();
  let bezi = true;
  s.uklid = () => { bezi = false; proud.getTracks().forEach((t) => t.stop()); };
  if (stavListu() !== s || !video.isConnected) return s.uklid();
  video.srcObject = proud;
  const cteni = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a'] });
  const krok = async () => {
    if (!bezi) return;
    if (!video.isConnected) return s.uklid();
    try { const k = await cteni.detect(video); if (k.length && bezi) { s.uklid(); navigator.vibrate?.(60); return hledejKod(k[0].rawValue, s); } } catch { /* kamera se teprve rozbíhá */ }
    setTimeout(krok, 200);
  };
  krok();
}
async function hledejKod(kod, s) {
  s.uklid?.();
  Object.assign(s, { kod, hleda: true, chyba: '', nenasel: false }); kresliList();
  try {
    const j = data.moje.find((x) => x.id === 'ean:' + kod) || (await F.podleKodu(kod));
    if (stavListu() !== s) return;
    s.hleda = false;
    if (!j) { s.chyba = 'Tenhle výrobek databáze nezná.'; s.nenasel = true; s.bezKamery = true; return kresliList(); }
    listy[listy.length - 1] = { pohled: listDetail, s: { jidlo: j, g: j.porce[0].g, chod: s.chod, ulozMoje: true } };
    kresliList();
  } catch (e) { if (stavListu() === s) { s.hleda = false; s.bezKamery = true; s.chyba = e.message; kresliList(); } }
}

// ---------- pohyb, váha, cíl ----------
const listPohyb = () => ({
  nadpis: 'Pohyb navíc',
  telo: html`<form data-f="pohyb"><section class="karta"><label class="pole">Co<select name="co">${V.POHYB.map(([n], i) => html`<option value="${i}">${n}</option>`)}</select></label>
    ${pole('min', 'Kolik minut', '', 'required placeholder="např. 45"')}</section><p><small>K jídlu se přičte jen polovina spálených kalorií, protože se běžně přeceňují.</small></p>
    <p class="chyba" hidden></p><button class="tl hlavni siroke">Uložit</button></form>`,
});
// ---------- procházka ----------
const kcalChuze = (min, km) => V.spaleno(V.metChuze(km > 0 && min > 0 ? km / (min / 60) : 0), min, kg());
function mereniChuze() {
  const p = CH.bezi(), min = CH.minuty(p), v = CH.rychlost(p), km = v ? (v * min) / 60 : 0;
  return { min, v, km, kcal: kcalChuze(min, km) };
}
const obsahChuze = () => {
  const m = mereniChuze();
  return html`<div class="stat cisla"><div><small>Čas</small><b>${f0(m.min)} min</b></div><div><small>Vzdálenost</small><b>${m.v ? `${f1(m.km)} km` : '–'}</b></div><div><small>Spáleno asi</small><b>${f0(m.kcal)} kcal</b></div></div>
    <p style="margin-top:12px"><small>${CH.chybaPolohy || (m.v ? `Rychlost ${f1(m.v)} km/h.` : 'Rychlost ukážu po pár minutách chůze venku.')}</small></p>`;
};
const listChuze = () => ({
  nadpis: 'Procházka',
  telo: html`<section class="karta" id="chuze">${CH.bezi() && obsahChuze()}</section>
    <button class="tl siroke" data-a="doKapsy">Dát do kapsy</button>
    <p style="margin-top:10px"><small>Displej zčerná, ale zůstane zapnutý, jinak telefon polohu nepustí. Když ho zhasneš, čas poběží dál a rychlost se vezme z toho, co se stihlo změřit.</small></p>
    <button class="tl hlavni siroke" data-a="konecChuze">Ukončit procházku</button>`,
});
const listKonecChuze = (s) => ({
  nadpis: 'Konec procházky',
  telo: html`<form data-f="chuze"><section class="karta"><div class="dva">${pole('min', 'Minut', f0(s.min).replace(/\s/g, ''), 'required')}${pole('km', 'Kilometrů', s.km ? naInput(Math.round(s.km * 10) / 10) : '', 'placeholder="nevím"')}</div>
    <p><small>${s.km ? 'Vzdálenost je odhad z polohy, můžeš ji opravit.' : 'Vzdálenost se nezměřila. Když ji znáš z map nebo hodinek, dopiš ji, výpočet bude přesnější.'}</small></p><div id="chuzeKcal">${souhrnChuze(s.min, s.km)}</div></section>
    <p class="chyba" hidden></p><button class="tl hlavni siroke">Uložit</button><button type="button" class="tl siroke nebezpeci" style="margin-top:12px" data-a="zahodChuzi">Zahodit</button></form>`,
});
function souhrnChuze(min, km) {
  const k = kcalChuze(min || 0, km || 0);
  return html`<div class="radek mezi"><span>Spáleno navíc asi</span><b class="cisla">${f0(k)} kcal</b></div><small>K dnešnímu jídlu se přičte ${f0(k / 2)} kcal, tedy polovina, protože se spálené kalorie běžně přeceňují.</small>`;
}
function obnovChuzi() {
  if (!CH.bezi() || document.hidden) return;
  const c = $('#chuze'), m = $('[data-chuze=min]');
  if (c) c.innerHTML = obsahChuze().t;
  if (m) m.textContent = f0(CH.minuty(CH.bezi()));
}
setInterval(obnovChuzi, 5000);
const listVazeni = (s) => ({
  nadpis: s.v ? 'Upravit vážení' : 'Zapsat váhu',
  telo: html`<form data-f="vazeni"><section class="karta"><div class="dva">${pole('kg', 'Váha (kg)', naInput(s.v?.kg), 'required')}
    <label class="pole">Datum<input type="date" name="d" value="${s.v?.d || dnes()}" max="${dnes()}" required></label></div>
    <details ${new Html(s.v?.tuk || data.vahy.some((x) => x.tuk) ? 'open' : '')}><summary>Údaje z chytré váhy</summary>${poleVahy(s.v || {})}</details></section>
    <p><small>Nejlíp ráno po toaletě, před snídaní. Stačí dvakrát až třikrát týdně.</small></p>
    <p class="chyba" hidden></p><button class="tl hlavni siroke">Uložit</button>
    ${s.v && data.vahy.length > 1 && html`<button type="button" class="tl siroke nebezpeci" style="margin-top:12px" data-a="smazVazeni">Smazat vážení</button>`}</form>`,
});
const listCil = () => {
  const z = data.cil ? Math.max(0, kg() - data.cil.vaha) : '';
  return {
    nadpis: 'Můj cíl',
    telo: html`<form data-f="cil"><section class="karta"><p>Teď vážíš ${f1(kg())} kg.</p>${poleCile(z && f1(z), data.cil?.mesicu || 6)}<div id="nahledCile"></div></section>
      <p class="chyba" hidden></p><button class="tl hlavni siroke">Uložit cíl</button>
      ${data.cil && html`<button type="button" class="tl siroke" style="margin-top:12px" data-a="zrusCil">Zrušit cíl, jen udržovat váhu</button>`}</form>`,
    po: nahledCile,
  };
};
function nahledCile() {
  const f = $('form[data-f=cil]'); if (!f) return;
  const kam = $('#nahledCile');
  try {
    const cil = ctiCil(new FormData(f), kg(), data.profil.vyska), p = planTed(cil);
    kam.innerHTML = html`<div class="radek mezi"><span>Denně můžeš sníst</span><b class="cisla" style="font-size:1.4rem">${f0(p.kcal)} kcal</b></div>${popisPlanu(p, cil)}`.t;
  } catch (e) { kam.innerHTML = html`<div class="rada ne">${typeof e === 'string' ? e : 'Zkontroluj zadání.'}</div>`.t; }
}
const listProc = () => {
  const p = planTed(), c = V.ziviny(data.profil, kg(), p.kcal), r = (n, x, pozn) => html`<div class="polozka"><span class="roste">${n}<small>${pozn}</small></span><b class="kc cisla">${x}</b></div>`;
  const tuk = V.posledniTuk(data.vahy);
  return {
    nadpis: 'Jak se to počítá',
    telo: html`<section class="karta">
      ${r('Klidový výdej', f0(p.klid) + ' kcal', `Mifflin-St Jeor podle váhy ${f1(p.kg)} kg, výšky a věku${tuk ? `, upřesněný o tuk ${f1(tuk)} %` : ''}`)}
      ${r('S prací a sportem', f0(p.celkem) + ' kcal', `${V.PRACE[data.profil.prace].nazev.toLowerCase()} práce${p.sport > 0 ? `, sport průměrně ${f0(p.sport)} kcal denně` : ', bez sportu'}${data.korekce !== 1 ? `, opraveno podle skutečnosti na ${f0(data.korekce * 100)} %` : ''}`)}
      ${r('Ubrat kvůli cíli', '−' + f0(p.schodek) + ' kcal', '1 kg tuku je zhruba 7 700 kcal')}
      ${r('Denně můžeš sníst', f0(p.kcal) + ' kcal', p.schodek ? `vychází asi ${f0(p.tydne * 1000)} g dolů za týden` : 'na udržení váhy')}
    </section>${popisPlanu(p, data.cil)}
    <section class="karta" style="margin-top:12px"><h2>Živiny na den</h2>
      ${r('Bílkoviny', c.b + ' g', '1,4 g na kg váhy, při hubnutí chrání svaly')}
      ${r('Tuky', c.t + ' g', `${f0((900 * c.t) / c.kcal)} % energie; doporučení EFSA je 20 až 35 %`)}
      ${r('Sacharidy', c.s + ' g', `zbytek, ${f0((400 * c.s) / c.kcal)} % energie; doporučení EFSA je 45 až 60 %`)}
      ${r('Vláknina', 'aspoň 25 g', 'EFSA i WHO')}
      ${r('Přidaný cukr', 'max ' + c.vc + ' g', 'WHO: pod 10 % energie')}
      ${r('Nasycené tuky', 'max ' + c.n + ' g', 'WHO: nejvýš 10 % energie')}
      ${r('Sůl', 'max 5 g', 'WHO')}
      ${r('Pití', f1(c.voda / 1000) + ' l', 'EFSA doporučuje 2,5 l muži a 2 l ženě, asi pětina je v jídle')}
    </section><p><small>Je to odhad pro zdravé dospělé, ne lékařská rada. Aplikace nikdy nenabídne méně než ${f0(V.minimumKcal(data.profil.pohlavi))} kcal denně ani hubnutí rychlejší než 1 % váhy týdně.</small></p>`,
  };
};

// ---------- Přehled ----------
function obrPrehled() {
  const dny = Array.from({ length: 7 }, (_, i) => V.posunDen(dnes(), i - 6));
  const r = dny.map((d) => ({ d, s: V.soucet(den(d).j), c: cileSPohybem(d) }));
  const plne = r.filter((x) => x.s.kcal > 0 && x.d !== dnes());
  const pr = (k) => plne.reduce((a, x) => a + x.s[k], 0) / plne.length, pc = (k) => plne.reduce((a, x) => a + x.c[k], 0) / plne.length;
  const tab = [['Bílkoviny', 'b', 'aspoň', 0.9], ['Vláknina', 'v', 'aspoň', 0.9], ['Přidaný cukr', 'vc', 'max', 1.05], ['Nasycené tuky', 'n', 'max', 1.05], ['Sůl', 'sul', 'max', 1.05]];
  const p = planTed(), sk = V.skutecnyVydej(data.dny, data.vahy, dnes(), p.celkem / data.korekce);
  return html`<h1>Přehled za 7 dní</h1>
  ${kartaTydne()}
  <section class="karta"><h2>Kalorie po dnech</h2>${grafDnu(r)}</section>
  ${plne.length ? html`<section class="karta"><div class="stat"><div><b class="cisla">${f0(pr('kcal'))}</b><small>kcal denně v průměru</small></div><div><b class="cisla">${plne.filter((x) => x.s.kcal <= x.c.kcal * 1.05).length} z ${plne.length}</b><small>dnů podle plánu</small></div><div><b class="cisla">${f0(pr('kcal') - pc('kcal'))}</b><small>kcal proti plánu denně</small></div></div></section>
  <section class="karta"><h2>Skladba jídla proti doporučení</h2>
    ${tab.map(([n, k, typ, mez]) => { const x = pr(k), z = pc(k), ok = typ === 'max' ? x <= z * mez : x >= z * mez; return html`<div class="polozka"><span class="roste">${n}<small class="cisla">${f1(x)} g denně, ${typ} ${f0(z)} g</small></span><span class="rada ${ok ? 'ano' : 'pozor'}" style="margin:0">${ok ? 'Dobré' : typ === 'max' ? 'Moc' : 'Málo'}</span></div>`; })}
    <p style="margin-top:10px"><small>Průměr z ${plne.length} zapsaných dnů bez dneška.</small></p></section>`
    : html`<section class="karta"><p>Až zapíšeš první celý den, uvidíš tady průměry a skladbu jídla.</p></section>`}
  <section class="karta"><h2>Tvůj skutečný výdej</h2>${sk.hotovo ? html`
    <p>Podle zápisů a váhy pálíš asi <b class="cisla">${f0(sk.vydej)} kcal</b> denně, vzorec říká ${f0(p.celkem / data.korekce)} kcal.</p>
    ${Math.abs(sk.korekce - data.korekce) >= 0.02 ? html`<button class="tl siroke" data-a="korekce" data-x="${sk.korekce}">Zpřesnit plán (o ${f0(Math.abs(p.celkem * (sk.korekce / data.korekce - 1)))} kcal ${sk.korekce > data.korekce ? 'víc' : 'míň'})</button><small>Rozdíl může být i v nezapsaném jídle.</small>` : html`<small>Plán tomu odpovídá.</small>`}`
    : html`<p>Vzorce se u konkrétního člověka pletou i o 10 %. Po dvou týdnech zapisování plán zpřesním podle skutečnosti.</p><small class="cisla">Zatím ${sk.dniCelkem} z 12 dnů jídla a ${sk.vahCelkem} z 5 vážení${sk.vahCelkem >= 5 && sk.rozpeti < 14 ? ' (musí být přes 14 dnů)' : ''}.</small>`}</section>`;
}
function grafDnu(r) {
  const S = 340, H = 170, max = Math.max(...r.map((x) => Math.max(x.s.kcal, x.c.kcal))) * 1.12, y = (v) => H - (v / max) * H, sl = S / 7;
  const cil = r[6].c.kcal;
  return html`<div class="graf" data-graf="${JSON.stringify(r.map((x, i) => ({ x: (i + 0.5) * sl, t: `${datumCesky(x.d)}: ${f0(x.s.kcal)} kcal, plán ${f0(x.c.kcal)}` })))}" data-sirka="${S}">
    <svg viewBox="0 -14 ${S} ${H + 38}" role="img" aria-label="Kalorie za posledních 7 dní">
    ${r.map((x, i) => { const v = Math.max(0, H - y(x.s.kcal)), k = Math.min(4, v); return html`<path fill="var(--rada1)" d="M${(i + 0.5) * sl - 12} ${H}v${-(v - k)}q0 ${-k} ${k} ${-k}h${24 - 2 * k}q${k} 0 ${k} ${k}v${v - k}z"/><text x="${(i + 0.5) * sl}" y="${H + 18}" text-anchor="middle">${new Date(x.d + 'T12:00').toLocaleDateString('cs-CZ', { weekday: 'short' })}</text>`; })}
    <line x1="0" x2="${S}" y1="${H}" y2="${H}" stroke="var(--linka)"/>
    <line x1="0" x2="${S}" y1="${y(cil)}" y2="${y(cil)}" stroke="var(--ink2)" stroke-width="1.5" stroke-dasharray="6 4"/>
    <text x="0" y="${y(cil) - 5}">plán ${f0(cil)} kcal</text></svg></div>`;
}

// ---------- Váha ----------
function obrVaha() {
  const t = V.trend(data.vahy), posl = t[t.length - 1], prv = t[0], c = data.cil;
  const od = rozsahVahy ? V.posunDen(dnes(), -rozsahVahy) : '0000';
  const vyber = t.filter((x) => x.d >= od), sTukem = vyber.filter((x) => x.tuk);
  return html`<h1>Váha</h1>
  <section class="karta"><div class="stat"><div><b class="cisla">${f1(posl.trend)}</b><small>kg, trend</small></div>
    <div><b class="cisla">${f1(posl.trend - (c?.od.kg ?? prv.kg))}</b><small>kg od začátku</small></div>
    ${c ? html`<div><b class="cisla">${f1(Math.max(0, posl.trend - c.vaha))}</b><small>kg do cíle</small></div>` : html`<div><b class="cisla">${f1(V.bmi(posl.trend, data.profil.vyska))}</b><small>BMI</small></div>`}</div>
    <button class="tl hlavni siroke" style="margin-top:14px" data-a="vazeni">Zapsat váhu</button></section>
  <section class="karta"><div class="cipy" style="margin-top:0">${[[30, '30 dní'], [90, '3 měsíce'], [0, 'Vše']].map(([n, x]) => html`<button class="cip" data-a="rozsah" data-x="${n}" aria-pressed="${rozsahVahy === n}">${x}</button>`)}</div>
    ${vyber.length > 1 ? grafVahy(vyber, 'kg', c) : html`<p>Graf se ukáže po druhém vážení.</p>`}
    <small>Ze dne na den dělá voda klidně kilo nahoru nebo dolů. Řiď se trendem.</small></section>
  ${sTukem.length > 1 && html`<section class="karta"><h2>Tuk v těle (%)</h2>${grafVahy(sTukem, 'tuk')}</section>`}
  ${kartaPasu()}
  <section class="karta radek"><div class="roste"><h2>Fotky postavy</h2><small>Změnu na nich poznáš dřív než na váze. Zůstávají jen v telefonu.</small></div><button class="tl" data-a="fotky">Otevřít</button></section>
  <section class="karta"><h2>Vážení</h2>${[...t].reverse().slice(0, 60).map((x) => html`<button class="polozka" data-a="vazeni" data-x="${x.d}"><span class="roste">${datumCesky(x.d, true)}<small class="cisla">${[x.tuk && `tuk ${f1(x.tuk)} %`, x.voda && `voda ${f1(x.voda)} %`, x.svaly && `svaly ${f1(x.svaly)} kg`, x.kosti && `kosti ${f1(x.kosti)} kg`, x.visc && `visc. tuk ${f1(x.visc)}`].filter(Boolean).join(', ')}</small></span><b class="kc cisla">${f1(x.kg)} kg</b></button>`)}</section>`;
}
function kartaPasu() {
  const p = data.pas, posl = p[p.length - 1], v = posl && V.posudekPasu(posl.cm, data.profil.vyska);
  return html`<section class="karta"><div class="radek mezi"><h2>Obvod pasu</h2><button class="odkaz" data-a="pas">Zapsat</button></div>
    ${posl ? html`<p style="margin:4px 0"><b class="cisla" style="font-size:1.35rem">${f1(posl.cm)} cm</b>${p.length > 1 && html`<span class="cisla ink2"> ${posl.cm <= p[0].cm ? '−' : '+'}${f1(Math.abs(posl.cm - p[0].cm))} cm od začátku</span>`}</p>
      ${!data.profil.tehotenstvi && html`<div class="rada ${v.typ}">${v.text}${v.cil && ` Zdravé je pod ${v.cil + 1} cm, tedy polovinu výšky.`}</div>`}
      ${p.length > 1 && html`<div style="margin-top:12px">${grafVahy(p, 'cm')}</div>`}
      <details><summary>Všechna měření</summary>${[...p].reverse().map((x) => html`<button class="polozka" data-a="pas" data-x="${x.d}"><span class="roste">${datumCesky(x.d, true)}</span><b class="cisla">${f1(x.cm)} cm</b></button>`)}</details>`
      : html`<p style="margin:4px 0 0"><small>Tuk na břiše škodí nejvíc a pas často ubývá, i když váha stojí. Stačí změřit jednou za dva týdny.</small></p>`}</section>`;
}
const listPas = (s) => ({
  nadpis: 'Obvod pasu',
  telo: html`<form data-f="pas"><section class="karta"><div class="dva">${pole('cm', 'Pas (cm)', naInput(s.v?.cm), 'required')}<label class="pole">Datum<input type="date" name="d" value="${s.v?.d || dnes()}" max="${dnes()}" required></label></div>
    <p><small>Metr veď v půlce mezi spodním žebrem a kyčlí, těsně nad pupkem. Normálně vydechni a břicho nezatahuj.</small></p></section>
    <p class="chyba" hidden></p><button class="tl hlavni siroke">Uložit</button>
    ${s.v && html`<button type="button" class="tl siroke nebezpeci" style="margin-top:12px" data-a="smazPas">Smazat měření</button>`}</form>`,
});
// Fotky se načtou z telefonu až při otevření a adresy se po zavření uvolní.
const popisFotky = (x) => `${datumCesky(x.d, true)}${x.kg ? `, ${f1(x.kg)} kg` : ''}`;
const listFotky = (s) => {
  const f = s.fotky, vyber = (k) => html`<label class="pole"><select data-z="${k}" aria-label="${k === 'a' ? 'Fotka vlevo' : 'Fotka vpravo'}">${f.map((x) => html`<option value="${x.id}" ${new Html(x.id === s[k] ? 'selected' : '')}>${datumCesky(x.d, true)}</option>`)}</select></label>`;
  return {
    nadpis: 'Fotky postavy',
    telo: html`<div class="dva" style="gap:10px;margin-bottom:12px"><label class="tl hlavni">Vyfotit<input type="file" accept="image/*" capture="environment" data-postava hidden></label><label class="tl">Vybrat fotku<input type="file" accept="image/*" data-postava hidden></label></div>
      ${s.chyba && html`<p class="chyba" role="alert">${s.chyba}</p>`}
      ${!f ? html`<div class="toci"></div>` : !f.length ? html`<section class="karta"><p>Zatím tu nic není. Foť se vždycky stejně: ráno, stejné místo, světlo i vzdálenost, zepředu a z boku. Stačí jednou za měsíc.</p></section>`
        : html`${f.length > 1 && html`<section class="karta"><h2>Porovnání</h2><div class="dva">${vyber('a')}${vyber('b')}${['a', 'b'].map((k) => html`<img class="postava" src="${s.url[s[k]]}" alt="Fotka ${popisFotky(f.find((x) => x.id === s[k]))}">`)}</div></section>`}
        <section class="karta"><h2>Všechny</h2><div class="mrizka">${[...f].reverse().map((x) => html`<button data-a="fotka1" data-x="${x.id}"><img class="postava" src="${s.url[x.id]}" alt=""><small>${popisFotky(x)}</small></button>`)}</div></section>`}
      <p><small>Fotky jsou jen v tomhle telefonu, nikam se neposílají a v běžné záloze nejsou. Při výměně telefonu nebo smazání dat Chromu by zmizely, proto si je ulož zvlášť.</small></p>
      ${f?.length > 0 && html`<button class="tl siroke" data-a="fotkyZaloha">Uložit zálohu fotek</button>`}`,
  };
};
async function nactiFotky(s) {
  try {
    const f = await FP.vsechny();
    for (const u of Object.values(s.url || {})) URL.revokeObjectURL(u);
    s.url = Object.fromEntries(f.map((x) => [x.id, URL.createObjectURL(x.blob)]));
    s.uklid = () => Object.values(s.url).forEach((u) => URL.revokeObjectURL(u));
    s.fotky = f;
    if (!f.some((x) => x.id === s.a)) s.a = f[0]?.id;
    if (!f.some((x) => x.id === s.b) || s.nova) { s.b = f[f.length - 1]?.id; s.nova = false; }
  } catch { s.fotky ||= []; s.chyba = 'Fotky se nepovedlo načíst.'; }
  if (stavListu() === s) kresliList(true); else if (!listy.some((l) => l.s === s)) s.uklid?.();
}
const listFotka = (s) => ({ nadpis: popisFotky(s.f), telo: html`<img class="fotka" style="max-height:none" src="${s.src}" alt="Fotka postavy"><button class="tl siroke nebezpeci" style="margin-top:12px" data-a="fotkaSmaz">Smazat fotku</button>` });
function grafVahy(b, klic, cil) {
  const S = 340, H = 180, L = 34, P = 40;
  const d0 = b[0].d, dni = Math.max(1, V.rozdilDni(d0, b[b.length - 1].d));
  const x = (d) => L + (V.rozdilDni(d0, d) / dni) * (S - L - P);
  const naPlanu = (d) => { const c = V.rozdilDni(cil.od.d, cil.datum); return c > 0 ? cil.od.kg + (cil.vaha - cil.od.kg) * Math.min(1, Math.max(0, V.rozdilDni(cil.od.d, d) / c)) : cil.vaha; };
  const hod = (z) => (klic === 'kg' ? z.trend : z[klic]);
  const planOd = cil && (cil.od.d > d0 ? cil.od.d : d0), posl = b[b.length - 1];
  const sPlanem = cil && planOd < posl.d;
  const vse = [...b.map((z) => z[klic]), ...b.map(hod), ...(sPlanem ? [naPlanu(planOd), naPlanu(posl.d)] : [])];
  let mn = Math.min(...vse), mx = Math.max(...vse);
  const krok = [0.5, 1, 2, 5, 10, 20].find((k) => (mx - mn) / k <= 4) || 50;
  mn = Math.floor(mn / krok) * krok; mx = Math.max(mn + krok, Math.ceil(mx / krok) * krok);
  const y = (v) => H - ((v - mn) / (mx - mn)) * H;
  const osy = []; for (let v = mn; v <= mx + 1e-9; v += krok) osy.push(v);
  const j = klic === 'tuk' ? '%' : klic;
  return html`${klic === 'kg' && html`<div class="legenda"><span><i style="border-color:var(--rada1)"></i>trend</span><span><i class="tecka" style="background:var(--ink2);opacity:.55"></i>vážení</span>${sPlanem && html`<span><i style="border-color:var(--ink2);border-top-style:dashed"></i>plán k cíli</span>`}</div>`}
  <div class="graf" data-sirka="${S}" data-graf="${JSON.stringify(b.map((z) => ({ x: x(z.d), t: `${datumCesky(z.d)}: ${f1(z[klic])} ${j}${klic === 'kg' ? `, trend ${f1(z.trend)}` : ''}${sPlanem && z.d >= planOd ? `, plán ${f1(naPlanu(z.d))}` : ''}` })))}">
  <svg viewBox="0 -10 ${S} ${H + 34}" role="img" aria-label="Vývoj: ${{ kg: 'váha', tuk: 'tuk', cm: 'pas' }[klic]}, naposledy ${f1(hod(posl))} ${j}">
    ${osy.map((v) => html`<line x1="${L}" x2="${S - P}" y1="${y(v)}" y2="${y(v)}" stroke="var(--linka)"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${f1(v)}</text>`)}
    ${klic === 'kg' && b.map((z) => html`<circle cx="${x(z.d)}" cy="${y(z.kg)}" r="3" fill="var(--ink2)" opacity=".45"/>`)}
    ${sPlanem && html`<line x1="${x(planOd)}" y1="${y(naPlanu(planOd))}" x2="${x(posl.d)}" y2="${y(naPlanu(posl.d))}" stroke="var(--ink2)" stroke-width="1.5" stroke-dasharray="6 4"/>`}
    <polyline fill="none" stroke="var(--rada1)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${b.map((z) => `${x(z.d).toFixed(1)},${y(hod(z)).toFixed(1)}`).join(' ')}"/>
    <circle cx="${x(posl.d)}" cy="${y(hod(posl))}" r="4.5" fill="var(--rada1)" stroke="var(--karta)" stroke-width="2"/>
    <text x="${x(posl.d) + 8}" y="${y(hod(posl)) + 4}" style="fill:var(--ink);font-weight:700">${f1(hod(posl))}</text>
    <text x="${L}" y="${H + 20}">${datumCesky(d0)}</text><text x="${S - P}" y="${H + 20}" text-anchor="end">${datumCesky(posl.d)}</text>
  </svg></div>`;
}
function zapojGrafy(kde) {
  for (const g of kde.querySelectorAll('[data-graf]')) {
    const b = JSON.parse(g.dataset.graf), S = Number(g.dataset.sirka);
    const ukaz = (e) => {
      const r = g.getBoundingClientRect(), px = ((e.clientX - r.left) / r.width) * S;
      const n = b.reduce((a, z) => (Math.abs(z.x - px) < Math.abs(a.x - px) ? z : a));
      let bub = $('.bublina', g);
      if (!bub) { bub = document.createElement('div'); bub.className = 'bublina'; g.append(bub); }
      bub.textContent = n.t;
      const pul = bub.offsetWidth / 2;
      bub.style.left = Math.min(r.width - pul, Math.max(pul, (n.x / S) * r.width)) + 'px';
    };
    g.addEventListener('pointermove', ukaz); g.addEventListener('pointerdown', ukaz);
    g.addEventListener('pointerleave', () => $('.bublina', g)?.remove());
  }
}

// ---------- Profil ----------
function obrProfil() {
  const p = data.profil, pl = planTed();
  return html`<h1>${p.jmeno || 'Profil'}</h1>
  <section class="karta"><div class="radek mezi"><h2>Cíl</h2><button class="odkaz" data-a="cil">Změnit</button></div>
    ${popisPlanu(pl, data.cil)}<div class="radek mezi" style="margin-top:10px"><span>Denní příjem</span><b class="cisla">${f0(pl.kcal)} kcal</b></div>
    ${(pl.stav === 'moc-rychle' || pl.tempo === 'rychle') && pl.klidneDatum && html`<button class="tl siroke" style="margin-top:10px" data-a="bezpecneDatum" data-x="${pl.klidneDatum}">Dát si klidnější termín: ${datumCesky(pl.klidneDatum, true)}</button>`}</section>
  <section class="karta"><div class="radek mezi"><h2>Údaje o tobě</h2><button class="odkaz" data-a="profil">Změnit</button></div>
    <p>${V.vek(p, dnes())} let, ${f0(p.vyska)} cm, ${V.PRACE[p.prace].nazev.toLowerCase()} práce, sport ${f1(Object.values(p.sport).reduce((a, b) => a + b, 0))} h týdně</p></section>
  <section class="karta"><div class="radek mezi"><h2>Moje jídla</h2><span><button class="odkaz" data-a="novyRecept">Recept</button><button class="odkaz" data-a="vlastni" data-x="">Podle obalu</button></span></div>
    ${data.moje.length ? data.moje.map((j) => html`<button class="polozka" data-a="mojeUprav" data-x="${j.id}"><span class="roste n">${j.nazev}<small class="cisla">${popisMnozstvi(j, j.porce[0].g)}</small></span><span class="kc cisla">${f0((j.kcal * j.porce[0].g) / 100)} kcal</span></button>`) : html`<p class="ink2">Zatím žádná. Přidat můžeš výrobek podle obalu nebo vlastní recept.</p>`}
    ${(data.moje.length > 0 || data.sestavy.length > 0) && html`<button class="tl siroke" data-a="sdiletJidla">Poslat moje jídla do jiného telefonu</button>`}</section>
  <section class="karta"><div class="radek mezi"><h2>Celá jídla</h2><button class="odkaz" data-a="novaSestava">Přidat</button></div>
    ${data.sestavy.length ? data.sestavy.map((x) => html`<button class="polozka" data-a="sestavaUprav" data-x="${x.id}"><span class="roste n">${x.nazev}<small>${chodNazev(x.chod)}: ${x.pol.map((p) => p.nazev).join(', ')}</small></span><span class="kc cisla">${f0(kcalSlozek(x.pol))} kcal</span></button>`) : html`<p class="ink2">Zatím žádné. Zapiš třeba snídani a pod ní dej „Uložit celé na příště“.</p>`}</section>
  <section class="karta"><h2>Přejedení</h2>
    <label class="zaskrt"><input type="checkbox" data-z="vyrovnat" ${new Html(data.nast.vyrovnat ? 'checked' : '')}><span>Rozložit ho do dalších dnů</span></label>
    <p style="margin:0"><small>Nejvýš 200 kcal denně, nikdy pod zdravé minimum. Co se za týden nevyrovná, se odpustí.</small></p></section>
  <section class="karta"><h2>Rozpoznání jídla z fotky</h2>
    <label class="zaskrt"><input type="checkbox" data-z="fotoZap" ${new Html(data.nast.foto ? 'checked' : '')}><span>Ukazovat tlačítko fotky</span></label>
    ${data.nast.foto && html`<p><small>Odhad dělá Claude přes tvoje předplatné. Kdo Claude nemá, tlačítko si vypne; všechno ostatní funguje bez něj.</small></p>`}</section>
  <section class="karta"><h2>Záloha</h2><p><small>Data jsou jen v tomhle telefonu. Občas si je ulož jinam, třeba na Disk. Fotky postavy v záloze nejsou, ukládají se zvlášť u nich.</small></p>
    <div class="dva" style="gap:10px"><button class="tl" data-a="zalohovat">Uložit zálohu</button><button class="tl" data-a="importovat">Nahrát</button></div></section>
  <section class="karta"><button class="odkaz" data-a="procTolik">Jak se to počítá a z čeho</button><br><button class="odkaz nebezpeci" style="color:var(--ne)" data-a="smazVse">Smazat všechna data</button></section>`;
}
const listProfil = () => ({ nadpis: 'Údaje o tobě', telo: html`<form data-f="profil" novalidate>${castiProfilu(data.profil)}<p class="chyba" hidden></p><button class="tl hlavni siroke">Uložit</button></form>` });
const listPotvrd = (s) => ({ nadpis: s.nadpis, telo: html`<section class="karta"><p>${s.text}</p><button class="tl siroke nebezpeci" data-a="potvrdit">${s.tlacitko}</button><button class="tl siroke" style="margin-top:10px" data-a="zpet">Nechat být</button></section>` });

async function predejSoubor(obsah, jmeno) {
  const soubor = new File([JSON.stringify(obsah)], jmeno, { type: 'text/plain' });
  if (navigator.canShare?.({ files: [soubor] })) {
    try { await navigator.share({ files: [soubor] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(soubor); a.download = jmeno; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

// Nahraná data projdou kontrolou, aby poškozený soubor nerozbil aplikaci.
const cis0 = (x, max = 1e5) => Math.min(max, Math.max(0, Number(x) || 0));
const jeDatum = (d) => /^\d{4}-\d\d-\d\d$/.test(d);
function cisteJidlo(j) {
  if (!j?.nazev || !j.id) return null;
  const o = { id: String(j.id), nazev: String(j.nazev).slice(0, 80), kategorie: 'Moje', znacky: '' };
  for (const k of V.ZIVINY) o[k] = cis0(j[k], 900);
  o.porce = (Array.isArray(j.porce) ? j.porce : []).map((p) => ({ nazev: String(p.nazev || 'porce').slice(0, 30), g: cis0(p.g, 5000) })).filter((p) => p.g > 0);
  if (!o.porce.length) o.porce = [{ nazev: '100 g', g: 100 }];
  if (j.ml) o.ml = true;
  if (Array.isArray(j.recept?.suroviny)) {
    const suroviny = j.recept.suroviny.map(cistaSlozka).filter(Boolean);
    if (suroviny.length) o.recept = { suroviny, porci: Math.max(0.5, cis0(j.recept.porci, 100)), hotovo: cis0(j.recept.hotovo, 50000) || null };
  }
  return o;
}
function cistaSlozka(x) {
  if (!x?.nazev || !x.id) return null;
  const o = { id: String(x.id), nazev: String(x.nazev).slice(0, 80), g: cis0(x.g, 50000) };
  for (const k of V.ZIVINY) o[k] = cis0(x[k], x.bezG ? 6000 : 900);
  for (const k of ['ml', 'bezG', 'piti']) if (x[k]) o[k] = true;
  return o;
}
const jeChod = (c) => V.CHODY.some((z) => z.id === c);
const cistaSestava = (x) => { const pol = (Array.isArray(x?.pol) ? x.pol : []).map(cistaSlozka).filter(Boolean); return x?.id && x.nazev && pol.length ? { id: String(x.id), nazev: String(x.nazev).slice(0, 80), chod: jeChod(x.chod) ? x.chod : 'obed', pol } : null; };
const cistyPlan = (p) => (Array.isArray(p?.dny) ? {
  lidi: Math.min(20, Math.max(1, Number(p.lidi) || 1)), dvakrat: !!p.dvakrat, koupeno: (Array.isArray(p.koupeno) ? p.koupeno : []).map(String),
  dny: p.dny.filter((x) => jeDatum(x?.d)).map((x) => ({ d: x.d, j: (Array.isArray(x.j) ? x.j : []).filter((q) => q?.id && jeChod(q.chod)).map((q) => ({ id: String(q.id), nazev: String(q.nazev || '').slice(0, 80), g: cis0(q.g, 5000), chod: q.chod })) })),
} : null);
function cistaData(d) {
  const v = prazdna(), p = d.profil;
  const vahy = (d.vahy || []).filter((x) => jeDatum(x.d) && x.kg >= 30 && x.kg <= 300)
    .map((x) => Object.fromEntries(Object.entries(x).filter(([k, h]) => k === 'd' || (['kg', 'tuk', 'voda', 'svaly', 'kosti', 'visc'].includes(k) && Number.isFinite(h)))));
  if (!vahy.length || !V.PRACE[p?.prace] || !['m', 'z'].includes(p.pohlavi) || !(p.rok > 1900) || !(p.vyska >= 120 && p.vyska <= 230)) throw 'Záloha je poškozená, chybí v ní profil nebo váha.';
  v.profil = { jmeno: String(p.jmeno || '').slice(0, 40), pohlavi: p.pohlavi, rok: Number(p.rok), vyska: Number(p.vyska), prace: p.prace, tehotenstvi: !!p.tehotenstvi, sport: Object.fromEntries(Object.keys(V.SPORT).map((k) => [k, cis0(p.sport?.[k], 40)])) };
  v.vahy = vahy;
  const c = d.cil;
  if (c && jeDatum(c.datum) && jeDatum(c.od?.d) && c.vaha > 30 && c.od.kg > 30) v.cil = { vaha: Number(c.vaha), datum: c.datum, od: { d: c.od.d, kg: Number(c.od.kg) }, mesicu: cis0(c.mesicu, 24) };
  for (const [k, x] of Object.entries(d.dny || {})) {
    if (!jeDatum(k)) continue;
    const n = (v.dny[k] = { j: [], voda: cis0(x.voda), pohyb: [] });
    for (const q of x.j || []) {
      const o = { id: String(q.id || ''), nazev: String(q.nazev || '').slice(0, 80), g: cis0(q.g), chod: V.CHODY.some((z) => z.id === q.chod) ? q.chod : 'obed' };
      for (const z of V.ZIVINY) o[z] = cis0(q[z]);
      for (const z of ['bezG', 'ml']) if (q[z]) o[z] = true;
      if (q.piti) o.piti = cis0(q.piti);
      n.j.push(o);
    }
    for (const q of x.pohyb || []) n.pohyb.push({ nazev: String(q.nazev || '').slice(0, 40), min: cis0(q.min, 1440), kcal: cis0(q.kcal) });
    if (x.cil?.kcal > 0) n.cil = Object.fromEntries(['kcal', 'b', 't', 's', 'v', 'vc', 'n', 'sul', 'voda', ...(x.cil.vyr > 0 ? ['vyr'] : [])].map((z) => [z, cis0(x.cil[z])]));
  }
  v.moje = (d.moje || []).map(cisteJidlo).filter(Boolean);
  v.oblibene = (d.oblibene || []).map(String);
  v.korekce = d.korekce >= 0.85 && d.korekce <= 1.15 ? d.korekce : 1;
  v.nast = { foto: d.nast?.foto !== false, vyrovnat: d.nast?.vyrovnat !== false };
  v.sestavy = (d.sestavy || []).map(cistaSestava).filter(Boolean);
  v.pas = (d.pas || []).filter((x) => jeDatum(x?.d) && x.cm >= 40 && x.cm <= 220).map((x) => ({ d: x.d, cm: Number(x.cm) })).sort((a, b) => a.d.localeCompare(b.d));
  v.plan = cistyPlan(d.plan);
  v.nechci = (d.nechci || []).map(String);
  return v;
}
function vyberSoubor() {
  const i = document.createElement('input');
  i.type = 'file';
  i.onchange = async () => {
    try {
      let d; try { d = JSON.parse(await i.files[0].text()); } catch { throw 'Tenhle soubor není záloha z aplikace Hubnutí.'; }
      if (d?.typ === 'hubnuti-jidla') {
        if (!data.profil) throw 'Nejdřív si vyplň profil, potom půjdou jídla nahrát.';
        const nova = (d.moje || []).map(cisteJidlo).filter(Boolean);
        data.moje = [...data.moje.filter((x) => !nova.some((n) => n.id === x.id)), ...nova];
        const cela = (d.sestavy || []).map(cistaSestava).filter(Boolean);
        data.sestavy = [...data.sestavy.filter((x) => !cela.some((n) => n.id === x.id)), ...cela];
        uloz(); kresli(); hlaska(`Nahraná jídla: ${nova.length + cela.length}`);
      } else if (d?.typ === 'hubnuti-fotky') {
        hlaska(`Nahrané fotky postavy: ${await FP.zeZalohy(d.fotky)}`);
      } else if (d?.typ === 'hubnuti-zaloha') {
        const cista = cistaData(d.data);
        const pouzij = () => { data = cista; uloz(); hlaska('Záloha je nahraná.'); };
        if (data.profil) otevri(listPotvrd, { nadpis: 'Nahrát zálohu', text: 'Data v tomhle telefonu se nahradí daty ze zálohy.', tlacitko: 'Nahradit', ano: pouzij });
        else { pouzij(); kresli(); }
      } else throw 'Tenhle soubor není záloha z aplikace Hubnutí.';
    } catch (e) { hlaska(typeof e === 'string' ? e : 'Soubor se nepovedlo přečíst.'); }
  };
  i.click();
}

// ---------- klepnutí ----------
const novyChod = () => (datum === dnes() ? V.chodPodleHodiny(hodina()) : 'obed');
const chodListu = () => [...listy].reverse().find((l) => l.s.chod)?.s.chod || novyChod();
const poZapisu = (co, tlacitko, fn) => {
  uloz();
  const zb = cileSPohybem(datum).kcal - V.soucet(den(datum).j).kcal;
  hlaska(`${co} ${zb >= 0 ? `Zbývá ${f0(zb)} kcal.` : `Jsi ${f0(-zb)} kcal nad plánem.`}`, tlacitko, fn);
};
const akce = {
  zpet: () => zpet(),
  zalozka: (x) => { zalozka = x; if (x === 'dnes') datum = dnes(); kresli(); scrollTo(0, 0); },
  den: (x) => { const d = V.posunDen(datum, Number(x)); if (d <= dnes()) { datum = d; kresli(); } },
  jineTipy: () => { michani++; kresli(); },
  procTolik: () => otevri(listProc),
  instalovat: async () => { const i = instalace; instalace = null; await i?.prompt(); kresli(); },
  pridat: (x) => otevri(listPridat, { chod: x || novyChod(), q: '', kat: '' }),
  kategorie: (x) => { stavListu().kat = x; kresliList(); },
  detail: (x, el) => { const j = najdi(x); if (j) otevri(listDetail, { jidlo: j, g: Number(el.dataset.g), chod: el.dataset.chod || chodListu() }); },
  uprav: (x) => {
    const i = Number(x), p = den(datum).j[i];
    if (p.bezG) return otevri(listRychle, { p, index: i, chod: p.chod });
    const zdroj = najdi(p.id), jidlo = { id: p.id, nazev: p.nazev, ml: p.ml, kategorie: zdroj?.kategorie, porce: zdroj?.porce || [{ nazev: 'původní', g: p.g }] };
    if (p.piti) jidlo.kategorie = 'Nápoje';
    for (const k of V.ZIVINY) jidlo[k] = p.g ? (p[k] / p.g) * 100 : 0;
    otevri(listDetail, { jidlo, g: p.g, chod: p.chod, index: i });
  },
  porce: (x) => { stavListu().g = Number(x); kresliList(true); },
  gramy: (x) => { const s = stavListu(), k = s.g < 20 ? 1 : s.g < 100 ? 5 : s.g < 300 ? 10 : 50; s.g = Math.max(1, Math.round((s.g + Number(x) * k) * 10) / 10); kresliList(true); },
  oblibene: () => { const id = stavListu().jidlo.id; data.oblibene = data.oblibene.includes(id) ? data.oblibene.filter((x) => x !== id) : [id, ...data.oblibene]; uloz(); kresliList(true); },
  ulozDetail: () => {
    const s = stavListu();
    if (!(s.g > 0 && s.g <= 5000)) return hlaska('Zadej množství.');
    if (s.ulozMoje && !najdi(s.jidlo.id)) data.moje.push(cisteJidlo(s.jidlo));
    pridejPolozku(s.jidlo, s.g, s.chod);
    const j = den(datum).j;
    if (s.index !== undefined) j.splice(s.index, 1, j.pop());
    poZapisu(s.index === undefined ? 'Přidáno.' : 'Uloženo.');
    zpet();
  },
  smazPolozku: () => { den(datum).j.splice(stavListu().index, 1); poZapisu('Smazáno.'); zpet(); },
  ulozChod: (x) => novySlozeni('sestava', { chod: x, pol: den(datum).j.filter((p) => p.chod === x).map(zDeniku) }),
  hlaskaTl: () => { $('#hlaska').classList.remove('je'); const fn = poHlasce; poHlasce = null; fn?.(); },
  zapisSestavu: (x, el) => {
    const s = data.sestavy.find((q) => q.id === x), n = listy.length;
    // Upravený recept nebo výrobek se zapíše s novými hodnotami.
    zapisVse(s.pol.map((p) => (najdi(p.id) && !p.bezG ? slozka(najdi(p.id), p.g) : p)), el.dataset.chod || s.chod, `${s.nazev}: zapsáno.`);
    if (n) zpet(n); else kresli();
  },
  zPlanu: (x) => { zapisVse(planChodu(datum, x).map((q) => slozka(q.j, q.g)), x, 'Zapsáno.'); kresli(); },
  novyRecept: () => novySlozeni('recept', { zapsat: listy.length ? chodListu() : '' }),
  novaSestava: () => novySlozeni('sestava', { chod: listy.length ? chodListu() : 'snidane' }),
  sestavaUprav: (x) => novySlozeni('sestava', data.sestavy.find((q) => q.id === x)),
  slozeniPridat: () => {
    const s = stavListu();
    otevri(listVyber, { vareni: s.druh === 'recept', vyber: (j) => { s.pol.push(slozka(j, j.porce[0].g)); s.fokus = s.pol.length - 1; } });
  },
  vyber: (x) => { stavListu().vyber(najdi(x)); zpet(); },
  vyberVlastni: () => otevri(listVlastni, { nazev: stavListu().q, chod: '' }),
  slozeniSmaz: (x) => { stavListu().pol.splice(Number(x), 1); kresliList(true); },
  slozeniUloz: () => {
    const s = stavListu(), chyba = (t) => { s.chyba = t; kresliList(true); $('#list .chyba').scrollIntoView({ block: 'center' }); }, nazev = s.nazev.trim();
    if (!nazev) return chyba('Napiš název.');
    if (!s.pol.length) return chyba(s.druh === 'recept' ? 'Přidej aspoň jednu surovinu.' : 'Přidej aspoň jedno jídlo.');
    if (s.pol.some((p) => !(p.g > 0))) return chyba('U každé položky vyplň množství.');
    if (s.druh === 'sestava') {
      const o = { id: s.id || 'cele:' + Date.now(), nazev, chod: s.chod, pol: s.pol };
      data.sestavy = s.id ? data.sestavy.map((x) => (x.id === s.id ? o : x)) : [...data.sestavy, o];
      uloz(); hlaska('Uloženo. Příště stačí jedno klepnutí.'); return zpet();
    }
    if (!(s.porci >= 0.5 && s.porci <= 100)) return chyba('Zkontroluj počet porcí.');
    const r = J.spocitejRecept({ suroviny: s.pol, porci: s.porci, hotovo: s.hotovo });
    if (r.na100.kcal > 900) return chyba('Hotové jídlo nemůže vážit tak málo. Zkontroluj jeho hmotnost.');
    if (r.gPorce > 5000) return chyba('Jedna porce je přes 5 kg. Zkontroluj gramy a počet porcí.');
    const g = Math.max(1, Math.round(r.gPorce));
    const o = { id: s.id || 'moje:' + Date.now(), nazev, kategorie: 'Moje', znacky: '', ...r.na100, porce: [{ nazev: 'porce', g }, { nazev: 'půl porce', g: Math.max(1, Math.round(g / 2)) }, { nazev: '100 g', g: 100 }], recept: { suroviny: s.pol, porci: s.porci, hotovo: s.hotovo || null } };
    data.moje = [o, ...data.moje.filter((x) => x.id !== o.id)]; uloz();
    if (!s.zapsat) { hlaska('Recept je uložený.'); return zpet(); }
    listy[listy.length - 1] = { pohled: listDetail, s: { jidlo: o, g, chod: s.zapsat } }; kresliList(); hlaska('Recept je uložený.');
  },
  slozeniZrus: () => {
    const s = stavListu();
    if (s.druh === 'sestava') data.sestavy = data.sestavy.filter((x) => x.id !== s.id);
    else { data.moje = data.moje.filter((x) => x.id !== s.id); data.oblibene = data.oblibene.filter((x) => x !== s.id); }
    uloz(); hlaska('Smazáno.'); zpet();
  },
  jidelnicek: () => otevri(listPlan),
  novyPlan: () => otevri(listNovyPlan),
  planJine: (x) => {
    const [d, chod] = x.split('|'), p = planDne(d), stare = planChodu(d, chod);
    const cil = dnyPlanu(d, 1)[0], jine = V.CHODY.filter((c) => c.id !== chod).flatMap((c) => planChodu(d, c.id));
    const podil = V.CHODY.find((c) => c.id === chod).podil / 100 * cil.cile.kcal;
    const kcal = Math.min(podil * 1.3, Math.max(podil * 0.7, cil.cile.kcal - (cil.snedeno || 0) - kcalPol(jine)));
    const pouzite = new Map(); for (const q of data.plan.dny) for (const r of q.j) pouzite.set(r.id, 1);
    const pol = J.vyberChod({ ...vkus(), chod, kcal, cile: cil.cile, pouzite, krome: J.klic(stare), seed: ++michani });
    if (!pol) return hlaska('Nic dalšího nemám.');
    p.j = [...p.j.filter((q) => q.chod !== chod), ...pol.map((q) => ({ id: q.j.id, nazev: q.j.nazev, g: q.g, chod }))];
    uloz(); kresliList(true);
  },
  planPridat: (x) => { const [d, chod] = x.split('|'); otevri(listVyber, { vyber: (j) => { planDne(d).j.push({ id: j.id, nazev: j.nazev, g: j.porce[0].g, chod }); uloz(); } }); },
  planSmaz: (x) => {
    const [d, chod, id] = x.split('|'), p = planDne(d), i = p.j.findIndex((q) => q.chod === chod && q.id === id);
    p.j.splice(i, 1); uloz(); kresliList(true);
    hlaska('Odebráno.', 'Už nenabízet', () => { data.nechci = [...new Set([...data.nechci, id])]; uloz(); hlaska('Už ho v jídelníčku ani v tipech nenabídnu.'); });
  },
  zaseNabizet: (x) => { data.nechci = data.nechci.filter((id) => id !== x); uloz(); kresliList(true); },
  nakup: () => otevri(listNakup),
  nakupPoslat: async () => {
    const n = seznamNakupu().filter((x) => !data.plan.koupeno.includes(x.klic));
    const text = J.ODDELENI.map((o) => [o, n.filter((x) => x.oddeleni === o)]).filter(([, x]) => x.length).map(([o, x]) => `${o}\n${x.map((q) => `- ${q.nazev}: ${q.mnozstvi}`).join('\n')}`).join('\n\n');
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); hlaska('Seznam je zkopírovaný.'); } }
    catch (e) { if (e.name !== 'AbortError') hlaska('Seznam se nepovedlo poslat.'); }
  },
  pas: (x) => otevri(listPas, { v: x ? data.pas.find((v) => v.d === x) : null }),
  smazPas: () => { const d = stavListu().v.d; data.pas = data.pas.filter((v) => v.d !== d); uloz(); zpet(); },
  fotky: () => { otevri(listFotky, {}); nactiFotky(stavListu()); },
  fotka1: (x) => { const s = stavListu(); otevri(listFotka, { f: s.fotky.find((f) => f.id === x), src: s.url[x], nad: s }); },
  fotkaSmaz: async () => { const s = stavListu(); await FP.smaz(s.f.id); zpet(); nactiFotky(s.nad); hlaska('Fotka je smazaná.'); },
  fotkyZaloha: async () => predejSoubor({ typ: 'hubnuti-fotky', fotky: await FP.doZalohy() }, `hubnuti-fotky-${dnes()}.txt`),
  jakoVcera: (x) => { denKZapisu(datum).j.push(...den(V.posunDen(datum, -1)).j.filter((p) => p.chod === x).map((p) => ({ ...p }))); poZapisu('Přidáno.'); kresli(); },
  rychle: () => otevri(listRychle, { chod: chodListu() }),
  vlastni: (x) => otevri(listVlastni, { nazev: x, chod: listy.length ? chodListu() : '' }),
  upravMoje: () => { const s = stavListu(), j = najdi(s.jidlo.id); listy[listy.length - 1] = j.recept ? { pohled: listSlozeni, s: receptKUprave(j) } : { pohled: listVlastni, s: { jidlo: j, uprav: true } }; kresliList(); },
  mojeUprav: (x) => upravJidlo(najdi(x)),
  smazMoje: () => { const id = stavListu().jidlo.id; data.moje = data.moje.filter((j) => j.id !== id); data.oblibene = data.oblibene.filter((x) => x !== id); uloz(); hlaska('Smazáno.'); zpet(); },
  voda: (x) => { const d = denKZapisu(datum); d.voda = Math.max(0, (d.voda || 0) + Number(x)); uloz(); kresli(); },
  pohyb: () => otevri(listPohyb),
  zacniChuzi: () => { CH.zacni(obnovChuzi); kresli(); otevri(listChuze); },
  prochazka: () => otevri(listChuze),
  doKapsy: () => CH.doKapsy(),
  konecChuze: () => { const m = mereniChuze(); otevri(listKonecChuze, { min: Math.max(1, Math.round(m.min)), km: m.km }); },
  zahodChuzi: () => { CH.skonci(); zpet(listy.length); hlaska('Procházka se neuložila.'); },
  smazPohyb: (x) => { denKZapisu(datum).pohyb.splice(Number(x), 1); uloz(); kresli(); },
  vazeni: (x) => otevri(listVazeni, { v: x ? data.vahy.find((v) => v.d === x) : null }),
  smazVazeni: () => { const d = stavListu().v.d; data.vahy = data.vahy.filter((v) => v.d !== d); uloz(); zpet(); },
  rozsah: (x) => { rozsahVahy = Number(x); kresli(); },
  cil: () => otevri(listCil),
  zrusCil: () => { data.cil = null; uloz(); zpet(); },
  bezpecneDatum: (x) => { data.cil.datum = V.posunDen(x, 1); uloz(); kresli(); hlaska('Cíl je posunutý.'); },
  korekce: (x) => { data.korekce = Number(x); uloz(); kresli(); hlaska(`Plán je zpřesněný na ${f0(planTed().kcal)} kcal denně.`); },
  profil: () => otevri(listProfil),
  zalohovat: () => predejSoubor({ typ: 'hubnuti-zaloha', data }, `hubnuti-zaloha-${dnes()}.txt`),
  sdiletJidla: () => predejSoubor({ typ: 'hubnuti-jidla', moje: data.moje, sestavy: data.sestavy }, 'hubnuti-moje-jidla.txt'),
  importovat: vyberSoubor,
  smazVse: () => otevri(listPotvrd, { nadpis: 'Smazat všechna data', text: 'Smaže se profil, deník, váha, moje jídla i fotky postavy. Vrátit to půjde jen ze zálohy.', tlacitko: 'Smazat všechno', ano: () => { localStorage.removeItem(KLIC); FP.smazVse().catch(() => {}); data = prazdna(); zalozka = 'dnes'; } }),
  potvrdit: () => { stavListu().ano(); zpet(); },
  kod: () => otevri(listKod, { chod: chodListu() }),
  foto: () => {
    const chod = chodListu();
    // Stránka vrátí jen jídlo; ke kterému dni a chodu patří, si pamatuje aplikace.
    try { localStorage.setItem(KLIC_FOTO, JSON.stringify({ chod, datum, cas: Date.now() })); } catch { /* použije se dnešek */ }
    otevri(listFoto, { chod });
    $('#list [data-foto][capture]').click();   // rovnou otevře foťák
  },
  fotoStranka: () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(stavListu().blob); a.download = `jidlo-${Date.now()}.jpg`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    window.open(F.adresaStranky(), '_blank', 'noopener');
  },
  fotoSdilet: async () => {
    const s = stavListu();
    s.pozn = $('#fotoPozn').value.trim();
    const text = F.textProClaude(s.pozn), soubor = new File([s.blob], 'jidlo.jpg', { type: 'image/jpeg' });
    const kopie = navigator.clipboard?.writeText(text).catch(() => {});
    if (navigator.canShare?.({ files: [soubor] })) {
      try { await navigator.share({ files: [soubor], text }); } catch (e) { if (e.name !== 'AbortError') hlaska('Sdílení se nepovedlo.'); }
    } else { await kopie; hlaska('Zadání je zkopírované. Otevři Claude, vlož ho a přidej fotku.'); }
  },
  fotoVloz: async () => {
    try { zpracujText(await navigator.clipboard.readText()); }
    catch { stavListu().chyba = 'Schránku se nepovedlo přečíst. Vlož odpověď do pole dole.'; stavListu().rucne = true; kresliList(true); }
  },
  fotoText: () => zpracujText($('#fotoText').value),
  fotoSmaz: (x) => { stavListu().jidla.splice(Number(x), 1); kresliList(true); },
  fotoUloz: () => {
    const s = stavListu(), j = s.jidla.filter((x) => x.g > 0);
    if (!j.length) return hlaska('Zadej množství.');
    for (const x of j) pridejPolozku({ ...x, id: 'foto:' + x.nazev }, x.g, s.chod);
    poZapisu('Přidáno.'); zpet(listy.length);
  },
};
// Návrat ze stránky v Claude: výsledek je v adrese. Vždycky se nejdřív ukáže k potvrzení.
function prijmiFotku() {
  const hash = location.hash;
  if (hash === '#fotit' && data.profil) { history.replaceState({ h: listy.length }, '', location.pathname + location.search); if (listy.at(-1)?.pohled !== listFoto) otevri(listFoto, { chod: novyChod() }); return; }
  if (!/^#(jidlo|j)=/.test(hash)) return;
  history.replaceState({ h: listy.length }, '', location.pathname + location.search);
  if (!data.profil) return otevri(() => ({ nadpis: 'Tady profil nemáš', telo: html`<section class="karta"><p>Výsledek se otevřel v jiném prohlížeči, než kde máš Hubnutí. Vrať se na stránku s fotkou, dej „Zkopírovat výsledek“, otevři Hubnutí ikonou z plochy a v okně fotky dej „Vložit zkopírovaný výsledek“.</p></section>` }));
  let r;
  try { r = F.zAdresy(hash); } catch (e) { return hlaska(e.message); }
  let p = null;
  try { p = JSON.parse(localStorage.getItem(KLIC_FOTO)); } catch { /* použije se dnešek */ }
  const plati = p && Date.now() - p.cas < 3600000 && /^\d{4}-\d\d-\d\d$/.test(p.datum) && V.CHODY.some((c) => c.id === p.chod);
  zalozka = 'dnes'; datum = plati ? p.datum : dnes();
  kresli();
  const otevreny = listy[listy.length - 1];
  if (otevreny?.pohled !== listFoto) otevri(listFoto, { chod: plati ? p.chod : novyChod() });
  fotoVysledek(stavListu(), r); kresliList();
}
// Aplikace může běžet zároveň z plochy i v prohlížeči; data mají společná, tak si je před použitím srovnej.
function nactiZnovu() {
  const ted = localStorage.getItem(KLIC);
  if (!ted || ted === JSON.stringify(data)) return;
  data = nacti();
  if (!listy.length) kresli();
}
function zpracujText(t) {
  const s = stavListu();
  try { fotoVysledek(s, F.prectiOdpoved(t)); } catch (e) { s.chyba = e.message; s.rucne = true; }
  kresliList();
}

// ---------- formuláře ----------
const formulare = {
  uvod(fd) {
    const p = ctiProfil(fd), v = ctiVazeni(fd, dnes()), c = ctiCil(fd, v.kg, p.vyska);
    data.profil = p; data.vahy = [v]; data.cil = c; uloz();
    navigator.storage?.persist?.();
    kresli(); scrollTo(0, 0); otevri(listProc);
  },
  profil(fd) { data.profil = ctiProfil(fd); uloz(); hlaska('Uloženo.'); zpet(); },
  cil(fd) { const c = ctiCil(fd, kg(), data.profil.vyska); if (!c) throw 'Napiš, kolik kg chceš zhubnout.'; data.cil = c; uloz(); hlaska('Cíl je uložený.'); zpet(); },
  vazeni(fd) {
    const d = fd.get('d'), puv = stavListu().v;
    if (!jeDatum(d) || d > dnes()) throw 'Zkontroluj datum.';
    const v = ctiVazeni(fd, d);
    data.vahy = [...data.vahy.filter((x) => x.d !== d && x.d !== puv?.d), v]; uloz();
    hlaska(`Uloženo. Trend je ${f1(kg())} kg.`); zpet();
  },
  chuze(fd) {
    const min = cislo(fd.get('min')), km = cislo(fd.get('km')) || 0, p = CH.bezi();
    if (!(min > 0 && min <= 900)) throw 'Zkontroluj minuty.';
    if (km < 0 || km / (min / 60) > 9) throw 'Na chůzi je to moc rychlé. Zkontroluj kilometry a minuty.';
    const den = V.denText(new Date(p?.od || Date.now())), k = kcalChuze(min, km);
    denKZapisu(den).pohyb.push({ nazev: km ? `Procházka ${f1(km)} km` : 'Procházka', min: Math.round(min), kcal: k });
    CH.skonci(); uloz(); hlaska(`Procházka: spáleno asi ${f0(k)} kcal.`); zpet(listy.length);
  },
  pohyb(fd) {
    const [nazev, met] = V.POHYB[Number(fd.get('co'))], min = cislo(fd.get('min'));
    if (!(min > 0 && min <= 900)) throw 'Zkontroluj minuty.';
    const k = V.spaleno(met, min, kg());
    denKZapisu(datum).pohyb.push({ nazev, min, kcal: k }); uloz(); hlaska(`${nazev}: spáleno asi ${f0(k)} kcal.`); zpet();
  },
  rychle(fd) {
    const s = stavListu(), k = cislo(fd.get('kcal'));
    if (!(k >= 0 && k <= 6000)) throw 'Zkontroluj kalorie.';
    const p = { ...V.soucet([]), ...(s.p || {}), id: 'rychle', nazev: String(fd.get('nazev')).trim() || 'Jídlo', g: 100, bezG: true, chod: s.chod, kcal: k };
    for (const x of ['b', 's', 't']) p[x] = cis0(cislo(fd.get(x)), 1000);
    const j = denKZapisu(datum).j;
    if (s.index === undefined) j.push(p); else j[s.index] = p;
    poZapisu('Uloženo.'); zpet(s.index === undefined ? listy.length : 1);
  },
  vlastni(fd) {
    const s = stavListu(), o = { id: s.uprav ? s.jidlo.id : 'moje:' + Date.now(), nazev: String(fd.get('nazev')).trim(), kategorie: 'Moje', znacky: s.jidlo?.znacky || '' };
    if (!o.nazev) throw 'Napiš název.';
    const max = { kcal: 900, sul: 100 };
    for (const k of ['kcal', 'b', 's', 'c', 't', 'n', 'v', 'sul']) {
      o[k] = cislo(fd.get(k)) || 0;
      if (o[k] < 0 || o[k] > (max[k] || 100)) throw 'Zkontroluj hodnoty, mají být na 100 g.';
    }
    if (!o.kcal && cislo(fd.get('kcal')) === null) throw 'Napiš kalorie na 100 g.';
    if (o.c > o.s + 0.1 || o.n > o.t + 0.1) throw 'Cukry nemůžou být víc než sacharidy a nasycené tuky víc než tuky.';
    o.vc = fd.get('sladke') ? (s.jidlo?.vc > 0 && s.jidlo.c === o.c ? s.jidlo.vc : o.c) : 0;
    const g = cislo(fd.get('porceG'));
    if (!(g > 0 && g <= 5000)) throw 'Zkontroluj gramy porce.';
    o.porce = [{ nazev: String(fd.get('porceNazev')).trim() || 'porce', g }, ...(s.jidlo?.porce || []).slice(1)];
    if (g !== 100 && !o.porce.some((p) => p.g === 100)) o.porce.push({ nazev: '100 g', g: 100 });
    data.moje = [o, ...data.moje.filter((x) => x.id !== o.id)]; uloz();
    if (s.uprav || !s.chod) { hlaska('Uloženo.'); return zpet(); }
    listy[listy.length - 1] = { pohled: listDetail, s: { jidlo: o, g, chod: s.chod } }; kresliList();
  },
  pas(fd) {
    const cm = cislo(fd.get('cm')), d = fd.get('d'), puv = stavListu().v;
    if (!(cm >= 40 && cm <= 220)) throw 'Zkontroluj obvod pasu v centimetrech.';
    if (!jeDatum(d) || d > dnes()) throw 'Zkontroluj datum.';
    data.pas = [...data.pas.filter((x) => x.d !== d && x.d !== puv?.d), { d, cm }].sort((a, b) => a.d.localeCompare(b.d));
    uloz(); hlaska('Uloženo.'); zpet();
  },
  novyPlan(fd) {
    const lidi = cislo(fd.get('lidi')), dvakrat = !!fd.get('dvakrat');
    if (!(lidi >= 0.5 && lidi <= 20)) throw 'Zkontroluj, pro kolik lidí se nakupuje.';
    const dny = J.sestavJidelnicek(dnyPlanu(V.posunDen(dnes(), Number(fd.get('od'))), Number(fd.get('dnu'))), { ...vkus(), dvakrat, seed: Math.floor(Math.random() * 1e4) }).filter((x) => x.j.length);
    if (!dny.length) throw 'Na dnešek už nic nezbývá. Dej jídelníček od zítřka.';
    data.plan = { lidi, dvakrat, dny, koupeno: [] }; uloz();
    if (listy.length > 1 && listy[listy.length - 2].pohled === listPlan) zpet(); else { listy[listy.length - 1] = { pohled: listPlan, s: {} }; kresliList(); }
  },
  kod(fd) { const k = String(fd.get('kod')).replace(/\D/g, ''); if (k.length < 8) throw 'Kód má 8 až 13 číslic.'; hledejKod(k, stavListu()); },
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-a]');
  if (el && !el.disabled) akce[el.dataset.a]?.(el.dataset.x, el);
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target, ch = $('.chyba[hidden], .chyba.form', f);
  try { formulare[f.dataset.f](new FormData(f)); }
  catch (x) {
    const t = typeof x === 'string' ? x : 'Něco se nepovedlo. Zkus to znovu.';
    if (typeof x !== 'string') console.error(x);
    if (ch) { ch.hidden = false; ch.classList.add('form'); ch.textContent = t; ch.scrollIntoView({ block: 'center' }); } else hlaska(t);
  }
});
document.addEventListener('input', (e) => {
  const t = e.target, s = stavListu();
  if (t.dataset.sl) {
    if (t.dataset.sl === 'g') { const p = s.pol[Number(t.dataset.i)]; p.g = cis0(cislo(t.value), 50000); $('#sk' + t.dataset.i).textContent = f0((p.kcal * p.g) / 100) + ' kcal'; }
    else s[t.dataset.sl] = ['nazev', 'chod'].includes(t.dataset.sl) ? t.value : cislo(t.value);
    $('#slozeniSoucet').innerHTML = souhrnSlozeni(s).t;
    if (s.chyba) { s.chyba = ''; $('#list .chyba').hidden = true; }
  } else if (t.id === 'hledatVyber') { s.q = t.value.trim(); $('#vyberVysledky').innerHTML = vysledkyVyberu(s).t; }
  else if (t.id === 'hledat') { s.q = t.value.trim(); $('#vysledky').innerHTML = vysledky(s).t; }
  else if (t.id === 'gramy') { s.g = Math.min(5000, Math.max(0, cislo(t.value) || 0)); $('#hodnoty').innerHTML = hodnotyDetailu(s).t; }
  else if (t.dataset.g !== undefined && s?.jidla) {
    const j = s.jidla[Number(t.dataset.g)]; j.g = cis0(cislo(t.value), 5000);
    $('#fk' + t.dataset.g).textContent = f0((j.kcal * j.g) / 100) + ' kcal'; $('#fotoSoucet').innerHTML = fotoSoucet(s).t;
  } else if (t.closest('form[data-f=cil]')) nahledCile();
  else if (t.closest('form[data-f=chuze]')) { const fd = new FormData(t.form); $('#chuzeKcal').innerHTML = souhrnChuze(cislo(fd.get('min')), cislo(fd.get('km'))).t; }
});
document.addEventListener('change', async (e) => {
  const t = e.target, s = stavListu();
  if (t.dataset.z === 'chod') { s.chod = t.value; const h = $('#hodnoty'); if (h) h.innerHTML = hodnotyDetailu(s).t; }
  else if (t.dataset.z === 'fotoZap') { data.nast.foto = t.checked; uloz(); kresli(); }
  else if (t.dataset.z === 'vyrovnat') { data.nast.vyrovnat = t.checked; uloz(); kresli(); }
  else if (t.dataset.z === 'a' || t.dataset.z === 'b') { s[t.dataset.z] = t.value; kresliList(true); }
  else if (t.dataset.koupeno !== undefined) { const k = t.dataset.koupeno; data.plan.koupeno = data.plan.koupeno.filter((x) => x !== k); if (t.checked) data.plan.koupeno.push(k); uloz(); }
  else if (t.dataset.postava !== undefined && t.files[0]) {
    try {
      const { blob } = await F.zmensi(t.files[0], 1280);
      await FP.uloz({ id: String(Date.now()), d: dnes(), kg: Math.round(kg() * 10) / 10, blob });
      navigator.storage?.persist?.(); s.chyba = ''; s.nova = true;
    } catch { s.chyba = 'Fotku se nepovedlo uložit. Zkus jinou, nebo uvolni místo v telefonu.'; }
    nactiFotky(s);
  } else if (t.dataset.foto !== undefined && t.files[0]) {
    try { Object.assign(s, await F.zmensi(t.files[0]), { chyba: '', jidla: null }); }
    catch { s.chyba = 'Tuhle fotku nejde otevřít. Zkus ji vyfotit přímo odsud.'; }
    if (stavListu() === s) kresliList();
  }
});
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); instalace = e; if (!listy.length && data.profil) kresli(); });
addEventListener('appinstalled', () => { instalace = null; if (!listy.length) kresli(); });
let videnyDen = dnes();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  nactiZnovu();
  obnovChuzi();
  if (!data.profil) return;
  if (videnyDen !== dnes()) { if (datum === videnyDen) datum = dnes(); videnyDen = dnes(); }
  if (!listy.length) kresli();
});

addEventListener('storage', (e) => { if (e.key === KLIC) nactiZnovu(); });
addEventListener('hashchange', prijmiFotku);

history.replaceState({ h: 0 }, '');
CH.sleduj(obnovChuzi);
kresli();
prijmiFotku();
localStorage.removeItem('hubnuti.klic'); // starší verze uměla uložit klíč k API, už se nepoužívá
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
