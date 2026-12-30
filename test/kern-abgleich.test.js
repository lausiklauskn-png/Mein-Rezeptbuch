// Abgleich zwischen Geräten (Klaus 29.12.2026): mehrere gestellte Geräte über den echten Briefkasten aus Datei-Post (tests/briefkasten/). Alles erfunden, kein echtes Gerät.
import test from 'node:test';
import assert from 'node:assert/strict';
import { briefkastenStarten } from '../tests/briefkasten/server.mjs';
import { abgleich } from '../kern/abgleich/abgleich.mjs';
import { dazugekommen } from '../kern/abgleich/kueche.mjs';
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
import { netz, bund, codeForm, codeKennung, zufall as zufallBytes } from '../kern/abgleich/briefkasten.mjs';
import { mischen, merken, schlank, lebt, fest, nachtragen } from '../kern/abgleich/gleich.mjs';
import { normalisiere } from '../kern/modell/rezept.mjs';
import { leererZustand } from '../kern/modell/zustand.mjs';
import { leereKategorien } from '../kern/modell/kategorien.mjs';
import { postenWeg, ohneRaus, einkaufsliste, listeLoesen, listeBinden } from '../kern/modell/einkauf.mjs';

const ZUGANG = '7K4M-P2QX-9TRB';
const bild = (n) => 'data:image/webp;base64,' + Buffer.from(Array.from({ length: 3000 }, (_, i) => (i * n + n) % 256)).toString('base64');
const R = (uid, name, ings, mehr = {}) => normalisiere({ uid, name, ings: ings.map(([amt, unit, n]) => ({ amt, unit, name: n })), steps: ['Alles mischen.'], servings: 4, cat: 'suppe', created: 1700000000000, ...mehr });
let S; test.before(async () => { S = await briefkastenStarten({ herkunft: 'http://probe', zugang: ZUGANG, mehr: { BRIEFKASTEN_FAECHER: '200' } }); }); test.after(() => S.zu());
const kopie = (x) => (x == null ? x : structuredClone(x));

function geraet(name, rezepte = [], mehr = {}) {
  const lager = new Map(), g = { name, lager, buchName: '', meldungen: [], gesetzt: [], uhr: 0 };
  g.Z = { ...leererZustand(), kategorien: leereKategorien(), plan: {}, planPortionen: {}, notizen: [], einkauf: { posten: [], haken: {}, eigene: [], laeden: { Supermarkt: [] }, laden: 'Supermarkt', zuLaden: {}, zuGruppe: {}, reihen: {} }, rezepte, ...mehr };
  const speicher = { hol: async (k) => kopie(lager.get(k)) ?? null, setz: async (k, w) => { g.setz = (g.setz || 0) + 1; lager.set(k, kopie(w)); }, weg: async (k) => void lager.delete(k) };
  g.neu = () => { g.siegel = { ...(lager.get('alles')?.siegel || {}) }; g.app = { lager: speicher, zustand: () => g.Z, setze: (z, info) => { g.Z = z; g.gesetzt.push(info); }, siegel: g.siegel, buchName: () => g.buchName, kopieName: (n, von) => `${n} (${von || 'anderes Gerät'})`,
    schreibe: async (dazu) => { const st = kopie({ zustand: g.Z, siegel: g.siegel }), d = kopie(dazu); if (g.absturz) throw new Error('Absturz'); lager.set('alles', st); for (const [k, w] of Object.entries(d)) lager.set(k, w); }, gemeldet: (l) => g.meldungen.push(l), server: S.adresse, sperre: name + Math.random(), takt: 5 }; g.x = abgleich(g.app); };
  g.neu(); g.speichern = () => lager.set('alles', kopie({ zustand: g.Z, siegel: g.siegel }));
  g.tun = (f) => { g.Z = f(g.Z); g.x.geaendert(); }; g.ek = (f) => g.tun((z) => ({ ...z, einkauf: f(z.einkauf) })); g.ab = async (e) => { const l = await g.x.jetzt(e); await g.x.bilder(); return l; };
  g.rez = (uid) => g.Z.rezepte.find((r) => r.uid === uid); g.namen = () => g.Z.rezepte.map((r) => r.name).sort();
  g.zeilen = () => [...einkaufsliste(g.Z.einkauf.posten.map((p) => ({ rezept: g.rez(p.uid) || p.kurz, portionen: p.portionen }))).map((x) => `${x.name} ${x.menge}`.trim()), ...g.Z.einkauf.eigene.map((x) => x.text)].sort();
  return g;
}
async function verbinden(a, b, nur) { let nr, zahl; const da = new Promise((r) => { nr = r; }), z = []; const p = a.x.einladen(nur, (n) => nr(n), async (x) => { z.push(x); return true; }); const q = b.x.beitreten(await da, b.name, async (x) => { z.push(x); return true; }); await Promise.all([p, q]); assert.equal(z[0], z[1], 'beide zeigen dieselbe Prüfzahl'); }
const beide = async (...g) => { for (let i = 0; i < 2; i++) for (const x of g) await x.ab(); };
const sicht = (g) => fest({ r: g.Z.rezepte.map((r) => ({ u: r.uid, n: r.name, i: r.ings.map((z) => [z.amt, z.unit, z.name]), s: r.steps.map((x) => x.txt), b: r.img.slice(30, 40), c: r.cat, f: r.folder, st: r.rating.stars })).sort((a, b) => (a.u < b.u ? -1 : 1)), o: g.Z.ordner, p: g.Z.plan, k: g.Z.kategorien.namen, n: g.Z.notizen.map((n) => ({ ...n, fotos: n.fotos.map((f) => f.slice(30, 40)) })) });
const gleich = (a, b, was = 'beide gleich') => { if (sicht(a) !== sicht(b)) assert.fail(`${was}\n${sicht(a).slice(0, 900)}\n${sicht(b).slice(0, 900)}`); };
async function paar(ra = [], rb = [], ma, mb) { const a = geraet('Tablet', ra, ma), b = geraet('Handy', rb, mb); await a.x.beginnen(ZUGANG, 'Tablet'); await verbinden(a, b); await beide(a, b); return [a, b]; }

test('Verbinden: beide haben danach alles, Bilder kommen an, der Server liest nichts mit', async () => {
  const [a, b] = await paar([R('r-1', 'Kürbissuppe Muster', [['1', 'kg', 'Kürbis']], { img: bild(3) })], [R('r-2', 'Apfelkuchen Muster', [['3', '', 'Äpfel']])]);
  assert.deepEqual(a.namen(), ['Apfelkuchen Muster', 'Kürbissuppe Muster']); gleich(a, b, 'gleich'); assert.equal(b.rez('r-1').img, bild(3));
  assert.ok(!/Muster|Kürbis|webp/.test(S.bytes()), 'nichts lesbar auf dem Server'); assert.equal(b.x.lage().buch.geraete.length, 2);
  const vor = S.log.filter((x) => x.startsWith('PUT')).length; await beide(a, b); assert.equal(S.log.filter((x) => x.startsWith('PUT')).length, vor, 'ist nichts neu, wird nichts geschrieben');
});
test('Falscher Code, falsche Zahl', async () => { const a = geraet('Tablet'); await assert.rejects(a.x.beginnen('2222-2222-2222', 'x'), (e) => e.art === 'code'); await assert.rejects(a.x.beginnen('abc', 'x'), (e) => e.art === 'codeform'); await assert.rejects(a.x.beitreten('0000', 'x', async () => true), (e) => e.art === 'raum'); });
test('Einkaufsliste: zu Hause dazugesetzt, unterwegs da und als neu erkannt; abhaken gilt auf beiden', async () => {
  const [a, b] = await paar([R('r-1', 'Suppe', [['500', 'ml', 'Milch']]), R('r-2', 'Pudding', [['1', 'l', 'Milch'], ['2', '', 'Eier']])]);
  a.ek((e) => ({ ...e, posten: [{ uid: 'r-1', portionen: 4 }] })); await beide(a, b); assert.deepEqual(b.zeilen(), ['Milch 500 ml']);
  const blick = (g) => ({ posten: g.Z.einkauf.posten.map((p) => ({ name: g.rez(p.uid).name, portionen: p.portionen })), zeilen: [...einkaufsliste(g.Z.einkauf.posten.map((p) => ({ rezept: g.rez(p.uid), portionen: p.portionen }))), ...g.Z.einkauf.eigene.map((x) => ({ schluessel: 'eig:' + x.id, menge: '', aus: [] }))] }), vor = blick(b);
  a.ek((e) => ({ ...e, posten: [...e.posten, { uid: 'r-2', portionen: 4 }], eigene: [{ id: 'k1', text: 'Küchenrolle' }], zuLaden: { 'eig:k1': 'Drogerie' }, laeden: { ...e.laeden, Drogerie: [] } })); await beide(a, b);
  assert.deepEqual(dazugekommen(vor, blick(b)), { milch: 'mehr', eier: 'neu', 'eig:k1': 'neu' }); assert.equal(b.Z.einkauf.zuLaden['eig:k1'], 'Drogerie'); assert.deepEqual(Object.keys(b.Z.einkauf.laeden), ['Supermarkt', 'Drogerie']);
  b.ek((e) => ({ ...e, haken: { 'eig:k1': true } })); await beide(b, a); assert.deepEqual(a.Z.einkauf.haken, { 'eig:k1': true });
  a.ek((e) => ({ ...e, haken: {} })); await beide(a, b); assert.deepEqual(b.Z.einkauf.haken, {});
  b.ek((e) => ({ ...e, posten: [], eigene: [], haken: {} })); await beide(b, a); assert.deepEqual(a.zeilen(), [], 'geleert heißt überall geleert');
});
test('Einzelne Zutat von der Liste genommen: auch beim anderen weg, bei mehr Portionen bei beiden wieder da', async () => {
  const [a, b] = await paar([R('r-1', 'Suppe', [['500', 'ml', 'Milch'], ['2', '', 'Eier']])]), sicht = (g) => ohneRaus(g.Z.einkauf, einkaufsliste(g.Z.einkauf.posten.map((p) => ({ rezept: g.rez(p.uid), portionen: p.portionen })))).map((x) => x.name + ' ' + x.menge);
  a.ek((e) => ({ ...e, posten: [{ uid: 'r-1', portionen: 4 }] })); await beide(a, b); a.ek((e) => postenWeg(e, { schluessel: 'milch', menge: '500 ml' })); await beide(a, b); assert.deepEqual(sicht(b), ['Eier 2']); assert.deepEqual(sicht(a), ['Eier 2']);
  b.ek((e) => { const { raus, ...x } = e; return { ...x, raus: {} }; }); await beide(b, a); assert.deepEqual(sicht(a), ['Eier 2', 'Milch 500 ml'], 'zurückgeholt gilt auch dort');
  a.ek((e) => postenWeg(e, { schluessel: 'milch', menge: '500 ml' })); await beide(a, b); b.ek((e) => ({ ...e, posten: [{ uid: 'r-1', portionen: 8 }] })); await beide(b, a); for (const g of [a, b]) assert.deepEqual(sicht(g), ['Eier 4', 'Milch 1 l']);
});
test('Auf demselben Gerät an eine andere App: nur die Liste, ohne Ziffern; noch einmal übergeben ändert nichts', async () => {
  const [a] = await paar([R('r-1', 'Geheime Suppe', [['3', '', 'Karotten']])]), c = geraet('Portemonnaie'), n = S.log.length; a.ek((e) => ({ ...e, eigene: [{ id: 'k', text: 'Hefe' }] })); await a.ab();
  const p = await a.x.uebergeben(); assert.deepEqual(Object.keys(p).sort(), ['liste', 'server', 'v'], 'der Schlüssel der Rezepte ist nicht dabei'); assert.equal(p.server, S.adresse); assert.ok(!S.log.slice(n).some((x) => /raum/.test(x)), 'kein Raum auf dem Server');
  const l = await c.x.uebernehmen(p, 'Portemonnaie'); assert.ok(l.liste.an && !l.buch && l.liste.nurGast); assert.deepEqual(c.zeilen(), ['Hefe']); await beide(c, a); assert.deepEqual(a.x.lage().liste.geraete.map((g) => g.name).sort(), ['Handy', 'Portemonnaie', 'Tablet']);
  await c.x.uebernehmen(p, 'Portemonnaie'); await beide(c, a); assert.equal(a.x.lage().liste.geraete.length, 3, 'dieselbe Liste noch einmal: kein zweiter Eintrag');
  c.ek((e) => ({ ...e, haken: { 'eig:k': true } })); await beide(c, a); assert.deepEqual(a.Z.einkauf.haken, { 'eig:k': true });
  for (const x of [null, {}, { v: 2 }, { ...p, liste: 'kurz' }, { ...p, server: 'http://fremd.example' }, { ...p, server: '' }]) await assert.rejects(geraet('x').x.uebernehmen(x, 'x'), (e) => ['fassung', 'unsicher'].includes(e.art));
  await assert.rejects(geraet('leer').x.uebergeben(), (e) => e.art === 'aus');
});
test('Beide setzen ohne Netz etwas darauf: nichts geht verloren', async () => {
  const [a, b] = await paar(); S.aus = true; a.ek((e) => ({ ...e, eigene: [{ id: 'a', text: '10 Eier' }] })); b.ek((e) => ({ ...e, eigene: [{ id: 'b', text: 'Brot' }] })); assert.equal((await a.ab()).liste.fehler, 'netz'); await b.ab(); S.aus = false; await beide(a, b); assert.deepEqual(a.zeilen(), ['10 Eier', 'Brot']); assert.deepEqual(b.zeilen(), a.zeilen());
});
test('Nur die Liste teilen: ohne die Rezepte, aber mit den Zutaten', async () => {
  const a = geraet('Tablet', [R('r-1', 'Geheime Suppe', [['3', '', 'Karotten']])]), c = geraet('Zuhause', [R('r-9', 'Eigenes', [['1', '', 'Ei']])]); await a.x.beginnen(ZUGANG, 'Tablet'); await verbinden(a, c, 'liste');
  a.ek((e) => ({ ...e, posten: [{ uid: 'r-1', portionen: 8 }] })); await beide(a, c); assert.deepEqual(c.zeilen(), ['Karotten 6']); assert.deepEqual(c.namen(), ['Eigenes']); assert.equal(c.x.lage().buch, null); assert.deepEqual(a.namen(), ['Geheime Suppe']);
  c.ek((e) => ({ ...e, eigene: [{ id: 'z', text: 'Senf' }] })); await beide(c, a); assert.deepEqual(a.zeilen(), ['Karotten 6', 'Senf']); const n = S.log.filter((x) => x.startsWith('PUT')).length; await beide(a, c); assert.equal(S.log.filter((x) => x.startsWith('PUT')).length, n, 'kein Hin und Her');
});
test('Ein Rezept geändert: Name hier, Sterne dort', async () => {
  const [a, b] = await paar([R('r-1', 'Suppe', [['1', '', 'Zwiebel']])]); a.tun((z) => ({ ...z, rezepte: z.rezepte.map((r) => ({ ...r, name: 'Zwiebelsuppe' })) })); b.tun((z) => ({ ...z, rezepte: z.rezepte.map((r) => ({ ...r, rating: { ...r.rating, stars: 5 } })) })); await beide(a, b); gleich(a, b); assert.equal(b.rez('r-1').name, 'Zwiebelsuppe'); assert.equal(a.rez('r-1').rating.stars, 5); assert.equal(a.Z.rezepte.length, 1);
});
test('Denselben Rezepttext auf beiden geändert: beide Fassungen bleiben, einmal', async () => {
  const [a, b] = await paar([R('r-1', 'Suppe', [['1', '', 'Zwiebel']])]); S.aus = true; const setz = (g, t) => g.tun((z) => ({ ...z, rezepte: z.rezepte.map((r) => ({ ...r, steps: [{ id: 1, txt: t, note: '' }] })) })); setz(a, 'Vom Tablet'); await a.ab(); await new Promise((r) => setTimeout(r, 5)); setz(b, 'Vom Handy'); await b.ab(); S.aus = false; await beide(a, b); await beide(b, a); gleich(a, b);
  assert.deepEqual(Object.fromEntries(a.Z.rezepte.map((r) => [r.name, r.steps[0].txt])), { Suppe: 'Vom Handy', 'Suppe (Tablet)': 'Vom Tablet' }); setz(a, 'Danach'); await beide(a, b); assert.equal(b.rez('r-1').steps[0].txt, 'Danach'); 
});
test('Zwei verschiedene Rezepte mit derselben alten Nummer mischen sich nicht', async () => {
  const [a, b] = await paar([R('alt-5', 'Linsensuppe', [['1', '', 'Linsen']], { img: bild(5) })], [R('alt-5', 'Käsekuchen', [['1', '', 'Quark']], { cat: 'kuchen', created: 1600000000000 })]); gleich(a, b); assert.equal(a.Z.rezepte.length, 2);
  const s = a.Z.rezepte.find((r) => r.name === 'Linsensuppe'), k = a.Z.rezepte.find((r) => r.name.startsWith('Käsekuchen')); assert.deepEqual([s.cat, s.img === bild(5), s.ings[0].name], ['suppe', true, 'Linsen']); assert.deepEqual([k.cat, k.img, k.ings[0].name], ['kuchen', '', 'Quark']);
});
test('Gelöscht: auch dort weg, dort zurückholbar', async () => {
  const [a, b] = await paar([R('r-1', 'Eins', [['1', '', 'Ei']]), R('r-2', 'Zwei', [['1', '', 'Ei']])]); a.tun((z) => ({ ...z, rezepte: z.rezepte.filter((r) => r.uid !== 'r-1') })); await beide(a, b); assert.deepEqual(b.namen(), ['Zwei']); assert.deepEqual(b.x.korb().map((x) => x.name), ['Eins']);
  const r = await b.x.zurueck('r-1'); b.tun((z) => ({ ...z, rezepte: [...z.rezepte, r] })); await beide(b, a); assert.deepEqual(a.namen(), ['Eins', 'Zwei']);
});
test('Viele auf einmal weg: die App fragt, vorher löscht sie nirgends', async () => {
  const viele = Array.from({ length: 12 }, (_, i) => R('r-' + i, 'Rezept ' + i, [['1', '', 'Ei']])), [a, b] = await paar(viele); a.tun((z) => ({ ...z, rezepte: [] })); await beide(a, b); assert.equal(b.Z.rezepte.length, 12); assert.deepEqual(a.x.lage().buch.frage, { art: 'viele', zahl: 12 }); assert.equal(a.Z.rezepte.length, 0);
  await a.x.entscheiden('dort'); assert.equal(a.Z.rezepte.length, 12); a.tun((z) => ({ ...z, rezepte: [] })); await a.ab(); await a.x.entscheiden('hier'); await beide(a, b); assert.equal(b.Z.rezepte.length, 0); assert.equal(a.x.lage().buch.frage, null);
});
test('Absturz zwischen Merker und Zustand, veraltetes zweites Fenster: nichts wird gelöscht', async () => {
  const [a, b] = await paar([R('r-1', 'Eins', [['1', '', 'Ei']])]); const alt = kopie(b.Z), altSiegel = { ...b.siegel }; a.tun((z) => ({ ...z, rezepte: [...z.rezepte, R('r-2', 'Zwei', [['1', '', 'Ei']])] })); await beide(a, b); assert.equal(b.Z.rezepte.length, 2);
  b.lager.set('alles', kopie({ zustand: alt, siegel: altSiegel })); b.Z = alt; b.neu(); await beide(b, a); assert.deepEqual(b.namen(), ['Eins', 'Zwei'], 'der alte Stand holt nach'); assert.deepEqual(a.namen(), ['Eins', 'Zwei'], 'und löscht nichts');
  a.tun((z) => ({ ...z, rezepte: z.rezepte.filter((r) => r.uid !== 'r-2') })); a.absturz = true; await a.ab().catch(() => {}); a.absturz = false; a.neu(); await beide(a, b); assert.deepEqual(b.namen(), a.namen());
});
test('Neustart: die Verbindung bleibt, Änderungen aus der Zwischenzeit gehen hinaus', async () => { const [a, b] = await paar([R('r-1', 'Eins', [['1', '', 'Ei']])]); a.Z = { ...a.Z, rezepte: [...a.Z.rezepte, R('r-3', 'Drei', [['1', '', 'Ei']])] }; a.speichern(); a.neu(); await beide(a, b); assert.deepEqual(b.namen(), ['Drei', 'Eins']); });
test('Anderes Buch geöffnet: der Abgleich der Rezepte ruht, die Liste läuft; zurück geht es weiter', async () => {
  const [a, b] = await paar([R('r-1', 'Eins', [['1', '', 'Ei']])]); a.buchName = 'Alltag'; await a.ab(); assert.equal(a.x.lage().buch.ruht, false, 'nur benannt, nicht gewechselt'); const altes = a.Z.rezepte;
  await a.x.vorWechsel(); a.siegel.buch = ''; a.buchName = 'Weihnachten'; a.tun((z) => ({ ...z, rezepte: [R('w-1', 'Plätzchen', [['1', '', 'Ei']])] })); a.ek((e) => ({ ...e, eigene: [{ id: 'q', text: 'Zimt' }] })); await beide(a, b); assert.equal(a.x.lage().buch.ruht, true); assert.deepEqual(b.namen(), ['Eins']); assert.deepEqual(b.zeilen(), ['Zimt']);
  b.tun((z) => ({ ...z, rezepte: [...z.rezepte, R('r-4', 'Vier', [['1', '', 'Ei']])] })); await beide(b, a); assert.deepEqual(a.namen(), ['Plätzchen']); a.siegel.buch = ''; a.buchName = 'Alltag'; a.tun((z) => ({ ...z, rezepte: altes })); await beide(a, b); assert.deepEqual(a.namen(), ['Eins', 'Vier']); assert.deepEqual(b.namen(), ['Eins', 'Vier']);
});
test('Buch ersetzt (Sicherung eingelesen): erst fragen', async () => { const [a, b] = await paar([R('r-1', 'Eins', [['1', '', 'Ei']]), R('r-2', 'Zwei', [['1', '', 'Ei']])]); a.siegel.buch = 'ersetzt'; a.tun((z) => ({ ...z, rezepte: [R('r-1', 'Eins alt', [['1', '', 'Ei']])] })); await beide(a, b); assert.deepEqual(b.namen(), ['Eins', 'Zwei']); assert.equal(a.x.lage().buch.frage.art, 'ersetzt'); await a.x.entscheiden('hier'); await beide(a, b); assert.deepEqual(b.namen(), ['Eins alt']); });
test('Ordner, Kategorien, Wochenplan, Notizen; gleicher Ordnername wird einer', async () => {
  const [a, b] = await paar([R('r-1', 'Eins', [['1', '', 'Ei']], { folder: '11' })], [R('r-2', 'Zwei', [['1', '', 'Ei']], { folder: '22' })], { ordner: [{ id: '11', name: 'Feste' }] }, { ordner: [{ id: '22', name: 'feste' }] }); assert.equal(a.Z.ordner.length, 1); gleich(a, b); assert.equal(a.rez('r-2').folder, a.rez('r-1').folder);
  a.tun((z) => ({ ...z, plan: { '2027-01-04': ['r-1', 'r-2'] }, planPortionen: { '2027-01-04': { 'r-1': 2 } }, notizen: [{ id: 'n-1', text: 'Zimt probieren', fotos: [bild(9)], erstellt: '2026-12-29T10:00:00Z', tag: '', zeit: '', erledigt: false, rezept: '' }], kategorien: { ...z.kategorien, namen: { suppe: { name: 'Süppchen' } }, folge: ['suppe', 'kuchen'] } })); await beide(a, b); gleich(a, b); assert.equal(b.Z.notizen[0].fotos[0], bild(9)); assert.deepEqual(b.Z.planPortionen, a.Z.planPortionen); assert.deepEqual(b.Z.kategorien.folge, ['suppe', 'kuchen']);
  b.tun((z) => ({ ...z, plan: {}, planPortionen: {}, notizen: [], ordner: [] })); await beide(b, a); assert.deepEqual([a.Z.plan, a.Z.notizen, a.Z.ordner], [{}, [], []]);
});
test('Bild noch unterwegs: es wird nicht als gelöscht verstanden; Bild gelöscht heißt gelöscht', async () => {
  const [a, b] = await paar([R('r-1', 'Eins', [['1', '', 'Ei']])]); S.sperre = (m, u) => m === 'PUT' && S.zaehl++ > 0; S.zaehl = 0; a.tun((z) => ({ ...z, rezepte: z.rezepte.map((r) => ({ ...r, img: bild(7) })) })); await a.ab(); await beide(b, a); assert.equal(b.rez('r-1').img, ''); assert.equal(a.rez('r-1').img, bild(7)); b.tun((z) => ({ ...z, rezepte: z.rezepte.map((r) => ({ ...r, cat: 'kuchen' })) })); S.sperre = null; await beide(b, a); await beide(b, a); assert.equal(b.rez('r-1').img, bild(7)); assert.equal(a.rez('r-1').cat, 'kuchen');
  b.tun((z) => ({ ...z, rezepte: z.rezepte.map((r) => ({ ...r, img: '' })) })); await beide(b, a); assert.equal(a.rez('r-1').img, '');
});
test('Der Server behält nichts lange: verfallene Teile und Bilder legt das nächste offene Gerät neu hin', async () => {
  const [a, b] = await paar([R('r-1', 'Eins', [['1', '', 'Ei']], { img: bild(11) })]); a.ek((e) => ({ ...e, eigene: [{ id: 'v', text: 'Hefe' }] })); await a.ab(); S.verfallen(); b.tun((z) => ({ ...z, rezepte: [...z.rezepte, R('r-7', 'Sieben', [['1', '', 'Ei']])] })); await b.ab(); S.verfallen(); await a.ab(); S.verfallen(); await b.ab(); await a.ab(); await b.ab(); await a.ab(); gleich(a, b); assert.deepEqual(a.namen(), ['Eins', 'Sieben']); assert.deepEqual(b.zeilen(), ['Hefe']);
  const c = geraet('Neu'); S.verfallen(); await verbinden(b, c); await beide(b, c); assert.deepEqual(c.namen(), ['Eins', 'Sieben']); assert.equal(c.rez('r-1').img, bild(11), 'auch das Bild ist wieder da');
});
test('Abmelden und beenden', async () => { const [a, b] = await paar([R('r-1', 'Eins', [['1', '', 'Ei']])]); await b.x.beenden(false); assert.equal(b.x.an(), false); await a.ab(); assert.deepEqual(a.x.lage().liste.geraete.map((g) => g.name), ['Tablet']); await verbinden(a, b); await a.x.beenden(true); await b.ab(); assert.equal(b.x.an(), false, 'das andere merkt es'); assert.deepEqual(b.namen(), ['Eins'], 'die Rezepte bleiben'); });
test('Unlesbares und Fremdes im Heft wirft nie und schadet nicht', () => { const h = { 'r:1': { i: [{ name: 'A' }, 5, 'x'] } }; for (const f of [null, 5, [], { 'r:1': null }, { 'r:1': [] }, { 'r:1': { i: 'x' } }, { 'r:1': { i: [1] } }, JSON.parse('{"__proto__":{"i":[1,9,"y"]}}')]) mischen(h, f); assert.equal(h['r:1'].i[0].name, 'A'); assert.equal({}.i, undefined); });
test('Zufall: drei Geräte, Abbrüche, am Ende überall dasselbe', async () => {
  let s = 7; const zuf = (n) => (s = (s * 48271) % 2147483647) % n;
  for (let lauf = 0; lauf < 4; lauf++) { S.sperre = null; const [a, b] = await paar([R('r-a', 'Start', [['1', '', 'Ei']])]), c = geraet('Drittes'); await verbinden(a, c); const g = [a, b, c]; let nr = 0;
    for (let i = 0; i < 40; i++) { const x = g[zuf(3)], w = zuf(8), id = `${lauf}-${nr++}`; S.sperre = zuf(5) ? null : () => zuf(2) === 0;
      if (w < 2) x.tun((z) => ({ ...z, rezepte: [...z.rezepte, R('n-' + id, 'Neu ' + id, [['1', '', 'Ei']])] })); else if (w === 2) x.tun((z) => ({ ...z, rezepte: z.rezepte.map((r, k) => (k === zuf(z.rezepte.length || 1) ? { ...r, name: 'Um ' + id } : r)) })); else if (w === 3) x.tun((z) => ({ ...z, rezepte: z.rezepte.slice(0, -1) })); else if (w < 6) x.ek((e) => ({ ...e, eigene: [...e.eigene, { id, text: 'P' + id }] })); else if (w === 6) x.ek((e) => ({ ...e, eigene: e.eigene.slice(1) })); else x.ek((e) => ({ ...e, haken: { ...e.haken, ['eig:' + (e.eigene[0]?.id || 'x')]: true } }));
      if (zuf(2)) await x.ab(); if (!zuf(9)) { x.speichern(); x.neu(); } }
    S.sperre = null; await beide(...g); await beide(...g); gleich(a, b, 'Lauf ' + lauf); gleich(b, c, 'Lauf ' + lauf); assert.deepEqual(a.zeilen(), b.zeilen()); assert.deepEqual(b.zeilen(), c.zeilen()); }
});

/* ---------- Unabhängige Prüfung 29.12.2026: jeder Fund als Probe ---------- */
const E1 = [['1', '', 'Ei']], KAROTTE = [['1', '', 'Karotte']], warte = (ms) => new Promise((r) => setTimeout(r, ms));
const text = (g, uid, t) => g.tun((z) => ({ ...z, rezepte: z.rezepte.map((r) => (r.uid === uid ? { ...r, steps: [{ id: 1, txt: t, note: '' }] } : r)) }));
test('Wieder daraufgesetzt gilt: eine Löschung von anderswo, die hier niemand gesehen hat, trifft es nicht (Gericht, Laden)', async () => {
  const [a, b] = await paar([R('r-1', 'Suppe', KAROTTE)]); const drauf = (e) => ({ ...e, posten: [{ uid: 'r-1', portionen: 4 }], laeden: { ...e.laeden, Drogerie: [] }, eigene: [{ id: 'q', text: 'Seife' }], zuLaden: { 'eig:q': 'Drogerie' } }), runter = (e) => ({ ...e, posten: [], laeden: { Supermarkt: [] }, eigene: [], zuLaden: {} });
  a.ek(drauf); await a.ab(); a.ek(runter); await a.ab(); await warte(10); b.ek(drauf); await beide(b, a); for (const g of [a, b]) { assert.deepEqual(g.zeilen(), ['Karotte 1', 'Seife']); assert.deepEqual(Object.keys(g.Z.einkauf.laeden), ['Supermarkt', 'Drogerie']); assert.equal(g.Z.einkauf.zuLaden['eig:q'], 'Drogerie'); }
  a.ek(runter); await beide(a, b); assert.deepEqual(b.zeilen(), [], 'gesehen und dann gelöscht: weg');
});
test('Beitreten: eigene Rezepte und Liste bleiben, auch was beim anderen früher gelöscht wurde', async () => {
  const viele = () => Array.from({ length: 80 }, (_, i) => R('s-' + i, 'Start ' + i, E1)), a = geraet('Tablet', [...viele(), R('alt-5', 'Linsensuppe', E1), R('r-1', 'Suppe', KAROTTE)]); await a.x.beginnen(ZUGANG, 'Tablet'); a.ek((e) => ({ ...e, posten: [{ uid: 'r-1', portionen: 4 }] })); await a.ab(); a.ek((e) => ({ ...e, posten: [] })); a.tun((z) => ({ ...z, rezepte: z.rezepte.filter((r) => r.uid === 'r-1') })); await a.ab(); await a.x.entscheiden('hier'); assert.equal(a.Z.rezepte.length, 1);
  const b = geraet('Handy', [...viele(), R('alt-5', 'Käsekuchen', [['1', 'kg', 'Quark']]), R('r-1', 'Suppe', KAROTTE)]); b.Z = { ...b.Z, einkauf: { ...b.Z.einkauf, posten: [{ uid: 'r-1', portionen: 4 }] } }; await verbinden(a, b); await beide(a, b);
  assert.equal(b.Z.rezepte.length, 82); assert.ok(b.namen().includes('Käsekuchen')); assert.deepEqual(b.zeilen(), ['Karotte 1']); assert.equal(b.x.korb().length, 0); gleich(a, b);
});
test('Gleiche alte Nummer, zwei Gerichte: Einkaufsliste und Wochenplan zeigen auf das richtige', async () => {
  const L = R('alt-5', 'Linsensuppe', [['500', 'g', 'Linsen']]), K = () => R('alt-5', 'Käsekuchen', [['1', 'kg', 'Quark']], { created: 1600000000000 });
  const a = geraet('Tablet', [L]), c = geraet('Zuhause', [K()]); await a.x.beginnen(ZUGANG, 'Tablet'); await verbinden(a, c, 'liste'); a.ek((e) => ({ ...e, posten: [{ uid: 'alt-5', portionen: 4 }] })); await beide(a, c); assert.deepEqual(c.zeilen(), ['Linsen 500 g']); await beide(c, a); assert.deepEqual(a.zeilen(), ['Linsen 500 g']);
  const b = geraet('Handy', [K()], { plan: { '2027-01-04': ['alt-5'] }, planPortionen: { '2027-01-04': { 'alt-5': 3 } } }); b.Z = { ...b.Z, einkauf: { ...b.Z.einkauf, posten: [{ uid: 'alt-5', portionen: 4 }] } }; await verbinden(a, b); await beide(b, a); for (const g of [a, b]) { assert.deepEqual(g.zeilen(), ['Linsen 500 g', 'Quark 1 kg'].sort()); const uid = g.Z.plan['2027-01-04'][0]; assert.equal(g.rez(uid).name, 'Käsekuchen'); assert.equal(g.Z.planPortionen['2027-01-04'][uid], 3); }
});
test('Anderes Buch: die Gerichte auf der Liste bleiben überall, auch bei jemandem, der nur die Liste hat', async () => {
  const [a, b] = await paar([R('r-1', 'Suppe', KAROTTE)]), c = geraet('Gast'); await verbinden(a, c, 'liste'); a.ek((e) => ({ ...e, posten: [{ uid: 'r-1', portionen: 4 }] })); await beide(a, b, c); await a.x.vorWechsel(); const altes = a.Z; a.siegel.buch = ''; a.buchName = 'Weihnachten';
  a.tun((z) => { const rezepte = [R('w-1', 'Plätzchen', E1), R('r-1', 'Etwas ganz anderes', E1)]; return { ...z, rezepte, einkauf: listeBinden(listeLoesen(z.einkauf, z.rezepte), rezepte) }; }); await beide(a, b, c); for (const g of [a, b, c]) assert.deepEqual(g.zeilen(), ['Karotte 1']);
  a.siegel.buch = ''; a.buchName = ''; a.tun((z) => ({ ...z, rezepte: altes.rezepte, einkauf: listeBinden(z.einkauf, altes.rezepte) })); await beide(a, b, c); assert.deepEqual(a.Z.einkauf.posten, [{ uid: 'r-1', portionen: 4 }]); for (const g of [a, b, c]) assert.deepEqual(g.zeilen(), ['Karotte 1']);
});
test('Rezept umbenannt: das Gericht bleibt auf der Liste, einmal', async () => { const [a, b] = await paar([R('r-1', 'Suppe', KAROTTE)]); a.ek((e) => ({ ...e, posten: [{ uid: 'r-1', portionen: 4 }] })); await beide(a, b); a.tun((z) => ({ ...z, rezepte: z.rezepte.map((r) => ({ ...r, name: 'Möhrensuppe' })) })); await beide(a, b); await beide(b, a); for (const g of [a, b]) { assert.deepEqual(g.zeilen(), ['Karotte 1']); assert.deepEqual(g.Z.einkauf.posten, [{ uid: 'r-1', portionen: 4 }]); } });
test('„Rückgängig“ behält, was inzwischen von anderen kam', () => {
  const alt = { rezepte: [{ uid: 'a', name: 'Eins', cat: 'x' }, { uid: 'b', name: 'Zwei' }], einkauf: { eigene: [{ id: '1', text: 'Salz' }], haken: { salz: true }, laeden: { Supermarkt: [] } }, plan: { mo: ['a'] } }, vor = { ...alt, rezepte: alt.rezepte.slice(1), einkauf: { ...alt.einkauf, eigene: [] } };
  const nach = { ...vor, rezepte: [{ uid: 'b', name: 'Zwei', cat: 'kuchen' }, { uid: 'c', name: 'Omas neues' }], einkauf: { ...vor.einkauf, eigene: [{ id: '2', text: 'Windeln' }], haken: {}, laeden: { Supermarkt: [], Drogerie: [] } }, plan: { mo: ['a'], di: ['c'] } };
  const z = nachtragen(alt, vor, nach); assert.deepEqual(z.rezepte, [alt.rezepte[0], { uid: 'b', name: 'Zwei', cat: 'kuchen' }, { uid: 'c', name: 'Omas neues' }]); assert.deepEqual(z.einkauf, { eigene: [{ id: '1', text: 'Salz' }, { id: '2', text: 'Windeln' }], haken: {}, laeden: { Supermarkt: [], Drogerie: [] } }); assert.deepEqual(z.plan, nach.plan); assert.deepEqual(nachtragen(z, vor, nach), z, 'zweimal schadet nicht'); assert.equal(nachtragen(alt, vor, vor), alt);
});
test('Frage offen: Bearbeitungen gelten trotzdem, auch über einen Wechsel des Buchs', async () => {
  const [a, b] = await paar(Array.from({ length: 12 }, (_, i) => R('r-' + i, 'Rezept ' + i, E1))); a.tun((z) => ({ ...z, rezepte: z.rezepte.slice(0, 4) })); await a.ab(); assert.equal(a.x.lage().buch.frage.art, 'viele'); text(a, 'r-1', 'Zwei Stunden Arbeit'); await a.ab(); await a.x.entscheiden('dort'); await beide(a, b); for (const g of [a, b]) { assert.equal(g.Z.rezepte.length, 12); assert.equal(g.rez('r-1').steps[0].txt, 'Zwei Stunden Arbeit'); }
  a.siegel.buch = 'ersetzt'; a.tun((z) => ({ ...z, rezepte: z.rezepte.slice(0, 3) })); await a.ab(); assert.equal(a.x.lage().buch.frage.art, 'ersetzt'); text(a, 'r-2', 'Danach getippt'); await a.x.entscheiden('dort'); await beide(a, b); assert.equal(b.rez('r-2').steps[0].txt, 'Danach getippt'); assert.equal(b.Z.rezepte.length, 12);
});
test('Speichern scheitert einmal: die nächste Bearbeitung geht nicht verloren', async () => { const [a, b] = await paar([R('r-1', 'Eins', E1)]); text(a, 'r-1', 'erste'); a.absturz = true; await a.ab(); a.absturz = false; text(a, 'r-1', 'zweite'); await beide(a, b); assert.equal(a.rez('r-1').steps[0].txt, 'zweite'); assert.equal(b.rez('r-1').steps[0].txt, 'zweite'); assert.equal(a.Z.rezepte.length, 1); });
test('Zwei Fenster: eine Bearbeitung im zweiten bleibt; dieselbe Stelle in beiden ergibt zwei Fassungen', async () => {
  const [a, b] = await paar([R('r-1', 'Eins', E1)]); a.speichern(); const f2 = geraet('Fenster 2'), L = a.lager; f2.lager = L; f2.app.lager = { hol: async (k) => kopie(L.get(k)) ?? null, setz: async (k, w) => void L.set(k, kopie(w)), weg: async (k) => void L.delete(k) }; f2.app.schreibe = async (d) => { L.set('alles', kopie({ zustand: f2.Z, siegel: f2.siegel })); for (const [k, w] of Object.entries(kopie(d))) L.set(k, w); }; f2.Z = kopie(a.Z); Object.assign(f2.siegel, a.siegel); f2.x = abgleich(f2.app);
  await f2.ab(); await a.ab(); a.tun((z) => ({ ...z, rezepte: [...z.rezepte, R('r-2', 'aus Fenster 1', E1)] })); await a.ab(); text(f2, 'r-1', 'in Fenster 2 getippt'); await f2.ab(); assert.equal(f2.rez('r-1').steps[0].txt, 'in Fenster 2 getippt'); assert.deepEqual(f2.namen(), ['Eins', 'aus Fenster 1']); await beide(a, b); assert.equal(b.rez('r-1').steps[0].txt, 'in Fenster 2 getippt'); assert.equal(b.Z.rezepte.length, 2);
  await f2.ab(); text(a, 'r-1', 'A'); await a.ab(); text(f2, 'r-1', 'B'); await f2.ab(); await beide(a, b); assert.deepEqual(b.Z.rezepte.map((r) => r.steps[0].txt).filter((t) => t.length === 1).sort(), ['A', 'B']);
});
test('Der Server antwortet nicht: der Wechsel des Buchs wartet nicht, die letzte Änderung geht trotzdem mit', async () => {
  const [a, b] = await paar([R('r-1', 'Eins', E1)]); a.buchName = 'Alltag'; await a.ab(); a.app.wechselWartet = 150; const f = globalThis.fetch, haengend = []; globalThis.fetch = () => new Promise((_, n) => haengend.push(n)); const haengt = a.ab(); await warte(20); text(a, 'r-1', 'kurz vor dem Wechsel'); const t = Date.now(); await a.x.vorWechsel(); assert.ok(Date.now() - t < 1500); globalThis.fetch = f; for (const n of haengend) n(new Error('aus')); await haengt;
  const altes = kopie(a.Z.rezepte); a.neu(); a.siegel.buch = ''; a.buchName = 'Alltag'; a.Z = { ...a.Z, rezepte: altes.map((r) => ({ ...r, steps: [{ id: 1, txt: 'Alles mischen.', note: '' }] })) }; await beide(a, b); assert.equal(b.rez('r-1').steps[0].txt, 'kurz vor dem Wechsel');
});
test('Buch umbenannt, während ein anderes offen ist: der Abgleich gehört weiter zu ihm', async () => {
  const [a, b] = await paar([R('r-1', 'Eins', E1)]); a.buchName = 'Alltag'; await a.ab(); await a.x.vorWechsel(); a.siegel.buch = ''; a.buchName = 'Weihnachten'; a.tun((z) => ({ ...z, rezepte: [] })); await a.ab(); await a.x.umbenannt('Alltag', 'Küche'); a.siegel.buch = ''; a.buchName = 'Alltag'; a.tun((z) => ({ ...z, rezepte: [R('n-1', 'Ganz neues Buch', E1)] })); await beide(a, b); assert.deepEqual(b.namen(), ['Eins'], 'ein neues Buch mit dem alten Namen mischt sich nicht'); a.siegel.buch = ''; a.buchName = 'Küche'; a.tun((z) => ({ ...z, rezepte: [] })); await a.ab(); assert.deepEqual(a.namen(), ['Eins']);
});
test('Wer nur die Einkaufsliste hat, beendet nichts für die anderen', async () => { const [a] = await paar([R('r-1', 'Eins', E1)]), c = geraet('Gast'); await verbinden(a, c, 'liste'); assert.equal(c.x.lage().liste.nurGast, true); await c.x.beenden(true); await a.ab(); assert.equal(a.x.lage().liste.fehler, ''); assert.equal(c.x.an(), false); });
test('Kaputtes Bild auf dem Server: wer es hat, schickt es neu', async () => {
  const a = geraet('Tablet', [R('r-1', 'Eins', E1, { img: bild(3) })]); await a.x.beginnen(ZUGANG, 'Tablet'); await a.x.bilder(); assert.ok(S.verderben(2900) >= 1); const b = geraet('Handy'); await verbinden(a, b); await beide(b, a); await beide(b, a); assert.equal(b.rez('r-1').img, bild(3));
});
test('Sieben Tage Ruhe: nur das kleine Verzeichnis geht neu hinaus; wem etwas fehlt, der bekommt es', async () => {
  const zufall = (n) => 'data:image/webp;base64,' + Buffer.from(crypto.getRandomValues(new Uint8Array(n))).toString('base64'), rez = Array.from({ length: 30 }, (_, i) => R('r-' + i, 'Rezept ' + i, Array.from({ length: 12 }, (_, k) => [String(k), 'g', `Zutat ${i} ${crypto.randomUUID()}`]), { img: zufall(40000) }));
  const [a, b] = await paar(rez); await beide(a, b); const alles = S.gelegt(); S.verfallen(); S.gelegt(true); await beide(a, b); await beide(a, b); const ruhe = S.gelegt(); assert.ok(alles > 1200000, 'vorher ging viel hinaus: ' + alles); assert.ok(ruhe < 30000, 'nach der Ruhe nur das Verzeichnis: ' + ruhe);
  const c = geraet('Neu'); await verbinden(a, c); await beide(c, a); await beide(c, a); await beide(c, a); assert.equal(c.Z.rezepte.filter((r) => r.img.length > 50000).length, 30, 'ein neues Gerät bekommt Texte und Bilder'); gleich(a, c);
  S.verfallen(); text(a, 'r-3', 'Nach der Ruhe'); a.tun((z) => ({ ...z, rezepte: z.rezepte.map((r) => (r.uid === 'r-4' ? { ...r, img: zufall(41000) } : r)) })); await a.ab(); S.verfallen(); await beide(b, a); await beide(b, a); await beide(b, a); assert.equal(b.rez('r-3').steps[0].txt, 'Nach der Ruhe', 'wer länger weg war, bekommt das Verpasste'); assert.equal(b.rez('r-4').img, a.rez('r-4').img);
});
test('Ruhe heißt Ruhe: nichts geht hinaus, nichts wird gespeichert', async () => { const [a, b] = await paar([R('r-1', 'Eins', E1, { img: bild(3) }), R('r-2', 'Zwei', E1)]); b.tun((z) => ({ ...z, rezepte: z.rezepte.slice(1) })); await beide(b, a); await beide(a, b); const v = a.setz, p = S.log.filter((x) => /^(PUT|DELETE)/.test(x)).length; for (let i = 0; i < 10; i++) await a.ab(); assert.equal(a.setz - v, 0); assert.equal(S.log.filter((x) => /^(PUT|DELETE)/.test(x)).length, p); });

/* ---------- Zweite unabhängige Prüfung 29.12.2026: jeder Fund als Probe ---------- */
const schritt = (g, uid) => g.rez(uid)?.steps[0].txt, alleTexte = (g) => g.Z.rezepte.map((r) => r.steps[0].txt).sort();
test('„Rückgängig“ nach Löschen: was ein anderer inzwischen daran geändert hat, bleibt', async () => {
  const [a, b] = await paar([R('r-1', 'Eins', E1), R('r-2', 'Zwei', E1)]); const vorher = a.Z; text(b, 'r-1', 'vom Handy'); b.tun((z) => ({ ...z, rezepte: z.rezepte.map((r) => (r.uid === 'r-1' ? { ...r, rating: { ...r.rating, stars: 5 } } : r)) }));
  a.tun((z) => ({ ...z, rezepte: z.rezepte.filter((r) => r.uid !== 'r-1') })); await a.ab(); await b.ab(); await a.ab(); assert.equal(a.rez('r-1'), undefined); a.tun(() => vorher); await beide(a, b);
  for (const g of [a, b]) { assert.deepEqual(alleTexte(g), ['Alles mischen.', 'Alles mischen.', 'vom Handy']); assert.equal(g.rez('r-1').rating.stars, 5); } gleich(a, b);
});
test('„Rückgängig“ nach Löschen ohne fremde Änderung: keine zweite Fassung, auch nach eigenem Bearbeiten', async () => {
  const [a, b] = await paar([R('r-1', 'Eins', E1)]); text(b, 'r-1', 'neu'); await beide(b, a); const vorher = a.Z; a.tun((z) => ({ ...z, rezepte: [] })); await beide(a, b); assert.equal(b.Z.rezepte.length, 0); a.tun(() => vorher); await beide(a, b); assert.deepEqual(b.namen(), ['Eins']); assert.equal(schritt(b, 'r-1'), 'neu');
  a.tun((z) => ({ ...z, rezepte: [] })); await beide(a, b); a.tun((z) => ({ ...z, rezepte: [R('r-1', 'Eins', E1)] })); await beide(a, b); assert.deepEqual(b.namen(), ['Eins']); gleich(a, b);
});
test('Zurück im abgeglichenen Buch: eine Bearbeitung vor der ersten Runde zählt; eine ältere Datei überschreibt nichts', async () => {
  const [a, b] = await paar([R('r-1', 'Eins', E1), R('r-2', 'Zwei', E1)]); await a.x.vorWechsel(); const altes = a.Z; a.siegel.buch = ''; a.buchName = 'Anderes'; a.tun((z) => ({ ...z, rezepte: [R('w-1', 'Fremd', E1)] })); a.x.geoeffnet(); await a.ab(); text(b, 'r-2', 'unterwegs'); await b.ab();
  a.siegel.buch = ''; a.buchName = ''; a.Z = { ...a.Z, rezepte: altes.rezepte }; a.x.geoeffnet(); text(a, 'r-1', 'gleich bearbeitet'); await beide(a, b); for (const g of [a, b]) { assert.equal(schritt(g, 'r-1'), 'gleich bearbeitet'); assert.equal(schritt(g, 'r-2'), 'unterwegs'); assert.equal(g.Z.rezepte.length, 2); }
  text(b, 'r-1', 'jünger'); await beide(b, a); a.siegel.buch = ''; a.Z = { ...a.Z, rezepte: altes.rezepte }; a.x.geoeffnet(); text(a, 'r-1', 'aus alter Datei'); await beide(a, b); for (const g of [a, b]) assert.deepEqual(alleTexte(g), ['aus alter Datei', 'jünger', 'unterwegs'].sort()); gleich(a, b);
});
test('Viele gelöscht im zweiten Fenster oder gleich nach dem Öffnen: auch dann wird gefragt', async () => {
  const zehn = Array.from({ length: 10 }, (_, i) => R(`r-${i}`, `Rezept ${i}`, E1)), [a, b] = await paar(zehn); await a.x.vorWechsel(); a.siegel.buch = ''; a.x.geoeffnet(); a.tun((z) => ({ ...z, rezepte: z.rezepte.slice(0, 1) })); await beide(a, b);
  assert.deepEqual(a.x.lage().buch.frage, { art: 'viele', zahl: 9 }); assert.equal(b.Z.rezepte.length, 10); assert.equal(a.Z.rezepte.length, 1); await a.ab({ buch: 'hier' }); await beide(b, a); assert.equal(b.Z.rezepte.length, 1); assert.equal(a.x.lage().buch.frage, null);
  const [c, d] = await paar(zehn); await c.x.vorWechsel(); c.siegel.buch = ''; c.x.geoeffnet(); c.tun((z) => ({ ...z, rezepte: [] })); await c.ab(); await c.ab({ buch: 'dort' }); await beide(c, d); assert.equal(c.Z.rezepte.length, 10); assert.equal(d.Z.rezepte.length, 10);
});
test('Lange Gelöschtes: verschiedene Uhren schreiben nicht hin und her', () => {
  const T = 86400000, alt = () => ({ 'r:1': { i: [{ name: 'A' }, 5, 'x'], _da: [{ x: 5 }, 0, ''], _weg: [{ x: 5 }, 10, 'x'], _s: [['i:5.x'], 0, ''] } }), a = alt(), b = alt(); schlank(a, 31 * T); assert.ok(!a['r:1'].i); const vor = fest(a); mischen(a, structuredClone(b)); schlank(a, 31 * T); assert.equal(fest(a), vor); mischen(b, structuredClone(a)); schlank(b, 5 * T); assert.equal(fest(b), vor);
  merken(b, { 'r:1': { i: { name: 'A' } } }, 'y', () => 40 * T); mischen(a, structuredClone(b)); mischen(b, structuredClone(a)); assert.equal(fest(a), fest(b)); assert.ok(lebt(a['r:1']) && a['r:1'].i[0].name === 'A' && !a['r:1']._k);
});
test('Ein Gericht auf zwei Geräten verschieden umbenannt, dazu die Portionen: es bleibt eines', async () => {
  const [a, b] = await paar([R('r-1', 'Suppe', KAROTTE)]); a.ek((e) => ({ ...e, posten: [{ uid: 'r-1', portionen: 4 }] })); await beide(a, b); const name = (g, n) => g.tun((z) => ({ ...z, rezepte: z.rezepte.map((r) => ({ ...r, name: n })) }));
  name(a, 'Möhrensuppe'); name(b, 'Karottensuppe'); b.ek((e) => ({ ...e, posten: [{ uid: 'r-1', portionen: 8 }] })); await beide(a, b); await beide(a, b); for (const g of [a, b]) { assert.deepEqual(g.zeilen(), ['Karotte 2']); assert.deepEqual(g.Z.einkauf.posten, [{ uid: 'r-1', portionen: 8 }]); assert.equal(g.Z.rezepte.length, 2); }
});
test('Rezept von jemand anderem geändert: auch wer nur die Liste hat, sieht die neuen Mengen', async () => {
  const [a, b] = await paar([R('r-1', 'Suppe', KAROTTE)]), c = geraet('Gast'); await verbinden(a, c, 'liste'); a.ek((e) => ({ ...e, posten: [{ uid: 'r-1', portionen: 4 }] })); await beide(a, b, c); b.tun((z) => ({ ...z, rezepte: z.rezepte.map((r) => ({ ...r, ings: [{ id: 1, amt: '3', unit: '', name: 'Karotte', note: '', ck: false }] })) }));
  await b.ab(); await b.x.jetzt(); await c.ab(); assert.deepEqual(c.zeilen(), ['Karotte 3']); await beide(a, b, c); const n = a.setz; await a.ab(); await b.ab(); await a.ab(); assert.deepEqual(a.zeilen(), ['Karotte 3']); assert.ok(a.setz - n <= 2, 'kein Hin und Her');
});
test('„Rückgängig“: was kurz vorher von anderen kam, überschreibt hier Geändertes nicht', () => {
  const z0 = { einkauf: { posten: [{ uid: 'r-1', portionen: 4 }] } }, nach = { einkauf: { posten: [{ uid: 'r-1', portionen: 6 }] } }, hier = { einkauf: { posten: [{ uid: 'r-1', portionen: 9 }] } }; assert.equal(nachtragen(hier, z0, nach, false, true).einkauf.posten[0].portionen, 9); assert.equal(nachtragen(z0, z0, nach, false, true).einkauf.posten[0].portionen, 6); assert.equal(nachtragen(hier, z0, nach).einkauf.posten[0].portionen, 6);
});

/* ---------- Dritte unabhängige Prüfung 29.12.2026 (am Mixarium), Funde im gemeinsamen Kern ---------- */
/** Hält Anfragen ab der `ab`-ten an, bis `los()` kommt. */
const bremse = (ab) => { const f = globalThis.fetch; let nr = 0, los; const tor = new Promise((r) => { los = r; }); globalThis.fetch = async (...x) => { if (++nr >= ab) await tor; return f(...x); }; return { los: () => { globalThis.fetch = f; los(); } }; };
test('Buch gewechselt, während eine Runde auf den Server wartet: die Bücher mischen sich nicht', async () => {
  for (const ab of [1, 2, 3, 4, 5]) for (const nachher of [false, true]) {
    const [a, b] = await paar([R('r-1', 'Alltag eins', E1), R('r-2', 'Alltag zwei', E1)]); a.app.wechselWartet = 60; text(b, 'r-1', 'vom Handy'); await b.ab(); const altes = a.Z.rezepte;
    let lauf, t; if (nachher) { await a.x.vorWechsel(); t = bremse(ab); lauf = a.x.jetzt(); await warte(60); } else { t = bremse(ab); lauf = a.x.jetzt(); await warte(60); await a.x.vorWechsel(); }
    a.siegel.buch = ''; a.buchName = 'Weihnachten'; a.Z = { ...a.Z, rezepte: [R('w-1', 'Plätzchen', E1)] }; a.x.geoeffnet(); a.x.geaendert(); t.los(); await lauf; await beide(a, b); await beide(b, a);
    assert.deepEqual(a.namen(), ['Plätzchen'], `Anfrage ${ab}`); assert.deepEqual(b.namen(), ['Alltag eins', 'Alltag zwei']); assert.equal(a.x.lage().buch.ruht, true); assert.equal(a.x.lage().buch.buch, '');
    a.siegel.buch = ''; a.buchName = ''; a.Z = { ...a.Z, rezepte: altes }; a.x.geoeffnet(); a.x.geaendert(); await beide(a, b); assert.deepEqual(a.namen(), ['Alltag eins', 'Alltag zwei']); assert.equal(schritt(a, 'r-1'), 'vom Handy');
  }
});
test('Gericht heruntergenommen, zugleich mehr Portionen gewünscht: es bleibt auf der Liste', async () => {
  const [a, b] = await paar([R('r-1', 'Suppe', KAROTTE)]); a.ek((e) => ({ ...e, posten: [{ uid: 'r-1', portionen: 4 }] })); await beide(a, b); a.ek((e) => ({ ...e, posten: [] })); b.ek((e) => ({ ...e, posten: [{ uid: 'r-1', portionen: 8 }] })); await a.ab(); await beide(b, a); for (const g of [a, b]) assert.deepEqual(g.zeilen(), ['Karotte 2']);
  a.ek((e) => ({ ...e, posten: [] })); await beide(a, b); for (const g of [a, b]) assert.deepEqual(g.zeilen(), []);
});
test('Alles gelöscht, dann „Nein, zurückholen“: auch der Wochenplan ist noch da', async () => {
  const zehn = Array.from({ length: 10 }, (_, i) => R(`r-${i}`, `Rezept ${i}`, E1)), [a, b] = await paar(zehn, [], { plan: { '2027-01-04': ['r-1'], '2027-01-05': ['r-2', 'r-3'] } }); await beide(a, b); const plan = fest(b.Z.plan); assert.match(plan, /r-3/);
  a.tun((z) => ({ ...z, rezepte: [], plan: {} })); await beide(a, b); assert.equal(a.x.lage().buch.frage.art, 'viele'); assert.equal(fest(b.Z.plan), plan); await a.ab({ buch: 'dort' }); await beide(a, b); for (const g of [a, b]) { assert.equal(g.Z.rezepte.length, 10); assert.equal(fest(g.Z.plan), plan); }
  a.tun((z) => ({ ...z, rezepte: [], plan: {} })); await a.ab(); await a.ab({ buch: 'hier' }); await beide(b, a); assert.equal(b.Z.rezepte.length, 0); assert.equal(fest(b.Z.plan), '{}');
});
test('Buch geöffnet, gleich an Ort und Stelle geändert: auch das zählt', async () => {
  const [a, b] = await paar([R('r-1', 'Eins', E1, { img: bild(3) }), R('r-2', 'Zwei', E1)]); await a.x.vorWechsel(); const altes = structuredClone(a.Z.rezepte); a.siegel.buch = ''; a.buchName = 'W'; a.Z = { ...a.Z, rezepte: [] }; a.x.geoeffnet(); await a.ab();
  a.siegel.buch = ''; a.buchName = ''; a.Z = { ...a.Z, rezepte: altes }; a.x.geoeffnet(); a.Z.rezepte[1].rating = { stars: 5, comment: '', imps: [] }; a.x.geaendert(); await beide(a, b); for (const g of [a, b]) assert.equal(g.rez('r-2').rating.stars, 5);
});
test('Startrezept mit Vorschaubild: das eigene Foto vom anderen Gerät gilt', async () => {
  const [a, b] = await paar([R('s-1', 'Start', E1, { img: bild(3) })], [R('s-1', 'Start', E1, { img: 'data:image/webp;base64,AAAA', bildNach: 'x.webp' })]); await beide(a, b); a.tun((z) => ({ ...z, rezepte: z.rezepte.map((r) => ({ ...r, img: bild(7) })) })); await beide(a, b); await beide(b, a); for (const g of [a, b]) { assert.equal(g.rez('s-1').img, bild(7)); assert.ok(!g.rez('s-1').bildNach); }
});
test('„Rückgängig“ bei Listen mit Zahlen als Kennung (Mixarium): Stück für Stück, Mengen als Summe', () => {
  const p = (id, wert, von) => ({ id, name: 'N' + id, wert, ...(von ? { von } : {}) }), A = 1766000000001.5, B = 1766000000002.5, vor = [p(A, 2)], nach = [p(A, 2), p(B, 1, { h: 1 })]; assert.deepEqual(nachtragen([p(A, 2), p(9e12, 1)], vor, nach).map((x) => x.id), [A, 9e12, B]);
  assert.deepEqual(nachtragen([p(A, 2)], [p(A, 4)], [p(A, 7, { h: 3 })]), [p(A, 5, { h: 3 })]);
  const k = (l) => [{ id: 1766000000009, titel: 'Fest', posten: l }]; assert.deepEqual(nachtragen(k([p(A, null)]), k([]), k([p(B, null)]))[0].posten.map((x) => x.id), [A, B]);
});
test('Wie lange ein Teil liegt: die Zahl der App geht an den Server, und die Datenschutzerklärung nennt dieselbe', async () => {
  const lies = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), tage = Number(lies('neu/abgleich.mjs').match(/teilTage: (\d+)/)[1]); assert.equal(tage, 15);
  const texte = [...lies('impressum.html').matchAll(/<h3>3a\. [^\n]*<\/h3>\n<p>([^\n]*)<\/p>/g)].map((m) => m[1]); assert.equal(texte.length, 8); for (const t of texte) assert.match(t, new RegExp(`(^|\\D)${tage} ?(Tage|days|дней|天|días|jours|giorni|dias)`), t.slice(0, 60));
  const N = netz(S.adresse), k = await codeKennung(codeForm(ZUGANG)), meta = (b) => JSON.parse(fs.readFileSync(path.join(S.daten, 'briefkasten', crypto.createHash('sha256').update(b.fach).digest('hex'), 'meta.json'), 'utf8')).teilTage;
  const a = await bund(zufallBytes(32)), b = await bund(zufallBytes(32)); await N.anlegen(k, a, tage); await N.anlegen(k, b); assert.equal(meta(a), 15); assert.equal(meta(b), undefined); await assert.rejects(N.anlegen(k, await bund(zufallBytes(32)), 16), (e) => e.art === 'tage');
});
