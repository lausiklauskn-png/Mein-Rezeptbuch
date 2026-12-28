// Bedeutungssuche mit Schwelle (Runde 4c, Klaus 22.12.2026: „Irgendwas mit Kaffee“ gab 12 von 13 Treffern). Die Kosinusse in tests/sinn_messwerte.json
// sind mit dem echten Modell (multilingual-e5-small, quantisiert) an den 42 Startrezepten gemessen: der rohe Kosinus JEDES Rezepts (tools/sinn-messen.mjs, CLAUDE.md).
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { sinnAuswahl, sucheBedeutung, sucheBedeutungStufen, istPasstFrage, mitWaechter, SINN_MIN, SINN_ABSTAND, SINN_HOECHSTENS, SINN_BIS, SINN_BODEN, SINN_WENIGER_WORT, nachPassung } from '../kern/suche/bedeutung.mjs';
const MESS = JSON.parse(readFileSync(new URL('../tests/sinn_messwerte.json', import.meta.url), 'utf8'));
/* wie queryLocal: nur ab dem Boden 0,80 von Modul 04 */
const als = (f) => MESS[f].map((x, i) => ({ label: x.l, score: x.c, anchorId: 'u' + i })).filter((t) => t.score >= 0.80);
const namen = (f, o) => sinnAuswahl(als(f), o).map((t) => t.label);

test('Kaffee: aus über 12 Treffern ab 0,80 bleiben oben die zwei über der Schwelle', () => {
  assert.equal(MESS['irgendwas mit kaffee'].length, 42); assert.ok(als('irgendwas mit kaffee').length > 12);
  assert.deepEqual(namen('irgendwas mit kaffee'), ['Heißer Ingwer-Zitronen-Trunk (Kill the Cold)', 'Melya']);
});
test('Gulasch: nur die zwei Gulasch-Gerichte, kein Getränk', () => {
  assert.deepEqual(namen('passendes getränk zu gulasch'), ['Szegediner Gulasch', 'Muttis Gulasch von der Beinscheibe']);
});
test('nichts über dem Mindestwert → leer (die App sagt „Auch nach Bedeutung nichts gefunden“)', () => {
  assert.deepEqual(namen('steuererklärung abgeben'), []);
  assert.deepEqual(sinnAuswahl([{ score: SINN_MIN - 0.001, anchorId: 'a' }]), []);
});
test('Abstand zum besten Treffer zählt, nicht nur der Mindestwert; höchstens SINN_HOECHSTENS', () => {
  const t = [0.86, 0.855, 0.84, 0.83].map((c, i) => ({ score: c, anchorId: 'x' + i }));
  assert.deepEqual(sinnAuswahl(t).map((x) => x.anchorId), ['x0', 'x1']);   /* 0,84 liegt 0,02 hinter dem besten */
  const viele = Array.from({ length: 20 }, (_, i) => ({ score: 0.85 - i * 0.0001, anchorId: 'v' + i }));
  assert.equal(sinnAuswahl(viele).length, SINN_HOECHSTENS);
  assert.ok(SINN_ABSTAND > 0 && SINN_ABSTAND < 0.05);
});
test('sucheBedeutung rechnet mit der Frage selbst (queryLocal, exclude an), nicht mit Synonym-Varianten', async () => {
  const gesehen = []; const match = { queryLocal: async (f, k, o) => { gesehen.push({ f, k, exclude: o.exclude, hybrid: o.hybrid }); return als('irgendwas mit kaffee'); }, queryLocalMulti: async () => { throw new Error('nicht benutzen'); }, expandQuerySimple: () => ['a', 'b'] };
  const ids = await sucheBedeutung(match, 'irgendwas mit kaffee', new Array(42).fill({}));
  assert.deepEqual(ids, ['u0', 'u1']); assert.deepEqual(gesehen, [{ f: 'irgendwas mit kaffee', k: 42, exclude: true, hybrid: true }]);
});
/* Gestelltes Modul 04 mit Vektoren: der erste Wert eines Vektors nennt das Rezept, der Kosinus kommt aus der Messung. */
function gestellt(f) {
  const korpus = MESS[f].map((x, i) => ({ label: x.l, anchorId: 'u' + i, text: x.l, passageVec: Float32Array.of(i) })).reverse();   /* umgedreht: die Messung ist schon sortiert, sonst sähe man ein fehlendes Sortieren nicht */
  const match = { queryLocal: async () => als(f), match: (q, p) => MESS[f][p[0]].c,
    parseExclusions: () => null, applyExclusions: (c) => c.slice() };
  return { korpus, match, embedding: { embedQuery: async () => Float32Array.of(-1) } };
}
const name = (f, u) => MESS[f][+u.slice(1)].l;
test('Stufen: oben nach der Schwelle, darunter in Rangfolge bis SINN_BIS – nichts verschwindet still', async () => {
  const g = gestellt('kuchen mit obst'), st = await sucheBedeutungStufen(g.match, 'kuchen mit obst', g.korpus, { embedding: g.embedding });
  assert.equal(st.oben.length + st.weniger.length, SINN_BIS);
  assert.ok(st.oben.every((u) => !st.weniger.includes(u)));
  assert.ok(st.weniger.map((u) => name('kuchen mit obst', u)).includes('Saftiger Karottenkuchen'), 'Karottenkuchen steht im eingeklappten Teil');
  const w = st.weniger.map((u) => MESS['kuchen mit obst'][+u.slice(1)].c); assert.deepEqual(w, w.slice().sort((a, b) => b - a), 'Rangfolge');
});
test('Stufen: Gulasch oben, Frucht-Shake und Couscous nicht oben, aber unten', async () => {
  const f = 'passendes getränk zu gulasch', g = gestellt(f), st = await sucheBedeutungStufen(g.match, f, g.korpus, { embedding: g.embedding });
  assert.deepEqual(st.oben.map((u) => name(f, u)), ['Szegediner Gulasch', 'Muttis Gulasch von der Beinscheibe']);
  const unten = st.weniger.map((u) => name(f, u)); assert.ok(unten.includes('Frucht-Shake') && unten.includes('Couscous-Salat'), unten.join(', '));
});
test('Stufen: Fremdes hat oben nichts, unten trotzdem die Rangfolge – auch unter dem Boden 0,80', async () => {
  const f = 'steuererklärung abgeben', g = gestellt(f), st = await sucheBedeutungStufen(g.match, f, g.korpus, { embedding: g.embedding });
  assert.deepEqual(st.oben, []); assert.equal(st.weniger.length, SINN_BIS); assert.equal(name(f, st.weniger[0]), MESS[f][0].l);
});
test('Stufen: der Ausschluss-Filter gilt auch unten', async () => {
  const f = 'kuchen mit obst', g = gestellt(f); g.match.parseExclusions = () => ({ terms: ['x'] }); g.match.applyExclusions = (c) => c.filter((it) => it.label !== 'Saftiger Karottenkuchen');
  const st = await sucheBedeutungStufen(g.match, f, g.korpus, { embedding: g.embedding });
  assert.ok(!st.weniger.map((u) => name(f, u)).includes('Saftiger Karottenkuchen'));
});
test('„passt zu“-Fragen werden erkannt', () => {
  for (const f of ['passendes Getränk zu Gulasch', 'was passt zu Fisch', 'Wein zu dem Braten']) assert.ok(istPasstFrage(f), f);
  for (const f of ['Irgendwas mit Kaffee', 'etwas Erfrischendes', 'für den Winter', 'ohne Fleisch']) assert.ok(!istPasstFrage(f), f);
});
test('mitWaechter: ohne Fortschritt endet die Ladung mit art „haengt“, abbrechen mit „unterbrochen“, Fortschritt verlängert', async () => {
  const w = new EventTarget(); w.setTimeout = setTimeout; w.clearTimeout = clearTimeout;
  await assert.rejects(mitWaechter(new Promise(() => {}), { frist: 60, w }).zusage, (e) => e.art === 'haengt');
  const a = mitWaechter(new Promise(() => {}), { frist: 5000, w }); a.abbrechen(); await assert.rejects(a.zusage, (e) => e.art === 'unterbrochen');
  let fertig; const b = mitWaechter(new Promise((g) => { fertig = g; }), { frist: 80, w });
  const t = setInterval(() => w.dispatchEvent(new Event('sbkim:embedding-progress')), 30); setTimeout(() => { clearInterval(t); fertig('ok'); }, 250);
  assert.equal(await b.zusage, 'ok');   /* 250 ms > 80 ms Frist, aber mit Fortschritt */
});
/* Auftrag R7 (Klaus 25.12.2026): die Bedeutungssuche läuft auch neben Worttreffern. Was schon nach Wort dasteht, fällt aus beiden Stufen heraus;
   die Schwelle misst weiter am besten Treffer überhaupt, unten wird bis SINN_BIS aufgefüllt. „mango“ gemessen mit dem echten Modell. */
test('ohne: Worttreffer fallen aus oben und unten heraus, die Schwelle bleibt am besten Treffer, unten nur ab SINN_BODEN, höchstens SINN_WENIGER_WORT (ersetzt „bis 12 aufgefüllt“, Klaus 26.12.2026)', async () => {
  const f = 'mango', { korpus, match, embedding } = gestellt(f), id = (n) => 'u' + MESS[f].findIndex((x) => x.l === n);
  const wort = [id('Tropical-Sunrise-Bowle'), id('Tropische Kokostraum-Bowle, alkoholfrei')];
  const st = await sucheBedeutungStufen(match, f, korpus, { embedding, ohne: wort });
  assert.deepEqual(st.oben.map((u) => name(f, u)), ['Bora Bora', 'Tropical Creamwave']);
  assert.ok(!wort.some((u) => st.oben.includes(u) || st.weniger.includes(u)), 'kein Worttreffer in einer der Stufen');
  assert.equal(name(f, st.weniger[0]), 'Melya');
  const kos = (u) => MESS[f].find((x) => x.l === name(f, u)).c;
  assert.ok(st.weniger.length > 0 && st.weniger.length <= SINN_WENIGER_WORT, 'höchstens SINN_WENIGER_WORT: ' + st.weniger.length);
  assert.ok(st.weniger.every((u) => kos(u) >= SINN_BODEN), 'keiner unter dem Boden: ' + st.weniger.map(kos).join(' '));
  assert.ok(st.weniger.every((u, i) => i === 0 || kos(st.weniger[i - 1]) >= kos(u)), 'absteigend');
});
test('ohne Worttreffer bleibt unten bis SINN_BIS, auch unter dem Boden; mit Worttreffern und nichts über dem Boden: unten leer', async () => {
  const f = 'mango', { korpus, match, embedding } = gestellt(f);
  const st = await sucheBedeutungStufen(match, f, korpus, { embedding });
  assert.equal(st.oben.length + st.weniger.length, SINN_BIS);
  const kos = (u) => MESS[f].find((x) => x.l === name(f, u)).c;
  assert.ok(st.weniger.some((u) => kos(u) < SINN_BODEN), 'ohne Worttreffer stehen auch Einträge unter dem Boden da');
  const g2 = gestellt('steuererklärung abgeben');
  const st2 = await sucheBedeutungStufen(g2.match, 'steuererklärung abgeben', g2.korpus, { embedding: g2.embedding, ohne: ['u0'] });
  assert.deepEqual(st2.weniger, []);
});
test('leerer Korpus: sofort leer, ohne Frage-Einbettung (sie könnte hängen)', async () => {
  let gefragt = 0; const st = await sucheBedeutungStufen({ queryLocal: async () => { gefragt++; return []; }, match: () => 0.9 }, 'x', [], { embedding: { embedQuery: () => { gefragt++; return new Promise(() => {}); } } });
  assert.deepEqual(st, { oben: [], weniger: [] }); assert.equal(gefragt, 0);
});
test('ohne: die Schwelle misst am besten Treffer ÜBERHAUPT, auch wenn er ein Worttreffer ist', async () => {
  const t = [['w', 0.86], ['a', 0.85], ['b', 0.845]].map(([id, c]) => ({ anchorId: id, score: c, label: id }));
  const match = { queryLocal: async () => t };
  const st = await sucheBedeutungStufen(match, 'x', t, { ohne: ['w'], embedding: null, bis: 3 });
  assert.deepEqual(st.oben, ['a']);   /* am besten ohne den Worttreffer gemessen (0,85) rückte b (0,845) mit nach oben */
  assert.deepEqual(st.weniger, ['b']);
});
test('mit Worttreffern höchstens SINN_WENIGER_WORT unten, auch wenn mehr über dem Boden liegen', async () => {
  const c = Array.from({ length: 10 }, (_, i) => ({ anchorId: 'v' + i, label: 'v' + i, text: 'v' + i, passageVec: Float32Array.of(i) }));
  const kos = (i) => 0.812 - i * 0.001;   /* alle unter der Schwelle oben (0,815), alle über dem Boden (0,80) */
  const match = { queryLocal: async () => c.map((x, i) => ({ anchorId: x.anchorId, label: x.label, score: kos(i) })), match: (q, p) => kos(p[0]) };
  const st = await sucheBedeutungStufen(match, 'x', c, { embedding: { embedQuery: async () => Float32Array.of(0) }, ohne: ['v9'] });
  assert.deepEqual(st.oben, []); assert.equal(st.weniger.length, SINN_WENIGER_WORT); assert.deepEqual(st.weniger, ['v0', 'v1', 'v2', 'v3', 'v4']);
});
test('nachPassung: Kosinus absteigend, ohne Wert ans Ende in eigener Reihenfolge, Gleichstand behält die Reihenfolge', () => {
  const l = ['a', 'b', 'c', 'd', 'e'].map((uid) => ({ uid }));
  const kos = { a: 0.81, b: 0.84, d: 0.84, e: 0.83 };   /* c ohne Vektor */
  assert.deepEqual(nachPassung(l, kos).map((r) => r.uid), ['b', 'd', 'e', 'a', 'c']);
  assert.deepEqual(nachPassung(l, null).map((r) => r.uid), ['a', 'b', 'c', 'd', 'e'], 'ohne Werte: die eigene Reihenfolge');
  assert.deepEqual(nachPassung([{ uid: 'x' }, { uid: 'y' }], { y: NaN, x: 0.8 }).map((r) => r.uid), ['x', 'y'], 'NaN zählt als ohne Wert');
});
test('sucheBedeutungStufen gibt den Kosinus jedes Rezepts mit (kos), auch der Worttreffer', async () => {
  const f = 'mango', { korpus, match, embedding } = gestellt(f);
  const st = await sucheBedeutungStufen(match, f, korpus, { embedding, ohne: ['u0'] });
  assert.equal(Object.keys(st.kos).length, MESS[f].length); assert.equal(st.kos.u0, MESS[f][0].c);
});
