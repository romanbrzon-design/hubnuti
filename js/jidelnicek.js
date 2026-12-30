// Recepty, jídelníček a nákupní seznam. Čisté funkce bez obrazovky, zkouší se v testy/.
import { ZIVINY, CHODY, zGramu, soucet } from './vypocty.js';
import { JIDLA, SUROVINY } from './databaze.js';

// ---------- recept ----------
// Suroviny mají hodnoty na 100 g. Hotovo = hmotnost po uvaření; bez ní se bere součet surovin.
// Porce vyjde správně i bez ní, protože voda při vaření kalorie nepřidá ani neubere.
export function spocitejRecept({ suroviny, porci = 1, hotovo = null }) {
  const celek = soucet(suroviny.map((x) => zGramu(x, x.g)));
  const hmotnost = hotovo || suroviny.reduce((a, x) => a + x.g, 0);
  const na100 = {}, porce = {};
  for (const k of ZIVINY) { na100[k] = hmotnost ? (celek[k] / hmotnost) * 100 : 0; porce[k] = celek[k] / porci; }
  return { celek, porce, na100, hmotnost, gPorce: hmotnost / porci };
}

// ---------- jídelníček ----------
// Pro koho: s = snídaně, v = svačina, o = oběd, e = večeře. Gramy se přizpůsobí kaloriím chodu.
const MENU = `
s|Ovesná kaše s mlékem=300;Banán=120;Vlašské ořechy=12
s|Ovesná kaše s ovocem=350;Skyr bílý=140
s|Ovesné vločky (suché)=50;Bílý jogurt 3 %=150;Jablko=170;Lněná semínka=10
s|Skyr bílý=280;Ovesné vločky (suché)=40;Borůvky=80
s|Míchaná vejce ze 3 vajec=170;Chléb celozrnný žitný=70;Rajče=100
s|Omeleta se zeleninou=220;Chléb celozrnný žitný=70
s|Chléb celozrnný žitný=100;Pomazánka z tvarohu a pažitky=80;Paprika=150
s|Chléb celozrnný žitný=100;Cottage=150;Okurka salátová=150
s|Celozrnná kaiserka=60;Šunka nejvyšší jakosti=60;Eidam 30 %=20;Rajče=100
s|Chléb celozrnný žitný=100;Vejce vařené=104;Ředkvičky=60
s|Tvaroh polotučný=125;Jahody=100;Ovesné vločky (suché)=30;Med=10
s|Chléb celozrnný žitný=70;Losos uzený=50;Lučina / čerstvý sýr=20;Okurka salátová=100
v|Jablko=170;Vlašské ořechy=12
v|Hruška=170;Mandle=12
v|Banán=120
v|Skyr bílý=140;Borůvky=80
v|Bílý jogurt 3 %=150;Mandarinka=140
v|Řecký jogurt 0 %=140;Jahody=100
v|Kefír=250;Jablko=170
v|Cottage=150;Rajče=100
v|Tvaroh odtučněný=125;Broskev=150
v|Knäckebrot=24;Hummus=30;Mrkev=80
v|Knäckebrot=24;Šunka nejvyšší jakosti=40;Paprika=75
v|Pomeranč=180;Mandle=12
v|Kiwi=150;Skyr bílý=140
v|Kedlubna=200;Eidam 30 %=20
v|Vejce vařené=52;Paprika=150
o|Kuřecí prsa přírodní=130;Rýže vařená=180;Dušená zelenina=200;Olivový olej=5
o|Kuřecí prsa přírodní=130;Brambory vařené=250;Rajče=150;Olivový olej=5
o|Krůtí prsa pečená=130;Bulgur vařený=200;Dušená zelenina=200;Olivový olej=5
o|Vepřová panenka přírodní=130;Bramborová kaše=250;Okurka salátová=150
o|Hovězí guláš bez přílohy=250;Brambory vařené=250
o|Hovězí na česneku se špenátem a bramborem=450
o|Čočka na kyselo s vejcem=400;Okurky sterilované=60
o|Fazole na kyselo nebo s rajčaty=350;Chléb celozrnný žitný=50
o|Losos s bramborem a zeleninou=400
o|Treska pečená=150;Brambory vařené=250;Dušený špenát=150;Olivový olej=8
o|Těstoviny s rajčatovou omáčkou=350;Tuňák ve vlastní šťávě=65;Parmazán=10
o|Špagety boloňské=400;Zelí bílé=100
o|Grilované kuře s rýží a zeleninou=400
o|Kuřecí nudle čína s rýží=450
o|Rizoto s kuřecím masem=400;Okurky sterilované=60
o|Tofu uzené=100;Rýže natural vařená=180;Dušená zelenina=200
o|Čočková polévka=300;Omeleta se zeleninou=220;Chléb celozrnný žitný=50
e|Zeleninový salát s kuřecím=350;Celozrnná kaiserka=60
e|Tuňákový salát se zeleninou=350;Chléb celozrnný žitný=50
e|Šopský salát=300;Chléb celozrnný žitný=70
e|Zeleninová polévka=300;Chléb celozrnný žitný=70;Cottage=100
e|Čočková polévka=300;Chléb celozrnný žitný=70
e|Omeleta se zeleninou=220;Chléb celozrnný žitný=50
e|Brambory vařené=250;Tvaroh polotučný=125;Ředkvičky=60
e|Treska pečená=150;Dušená zelenina=200;Brambory vařené=150
e|Cizrna vařená=120;Balkánský sýr / feta=40;Rajče=150;Okurka salátová=150
e|Chléb celozrnný žitný=100;Tuňáková pomazánka=70;Paprika=150
e|Krevety vařené=120;Kuskus vařený=180;Dušená zelenina=150;Olivový olej=5
e|Kuřecí prsa přírodní=130;Brokolice vařená=200;Brambory vařené=150
e|Chléb celozrnný žitný=100;Šunka nejvyšší jakosti=60;Eidam 30 %=20;Rajče=150`.trim().split('\n').map((r) => {
  const [typ, slozeni] = r.split('|');
  return { typ, pol: slozeni.split(';').map((x) => { const i = x.lastIndexOf('='); return { j: JIDLA.find((q) => q.nazev === x.slice(0, i)), g: Number(x.slice(i + 1)) }; }) };
});
const TYP = { snidane: 's', svacina1: 'v', obed: 'o', svacina2: 'v', vecere: 'e' };
export const klic = (pol) => pol.map((x) => x.j.nazev).join('+');
const kcalPol = (pol) => pol.reduce((a, x) => a + (x.j.kcal * x.g) / 100, 0);
const nahoda = (n) => { const x = Math.sin(n * 12.9898 + 1) * 43758.5453; return x - Math.floor(x); };

// Přizpůsobí gramy. Kusy (jablko, rohlík, kelímek) se nedělí, ostatní se zaokrouhlí na 10 g.
const KUSY = /^(kus|plátek|krajíc|kelímek|vanička|konzerva|půl|malý kelímek|sklenice)/;
export function upravGramy(j, g, f) {
  const p = j.porce[0], n = g * f;
  if (g < 20) return g;
  if (KUSY.test(p.nazev)) {
    if (p.g > 80) return g;
    return Math.max(1, Math.round(n / p.g)) * p.g;
  }
  return Math.max(10, Math.round((g >= 300 ? Math.min(n, 1.6 * g) : n) / 10) * 10);   // z velké porce ne dvojnásobek
}

// Vybere jídlo na jeden chod. Kandidáti jsou vestavěná jídla a jídla uživatele (oblíbená mají přednost).
export function vyberChod({ chod, kcal, cile, vlastni = [], obliba = new Map(), nechci = [], pouzite = new Map(), krome = '', seed = 0 }) {
  const typ = TYP[chod], zakaz = new Set(nechci);
  const kandidati = [
    // Velká večeře (nad 450 kcal) může být i z obědů.
    ...MENU.filter((m) => m.typ === typ || (typ === 'e' && kcal > 450 && m.typ === 'o')).map((m) => ({ pol: m.pol, bonus: 0 })),
    ...vlastni.filter((m) => m.chody.includes(chod)).map((m) => ({ pol: m.pol, bonus: 0.9 })),
  ];
  let nej = null;
  kandidati.forEach((m, i) => {
    const k = klic(m.pol);
    if (k === krome || !m.pol.length || m.pol.some((x) => zakaz.has(x.j.id))) return;
    const f = Math.min(2, Math.max(0.65, kcal / kcalPol(m.pol)));
    const pol = m.pol.map((x) => ({ j: x.j, g: upravGramy(x.j, x.g, f) }));
    const e = kcalPol(pol), b = pol.reduce((a, x) => a + (x.j.b * x.g) / 100, 0);
    const libi = Math.min(1, m.pol.reduce((a, x) => a + (obliba.get(x.j.id) || 0), 0));
    const opak = m.pol.reduce((a, x, n) => a + (pouzite.get(x.j.id) || 0) * (n ? 0.15 : 1), 0);
    const skore = -4 * Math.max(0, Math.abs(e - kcal) / kcal - 0.05) + m.bonus + libi - opak
      + 2 * Math.min(1, b / e / (cile.b / cile.kcal)) + 1.2 * nahoda(seed * 131 + i * 17 + CHODY.findIndex((c) => c.id === chod) * 7);
    if (!nej || skore > nej.skore) nej = { pol, skore };
  });
  return nej?.pol || null;
}

// Dny jsou [{d, cile, snedeno?, chody?}]. Vrátí [{d, j: [{id, nazev, g, chod}]}].
export function sestavJidelnicek(dny, { dvakrat = false, seed = 0, ...volby } = {}) {
  const pouzite = new Map();
  let vcera = null;
  return dny.map(({ d, cile, snedeno = 0, chody = CHODY.map((c) => c.id) }, i) => {
    let zbyva = cile.kcal - snedeno, podil = CHODY.filter((c) => chody.includes(c.id)).reduce((a, c) => a + c.podil, 0);
    const j = [];
    for (const c of CHODY.filter((x) => chody.includes(x.id))) {
      const kcal = (zbyva * c.podil) / podil;
      podil -= c.podil;
      if (kcal < 40) continue;
      let pol = null;
      if (dvakrat && c.id === 'obed' && i % 2 && vcera?.length) pol = vcera;
      pol ||= vyberChod({ ...volby, chod: c.id, kcal, cile, pouzite, seed: seed * 50 + i });
      if (!pol) continue;
      if (c.id === 'obed') vcera = pol;
      for (const x of pol) { pouzite.set(x.j.id, (pouzite.get(x.j.id) || 0) + 1); j.push({ id: x.j.id, nazev: x.j.nazev, g: x.g, chod: c.id }); }
      zbyva -= kcalPol(pol);
    }
    return { d, j };
  });
}

// ---------- nákup ----------
// Hotové jídlo -> kolik gramů surovin je na 1 gram. Co tu není, kupuje se tak, jak je (jogurt, chleba, ovoce).
const NAKUP = Object.fromEntries(`
Kuřecí prsa přírodní|Kuřecí prsa syrová=1.35;Řepkový / slunečnicový olej=.03
Krůtí prsa pečená|Krůtí prsa syrová=1.35
Vepřová panenka přírodní|Vepřová panenka syrová=1.35;Řepkový / slunečnicový olej=.03
Hovězí guláš bez přílohy|Hovězí přední nebo kližka syrová=.65;Cibule=.35;Řepkový / slunečnicový olej=.03;Rajčatový protlak=.03
Hovězí na česneku se špenátem a bramborem|Hovězí zadní syrové=.4;Brambory syrové=.45;Špenát čerstvý nebo mražený=.3;Česnek=.01;Řepkový / slunečnicový olej=.02
Čočka na kyselo s vejcem|Čočka suchá=.22;Vejce syrové=.13;Cibule=.1;Mouka pšeničná (hladká, polohrubá, hrubá)=.02;Řepkový / slunečnicový olej=.02
Fazole na kyselo nebo s rajčaty|Fazole suché=.25;Rajčata krájená z konzervy=.25;Cibule=.1;Řepkový / slunečnicový olej=.02
Losos s bramborem a zeleninou|Losos syrový=.35;Brambory syrové=.45;Mražená zeleninová směs=.35
Losos pečený|Losos syrový=1.2
Treska pečená|Treska syrová=1.25;Řepkový / slunečnicový olej=.02
Těstoviny s rajčatovou omáčkou|Těstoviny suché=.24;Rajčatová passata=.45;Cibule=.08;Olivový olej=.015
Špagety boloňské|Těstoviny suché=.2;Mleté maso hovězí syrové=.2;Rajčatová passata=.3;Cibule=.08;Olivový olej=.01;Parmazán=.02
Grilované kuře s rýží a zeleninou|Kuřecí prsa syrová=.4;Rýže suchá=.17;Mražená zeleninová směs=.3;Řepkový / slunečnicový olej=.01
Kuřecí nudle čína s rýží|Kuřecí prsa syrová=.28;Rýže suchá=.17;Pórek=.1;Paprika=.1;Mrkev=.1;Sójová omáčka=.03;Řepkový / slunečnicový olej=.03
Rizoto s kuřecím masem|Rýže suchá=.2;Kuřecí prsa syrová=.25;Hrášek=.08;Mrkev=.08;Cibule=.06;Parmazán=.02;Řepkový / slunečnicový olej=.02
Zeleninový salát s kuřecím|Kuřecí prsa syrová=.35;Ledový salát=.25;Rajče=.2;Okurka salátová=.2;Olivový olej=.02
Tuňákový salát se zeleninou|Tuňák ve vlastní šťávě=.35;Ledový salát=.25;Rajče=.2;Okurka salátová=.15;Olivový olej=.015
Šopský salát|Rajče=.35;Okurka salátová=.3;Paprika=.15;Balkánský sýr / feta=.15;Cibule=.04;Olivový olej=.02
Zeleninová polévka|Mrkev=.12;Celer bulvový=.08;Brambory syrové=.12;Pórek=.05;Květák syrový=.1;Řepkový / slunečnicový olej=.01
Čočková polévka|Čočka suchá=.1;Mrkev=.08;Cibule=.05;Brambory syrové=.08;Řepkový / slunečnicový olej=.015
Omeleta se zeleninou|Vejce syrové=.6;Paprika=.2;Žampiony syrové=.2;Řepkový / slunečnicový olej=.02
Míchaná vejce ze 3 vajec|Vejce syrové=.95;Máslo=.03
Vejce vařené|Vejce syrové=1
Pomazánka z tvarohu a pažitky|Tvaroh polotučný=.85;Zakysaná smetana 12 %=.15
Tuňáková pomazánka|Tuňák ve vlastní šťávě=.6;Lučina / čerstvý sýr=.35
Ovesná kaše s mlékem|Ovesné vločky (suché)=.16;Mléko polotučné=.85
Ovesná kaše s ovocem|Ovesné vločky (suché)=.13;Mléko polotučné=.65;Jablko=.25
Brambory vařené|Brambory syrové=1.15
Bramborová kaše|Brambory syrové=.95;Mléko polotučné=.2;Máslo=.02
Rýže vařená|Rýže suchá=.36
Rýže natural vařená|Rýže natural suchá=.36
Těstoviny vařené|Těstoviny suché=.42
Celozrnné těstoviny vařené|Celozrnné těstoviny suché=.42
Bulgur vařený|Bulgur suchý=.35
Kuskus vařený|Kuskus suchý=.4
Pohanka vařená|Pohanka suchá=.36
Quinoa vařená|Quinoa suchá=.36
Cizrna vařená|Cizrna suchá=.4
Čočka vařená|Čočka suchá=.4
Fazole vařené|Fazole suché=.4
Dušená zelenina|Mražená zeleninová směs=1.05
Dušený špenát|Špenát čerstvý nebo mražený=1.1;Česnek=.01
Brokolice vařená|Brokolice syrová=1.2
Květák vařený|Květák syrový=1.2`.trim().split('\n').map((r) => {
  const [n, s] = r.split('|');
  return [n, s.split(';').map((x) => { const i = x.lastIndexOf('='); return [x.slice(0, i), Number(x.slice(i + 1))]; })];
}));
export const ODDELENI = ['Ovoce a zelenina', 'Maso, ryby, vejce', 'Mléčné', 'Pečivo', 'Trvanlivé a ostatní'];
function oddeleni(j) {
  if (!j) return ODDELENI[4];
  if (j.kategorie === 'Ryby a vejce' || j.kategorie === 'Maso a uzeniny') return ODDELENI[/tuňák|sardinky/i.test(j.nazev) ? 4 : 1];
  if (j.kategorie === 'Mléčné výrobky a sýry' || j.nazev === 'Máslo') return ODDELENI[2];
  if (j.kategorie === 'Pečivo') return ODDELENI[3];
  if (j.kategorie === 'Ovoce' || j.kategorie === 'Zelenina a houby') return ODDELENI[/sušen|rozinky|steriliz|sterilov/i.test(j.nazev) ? 4 : 0];
  if (j.kategorie === SUROVINY) {
    if (j.b > 10 && j.s < 5 && !/kakao/i.test(j.nazev)) return ODDELENI[1];
    if (/česnek/i.test(j.nazev) || (j.kcal < 90 && !/konzerv|passata|protlak|^sůl/i.test(j.nazev))) return ODDELENI[0];
  }
  return ODDELENI[4];
}
// Polozky [{j, g}], j s receptem se rozloží na suroviny. Vrátí [{nazev, mnozstvi, oddeleni}].
export function nakup(polozky, lidi = 1) {
  const podle = new Map(JIDLA.map((j) => [j.nazev, j])), sou = new Map();
  const pridej = (j, g, hloubka = 0) => {
    if (j.recept && hloubka < 3) {
      const r = spocitejRecept(j.recept);
      for (const x of j.recept.suroviny) pridej({ ...(podle.get(x.nazev) || x) }, (x.g * g) / r.hmotnost, hloubka + 1);
    } else if (NAKUP[j.nazev] && podle.has(j.nazev)) for (const [n, k] of NAKUP[j.nazev]) pridej(podle.get(n), g * k, hloubka + 1);
    else { const s = sou.get(j.nazev) || { j, g: 0 }; s.g += g; sou.set(j.nazev, s); }
  };
  for (const x of polozky) pridej(x.j, x.g * lidi);
  return [...sou.values()].map(({ j, g }) => ({ nazev: j.nazev.replace(/ (syrov[áéýí]|such[áéý])$/, ' ($1)'), klic: j.nazev, mnozstvi: mnozstvi(j, g), oddeleni: oddeleni(j) }))
    .sort((a, b) => ODDELENI.indexOf(a.oddeleni) - ODDELENI.indexOf(b.oddeleni) || a.nazev.localeCompare(b.nazev, 'cs'));
}
function mnozstvi(j, g) {
  const u = j.ml || /^(Mléko|Kefír|Podmáslí)/.test(j.nazev) ? 'ml' : 'g', p = j.porce?.[0];
  const text = g >= 1000 ? `${(Math.ceil(g / 100) / 10).toLocaleString('cs-CZ')} ${u === 'g' ? 'kg' : 'l'}` : `${Math.max(5, g < 50 ? Math.ceil(g / 5) * 5 : Math.ceil(g / 10) * 10)} ${u}`;
  if (p && /^(kus|kelímek|konzerva|sáček|kostka|vanička)$/.test(p.nazev) && !/^(Kefír|Brambory|Okurky)/.test(j.nazev)) {
    const n = Math.max(1, Math.ceil(g / p.g - 0.15));
    return p.nazev === 'kus' ? `${n} ks` : `${n}× ${p.nazev} ${p.g} g`;
  }
  return text;
}
