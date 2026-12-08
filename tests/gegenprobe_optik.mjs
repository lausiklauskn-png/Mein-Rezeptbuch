// Gegenprobe zu tests/smoke_neu_optik.mjs (Paket E, Klaus 08.12.2026). Je Fall eine Wegwerf-Kopie, eine Sabotage, dann die Probe im Browser.
// Jeder Fall muss ROT werden, mit dem Namen seiner Zusicherung.   node tests/gegenprobe_optik.mjs · NUR_ANKER=1 … · NUR_FALL=<teil> … · PARALLEL=4
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { spawn } from 'node:child_process';
const WURZEL = process.cwd();
const CSS = 'neu/app.css', APP = 'neu/app.mjs', NB = 'neu/notizbuch.mjs';
const LOGO = '.logo{width:42px;height:42px;border-radius:9px;flex:none;';
const FAELLE = [
  { name: 'Logo klein wie vorher', datei: CSS, alt: LOGO, neu: '.logo{width:30px;height:30px;border-radius:9px;flex:none;', rot: 'Logo mindestens 40 px' },
  /* Benannte Grenze: „Kopfhöhe bleibt“ hat keinen Fall. Am schmalen Schirm setzt .kopf{height:52px} (seit vor dieser Änderung) die Höhe fest;
     kein Logo kann sie verschieben. Ein -4px-Rand am Logo stand dafür zuerst da und war von seinem Fehlen nicht zu unterscheiden (gemessen). */
  { name: 'Logo läuft quer', datei: CSS, alt: LOGO, neu: LOGO + 'min-width:340px;', rot: 'kein Querlaufen' },
  { name: 'Logo-Bild zu klein (64 px)', datei: 'neu/index.html', alt: 'rezeptbuch-neu-128.webp', neu: 'rezeptbuch-neu-64.webp', rot: 'genug Pixel' },
  { name: 'Knopf heißt weiter „Neues Rezept“', datei: APP, alt: `<span class="t">\${L('Rezept', 'Recipe')}</span></button>\${NB.kopfKnopf(true)}`, neu: `<span class="t">\${L('Neues Rezept', 'New recipe')}</span></button>\${NB.kopfKnopf(true)}`, rot: 'sichtbarer Text „Rezept“' },
  { name: 'Vorlesen sagt nur „Rezept“', datei: APP, alt: `<button class="knopf akz rail-neu" data-a="neu" aria-label="\${L('Neues Rezept', 'New recipe')}">`, neu: `<button class="knopf akz rail-neu" data-a="neu" aria-label="\${L('Rezept', 'Recipe')}">`, rot: 'aria-label bleibt' },
  { name: 'Rezepte-Pille fehlt in der Seitenleiste', datei: APP, alt: `\${mitZahl(n('start', 'buch', L('Rezepte', 'Recipes')), rezeptZahl())}`, neu: `\${n('start', 'buch', L('Rezepte', 'Recipes'))}`, rot: 'dieselbe Zahl wie „Alle“' },
  { name: 'Rezepte-Zahl zieht nicht nach', datei: APP, alt: 'const rezeptZahl = () => Z.rezepte.filter(istInhalt).length;', neu: 'let _rz; const rezeptZahl = () => (_rz ??= Z.rezepte.filter(istInhalt).length);', rot: 'nach dem Löschen sofort eins weniger' },
  { name: 'Rezepte-Pille fehlt unten', datei: APP, alt: "L('Rezepte', 'Recipes') + zahlPille(rezeptZahl())", neu: "L('Rezepte', 'Recipes')", rot: 'Rezepte tragen ihre Zahl auch unten' },
  { name: 'eingeklappt: Zahl macht die Leiste breiter', datei: CSS, alt: ' .kopf.zu .rail-n .zahl{position:absolute;', neu: ' .kopf.zu .rail-n .zahl-weg{position:absolute;', rot: 'die Leiste läuft nicht quer' },
  { name: 'Ordner zählt Rezepte statt Ordner', datei: APP, alt: 'const ordnerZahl = () => (Z.ordner || []).length;', neu: 'const ordnerZahl = () => Z.rezepte.filter((r) => r.folder).length;', rot: 'Ordner: nach dem Anlegen sofort 1' },
  { name: 'Pille auch bei 0', datei: APP, alt: 'const mitZahl = (knopf, n) => (n ? ', neu: 'const mitZahl = (knopf, n) => (true ? ', rot: 'Ordner: ohne Ordner keine Pille' },
  { name: 'Notizbuch zählt nur die fälligen', datei: NB, alt: 'const n = liste().length, t =', neu: 'const n = faellig(app.Z().notizen).length, t =', rot: 'Notizbuch: nach dem Speichern sofort 1' },
  { name: 'Notizbuch ohne ×', datei: NB, alt: `<button class="rund nz-zu" data-a="fenster-zu" aria-label="\${L('Schließen', 'Close')}" title="\${L('Schließen', 'Close')}">\${ic('x')}</button>`, neu: '', rot: 'hat ein × in der Kopfzeile' },
  { name: '× ohne Namen', datei: NB, alt: `class="rund nz-zu" data-a="fenster-zu" aria-label="\${L('Schließen', 'Close')}"`, neu: 'class="rund nz-zu" data-a="fenster-zu"', rot: 'aria-label „Schließen“' },
  { name: '× zu klein', datei: CSS, alt: '.imp-kopf .nz-zu{margin:0 -4px 0 0;width:36px;height:36px}', neu: '.imp-kopf .nz-zu{margin:0 -4px 0 0;width:24px;height:24px}', rot: 'Trefferfläche' },
  { name: '× schließt nicht', datei: NB, alt: 'class="rund nz-zu" data-a="fenster-zu"', neu: 'class="rund nz-zu" data-a="nz-tag-weg"', rot: 'ein Tipp aufs × schließt' },
  { name: 'Tipp daneben schließt nicht mehr', datei: NB, alt: 'app.fenster(html()); if (fokus)', neu: 'app.fenster(html(), true); if (fokus)', rot: 'ein Tipp daneben schließt weiter' },
  { name: 'aus: gefüllt', datei: CSS, alt: '.chip.merk[aria-pressed="false"]{background:transparent}', neu: '', rot: 'aus = Hintergrund durchsichtig' },
  { name: 'aus: durchgezogen', datei: CSS, alt: 'border-style:dashed;font-weight:400}', neu: 'border-style:solid;font-weight:400}', rot: 'aus = gestrichelt' },
  { name: 'aus: Symbol farbig', datei: CSS, alt: '.chip.merk[aria-pressed="false"] span{filter:grayscale(1);opacity:.45}', neu: '.chip.merk[aria-pressed="false"] span{opacity:.45}', rot: 'aus = Symbol grau' },
  { name: 'aus: Schrift zu blass', datei: CSS, alt: 'color-mix(in srgb,var(--mut) 80%,var(--bg))', neu: 'color-mix(in srgb,var(--mut) 25%,var(--bg))', rot: 'Kontrast ≥ 3:1' },
  { name: 'an: ohne ✓', datei: APP, alt: `\${an ? '<i class="merk-h" aria-hidden="true">✓</i>' : ''}`, neu: '', rot: 'an = ✓ vor dem Wort' },
  { name: 'an: nicht gefüllt', datei: CSS, alt: '.chip.merk[aria-pressed="true"]{background:var(--vl);', neu: '.chip.merk[aria-pressed="true"]{background:transparent;', rot: 'an = gefüllt' },
  { name: 'an: Symbol grau', datei: CSS, alt: '.chip.merk[aria-pressed="false"] span{', neu: '.chip.merk span{', rot: 'an = Symbol farbig' },
];
const nur = process.env.NUR_FALL || '', faelle = FAELLE.filter((f) => !nur || f.name.includes(nur));
let tot = 0;
for (const f of faelle) { const n = readFileSync(join(WURZEL, f.datei), 'utf8').split(f.alt).length - 1; if (n !== 1) { tot++; console.log(`  ✗ TOTER ANKER (${n}×): ${f.name} — ${f.datei}`); } }
if (process.env.NUR_ANKER) { console.log(`\n${faelle.length - tot} Anker gut · ${tot} tote Anker`); process.exit(tot ? 1 : 0); }
const lauf = (cwd) => new Promise((fertig) => { let aus = ''; const k = spawn('node', ['tests/smoke_neu_optik.mjs'], { cwd, env: { ...process.env, WURZEL: cwd } }); k.stdout.on('data', (d) => { aus += d; }); k.stderr.on('data', (d) => { aus += d; }); k.on('close', (c) => fertig({ c, aus })); });
let gefangen = 0, durch = 0, gestolpert = 0;
async function fall(f) {
  const ort = mkdtempSync(join(tmpdir(), 'gegenprobe-optik-'));   /* jede Kopie hat ihre eigenen Ablagen */
  try {
    for (const d of ['neu', 'kern', 'ausgaben', 'icons', 'beispiele', 'assets', 'sbkim', 'tests', 'package.json']) if (existsSync(join(WURZEL, d))) cpSync(join(WURZEL, d), join(ort, d), { recursive: true, filter: (q) => !q.includes('node_modules') });
    const p = join(ort, f.datei), t = readFileSync(p, 'utf8'); if (t.split(f.alt).length !== 2) { tot++; console.log(`  ✗ TOTER ANKER: ${f.name}`); return; }
    writeFileSync(p, t.replace(f.alt, f.neu));
    const r = await lauf(ort), rote = r.aus.split('\n').filter((z) => /✗ ROT/.test(z));
    if (!rote.length && r.c === 0) { durch++; console.log(`  ✗ DURCHGERUTSCHT: ${f.name}`); }
    else if (rote.some((z) => z.includes(f.rot))) { gefangen++; console.log(`  ✓ gefangen: ${f.name}`); }
    else { gestolpert++; console.log(`  ✗ ROT AUS FALSCHEM GRUND: ${f.name} — ${rote.slice(0, 2).join(' | ') || 'Rückgabe ' + r.c}`); }
  } finally { rmSync(ort, { recursive: true, force: true }); }
}
const schlange = [...faelle], P = +(process.env.PARALLEL || 3);
await Promise.all(Array.from({ length: P }, async () => { while (schlange.length) await fall(schlange.shift()); }));
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${gestolpert} aus falschem Grund · ${tot} tote Anker`);
process.exitCode = durch || gestolpert || tot ? 1 : 0;
