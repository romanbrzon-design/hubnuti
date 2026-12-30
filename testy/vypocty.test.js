import test from 'node:test';
import assert from 'node:assert/strict';
import * as V from '../js/vypocty.js';
import * as CH from '../js/chuze.js';
import { JIDLA, hledej } from '../js/databaze.js';

const D = '2027-01-01';
const muz = { pohlavi: 'm', rok: 1987, vyska: 180, prace: 'sedava', sport: {} };
const zena = { pohlavi: 'z', rok: 1987, vyska: 165, prace: 'sedava', sport: {} };

test('klidový výdej podle Mifflin-St Jeor', () => {
  assert.equal(V.klidovyVydej(muz, 90, null, D), 900 + 1125 - 200 + 5);
  assert.equal(V.klidovyVydej(zena, 70, null, D), 700 + 1031.25 - 200 - 161);
});
test('5 kg za půl roku je schodek asi 210 kcal', () => {
  const p = V.plan(muz, { vaha: 85, datum: '2027-07-02' }, 90, null, D);
  assert.equal(p.stav, 'stiha');
  assert.ok(Math.abs(p.schodek - 5 * 7700 / 182) < 0.01);
  assert.equal(p.kcal, Math.round((1830 * 1.4 - p.schodek) / 10) * 10);
});
test('nereálný cíl se omezí a nabídne se bezpečné datum', () => {
  const p = V.plan(zena, { vaha: 55, datum: '2027-02-01' }, 70, null, D);
  assert.equal(p.stav, 'moc-rychle');
  assert.ok(p.kcal >= 1200);
  assert.ok(p.datum > '2027-02-01');
  const p2 = V.plan(zena, { vaha: 55, datum: p.datum }, 70, null, D);
  assert.equal(p2.stav, 'stiha');
});
test('nikdy pod minimum, ani u malé drobné ženy', () => {
  for (const kg of [48, 55, 60, 80, 120]) for (const datum of ['2027-01-05', '2026-01-01', '2030-01-01'])
    for (const pr of [muz, zena, { ...zena, rok: 1945, vyska: 150 }]) {
      const p = V.plan(pr, { vaha: kg - 8, datum }, kg, null, D);
      assert.ok(p.kcal >= Math.min(V.minimumKcal(pr.pohlavi), Math.round(p.celkem / 10) * 10), JSON.stringify([kg, datum, p]));
      assert.ok(p.schodek >= 0);
    }
});
test('těhotenství a děti bez schodku', () => {
  assert.equal(V.plan({ ...zena, tehotenstvi: true }, { vaha: 60, datum: '2027-07-01' }, 70, null, D).schodek, 0);
  assert.equal(V.plan({ ...muz, rok: 2012 }, { vaha: 60, datum: '2027-07-01' }, 70, null, D).schodek, 0);
});
test('živiny dají dohromady cílové kalorie a drží se v doporučeném rozmezí', () => {
  for (const [pr, kg, kcal] of [[muz, 90, 2350], [muz, 140, 2400], [zena, 60, 1300], [zena, 95, 1500], [zena, 75, 1200], [zena, 55, 1250]]) {
    const z = V.ziviny(pr, kg, kcal);
    assert.ok(Math.abs(4 * z.b + 4 * z.s + 9 * z.t - kcal) < 8);
    assert.ok(4 * z.s / kcal >= 0.445 && 4 * z.s / kcal <= 0.6, `sacharidy ${4 * z.s / kcal}`);
    assert.ok(9 * z.t / kcal >= 0.24 && 9 * z.t / kcal <= 0.31);
  }
});
test('datum přes letní čas a konec roku', () => {
  assert.equal(V.posunDen('2027-03-27', 2), '2027-03-29');
  assert.equal(V.posunDen('2026-12-31', 1), '2027-01-01');
  assert.equal(V.rozdilDni('2027-03-01', '2027-04-01'), 31);
});
test('posudek jídla', () => {
  const rizek = JIDLA.find((j) => j.nazev === 'Smažený kuřecí řízek');
  const cile = V.ziviny(muz, 90, 2300);
  const nic = V.soucet([]);
  assert.equal(V.posudek(rizek, 150, nic, cile, 800).typ, 'ano');
  const plno = { ...nic, kcal: 2100 };
  const p = V.posudek(rizek, 150, plno, cile, 200);
  assert.equal(p.typ, 'ne');
  assert.equal(p.vejdeSe, 80);
});
test('tipy se vejdou do zbývajících kalorií', () => {
  const cile = V.ziviny(zena, 70, 1500);
  for (const [sn, hod] of [[0, 8], [400, 12], [900, 16], [1100, 18], [1450, 20]]) {
    const s = { ...V.soucet([]), kcal: sn };
    const dalsi = V.dalsiChod([], cile.kcal - sn, hod);
    for (let i = 0; i < 20; i++) {
      const t = V.doporuc(JIDLA, s, cile, dalsi, i);
      if (dalsi.kcal > 150) assert.ok(t.length >= 2, `málo tipů ${sn} ${hod}`);
      for (const x of t) assert.ok(sn + x.kcal <= cile.kcal * 1.02);
    }
  }
});
test('skutečný výdej z deníku a váhy', () => {
  const dny = {}, vahy = [];
  for (let i = 1; i <= 27; i++) {
    const d = V.posunDen(D, -i);
    dny[d] = { j: [{ kcal: 2000 }] };
    if (i % 3 === 0) vahy.push({ d, kg: 90 + i * (0.5 / 7) });   // hubne 0,5 kg týdně
  }
  const r = V.skutecnyVydej(dny, vahy, D, 2300);
  assert.ok(r.hotovo);
  assert.ok(Math.abs(r.vydej - 2550) < 1);
  assert.equal(r.korekce, 1.05);
  assert.equal(V.skutecnyVydej({}, vahy, D, 2300).hotovo, false);
});
test('databáze: kalorie odpovídají živinám a údaje dávají smysl', () => {
  assert.ok(JIDLA.length > 300);
  assert.equal(new Set(JIDLA.map((j) => j.id)).size, JIDLA.length);
  for (const j of JIDLA) {
    for (const k of V.ZIVINY) assert.ok(Number.isFinite(j[k]) && j[k] >= 0, j.nazev + k);
    assert.ok(j.c <= j.s && j.vc <= j.c && j.n <= j.t, j.nazev);
    assert.ok(j.porce.length && j.porce.every((p) => p.g > 0), j.nazev);
    if (j.kategorie !== 'Alkohol') assert.ok(Math.abs(4 * j.b + 4 * j.s + 9 * j.t + 2 * j.v - j.kcal) <= Math.max(8, j.kcal * 0.07), j.nazev);
  }
});
test('hledání bez háčků a po částech slov', () => {
  assert.equal(hledej('svickova', JIDLA)[0].nazev, 'Svíčková na smetaně s knedlíkem');
  assert.ok(hledej('riz bram', JIDLA).some((j) => j.nazev === 'Smažený řízek s bramborem'));
  assert.equal(hledej('xyzq', JIDLA).length, 0);
});
test('tempo cíle: stejných 5 kg za 3 měsíce je pro někoho v pohodě a pro někoho moc', () => {
  const datum = '2027-04-01', t = (pr, kg, kolik = 5) => V.plan(pr, { vaha: kg - kolik, datum }, kg, null, D);
  assert.equal(t(muz, 95).tempo, 'klidne');
  assert.equal(t(zena, 75).tempo, 'svizne');
  assert.equal(t(zena, 60).tempo, 'rychle');
  assert.equal(t(muz, 95, 9).tempo, 'svizne');
  assert.equal(t(muz, 95, 20).stav, 'moc-rychle');
  for (const [pr, kg, kolik] of [[muz, 95, 9], [zena, 75, 5], [zena, 60, 5]]) {
    const p = t(pr, kg, kolik), q = V.plan(pr, { vaha: kg - kolik, datum: p.klidneDatum }, kg, null, D);
    assert.equal(q.tempo, 'klidne');
  }
});
test('chůze: výdej roste s rychlostí', () => {
  assert.equal(V.metChuze(0), 3.5);
  assert.equal(V.metChuze(5), 3.8);
  assert.equal(V.metChuze(20), 8.5);
  for (let v = 1; v < 9; v += 0.1) assert.ok(V.metChuze(v + 0.1) >= V.metChuze(v));
});
test('procházka: měření, stání, zhasnutý displej a skok polohy', () => {
  const krok = 1.4 / 111195;   // 1,4 m na sever
  const jdi = (p, od, s, lat, v = 1) => { for (let i = 0; i <= s; i += 5) p = CH.pridejPolohu(p, { lat: lat + krok * i * v, lon: 16, acc: 12, t: (od + i) * 1000 }); return p; };
  let p = jdi({ od: 0, m: 0, s: 0 }, 1, 600, 49);
  assert.ok(Math.abs(CH.rychlost(p) - 5.04) < 0.15, CH.rychlost(p));
  const m = p.m;
  p = jdi(p, 1801, 300, 49.02);                    // 20 minut tma, mezitím ušel dál
  assert.ok(Math.abs(p.m - m - 420) < 25 && Math.abs(p.s - 900) < 1);
  assert.ok(Math.abs(CH.rychlost(p) - 5.04) < 0.2);
  const stoji = jdi({ od: 0, m: 0, s: 0 }, 1, 600, 49, 0);
  assert.equal(stoji.m, 0); assert.equal(CH.rychlost(stoji), null);
  const skok = CH.pridejPolohu(p, { lat: 49.5, lon: 16, acc: 10, t: p.fix + 5000 });
  assert.equal(skok.m, p.m);
  assert.equal(CH.pridejPolohu(p, { lat: 49.5, lon: 16, acc: 500, t: p.fix + 5000 }), p);
});
