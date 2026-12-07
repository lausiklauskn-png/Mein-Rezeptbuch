// Bons lesen ohne KI (kern/import/bon.mjs): Klaus 07.12.2026, Epson-Scanner mit eigener Texterkennung (.txt oder durchsuchbares PDF).
import test from 'node:test';
import assert from 'node:assert/strict';
import { leseBon, istBon, einzelPreis, kiAntwort, kiAuftrag, bonName } from '../kern/import/bon.mjs';

const REWE = `REWE Markt GmbH
Musterstr. 12
79098 Freiburg
                         EUR
SPAGHETTI N.5 500G          1,99 B
SCHINKENWUERF.              1,99 B
SAUCE HOLLAND.              0,89 B
  2 Stk x   0,89
SAUCE HOLLAND.              1,78 B
BANANEN                     1,36 B
  0,456 kg x  2,99 EUR/kg
RABATT                     -0,20 B
PFAND 0,25                  0,25 A
--------------------------------------
SUMME                EUR    6,90
Geg. VISA            EUR    6,90
Steuer %  Netto  Steuer  Brutto
B= 7,0%   6,28   0,44    6,72`;

test('REWE-Bon: Posten, Menge im Namen, „2 x“, Gewicht, Rabatt, Pfand, Summe', () => {
  const b = leseBon(REWE);
  assert.equal(b.summe, 6.9);
  const n = b.posten.map((p) => [p.name, p.menge, p.einheit, p.preis, p.anzahl, !!p.nebenbei]);
  assert.deepEqual(n, [
    ['Spaghetti N.5', 500, 'g', 1.99, 1, false],
    ['Schinkenwuerf.', null, null, 1.99, 1, false],
    ['Sauce Holland.', null, null, 0.89, 1, false],
    ['Sauce Holland.', null, null, 1.78, 2, false],
    ['Bananen', 456, 'g', 1.16, 1, false],
    ['Pfand 0,25', null, null, 0.25, 1, true],
  ]);
  assert.equal(einzelPreis(b.posten[3]), 0.89);
  assert.deepEqual(b.unklar, []);
  assert.equal(istBon(REWE), true);
});
test('Lidl-Art: Mengenzeile VOR dem Posten, Artikelnummer vorne', () => {
  const b = leseBon(`LIDL\n2 x 1,19\n123456 Joghurt Natur 1,5% 500g 2,38 A\nButter 250g 2,29 A\nzu zahlen 4,67`);
  assert.deepEqual(b.posten.map((p) => [p.name, p.anzahl, p.preis, p.menge]), [['Joghurt Natur 1,5%', 2, 2.38, 500], ['Butter', 1, 2.29, 250]]);
  assert.equal(b.summe, 4.67);
});
test('Unklare Zeilen bleiben sichtbar, Kopfzeilen zählen nicht', () => {
  const b = leseBon('Markt\nTel. 0761 123456\nMEHL 405 1KG 0,79 A\n§%& ??? 1x\nZUCKER 1,19 A\nSUMME 1,98');
  assert.deepEqual(b.posten.map((p) => p.name), ['Mehl 405', 'Zucker']);
  assert.equal(b.posten[0].menge, 1); assert.equal(b.posten[0].einheit, 'kg');
  assert.equal(istBon('Liebe Grüße\nbis morgen'), false);
});
test('KI-Antwort: nur Zahlen in ihren Grenzen, Name ohne < >, alles Vorschlag', () => {
  const a = kiAntwort({ zuordnung: [{ posten: 0, zutat: 1, sicher: true }, { posten: 9, zutat: 0 }, { posten: 1, zutat: null }], zeilen: [{ zeile: 'u0', name: '<b>Mehl</b>', menge: 1000, einheit: 'g', preis: '0,79' }, { zeile: 'u7', name: 'x', preis: 1 }] }, 2, 3, 1);
  assert.deepEqual(a.zuordnung, [{ posten: 0, zutat: 1, sicher: true }, { posten: 1, zutat: null, sicher: false }]);
  assert.deepEqual(a.zeilen, [{ zeile: 0, name: 'bMehl/b', menge: 1000, einheit: 'g', preis: 0.79 }]);
  assert.match(kiAuftrag([{ name: 'Birkel Nudeln', preis: 1.99 }], ['Spaghetti']), /0: Birkel Nudeln 1,99 €[\s\S]*0: Spaghetti/);
  assert.equal(bonName('SAH.HOLLAND.'), 'Sah.Holland.');
});
