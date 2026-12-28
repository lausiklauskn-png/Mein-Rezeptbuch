// Gegenprobe zu tests/smoke_neu_sinn_lesen.mjs und test/kern-sinn-lesen.test.js (Auftrag R8, Klaus 26.12.2026). Je Fall eine Wegwerf-Kopie, eine
// Sabotage, dann der betroffene Teil der Probe (teil 'kern' = der Kern-Test). Jeder Fall muss ROT werden, mit dem Namen seiner Zusicherung.
//   node tests/gegenprobe_sinn_lesen.mjs · NUR_ANKER=1 … · NUR_FALL=<name> … · PARALLEL=3
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { spawn } from 'node:child_process';
const WURZEL = process.cwd();
const APP = 'neu/app.mjs', LES = 'neu/sinn-lesen.mjs', KERN = 'kern/suche/bedeutung.mjs', ABL = 'kern/oberflaeche/modellablage.mjs';
const FAELLE = [
  { teil: 'kern-schwelle', name: 'mit Worttreffern unten auch unter dem Boden', datei: KERN, alt: '(!mitWort || t.kos >= SINN_BODEN)', neu: 'true', rot: 'ohne: Worttreffer fallen' },
  { teil: 'kern-schwelle', name: 'mit Worttreffern unten ohne Deckel', datei: KERN, alt: 'platz = mitWort ? Math.min(SINN_WENIGER_WORT, Math.max(0, bis - oben.length)) :', neu: 'platz = mitWort ? Math.max(0, bis - oben.length) :', rot: 'höchstens SINN_WENIGER_WORT unten' },
  { teil: 'kern-schwelle', name: 'leerer Korpus fragt trotzdem', datei: KERN, alt: "  if (!corpus || !corpus.length) return { oben: [], weniger: [] };", neu: '', rot: 'leerer Korpus' },
  { teil: 'kern', name: 'Fortschritt nur beim Einbetten', datei: KERN, alt: "    fortschritt?.(i + 1, rezepte.length, { fehler });   /* auch für behaltene", neu: "    if (0) fortschritt?.(i + 1, rezepte.length, { fehler });   /* auch für behaltene", rot: 'behaltene Vektoren' },
  { teil: '6', name: 'Meldung ohne Zahl', datei: LES, alt: "semStatus(''); melde(fuelle(L('Sinn-Suche bereit · {0} Rezepte gelesen', 'Meaning search ready · {0} recipes read'), sem.korpus?.length || 0));", neu: "semStatus(''); melde('Sinn-Suche bereit');", rot: 'nach Aus/An' },
  { teil: '7', name: 'Suche ohne Frist', datei: APP, alt: 'const st = await semMitFrist(sucheBedeutungStufen(', neu: 'const st = await ((x) => x)(sucheBedeutungStufen(', rot: 'nach der Frist' },
  { teil: '8', name: 'kein Hinweis ohne Treffer', datei: APP, alt: 'const st = sinnTreffer(tr), passt = E.sinn && !st.length && istPasstFrage(s.frage) ?', neu: 'const st = sinnTreffer(tr), passt = false ?', rot: 'Hinweis auf „KI prüft“' },
  { teil: 'kern', name: 'korpus zählt keine Fehlschläge', datei: KERN, alt: '        fehler++; if (!fehlerText)', neu: '        if (!fehlerText)', rot: 'zählt Fehlschläge' },
  { teil: 'kern', name: 'kein Fortschritt beim Scheitern', datei: KERN, alt: "fortschritt?.(i + 1, rezepte.length, { fehler }); continue; }", neu: 'continue; }', rot: 'zählt Fehlschläge' },
  { teil: 'kern', name: 'ein leerer Vektor zählt als gelungen', datei: KERN, alt: " if (!roh || !(roh.length > 0)) throw new Error('leerer Vektor');", neu: '', rot: 'leerer Vektor' },
  { teil: 'kern', name: 'Cache-Nachschau ohne has (legt den Cache an)', datei: KERN, alt: "typeof caches.has !== 'function' || !(await caches.has(MODELL_CACHE))", neu: "typeof caches.open !== 'function'", rot: 'modellImCache' },
  { teil: 'kern', name: 'Cache-Nachschau prüft nur die erste Datei', datei: KERN, alt: 'for (const d of MODELL_DATEIEN) if', neu: 'for (const d of MODELL_DATEIEN.slice(0, 1)) if', rot: 'modellImCache' },
  { teil: 'kern', name: 'liegtDa ohne Größe', datei: ABL, alt: "if (!i || !i.da || Number(i.groesse) !== n) return false;", neu: 'if (!i || !i.da) return false;', rot: 'liegtDa' },
  { teil: '1', name: 'alle gescheitert: trotzdem bereit', datei: LES, alt: "    if (k.gesamt && k.fehler >= k.gesamt) { sem.korpus = null; sem.sig = ''; throw semLesenFehler(k); }\n", neu: '', rot: 'Keines von 42' },   /* „kein bereit“ hält auch der Teil-Riegel (42 von 42); gefallen ist die Zahl */
  { teil: '1', name: 'einige gescheitert: nicht gemeldet', datei: LES, alt: "sem.teil = k.fehler ? semTeilText(k) : '';", neu: "sem.teil = '';", rot: 'scheitern einige' },
  { teil: '1', name: 'mit Fehlschlägen trotzdem eine Signatur', datei: LES, alt: "sem.sig = k.fehler ? '' : sig;", neu: 'sem.sig = sig;', rot: 'die nächste Suche versucht' },
  { teil: '1', name: 'Meldung ohne Grund', datei: LES, alt: "const semGrund = (k) => String(k.fehlerText || '').slice(0, 160);", neu: "const semGrund = () => '';", rot: 'den Grund' },
  { teil: '1', name: 'Statuszeile der Suche ohne Lesefehler', datei: APP, alt: 'semStatus(f?.lesen || f?.frist ? f.message : f?.art ?', neu: 'semStatus(f?.frist ? f.message : f?.art ?', rot: 'Statuszeile mit Zahl' },
  { teil: '1', name: 'beim Scheitern kein Lesen zu sehen', datei: LES, alt: "semStatus(t); w?.text(t); w?.anteil(", neu: "semStatus(t); w?.anteil(", rot: 'das Lesen ist sichtbar' },
  { teil: '2', name: 'kein Neuladen vom Gerät', datei: LES, alt: '        r = await neuVom(false);\n', neu: '', rot: 'vom Gerät' },
  { teil: '2', name: 'Netz ohne Frage', datei: LES, alt: "!sem.geheilt && await c.frage(", neu: "!sem.geheilt && await (async () => true)(", rot: 'Frage' },
  { teil: '2', name: 'Netz behält den Ordner', datei: LES, alt: "if (netz) { sem.ohneOrdner = true; try { delete globalThis.SBKIM_MODEL_ROOT; } catch { globalThis.SBKIM_MODEL_ROOT = undefined; } }", neu: 'if (netz) { sem.ohneOrdner = true; }', rot: 'ohne Ordner geladen' },
  { teil: '2', name: 'Frage auch beim Start', datei: LES, alt: 'await semBereit({ heilen: false, vorbereitet: vor });', neu: 'await semBereit({ vorbereitet: vor });', rot: 'Start: keine Frage' },
  { teil: '1', name: 'Frage auch ohne Ordner', datei: LES, alt: 'const netz = heilen && ausOrdner && !sem.geheilt', neu: 'const netz = heilen && !sem.geheilt', rot: 'ohne Ordner keine Frage' },
  { teil: '9', name: 'keine Frist je Einbettung', datei: LES, alt: 'const einbetten = (t) => mitWachfrist(window.SbkimEmbedding.embedPassage(t), einbettFrist(), { fehler: haengt });', neu: 'const einbetten = (t) => window.SbkimEmbedding.embedPassage(t);', rot: 'Hängen' },
  { teil: '9', name: 'Hängen bricht das Lesen nicht ab', datei: KERN, alt: 'catch (f) { if (f && f.abbruch) throw f;', neu: 'catch (f) {', rot: 'Hängen' },
  { teil: '9', name: 'alter Worker bleibt', datei: KERN, alt: 'export function frischLaden(basis, doc = document, w = window) {\n  alteWorkerBeenden();', neu: 'export function frischLaden(basis, doc = document, w = window) {', rot: 'Worker' },
  { teil: '10', name: 'Frist zählt auch verborgen', datei: KERN, alt: "const verborgen = () => !!doc && doc.visibilityState === 'hidden';", neu: 'const verborgen = () => false;', rot: 'verborgen' },
  { teil: '1', name: 'das Lese-Modul liegt auf dem Startweg', datei: APP, alt: "import { sucheBedeutungStufen, frischLaden as semFrisch, istPasstFrage, nachPassung, mitWachfrist } from '../kern/suche/bedeutung.mjs';", neu: "import { sucheBedeutungStufen, frischLaden as semFrisch, istPasstFrage, nachPassung, mitWachfrist } from '../kern/suche/bedeutung.mjs'; import './sinn-lesen.mjs';", rot: 'beim Start nicht geladen' },
  { teil: '3', name: 'kein Lesen beim Start', datei: APP, alt: "  if (E.sinn) setTimeout(() => (globalThis.requestIdleCallback", neu: "  if (false) setTimeout(() => (globalThis.requestIdleCallback", rot: 'nach dem Start, ohne Tipp' },
  { teil: '3', name: 'der Cache zählt nicht als „auf dem Gerät“', datei: LES, alt: 'return modellImCache(); }', neu: 'return false; }', rot: 'nach dem Start, ohne Tipp' },
  { teil: '3', name: 'Lesen beim Start ohne Fortschritt im Balken', datei: LES, alt: "semStatus(t); w?.text(t); w?.anteil(o.zuLesen < n ? (o.gelesen + (o.fehler || 0)) / o.zuLesen : (n ? i / n : null)); } });", neu: "semStatus(t); } });", rot: 'Fortschritt ist sichtbar' },
  { teil: '4', name: 'Start liest auch ohne Modell', datei: LES, alt: '      if (vor.zuLesen && !(await semModellDa())) return;\n', neu: '', rot: 'Modul 03 wird nicht geholt' },
  { teil: '5', name: 'das Modell startet bei jeder Suche neu', datei: LES, alt: 'if (window.SbkimEmbedding?.isReady?.()) return;   /* einmal je Ladung', neu: 'if (false) return;   /* einmal je Ladung', rot: 'nicht bei jeder Suche neu gestartet' },
  { teil: '5', name: 'die Suche rechnet nach einer Änderung nicht nach', datei: LES, alt: 'if (sem.korpus?.length && sem.sig === sig && (!suche ||', neu: 'if (sem.korpus?.length && (!suche ||', rot: 'das neue Rezept steht unter den Treffern' },
];
const nur = process.env.NUR_FALL || '', faelle = FAELLE.filter((f) => !nur || f.name.includes(nur));
const stellen = (f) => f.stellen || [{ datei: f.datei, alt: f.alt, neu: f.neu }];
let tot = 0;
for (const f of faelle) for (const s of stellen(f)) { const n = readFileSync(join(WURZEL, s.datei), 'utf8').split(s.alt).length - 1; if (n !== 1) { tot++; console.log(`  ✗ TOTER ANKER (${n}×): ${f.name} — ${s.datei}: ${s.alt.slice(0, 60)}`); } }
if (process.env.NUR_ANKER) { console.log(`\n${faelle.length} Fälle · ${tot} tote Anker`); process.exit(tot ? 1 : 0); }
const lauf = (cwd, teil) => new Promise((fertig) => { let aus = ''; const k = teil === 'kern' ? spawn('node', ['--test', 'test/kern-sinn-lesen.test.js'], { cwd }) : teil === 'kern-schwelle' ? spawn('node', ['--test', 'test/kern-bedeutung-schwelle.test.js'], { cwd }) : spawn('node', ['tests/smoke_neu_sinn_lesen.mjs'], { cwd, env: { ...process.env, WURZEL: cwd, NUR: teil } }); k.stdout.on('data', (d) => { aus += d; }); k.stderr.on('data', (d) => { aus += d; }); k.on('close', (c) => fertig({ c, aus })); });
let gefangen = 0, durch = 0, gestolpert = 0;
async function fall(f) {
  const ort = mkdtempSync(join(tmpdir(), 'gegenprobe-sinnlesen-'));   /* jede Kopie hat ihre eigenen Ablagen */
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
