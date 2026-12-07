// Gegenprobe zur Einzeldatei (Hinweis aus dem Mixarium, 07.12.2026: „Ersetzen“ mit einer Einzeldatei löschte die Karten). Je Fall eine Wegwerf-Kopie,
// eine Sabotage, dann die Kern-Probe. Jeder Fall muss ROT werden, mit dem Namen seiner Zusicherung.
//   node tests/gegenprobe_einzeln.mjs · NUR_ANKER=1 … · NUR_FALL=<teil des Namens> …
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join, resolve } from 'node:path';
import { spawn } from 'node:child_process';
const WURZEL = process.cwd(), KLON = process.env.WFPDF_KLON || resolve(WURZEL, '..', 'Workflow-PDF');
const FAELLE = [
  { name: 'Ersetzen ohne Ausnahme', datei: 'kern/sicherung/sicherung.mjs', alt: "  if (weise === 'ersetzen' && eingang.einzeln) {", neu: "  if (false) {", probe: 'kern-tresor', rot: 'Einzeldatei + „Ersetzen“' },
  { name: 'keine Marke beim Schreiben', datei: 'kern/sicherung/sicherung.mjs', alt: '  return { ...rest, einzeln: true };', neu: '  return { ...rest, menu: [], einkauf: null, plan: null };', probe: 'kern-tresor', rot: 'Ein Rezept als Sicherung' },
  { name: 'alte Dateien nicht erkannt', datei: 'kern/sicherung/sicherung.mjs', alt: "  return Array.isArray(d.recipes) && d.recipes.length === 1 &&", neu: "  return false &&", probe: 'kern-tresor', rot: 'Einzeldatei + „Ersetzen“' },
  { name: 'eigene Ordner gehen verloren', datei: 'kern/sicherung/sicherung.mjs', alt: 'ordner: [...z.ordner, ...eingang.ordner.filter((o) => !oIds.has(String(o.id)))],', neu: 'ordner: eingang.ordner,', probe: 'kern-tresor', rot: 'Einzeldatei + „Ersetzen“' },
];
const PROBE = { browser: ['node', ['tests/smoke_neu_kosten.mjs']], 'kern-bon': ['node', ['--test', 'test/kern-bon.test.js']], 'kern-tresor': ['node', ['--test', 'test/kern-tresorordner.test.js']],
  android: ['node', ['--test', 'test/paket-android-teilen.test.js']], windows: ['node', ['--test', 'test/paket-windows-dateien.test.js']] };
const nur = process.env.NUR_FALL || '', faelle = FAELLE.filter((f) => !nur || f.name.includes(nur));

let tot = 0;
for (const f of faelle) { const n = readFileSync(join(WURZEL, f.datei), 'utf8').split(f.alt).length - 1; if (n !== 1) { tot++; console.log(`  ✗ TOTER ANKER (${n}×): ${f.name} — ${f.datei}`); } }
if (process.env.NUR_ANKER) { console.log(`\n${faelle.length - tot} Anker gut · ${tot} tote Anker`); process.exit(tot ? 1 : 0); }

const lauf = (befehl, args, cwd) => new Promise((fertig) => { let aus = ''; const k = spawn(befehl, args, { cwd, env: { ...process.env, WURZEL: cwd, WFPDF_KLON: KLON } }); k.stdout.on('data', (d) => { aus += d; }); k.stderr.on('data', (d) => { aus += d; }); k.on('close', (c) => fertig({ c, aus })); });
let gefangen = 0, durch = 0, gestolpert = 0;
for (const f of faelle) {
  const ort = mkdtempSync(join(tmpdir(), 'gegenprobe-einzeln-'));   /* jede Kopie hat ihre eigenen Ablagen: zwei Läufe teilen nichts */
  try {
    for (const d of ['neu', 'kern', 'ausgaben', 'icons', 'beispiele', 'assets', 'sbkim', 'tests', 'test', 'paket', 'tools', 'package.json']) if (existsSync(join(WURZEL, d))) cpSync(join(WURZEL, d), join(ort, d), { recursive: true, filter: (q) => !q.includes('node_modules') });
    const p = join(ort, f.datei), t = readFileSync(p, 'utf8'); if (t.split(f.alt).length !== 2) { tot++; console.log(`  ✗ TOTER ANKER: ${f.name}`); continue; }
    writeFileSync(p, t.replace(f.alt, f.neu));
    const [b, a] = PROBE[f.probe], r = await lauf(b, a, ort);
    const rote = r.aus.split('\n').filter((z) => /✗ ROT|not ok|✖/.test(z));
    if (!rote.length && r.c === 0) { durch++; console.log(`  ✗ DURCHGERUTSCHT: ${f.name}`); }
    else if (rote.some((z) => z.includes(f.rot))) { gefangen++; console.log(`  ✓ gefangen: ${f.name}`); }
    else { gestolpert++; console.log(`  ✗ ROT AUS FALSCHEM GRUND: ${f.name} — ${rote.slice(0, 2).join(' | ') || 'Rückgabe ' + r.c}`); }
  } finally { rmSync(ort, { recursive: true, force: true }); }
}
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${gestolpert} aus falschem Grund · ${tot} tote Anker`);
process.exitCode = durch || gestolpert || tot ? 1 : 0;
