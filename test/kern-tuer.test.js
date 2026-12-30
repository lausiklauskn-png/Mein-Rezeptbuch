// Vier Ziffern und ein Code (Klaus 30.12.2026): Abgleich eigener Geräte und gemeinsame Bibliothek ohne Einladung, Adresse und langen Link. Über den echten Briefkasten samt Freischaltcode aus Datei-Post (tests/briefkasten/). Alles erfunden, kein echtes Gerät.
import test from 'node:test';
import assert from 'node:assert/strict';
import { briefkastenStarten } from '../tests/briefkasten/server.mjs';
import { abgleich } from '../kern/abgleich/abgleich.mjs';
import { regal } from '../kern/abgleich/regal.mjs';
import { netz, bund, unhex, beitreten } from '../kern/abgleich/briefkasten.mjs';
import { codeNeu, codeLesen, codeMuss, codeZeigen } from '../kern/abgleich/tuer.mjs';
import { normalisiere } from '../kern/modell/rezept.mjs';
import { leererZustand } from '../kern/modell/zustand.mjs';
import { leereKategorien } from '../kern/modell/kategorien.mjs';

const ZUGANG = '7K4M-P2QX-9TRB', ZIFFERN = '4827', kopie = (x) => (x == null ? x : structuredClone(x)), art = (a) => (e) => e.art === a, TAG = 86400000;
const R = (uid, name) => normalisiere({ uid, name, ings: [{ amt: '1', unit: 'kg', name: 'Mehl' }], steps: ['Alles mischen.'], servings: 4, cat: 'suppe', modified: '2026-12-01T10:00:00.000Z' });
let S; const neuerServer = async (mehr) => { S?.zu(); S = await briefkastenStarten({ herkunft: 'http://probe', zugang: ZUGANG, mehr }); }; test.beforeEach(() => neuerServer()); test.after(() => S.zu());
function geraet(name, rezepte = [], buch = '') {
  const lager = new Map(), g = { name, lager, buch, siegel: {}, Z: { ...leererZustand(), kategorien: leereKategorien(), plan: {}, planPortionen: {}, notizen: [], einkauf: { posten: [], haken: {}, eigene: [], laeden: { Supermarkt: [] }, laden: 'Supermarkt', zuLaden: {}, zuGruppe: {}, reihen: {} }, rezepte } };
  const speicher = { hol: async (k) => kopie(lager.get(k)) ?? null, setz: async (k, w) => void lager.set(k, kopie(w)), weg: async (k) => void lager.delete(k) }, app = { lager: speicher, zustand: () => g.Z, setze: (z) => { g.Z = z; }, siegel: g.siegel, buchName: () => g.buch, kopieName: (n, von) => `${n} (${von || 'andere'})`, gemeldet() {}, schreibe: async (d) => { for (const [k, w] of Object.entries(kopie(d))) lager.set(k, w); }, server: S.adresse, sperre: name + Math.random(), takt: 5, teilTage: 15, adresse: 'https://probe.test/app/' };
  g.neu = () => { g.x = abgleich(app); g.r = regal(app); }; g.neu(); g.namen = () => g.Z.rezepte.map((r) => r.name).sort(); g.ab = async () => { const l = await g.x.jetzt(); await g.x.bilder(); return l; }; return g;
}
/** Klaus: mit einer Einladung angelegt, dann die Ziffern vergeben */
async function besitzer(rezepte) { const a = geraet('Tablet', rezepte); await a.x.beginnen(ZUGANG, 'Tablet'); await a.x.freiSetzen(ZIFFERN); return a; }
const spaeter = async (tage, tun) => { const e = Date.now; Date.now = () => e() + tage * TAG; try { return await tun(); } finally { Date.now = e; } };

test('Codes: zwei Sorten, vertippt fällt auf, verwechseln geht nicht', async () => {
  for (const sorte of ['geraete', 'buecher']) { const c = await codeNeu(sorte), z = codeZeigen(c); assert.match(z, /^([2-9a-z]{4}-){3}[2-9a-z]{4}$/); assert.equal(await codeLesen(` ${z.toUpperCase()} `, sorte), c); }
  const g = await codeNeu('geraete'), b = await codeNeu('buecher'); await assert.rejects(codeMuss(b, 'geraete'), art('code_buecher')); await assert.rejects(codeMuss(g, 'buecher'), art('code_geraete')); let durch = 0;
  for (let i = 0; i < 16; i++) { const v = g.slice(0, i) + (g[i] === '7' ? '8' : '7') + g.slice(i + 1); if (await codeLesen(v, 'geraete')) durch++; } assert.ok(durch <= 1, 'ein falsches Zeichen fällt auf'); for (const x of ['', 'abc', 'Apfelbaum-2026-xx', '7K4M-P2QX-9TRB']) await assert.rejects(codeMuss(x, 'geraete'), art('vertippt'));
});
test('Ziffern: erst vergeben, zu leichte nicht, nur der Besitzer ändert sie', async () => {
  const f = geraet('Freund'); await assert.rejects(f.x.freischalten(ZIFFERN), art('kein_freischaltcode')); await assert.rejects(f.x.neuNachZiffern('x'), art('pass')); const a = geraet('Tablet'); await a.x.beginnen(ZUGANG, 'Tablet'); assert.deepEqual(await a.x.freiLage(), { gesetzt: false, darf: true }); await assert.rejects(a.x.freiSetzen('1234'), art('leicht')); await a.x.freiSetzen(ZIFFERN);
  await assert.rejects(f.x.freischalten('9130'), art('freiziffern')); await f.x.freischalten(ZIFFERN); await f.x.neuNachZiffern('Freund'); assert.deepEqual(await f.x.freiLage(), { gesetzt: true, darf: false }); await assert.rejects(f.x.freiSetzen('5071'), art('besitzer'));
  assert.equal(S.codes.length, 2, 'der Freund hat einen eigenen Zugang, nur einen für beide Fächer'); await a.x.freiSetzen('5071'); await assert.rejects(geraet('Spät').x.freischalten(ZIFFERN), art('freiziffern')); assert.equal((await f.ab()).buch.fehler, '', 'wer verbunden ist, bleibt es');
});
test('Eigene Geräte: Ziffern, Code, fertig; ein Freund mit denselben Ziffern sieht nichts davon', async () => {
  const a = await besitzer([R('r-1', 'Kürbissuppe Muster')]), b = geraet('Handy', [R('r-2', 'Apfelkuchen Muster')]), f = geraet('Freund', [R('r-9', 'Sushi vom Freund')]), c = await a.x.geraeteCode(); assert.equal(await a.x.geraeteCode(), c, 'noch einmal gefragt: derselbe');
  const n = S.log.length; await assert.rejects(b.x.mitCode(c.slice(0, -1) + (c.endsWith('2') ? '3' : '2'), 'Handy'), art('vertippt')); assert.equal(S.log.length, n, 'vertippt: der Server wird nicht gefragt'); await assert.rejects(b.x.mitCode(await codeNeu('geraete'), 'Handy'), art('keintuer')); assert.equal(b.x.an(), false);
  await b.x.mitCode(c, 'Handy'); await a.ab(); await b.ab(); assert.deepEqual(a.namen(), ['Apfelkuchen Muster', 'Kürbissuppe Muster']); assert.deepEqual(b.namen(), a.namen(), 'beide haben alles, nichts ging verloren'); assert.equal(await b.x.geraeteCode(), c, 'auch das zweite Gerät zeigt denselben Code');
  await f.x.freischalten(ZIFFERN); await f.x.neuNachZiffern('Freund'); await f.ab(); await a.ab(); assert.deepEqual(f.namen(), ['Sushi vom Freund']); assert.ok(!a.namen().includes('Sushi vom Freund')); const roh = S.bytes() + JSON.stringify(S.log); assert.ok(!/Muster|Sushi/.test(roh) && !roh.includes(c) && !roh.includes(c.replace(/-/g, '')), 'der Server liest nichts, auch den Code nicht');
});
test('Zwei Wochen Ruhe: danach geht der Code wieder, sobald das erste Gerät da war; beendet ist beendet', async () => {
  const a = await besitzer([R('r-1', 'Suppe')]), c = await a.x.geraeteCode(); S.verfallen(); await assert.rejects(geraet('Handy').x.mitCode(c, 'Handy'), art('tuerleer')); await spaeter(3, () => a.ab()); const b = geraet('Handy'); await b.x.mitCode(c, 'Handy'); await a.ab(); await b.ab(); assert.deepEqual(b.namen(), ['Suppe']);
  await a.x.beenden(true); assert.equal(a.lager.get('abgleich:code'), undefined); await assert.rejects(geraet('Drittes').x.mitCode(c, 'x'), art('keintuer'));
});
test('Wer nur die Einkaufsliste hat, bekommt den Code nie', async () => {
  const a = await besitzer([R('r-1', 'Suppe')]), g = geraet('Gast'); let nr; const da = new Promise((r) => { nr = r; }), p = a.x.einladen('liste', (n) => nr(n), async () => true); await g.x.beitreten(await da, 'Gast', async () => true); await p; await assert.rejects(g.x.geraeteCode(), art('aus')); await assert.rejects(g.x.freiLage(), art('besitzer')); await assert.rejects(g.x.freiSetzen('5071'), art('besitzer')); assert.deepEqual(g.namen(), []);
});
test('Gemeinsame Bibliothek: ein Freund kommt mit Ziffern und Code dazu, der Link gilt weiter', async () => {
  await besitzer(); const a = geraet('Anna', [R('r-1', 'Muttertorte')], 'Backen'), b = geraet('Bert'), d = geraet('Dora'); await a.r.anlegen(ZUGANG, 'Unsere Rezepte', 'Anna'); await a.r.hinauf(); const c = await a.r.code(); assert.equal(await a.r.code(), c); await assert.rejects(b.r.freischalten('9130'), art('freiziffern')); await b.r.freischalten(ZIFFERN); assert.equal(await b.r.laden(), false, 'die Ziffern allein öffnen nichts');
  await assert.rejects(b.r.mitCode(await codeNeu('geraete'), 'Bert'), art('code_geraete')); await assert.rejects(b.x.mitCode(c, 'Bert'), art('code_buecher')); await b.r.mitCode(c, 'Bert'); const l = b.r.lage(); assert.equal(l.titel, 'Unsere Rezepte'); assert.deepEqual(l.buecher.map((x) => x.name), ['Backen']); assert.equal(l.mein, false); b.buch = 'Backen'; await b.r.herein(l.buecher[0].id); assert.deepEqual(b.namen(), ['Muttertorte']);
  await assert.rejects(b.r.freiLage(), art('besitzer'), 'ein Freund vergibt keine Ziffern'); await assert.rejects(b.r.freiSetzen('5071'), art('besitzer')); await geraet('Probe').r.freischalten(ZIFFERN);
  await d.r.beitreten(await a.r.einladung(), 'Dora'); assert.equal(d.r.lage().titel, 'Unsere Rezepte'); await assert.rejects(b.r.mitCode(await (async () => { const z = geraet('Zoe'); await z.r.anlegen(ZUGANG, 'Andere', 'Zoe'); return z.r.code(); })(), 'Bert'), art('schonda')); const roh = S.bytes() + JSON.stringify(S.log); assert.ok(!/Muttertorte|Unsere Rezepte/.test(roh) && !roh.includes(c.replace(/-/g, '')));
});
test('Gemeinsame Bibliothek: die Tür verfällt, die Bücher nicht; wer nachsieht, legt sie neu hin', async () => {
  await besitzer(); const a = geraet('Anna', [R('r-1', 'Muttertorte')], 'Backen'); await a.r.anlegen(ZUGANG, 'Unsere Rezepte', 'Anna'); await a.r.hinauf(); const c = await a.r.code(); S.tuerenLeeren(); const b = geraet('Bert'); await assert.rejects(b.r.mitCode(c, 'Bert'), art('tuerleer')); assert.equal(await b.r.laden(), false); await spaeter(3, () => a.r.buecher()); await b.r.mitCode(c, 'Bert'); assert.deepEqual(b.r.lage().buecher.map((x) => x.name), ['Backen']);
});
test('Ziffern vergeben: das eigene zweite Gerät darf, ein Gast auch mit einer veränderten App nicht', async () => {
  const a = await besitzer([R('r-1', 'Suppe')]), b = geraet('Handy'); await b.x.mitCode(await a.x.geraeteCode(), 'Handy'); assert.equal((await b.x.freiLage()).darf, true, 'eigenes Gerät'); await b.x.freiSetzen('5071');
  let nr; const da = new Promise((r) => { nr = r; }), p = a.x.einladen('liste', (n) => nr(n), async () => true); const N = netz(S.adresse), paket = await beitreten(N, await da, { frage: async () => true, v: {}, takt: 5 }); await p; assert.deepEqual(Object.keys(paket).sort(), ['liste', 'v'], 'der Gast bekommt nur die Liste, nie das Geheimnis'); const f = await bund(unhex(paket.liste)); assert.deepEqual(await N.freiLage(f), { gesetzt: true, darf: false }); await assert.rejects(N.freiSetzen(f, '6183'), art('besitzer')); await assert.rejects(N.freiSetzen(f, '6183', 'ab'.repeat(32)), art('besitzer'));
  await geraet('Probe').x.freischalten('5071'); const alt = a.lager.get('abgleich:buch'); delete alt.besitz; a.neu(); await assert.rejects(a.x.freiLage(), art('zualt'), 'ein Abgleich von früher: gesagt'); await assert.rejects(a.x.freiSetzen('6183'), art('zualt'));
});
test('Wenig Platz nach den Ziffern: Bilder nehmen höchstens die Hälfte, Liste und Rezepte gehen immer', async () => {
  await neuerServer({ BRIEFKASTEN_ZIFFERN_MB: '1' }); await besitzer(); const bild = () => 'data:image/webp;base64,' + Buffer.from(Array.from({ length: 4 }, () => crypto.getRandomValues(new Uint8Array(25000))).flatMap((x) => [...x])).toString('base64');
  const f = geraet('Freund', Array.from({ length: 8 }, (_, i) => ({ ...R('f-' + i, 'Gericht ' + i), img: bild() }))); await f.x.freischalten(ZIFFERN); S.gelegt(true); await f.x.neuNachZiffern('Freund'); await f.x.bilder(); const l = await f.ab();
  assert.equal(l.buch.fehler, ''); assert.equal(l.liste.fehler, ''); assert.equal(f.x.lage().buch.bilder.voll, true, 'dass Bilder fehlen, wird gesagt'); const n = S.gelegt(); assert.ok(n > 400000 && n < 640000, 'fünf von acht Bildern: ' + n);
  const h = geraet('Handy'); await h.x.mitCode(await f.x.geraeteCode(), 'Handy'); await h.ab(); assert.equal(h.namen().length, 8); assert.equal(h.Z.rezepte.filter((r) => r.img).length, 5);
});
