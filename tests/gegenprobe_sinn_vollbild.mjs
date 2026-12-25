// Gegenprobe zu tests/smoke_neu_sinn_vollbild.mjs und test/kern-bedeutung-schwelle.test.js (Runde 4c, Klaus 22.12.2026). Je Fall eine Wegwerf-Kopie,
// eine Sabotage, dann der betroffene Teil der Probe (teil 'kern' = der Kern-Test). Jeder Fall muss ROT werden, mit dem Namen seiner Zusicherung.
//   node tests/gegenprobe_sinn_vollbild.mjs · NUR_ANKER=1 … · NUR_FALL=<name> … · PARALLEL=3
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { spawn } from 'node:child_process';
const WURZEL = process.cwd();
const CSS = 'neu/app.css', APP = 'neu/app.mjs', KERN = 'kern/suche/bedeutung.mjs', ZUS = 'neu/zusatz.mjs';
const FAELLE = [
  // 1 · Schwelle
  { teil: '1', name: 'ohne Schwelle (die besten 12)', datei: KERN, alt: 'return t.filter((x) => x.score >= min && x.score >= bester - abstand).slice(0, hoechstens);', neu: 'return t.slice(0, 12);', rot: 'zwei Treffer' },
  { teil: '1', name: 'nur Mindestwert, kein Abstand zum besten', datei: KERN, alt: 'x.score >= min && x.score >= bester - abstand', neu: 'x.score >= min', rot: 'zwei Treffer' },
  { teil: 'kern', name: 'nur Abstand, kein Mindestwert', datei: KERN, alt: 'x.score >= min && x.score >= bester - abstand', neu: 'x.score >= bester - abstand', rot: 'nichts über dem Mindestwert' },
  { teil: 'kern', name: 'mit Synonym-Varianten statt der Frage', datei: KERN, alt: 'const treffer = await match.queryLocal(anfrage, Math.max(1, corpus.length), { corpus, hybrid: true, exclude: true });', neu: 'const treffer = await match.queryLocalMulti([anfrage], Math.max(1, corpus.length), { corpus, hybrid: true, exclude: true });', rot: 'mit der Frage selbst' },
  { teil: 'kern', name: '„ohne …“ nicht ausgeschlossen', datei: KERN, alt: '{ corpus, hybrid: true, exclude: true });\n  /* ohne (Klaus', neu: '{ corpus, hybrid: true });\n  /* ohne (Klaus', rot: 'mit der Frage selbst' },
  // 1b · oben und eingeklappt (Hauptsitzung 22.12.2026: nichts verschwindet still)
  { teil: '1', name: 'ohne den eingeklappten Teil', datei: ZUS, alt: "const wenigerHtml = weniger.length ?", neu: "const wenigerHtml = false ?", rot: 'Weniger passend · 10' },
  { teil: '1', name: 'der Kern gibt unten nichts zurück', datei: KERN, alt: '.slice(0, Math.max(0, bis - oben.length)).map((t) => t.id);', neu: '.slice(0, 0).map((t) => t.id);', rot: 'Weniger passend · 10' },
  { teil: '1', name: 'Rangfolge nur ab dem Boden 0,80', datei: KERN, alt: "      rang = c.map((it) => ({ id: it.anchorId, kos: match.match(qv, it.passageVec) }));", neu: '', rot: 'Fremdes: oben nichts' },
  { teil: 'kern', name: 'unten ohne Ausschluss-Filter', datei: KERN, alt: "const c = ex && typeof match.applyExclusions === 'function' ? match.applyExclusions(corpus, ex, (it) => it.text || it.label) : corpus;", neu: 'const c = corpus;', rot: 'Ausschluss-Filter gilt auch unten' },
  { teil: 'kern', name: 'unten nicht nach Kosinus sortiert', datei: KERN, alt: '.sort((a, b) => b.kos - a.kos).slice(0, Math.max(0, bis - oben.length))', neu: '.slice(0, Math.max(0, bis - oben.length))', rot: 'Rangfolge' },
  { teil: '1', name: 'oben und unten doppelt', datei: KERN, alt: "rang.filter((t) => t.id && !da.has(t.id) && Number.isFinite(t.kos))", neu: "rang.filter((t) => t.id && Number.isFinite(t.kos))", rot: 'ohne die Treffer von oben' },
  { teil: '1', name: 'Statuszeile ohne „weniger passend“', datei: APP, alt: "      + (rest ? ' · ' + fuelle(L('{0} weniger passend', '{0} less fitting'), rest) : '');", neu: "      + '';", rot: 'nennt beides' },
  { teil: '1', name: 'eingeklappter Teil steht offen', datei: ZUS, alt: '<details class="mehr" id="sinn-weniger">', neu: '<details class="mehr" id="sinn-weniger" open>', rot: 'darunter eingeklappt' },
  { teil: '1', name: 'kein Hinweis bei „passt zu“', datei: ZUS, alt: 'const passt = !da && istPasstFrage(s.frage) ?', neu: 'const passt = false ?', rot: 'KI prüft' },
  // 2 · Unterbrechung
  { teil: '2', name: 'Wieder-Zeigen verwirft nichts', datei: APP, alt: "if (sem.laden === l && l.zuletzt() < zurueck) l.abbrechen('unterbrochen');", neu: '', rot: 'Wieder-Zeigen' },
  { teil: '2', name: 'Modul 03 nicht frisch geladen', datei: APP, alt: "try { await semFrisch('../sbkim/'); } catch", neu: 'try { } catch', rot: 'zweite Versuch' },
  { teil: '2', name: 'kein Wächter', datei: APP, alt: '{ frist: semFrist() }', neu: '{ frist: 1e9 }', rot: 'Wächter' },
  { teil: '2', name: 'kein automatischer zweiter Versuch', datei: APP, alt: 'sem.nochmal < 1 &&', neu: 'sem.nochmal < 0 &&', rot: 'Wieder-Zeigen' },
  { teil: '2', name: 'kein Knopf in der Statuszeile', datei: APP, alt: "'Meaning search is not available right now. Word search keeps working.'), true);", neu: "'Meaning search is not available right now. Word search keeps working.'), false);", rot: 'Erneut versuchen' },
  { teil: '2', name: 'Meldung ohne „Erneut versuchen“', datei: APP, alt: "'The meaning search could not be loaded.'), L('Erneut versuchen', 'Try again'), () => A['sinn-erneut']());", neu: "'The meaning search could not be loaded.'));", rot: 'bietet „Erneut versuchen“' },
  // 3 · Vollbild am Handy
  { teil: '3', name: 'Kopfleiste und Griff bleiben', datei: CSS, alt: ' body.nur-schmal .kopf,body.nur-schmal .fl{display:none!important}', neu: '', rot: 'Kopfleiste und fliegende Leiste sind weg' },
  { teil: '3', name: 'Klasse nicht gesetzt', datei: APP, alt: "document.body.classList.toggle('nur-schmal', !breit() && s.ansicht === 'rezept' && s.nurDies);", neu: '', rot: 'Kopfleiste und fliegende Leiste sind weg' },
  { teil: '3', name: 'Zurück-Geste beendet es nicht', datei: APP, alt: "if (s.nurDies && !breit() && !e.state?.nur) { s.nurDies = false; zeichne(); return; }", neu: '', rot: 'Zurück-Geste' },
  { teil: '3', name: 'Esc beendet es nicht', datei: APP, alt: " else if (s.nurDies && !breit() && !$('fensterort').innerHTML) A.vollbild();", neu: '', rot: 'Esc' },
  { teil: '3', name: 'Knopf lässt einen Schritt im Verlauf liegen', datei: APP, alt: '    if (!breit() && !an && history.state?.nur) { s.nurDies = false; nurZurueck = true; history.back(); zeichne(); return; }', neu: '', rot: 'verwaister Schritt' },
];
const nur = process.env.NUR_FALL || '', faelle = FAELLE.filter((f) => !nur || f.name.includes(nur));
const stellen = (f) => f.stellen || [{ datei: f.datei, alt: f.alt, neu: f.neu }];
let tot = 0;
for (const f of faelle) for (const s of stellen(f)) { const n = readFileSync(join(WURZEL, s.datei), 'utf8').split(s.alt).length - 1; if (n !== 1) { tot++; console.log(`  ✗ TOTER ANKER (${n}×): ${f.name} — ${s.datei}: ${s.alt.slice(0, 60)}`); } }
if (process.env.NUR_ANKER) { console.log(`\n${faelle.length} Fälle · ${tot} tote Anker`); process.exit(tot ? 1 : 0); }
const lauf = (cwd, teil) => new Promise((fertig) => { let aus = ''; const k = teil === 'kern' ? spawn('node', ['--test', 'test/kern-bedeutung-schwelle.test.js'], { cwd }) : spawn('node', ['tests/smoke_neu_sinn_vollbild.mjs'], { cwd, env: { ...process.env, WURZEL: cwd, NUR: teil } }); k.stdout.on('data', (d) => { aus += d; }); k.stderr.on('data', (d) => { aus += d; }); k.on('close', (c) => fertig({ c, aus })); });
let gefangen = 0, durch = 0, gestolpert = 0;
async function fall(f) {
  const ort = mkdtempSync(join(tmpdir(), 'gegenprobe-sinn-'));   /* jede Kopie hat ihre eigenen Ablagen */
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
