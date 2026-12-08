// Gegenprobe zu test/kern-bild-groessen.test.js und tests/smoke_neu_bilder_viele.mjs: je Zusicherung eine Sabotage in einer Wegwerf-Kopie.
// Gefangen ist ein Fall nur, wenn die rote Zeile den Namen SEINER Zusicherung trägt; rot aus einem anderen Grund zählt eigens.
// Aufruf: node tests/gegenprobe_bilder_viele.mjs   (NUR_ANKER=1: nur prüfen, ob jeder Anker genau einmal trifft · NUR_FALL=<Teil des Namens>)
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, copyFileSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join, dirname } from 'node:path';
const K = 'kern/oberflaeche/bild.mjs', KB = 'neu/kreativbuch.mjs', APP = 'neu/app.mjs';
const KERN = ['node', ['--test', 'test/kern-bild-groessen.test.js']], SMOKE = ['node', ['tests/smoke_neu_bilder_viele.mjs']];
const FAELLE = [
  { name: 'Foto früh zu', datei: K, alt: 'if (eigen && bmp) { bmp.close?.(); bmp = null; }', neu: '', probe: KERN, rot: 'das dekodierte Foto ist zu, bevor die kleinere Kante entsteht' },
  { name: 'kleine Kante aus der großen Leinwand', datei: K, alt: '      vorlage = c;\n', neu: '\n', probe: KERN, rot: 'das dekodierte Foto ist zu, bevor die kleinere Kante entsteht' },
  { name: 'Leinwand davor gleich frei', datei: K, alt: 'if (leinen.includes(vorlage)) { vorlage.width = 0; vorlage.height = 0; }', neu: '', probe: KERN, rot: 'bei drei Kanten ist die größte Leinwand schon frei' },
  { name: 'alle Leinwände am Ende frei', datei: K, alt: 'for (const c of leinen) { c.width = 0; c.height = 0; }', neu: '', probe: KERN, rot: 'jede Leinwand ist danach 0 × 0' },
  { name: 'bildAusDatei gibt frei', datei: K, alt: 'try { return alsDatenAdresse(c, guete); } finally { c.width = 0; c.height = 0; }', neu: 'return alsDatenAdresse(c, guete);', probe: KERN, rot: 'bildAusDatei (Rezeptbild, Platz sparen) gibt seine Leinwand danach frei' },
  { name: 'atempause ist eine echte Pause', datei: K, alt: 'export const atempause = () => new Promise(', neu: 'export const atempause = () => Promise.resolve(); const _weg = () => new Promise(', probe: KERN, rot: 'atempause gibt die Hand ab' },
  { name: 'Meldung vor dem Dekodieren', datei: KB, alt: 'if (gut.length > frei0) melde(', neu: 'if (false) melde(', probe: SMOKE, rot: 'die Meldung „nur die ersten 20“ steht, BEVOR' },
  { name: 'volles Buch sagt es', datei: KB, alt: 'if (frei0 <= 0) { lauf(null); melde(', neu: 'if (false) { lauf(null); melde(', probe: SMOKE, rot: 'ein volles Buch sagt es' },
  { name: 'Atempause im Lauf', datei: KB, alt: 'await atempause();   /* eins nach dem anderen, mit Luft dazwischen */', neu: '', probe: SMOKE, rot: 'nach jedem Bild eine Atempause' },
  { name: 'Merker nach dem Lauf weg', datei: KB, alt: '    lauf(null);\n    const e = ebDazu(bilder, neue);', neu: '    const e = ebDazu(bilder, neue);', probe: SMOKE, rot: 'nach dem Lauf steht kein Merker mehr' },
  { name: 'Merker beim Öffnen der Dateiwahl', datei: KB, alt: "A['eb-dazu'] = () => { lauf({ art: 'wahl' }); ", neu: "A['eb-dazu'] = () => { ", probe: SMOKE, rot: 'beim Öffnen der Dateiwahl steht der Merker' },
  { name: 'Abbrechen räumt den Merker', datei: KB, alt: "if (ev.target?.id === 'eb-datei') lauf(null);", neu: '', probe: SMOKE, rot: 'Abbrechen der Dateiwahl räumt den Merker' },
  { name: 'Meldung beim Start', datei: APP, alt: '  KB.beimStart();', neu: '', probe: SMOKE, rot: 'nach einem Neustart im Verkleinern: die Meldung sagt es' },
  { name: 'Art der Meldung', datei: KB, alt: "w.art === 'verkleinern'\n", neu: "w.art === 'x'\n", probe: SMOKE, rot: 'nach einem Neustart im Verkleinern: die Meldung sagt es' },
  { name: '30-Minuten-Grenze', datei: KB, alt: 'Date.now() - w.zeit < 30 * 60000', neu: 'Date.now() - w.zeit < 300 * 60000', probe: SMOKE, rot: 'ein Merker älter als 30 Minuten meldet nichts' },
  { name: 'eigener Schlüssel je Buch', datei: KB, alt: "'mrzbildlauf' + (app.ausgabe()?.speicher?.endung || '')", neu: "'mrzbildlauf'", probe: SMOKE, rot: 'beim Öffnen der Dateiwahl steht der Merker' },
];
const nur = process.env.NUR_FALL || '', faelle = FAELLE.filter((f) => !nur || f.name.includes(nur));
let tot = 0;
for (const f of faelle) { const n = readFileSync(f.datei, 'utf8').split(f.alt).length - 1; if (n !== 1) { tot++; console.log(`  ✗ TOTER ANKER (${n}×): ${f.name}`); } }
if (process.env.NUR_ANKER) { console.log(`\n${faelle.length - tot} Anker gut · ${tot} tot`); process.exit(tot ? 1 : 0); }
const dateien = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { encoding: 'utf8' }).split('\n').filter(Boolean);
let gef = 0, durch = 0, falsch = 0;
for (const f of faelle) {
  if (readFileSync(f.datei, 'utf8').split(f.alt).length - 1 !== 1) continue;
  const kopie = mkdtempSync(join(tmpdir(), 'gp-bilder-'));
  try {
    for (const d of dateien) { try { mkdirSync(join(kopie, dirname(d)), { recursive: true }); copyFileSync(d, join(kopie, d)); } catch { /* gelöscht, aber noch gelistet */ } }
    const z = join(kopie, f.datei); writeFileSync(z, readFileSync(z, 'utf8').replace(f.alt, f.neu));
    const r = spawnSync(f.probe[0], f.probe[1], { cwd: kopie, env: { ...process.env, WURZEL: kopie }, encoding: 'utf8', timeout: 300000 });
    const aus = (r.stdout || '') + (r.stderr || ''), roteZeilen = aus.split('\n').filter((l) => /✗ ROT|^not ok/.test(l));
    if (r.status === 0) { durch++; console.log(`  ✗ DURCHGERUTSCHT: ${f.name}`); }
    else if (roteZeilen.some((l) => l.includes(f.rot))) { gef++; console.log(`  ✓ gefangen: ${f.name}`); }
    else { falsch++; console.log(`  ✗ ROT AUS FALSCHEM GRUND: ${f.name} — ${roteZeilen.slice(0, 2).join(' | ') || aus.slice(-300)}`); }
  } finally { rmSync(kopie, { recursive: true, force: true }); }
}
console.log(`\n${gef} gefangen · ${durch} durchgerutscht · ${falsch} aus falschem Grund · ${tot} tote Anker`);
process.exitCode = durch || falsch || tot ? 1 : 0;
