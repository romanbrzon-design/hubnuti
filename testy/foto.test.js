import test from 'node:test';
import assert from 'node:assert/strict';
import { zProduktu, prectiOdpoved, zAdresy, adresaStranky, STRANKA, textProClaude } from '../js/foto.js';

test('výrobek: běžné hodnoty, hodnoty po přípravě, nula a chybějící údaje', () => {
  assert.equal(zProduktu({ product_name: 'A', nutriments: { 'energy-kcal_100g': 118 } }, '1').kcal, 118);
  const p = zProduktu({ product_name: 'B', nutriments: { 'energy-kcal_prepared_100g': 111, proteins_prepared_100g: 4 } }, '2');
  assert.deepEqual([p.kcal, p.b], [111, 4]);
  assert.equal(Math.round(zProduktu({ nutriments: { energy_100g: 418.4 } }, '3').kcal), 100);
  assert.equal(zProduktu({ nutriments: { 'energy-kcal_100g': 0 } }, '4').kcal, 0);
  assert.equal(zProduktu({ nutriments: {} }, '5'), null);
});
test('odpověď z fotky: text kolem, přepočet na 100 g, nesmysl', () => {
  const r = prectiOdpoved('Tady: {"jidla":[{"nazev":"Rýže","gramy":200,"kcal":260,"b":5,"s":57,"t":1}],"poznamka":"x"} hotovo');
  assert.equal(r.jidla[0].kcal, 130);
  assert.throws(() => prectiOdpoved('nic'));
  assert.throws(() => prectiOdpoved('{"jidla":'));
});
test('výsledek v adrese: diakritika a procenta, cizí adresa, poškozený', () => {
  const j = { jidla: [{ nazev: 'Sýr 30 % & žemle', gramy: 100, kcal: 90, b: 5, s: 12, t: 2 }], poznamka: '' };
  assert.equal(zAdresy('#jidlo=' + encodeURIComponent(JSON.stringify(j))).jidla[0].nazev, 'Sýr 30 % & žemle');
  assert.equal(zAdresy('#neco'), null);
  assert.equal(zAdresy(''), null);
  assert.throws(() => zAdresy('#jidlo=%7Bzle'));
});
test('stránka s fotkou se na Androidu otevře v Chromu, jinde obyčejně', () => {
  assert.match(adresaStranky('Mozilla/5.0 (Linux; Android 16)'), /^intent:\/\/claude\.ai\/artifact\/\w+#Intent;scheme=https;package=com\.android\.chrome;.*end$/);
  assert.equal(adresaStranky('Mozilla/5.0 (iPhone)'), STRANKA);
});
test('odkaz z odpovědi Claude: adresa, zakódovaná diakritika, celá zkopírovaná odpověď i vzor ze zadání', () => {
  const h = '#j=Kuřecí-řízek,150,375,30,21,1,0,19,3,1,1.6;Brambory,200,160,4,34,2,0,0.2,0,4,0.4';
  const r = zAdresy(h);
  assert.deepEqual(r.jidla.map((j) => [j.nazev, j.g, Math.round(j.kcal)]), [['Kuřecí řízek', 150, 250], ['Brambory', 200, 80]]);
  assert.equal(r.jidla[0].sul.toFixed(2), '1.07');
  assert.deepEqual(zAdresy(encodeURI(h)), r);
  assert.deepEqual(prectiOdpoved(`[Přidat do Hubnutí](https://x.cz/${h})\nNevidím omáčku.`), r);
  assert.equal(prectiOdpoved(textProClaude('půlka')).jidla.length, 2);
  assert.throws(() => zAdresy('#j=nic'));
});
