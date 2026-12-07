// Probe: kern/oberflaeche/tresorordner.mjs (Klaus 07.12.2026: „alles an einem Ort … auch von meinem Mixarium“). Mit einem gestellten
// `nativ` (ein Ordner im Speicher), so wie Android-Plugin, Windows-Hülle und Browser ihn bedienen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tresorOrdner, dateiName, eindeutig, sicherungsName, istAuto, wegZuRaeumen, autoFaellig, pruefwert, tresorAndroid, tresorNativ, SATZ, AUTO_BEHALTEN } from '../kern/oberflaeche/tresorordner.mjs';
import { schreibeEinzeln, lies, fuehreZusammen } from '../kern/sicherung/sicherung.mjs';
import { leererZustand } from '../kern/modell/zustand.mjs';

/** Ein Ordner im Speicher: Pfad → { text, datum }. */
function gestellt({ gewaehlt = true, erlaubnis = 'ja' } = {}) {
  const dateien = new Map(); let uhr = 1000;
  return { dateien, art: 'test',
    stand: async () => ({ gewaehlt, ort: gewaehlt ? 'Tresor' : '', erlaubnis }),
    waehlen: async () => { gewaehlt = true; return { ort: 'Tresor' }; },
    liste: async (o) => [...dateien].filter(([p]) => p.startsWith(o + '/') && !p.slice(o.length + 1).includes('/')).map(([p, d]) => ({ name: p.slice(o.length + 1), groesse: d.text.length, datum: d.datum })),
    lies: async (p) => dateien.get(p)?.text ?? null,
    schreibe: async (p, text) => { dateien.set(p, { text, datum: uhr++ }); },
    loesche: async (p) => dateien.delete(p),
  };
}

test('Dateinamen: verbotene Zeichen weg, nie leer, Windows-Gerätenamen, höchstens 80 Zeichen', () => {
  assert.equal(dateiName('Linsen/Suppe: „scharf“?'), 'Linsen Suppe „scharf“');
  assert.equal(dateiName('  ...  '), 'Rezept');
  assert.equal(dateiName('CON'), 'CON_');
  assert.equal(dateiName('Ende. '), 'Ende');
  assert.equal(dateiName('a'.repeat(200)).length, 80);
  assert.equal(dateiName('Tab\tund\nZeile'), 'Tab und Zeile');
});

test('Doppelte Namen bekommen einen Zusatz, Groß/Klein egal', () => {
  assert.equal(eindeutig('Suppe', []), 'Suppe.json');
  assert.equal(eindeutig('Suppe', ['suppe.json']), 'Suppe (2).json');
  assert.equal(eindeutig('Suppe', ['Suppe.json', 'Suppe (2).json']), 'Suppe (3).json');
});

test('Sicherungsname trägt App, Datum, Uhrzeit; automatische sind erkennbar', () => {
  const d = new Date(2026, 11, 7, 9, 5);
  assert.equal(sicherungsName('Mein Rezeptbuch', d), 'Mein Rezeptbuch 2026-12-07 09-05');
  assert.equal(sicherungsName('Mein Rezeptbuch', d, true), 'Mein Rezeptbuch 2026-12-07 09-05 (auto)');
  assert.ok(istAuto('Mein Rezeptbuch 2026-12-07 09-05 (auto).json') && istAuto('X (auto) (2).json'));
  assert.ok(!istAuto('Mein Rezeptbuch 2026-12-07 09-05.json') && !istAuto('auto.json'));
});

test('Aufräumen: nur automatische, die zehn neuesten bleiben, von Hand gespeicherte nie', () => {
  const l = [];
  for (let i = 0; i < 14; i++) l.push({ name: `A ${i} (auto).json`, datum: i });
  for (let i = 0; i < 5; i++) l.push({ name: `H ${i}.json`, datum: -i });
  const weg = wegZuRaeumen(l);
  assert.equal(AUTO_BEHALTEN, 10);
  assert.deepEqual(weg.sort(), ['A 0 (auto).json', 'A 1 (auto).json', 'A 2 (auto).json', 'A 3 (auto).json']);
  assert.ok(!weg.some((n) => n.startsWith('H')));
});

test('Fällig: höchstens einmal am Tag und nur nach einer Änderung', () => {
  const heute = new Date(2026, 11, 7, 12), morgen = new Date(2026, 11, 8, 8);
  assert.ok(autoFaellig(null, 'p1', heute));
  assert.ok(!autoFaellig({ tag: '2026-12-07', pruef: 'p0' }, 'p1', heute), 'heute schon gesichert');
  assert.ok(!autoFaellig({ tag: '2026-12-06', pruef: 'p1' }, 'p1', heute), 'nichts geändert');
  assert.ok(autoFaellig({ tag: '2026-12-07', pruef: 'p0' }, 'p1', morgen));
});

test('Prüfwert: gleich bei gleichem Text, anders bei anderem', async () => {
  assert.equal(await pruefwert('abc'), await pruefwert('abc'));
  assert.notEqual(await pruefwert('abc'), await pruefwert('abd'));
});

test('Komplett-Sicherung von Hand landet in <App>/Sicherungen, zweimal in derselben Minute → Zusatz', async () => {
  const n = gestellt(), t = tresorOrdner({ titel: 'Mein Rezeptbuch', nativ: n }), d = new Date(2026, 11, 7, 14, 30);
  assert.deepEqual(t.ordner, { app: 'Mein Rezeptbuch', sicherungen: 'Mein Rezeptbuch/Sicherungen', rezepte: 'Mein Rezeptbuch/Rezepte' });
  assert.equal((await t.sicherungSpeichern('{"a":1}', d)).name, 'Mein Rezeptbuch 2026-12-07 14-30.json');
  assert.equal((await t.sicherungSpeichern('{"a":2}', d)).name, 'Mein Rezeptbuch 2026-12-07 14-30 (2).json');
  assert.equal(n.dateien.get('Mein Rezeptbuch/Sicherungen/Mein Rezeptbuch 2026-12-07 14-30.json').text, '{"a":1}');
  assert.equal(await t.lies('sicherungen', 'Mein Rezeptbuch 2026-12-07 14-30 (2).json'), '{"a":2}');
  await assert.rejects(t.lies('sicherungen', '../x.json'));
});

test('Automatisch: einmal am Tag, nur nach Änderung, zehn bleiben, von Hand gespeicherte bleiben', async () => {
  const n = gestellt(), t = tresorOrdner({ titel: 'Mein Rezeptbuch', nativ: n });
  await t.sicherungSpeichern('hand', new Date(2026, 0, 1, 8));
  let merker = null;
  for (let tag = 1; tag <= 13; tag++) {
    const r = await t.autoSichern('stand ' + tag, merker, new Date(2026, 0, tag, 12));
    assert.equal(r.art, 'geschrieben', 'Tag ' + tag); merker = r.merker;
    assert.equal((await t.autoSichern('stand ' + tag + ' später', merker, new Date(2026, 0, tag, 18))).art, 'nicht-faellig', 'zweimal am selben Tag');
  }
  assert.equal((await t.autoSichern('stand 13', merker, new Date(2026, 0, 14, 12))).art, 'nicht-faellig', 'ohne Änderung');
  const l = await t.liste();
  assert.equal(l.sicherungen.filter((x) => x.auto).length, 10);
  assert.ok(l.sicherungen.some((x) => !x.auto), 'die von Hand gespeicherte bleibt');
  assert.equal(l.sicherungen[0].name, 'Mein Rezeptbuch 2026-01-13 12-00 (auto).json', 'neueste zuerst');
  assert.ok(!l.sicherungen.some((x) => x.name.includes('2026-01-03')), 'die älteste automatische ist weg');
});

test('Ohne Ordner oder ohne bestätigten Zugriff wird nichts geschrieben', async () => {
  const a = gestellt({ gewaehlt: false }); assert.equal((await tresorOrdner({ titel: 'X', nativ: a }).autoSichern('x', null)).art, 'kein-ordner'); assert.equal(a.dateien.size, 0);
  const b = gestellt({ erlaubnis: 'fragen' }); assert.equal((await tresorOrdner({ titel: 'X', nativ: b }).autoSichern('x', null)).art, 'fragen'); assert.equal(b.dateien.size, 0);
  assert.deepEqual(await tresorOrdner({ titel: 'X', nativ: null }).stand(), { gewaehlt: false, ort: '', erlaubnis: '' });
});

test('Einzelne Rezepte: je Rezept eine Datei unter seinem Namen, Doppelte mit Zusatz; Mixarium mit eigenem Ordner', async () => {
  const n = gestellt(), t = tresorOrdner({ titel: 'Mein Rezeptbuch', nativ: n });
  assert.deepEqual((await t.rezepteSpeichern([{ name: 'Linsen/Suppe', text: '1' }, { name: 'Linsen Suppe', text: '2' }])).namen, ['Linsen Suppe.json', 'Linsen Suppe (2).json']);
  assert.deepEqual((await t.rezepteSpeichern([{ name: 'Linsen Suppe', text: '3' }])).namen, ['Linsen Suppe (3).json']);
  assert.equal((await t.liste()).rezepte.length, 3);
  const m = tresorOrdner({ titel: 'Mein Mixarium', rezepte: 'Getränke', nativ: n });
  await m.rezepteSpeichern([{ name: 'Bora Bora', text: '{}' }]);
  assert.ok(n.dateien.has('Mein Mixarium/Getränke/Bora Bora.json'), 'jede App in ihrem Unterordner');
  assert.equal((await t.liste()).rezepte.length, 3, 'das Rezeptbuch sieht die Getränke des Mixariums nicht');
});

test('Ein Rezept als Sicherung: gleiches Format, liest sich wieder ein, nimmt nur seine Kategorie und seinen Ordner mit, löscht keine Notizen', () => {
  const z = { ...leererZustand(), rezepte: [{ uid: 'a', name: 'Suppe', cat: 'meins', folder: 'o1', ings: [], steps: [] }, { uid: 'b', name: 'Kuchen', cat: 'backen', ings: [], steps: [] }],
    ordner: [{ id: 'o1', name: 'Feier' }, { id: 'o2', name: 'Anderes' }], kategorien: { eigene: [{ id: 'meins', de: 'Meins', symbol: 'karte' }, { id: 'x', de: 'X', symbol: 'karte' }], namen: { meins: { name: 'Mein Eigenes' }, backen: { name: 'B' } }, ausgeblendet: ['x'], folge: ['x'] },
    notizen: [{ id: 'n1', text: 'bleibt' }], einkauf: { posten: [{ uid: 'a', portionen: 2 }], haken: {}, eigene: [] } };
  const s = schreibeEinzeln(z, z.rezepte[0]);
  assert.equal(s.recipes.length, 1); assert.equal(s.recipes[0].name, 'Suppe');
  assert.deepEqual(s.folders.map((o) => o.id), ['o1']);
  assert.deepEqual(s.kategorien.eigene.map((c) => c.id), ['meins']); assert.deepEqual(Object.keys(s.kategorien.namen), ['meins']);
  assert.ok(!('notizen' in s) && s.einkauf === null && s.plan === null);
  const e = lies(JSON.stringify(s)); assert.equal(e.rezepte.length, 1); assert.equal(e.notizen, null);
  const ersetzt = fuehreZusammen(z, e, 'ersetzen').zustand; assert.equal(ersetzt.notizen[0].text, 'bleibt', 'Ersetzen mit einem Rezept löscht keine Notizen');
});

test('Türen: Android über das Plugin TresorOrdner; Handy-Browser ohne Ordnerwahl → keine Tür', async () => {
  const rufe = []; const w = { Capacitor: { isNativePlatform: () => true, nativePromise: async (p, m, o) => { rufe.push([p, m, o]); if (m === 'stand') return { gewaehlt: true, ort: 'Tresor' }; if (m === 'liste') return { dateien: [{ name: 'a.json', groesse: 2, datum: 5 }] }; if (m === 'loesche') return { geloescht: true }; if (m === 'waehlen') throw new Error('abgebrochen'); return {}; } } };
  const a = tresorAndroid(w);
  assert.equal(a.art, 'android');
  assert.deepEqual(await a.stand(), { gewaehlt: true, ort: 'Tresor', erlaubnis: 'ja' });
  assert.equal(await a.waehlen(), null, 'abgebrochen ist kein Fehler');
  await a.schreibe('Mein Rezeptbuch/Sicherungen/x.json', '{}');
  assert.deepEqual(rufe.at(-1), ['TresorOrdner', 'schreibe', { pfad: 'Mein Rezeptbuch/Sicherungen/x.json', text: '{}' }]);
  assert.equal(await tresorNativ({ location: { protocol: 'https:' }, navigator: {} }), null, 'Handy-Browser: keine Tür, es bleibt beim Download');
});

test('Der Satz vor der Wahl steht im Kern, wortgleich für alle Apps', () => {
  assert.equal(SATZ.de, 'Lege einen Ordner „Tresor“ an und wähle ihn. Alle Apps wählen denselben.');
});

// Bons (Klaus 07.12.2026, „Quanto costa?“): <Tresor>/Bons/ für alle Apps, PDF und .txt, danach nach Bons/erledigt/.
test('Bons: Liste nur .pdf/.txt aus Tresor/Bons, lesen als Bytes bzw. Text, nach erledigt verschieben (Doppelte mit Zusatz)', async () => {
  const n = gestellt(), enc = new TextEncoder();
  n.liesDaten = async (p) => (n.dateien.has(p) ? (n.dateien.get(p).bytes || enc.encode(n.dateien.get(p).text)) : null);
  n.verschiebe = async (von, nach) => { if (!n.dateien.has(von) || n.dateien.has(nach)) return false; n.dateien.set(nach, n.dateien.get(von)); n.dateien.delete(von); return true; };
  n.dateien.set('Bons/rewe.pdf', { bytes: new Uint8Array([37, 80, 68, 70]), text: '', datum: 5 }); n.dateien.set('Bons/lidl.txt', { text: 'MEHL 0,79', datum: 9 });
  n.dateien.set('Bons/notiz.json', { text: '{}', datum: 3 }); n.dateien.set('Bons/erledigt/rewe.pdf', { text: 'alt', datum: 1 }); n.dateien.set('Mein Rezeptbuch/Bons/x.pdf', { text: '', datum: 2 });
  const t = tresorOrdner({ titel: 'Mein Rezeptbuch', nativ: n });
  assert.equal(t.bons, true);
  assert.deepEqual((await t.bonListe()).map((x) => [x.name, x.art]), [['lidl.txt', 'txt'], ['rewe.pdf', 'pdf']], 'neueste zuerst, ohne .json, nicht unter dem App-Titel');
  assert.deepEqual([...(await t.bonLies('rewe.pdf')).bytes], [37, 80, 68, 70]);
  assert.equal((await t.bonLies('lidl.txt')).text, 'MEHL 0,79');
  await assert.rejects(() => t.bonLies('../x.pdf')); await assert.rejects(() => t.bonLies('notiz.json'));
  assert.deepEqual(await t.bonErledigt('rewe.pdf'), { name: 'rewe (2).pdf' });
  assert.ok(n.dateien.has('Bons/erledigt/rewe (2).pdf') && !n.dateien.has('Bons/rewe.pdf') && n.dateien.get('Bons/erledigt/rewe.pdf').text === 'alt', 'der alte erledigte bleibt');
  /* eine ältere Tür ohne liesDaten/verschiebe: keine Bons */
  const alt = tresorOrdner({ titel: 'Mein Rezeptbuch', nativ: gestellt() }); assert.equal(alt.bons, false); assert.deepEqual(await alt.bonListe(), []);
});
