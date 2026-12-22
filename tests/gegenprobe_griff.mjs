// Gegenprobe zu tests/smoke_neu_griff.mjs (Klaus 22.12.2026: Griff der fliegenden Leiste nach Meine Familienakte). Je Fall eine Wegwerf-Kopie,
// eine Sabotage, dann der betroffene Teil der Probe im Browser. Jeder Fall muss ROT werden, mit dem Namen seiner Zusicherung.
//   node tests/gegenprobe_griff.mjs · NUR_ANKER=1 … (nur die Anker) · NUR_FALL=<name> … · PARALLEL=3
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { spawn } from 'node:child_process';
const WURZEL = process.cwd();
const CSS = 'neu/app.css', APP = 'neu/app.mjs';
const FAELLE = [
  { teil: '1', name: 'Ziehen verschiebt nicht', datei: APP, alt: 'if (d < FL_SCHWELLE) return; clearTimeout(zug.uhr); zug.gleitet = true;', neu: 'return;', rot: 'wandert sofort mit' },
  { teil: '1', name: 'Lage nicht gemerkt', datei: APP, alt: "    gezogen = Date.now(); sichern(); leisteZeichnen();\n  } else if (z.weit)", neu: "    gezogen = Date.now(); leisteZeichnen();\n  } else if (z.weit)", rot: 'gemerkt' },
  { teil: '1', name: 'kein Andocken', datei: APP, alt: 'E.leiste.seite === FL_WERK.seite && Math.abs(m - werk) < FL_ANDOCKEN ?', neu: 'false ?', rot: 'angedockt' },
  { teil: '2', name: 'Maus-Nähe vergrößert nicht', datei: APP, alt: 'nah = Math.hypot(dx, dy) <= FL_NAH;', neu: 'nah = false;', rot: 'Maus 30 px daneben' },
  { teil: '2', name: 'Finger darauf vergrößert nicht', datei: APP, alt: "for (const el of nahZiele()) if (el.contains(ev.target)) el.dataset.fasst = 'ja';", neu: '', rot: 'ein Finger auf dem Griff' },
  { teil: '2', name: 'keine größere Gestalt im CSS', datei: CSS, alt: '.fl-griff[data-nah],.fl-griff[data-fasst]{width:18px;height:96px;background:var(--akz)}', neu: '', rot: '1,5×' },
  { teil: '5', name: 'Loslassen räumt nicht auf', datei: APP, alt: "const nahLos = () => { document.querySelectorAll('[data-fasst]').forEach((el) => delete el.dataset.fasst); };", neu: 'const nahLos = () => {};', rot: 'losgelassen: nicht mehr gefasst' },
  { teil: '3', name: 'keine Fangzone', datei: APP, alt: "document.addEventListener('pointerdown', (ev) => { const g = flInZone(", neu: "document.addEventListener('pointerdown', (ev) => { return; const g = flInZone(", rot: 'Zug in der Fangzone' },
  { teil: '3', name: 'Fangzone greift auch über einem Knopf', datei: APP, alt: '!t.closest?.(FL_BEDIENBAR) && ', neu: '', rot: 'Knopf direkt neben' },
  { teil: '3', name: 'in der Zone scrollt die Seite mit', datei: APP, alt: 'if (g && flFrei(ev.target, g)) ev.preventDefault(); }', neu: '}', rot: 'scrollt der Finger die Seite nicht' },
  { teil: '3', name: 'Tipp in der Fangzone öffnet nicht', datei: APP, alt: "else if (z.fang && ev?.type === 'pointerup') {", neu: 'else if (false) {', rot: 'Tipp in der Fangzone' },
  { teil: '4', name: 'unten wandert der Griff nicht waagrecht', datei: APP, alt: "if (u) o.style.left = m + 'px'; else o.style.top = m + 'px';", neu: "o.style.top = m + 'px';", rot: 'sofort waagrecht' },
  { teil: '4', name: 'Langdruck legt nicht mehr an eine andere Seite', datei: APP, alt: 'uhr: setTimeout(zieht, 450) };\n}', neu: 'uhr: 0 };\n}', rot: 'andere Seite' },
  { teil: '5', name: 'Symbole wachsen nicht', datei: CSS, alt: 'body:is([data-rail="l"],[data-rail="r"]) .kopf.zu:is([data-nah],[data-fasst]) .ic{transform:scale(1.25)}', neu: '', rot: 'alle Symbole 1,25×' },
  { teil: '5', name: 'die schmale Leiste ist kein Nah-Ziel', datei: APP, alt: "breit() && E.railZu && !railQuer() ? $('kopf') : null", neu: 'null', rot: 'alle Symbole 1,25×' },
  { teil: '5', name: 'Symbole wachsen über Breite und Höhe statt transform', datei: CSS, alt: '.kopf.zu:is([data-nah],[data-fasst]) .ic{transform:scale(1.25)}', neu: '.kopf.zu:is([data-nah],[data-fasst]) .ic{width:25px;height:25px}', rot: 'Knöpfe bleiben' },
  { teil: '5', name: 'kein Übergang', datei: CSS, alt: 'body:is([data-rail="l"],[data-rail="r"]) .kopf.zu .ic{transition:transform .12s ease}', neu: '', rot: 'kurzen Übergang' },
];
const nur = process.env.NUR_FALL || '', faelle = FAELLE.filter((f) => !nur || f.name.includes(nur));
const stellen = (f) => f.stellen || [{ datei: f.datei, alt: f.alt, neu: f.neu }];
let tot = 0;
for (const f of faelle) for (const s of stellen(f)) { const n = readFileSync(join(WURZEL, s.datei), 'utf8').split(s.alt).length - 1; if (n !== 1) { tot++; console.log(`  ✗ TOTER ANKER (${n}×): ${f.name} — ${s.datei}: ${s.alt.slice(0, 60)}`); } }
if (process.env.NUR_ANKER) { console.log(`\n${faelle.length} Fälle · ${tot} tote Anker`); process.exit(tot ? 1 : 0); }
const lauf = (cwd, teil) => new Promise((fertig) => { let aus = ''; const k = spawn('node', ['tests/smoke_neu_griff.mjs'], { cwd, env: { ...process.env, WURZEL: cwd, NUR: teil } }); k.stdout.on('data', (d) => { aus += d; }); k.stderr.on('data', (d) => { aus += d; }); k.on('close', (c) => fertig({ c, aus })); });
let gefangen = 0, durch = 0, gestolpert = 0;
async function fall(f) {
  const ort = mkdtempSync(join(tmpdir(), 'gegenprobe-griff-'));   /* jede Kopie hat ihre eigenen Ablagen */
  try {
    for (const d of ['neu', 'kern', 'ausgaben', 'icons', 'beispiele', 'assets', 'sbkim', 'tests', 'package.json']) if (existsSync(join(WURZEL, d))) cpSync(join(WURZEL, d), join(ort, d), { recursive: true, filter: (q) => !q.includes('node_modules') });
    for (const s of stellen(f)) { const p = join(ort, s.datei), t = readFileSync(p, 'utf8'); if (t.split(s.alt).length !== 2) { tot++; console.log(`  ✗ TOTER ANKER: ${f.name}`); return; } writeFileSync(p, t.replace(s.alt, s.neu)); }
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
