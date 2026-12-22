// Bedeutungssuche mit Schwelle (Runde 4c, Klaus 22.12.2026: „Irgendwas mit Kaffee“ gab 12 von 13 Treffern). Die Kosinusse in tests/sinn_messwerte.json
// sind mit dem echten Modell (multilingual-e5-small, quantisiert) an den 42 Startrezepten gemessen (Herkunft in CLAUDE.md).
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { sinnAuswahl, sucheBedeutung, istPasstFrage, mitWaechter, SINN_MIN, SINN_ABSTAND, SINN_HOECHSTENS } from '../kern/suche/bedeutung.mjs';
const MESS = JSON.parse(readFileSync(new URL('../tests/sinn_messwerte.json', import.meta.url), 'utf8'));
const als = (f) => MESS[f].map((x, i) => ({ label: x.l, score: x.c, anchorId: 'u' + i }));
const namen = (f, o) => sinnAuswahl(als(f), o).map((t) => t.label);

test('Kaffee: aus 37 gemessenen Treffern bleiben die zwei über der Schwelle', () => {
  assert.equal(MESS['irgendwas mit kaffee'].length, 37);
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
