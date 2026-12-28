// Gegenprobe zu tests/smoke_r9_sage_module.mjs (Auftrag R9, 28.12.2026). Je Fall eine Wegwerf-Kopie, eine Sabotage (bei der alten App mit
// `python3 build.py`), dann der betroffene Teil der Probe. Jeder Fall muss ROT werden, mit dem Namen seiner Zusicherung.
// Sabotagen an sbkim/ gibt es nur in der Wegwerf-Kopie: sie prüfen, dass die Probe die Wirkung der Kanon-Kopie misst.
//   node tests/gegenprobe_r9_sage_module.mjs · NUR_ANKER=1 … · NUR_FALL=<name> … · PARALLEL=3
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
const WURZEL = process.cwd();
const M03 = 'sbkim/03_embedding.js', M23 = 'sbkim/23_rendezvous.js', APP = 'neu/app.mjs', ZUS = 'neu/zusatz.mjs', SW = 'neu/sw.js', QC = 'QC_MeinRezb_24_04_26.html';
const FAELLE = [
  { teil: 'A', name: '03 sieht nicht in den Vorrat', datei: M03, alt: 'if (await probeInTime(roots[i]) || await completeCopy(roots[i]))', neu: 'if (await probeInTime(roots[i]))', rot: 'die Quelle bleibt der Vorrat' },
  { teil: 'A', name: '03 löscht auch die geteilte Kopie', datei: M03, alt: '        var own = isOwnRoot(from);', neu: '        var own = true;', rot: 'geteilte Kopie nicht gelöscht' },
  { teil: 'A', name: '03 räumt die eigene Kopie nicht mehr weg', datei: M03, alt: '        var own = isOwnRoot(from);', neu: '        var own = false;', rot: 'EIGENE kaputte Kopie' },
  { teil: 'B', name: 'neu ohne Maskenschalter', datei: APP, alt: 'window.SAGE_KI_MASKE_AUS = true;\n', neu: '', rot: 'neu: SAGE_KI_MASKE_AUS' },
  { teil: 'B', name: '„KI prüft“ läuft von selbst', datei: ZUS, alt: '    return `<div class="ueber"><h2>${titel', neu: '    if (!da && !ri.laeuft) setTimeout(() => A.richter(), 0);\n    return `<div class="ueber"><h2>${titel', rot: 'ohne Tipp geht nichts' },
  { teil: 'B', name: 'alte App ohne Maskenschalter', datei: QC, alt: 'window.SAGE_KI_MASKE_AUS=true;', neu: '', rot: 'alte App: der Schalter stand schon' },
  { teil: 'C', name: 'alte App ohne Vorrats-Namen', datei: QC, alt: 'window.SBKIM_VORRAT_PRAEFIX="meinrezeptbuch-";', neu: '', rot: 'SBKIM_VORRAT_PRAEFIX ist der Name' },
  { teil: 'C', name: 'Zurücksetzen mit localStorage.clear()', datei: QC, alt: "else { ['mrz9m','mms9m','mfd9m'].forEach(function(k){localStorage.removeItem(k);}); location.reload(); }", neu: 'else { localStorage.clear(); location.reload(); }', rot: 'Schlüssel anderer Apps stehen' },
  { teil: 'C', name: '23 räumt fremde Vorräte weg', datei: M23, alt: 'if (!praefixe.some(function (p) { return name.indexOf(p) === 0; })) continue;', neu: '', rot: 'die Vorräte anderer Apps' },
  { teil: 'D', name: 'Service Worker räumt alle Vorräte weg', datei: SW, alt: "k.filter((n) => n.startsWith('rezeptbuch-neu-') && n !== FASSUNG)", neu: 'k.filter((n) => n !== FASSUNG)', rot: 'der Vorrat einer anderen App bleibt' },
];
const nur = process.env.NUR_FALL || '', faelle = FAELLE.filter((f) => !nur || f.name.includes(nur));
let tot = 0;
for (const f of faelle) { const n = readFileSync(join(WURZEL, f.datei), 'utf8').split(f.alt).length - 1; if (n !== 1) { tot++; console.log(`  ✗ TOTER ANKER (${n}×): ${f.name} — ${f.datei}: ${f.alt.slice(0, 60)}`); } }
if (process.env.NUR_ANKER) { console.log(`\n${faelle.length} Fälle · ${tot} tote Anker`); process.exit(tot ? 1 : 0); }
const lauf = (cwd, teil) => new Promise((fertig) => { let aus = ''; const k = spawn('node', ['tests/smoke_r9_sage_module.mjs'], { cwd, env: { ...process.env, NUR: teil, WURZEL: cwd } }); k.stdout.on('data', (d) => (aus += d)); k.stderr.on('data', (d) => (aus += d)); k.on('close', (c) => fertig({ c, aus })); });
let gefangen = 0, durch = 0, gestolpert = 0;
async function fall(f) {
  const ort = mkdtempSync(join(tmpdir(), 'gegenprobe-r9-'));
  try {
    for (const d of ['neu', 'kern', 'ausgaben', 'icons', 'beispiele', 'assets', 'sbkim', 'tests', 'index.html', QC, 'build.py', '_cr_block.txt', 'sicherheit.html', 'app-sw.js', 'app-manifest.json', 'sbkim-sw-v3.js', 'package.json']) if (existsSync(join(WURZEL, d))) cpSync(join(WURZEL, d), join(ort, d), { recursive: true, filter: (q) => !q.includes('node_modules') });
    const p = join(ort, f.datei), t = readFileSync(p, 'utf8'); if (t.split(f.alt).length !== 2) { tot++; console.log(`  ✗ TOTER ANKER: ${f.name}`); return; }
    writeFileSync(p, t.replace(f.alt, f.neu));
    if (f.datei === QC) { const b = spawnSync('python3', ['build.py'], { cwd: ort, encoding: 'utf8' }); if (b.status !== 0) { gestolpert++; console.log(`  ✗ ROT AUS FALSCHEM GRUND: ${f.name} — Bau scheiterte`); return; } }
    const r = await lauf(ort, f.teil), rote = r.aus.split('\n').filter((z) => /✗ ROT/.test(z));
    if (!rote.length && r.c === 0) { durch++; console.log(`  ✗ DURCHGERUTSCHT: ${f.name}`); }
    else if (rote.some((z) => z.includes(f.rot))) { gefangen++; console.log(`  ✓ gefangen: ${f.name}`); }
    else { gestolpert++; console.log(`  ✗ ROT AUS FALSCHEM GRUND: ${f.name} — ${rote.slice(0, 2).join(' | ').slice(0, 300) || 'Rückgabe ' + r.c}`); }
  } finally { rmSync(ort, { recursive: true, force: true }); }
}
const schlange = [...faelle], P = +(process.env.PARALLEL || 3);
await Promise.all(Array.from({ length: P }, async () => { while (schlange.length) await fall(schlange.shift()); }));
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${gestolpert} aus falschem Grund · ${tot} tote Anker`);
process.exitCode = durch || gestolpert || tot ? 1 : 0;
