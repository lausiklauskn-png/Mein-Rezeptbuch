// Vektorspeicher der Sinn-Suche (Auftrag R8, Klaus 26.12.2026): Abgleich gegen einen Speicher im Arbeitsspeicher. Die echte IndexedDB prüft
// tests/smoke_neu_vektoren.mjs im Browser.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { fingerabdruck, korpusAbgleichen, abgleichVorbereiten, MODELL_KENNUNG, TRANSFORMERS_FASSUNG, BLOCK, VEKTOR_DIM } from '../kern/suche/vektorspeicher.mjs';
import { korpusVergessen, passage } from '../kern/suche/bedeutung.mjs';
import { BEDEUTUNG } from '../kern/oberflaeche/modellablage.mjs';

const rz = (n) => Array.from({ length: n }, (_, i) => ({ uid: 'r' + i, name: 'Rezept ' + i, ings: [] }));
const vek = () => { const v = new Float32Array(VEKTOR_DIM); v[0] = 1; return v; };
function fakeSpeicher() {
  const m = new Map(); const s = { schreibungen: [], loeschungen: [], m,
    async laden(k) { const e = new Map(); let anders = 0; for (const [u, x] of m) { if (x.m !== k) { anders++; m.delete(u); } else e.set(u, { fp: x.fp, vec: x.vec }); } return { eintraege: e, neuesModell: anders > 0, verworfen: 0 }; },
    async schreiben(l, k) { s.schreibungen.push(l.length); for (const x of l) m.set(x.uid, { ...x, m: k }); return true; },
    async loeschen(u) { s.loeschungen.push(...u); for (const x of u) m.delete(x); } };
  return s;
}
const kat = () => '';

test('Modellkennung: Name, fester Stand und SHA der Modelldatei aus dem Pin, dazu die transformers.js-Fassung wie in sbkim/03_embedding.js', () => {
  assert.ok(MODELL_KENNUNG.includes(BEDEUTUNG.modell) && MODELL_KENNUNG.includes(BEDEUTUNG.revision.slice(0, 12)));
  const m03 = readFileSync(new URL('../sbkim/03_embedding.js', import.meta.url), 'utf8');
  assert.match(m03, new RegExp('@xenova/transformers@' + TRANSFORMERS_FASSUNG.replace(/\./g, '\\.') + '"'), 'die Fassung muss dieselbe sein, sonst blieben alte Vektoren nach einem Wechsel stehen');
});
test('Fingerabdruck: SHA-256 als Hex, gleicher Text gleich, anderer anders', async () => {
  const a = await fingerabdruck('Gulasch'), b = await fingerabdruck('Gulasch'), c = await fingerabdruck('Gulasch ');
  assert.match(a, /^[0-9a-f]{64}$/); assert.equal(a, b); assert.notEqual(a, c);
});
test('erster Abgleich liest alle und schreibt blockweise; der zweite liest nichts', async () => {
  korpusVergessen(); const s = fakeSpeicher(); let n = 0;
  const k1 = await korpusAbgleichen(rz(60), kat, s, MODELL_KENNUNG, { einbetten: async () => { n++; return vek(); } });
  assert.equal(n, 60); assert.equal(k1.length, 60); assert.equal(k1.zuLesen, 60);
  assert.ok(s.schreibungen.every((x) => x <= BLOCK) && s.schreibungen.length === Math.ceil(60 / BLOCK), 'gebündelt, je BLOCK eine Schreibung: ' + s.schreibungen.join(','));
  korpusVergessen(); n = 0;
  const k2 = await korpusAbgleichen(rz(60), kat, s, MODELL_KENNUNG, { einbetten: async () => { n++; return vek(); } });
  assert.equal(n, 0); assert.equal(k2.length, 60); assert.equal(k2.zuLesen, 0);
});
test('geändert, neu, gelöscht: nur der Unterschied', async () => {
  korpusVergessen(); const s = fakeSpeicher(); await korpusAbgleichen(rz(10), kat, s, MODELL_KENNUNG, { einbetten: async () => vek() });
  korpusVergessen(); const r = rz(10); r[2].name = 'anders'; r.push({ uid: 'neu', name: 'Neu', ings: [] }); r.splice(5, 1); let gelesen = [];
  const k = await korpusAbgleichen(r, kat, s, MODELL_KENNUNG, { einbetten: async (t) => { gelesen.push(t.split(',')[0]); return vek(); } });
  assert.deepEqual(gelesen.sort(), ['Neu', 'anders']); assert.equal(k.zuLesen, 2);
  assert.ok(s.loeschungen.includes('r5') && !s.m.has('r5'), 'das gelöschte ist weg');
  assert.equal(s.m.get('r2').fp, await fingerabdruck(passage(r[2], ''))); 
});
test('ein gescheiterter Eintrag wird nicht gespeichert und beim nächsten Mal wieder versucht', async () => {
  korpusVergessen(); const s = fakeSpeicher();
  const k = await korpusAbgleichen(rz(5), kat, s, MODELL_KENNUNG, { einbetten: async (t) => { if (t.startsWith('Rezept 3')) throw new Error('x'); return vek(); } });
  assert.equal(k.fehler, 1); assert.ok(!s.m.has('r3'));
  korpusVergessen(); const g = [];
  await korpusAbgleichen(rz(5), kat, s, MODELL_KENNUNG, { einbetten: async (t) => { g.push(t.slice(0, 8)); return vek(); } });
  assert.deepEqual(g, ['Rezept 3']);
});
test('andere Modellkennung: alles neu, neuesModell gemeldet', async () => {
  korpusVergessen(); const s = fakeSpeicher(); await korpusAbgleichen(rz(4), kat, s, 'alt', { einbetten: async () => vek() });
  korpusVergessen(); let n = 0;
  const v = await abgleichVorbereiten(rz(4), kat, s, MODELL_KENNUNG);
  assert.equal(v.stand.neuesModell, true); assert.equal(v.zuLesen, 4);
  const k = await korpusAbgleichen(rz(4), kat, s, MODELL_KENNUNG, { vorbereitet: v, einbetten: async () => { n++; return vek(); } });
  assert.equal(n, 4); assert.equal(k.neuesModell, true);
});

test('Kennung trägt Länge und Präfix-Fassung; ein Eintrag ohne Kennung gilt als heutiges Modell (Bestand), eine andere Länge nie', () => {
  assert.match(MODELL_KENNUNG, /\|dim384\|/); assert.match(MODELL_KENNUNG, /\|praefix-e5-1\|/);
  assert.match(MODELL_KENNUNG, /^Xenova\/multilingual-e5-small@761b726dd34f#f80102d3f2a1229f\|/);
  const src = readFileSync(new URL('../kern/suche/vektorspeicher.mjs', import.meta.url), 'utf8');
  assert.match(src, /\(e\.m \?\? MODELL_KENNUNG\) !== kennung/);
});
