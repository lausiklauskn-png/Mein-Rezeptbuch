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

/* Klaus 08.12.2026 (Bibliothek): fünf statt zehn – eine Sicherung ist mit Bildern ~50 MB. Benannt ersetzt. */
test('Aufräumen: nur automatische, die fünf neuesten bleiben, von Hand gespeicherte nie', () => {
  const l = [];
  for (let i = 0; i < 14; i++) l.push({ name: `A ${i} (auto).json`, datum: i });
  for (let i = 0; i < 5; i++) l.push({ name: `H ${i}.json`, datum: -i });
  const weg = wegZuRaeumen(l);
  assert.equal(AUTO_BEHALTEN, 5);
  assert.deepEqual(weg.sort(), ['A 0 (auto).json', 'A 1 (auto).json', 'A 2 (auto).json', 'A 3 (auto).json', 'A 4 (auto).json', 'A 5 (auto).json', 'A 6 (auto).json', 'A 7 (auto).json', 'A 8 (auto).json']);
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
  assert.deepEqual(t.ordner, { app: 'Mein Rezeptbuch', sicherungen: 'Mein Rezeptbuch/Sicherungen', rezepte: 'Mein Rezeptbuch/Rezepte', bibliothek: 'Mein Rezeptbuch/Bibliothek' });
  assert.equal((await t.sicherungSpeichern('{"a":1}', d)).name, 'Mein Rezeptbuch 2026-12-07 14-30.json');
  assert.equal((await t.sicherungSpeichern('{"a":2}', d)).name, 'Mein Rezeptbuch 2026-12-07 14-30 (2).json');
  assert.equal(n.dateien.get('Mein Rezeptbuch/Sicherungen/Mein Rezeptbuch 2026-12-07 14-30.json').text, '{"a":1}');
  assert.equal(await t.lies('sicherungen', 'Mein Rezeptbuch 2026-12-07 14-30 (2).json'), '{"a":2}');
  await assert.rejects(t.lies('sicherungen', '../x.json'));
});

test('Automatisch: einmal am Tag, nur nach Änderung, fünf bleiben, von Hand gespeicherte bleiben', async () => {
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
  assert.equal(l.sicherungen.filter((x) => x.auto).length, 5);
  assert.ok(l.sicherungen.some((x) => !x.auto), 'die von Hand gespeicherte bleibt');
  assert.equal(l.sicherungen[0].name, 'Mein Rezeptbuch 2026-01-13 12-00 (auto).json', 'neueste zuerst');
  assert.ok(!l.sicherungen.some((x) => x.name.includes('2026-01-08')), 'die älteren automatischen sind weg');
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
  assert.ok(!('notizen' in s) && !('einkauf' in s) && !('plan' in s) && !('menu' in s) && s.einzeln === true);   /* bis Kern 0.43: einkauf/plan null, menu [] – ersetzt (Hinweis Mixarium 07.12.2026) */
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

// Hinweis aus dem Mixarium (07.12.2026): eine Einzeldatei mit „Ersetzen“ löschte dort die Karten (menu:[]). Hier: Marke einzeln:true.
test('Einzeldatei + „Ersetzen“: Wochenplan, Menüs, Einkauf, Notizen, eigene Ordner und Kategorien bleiben; auch eine Datei aus 0.27/0.28 ohne Marke', () => {
  const z = { ...leererZustand(), rezepte: [{ uid: 'a', name: 'Suppe', cat: 'meins', folder: 'o1', ings: [], steps: [] }, { uid: 'b', name: 'Kuchen', cat: 'backen', ings: [], steps: [] }],
    menu: [{ tag: 'Mo', uid: 'b' }], plan: { '2026-12-08': ['b'] }, planPortionen: { '2026-12-08': { b: 6 } }, einkauf: { posten: [{ uid: 'b', portionen: 2 }], haken: {}, eigene: [] },
    ordner: [{ id: 'o1', name: 'Feier' }, { id: 'o2', name: 'Anderes' }], kategorien: { eigene: [{ id: 'meins', de: 'Meins', symbol: 'karte' }, { id: 'x', de: 'X', symbol: 'karte' }], namen: { backen: { name: 'B' } }, ausgeblendet: ['y'], folge: ['x'] },
    notizen: [{ id: 'n1', text: 'bleibt' }] };
  const fremd = { ...leererZustand(), rezepte: [{ uid: 'c', name: 'Neu', cat: 'k2', folder: 'o9', ings: [], steps: [] }], ordner: [{ id: 'o9', name: 'Mitgebracht' }], kategorien: { eigene: [{ id: 'k2', de: 'K2', symbol: 'karte' }], namen: {}, ausgeblendet: [], folge: [] } };
  for (const [name, datei] of [['mit Marke', schreibeEinzeln(fremd, fremd.rezepte[0])], ['alte Datei ohne Marke', { version: 11, recipes: fremd.rezepte, menu: [], folders: fremd.ordner, kategorien: fremd.kategorien, einkauf: null, plan: null, planPortionen: {} }]]) {
    const e = lies(JSON.stringify(datei)); assert.equal(e.einzeln, true, name);
    const n = fuehreZusammen(z, e, 'ersetzen').zustand;
    assert.deepEqual(n.rezepte.map((r) => r.uid), ['c'], name + ': die Rezepte sind ersetzt');
    assert.deepEqual(n.plan, z.plan, name + ': Wochenplan bleibt'); assert.deepEqual(n.planPortionen, z.planPortionen, name);
    assert.deepEqual(n.menu, z.menu, name + ': Menüs bleiben'); assert.deepEqual(n.einkauf, z.einkauf, name + ': Einkauf bleibt'); assert.equal(n.notizen[0].text, 'bleibt', name);
    assert.deepEqual(n.ordner.map((o) => o.id), ['o1', 'o2', 'o9'], name + ': eigene Ordner bleiben, der des Rezepts kommt dazu');
    assert.deepEqual(n.kategorien.eigene.map((c) => c.id), ['meins', 'x', 'k2'], name); assert.deepEqual(n.kategorien.ausgeblendet, ['y'], name); assert.deepEqual(n.kategorien.folge, ['x'], name);
  }
  /* eine Komplett-Sicherung bleibt eine Komplett-Sicherung: „Ersetzen“ ersetzt alles wie bisher */
  const voll = lies(JSON.stringify({ version: 11, recipes: fremd.rezepte, menu: [], folders: [], kategorien: fremd.kategorien, einkauf: null, plan: null, planPortionen: {}, notizen: [] }));
  assert.equal(voll.einzeln, false); assert.deepEqual(fuehreZusammen(z, voll, 'ersetzen').zustand.menu, []);
  const zwei = lies(JSON.stringify({ version: 11, recipes: [...fremd.rezepte, { uid: 'd', name: 'Zwei', ings: [], steps: [] }], menu: [], einkauf: null, plan: null }));
  assert.equal(zwei.einzeln, false, 'zwei Rezepte sind keine Einzeldatei');
});
