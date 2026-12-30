// Všechny výpočty aplikace. Čisté funkce bez obrazovky a bez ukládání, dají se zkoušet v testy/.
// Zdroje čísel jsou popsané v README.md.

export const KCAL_NA_KG = 7700;          // energie v 1 kg tělesného tuku
export const ZIVINY = ['kcal', 'b', 's', 'c', 'vc', 't', 'n', 'v', 'sul'];

export const PRACE = {
  sedava: { nazev: 'Sedavá', popis: 'kancelář, počítač, řízení', pal: 1.4 },
  stani: { nazev: 'Ve stoje a v pohybu', popis: 'obchod, učitel, lehčí dílna', pal: 1.55 },
  fyzicka: { nazev: 'Fyzická', popis: 'řemeslo, stavba, sklad', pal: 1.75 },
  tezka: { nazev: 'Těžká fyzická', popis: 'kopání, les, celý den nošení', pal: 1.95 },
};

export const SPORT = {
  lehky: { nazev: 'Lehký', popis: 'chůze, jóga, volné kolo', met: 3.5 },
  stredni: { nazev: 'Střední', popis: 'rychlejší kolo, plavání, posilovna', met: 6 },
  tezky: { nazev: 'Náročný', popis: 'běh, fotbal, intervaly', met: 9 },
};

export const POHYB = [
  ['Rychlá chůze', 4.8], ['Procházka', 3.5], ['Turistika do kopce', 6], ['Kolo volně', 5], ['Kolo svižně', 8],
  ['Běh', 9.5], ['Plavání', 6], ['Posilovna', 5], ['Fotbal, florbal', 8], ['Tenis, badminton', 6.5],
  ['Lyžování', 6], ['Tanec', 5], ['Práce na zahradě', 4], ['Úklid', 3.3], ['Odhazování sněhu', 6],
];

export const CHODY = [
  { id: 'snidane', nazev: 'Snídaně', podil: 25, do: 9.5 },
  { id: 'svacina1', nazev: 'Dopolední svačina', podil: 10, do: 11 },
  { id: 'obed', nazev: 'Oběd', podil: 35, do: 14.5 },
  { id: 'svacina2', nazev: 'Odpolední svačina', podil: 10, do: 17 },
  { id: 'vecere', nazev: 'Večeře', podil: 20, do: 24 },
];

const f = (x) => Math.round(x).toLocaleString('cs-CZ');
const omez = (x, min, max) => Math.min(max, Math.max(min, x));

// ---------- datum ----------
export function denText(d = new Date()) {
  const z = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}
export function posunDen(text, n) {
  const [r, m, d] = text.split('-').map(Number);
  return denText(new Date(r, m - 1, d + n));
}
export function rozdilDni(od, doo) {
  const u = (t) => { const [r, m, d] = t.split('-').map(Number); return Date.UTC(r, m - 1, d); };
  return Math.round((u(doo) - u(od)) / 864e5);
}

// ---------- výdej ----------
export const vek = (profil, dnes) => Number(dnes.slice(0, 4)) - profil.rok;
export const bmi = (kg, vyska) => kg / (vyska / 100) ** 2;

// Klidový výdej: Mifflin-St Jeor. Když chytrá váha zná tuk, zprůměruje se s Katch-McArdle,
// protože domácí váhy tuk měří jen přibližně a samotným se jim věřit nedá.
export function klidovyVydej(profil, kg, tuk, dnes) {
  const mifflin = 10 * kg + 6.25 * profil.vyska - 5 * vek(profil, dnes) + (profil.pohlavi === 'm' ? 5 : -161);
  if (!(tuk >= 4 && tuk <= 60)) return mifflin;
  const katch = 370 + 21.6 * kg * (1 - tuk / 100);
  return (mifflin + katch) / 2;
}

export function sportDenne(profil, kg) {
  let kcal = 0;
  for (const k of Object.keys(SPORT)) kcal += ((profil.sport?.[k] || 0) / 7) * (SPORT[k].met - 1) * kg;
  return kcal;
}

export function celkovyVydej(profil, kg, tuk, dnes, korekce = 1) {
  const klid = klidovyVydej(profil, kg, tuk, dnes);
  const sport = sportDenne(profil, kg);
  // Strop 2,4násobek klidu: vyšší výdej se podle FAO dlouhodobě udržet nedá.
  const celkem = Math.min(klid * PRACE[profil.prace].pal + sport, klid * 2.4) * korekce;
  return { klid, sport, celkem };
}

// ---------- váha ----------
// Vyhlazená váha: voda dělá ze dne na den i 2 kg rozdíl, proto se počítá s trendem.
export function trend(vahy) {
  const r = [...vahy].sort((a, b) => a.d.localeCompare(b.d));
  let t = null, minule = null;
  return r.map((x) => {
    if (t === null) t = x.kg;
    else {
      const alfa = 1 - Math.pow(0.88, Math.max(1, rozdilDni(minule, x.d)));
      t += alfa * (x.kg - t);
    }
    minule = x.d;
    return { ...x, trend: t };
  });
}
export function aktualniVaha(vahy) {
  const t = trend(vahy);
  return t.length ? t[t.length - 1].trend : null;
}
export function posledniTuk(vahy) {
  const s = [...vahy].sort((a, b) => a.d.localeCompare(b.d)).filter((x) => x.tuk > 0).slice(-5);
  return s.length ? s.reduce((a, x) => a + x.tuk, 0) / s.length : null;
}

// ---------- cíl ----------
export const minimumKcal = (pohlavi) => (pohlavi === 'm' ? 1500 : 1200);
export const nejnizsiVaha = (vyska) => Math.ceil(18.5 * (vyska / 100) ** 2 * 10) / 10;

// Klidné tempo: nejvýš 0,5 % váhy a 0,5 kg týdně a pětina výdeje. Kdo už má zdravou váhu, má hubnout ještě pomaleji.
export function klidnySchodek(profil, kg, tdee) {
  const s = Math.min(0.005 * kg, 0.5) * KCAL_NA_KG / 7;
  return Math.max(0, Math.min(s, 0.2 * tdee, tdee - minimumKcal(profil.pohlavi)) * (bmi(kg, profil.vyska) < 25 ? 0.7 : 1));
}

// Vrátí denní příjem a jestli se cíl do zadaného data dá bezpečně stihnout.
export function plan(profil, cil, kg, tuk, dnes, korekce = 1) {
  const vydej = celkovyVydej(profil, kg, tuk, dnes, korekce);
  const tdee = vydej.celkem;
  // Bezpečná mez: nejvýš 1 % váhy týdně, 30 % výdeje, 1000 kcal a nikdy pod minimum.
  const strop = Math.max(0, Math.min(1000, 0.3 * tdee, (0.01 * kg * KCAL_NA_KG) / 7, tdee - minimumKcal(profil.pohlavi)));
  const v = { ...vydej, kg, strop, schodek: 0, stav: 'udrzovani', datum: null, tydne: 0 };
  const zbyva = cil?.vaha ? kg - cil.vaha : 0;

  if (vek(profil, dnes) < 18 || profil.tehotenstvi) v.stav = 'bez-hubnuti';
  else if (cil?.vaha && zbyva <= 0.2) v.stav = 'splneno';
  else if (cil?.vaha) {
    const dni = rozdilDni(dnes, cil.datum);
    const potreba = dni > 0 ? (zbyva * KCAL_NA_KG) / dni : Infinity;
    if (potreba <= strop) { v.schodek = potreba; v.stav = 'stiha'; v.datum = cil.datum; }
    else {
      v.schodek = dni > 0 ? strop : Math.min(strop, (0.005 * kg * KCAL_NA_KG) / 7);
      v.stav = dni > 0 ? 'moc-rychle' : 'po-terminu';
      v.datum = v.schodek > 50 ? posunDen(dnes, Math.ceil((zbyva * KCAL_NA_KG) / v.schodek)) : null;
    }
  }
  v.kcal = Math.round((tdee - v.schodek) / 10) * 10;
  v.tydne = (v.schodek * 7) / KCAL_NA_KG;
  const klid = klidnySchodek(profil, kg, tdee);
  v.klidneDatum = zbyva > 0.2 && klid > 50 ? posunDen(dnes, Math.ceil((zbyva * KCAL_NA_KG) / klid)) : null;
  // Hodnocení tempa u cíle, který se stihnout dá: klidne / svizne / rychle a termín, kdy by to šlo v klidu.
  if (v.stav === 'stiha') {
    v.tempo = v.schodek <= klid * 1.02 ? 'klidne' : v.schodek <= klid * 1.5 ? 'svizne' : 'rychle';
    v.podil = (zbyva / kg) * 100;
  }
  return v;
}

export function ziviny(profil, kg, kcal) {
  // Bílkoviny 1,4 g/kg; u velké nadváhy se počítá jen z váhy při BMI 27,5, tuk bílkoviny nepotřebuje.
  const ref = Math.min(kg, 27.5 * (profil.vyska / 100) ** 2);
  const b = Math.round(Math.min(1.4 * ref, (0.3 * kcal) / 4));
  // Tuky 30 % energie; při malém příjmu ustoupí (nejníž na 25 %), ať sacharidy neklesnou pod 45 %.
  const t = Math.round((Math.min(0.3, 0.55 - (4 * b) / kcal) * kcal) / 9);
  return {
    kcal, b, t,
    s: Math.round((kcal - 4 * b - 9 * t) / 4),
    v: 25,                                   // nejméně
    vc: Math.round((0.1 * kcal) / 4),        // nejvýš
    n: Math.round((0.1 * kcal) / 9),         // nejvýš
    sul: 5,                                  // nejvýš
    voda: profil.pohlavi === 'm' ? 2000 : 1600,
  };
}

// Pohyb navíc: přičte se jen polovina, protože spálené kalorie se běžně přeceňují.
export const spaleno = (met, minuty, kg) => Math.round((met - 1) * kg * (minuty / 60));
// Výdej při chůzi po rovině podle rychlosti (Compendium of Physical Activities 2024). Bez rychlosti běžná procházka.
const CHUZE = [[2.8, 2.3], [3.5, 2.8], [4, 3], [5, 3.8], [6, 4.8], [6.8, 5.5], [7.6, 7], [8.4, 8.5]];
export function metChuze(kmh) {
  if (!(kmh > 0)) return 3.5;
  const i = CHUZE.findIndex(([v]) => kmh <= v);
  if (i === 0) return CHUZE[0][1];
  if (i < 0) return CHUZE[CHUZE.length - 1][1];
  const [a, x] = CHUZE[i - 1], [b, y] = CHUZE[i];
  return x + ((y - x) * (kmh - a)) / (b - a);
}
export const bonusZaPohyb = (pohyb = []) => Math.round(pohyb.reduce((a, p) => a + p.kcal, 0) / 2);

// ---------- jídlo ----------
export function zGramu(jidlo, g) {
  const o = {};
  for (const k of ZIVINY) o[k] = ((jidlo[k] || 0) * g) / 100;
  return o;
}
export function soucet(polozky = []) {
  const o = Object.fromEntries(ZIVINY.map((k) => [k, 0]));
  for (const p of polozky) for (const k of ZIVINY) o[k] += p[k] || 0;
  return o;
}

export function chodPodleHodiny(hodina) {
  return (CHODY.find((c) => hodina < c.do) || CHODY[4]).id;
}

// Který chod je na řadě a kolik na něj zbývá.
export function dalsiChod(polozky, zbyvaKcal, hodina) {
  const mam = new Set(polozky.map((p) => p.chod));
  const zacatek = CHODY.findIndex((c) => c.id === chodPodleHodiny(hodina));
  const zbyvajici = CHODY.filter((c, i) => i >= zacatek && !mam.has(c.id));
  if (!zbyvajici.length) return { chod: null, kcal: Math.max(0, zbyvaKcal) };
  const podilu = zbyvajici.reduce((a, c) => a + c.podil, 0);
  return { chod: zbyvajici[0], kcal: Math.max(0, Math.round((zbyvaKcal * zbyvajici[0].podil) / podilu)), dalsich: zbyvajici.length - 1 };
}

// Můžu si to dát?
export function posudek(jidlo, g, snedeno, cile, naChod) {
  const p = zGramu(jidlo, g);
  const zbyva = cile.kcal - snedeno.kcal;
  const vejdeSe = jidlo.kcal > 0 ? Math.max(0, Math.floor((zbyva / jidlo.kcal) * 100 / 5) * 5) : Infinity;
  if (p.kcal > zbyva + 20) {
    return zbyva < 50
      ? { typ: 'ne', text: 'Dnešní kalorie už máš vyčerpané. Když máš hlad, dej si zeleninu.', vejdeSe }
      : { typ: 'ne', text: `Nevejde se, bylo by to o ${f(p.kcal - zbyva)} kcal víc. Vejde se nejvýš ${vejdeSe} ${jidlo.ml ? 'ml' : 'g'}.`, vejdeSe };
  }
  if (p.vc > 3 && snedeno.vc + p.vc > cile.vc) return { typ: 'pozor', text: 'Do kalorií se vejde, ale přidaného cukru už bude dnes moc.', vejdeSe };
  if (p.n > 3 && snedeno.n + p.n > cile.n) return { typ: 'pozor', text: 'Do kalorií se vejde, ale nasycených tuků už bude dnes moc.', vejdeSe };
  if (naChod && p.kcal > naChod * 1.35 && p.kcal > 150) return { typ: 'pozor', text: `Vejde se, ale na zbytek dne zůstane jen ${f(zbyva - p.kcal)} kcal.`, vejdeSe };
  return { typ: 'ano', text: `V pohodě. Potom ti zbude ${f(Math.max(0, zbyva - p.kcal))} kcal.`, vejdeSe };
}

// Rady na zbytek dne, nejdůležitější první.
export function rady(snedeno, cile, hodina, voda) {
  const r = [];
  const zbyva = cile.kcal - snedeno.kcal;
  if (zbyva < -50) r.push({ typ: 'pozor', text: `Dnes jsi ${f(-zbyva)} kcal nad plánem. Jeden den nic nezkazí. Zítra jez pravidelně a nic nevynechávej.` });
  if (!snedeno.kcal) return r;
  if (snedeno.vc > cile.vc) r.push({ typ: 'pozor', text: `Přidaného cukru už je dost (${Math.round(snedeno.vc)} g z nejvýš ${cile.vc} g). Sladké a slazené pití dnes už ne.` });
  if (snedeno.n > cile.n) r.push({ typ: 'pozor', text: 'Nasycených tuků už je dost. Teď radši libové maso, rybu nebo luštěniny než sýr, uzeninu a máslo.' });
  if (snedeno.sul > cile.sul) r.push({ typ: 'pozor', text: `Soli už je přes ${cile.sul} g. Vynech uzeniny, slané pečivo a dosolování.` });
  const chybiB = cile.b - snedeno.b;
  if (chybiB > 10 && zbyva > 80) {
    // Kolik bílkovin by v zbývajících kaloriích muselo být oproti běžnému plánu.
    const hustota = (chybiB * 4) / zbyva;
    if (hustota > 0.32 || hodina >= 16) r.push({ typ: 'tip', text: `Chybí ti ještě ${Math.round(chybiB)} g bílkovin. Dej si maso, rybu, vejce, tvaroh, skyr nebo luštěniny.` });
  }
  if (hodina >= 15 && snedeno.v < 0.6 * cile.v && zbyva > 50) r.push({ typ: 'tip', text: 'Málo vlákniny. Přidej zeleninu, ovoce, luštěniny nebo celozrnné pečivo.' });
  if (hodina >= 11 && voda < cile.voda * omez((hodina - 7) / 14, 0, 1) - 400) r.push({ typ: 'tip', text: 'Napij se, s pitím jsi pozadu.' });
  if (hodina >= 20 && zbyva > 0.3 * cile.kcal) r.push({ typ: 'pozor', text: 'Dnes máš snědeno hodně málo. Ještě si něco dej, hladovění hubnutí nezrychlí a bere svaly.' });
  if (!r.length) r.push({ typ: 'ano', text: 'Zatím to jde přesně podle plánu.' });
  return r;
}

// Tipy, co si teď dát. Skóre: trefit kalorie chodu, dohnat bílkoviny a vlákninu, nepřidat cukr a sůl.
export function doporuc(jidla, snedeno, cile, dalsi, zamichat = 0) {
  if (dalsi.kcal < 40) return [];
  const id = dalsi.chod?.id;
  const znacka = id === 'snidane' ? 'r' : id === 'obed' || id === 'vecere' ? 'h' : 's';
  const zbyva = cile.kcal - snedeno.kcal;
  const potrebaB = Math.max(0, cile.b - snedeno.b) / Math.max(zbyva, 1);
  const vysledky = [];
  jidla.forEach((j, i) => {
    if (!(j.znacky || '').includes(znacka) || !j.kcal) return;
    let nej = null;
    for (const porce of j.porce) {
      const p = zGramu(j, porce.g);
      if (p.kcal > dalsi.kcal * 1.12 || snedeno.vc + p.vc > cile.vc + 1) continue;
      const trefa = Math.min(1, p.kcal / dalsi.kcal);
      const bilk = Math.min(1.5, p.b / p.kcal / Math.max(potrebaB, 0.03));
      const skore = 2 * trefa + bilk + Math.min(1, p.v / 6) - p.vc / 15 - (snedeno.sul + p.sul > cile.sul ? 0.7 : 0)
        + 1.1 * nahoda(i * 31 + zamichat * 977);
      if (!nej || skore > nej.skore) nej = { jidlo: j, porce, kcal: p.kcal, b: p.b, skore };
    }
    if (nej) vysledky.push(nej);
  });
  vysledky.sort((a, b) => b.skore - a.skore);
  const naKategorii = {};
  return vysledky.filter((x) => (naKategorii[x.jidlo.kategorie] = (naKategorii[x.jidlo.kategorie] || 0) + 1) <= (znacka === 'h' ? 3 : 2)).slice(0, 4);
}
function nahoda(n) { const x = Math.sin(n + 1) * 10000; return x - Math.floor(x); }

// ---------- skutečný výdej ----------
// Z posledních 28 dnů: kolik se jedlo a jak se měnila váha. Zpřesní odhad ze vzorce.
export function skutecnyVydej(dny, vahy, dnes, vzorec) {
  const od = posunDen(dnes, -28);
  const v = vahy.filter((x) => x.d >= od && x.d <= dnes).sort((a, b) => a.d.localeCompare(b.d));
  const zapsane = Object.entries(dny)
    .filter(([d, x]) => d >= od && d < dnes && soucet(x.j).kcal > 800)
    .map(([, x]) => soucet(x.j).kcal - 2 * bonusZaPohyb(x.pohyb));
  const rozpeti = v.length ? rozdilDni(v[0].d, v[v.length - 1].d) : 0;
  if (v.length < 5 || rozpeti < 14 || zapsane.length < 12) {
    return { hotovo: false, vahCelkem: v.length, dniCelkem: zapsane.length, rozpeti };
  }
  const xs = v.map((x) => rozdilDni(v[0].d, x.d)), ys = v.map((x) => x.kg);
  const px = xs.reduce((a, b) => a + b) / xs.length, py = ys.reduce((a, b) => a + b) / ys.length;
  const smernice = xs.reduce((a, x, i) => a + (x - px) * (ys[i] - py), 0) / xs.reduce((a, x) => a + (x - px) ** 2, 0);
  const prijem = zapsane.reduce((a, b) => a + b) / zapsane.length;
  const vydej = prijem - smernice * KCAL_NA_KG;
  // Oprava se bere jen z poloviny a nejvýš o 15 %, zápisy ani váha nejsou přesné.
  const korekce = omez(1 + (vydej / vzorec - 1) / 2, 0.85, 1.15);
  return { hotovo: true, prijem, vydej, zaTyden: smernice * 7, korekce: Math.round(korekce * 100) / 100 };
}

// ---------- týden ----------
const DEN_ZAPSANY = 800;   // méně kcal znamená, že den není zapsaný celý
const zakladDne = (x, plan) => (x.cil ? x.cil.kcal + (x.cil.vyr || 0) : plan.kcal) + bonusZaPohyb(x.pohyb);

// O kolik dnes ubrat, když se v posledních 7 dnech přejedlo. Po malých kouscích: nejvýš třetina přebytku,
// 10 % plánu a 200 kcal, nikdy pod minimum ani přes bezpečné tempo. Co se za týden nevyrovná, se odpustí.
export function vyrovnani(dny, dnes, plan, profil) {
  let dluh = 0, nejvic = 0, den = null;
  for (let i = 7; i >= 1; i--) {
    const d = posunDen(dnes, -i), x = dny[d], s = x ? soucet(x.j).kcal : 0;
    if (s < DEN_ZAPSANY) continue;
    const r = s - zakladDne(x, plan);
    dluh = Math.max(0, dluh + r);
    if (!dluh) { nejvic = 0; den = null; } else if (r > nejvic) { nejvic = r; den = d; }
  }
  const nic = { kcal: 0, dluh, den };
  if (dluh < 150 || plan.stav === 'bez-hubnuti' || plan.kg <= nejnizsiVaha(profil.vyska) + 1) return nic;
  const kolik = Math.min(dluh / 3, 0.1 * plan.kcal, 200, plan.strop - plan.schodek, plan.kcal - minimumKcal(profil.pohlavi));
  return kolik >= 30 ? { kcal: Math.floor(kolik / 10) * 10, dluh, den } : nic;
}

// Shrnutí posledních 7 celých dnů a nejvýš tři konkrétní věci ke zlepšení, od nejdůležitější.
export function shrnutiTydne(dny, dnes, plan, zivinyDne, kategorie = () => '') {
  const r = [];
  for (let i = 7; i >= 1; i--) {
    const d = posunDen(dnes, -i), x = dny[d], s = x && soucet(x.j);
    if (s && s.kcal >= DEN_ZAPSANY) r.push({ d, x, s, c: { ...zivinyDne, ...(x.cil || {}), kcal: zakladDne(x, plan) } });
  }
  if (r.length < 4) return { hotovo: false, dnu: r.length };
  const n = r.length, pr = (k) => r.reduce((a, q) => a + q.s[k], 0) / n, pc = (k) => r.reduce((a, q) => a + q.c[k], 0) / n;
  const vse = r.flatMap((q) => q.x.j), rozdil = pr('kcal') - pc('kcal'), pomer = pr('kcal') / pc('kcal');
  const vikend = (q) => [0, 6].includes(new Date(q.d + 'T12:00').getDay());
  const prumer = (a) => a.reduce((x, q) => x + q.s.kcal - q.c.kcal, 0) / (a.length || 1);
  // Odkud dané živiny bylo za týden nejvíc.
  const zdroj = (k) => {
    const m = new Map();
    for (const p of vse) if (!p.bezG) m.set(p.nazev, (m.get(p.nazev) || 0) + (p[k] || 0));
    const [jm, h] = [...m].sort((a, b) => b[1] - a[1])[0] || [];
    return h > 0.15 * pr(k) * n ? ` Nejvíc udělalo: ${jm}.` : '';
  };
  const zlepsit = [], v = prumer(r.filter(vikend)), t = prumer(r.filter((q) => !vikend(q)));
  if (pomer < 0.8) zlepsit.push('Jíš hodně málo proti plánu. Buď něco není zapsané, nebo přidej, jinak budou ubývat svaly.');
  if (r.some(vikend) && v > 200 && v - t > 300) zlepsit.push(`O víkendu jsi v průměru o ${f(v)} kcal nad plánem. Naplánuj si hlavní jídla předem a vyber si jedno, které si užiješ.`);
  else if (pomer > 1.05) {
    const den = r.reduce((a, q) => (q.s.kcal - q.c.kcal > a.s.kcal - a.c.kcal ? q : a));
    const ch = CHODY.map((c) => ({ c, navic: den.x.j.filter((p) => p.chod === c.id).reduce((a, p) => a + p.kcal, 0) - (den.c.kcal * c.podil) / 100 })).sort((a, b) => b.navic - a.navic)[0];
    zlepsit.push(`Nejvíc nad plánem byl ${new Date(den.d + 'T12:00').toLocaleDateString('cs-CZ', { weekday: 'long' })} (o ${f(den.s.kcal - den.c.kcal)} kcal), hlavně ${ch.c.nazev.toLowerCase()}.`);
  }
  const alkohol = vse.filter((p) => kategorie(p.id) === 'Alkohol').reduce((a, p) => a + p.kcal, 0);
  if (alkohol > 0.05 * pr('kcal') * n) zlepsit.push(`Alkohol dal za týden ${f(alkohol)} kcal. Ubrat ho je nejsnazší úspora, nezasytí.`);
  if (pr('b') < 0.85 * pc('b')) zlepsit.push(`Málo bílkovin, ${f(pr('b'))} z ${f(pc('b'))} g denně. Přidej ke každému hlavnímu jídlu maso, rybu, vejce, tvaroh nebo luštěniny.`);
  if (pr('vc') > 1.05 * pc('vc')) zlepsit.push(`Moc přidaného cukru, ${f(pr('vc'))} g denně, nejvýš má být ${f(pc('vc'))} g.${zdroj('vc')}`);
  if (pr('v') < 0.8 * pc('v')) zlepsit.push(`Málo vlákniny, ${f(pr('v'))} z ${f(pc('v'))} g denně. Pomůže zelenina ke každému jídlu, luštěniny a celozrnné pečivo.`);
  if (pr('n') > 1.1 * pc('n')) zlepsit.push(`Moc nasycených tuků, ${f(pr('n'))} g denně, nejvýš má být ${f(pc('n'))} g.${zdroj('n')}`);
  if (pr('sul') > 1.2 * pc('sul')) zlepsit.push(`Moc soli, ${f(pr('sul'))} g denně, nejvýš má být 5 g.${zdroj('sul')}`);
  const pochvala = pomer >= 0.9 && pomer <= 1.05 ? 'Kalorie držíš podle plánu.' : pr('b') >= 0.95 * pc('b') ? 'Bílkovin máš dost.' : pr('v') >= pc('v') ? 'Vlákniny máš dost.' : n >= 6 ? 'Zapisuješ pravidelně, to je základ.' : '';
  return { hotovo: true, dnu: n, prumer: pr('kcal'), rozdil, celkem: rozdil * n, dobre: r.filter((q) => q.s.kcal <= q.c.kcal * 1.05).length, zlepsit: zlepsit.slice(0, 3), pochvala };
}

// Poměr pasu k výšce, hranice podle NICE NG246 (platí pro BMI do 35).
export function posudekPasu(cm, vyska) {
  const p = Math.round((cm / vyska) * 100) / 100;
  if (p < 0.4) return { p, typ: 'pozor', text: 'Pas je na výšku hodně malý. Dál už nehubni.' };
  if (p < 0.5) return { p, typ: 'ano', text: 'V pořádku. Pas je menší než polovina výšky.' };
  return { p, typ: 'pozor', cil: Math.ceil(vyska / 2) - 1, text: p < 0.6 ? 'Tuku na břiše je víc, než je zdravé.' : 'Tuku na břiše je hodně a zdraví to zatěžuje.' };
}
