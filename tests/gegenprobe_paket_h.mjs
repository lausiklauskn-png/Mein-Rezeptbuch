// Gegenprobe zu Paket H (Klaus 08.12.2026): Buch umbenennen in der Bibliothek, Text/Link teilen in der APK. Je Fall eine Wegwerf-Kopie, eine
// Sabotage an genau einer Stelle, dann die Probe. Jeder Fall muss ROT werden, und zwar mit dem NAMEN seiner Zusicherung (eine andere rote
// Zeile oder ein Absturz zählt als „aus falschem Grund“).
//   node tests/gegenprobe_paket_h.mjs              alle Fälle
//   NUR_ANKER=1 node tests/gegenprobe_paket_h.mjs  nur prüfen, dass jeder Anker genau einmal trifft (Sekunden)
//   NUR_FALL=<teil des Namens> …                   nur passende Fälle
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { spawn } from 'node:child_process';
const WURZEL = process.cwd(), ELECTRON = process.env.ELECTRON || '';
const K = 'kern/oberflaeche/tresorordner.mjs', D = 'kern/oberflaeche/dateiausgabe.mjs', BI = 'neu/bibliothek.mjs';
const FAELLE = [
  /* Umbenennen: Kern */
  { name: 'alte Datei bleibt (Kern)', datei: K, alt: '      } else await zieh(echt, nach);', neu: '      } else await nativ.schreibe(`${ordB}/${nach}`, await nativ.lies(`${ordB}/${echt}`));', probe: 'node-bib', rot: 'Umbenennen: genau eine Datei' },
  { name: 'alte Datei bleibt (Browser)', datei: K, alt: '      } else await zieh(echt, nach);', neu: '      } else await nativ.schreibe(`${ordB}/${nach}`, await nativ.lies(`${ordB}/${echt}`));', probe: 'browser-bib', rot: 'genau eine Datei mit dem neuen Namen' },
  { name: 'Doppelname überschreibt (Kern)', datei: K, alt: "      if (l.some((x) => x !== echt && klein(x) === klein(nach))) return { art: 'da', name: nach.slice(0, -5) };\n", neu: '', probe: 'node-bib', rot: 'Umbenennen auf einen vergebenen Namen' },
  { name: 'Doppelname überschreibt (Browser)', datei: K, alt: "      if (l.some((x) => x !== echt && klein(x) === klein(nach))) return { art: 'da', name: nach.slice(0, -5) };\n", neu: '', probe: 'browser-bib', rot: 'vergebener Name: es wird gefragt' },
  { name: 'Groß/Klein ohne Zwischennamen', datei: K, alt: '      if (klein(echt) === klein(nach)) {', neu: '      if (false) {', probe: 'node-bib', rot: 'nur in Groß/Klein' },
  { name: 'Tür ohne verschiebe wirft', datei: K, alt: "      if (!nativ?.verschiebe) return { art: 'kann-nicht' };\n", neu: '', probe: 'node-bib', rot: 'Eine Tür ohne verschiebe' },
  { name: 'Folge zieht nicht mit (Kern)', datei: K, alt: '(String(n).toLowerCase() === String(alt).toLowerCase() ? neu : n)', neu: 'n', probe: 'node-bib', rot: 'folgeUmbenennen' },
  /* Umbenennen: App */
  { name: 'Folge nicht mitgezogen', datei: BI, alt: '      E().bibFolge = app.m().folgeUmbenennen(E().bibFolge, r.alt, r.name);\n', neu: '', probe: 'browser-bib', rot: 'die Folge zieht mit' },
  { name: 'offenes Buch nicht mitgezogen', datei: BI, alt: "if (String(E().buch?.name || '').toLowerCase() === r.alt.toLowerCase()) E().buch = { ...E().buch, name: r.name };", neu: '', probe: 'browser-bib', rot: 'das offene Buch heißt jetzt Aperitivo' },
  { name: 'Rechtsklick tut nichts', datei: BI, alt: '    umbenennenFenster(el.dataset.buch);\n', neu: '', probe: 'browser-bib', rot: 'Rechtsklick (Maus) öffnet' },
  { name: 'offenes Buch ohne Umbenennen', datei: BI, alt: '<div class="reihe"><button class="knopf" data-a="bib-umbenennen"', neu: '<div class="reihe"><button class="knopf" data-a="x"', probe: 'browser-bib', rot: 'ein Tipp aufs offene Buch bietet' },
  /* Umbenennen: Android */
  { name: 'Android ohne renameDocument', datei: 'paket/android/TresorOrdnerPlugin.java.vorlage', alt: 'try { bewegt = DocumentsContract.renameDocument(cr(), quelle, zn); }', neu: 'try { bewegt = null; }', probe: 'node-paket', rot: 'TresorOrdner.verschiebe benennt' },
  /* Teilen */
  { name: 'APK teilt in die Zwischenablage (Kern)', datei: D, alt: "try { await br('teileText', { text: t, titel: String(titel || '') }); return { art: 'geteilt' }; }", neu: "try { throw Object.assign(new Error('x'), { code: 'UNIMPLEMENTED' }); }", probe: 'node-datei', rot: 'Text teilen in der APK' },
  { name: 'APK teilt in die Zwischenablage (Browser)', datei: D, alt: "try { await br('teileText', { text: t, titel: String(titel || '') }); return { art: 'geteilt' }; }", neu: "try { throw Object.assign(new Error('x'), { code: 'UNIMPLEMENTED' }); }", probe: 'browser-teilen', rot: 'ruft AppDatei.teileText' },
  { name: 'Knopf nur mit navigator.share', datei: D, alt: 'export const kannTextTeilen = (w = globalThis) => !!dateiBruecke(w) || ', neu: 'export const kannTextTeilen = (w = globalThis) => ', probe: 'browser-teilen', rot: 'in der APK steht „Link teilen“' },
  { name: 'stille Zwischenablage', datei: 'neu/app.mjs', alt: "  if (r.art === 'kopiert') melde(", neu: '  if (false) melde(', probe: 'browser-teilen', rot: 'und die Meldung sagt es ehrlich' },
  { name: 'ältere APK: Fehler statt Zwischenablage', datei: D, alt: "if (!nichtDa(f)) return { art: 'fehler', text: String(f?.message || f) }; alt = true; }", neu: "return { art: 'fehler', text: '' }; }", probe: 'node-datei', rot: 'Ältere APK ohne teileText' },
  { name: 'Paket-QR teilt den falschen Link', datei: 'neu/app.mjs', alt: '  const n = PQ.wahl.size; s.teil = p.link;', neu: "  const n = PQ.wahl.size; s.teil = location.href;", probe: 'browser-teilen', rot: 'als Paket-Link' },
  { name: 'Browser teilt Link als Text', datei: D, alt: '/^https?:\\/\\/\\S+$/.test(t) ?', neu: 'false ?', probe: 'node-datei', rot: 'Browser: navigator.share' },
  { name: 'Plugin ohne teileText', datei: 'paket/android/AppDateiPlugin.java.vorlage', alt: 'public void teileText(PluginCall call) {', neu: 'public void teileTextNicht(PluginCall call) {', probe: 'node-paket', rot: 'AppDatei kann Text teilen' },
];
const PROBE = { 'browser-bib': ['node', ['tests/smoke_neu_bibliothek.mjs']], 'browser-teilen': ['node', ['tests/smoke_neu_text_teilen.mjs']], 'node-bib': ['node', ['--test', 'test/kern-bibliothek.test.js']], 'node-datei': ['node', ['--test', 'test/kern-dateiausgabe.test.js']], 'node-paket': ['node', ['--test', 'test/paket-android-teilen.test.js']] };
const nur = process.env.NUR_FALL || '', faelle = FAELLE.filter((f) => !nur || f.name.includes(nur));

let tot = 0;
for (const f of faelle) { const n = readFileSync(join(WURZEL, f.datei), 'utf8').split(f.alt).length - 1; if (n !== 1) { tot++; console.log(`  ✗ TOTER ANKER (${n}×): ${f.name} — ${f.datei}`); } }
if (process.env.NUR_ANKER) { console.log(`\n${faelle.length - tot} Anker gut · ${tot} tote Anker`); process.exit(tot ? 1 : 0); }

const lauf = (befehl, args, cwd) => new Promise((fertig) => { let aus = ''; const k = spawn(befehl, args, { cwd, env: { ...process.env, WURZEL: cwd, ELECTRON } }); k.stdout.on('data', (d) => { aus += d; }); k.stderr.on('data', (d) => { aus += d; }); k.on('close', (c) => fertig({ c, aus })); });
let gefangen = 0, durch = 0, gestolpert = 0, uebersprungen = 0;
for (const f of faelle) {
  if (f.probe === 'windows' && !ELECTRON) { uebersprungen++; console.log(`  – übersprungen (ELECTRON fehlt): ${f.name}`); continue; }
  const ort = mkdtempSync(join(tmpdir(), 'gegenprobe-paket-h-'));
  try {
    for (const d of ['neu', 'kern', 'ausgaben', 'icons', 'beispiele', 'assets', 'sbkim', 'tests', 'test', 'paket', 'tools', 'package.json']) if (existsSync(join(WURZEL, d))) cpSync(join(WURZEL, d), join(ort, d), { recursive: true });
    const p = join(ort, f.datei), t = readFileSync(p, 'utf8'); if (t.split(f.alt).length !== 2) { tot++; console.log(`  ✗ TOTER ANKER: ${f.name}`); continue; }
    writeFileSync(p, t.replace(f.alt, f.neu));
    const [b, a] = PROBE[f.probe], r = await lauf(b, a, ort);
    const rote = r.aus.split('\n').filter((z) => /✗ ROT|not ok|✖/.test(z));
    if (!rote.length && r.c === 0) { durch++; console.log(`  ✗ DURCHGERUTSCHT: ${f.name}`); }
    else if (rote.some((z) => z.includes(f.rot))) { gefangen++; console.log(`  ✓ gefangen: ${f.name}`); }
    else { gestolpert++; console.log(`  ✗ ROT AUS FALSCHEM GRUND: ${f.name} — ${rote.slice(0, 2).join(' | ') || 'Rückgabe ' + r.c}`); }
  } finally { rmSync(ort, { recursive: true, force: true }); }
}
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${gestolpert} aus falschem Grund · ${tot} tote Anker${uebersprungen ? ` · ${uebersprungen} übersprungen` : ''}`);
process.exitCode = durch || gestolpert || tot ? 1 : 0;
