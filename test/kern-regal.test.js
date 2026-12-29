// Gemeinsame Bücher auf dem Server (Klaus 29.12.2026): mehrere gestellte Freunde über den echten Briefkasten aus Datei-Post. Alles erfunden, kein echtes Gerät.
import test from 'node:test';
import assert from 'node:assert/strict';
import { briefkastenStarten } from '../tests/briefkasten/server.mjs';
import { regal, einladungLesen } from '../kern/abgleich/regal.mjs';
import { zugangLesen, serverForm } from '../kern/abgleich/briefkasten.mjs';
import { normalisiere } from '../kern/modell/rezept.mjs';
import { leererZustand } from '../kern/modell/zustand.mjs';
import { leereKategorien } from '../kern/modell/kategorien.mjs';

const ZUGANG = '7K4M-P2QX-9TRB', kopie = (x) => (x == null ? x : structuredClone(x));
const bild = (n) => 'data:image/webp;base64,' + Buffer.from(Array.from({ length: 3000 }, (_, i) => (i * n + n) % 256)).toString('base64');
const R = (uid, name, ings = [['1', 'kg', 'Mehl']], mehr = {}) => normalisiere({ uid, name, ings: ings.map(([amt, unit, n]) => ({ amt, unit, name: n })), steps: ['Alles mischen.'], servings: 4, cat: 'suppe', modified: '2026-12-01T10:00:00.000Z', ...mehr });
let S; test.before(async () => { S = await briefkastenStarten({ herkunft: 'http://probe', zugang: ZUGANG, mehr: { BRIEFKASTEN_FAECHER: '200' } }); }); test.after(() => S.zu());
const leer = (rezepte = [], mehr = {}) => ({ ...leererZustand(), kategorien: leereKategorien(), plan: {}, planPortionen: {}, notizen: [], rezepte, ...mehr });

/** Ein Gerät mit Bibliothek: `buecher` sind die Dateien, `Z` das offene Buch. */
function geraet(name, buch = '', rezepte = [], mehr) {
  const lager = new Map(), g = { name, lager, buch, Z: leer(rezepte, mehr), buecher: {}, gesetzt: [] };
  const speicher = { hol: async (k) => kopie(lager.get(k)) ?? null, setz: async (k, w) => void lager.set(k, kopie(w)), weg: async (k) => void lager.delete(k) };
  g.neu = () => { g.x = regal({ lager: speicher, zustand: () => g.Z, setze: (z, i) => { g.Z = z; g.gesetzt.push(i); }, schreibe: async (d) => { const z = kopie(g.Z), e = kopie(d); if (g.absturz) throw new Error('Absturz'); lager.set('alles', z); for (const [k, w] of Object.entries(e)) lager.set(k, w); }, buchName: () => g.buch, kopieName: (n, von) => `${n} (${von || 'andere'})`, adresse: 'https://probe.test/app/', server: S.adresse, sperre: name + Math.random() }); };
  g.neu(); g.rez = (uid) => g.Z.rezepte.find((r) => r.uid === uid); g.namen = () => g.Z.rezepte.map((r) => r.name).sort();
  g.oeffne = (n, z) => { g.buecher[g.buch] = kopie(g.Z); g.buch = n; g.Z = kopie(z || g.buecher[n] || leer()); };
  g.aendere = (uid, f, zeit = new Date().toISOString()) => { g.Z = { ...g.Z, rezepte: g.Z.rezepte.map((r) => (r.uid === uid ? { ...r, ...f, modified: zeit } : r)) }; };
  g.dazu = (...r) => { g.Z = { ...g.Z, rezepte: [...g.Z.rezepte, ...r] }; }; g.weg = (...u) => { g.Z = { ...g.Z, rezepte: g.Z.rezepte.filter((r) => !u.includes(r.uid)) }; };
  g.auf = (hinaus = true) => g.x.aktualisieren(hinaus); return g;
}
/** a hat ein Buch auf dem Server, die anderen holen es herein. */
async function kreis(rezepte, ...freunde) {
  const a = geraet('Anna', 'Backen', rezepte); await a.x.anlegen(ZUGANG, 'Unsere Bücher', 'Anna'); await a.x.hinauf(); const link = await a.x.einladung(), aus = [a];
  for (const n of freunde) { const f = geraet(n, 'Eigenes'); await f.x.beitreten(`Schau mal: ${link} Gruß`, n); const l = await f.x.buecher(); f.oeffne('Backen'); await f.x.herein(l[0].id); aus.push(f); } return aus;
}

test('Regal anlegen, Freund einladen, Buch hereinholen: alles da, der Server liest nichts, Persönliches bleibt daheim', async () => {
  const a = geraet('Anna', 'Backen', [R('r-1', 'Muttertorte', [['3', '', 'Eier']], { img: bild(3), rating: { stars: 5, comment: 'meine beste', imps: [] }, kosten: { verlauf: [{ x: 1 }] } })], { notizen: [{ id: 'n1', art: 'text', titel: 'Geheimes', text: 'nur ich', fotos: [] }], plan: { '2026-12-30': ['r-1'] } });
  await a.x.anlegen(`Hallo, hier: ${S.adresse}/#einladung=${ZUGANG}`, 'Unsere Bücher', 'Anna'); const r = await a.x.hinauf(); assert.ok(r.hinaus >= 1); assert.equal(r.offen, false); assert.equal(a.Z.notizen.length, 1); assert.deepEqual(a.Z.plan, { '2026-12-30': ['r-1'] });
  const link = await a.x.einladung(); assert.match(link, /^https:\/\/probe\.test\/app\/#buecher=/); const b = geraet('Bert', 'Eigenes', [R('r-9', 'Berts Suppe')]); await b.x.beitreten(`Schau mal: ${link}`, 'Bert');
  const l = await b.x.buecher(); assert.deepEqual(l.map((x) => [x.name, x.anzahl, x.von, x.neu, x.hier]), [['Backen', 1, 'Anna', true, null]]); assert.equal(b.x.lage().titel, 'Unsere Bücher');
  b.oeffne('Backen'); const h = await b.x.herein(l[0].id); assert.deepEqual(h.neu, ['Muttertorte']); const t = b.rez('r-1'); assert.equal(t.img, bild(3)); assert.equal(t.rating.stars, 0); assert.equal(t.kosten, undefined); assert.equal(b.Z.notizen.length, 0); assert.deepEqual(b.Z.plan, {});
  assert.equal(a.rez('r-1').rating.stars, 5); assert.ok(!/Muttertorte|Unsere|Backen|webp/.test(S.bytes())); b.oeffne('Eigenes'); assert.deepEqual(b.namen(), ['Berts Suppe']); assert.equal(await b.auf(), null, 'das eigene Buch geht nie hinaus');
});
test('Jeder fügt ein Rezept hinzu: danach sind beide im Buch; hinaus geht es erst mit „Aktualisieren“', async () => {
  const [a, b] = await kreis([R('r-1', 'Brot')], 'Bert'); a.dazu(R('r-2', 'Kuchen')); b.dazu(R('r-3', 'Kekse'));
  assert.equal((await b.auf(false)).offen, true); assert.deepEqual((await a.auf()).neu, [], 'Halbfertiges bleibt bei einem selbst'); await b.auf(); assert.deepEqual(b.namen(), ['Brot', 'Kekse', 'Kuchen']);
  const l = await a.x.buecher(); assert.equal(l[0].neu, true); assert.equal(l[0].von, 'Bert'); assert.deepEqual((await a.auf()).neu, ['Kekse']); assert.deepEqual(a.namen(), b.namen()); assert.equal(a.x.lage().buecher[0].neu, false);
});
test('Gleichzeitig hinausgeschickt: beides kommt an', async () => { const [a, b, c] = await kreis([R('r-1', 'Brot')], 'Bert', 'Cora'); for (let i = 0; i < 12; i++) { a.dazu(R(`a-${i}`, `A${i}`)); b.dazu(R(`b-${i}`, `B${i}`)); c.dazu(R(`c-${i}`, `C${i}`)); } await Promise.all([a.auf(), b.auf(), c.auf()]); for (const g of [a, b, c]) { await g.auf(); assert.equal(g.Z.rezepte.length, 37); } });
test('Gekürzt von zehn auf eines: das gemeinsame Buch behält zehn, hier bleibt es gekürzt', async () => {
  const [a, b] = await kreis(Array.from({ length: 10 }, (_, i) => R(`r-${i}`, `Rezept ${i}`)), 'Bert'); b.weg(...Array.from({ length: 9 }, (_, i) => `r-${i}`)); const r = await b.auf(); assert.equal(r.versteckt, 9); assert.deepEqual(b.namen(), ['Rezept 9']); await a.auf(); assert.equal(a.Z.rezepte.length, 10); await b.auf(); assert.equal(b.Z.rezepte.length, 1);
  a.aendere('r-3', { ings: [{ amt: '2', unit: '', name: 'Eier' }] }); await a.auf(); await b.auf(); assert.equal(b.Z.rezepte.length, 1, 'auch geändert kommt es nicht zurück'); const e = await b.x.entfernt('Backen'); assert.equal(e.versteckt.length, 9);
  await b.x.zeigen(['r-3']); assert.deepEqual(b.namen(), ['Rezept 3', 'Rezept 9']); assert.equal(b.rez('r-3').ings[0].name, 'Eier'); await b.auf(); assert.equal(b.Z.rezepte.length, 2);
});
test('Für alle löschen geht nur ausdrücklich, und es lässt sich zurückholen', async () => {
  const [a, b] = await kreis([R('r-1', 'Brot'), R('r-2', 'Kuchen')], 'Bert'); a.weg('r-2'); await a.auf(); await b.auf(); assert.equal(b.Z.rezepte.length, 2); await a.x.fuerAlleWeg(['r-1', 'r-2']); assert.deepEqual(a.namen(), ['Brot'], 'nur was hier schon weg war'); assert.deepEqual((await b.auf()).weg, ['Kuchen']); assert.deepEqual(b.namen(), ['Brot']);
  assert.equal((await b.x.entfernt('Backen')).korb[0].name, 'Kuchen'); await b.x.ausDemKorb('r-2'); await b.auf(); await a.auf(); assert.deepEqual(a.namen(), ['Brot', 'Kuchen']);
});
test('Zwei ändern dasselbe Rezept: beide Fassungen bleiben, bei allen gleich', async () => {
  const [a, b] = await kreis([R('r-1', 'Brot')], 'Bert'); a.aendere('r-1', { name: 'Brot dunkel' }); b.aendere('r-1', { steps: [{ id: 1, txt: 'Lange kneten.' }] }); await a.auf(); const r = await b.auf(); assert.equal(r.kopien.length, 1); await a.auf(); assert.equal(a.Z.rezepte.length, 2); assert.deepEqual(a.namen(), b.namen()); assert.ok(a.Z.rezepte.some((x) => x.steps[0].txt === 'Lange kneten.') && a.Z.rezepte.some((x) => x.name.startsWith('Brot dunkel')));
  const c = await b.auf(); assert.equal(c.hinaus, 0); assert.equal((await a.auf()).hinaus, 0, 'danach ist Ruhe');
});
test('Eine alte Sicherung des Buchs überschreibt das gemeinsame nicht', async () => {
  const [a, b] = await kreis([R('r-1', 'Brot'), R('r-2', 'Kuchen')], 'Bert'), alt = kopie(b.Z); a.aendere('r-1', { name: 'Brot, viel besser' }); a.dazu(R('r-3', 'Kekse')); await a.auf(); await b.auf(); assert.ok(b.rez('r-1').name.includes('besser'));
  b.Z = alt; await b.auf(); await a.auf(); assert.ok(a.namen().some((n) => n.startsWith('Brot, viel besser')), a.namen().join()); assert.equal(a.Z.rezepte.filter((r) => r.uid === 'r-3').length, 1); assert.deepEqual((await b.x.entfernt('Backen')).versteckt.map((x) => x.name), ['Kekse']);
});
test('Umbenannt ist es ein eigenes Buch und überschreibt das alte nicht', async () => { const [a, b] = await kreis([R('r-1', 'Brot')], 'Bert'); await b.x.loesen('Backen'); b.buch = 'Berts Backen'; b.dazu(R('r-2', 'Nur für mich')); assert.equal(await b.auf(), null); await a.auf(); assert.deepEqual(a.namen(), ['Brot']); assert.equal((await b.x.buecher())[0].hier, null, 'das gemeinsame lässt sich noch einmal holen'); });
test('Anderes Buch geöffnet, während der Server antwortet: nichts mischt sich', async () => {
  const [a, b] = await kreis([R('r-1', 'Brot')], 'Bert'); a.dazu(R('r-2', 'Kuchen')); await a.auf(); const lauf = b.auf(); await new Promise((r) => setTimeout(r, 2)); b.oeffne('Eigenes', leer([R('r-9', 'Berts Suppe')])); const r = await lauf; assert.deepEqual(b.namen(), ['Berts Suppe'], JSON.stringify(r)); b.oeffne('Backen'); await b.auf(); assert.deepEqual(b.namen(), ['Brot', 'Kuchen']); await a.auf(); assert.deepEqual(a.namen(), ['Brot', 'Kuchen']);
});
test('Gescheitertes Speichern und Neustart: nichts gilt als weggenommen', async () => { const [a, b] = await kreis([R('r-1', 'Brot')], 'Bert'); a.dazu(R('r-2', 'Kuchen')); await a.auf(); b.absturz = true; await assert.rejects(b.auf()); b.absturz = false; b.Z = kopie(b.lager.get('alles')); b.neu(); const r = await b.auf(); assert.equal(r.versteckt, 0); assert.deepEqual(b.namen(), ['Brot', 'Kuchen']); });
test('Vom Server genommen: jeder behält sein Buch, die Verbindung endet', async () => { const [a, b] = await kreis([R('r-1', 'Brot')], 'Bert'), id = a.x.lage().buecher[0].id; await a.x.vomServer(id); assert.deepEqual(await b.x.buecher(), []); const r = await b.auf(); assert.equal(r.entfernt, true); assert.deepEqual(b.namen(), ['Brot']); assert.equal(b.x.verbunden('Backen'), false); });
test('Beenden: nur wer es angelegt hat, beendet für alle', async () => { const [a, b] = await kreis([R('r-1', 'Brot')], 'Bert'); await assert.rejects(b.x.beenden(true), (e) => e.art === 'besitz'); assert.equal((await a.auf()).hinaus, 0); await a.x.beenden(true); assert.equal(a.x.an(), false); assert.deepEqual(a.namen(), ['Brot']); await assert.rejects(b.auf(), (e) => e.art === 'beendet'); assert.deepEqual(b.namen(), ['Brot']); await b.x.beenden(false); assert.equal(b.x.an(), false); });
test('Ordner und Bilder: weggenommen nur hier, ein neues Bild kommt bei allen an', async () => { const [a, b] = await kreis([R('r-1', 'Brot')], 'Bert'); a.Z = { ...a.Z, ordner: [{ id: 'o1', name: 'Fest' }] }; a.aendere('r-1', { img: bild(7), folder: 'o1' }); await a.auf(); await b.auf(); assert.equal(b.rez('r-1').img, bild(7)); assert.deepEqual(b.Z.ordner.map((o) => o.name), ['Fest']); b.Z = { ...b.Z, ordner: [] }; await b.auf(); await a.auf(); assert.equal(a.Z.ordner.length, 1); assert.equal(b.Z.ordner.length, 0); });
test('Ein Server, der Bücher nicht behalten kann, wird abgelehnt', async () => { const alt = await briefkastenStarten({ herkunft: 'http://probe', zugang: ZUGANG }), echt = globalThis.fetch; globalThis.fetch = (u, o) => (String(u).endsWith('/faecher') ? echt(u, { ...o, body: JSON.stringify({ ...JSON.parse(o.body), bleibt: undefined }) }) : echt(u, o)); try { const a = geraet('Anna', 'B'); await assert.rejects(a.x.anlegen(ZUGANG, 'T', 'Anna', alt.adresse), (e) => e.art === 'altserver'); assert.equal(a.x.an(), false); } finally { globalThis.fetch = echt; alt.zu(); } });
test('Einladung und Adresse lesen', () => { assert.deepEqual(zugangLesen('hier https://mein.server.test/#einladung=7K4M-P2QX-9TRB bitte'), { code: '7K4MP2QX9TRB', server: 'https://mein.server.test' }); assert.deepEqual(zugangLesen('7k4m p2qx 9trb'), { code: '7K4MP2QX9TRB', server: null }); assert.equal(zugangLesen('nichts'), null); assert.equal(serverForm('mein.server.test/pfad'), 'https://mein.server.test'); for (const x of ['http://mein.server.test', 'javascript:alert(1)', 'ftp://a.b', 'https://u:p@a.b', 'kurz', '']) assert.equal(serverForm(x), null, x); assert.equal(einladungLesen('#buecher=abc'), null); assert.equal(einladungLesen('x'), null); });
