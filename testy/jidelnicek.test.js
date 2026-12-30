import test from 'node:test';
import assert from 'node:assert/strict';
import * as V from '../js/vypocty.js';
import * as J from '../js/jidelnicek.js';
import { JIDLA, hledej } from '../js/databaze.js';

const by = (id) => JIDLA.find((j) => j.id === id), nz = (n) => JIDLA.find((j) => j.nazev === n);
test('recept: porce je podíl z celku, hmotnost po uvaření mění jen hodnoty na 100 g', () => {
  const suroviny = [{ ...nz('Rýže suchá'), g: 200 }, { ...nz('Kuřecí prsa syrová'), g: 500 }];
  const a = J.spocitejRecept({ suroviny, porci: 4 }), b = J.spocitejRecept({ suroviny, porci: 4, hotovo: 1000 });
  assert.equal(a.porce.kcal, (700 + 550) / 4); assert.equal(b.porce.kcal, a.porce.kcal);
  assert.equal(b.na100.kcal, 125); assert.equal(b.gPorce, 250);
});
test('jídelníček drží kalorie, bílkoviny, zakázaná jídla a oběd na dva dny', () => {
  for (const kcal of [1200, 1500, 2100, 2800]) for (let seed = 0; seed < 30; seed++) {
    const cile = V.ziviny({ pohlavi: 'm', vyska: 178 }, kcal < 1600 ? 60 : 85, kcal);
    const nechci = ['db:Losos s bramborem a zeleninou', 'db:Skyr bílý'];
    const dny = J.sestavJidelnicek([1, 2, 3, 4].map((i) => ({ d: '2027-01-0' + i, cile })), { seed, nechci, dvakrat: true });
    for (const d of dny) {
      const s = V.soucet(d.j.map((x) => V.zGramu(by(x.id), x.g)));
      assert.ok(s.kcal > 0.9 * kcal && s.kcal < 1.12 * kcal, `${kcal}/${seed}: ${s.kcal}`);
      assert.ok(s.b > 0.7 * cile.b, `bílkoviny ${kcal}/${seed}: ${s.b} z ${cile.b}`);
      assert.ok(d.j.every((x) => !nechci.includes(x.id)));
    }
    const obed = (i) => dny[i].j.filter((x) => x.chod === 'obed').map((x) => x.id).join();
    assert.equal(obed(0), obed(1));
  }
});
test('jídelníček dá přednost jídlům uživatele', () => {
  const cile = V.ziviny({ pohlavi: 'm', vyska: 178 }, 85, 2000), j = { ...nz('Hovězí guláš s knedlíkem'), id: 'moje:1', nazev: 'Můj guláš' };
  let n = 0;
  for (let seed = 0; seed < 40; seed++) if (J.sestavJidelnicek([{ d: D, cile }], { seed, vlastni: [{ pol: [{ j, g: 450 }], chody: ['obed'] }] })[0].j.some((x) => x.id === 'moje:1')) n++;
  assert.ok(n > 8, n);
});
const D = '2027-01-01';
test('nákup rozloží jídla i recepty na suroviny a násobí lidmi', () => {
  const recept = { suroviny: [{ ...nz('Rýže vařená'), g: 100 }, { ...nz('Vejce vařené'), g: 104 }], porci: 2 };
  const n = J.nakup([{ j: { nazev: 'Můj', recept }, g: 204 }, { j: nz('Kuřecí prsa přírodní'), g: 200 }, { j: nz('Jablko'), g: 170 }], 2);
  const m = Object.fromEntries(n.map((x) => [x.klic, x]));
  assert.equal(m['Kuřecí prsa syrová'].mnozstvi, '540 g'); assert.equal(m['Kuřecí prsa syrová'].oddeleni, 'Maso, ryby, vejce');
  assert.equal(m['Vejce syrové'].mnozstvi, '4 ks'); assert.equal(m['Rýže suchá'].mnozstvi, '80 g');
  assert.equal(m.Jablko.mnozstvi, '2 ks'); assert.ok(!m['Rýže vařená'] && !m['Můj']);
});
test('všechna jídla v jídelníčku i nákupu jsou v databázi', () => {
  for (const chod of V.CHODY) for (let seed = 0; seed < 200; seed++) {
    const p = J.vyberChod({ chod: chod.id, kcal: 400, cile: { b: 100, kcal: 2000 }, seed });
    assert.ok(p.every((x) => x.j && x.g > 0));
    assert.ok(J.nakup(p).every((x) => nz(x.klic)));
  }
});
test('hledání: syrové suroviny jsou v receptu první, jinde ne', () => {
  assert.match(hledej('kureci prsa', JIDLA, 40, true)[0].nazev, /syrová/);
  assert.doesNotMatch(hledej('kureci prsa', JIDLA)[0].nazev, /syrová/);
});
