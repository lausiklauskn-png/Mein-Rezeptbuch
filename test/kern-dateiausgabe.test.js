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

// Windows-Hülle (Klaus 07.12.2026): Download mit „Speichern unter“; die Hülle meldet das Ergebnis über appdateigespeichert.
const huelle = ({ kann = true, eingang = null } = {}) => {
  const hoerer = {}, abrufe = [];
  const w = browser({
    location: { protocol: 'app:', host: 'paket' },
    addEventListener: (n, f) => { (hoerer[n] ||= []).push(f); }, removeEventListener: (n, f) => { hoerer[n] = (hoerer[n] || []).filter((x) => x !== f); },
    melde: (n, detail) => (hoerer[n] || []).slice().forEach((f) => f({ detail })), hoerer, abrufe,
    fetch: async (u) => { abrufe.push(u); if (u === '/_huelle') return { ok: kann, status: kann ? 200 : 404 }; if (u === '/_eingang') { const e = eingang; eingang = null; return e ? { status: 200, json: async () => e } : { status: 204 }; } return { ok: false, status: 404 }; },
  });
  return w;
};
import { _huelleVergessen } from '../kern/oberflaeche/dateiausgabe.mjs';

test('Windows-Hülle: gespeichert nur, wenn die Hülle es meldet; „Abbrechen“ ist abgebrochen', async () => {
  _huelleVergessen(); let w = huelle();
  let p = dateiSpeichern('s.json', '{}', 'application/json', w);
  await new Promise((r) => setTimeout(r, 5)); assert.deepEqual(w.klicks, ['s.json'], 'der Download ist angestoßen');
  w.melde('appdateigespeichert', { name: 's.json', art: 'gespeichert', ort: 'C:\\Nutzer\\Dokumente\\s.json' });
  assert.deepEqual(await p, { art: 'gespeichert', ort: 'C:\\Nutzer\\Dokumente\\s.json' });
  p = dateiSpeichern('s.json', '{}', 'application/json', w); await new Promise((r) => setTimeout(r, 5));
  w.melde('appdateigespeichert', { name: 's.json', art: 'abgebrochen' });
  assert.deepEqual(await p, { art: 'abgebrochen' });
  assert.equal((w.hoerer.appdateigespeichert || []).length, 0, 'kein Hörer bleibt hängen');
});

test('Windows-Hülle ohne /_huelle (ältere Hülle): Browser-Weg, kein Warten', async () => {
  _huelleVergessen(); const w = huelle({ kann: false });
  assert.deepEqual(await dateiSpeichern('s.json', '{}', 'application/json', w), { art: 'heruntergeladen' });
  assert.equal(await dateiEingangHolen(w), null);
});

test('Windows-Hülle: „Öffnen mit“ liegt einmal unter /_eingang; der Hörer holt beim Start und auf das Ereignis', async () => {
  _huelleVergessen(); const w = huelle({ eingang: { name: 'a.json', text: '{"r":1}' } });
  const bekommen = []; dateiEingangHoeren((e) => bekommen.push(e), w);
  await new Promise((r) => setTimeout(r, 10));
  assert.deepEqual(bekommen, [{ name: 'a.json', text: '{"r":1}' }]);
  w.melde('appdateieingang'); await new Promise((r) => setTimeout(r, 10));
  assert.equal(bekommen.length, 1, 'ohne neue Datei kommt nichts doppelt');
  _huelleVergessen(); assert.equal(await dateiEingangHolen(browser({ location: { protocol: 'https:', host: 'x' } })), null, 'im Browser fragt niemand /_eingang');
});

/* ---------- Paket H (Klaus 08.12.2026: „Teilen wird nur in die Zwischenablage kopiert.“) ---------- */
import { teileText } from '../kern/oberflaeche/dateiausgabe.mjs';
const ablage = () => { const k = []; return { k, clipboard: { writeText: async (t) => { k.push(t); } } }; };
test('Text teilen in der APK: Plugin AppDatei „teileText“ mit Text und Titel, NICHT die Zwischenablage', async () => {
  const w = apk(() => ({})), a = ablage(); w.navigator = { clipboard: a.clipboard };
  assert.deepEqual(await teileText('https://x.example/#share=abc', 'Tiramisu', w), { art: 'geteilt' });
  assert.deepEqual(w.rufe, [['AppDatei', 'teileText', { text: 'https://x.example/#share=abc', titel: 'Tiramisu' }]]);
  assert.deepEqual(a.k, [], 'nichts in der Zwischenablage');
});
test('Ältere APK ohne teileText: Zwischenablage, und die Antwort sagt es (alt: true)', async () => {
  const w = apk(() => { const f = new Error('"AppDatei.teileText()" is not implemented on android'); f.code = 'UNIMPLEMENTED'; throw f; }), a = ablage(); w.navigator = { clipboard: a.clipboard };
  assert.deepEqual(await teileText('Hallo', 'T', w), { art: 'kopiert', alt: true });
  assert.deepEqual(a.k, ['Hallo']);
});
test('APK: ein echter Fehler im Plugin ist ein Fehler, keine stille Zwischenablage', async () => {
  const w = apk(() => { throw new Error('Teilen fehlgeschlagen: x'); }), a = ablage(); w.navigator = { clipboard: a.clipboard };
  assert.equal((await teileText('Hallo', 'T', w)).art, 'fehler'); assert.deepEqual(a.k, []);
});
test('Browser: navigator.share (ein Link als url, Text als text); Abbruch ist Abbruch; ohne share Zwischenablage (alt: false)', async () => {
  const geteilt = [], a = ablage();
  const w = { navigator: { share: async (o) => { geteilt.push(o); }, clipboard: a.clipboard } };
  assert.deepEqual(await teileText('https://x.example/#share=1', 'T', w), { art: 'geteilt' });
  assert.deepEqual(await teileText('Zeile 1\nZeile 2', 'T', w), { art: 'geteilt' });
  assert.deepEqual(geteilt, [{ title: 'T', url: 'https://x.example/#share=1' }, { title: 'T', text: 'Zeile 1\nZeile 2' }]);
  w.navigator.share = async () => { const f = new Error('x'); f.name = 'AbortError'; throw f; };
  assert.deepEqual(await teileText('a', 'T', w), { art: 'abgebrochen' }); assert.deepEqual(a.k, []);
  const ohne = { navigator: { clipboard: a.clipboard } };
  assert.deepEqual(await teileText('b', 'T', ohne), { art: 'kopiert', alt: false }); assert.deepEqual(a.k, ['b']);
  assert.equal((await teileText('c', 'T', { navigator: {} })).art, 'fehler', 'ohne Zwischenablage: Fehler, nie „kopiert“');
});
test('kannTextTeilen: APK und Browser mit share ja, Windows-Hülle/ohne share nein', async () => {
  const { kannTextTeilen } = await import('../kern/oberflaeche/dateiausgabe.mjs');
  assert.equal(kannTextTeilen(apk(() => ({}))), true);
  assert.equal(kannTextTeilen({ navigator: { share() {} } }), true);
  assert.equal(kannTextTeilen({ navigator: {} }), false);
});
