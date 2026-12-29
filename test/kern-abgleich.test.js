// Abgleich zwischen Geräten (Klaus 29.12.2026): mehrere gestellte Geräte über den echten Briefkasten aus Datei-Post (tests/briefkasten/). Alles erfunden, kein echtes Gerät.
import test from 'node:test';
import assert from 'node:assert/strict';
import { briefkastenStarten } from '../tests/briefkasten/server.mjs';
import { abgleich } from '../kern/abgleich/abgleich.mjs';
import { dazugekommen } from '../kern/abgleich/kueche.mjs';
import { mischen, fest } from '../kern/abgleich/gleich.mjs';
import { normalisiere } from '../kern/modell/rezept.mjs';
import { leererZustand } from '../kern/modell/zustand.mjs';
import { leereKategorien } from '../kern/modell/kategorien.mjs';
import { einkaufsliste } from '../kern/modell/einkauf.mjs';

const ZUGANG = '7K4M-P2QX-9TRB';
const bild = (n) => 'data:image/webp;base64,' + Buffer.from(Array.from({ length: 3000 }, (_, i) => (i * n + n) % 256)).toString('base64');
const R = (uid, name, ings, mehr = {}) => normalisiere({ uid, name, ings: ings.map(([amt, unit, n]) => ({ amt, unit, name: n })), steps: ['Alles mischen.'], servings: 4, cat: 'suppe', created: 1700000000000, ...mehr });
let S; test.before(async () => { S = await briefkastenStarten({ herkunft: 'http://probe', zugang: ZUGANG, mehr: { BRIEFKASTEN_FAECHER: '200' } }); }); test.after(() => S.zu());
const kopie = (x) => (x == null ? x : structuredClone(x));

function geraet(name, rezepte = [], mehr = {}) {
  const lager = new Map(), g = { name, lager, buchName: '', meldungen: [], gesetzt: [], uhr: 0 };
  g.Z = { ...leererZustand(), kategorien: leereKategorien(), plan: {}, planPortionen: {}, notizen: [], einkauf: { posten: [], haken: {}, eigene: [], laeden: { Supermarkt: [] }, laden: 'Supermarkt', zuLaden: {}, zuGruppe: {}, reihen: {} }, rezepte, ...mehr };
  const speicher = { hol: async (k) => kopie(lager.get(k)) ?? null, setz: async (k, w) => void lager.set(k, kopie(w)), weg: async (k) => void lager.delete(k) };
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
  const [a, b] = await paar([R('r-1', 'Eins', [['1', '', 'Ei']], { img: bild(11) })]); a.ek((e) => ({ ...e, eigene: [{ id: 'v', text: 'Hefe' }] })); await a.ab(); S.verfallen(); b.tun((z) => ({ ...z, rezepte: [...z.rezepte, R('r-7', 'Sieben', [['1', '', 'Ei']])] })); await b.ab(); S.verfallen(); await a.ab(); S.verfallen(); await b.ab(); await a.ab(); await b.ab(); gleich(a, b); assert.deepEqual(a.namen(), ['Eins', 'Sieben']); assert.deepEqual(b.zeilen(), ['Hefe']);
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
