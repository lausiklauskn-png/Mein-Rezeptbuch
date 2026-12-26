// Gegenprobe zu tests/smoke_neu_sinn_wort.mjs und den ohne-Fällen in test/kern-bedeutung-schwelle.test.js (Auftrag R7, Klaus 25.12.2026). Je Fall
// eine Wegwerf-Kopie, eine Sabotage, dann der betroffene Teil der Probe (teil 'kern' = der Kern-Test). Jeder Fall muss ROT werden, mit dem Namen seiner Zusicherung.
//   node tests/gegenprobe_sinn_wort.mjs · NUR_ANKER=1 … · NUR_FALL=<name> … · PARALLEL=3
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { spawn } from 'node:child_process';
const WURZEL = process.cwd();
const CSS = 'neu/app.css', APP = 'neu/app.mjs', KERN = 'kern/suche/bedeutung.mjs', ZUS = 'neu/zusatz.mjs';
const FAELLE = [
  { teil: '4', name: 'Worttreffer nicht nach Passung', datei: APP, alt: "    const tr = wortFolge(finde(s.frage));", neu: "    const tr = finde(s.frage);", rot: 'neu gezeichnet bei derselben Frage' },
  /* benannte Grenze: E.sinn in wortFolge und das Zurücksetzen von sem.fuer beim Ausschalten decken einander – ein gemeinsamer Fall */
  { teil: '4', name: 'nach Passung auch bei Sinn-Suche aus', stellen: [{ datei: APP, alt: "const wortFolge = (tr) => (E.sinn && sem.korpus?.length && sem.kos &&", neu: "const wortFolge = (tr) => (sem.kos &&" }, { datei: APP, alt: "if (E.sinn) { E.sinn = false; sem.ids = []; sem.weniger = []; sem.fuer = '';", neu: "if (E.sinn) { E.sinn = false; sem.ids = []; sem.weniger = [];" }], rot: 'Sinn-Suche ausgeschaltet: wieder die eigene' },
  { teil: '4', name: 'umsortiert durch Neuzeichnen', datei: APP, alt: "    if (s.ansicht === 'start' && nWort && $('sinn-teil')) { wortUmsortieren();", neu: "    if (false) {", rot: 'dieselben Elemente, nur umgestellt' },
  { teil: 'kern', name: 'ohne Wert vorn statt hinten', datei: KERN, alt: 'return [...mit, ...ohne].map((x) => x.r);', neu: 'return [...ohne, ...mit].map((x) => x.r);', rot: 'nachPassung' },
  { teil: '1', name: 'Bedeutung wieder nur ohne Worttreffer', datei: APP, alt: "return E.sinn && sem.fuer === s.frage.trim().toLowerCase() ?", neu: "return E.sinn && !wort.length && sem.fuer === s.frage.trim().toLowerCase() ?", rot: 'danach kommen Bedeutungstreffer' },
  { teil: '1', name: 'die App gibt die Worttreffer nicht an den Kern', datei: APP, alt: "{ ohne: wort.map((r) => r.uid) }", neu: '{}', rot: '„Weniger passend“ mit Worttreffern' },   /* bis R8: „füllt bis 12“ */
  { teil: 'kern', name: 'der Kern lässt Worttreffer unten stehen', datei: KERN, alt: 'da = new Set([...oben, ...weg]);', neu: 'da = new Set(oben);', rot: 'ohne: Worttreffer fallen' },   /* seit R8 im Kern-Test: unten ist gedeckelt, und sinnTreffer filtert im Browser ohnehin (benannte Grenze: die beiden decken einander dort) */
  { teil: 'kern', name: 'der Kern lässt Worttreffer oben stehen', datei: KERN, alt: ".filter((id) => id && !weg.has(id))", neu: '.filter((id) => id)', rot: 'ohne: Worttreffer fallen' },
  /* benannte Grenze: der Filter in sinnTreffer und der im Kern decken einander oben – nur zusammen sabotiert sieht der Browser ein Doppel */
  { teil: '1', name: 'oben doppelt (Kern und App ohne Filter)', stellen: [{ datei: KERN, alt: ".filter((id) => id && !weg.has(id))", neu: '.filter((id) => id)' }, { datei: APP, alt: 'welche.filter((u) => !da.has(u)).map(rezept)', neu: 'welche.map(rezept)' }], rot: 'nichts doppelt' },
  { teil: 'kern', name: 'Schwelle am besten Nicht-Worttreffer gemessen', datei: KERN, alt: 'const oben = sinnAuswahl(treffer, wahl)', neu: 'const oben = sinnAuswahl(treffer.filter((t) => !weg.has(t.anchorId)), wahl)', rot: 'besten Treffer ÜBERHAUPT' },
  { teil: '1', name: 'Überschrift bleibt „Nach Bedeutung“', datei: ZUS, alt: "<h2>${titel ? esc(titel) : L('Nach Bedeutung', 'By meaning')}</h2>", neu: "<h2>${L('Nach Bedeutung', 'By meaning')}</h2>", rot: 'Passt auch nach Bedeutung' },
  { teil: '1', name: 'alles wird neu gezeichnet', datei: APP, alt: "if (s.ansicht === 'start' && nWort && $('sinn-teil'))", neu: "if (false)", rot: 'dieselben Elemente' },
  { teil: '1', name: 'Statuszeile ohne die Zahl nach Wort', datei: APP, alt: "sem.status = (nWort ?", neu: "sem.status = (false ?", rot: 'nennt beides' },
  /* benannte Grenze: die Riegel in semPlanen und semLauf decken einander (semLauf kommt nur über semPlanen dorthin) – ein gemeinsamer Fall */
  { teil: '2', name: 'mit Worttreffern lädt das Modell', stellen: [{ datei: APP, alt: "  if (finde(s.frage).length && !sem.korpus?.length) { sem.ids = []; sem.weniger = []; sem.fuer = ''; semStatus(''); return; }", neu: '' }, { datei: APP, alt: '  if (finde(s.frage).length && !sem.korpus?.length) return;', neu: '' }], rot: 'init nicht gerufen' },
];
const nur = process.env.NUR_FALL || '', faelle = FAELLE.filter((f) => !nur || f.name.includes(nur));
const stellen = (f) => f.stellen || [{ datei: f.datei, alt: f.alt, neu: f.neu }];
let tot = 0;
for (const f of faelle) for (const s of stellen(f)) { const n = readFileSync(join(WURZEL, s.datei), 'utf8').split(s.alt).length - 1; if (n !== 1) { tot++; console.log(`  ✗ TOTER ANKER (${n}×): ${f.name} — ${s.datei}: ${s.alt.slice(0, 60)}`); } }
if (process.env.NUR_ANKER) { console.log(`\n${faelle.length} Fälle · ${tot} tote Anker`); process.exit(tot ? 1 : 0); }
const lauf = (cwd, teil) => new Promise((fertig) => { let aus = ''; const k = teil === 'kern' ? spawn('node', ['--test', 'test/kern-bedeutung-schwelle.test.js'], { cwd }) : spawn('node', ['tests/smoke_neu_sinn_wort.mjs'], { cwd, env: { ...process.env, WURZEL: cwd, NUR: teil } }); k.stdout.on('data', (d) => { aus += d; }); k.stderr.on('data', (d) => { aus += d; }); k.on('close', (c) => fertig({ c, aus })); });
let gefangen = 0, durch = 0, gestolpert = 0;
async function fall(f) {
  const ort = mkdtempSync(join(tmpdir(), 'gegenprobe-sinnwort-'));   /* jede Kopie hat ihre eigenen Ablagen */
  try {
    for (const d of ['neu', 'kern', 'ausgaben', 'icons', 'beispiele', 'assets', 'sbkim', 'tests', 'test', 'package.json']) if (existsSync(join(WURZEL, d))) cpSync(join(WURZEL, d), join(ort, d), { recursive: true, filter: (q) => !q.includes('node_modules') });
    for (const s of stellen(f)) { const p = join(ort, s.datei), t = readFileSync(p, 'utf8'); if (t.split(s.alt).length !== 2) { tot++; console.log(`  ✗ TOTER ANKER: ${f.name}`); return; } writeFileSync(p, t.replace(s.alt, s.neu)); }
    const r = await lauf(ort, f.teil), rote = r.aus.split('\n').filter((z) => /✗ ROT|^not ok/.test(z));
    if (!rote.length && r.c === 0) { durch++; console.log(`  ✗ DURCHGERUTSCHT: ${f.name}`); }
    else if (rote.some((z) => z.includes(f.rot))) { gefangen++; console.log(`  ✓ gefangen: ${f.name}`); }
    else { gestolpert++; console.log(`  ✗ ROT AUS FALSCHEM GRUND: ${f.name} — ${rote.slice(0, 2).join(' | ').slice(0, 300) || 'Rückgabe ' + r.c}`); }
  } finally { rmSync(ort, { recursive: true, force: true }); }
}
const schlange = [...faelle], P = +(process.env.PARALLEL || 3);
await Promise.all(Array.from({ length: P }, async () => { while (schlange.length) await fall(schlange.shift()); }));
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${gestolpert} aus falschem Grund · ${tot} tote Anker`);
process.exitCode = durch || gestolpert || tot ? 1 : 0;
