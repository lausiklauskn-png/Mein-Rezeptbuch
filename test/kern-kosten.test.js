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

/* Paket D (Klaus 08.12.2026): Dosen, Früchte nach Kilopreis, eigenes Stückgewicht, Zutat nicht mitrechnen. */
import { ohneSetzen, stueckSetzen, istPackungswort } from '../kern/modell/kosten.mjs';
const preis = (menge, einheit, p) => ({ menge, einheit, preis: p });
test('Packungswort: „1 Dose Mango“ + Packung 425 g zu 1,49 € = 1,49 €, genau', () => {
  const r = zutatKosten({ amt: '1', unit: 'Dose', name: 'Mango' }, preis(425, 'g', 1.49));
  assert.equal(Math.round(r.betrag * 100) / 100, 1.49); assert.equal(r.ungefaehr, false, 'Füllmenge oder Abtropfgewicht steht da – nicht „ca.“');
  assert.equal(Math.round(zutatKosten({ amt: '½', unit: 'Glas', name: 'Kapern' }, preis(100, 'g', 2)).betrag * 100) / 100, 1, 'ein halbes Glas');
  assert.equal(Math.round(zutatKosten({ amt: '2', unit: 'Dosen', name: 'Tomaten' }, preis(3, 'Stück', 2.49)).betrag * 100) / 100, 1.66, 'Packung in Stück: wie bisher');
  for (const w of ['Dose', 'dosen', 'Glas', 'Becher', 'Packung', 'Pck.', 'Flasche', 'Tüte', 'Beutel', 'Päckchen']) assert.ok(istPackungswort(w), w);
  for (const w of ['g', 'Bund', 'Blatt', 'Zehe', '']) assert.ok(!istPackungswort(w), w);
});
test('Früchte nach Kilopreis: „¼ Mango“ + 1 kg zu 2,99 € ≈ 0,15 € (ca.)', () => {
  const r = zutatKosten({ amt: '¼', unit: '', name: 'Mango' }, preis(1, 'kg', 2.99));
  assert.equal(Math.round(r.betrag * 100) / 100, 0.15); assert.equal(r.ungefaehr, true);
  for (const f of ['Ananas', 'Maracujas', 'Papaya', 'Kiwis', 'Pfirsiche', 'Mango']) assert.ok(!zutatKosten({ amt: '1', unit: '', name: f }, preis(1, 'kg', 3)).fehlt, f);
});
test('Bund ist nicht Blatt: 6 Blatt Minze aus einem Bund zu 0,99 €', () => {
  const r = zutatKosten({ amt: '6', unit: 'Blatt', name: 'Minze' }, preis(1, 'Bund', 0.99));
  assert.equal(Math.round(r.betrag * 100) / 100, 0.12); assert.equal(r.ungefaehr, true);
  assert.equal(Math.round(zutatKosten({ amt: '1', unit: 'Bund', name: 'Minze' }, preis(100, 'g', 2)).betrag * 100) / 100, 0.5, '1 Bund ≈ 25 g');
  assert.equal(Math.round(zutatKosten({ amt: '2', unit: 'Bund', name: 'Petersilie' }, preis(1, 'Bund', 0.89)).betrag * 100) / 100, 1.78, 'Bund gegen Bund: wie bisher');
});
test('Eigenes Stückgewicht schlägt die Liste; ohne Liste statt Sackgasse ein Feld', () => {
  assert.equal(zutatKosten({ amt: '1', unit: '', name: 'Granatapfel' }, preis(1, 'kg', 4)).fehlt, 'umrechnung');
  assert.equal(Math.round(zutatKosten({ amt: '1', unit: '', name: 'Granatapfel' }, preis(1, 'kg', 4), 1, 250).betrag * 100) / 100, 1);
  assert.equal(Math.round(zutatKosten({ amt: '1', unit: '', name: 'Mango' }, preis(1, 'kg', 3), 1, 300).betrag * 100) / 100, 0.9, 'eigene 300 g statt 200 g der Liste');
  const rez = { servings: 2, ings: [{ amt: '1', unit: '', name: 'Granatapfel' }] };
  let k = preisSetzen({}, 'Granatapfel', { menge: 1, einheit: 'kg', preis: 4 });
  assert.equal(rechne(rez, k, 2).fehlen, 1);
  k = stueckSetzen(k, 'Granatapfel', 250);
  assert.equal(rechne(rez, k, 2).summe, 1); assert.equal(rechne(rez, k, 4).summe, 2, 'folgt den Portionen');
  assert.equal(rechne(rez, stueckSetzen(k, 'Granatapfel', null), 2).fehlen, 1, 'leer = wieder die Liste');
});
test('Nicht mitrechnen (Vorrat, Garten): fehlen sinkt, Summe bleibt', () => {
  const rez = { servings: 4, ings: [{ amt: '500', unit: 'g', name: 'Spaghetti' }, { amt: '1', unit: 'Bund', name: 'Minze' }] };
  const k = preisSetzen({}, 'Spaghetti', { menge: 1, einheit: 'kg', preis: 2 }), vor = rechne(rez, k, 4);
  assert.equal(vor.fehlen, 1); assert.equal(vor.summe, 1);
  const k2 = ohneSetzen(k, 'Minze', true), nach = rechne(rez, k2, 4);
  assert.equal(nach.fehlen, 0); assert.equal(nach.summe, 1); assert.equal(nach.vorrat, 1);
  assert.equal(nach.zeilen[1].vorrat, true); assert.equal(nach.zeilen[1].fehlt, undefined);
  const k3 = ohneSetzen(preisSetzen(k2, 'Minze', { menge: 1, einheit: 'Bund', preis: 0.99 }), 'Minze', true);
  assert.equal(rechne(rez, k3, 4).summe, 1, 'auch mit Preis zählt sie nicht');
  assert.equal(rechne(rez, ohneSetzen(k3, 'Minze', false), 4).summe, 1.99, 'zurück: zählt wieder');
  assert.deepEqual(ohneSetzen(ohneSetzen({}, 'Minze', true), 'Minzen', true).ohne, [schluessel('Minze')], 'nur einmal');
});
import { teilLink } from '../kern/teilen/qr.mjs';
import { lies as liesSicherung, schreibe as schreibeSicherung } from '../kern/sicherung/sicherung.mjs';
test('„Nicht mitrechnen“ und eigenes Gewicht: in der Sicherung ja, im QR-Code nicht (Link entpackt geprüft)', async () => {
  const kosten = stueckSetzen(ohneSetzen(preisSetzen({ verlauf: [{ datum: '2026-12-08', summe: 1, portionen: 2, ungefaehr: true, fehlen: 0 }] }, 'Granatapfel', { menge: 1, einheit: 'kg', preis: 4 }), 'Minze', true), 'Granatapfel', 250);
  const r = { uid: 'r-q', name: 'Probe-Bowl', cat: 'salat', servings: 2, ings: [{ amt: '1', unit: '', name: 'Granatapfel' }, { amt: '1', unit: 'Bund', name: 'Minze' }], steps: [{ txt: 'Mischen.' }], kosten };
  const zurueck = liesSicherung(JSON.stringify(schreibeSicherung({ rezepte: [r] }))).rezepte[0];
  assert.deepEqual(zurueck.kosten.ohne, [schluessel('Minze')]); assert.deepEqual(zurueck.kosten.stueck, { [schluessel('Granatapfel')]: 250 });
  /* der Link selbst, entpackt – nicht erst, was die Gegenseite daraus liest (die überliest ein fremdes Feld still; Hinweis aus dem Mixarium) */
  const last = (await teilLink(r, 'https://x.example/neu/')).split('#share=')[1], b = Buffer.from(last.replace(/^z/, ''), 'base64');
  const text = last.startsWith('z') ? await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : b.toString('utf8');
  assert.match(text, /Probe-Bowl/); assert.doesNotMatch(text, /preise|verlauf|kosten|"ohne"|stueck|"k":/, 'der QR-Code trägt keine Kosten');
});
