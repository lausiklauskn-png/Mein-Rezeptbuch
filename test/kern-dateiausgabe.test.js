// Probe: kern/oberflaeche/dateiausgabe.mjs (Klaus 07.12.2026, Schritt 3.2). In der APK meldete „Sicherung gespeichert“, ohne dass eine Datei
// lag. Geprüft wird, dass jede Antwort sagt, was wirklich geschah – mit gestellter Brücke (APK) und gestelltem Browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dateiSpeichern, dateiTeilen, dateiEingangHolen, dateiEingangHoeren, alsBase64, dateiBruecke } from '../kern/oberflaeche/dateiausgabe.mjs';

const apk = (antwort) => { const rufe = []; return { rufe, Capacitor: { isNativePlatform: () => true, nativePromise: async (p, m, o) => { rufe.push([p, m, o]); return antwort(m, o); } } }; };
const browser = (extra = {}) => { const klicks = []; return { klicks, document: { createElement: () => ({ click() { klicks.push(this.download); }, remove() {} }), body: { appendChild() {} } }, ...extra }; };

test('base64 von Text (UTF-8), Uint8Array und Blob', async () => {
  assert.equal(await alsBase64('Grüße'), Buffer.from('Grüße').toString('base64'));
  assert.equal(await alsBase64(new Uint8Array([1, 2, 255])), 'AQL/');
  assert.equal(await alsBase64(new Blob(['abc'])), 'YWJj');
  const gross = 'x'.repeat(200000); assert.equal(await alsBase64(gross), Buffer.from(gross).toString('base64'));
});

test('APK: speichern geht über den Dialog und meldet den Ort; ohne Wahl „abgebrochen“, nie „gespeichert“', async () => {
  const w = apk((m) => (m === 'speichern' ? { ort: 'sicherung.json' } : {}));
  assert.deepEqual(await dateiSpeichern('sicherung.json', '{"a":1}', 'application/json', w), { art: 'gespeichert', ort: 'sicherung.json' });
  assert.deepEqual(w.rufe[0], ['AppDatei', 'speichern', { name: 'sicherung.json', typ: 'application/json', b64: Buffer.from('{"a":1}').toString('base64') }]);
  assert.deepEqual(await dateiSpeichern('x.json', '{}', 'application/json', apk(() => ({}))), { art: 'abgebrochen' });
  const alt = apk(() => { throw Object.assign(new Error('"AppDatei" plugin is not implemented on android'), { code: 'UNIMPLEMENTED' }); });
  assert.equal((await dateiSpeichern('x.json', '{}', 'application/json', alt)).art, 'fehler', 'ältere APK ohne Plugin: kein „gespeichert“');
});

test('Browser: speichern ist ein Download mit dem Namen', async () => {
  const w = browser(); globalThis.URL.revokeObjectURL ??= () => {};
  assert.deepEqual(await dateiSpeichern('b.json', '{}', 'application/json', w), { art: 'heruntergeladen' });
  assert.deepEqual(w.klicks, ['b.json']);
  assert.equal(dateiBruecke(w), null);
});

test('Teilen: APK über das Plugin; Browser ohne Datei-Teilen „nicht möglich“; Abbruch ist Abbruch', async () => {
  const w = apk(() => undefined);
  assert.deepEqual(await dateiTeilen('a.json', '{}', 'application/json', 'a.json', w), { art: 'geteilt' });
  assert.equal(w.rufe[0][1], 'teilen');
  assert.equal((await dateiTeilen('a.json', '{}', 'application/json', 'a.json', apk(() => { throw Object.assign(new Error('not implemented'), { code: 'UNIMPLEMENTED' }); }))).art, 'nicht-moeglich');
  assert.equal((await dateiTeilen('a.json', '{}', 'application/json', 'a.json', browser({ File, navigator: {} }))).art, 'nicht-moeglich');
  const geteilt = []; const nav = { canShare: () => true, share: async (d) => { geteilt.push(d.files[0].name); } };
  assert.deepEqual(await dateiTeilen('a.json', '{}', 'application/json', 'a.json', browser({ File, navigator: nav })), { art: 'geteilt' });
  assert.deepEqual(geteilt, ['a.json']);
  const ab = { canShare: () => true, share: async () => { throw Object.assign(new Error('x'), { name: 'AbortError' }); } };
  assert.deepEqual(await dateiTeilen('a.json', '{}', 'application/json', 'a.json', browser({ File, navigator: ab })), { art: 'abgebrochen' });
});

test('Eingang: einmal abholen beim Start und bei jedem Ereignis appdateieingang; im Browser nichts', async () => {
  let wartend = { name: 'aus-whatsapp.json', text: '{"recipes":[]}' }; const hoerer = {};
  const w = apk((m) => { if (m !== 'eingang') return {}; const o = wartend || {}; wartend = null; return o; });
  w.addEventListener = (n, f) => { hoerer[n] = f; };
  const bekommen = []; dateiEingangHoeren((e) => bekommen.push(e), w);
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(bekommen, [{ name: 'aus-whatsapp.json', text: '{"recipes":[]}' }]);
  wartend = { name: 'zweite.json', text: '[]' }; await hoerer.appdateieingang(); assert.equal(bekommen.length, 2);
  await hoerer.appdateieingang(); assert.equal(bekommen.length, 2, 'ohne neue Datei kein zweites Mal');
  assert.equal(await dateiEingangHolen(browser()), null);
});
