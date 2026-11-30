/* Probe: gemeinsame Ablage der Sprachmodelle (Kern oberflaeche/modellablage.mjs) mit einem gestellten Ordner, und die Trefferquote
   nach Vorkommen (Klaus' Sätze vom Tab S6, 30.11.2026). Brief: docs/BRIEF_SITZUNG_2026-12-01_WHISPER-ALLE-PRO-APPS.md (Familienakte). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import * as A from '../kern/oberflaeche/modellablage.mjs';
import { trefferquote } from '../kern/oberflaeche/spracherkennung.mjs';

const sha = (b) => createHash('sha256').update(b).digest('hex');
/** Ein gestellter Ordner: Pfad → Bytes. Zählt, wie oft Prüfsummen gerechnet werden. */
function ordner() {
  const f = new Map(), da = (p) => f.has(p) || [...f.keys()].some((k) => k.startsWith(p + '/'));
  return { f, n: { sha: 0 },
    info: async (p) => (f.has(p) ? { da: true, groesse: f.get(p).length } : { da: da(p), groesse: 0 }),
    pruefsumme: async function (p) { this.n.sha++; return f.has(p) ? sha(f.get(p)) : ''; },
    liesText: async (p) => (f.has(p) ? new TextDecoder().decode(f.get(p)) : null),
    schreibeText: async (p, t) => { f.set(p, new TextEncoder().encode(t)); },
    loeschen: async (p) => { for (const k of [...f.keys()]) if (k === p || k.startsWith(p + '/')) f.delete(k); },
    umbenennen: async (p, name) => { const neu = p.slice(0, p.lastIndexOf('/') + 1) + name; if (da(neu)) return { ok: false, vorhanden: true };
      for (const k of [...f.keys()]) if (k.startsWith(p + '/')) { f.set(neu + k.slice(p.length), f.get(k)); f.delete(k); } return { ok: true }; },
    schreiber: async (p) => { const st = []; return { schreibe: async (u) => { st.push(Uint8Array.from(u)); }, zu: async () => { const n = st.reduce((s, x) => s + x.length, 0), b = new Uint8Array(n); let o = 0; for (const x of st) { b.set(x, o); o += x.length; } f.set(p, b); } }; },
  };
}
const ENC = new Uint8Array(3000).map((_, i) => i % 251), DEC = new Uint8Array(5000).map((_, i) => (i * 7) % 253);
const P = { art: 'mittel', ordner: A.WHISPER_ORDNER, unter: 'Mittel (whisper-small)', name: 'Mittel (whisper-small)',
  gross: { 'onnx/encoder_model_int8.onnx': [sha(ENC), ENC.length], 'onnx/decoder_model_merged_int8.onnx': [sha(DEC), DEC.length] }, klein: ['config.json'] };
const DATEN = { 'onnx/encoder_model_int8.onnx': ENC, 'onnx/decoder_model_merged_int8.onnx': DEC, 'config.json': new TextEncoder().encode('{}') };
let downloads = 0;
const netz = async (d) => { downloads++; return new Response(DATEN[d]); };

test('Trefferquote nach Vorkommen: Klaus’ Satz vom Tab S6 ist nicht 0 %', () => {
  const r = trefferquote('Limettensaftsirup mit Eiswürfeln und Bacardi Rum auf Kokosflockenzuckersirup Basis',
    'Im Metten saft Sirup mit Eiswürfeln und Bakadirum auf Kokosblocken zur Kasirop Basis.');
  assert.equal(r.getroffen, 5); assert.equal(Math.round(r.quote * 100), 56);
  assert.equal(trefferquote('Für 4 Gläser 200 Milliliter Ananassaft', 'Ananassaft 200 Milliliter für 4 Gläser').quote, 1, 'Reihenfolge zählt nicht');
  assert.equal(trefferquote('und und Saft', 'und Saft').getroffen, 2, 'ein doppeltes Wort muss zweimal ankommen');
  assert.equal(trefferquote('ein Satz', '').quote, 0);
});

test('LIESMICH: wortgleich, Apps und „geladen von“ lesbar', () => {
  const t = A.liesmichText(A.WHISPER_ORDNER, { apps: ['Mein Mixarium', 'Mein Rezeptbuch'], geladen: { 'Mittel (whisper-small)': 'Mein Mixarium' } });
  assert.match(t, /^Whisper-Sprachmodelle\n/); assert.match(t, /Mittel \(whisper-small\) · 249 MB · geladen von Mein Mixarium/);
  assert.match(t, /gefahrlos löschen/);
  assert.deepEqual(A.liesmichLesen(t), { apps: ['Mein Mixarium', 'Mein Rezeptbuch'], geladen: { 'Mittel (whisper-small)': 'Mein Mixarium' } });
  assert.equal(A.liesmichText(A.WHISPER_ORDNER, A.liesmichLesen(t)), t, 'lesen und schreiben ändert nichts');
});

test('erste App lädt, zweite findet die Stufe ohne Download', async () => {
  const o = ordner(); downloads = 0;
  assert.equal(await A.holen(o, P, { app: 'Mein Mixarium', quelle: netz }), 'geladen'); assert.equal(downloads, 3);
  assert.ok(o.f.has('Whisper-Sprachmodelle/Mittel (whisper-small)/onnx/encoder_model_int8.onnx'));
  assert.ok(![...o.f.keys()].some((k) => k.includes('.laedt-')), 'kein Ladeordner bleibt liegen');
  assert.equal(await A.holen(o, P, { app: 'Mein Rezeptbuch', quelle: netz }), 'vorhanden'); assert.equal(downloads, 3, 'die zweite App lädt nichts');
  const s = A.liesmichLesen(await o.liesText('Whisper-Sprachmodelle/LIESMICH.txt'));
  assert.deepEqual(s.apps, ['Mein Mixarium', 'Mein Rezeptbuch']); assert.equal(s.geladen['Mittel (whisper-small)'], 'Mein Mixarium');
  assert.deepEqual(await A.andereApps(o, A.WHISPER_ORDNER, 'Mein Mixarium'), ['Mein Rezeptbuch']);
});

test('falsche Prüfsumme: fremde Ablage wird gelöscht, eigener Download verworfen', async () => {
  const o = ordner();
  await A.holen(o, P, { app: 'X', quelle: netz });
  o.f.set('Whisper-Sprachmodelle/Mittel (whisper-small)/onnx/encoder_model_int8.onnx', new Uint8Array(ENC.length));   /* gleiche Größe, anderer Inhalt */
  assert.equal(await A.vorhanden(o, P), 'falsch');
  assert.ok(![...o.f.keys()].some((k) => k.includes('Mittel')), 'die falsche Stufe ist weg');
  await assert.rejects(A.holen(o, P, { app: 'X', quelle: async (d) => new Response(d.includes('encoder') ? new Uint8Array(ENC.length) : DATEN[d]) }), { name: 'PinFehler' });
  assert.ok(![...o.f.keys()].some((k) => k.includes('Mittel') || k.includes('.laedt-')), 'nach PinFehler bleibt nichts liegen');
});

test('zwei Apps laden gleichzeitig: eine Stufe bleibt, die andere übernimmt sie', async () => {
  const o = ordner();
  const [a, b] = await Promise.all([A.holen(o, P, { app: 'Mein Mixarium', quelle: netz }), A.holen(o, P, { app: 'Mein Rezeptbuch', quelle: netz })]);
  assert.deepEqual([a, b].sort(), ['geladen', 'vorhanden']);
  assert.equal([...o.f.keys()].filter((k) => k.endsWith('encoder_model_int8.onnx')).length, 1);
  assert.ok(![...o.f.keys()].some((k) => k.includes('.laedt-')));
});

test('Umzug aus dem App-Speicher: kopieren, prüfen, erst dann dort löschen – nichts wird neu geladen', async () => {
  const o = ordner(), c = new Map(); downloads = 0;
  for (const d of Object.keys(DATEN)) c.set(A.hfUrl({ modell: 'onnx-community/whisper-small', revision: 'r' }, d), DATEN[d]);
  const cache = { match: async (u) => (c.has(u) ? new Response(c.get(u)) : undefined), delete: async (u) => c.delete(u) };
  const Pm = { ...P, modell: 'onnx-community/whisper-small', revision: 'r' };
  assert.equal(await A.umziehen(o, Pm, { app: 'Mein Mixarium', cache }), 'umgezogen');
  assert.equal(downloads, 0); assert.equal(c.size, 0, 'App-Speicher geräumt'); assert.equal(await A.vorhanden(o, Pm), 'ja');
  assert.equal(await A.umziehen(o, Pm, { app: 'Mein Mixarium', cache }), 'nichts', 'nichts mehr im App-Speicher');
  /* verdorbene Kopie im App-Speicher: nichts wird dort gelöscht */
  const o2 = ordner(), c2 = new Map(Object.keys(DATEN).map((d) => [A.hfUrl(Pm, d), d.includes('decoder') ? new Uint8Array(DEC.length) : DATEN[d]]));
  await assert.rejects(A.umziehen(o2, Pm, { app: 'X', cache: { match: async (u) => (c2.has(u) ? new Response(c2.get(u)) : undefined), delete: async (u) => c2.delete(u) } }), { name: 'PinFehler' });
  assert.equal(c2.size, 3, 'bei falscher Prüfsumme bleibt der App-Speicher unangetastet');
});

test('Pakete: Namen und Größen wie in der Bauregel', () => {
  assert.deepEqual(Object.values(A.STUFEN_ORDNER), ['Klein (whisper-base)', 'Mittel (whisper-small)', 'Groß (whisper-large-v3-turbo)']);
  assert.equal(Math.round(A.paketGroesse(A.paket('mittel')) / 1e6), 249);
  assert.equal(A.paket('bedeutung').unter, 'Xenova/multilingual-e5-small');
});

test('Mikrofon-Erlaubnis: „Weiter“ bleibt nur stehen, wenn die App dabei zugeht', async () => {
  const sp = new Map(), speicher = { getItem: (k) => sp.get(k) ?? null, setItem: (k, v) => sp.set(k, v), removeItem: (k) => sp.delete(k) };
  const g = { Capacitor: { Plugins: { ModellAblage: { checkPermissions: async () => ({ mikrofon: 'prompt' }), requestPermissions: async () => ({ mikrofon: 'granted' }) } } } };
  let frei = 0;
  assert.equal(await A.mikroErlaubnis({ wo: 'suche', speicher, g, schluessel: 'k', vorher: () => frei++ }), true);
  assert.equal(frei, 1); assert.equal(sp.size, 0);
  /* die App geht während der Frage zu: requestPermissions kehrt nie zurück */
  g.Capacitor.Plugins.ModellAblage.requestPermissions = () => new Promise(() => {});
  A.mikroErlaubnis({ wo: 'testfeld', speicher, g, schluessel: 'k' });
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(A.weiterNachStart({ speicher, schluessel: 'k' }).wo, 'testfeld');
  assert.equal(A.weiterNachStart({ speicher, schluessel: 'k' }), null, 'nur einmal');
  assert.equal(await A.mikroErlaubnis({ g: {} }), true, 'ohne Plugin fragt die WebView selbst');
});

test('zwei Apps, die zweite langsamer: sie verwirft ihren Download, statt die fertige Stufe der ersten zu löschen', async () => {
  const o = ordner();
  const langsam = async (d) => { await new Promise((r) => setTimeout(r, 30)); return new Response(DATEN[d]); };
  const [a, b] = await Promise.all([A.holen(o, P, { app: 'Mein Mixarium', quelle: netz }), A.holen(o, P, { app: 'Mein Rezeptbuch', quelle: langsam })]);
  assert.deepEqual([a, b], ['geladen', 'vorhanden']);
  assert.equal(A.liesmichLesen(await o.liesText('Whisper-Sprachmodelle/LIESMICH.txt')).geladen['Mittel (whisper-small)'], 'Mein Mixarium');
  assert.ok(![...o.f.keys()].some((k) => k.includes('.laedt-')));
});

test('Trefferquote: Zahlwörter und Einheiten zählen wie Ziffern und volle Wörter (Klaus’ Tab S6, 30.11. 22:24)', () => {
  const soll = 'Für 4 Gläser 200 Milliliter Ananassaft, 2 Zentiliter Limettensaft und 6 Minzblätter 30 Sekunden shaken.';
  assert.equal(Math.round(trefferquote(soll, 'für vier Gläser 200 ml Ananassaft 2 cm Limettensaft und sechs Minzblätter 30 Sekunden schicken').quote * 100), 87);
  assert.equal(Math.round(trefferquote(soll, 'Für 4 Gläser 200 ml Ananas-Saft, 2 Centiliter Limettensaft und 6 Minzblätter 30 Sekunden schäken.').quote * 100), 87);
  assert.equal(trefferquote('Add 2 cl of lime', 'add two centilitres of lime', 'en').quote, 1);
  assert.equal(trefferquote('cm', 'Zentiliter').quote, 0, '„cm“ ist keine Einheit für Getränke und wird nicht umgedeutet');
});

test('Umzug wie am Tab S6: im App-Speicher liegen nur die großen Dateien, die kleinen kommen über das Netz (Klaus 30.11., 23:04)', async () => {
  const o = ordner(), c = new Map(), netzAbrufe = [];
  const Pm = { ...P, modell: 'onnx-community/whisper-small', revision: 'r' };
  for (const d of Object.keys(P.gross)) c.set(A.hfUrl(Pm, d), DATEN[d]);
  const cache = { match: async (u) => (c.has(u) ? new Response(c.get(u)) : undefined), delete: async (u) => c.delete(u) };
  assert.equal(await A.umziehen(o, Pm, { app: 'X', cache, netz: async (d) => { netzAbrufe.push(d); return new Response(DATEN[d]); } }), 'umgezogen');
  assert.deepEqual(netzAbrufe, ['config.json'], 'nur die fehlende kleine Datei kommt aus dem Netz');
  assert.equal(await A.vorhanden(o, Pm), 'ja'); assert.equal(c.size, 0);
  assert.deepEqual(A.WHISPER_KLEIN, ['config.json', 'generation_config.json', 'preprocessor_config.json', 'tokenizer.json', 'tokenizer_config.json'],
    'genau die Dateien, die transformers.js 4.3.2 wirklich ablegt (gemessen)');
});
