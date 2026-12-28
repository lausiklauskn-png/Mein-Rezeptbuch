// Sinn-Suche liest sichtbar und verlässlich (Auftrag R8, Klaus 26.12.2026, Rezeptbuch-APK 0.43.0: „kein Lesen zu sehen, neue Rezepte nur nach Wort“).
// Bis Kern 0.56 fiel ein Rezept, dessen Einbetten scheiterte, still aus dem Korpus (catch { continue; }), ohne Fortschritt.
import test from 'node:test'; import assert from 'node:assert/strict';
import { korpus, korpusVergessen, modellImCache, MODELL_CACHE, MODELL_DATEIEN } from '../kern/suche/bedeutung.mjs';
import { liegtDa, paket } from '../kern/oberflaeche/modellablage.mjs';

const rz = (n) => Array.from({ length: n }, (_, i) => ({ uid: 'r' + i, name: 'Rezept ' + i, ings: [] }));
const vek = () => new Float32Array(384).fill(0.1);

test('korpus zählt Fehlschläge, merkt den ersten Grund und bleibt ein Array', async () => {
  korpusVergessen();
  const fort = [];
  const k = await korpus(rz(5), () => '', { einbetten: async (t) => { if (/Rezept [13]/.test(t)) throw new Error('Kaputt ' + t.slice(7, 8)); return vek(); }, fortschritt: (i, n, o) => fort.push([i, n, o?.fehler]) });
  assert.ok(Array.isArray(k)); assert.equal(k.length, 3);
  assert.equal(k.fehler, 2); assert.equal(k.fehlerText, 'Kaputt 1'); assert.equal(k.gesamt, 5);
  assert.deepEqual(Object.keys(k), ['0', '1', '2'], 'die Zusatzfelder sind nicht aufzählbar');
  assert.deepEqual(fort.map((x) => x[0]), [1, 2, 3, 4, 5], 'Fortschritt auch für ein gescheitertes Rezept');
  assert.deepEqual(fort.map((x) => x[2]), [0, 1, 1, 2, 2]);
});
test('scheitern alle: leerer Korpus mit fehler === gesamt; ein leerer Vektor zählt als Fehlschlag', async () => {
  korpusVergessen();
  const a = await korpus(rz(3), () => '', { einbetten: async () => { throw new Error('nein'); } });
  assert.equal(a.length, 0); assert.equal(a.fehler, 3); assert.equal(a.gesamt, 3);
  korpusVergessen();
  const b = await korpus(rz(2), () => '', { einbetten: async () => new Float32Array(0) });
  assert.equal(b.length, 0); assert.equal(b.fehler, 2); assert.match(b.fehlerText, /leer/);
});
test('ein gescheitertes Rezept wird beim nächsten Mal neu versucht, die gelungenen nicht', async () => {
  korpusVergessen();
  let kaputt = true; const gesehen = [];
  await korpus(rz(3), () => '', { einbetten: async (t) => { gesehen.push(t.slice(0, 8)); if (kaputt && t.startsWith('Rezept 2')) throw new Error('x'); return vek(); } });
  kaputt = false; gesehen.length = 0;
  const k = await korpus(rz(3), () => '', { einbetten: async (t) => { gesehen.push(t.slice(0, 8)); return vek(); } });
  assert.deepEqual(gesehen, ['Rezept 2']); assert.equal(k.length, 3); assert.equal(k.fehler, 0);
});
test('Fortschritt auch für behaltene Vektoren: „x von y“ steht immer da', async () => {
  korpusVergessen(); await korpus(rz(4), () => '', { einbetten: async () => vek() });
  const fort = []; let n = 0;
  await korpus(rz(4), () => '', { einbetten: async () => { n++; return vek(); }, fortschritt: (i, m) => fort.push(i + '/' + m) });
  assert.equal(n, 0, 'nichts neu eingebettet'); assert.deepEqual(fort, ['1/4', '2/4', '3/4', '4/4']);
});
test('fehlschlag-Rückruf bekommt Fehler und Rezept; korpusVergessen rechnet alles neu', async () => {
  korpusVergessen(); const f = [];
  await korpus(rz(2), () => '', { einbetten: async () => vek() });
  korpusVergessen(); let n = 0;
  await korpus(rz(2), () => '', { einbetten: async () => { n++; if (n === 1) throw new Error('eins'); return vek(); }, fehlschlag: (e, r) => f.push([e.message, r.uid]) });
  assert.equal(n, 2); assert.deepEqual(f, [['eins', 'r0']]);
});

const cacheMit = (urls) => { const offen = []; return { offen, has: async (n) => n === MODELL_CACHE && urls !== null, open: async (n) => { offen.push(n); return { match: async (u) => (urls || []).includes(u) ? {} : undefined }; } }; };
const URL_ = (d) => `https://huggingface.co/Xenova/multilingual-e5-small/resolve/main/${d}`;
test('modellImCache: nur mit allen vier Dateien wahr; ohne Cache wird keiner angelegt', async () => {
  assert.equal(await modellImCache({ caches: cacheMit(MODELL_DATEIEN.map(URL_)) }), true);
  assert.equal(await modellImCache({ caches: cacheMit(MODELL_DATEIEN.slice(0, 3).map(URL_)) }), false, 'ohne die große Datei');
  const ohne = cacheMit(null);
  assert.equal(await modellImCache({ caches: ohne }), false); assert.deepEqual(ohne.offen, [], 'caches.open nicht gerufen (es legte den Cache an)');
  assert.equal(await modellImCache({ caches: undefined }), false);
  assert.equal(await modellImCache({ caches: { has: async () => { throw new Error('gesperrt'); } } }), false);
});
test('liegtDa: Namen und Größen, ohne Prüfsumme; eine falsche Größe oder Lücke ist nein', async () => {
  const p = paket('bedeutung'); const [[gross, [, n]]] = Object.entries(p.gross); let summe = 0;
  const nativ = (gr = n, ohne = '') => ({ info: async (pf) => pf.endsWith(ohne) && ohne ? { da: false } : { da: true, groesse: pf.endsWith(gross) ? gr : 10 }, pruefsumme: async () => { summe++; return 'x'; } });
  assert.equal(await liegtDa(nativ(), p), true); assert.equal(summe, 0, 'keine Prüfsumme');
  assert.equal(await liegtDa(nativ(n - 1), p), false);
  assert.equal(await liegtDa(nativ(n, 'tokenizer.json'), p), false);
  assert.equal(await liegtDa({ info: async () => { throw new Error('weg'); } }, p), false);
});

// Frist je Einbettung in Wachzeit (Klaus 26.12.2026, Fund Workflow PDF): die Uhr ruht, solange die Seite verborgen ist; ein Hängen bricht das Lesen ab.
import { mitWachfrist } from '../kern/suche/bedeutung.mjs';
function fakeDoc() { const h = new Set(); return { visibilityState: 'visible', addEventListener: (_, f) => h.add(f), removeEventListener: (_, f) => h.delete(f), setze(v) { this.visibilityState = v; for (const f of h) f(); }, h }; }
const schlaf = (ms) => new Promise((r) => setTimeout(r, ms));
test('mitWachfrist: läuft die Frist ab, kommt der Fehler; eine Antwort davor gewinnt; die Hörer sind danach weg', async () => {
  const d = fakeDoc();
  await assert.rejects(mitWachfrist(new Promise(() => {}), 40, { doc: d, fehler: () => Object.assign(new Error('x'), { haengt: true }) }), (f) => f.haengt === true);
  assert.equal(await mitWachfrist(Promise.resolve(7), 40, { doc: d }), 7);
  assert.equal(d.h.size, 0);
});
test('mitWachfrist zählt nur Wachzeit: verborgen ruht die Uhr', async () => {
  const d = fakeDoc(); let aus = false;
  const z = mitWachfrist(new Promise(() => {}), 80, { doc: d }).catch(() => { aus = true; });
  await schlaf(20); d.setze('hidden'); await schlaf(150);
  assert.equal(aus, false, 'verborgen darf die Frist nicht ablaufen');
  d.setze('visible'); await schlaf(120); await z;
  assert.equal(aus, true, 'sichtbar läuft der Rest ab');
});
test('korpus: ein Fehler mit abbruch bricht das Lesen ab, statt nur zu zählen', async () => {
  korpusVergessen(); let n = 0;
  await assert.rejects(korpus(rz(5), () => '', { einbetten: async () => { n++; throw Object.assign(new Error('hängt'), { abbruch: true }); } }), (f) => f.abbruch === true);
  assert.equal(n, 1);
});
