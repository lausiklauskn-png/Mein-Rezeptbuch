// „Quanto costa?“ – Kern-Rechnung (kern/modell/kosten.mjs). Klaus 01.12.2026: nur der verbrauchte Anteil zählt, Mengen folgen den Portionen,
// unsicher = Vorschlag, fehlt die Packung: fragen statt raten.
import test from 'node:test';
import assert from 'node:assert/strict';
import { leseEinkauf, zuordnen, rechne, preisSetzen, verlaufMerken, kostenWerte, zutatKosten, packungAus, preisVerlauf, letzterPreis, schluessel, mengeImNamen, preisZahl, mengeZahl } from '../kern/modell/kosten.mjs';

const REZ = { servings: 4, ings: [
  { amt: '500', unit: 'g', name: 'Spaghetti' }, { amt: '250', unit: 'g', name: 'Schinkenwürfel' }, { amt: '200', unit: 'ml', name: 'Sahne' },
  { amt: '2', unit: '', name: 'Zwiebeln' }, { amt: '', unit: '', name: 'Salz' }, { amt: '2', unit: 'EL', name: 'Olivenöl' } ] };

test('Einkauf per Sprache: Posten, Packung und Preis (Klaus’ Satz)', () => {
  const p = leseEinkauf('Spaghetti 500 Gramm 1,99 €, Schinkenwürfel 250 Gramm 1,99 €, Sauce Hollandaise 200 Gramm 89 Cent und Sahne 1 Euro 29');
  assert.deepEqual(p.map((x) => [x.name, x.menge, x.einheit, x.preis]), [['Spaghetti', 500, 'gramm', 1.99], ['Schinkenwürfel', 250, 'gramm', 1.99], ['Sauce Hollandaise', 200, 'gramm', 0.89], ['Sahne', null, null, 1.29]]);
});
test('Einkauf getippt ohne Euro-Zeichen, je Zeile; „1 Komma 99“ gesprochen', () => {
  assert.deepEqual(leseEinkauf('Spaghetti 500 g 1,99\nButter 250 g 2,29').map((x) => [x.name, x.menge, x.preis]), [['Spaghetti', 500, 1.99], ['Butter', 250, 2.29]]);
  assert.equal(leseEinkauf('Milch 1 l 1 Komma 19 Euro')[0].preis, 1.19);
  assert.equal(leseEinkauf('Spaghetti 500 g')[0].unklar, 'preis');
});
test('Zahlen: Preise und Mengen', () => {
  assert.equal(preisZahl('1 € 99'), 1.99); assert.equal(preisZahl('99 Cent'), 0.99); assert.equal(preisZahl('2,5'), 2.5); assert.equal(preisZahl('abc'), null);
  assert.equal(mengeZahl('1 ½'), 1.5); assert.equal(mengeZahl('400-500'), 450); assert.equal(mengeZahl('etwas'), null);
});
test('Zuordnung: gleich und zusammengesetzt = sicher, Marke = nur Vorschlag, eine Zutat nur einmal sicher', () => {
  const z = REZ.ings;
  const a = zuordnen([{ name: 'Spaghetti' }, { name: 'Schinkenwuerf.' }, { name: 'Birkel Nudeln' }, { name: 'Schlagsahne' }, { name: 'Spaghetti N.5' }, { name: 'Klopapier' }], z);
  assert.equal(a[0].sicher, true); assert.equal(a[0].zutat, 0);
  assert.equal(a[1].sicher, true); assert.equal(a[1].zutat, 1, 'abgekürzt auf dem Bon');
  assert.equal(a[2].sicher, false); assert.equal(a[2].zutat, null); assert.ok(a[2].vorschlaege.includes(0), 'Birkel Nudeln → Spaghetti als Vorschlag');
  assert.equal(a[3].sicher, true, 'Schlagsahne enthält Sahne'); assert.equal(a[3].zutat, 2);
  assert.equal(a[4].sicher, false, 'zweiter Posten für dieselbe Zutat wird Vorschlag');
  assert.equal(a[5].zutat, null); assert.deepEqual(a[5].vorschlaege, []);
});
test('Nur der verbrauchte Anteil zählt; Mengen folgen den Portionen', () => {
  let k = {};
  k = preisSetzen(k, 'Spaghetti', { menge: 1000, einheit: 'g', preis: 2.00 });
  k = preisSetzen(k, 'Schinkenwürfel', { menge: 250, einheit: 'g', preis: 1.99 });
  const r4 = rechne(REZ, k, 4); assert.equal(r4.summe, 2.99); assert.equal(r4.fehlen, 4);
  const r8 = rechne(REZ, k, 8); assert.equal(r8.summe, 5.98); assert.equal(r8.proPortion, 0.75);
});
test('Einheiten: kg/g, l/ml, EL geschätzt, Stück über Gewicht geschätzt, fehlende Packung fragt', () => {
  assert.deepEqual(zutatKosten({ amt: '200', unit: 'ml', name: 'Sahne' }, { menge: 1, einheit: 'l', preis: 3 }), { betrag: 0.6, ungefaehr: false });
  const el = zutatKosten({ amt: '2', unit: 'EL', name: 'Olivenöl' }, { menge: 500, einheit: 'ml', preis: 5 }); assert.equal(el.ungefaehr, true); assert.ok(Math.abs(el.betrag - 0.3) < 1e-9);
  const zw = zutatKosten({ amt: '2', unit: '', name: 'Zwiebeln' }, { menge: 1, einheit: 'kg', preis: 1.6 }); assert.equal(zw.ungefaehr, true); assert.ok(Math.abs(zw.betrag - 0.256) < 1e-9);
  assert.deepEqual(zutatKosten({ amt: '500', unit: 'g', name: 'Spaghetti' }, { preis: 1.99 }), { fehlt: 'packung' });
  assert.deepEqual(zutatKosten({ amt: '', unit: '', name: 'Salz' }, { menge: 500, einheit: 'g', preis: 0.5 }), { fehlt: 'menge' });
  assert.deepEqual(zutatKosten({ amt: '', unit: '', name: 'Salz' }, { anteil: 0.05 }, 2), { betrag: 0.1, ungefaehr: true });
  assert.deepEqual(zutatKosten({ amt: '1', unit: 'Stück', name: 'Ingwerwurzel-Sorte X' }, { menge: 1, einheit: 'kg', preis: 5 }), { fehlt: 'umrechnung' });
});
test('Verlauf mit Datum und Veränderung pro Portion', () => {
  let k = preisSetzen({}, 'Spaghetti', { menge: 500, einheit: 'g', preis: 1.0 }, new Date(2026, 2, 3));
  k = verlaufMerken(k, rechne(REZ, k, 4), new Date(2026, 2, 3));
  k = preisSetzen(k, 'Spaghetti', { menge: 500, einheit: 'g', preis: 1.2 }, new Date(2026, 11, 7));
  k = verlaufMerken(k, rechne(REZ, k, 4), new Date(2026, 11, 7));
  k = verlaufMerken(k, rechne(REZ, k, 4), new Date(2026, 11, 7));   // derselbe Tag ersetzt
  assert.equal(k.verlauf.length, 2);
  const w = kostenWerte(k, 8); assert.equal(w.summe, 2.4); assert.equal(w.proPortion, 0.3); assert.equal(w.vorher.proPortion, 0.25); assert.equal(w.prozent, 20); assert.equal(w.vorher.datum, '2026-03-03');
  const pv = preisVerlauf(k, 'Spaghetti'); assert.equal(pv.length, 2); assert.equal(pv[1].prozent, 20);
  assert.equal(kostenWerte({}, 4), null);
});
test('Letzter bekannter Preis aus anderen Rezepten (Vorschlag); Schlüssel Einzahl = Mehrzahl', () => {
  const a = { kosten: preisSetzen({}, 'Zwiebeln', { menge: 1, einheit: 'kg', preis: 1.49 }, new Date(2026, 0, 1)) };
  const b = { kosten: preisSetzen({}, 'Zwiebel', { menge: 1, einheit: 'kg', preis: 1.69 }, new Date(2026, 5, 1)) };
  assert.equal(schluessel('Zwiebeln'), schluessel('Zwiebel'));
  assert.equal(letzterPreis([a, b], 'Zwiebeln').preis, 1.69);
});
test('Packung lesen und Menge im Bon-Namen', () => {
  assert.deepEqual(packungAus('500 g'), { menge: 500, einheit: 'g' }); assert.deepEqual(packungAus('1,5 l'), { menge: 1.5, einheit: 'l' });
  assert.deepEqual(packungAus('6'), { menge: 6, einheit: 'stk' }); assert.deepEqual(packungAus('10er'), { menge: 10, einheit: 'stk' }); assert.equal(packungAus('viel'), null);
  assert.deepEqual(mengeImNamen('MILCH 6X1,5L'), { menge: 9, einheit: 'l', rest: 'MILCH' });
  assert.deepEqual(mengeImNamen('EIER 10ER'), { menge: 10, einheit: 'stk', rest: 'EIER' });
});
import { druckRezept } from '../kern/ausgabe/druck.mjs';
test('Druck: die Kostenzeile steht im Blatt, entschärft; ohne Text keine Zeile', () => {
  const r = { name: 'Spaghetti', servings: 4, ings: [{ amt: '500', unit: 'g', name: 'Spaghetti' }], steps: [{ txt: 'Kochen.' }] };
  const mit = druckRezept(r, { kosten: 'Kosten 15,00 € · 5 Portionen · 3,00 € pro Portion <b>' });
  assert.match(mit, /<p class="kosten">Kosten 15,00 € · 5 Portionen · 3,00 € pro Portion &lt;b&gt;<\/p>/);
  assert.doesNotMatch(druckRezept(r, {}), /class="kosten"/);
});
