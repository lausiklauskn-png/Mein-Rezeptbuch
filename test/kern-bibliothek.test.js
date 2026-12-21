// Probe: Bibliothek im Tresor-Ordner (Klaus 08.12.2026: „aha, das sind meine Rezepte, ich muss nicht lange suchen“ · „die alte Datei
// überschrieben, keine neue angelegt“ · Sicherheitskopien höchstens 5). kern/oberflaeche/tresorordner.mjs, mit einem gestellten `nativ`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tresorOrdner, inhaltPruef, buchDatei, kopieName, istKopie, istAuto, kopienWeg, kopieBuch, kopieFaellig, folgeOrdnen, folgeVerschieben, KOPIEN_BEHALTEN, KOPIE_ABSTAND, AUTO_BEHALTEN } from '../kern/oberflaeche/tresorordner.mjs';
import { schreibe, lies, fuehreZusammen } from '../kern/sicherung/sicherung.mjs';
import { leererZustand } from '../kern/modell/zustand.mjs';

function gestellt() {
  const dateien = new Map(); let uhr = 1000;
  return { dateien, art: 'test',
    stand: async () => ({ gewaehlt: true, ort: 'Tresor', erlaubnis: 'ja' }),
    liste: async (o) => [...dateien].filter(([p]) => p.startsWith(o + '/') && !p.slice(o.length + 1).includes('/')).map(([p, d]) => ({ name: p.slice(o.length + 1), groesse: d.text.length, datum: d.datum })),
    lies: async (p) => dateien.get(p)?.text ?? null,
    schreibe: async (p, text) => { dateien.set(p, { text, datum: uhr++ }); },
    loesche: async (p) => dateien.delete(p),
  };
}
const B = 'Mein Rezeptbuch/Bibliothek', S = 'Mein Rezeptbuch/Sicherungen';
const inOrdner = (n, o) => [...n.dateien.keys()].filter((p) => p.startsWith(o + '/')).map((p) => p.slice(o.length + 1)).sort();
const min = (m) => m * 60 * 1000;

test('Speichern ins offene Buch überschreibt seine Datei: keine zweite Datei, Inhalt neu', async () => {
  const n = gestellt(), t = tresorOrdner({ titel: 'Mein Rezeptbuch', nativ: n }), d0 = new Date(2026, 11, 8, 10, 0);
  const a = await t.buchNeu('Torten & Backwaren', 'v1'); assert.equal(a.art, 'angelegt');
  let m = a.merker;
  for (let i = 2; i <= 4; i++) { const r = await t.buchSpeichern('Torten & Backwaren', 'v' + i, m, new Date(d0.getTime() + min(i))); assert.equal(r.art, 'geschrieben'); m = r.merker; }
  assert.deepEqual(inOrdner(n, B), ['Torten & Backwaren.json'], 'eine Datei, kein „ (2)“, kein „(1)“');
  assert.equal(n.dateien.get(`${B}/Torten & Backwaren.json`).text, 'v4');
  assert.equal(buchDatei('Torten/Backwaren'), 'Torten Backwaren.json');
});

test('Sicherheitskopie: genau eine vor der ersten Änderung, innerhalb von 30 min keine weitere, danach wieder', async () => {
  const n = gestellt(), t = tresorOrdner({ titel: 'Mein Rezeptbuch', nativ: n }), d0 = new Date(2026, 11, 8, 10, 0);
  let m = (await t.buchNeu('Suppen', 'alt')).merker;
  let r = await t.buchSpeichern('Suppen', 'neu1', m, d0); m = r.merker;
  assert.equal(r.kopie, kopieName('Suppen', d0) + '.json');
  assert.equal(n.dateien.get(`${S}/${r.kopie}`).text, 'alt', 'die Kopie trägt den Stand VOR der Änderung');
  for (const x of [5, 15, 29]) { r = await t.buchSpeichern('Suppen', 'neu' + x, m, new Date(d0.getTime() + min(x))); m = r.merker; assert.equal(r.kopie, null, `nach ${x} min keine weitere`); }
  assert.equal(inOrdner(n, S).filter(istKopie).length, 1);
  r = await t.buchSpeichern('Suppen', 'neu31', m, new Date(d0.getTime() + min(31))); m = r.merker;
  assert.ok(r.kopie, 'nach 30 min wieder eine'); assert.equal(n.dateien.get(`${S}/${r.kopie}`).text, 'neu29');
  assert.equal((await t.buchSpeichern('Suppen', 'neu31', m, new Date(d0.getTime() + min(90)))).art, 'unveraendert', 'ohne Änderung: nichts geschrieben, keine Kopie');
  assert.equal(inOrdner(n, S).filter(istKopie).length, 2);
  assert.ok(kopieFaellig({ kopie: 0 }, d0) && !kopieFaellig({ kopie: d0.getTime() }, new Date(d0.getTime() + KOPIE_ABSTAND - 1)) && kopieFaellig({ kopie: d0.getTime() }, new Date(d0.getTime() + KOPIE_ABSTAND)));
});

test('Höchstens 5 Kopien, Handsicherungen und automatische bleiben unberührt', async () => {
  const n = gestellt(), t = tresorOrdner({ titel: 'Mein Rezeptbuch', nativ: n }), d0 = new Date(2026, 11, 8, 8, 0);
  await t.sicherungSpeichern('hand', new Date(2026, 0, 1, 8));
  n.dateien.set(`${S}/Mein Rezeptbuch 2026-01-02 12-00 (auto).json`, { text: 'auto', datum: 1 });
  let m = (await t.buchNeu('Suppen', 's0')).merker;
  for (let i = 1; i <= 8; i++) { const r = await t.buchSpeichern('Suppen', 's' + i, m, new Date(d0.getTime() + min(31 * i))); assert.ok(r.kopie, 'Kopie ' + i); m = r.merker; }
  const k = inOrdner(n, S).filter(istKopie);
  assert.equal(KOPIEN_BEHALTEN, 5); assert.equal(k.length, 5);
  assert.ok(k.includes(kopieName('Suppen', new Date(d0.getTime() + min(31 * 8))) + '.json'), 'die neueste bleibt');
  assert.ok(!k.includes(kopieName('Suppen', new Date(d0.getTime() + min(31))) + '.json'), 'die älteste ist weg');
  assert.ok(n.dateien.has(`${S}/Mein Rezeptbuch 2026-01-01 08-00.json`), 'die von Hand gespeicherte bleibt');
  assert.ok(n.dateien.has(`${S}/Mein Rezeptbuch 2026-01-02 12-00 (auto).json`), 'die automatische bleibt');
  assert.deepEqual(kopienWeg([{ name: 'Hand.json', datum: 0 }, { name: 'X (auto).json', datum: 0 }]), []);
  assert.ok(!istAuto(kopieName('Suppen', d0) + '.json') && !istKopie('Mein Rezeptbuch 2026-01-01 08-00.json'));
  assert.equal(AUTO_BEHALTEN, 5, 'auch die Tages-Sicherungen: fünf');
});

test('Je Buch 5 Kopien: ein zweites Buch verdrängt die Kopien des ersten nicht (Klaus 21.12.2026)', async () => {
  const n = gestellt(), t = tresorOrdner({ titel: 'Mein Rezeptbuch', nativ: n }), d0 = new Date(2026, 11, 8, 8, 0);
  let ms = (await t.buchNeu('Suppen', 's0')).merker;
  for (let i = 1; i <= 5; i++) { const r = await t.buchSpeichern('Suppen', 's' + i, ms, new Date(d0.getTime() + min(31 * i))); ms = r.merker; }
  let mk = (await t.buchNeu('Kuchen', 'k0')).merker;
  for (let i = 1; i <= 7; i++) { const r = await t.buchSpeichern('Kuchen', 'k' + i, mk, new Date(d0.getTime() + min(400 + 31 * i))); mk = r.merker; }
  const k = inOrdner(n, S).filter(istKopie);
  assert.equal(k.filter((x) => kopieBuch(x) === 'suppen').length, 5, 'Suppen behält seine 5 Kopien');
  assert.equal(k.filter((x) => kopieBuch(x) === 'kuchen').length, 5, 'Kuchen hat höchstens 5');
  assert.ok(k.includes(kopieName('Suppen', new Date(d0.getTime() + min(31))) + '.json'), 'die älteste Suppen-Kopie bleibt (sie gehört zu einem anderen Buch als die neuen)');
  assert.ok(!k.includes(kopieName('Kuchen', new Date(d0.getTime() + min(431))) + '.json'), 'die älteste Kuchen-Kopie ist weg');
  assert.equal(kopieBuch('Kuchen (kopie) 2026-12-08 10-15 (2).json'), 'kuchen');
  assert.deepEqual(kopienWeg([{ name: 'A (kopie) 2026-12-08 10-15.json', datum: 1 }, { name: 'B (kopie) 2026-12-08 10-16.json', datum: 2 }], 1), []);
});

test('Neues Buch: Name bereinigt; gibt es ihn schon, wird nichts geschrieben (fragen statt anhängen)', async () => {
  const n = gestellt(), t = tresorOrdner({ titel: 'Mein Rezeptbuch', nativ: n });
  assert.equal((await t.buchNeu('Brot: „Sauerteig“?', 'a')).name, 'Brot „Sauerteig“');
  const r = await t.buchNeu('brot „sauerteig“', 'b');
  assert.equal(r.art, 'da'); assert.equal(n.dateien.get(`${B}/Brot „Sauerteig“.json`).text, 'a', 'nicht überschrieben');
  assert.deepEqual(inOrdner(n, B), ['Brot „Sauerteig“.json']);
  assert.deepEqual((await t.bibliothekListe()).map((x) => x.name), ['Brot „Sauerteig“']);
});

test('Folge: gezogen bleibt gezogen (die App speichert sie), neue Bücher hinten nach Namen', () => {
  const b = [{ name: 'Brot' }, { name: 'Suppen' }, { name: 'Torten' }, { name: 'Aufläufe' }];
  let folge = folgeOrdnen(b, []).map((x) => x.name);
  assert.deepEqual(folge, ['Aufläufe', 'Brot', 'Suppen', 'Torten']);
  folge = folgeVerschieben(folge, 'Aufläufe', 'Torten', true);
  assert.deepEqual(folge, ['Brot', 'Suppen', 'Torten', 'Aufläufe'], 'weniger gebraucht nach unten');
  const neustart = JSON.parse(JSON.stringify({ folge }));   /* wie im Gerätespeicher */
  assert.deepEqual(folgeOrdnen([...b, { name: 'Getränke' }, { name: 'Antipasti' }], neustart.folge).map((x) => x.name), ['Brot', 'Suppen', 'Torten', 'Aufläufe', 'Antipasti', 'Getränke']);
  assert.deepEqual(folgeVerschieben(folge, 'Torten', 'Brot'), ['Torten', 'Brot', 'Suppen', 'Aufläufe']);
});

test('Wechseln speichert erst das offene Buch und liest dann das andere', async () => {
  const n = gestellt(), t = tresorOrdner({ titel: 'Mein Rezeptbuch', nativ: n }), d0 = new Date(2026, 11, 8, 10);
  const mA = (await t.buchNeu('A', 'a-alt')).merker; await t.buchNeu('B', 'b');
  const ruf = []; const s0 = n.schreibe, l0 = n.lies; n.schreibe = async (p, x) => { ruf.push('schreibe ' + p); return s0(p, x); }; n.lies = async (p) => { ruf.push('lies ' + p); return l0(p); };
  const r = await t.buchWechseln('A', 'a-neu', mA, 'B', d0);
  assert.equal(r.text, 'b'); assert.equal(r.merker.name, 'B'); assert.equal(r.merker.kopie, 0, 'frisch geöffnet: die nächste Änderung bekommt ihre Kopie');
  assert.equal(n.dateien.get(`${B}/A.json`).text, 'a-neu', 'das offene Buch ist gespeichert');
  assert.ok(ruf.indexOf(`schreibe ${B}/A.json`) >= 0 && ruf.indexOf(`schreibe ${B}/A.json`) < ruf.indexOf(`lies ${B}/B.json`), 'erst speichern, dann laden: ' + ruf.join(' · '));
  assert.equal((await t.buchWechseln(null, '', null, 'A', d0)).text, 'a-neu', 'ohne offenes Buch nur laden');
});

test('Dazunehmen verliert nichts: die Rezepte beider Bücher, Doppel einmal', () => {
  const r = (uid, name) => ({ uid, name, ings: [{ n: 'Mehl', q: '100', u: 'g' }], steps: ['Rühren ' + name] });
  const a = { ...leererZustand(), rezepte: [r('a1', 'Apfelkuchen'), r('a2', 'Brot')] };
  const b = lies(JSON.stringify(schreibe({ ...leererZustand(), rezepte: [r('b1', 'Zitronentarte'), r('a2', 'Brot'), r('b3', 'Muffins')] })));
  const m = fuehreZusammen(a, b);
  const namen = m.zustand.rezepte.map((x) => x.name).sort();
  assert.deepEqual(namen, ['Apfelkuchen', 'Brot', 'Muffins', 'Zitronentarte']);
  assert.equal(m.neu, 2); assert.equal(m.doppelt, 1);
});

test('Nur der Zeitstempel anders: keine Änderung, nichts geschrieben, keine Kopie', async () => {
  const n = gestellt(), t = tresorOrdner({ titel: 'Mein Rezeptbuch', nativ: n }), z = { ...leererZustand(), rezepte: [{ uid: 'a', name: 'Suppe', ings: [], steps: ['x'] }] };
  const text = (d) => JSON.stringify(schreibe(z, { jetzt: d }));
  const m = (await t.buchNeu('Suppen', text(new Date(2026, 0, 1)))).merker;
  const r = await t.buchSpeichern('Suppen', text(new Date(2026, 5, 1)), m, new Date(2026, 5, 1));
  assert.equal(r.art, 'unveraendert'); assert.equal(inOrdner(n, S).length, 0);
  assert.notEqual(await inhaltPruef(text(new Date(2026, 0, 1))), await inhaltPruef(JSON.stringify(schreibe({ ...z, rezepte: [] }))));
});

/* ---------- Paket H (Klaus 08.12.2026: „Mix Rezepte mit Getränken“ ließ sich nicht umbenennen) ---------- */
function mitVerschieben() {
  const n = gestellt();
  /* wie die Türen: das Ziel darf nicht schon da sein (Windows und Android lehnen ab; der Browser würde überschreiben – darum prüft der Kern vorher) */
  n.verschiebe = async (von, nach) => { if (!n.dateien.has(von) || n.dateien.has(nach)) return false; n.dateien.set(nach, n.dateien.get(von)); n.dateien.delete(von); return true; };
  return n;
}
test('Umbenennen: genau eine Datei mit dem neuen Namen, die alte ist weg, der Inhalt gleich, Kopien unter dem alten Namen bleiben', async () => {
  const n = mitVerschieben(), t = tresorOrdner({ titel: 'Mein Rezeptbuch', nativ: n }), d0 = new Date(2026, 11, 8, 10, 0);
  let m = (await t.buchNeu('Mix Rezepte mit Getränken', 'v1')).merker;
  const k = (await t.buchSpeichern('Mix Rezepte mit Getränken', 'v2', m, d0)).kopie; assert.ok(k);
  const r = await t.buchUmbenennen('Mix Rezepte mit Getränken', 'Getränke: Sommer/Winter');
  assert.deepEqual(r, { art: 'umbenannt', alt: 'Mix Rezepte mit Getränken', name: 'Getränke Sommer Winter' }, 'Name bereinigt wie bei buchNeu');
  assert.deepEqual(inOrdner(n, B), ['Getränke Sommer Winter.json'], 'genau eine Datei, die alte ist weg');
  assert.equal(n.dateien.get(`${B}/Getränke Sommer Winter.json`).text, 'v2', 'Inhalt gleich');
  assert.ok(n.dateien.has(`${S}/${k}`), 'die Sicherheitskopie unter dem alten Namen bleibt');
  assert.deepEqual((await t.bibliothekListe()).map((x) => x.name), ['Getränke Sommer Winter']);
});
test('Umbenennen auf einen vergebenen Namen (auch nur anders geschrieben): nichts geändert, nichts überschrieben', async () => {
  const n = mitVerschieben(), t = tresorOrdner({ titel: 'Mein Rezeptbuch', nativ: n });
  await t.buchNeu('Suppen', 'a'); await t.buchNeu('Torten', 'b');
  const vorher = JSON.stringify([...n.dateien]);
  assert.deepEqual(await t.buchUmbenennen('Suppen', 'torten'), { art: 'da', name: 'torten' });
  assert.equal(JSON.stringify([...n.dateien]), vorher, 'kein Byte geändert');
  assert.deepEqual(await t.buchUmbenennen('Suppen', ' Suppen '), { art: 'gleich', name: 'Suppen' });
  await assert.rejects(() => t.buchUmbenennen('Gibtsnicht', 'X'), /nicht mehr da/);
});
test('Umbenennen nur in Groß/Klein: über einen Zwischennamen, am Ende genau eine Datei', async () => {
  const n = mitVerschieben(), t = tresorOrdner({ titel: 'Mein Rezeptbuch', nativ: n });
  /* ein Dateisystem ohne Groß/Klein (Windows, Android-Speicher): „suppen.json“ und „Suppen.json“ sind dieselbe Datei */
  n.verschiebe = async (von, nach) => { const k = (p) => [...n.dateien.keys()].find((x) => x.toLowerCase() === p.toLowerCase()); if (!k(von) || k(nach)) return false; const d = n.dateien.get(k(von)); n.dateien.delete(k(von)); n.dateien.set(nach, d); return true; };
  await t.buchNeu('suppen', 'a');
  assert.equal((await t.buchUmbenennen('suppen', 'Suppen')).art, 'umbenannt');
  assert.deepEqual(inOrdner(n, B), ['Suppen.json']);
});
test('Eine Tür ohne verschiebe: „kann-nicht“, nichts geändert', async () => {
  const n = gestellt(), t = tresorOrdner({ titel: 'Mein Rezeptbuch', nativ: n });
  await t.buchNeu('Suppen', 'a');
  assert.deepEqual(await t.buchUmbenennen('Suppen', 'Eintöpfe'), { art: 'kann-nicht' });
  assert.deepEqual(inOrdner(n, B), ['Suppen.json']);
});
test('folgeUmbenennen: der neue Name steht an der Stelle des alten', async () => {
  const { folgeUmbenennen } = await import('../kern/oberflaeche/tresorordner.mjs');
  assert.deepEqual(folgeUmbenennen(['A', 'Mix', 'C'], 'mix', 'Getränke'), ['A', 'Getränke', 'C']);
  assert.deepEqual(folgeUmbenennen(undefined, 'Mix', 'X'), []);
});

test('In der Bibliothek erscheinen NUR Bücher, nie Sicherheitskopien (Klaus 21.12.2026)', async () => {
  const n = gestellt(), t = tresorOrdner({ titel: 'Mein Rezeptbuch', nativ: n }), d0 = new Date(2026, 11, 8, 8, 0);
  let m = (await t.buchNeu('Suppen', 'a')).merker; m = (await t.buchSpeichern('Suppen', 'b', m, d0)).merker;
  n.dateien.set(`${B}/${kopieName('Suppen', d0)}.json`, { text: 'x', datum: 1 });   /* von Hand in Bibliothek/ gelegt */
  n.dateien.set(`${B}/Mein Rezeptbuch 2026-12-01 08-00 (auto).json`, { text: 'x', datum: 1 });
  const l = await t.bibliothekListe();
  assert.deepEqual(l.map((x) => x.name), ['Suppen']);
  assert.ok(l.every((x) => !/json/i.test(x.name)), 'kein „json“ im Namen');
});
