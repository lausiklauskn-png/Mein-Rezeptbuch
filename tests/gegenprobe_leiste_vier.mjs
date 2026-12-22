// Gegenprobe zu tests/smoke_neu_leiste_vier.mjs (Klaus 22.12.2026: Zahlen mittig, Rezeptkopf bei schmaler Spalte, Leiste auf vier Seiten).
// Je Fall eine Wegwerf-Kopie, eine Sabotage, dann der betroffene Teil der Probe im Browser. Jeder Fall muss ROT werden, mit dem Namen seiner Zusicherung.
//   node tests/gegenprobe_leiste_vier.mjs · NUR_ANKER=1 … (nur die Anker) · NUR_FALL=<name> … · PARALLEL=3
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { spawn } from 'node:child_process';
const WURZEL = process.cwd();
const CSS = 'neu/app.css', APP = 'neu/app.mjs';
const FAELLE = [
  // 1 · Zahlen mittig
  { teil: '1', name: 'ohne text-box', datei: CSS, alt: 'text-box:trim-both cap alphabetic;padding:.45em .45em', neu: 'padding:.45em .45em', rot: 'mittig' },
  { teil: '1', name: 'inline-flex statt inline-block (text-box greift dort nicht)', datei: CSS, alt: '{display:inline-block;text-align:center;text-box', neu: '{text-align:center;text-box', rot: 'mittig' },
  { teil: '1', name: 'feste Höhe in px zurück', datei: CSS, alt: 'box-sizing:border-box;height:auto;line-height:1;', neu: 'box-sizing:border-box;height:18px;line-height:1;', rot: 'mittig' },
  { teil: '1', name: 'eingeklappt breite Pille', datei: CSS, alt: '.kopf.zu .rail-n .zahl{min-width:1.6em;padding-left:.2em;padding-right:.2em;left:auto;right:calc((100% - 62px) / 2 + 1px)}', neu: '', rot: 'steht ganz in der Leiste' },
  { teil: '1', name: 'Zeile eingeklappt: Zahl schwebt wie in der Spalte', datei: CSS, alt: ' body:is([data-rail="o"],[data-rail="u"]) .kopf.zu .rail-n .zahl{position:static;margin-left:2px}', neu: '', rot: 'steht ganz in ihrem Knopf' },
  // 2 · Rezeptkopf
  { teil: '2', name: 'keine Mindestbreite der Spalte, Leiste ohne Raum-Grenze (JS und CSS decken einander)', stellen: [
    { datei: CSS, alt: ' .md:not(.nur){grid-template-columns:minmax(clamp(160px,100% - 420px,240px),400px) minmax(min(420px,100% - 160px),1fr)}', neu: '' },
    { datei: CSS, alt: ' .kopf:not(.zu){width:max(150px,min(var(--rail-b,204px),50vw,100vw - 680px * var(--z,1)))}', neu: '' },
    { datei: APP, alt: 'Math.min(innerWidth / 2, innerWidth - RAIL_RAUM * appZoom())', neu: 'innerWidth / 2' }], rot: 'Mindestbreite' },
  { teil: '2', name: 'nur das Raster: die Leiste darf weiter die halbe Breite nehmen', stellen: [
    { datei: CSS, alt: ' .kopf:not(.zu){width:max(150px,min(var(--rail-b,204px),50vw,100vw - 680px * var(--z,1)))}', neu: '' },
    { datei: APP, alt: 'Math.min(innerWidth / 2, innerWidth - RAIL_RAUM * appZoom())', neu: 'innerWidth / 2' }], rot: 'Mindestbreite' },
  { teil: '2', name: 'Raum ohne Schriftgröße gerechnet (JS und CSS)', stellen: [
    { datei: CSS, alt: '100vw - 680px * var(--z,1)', neu: '100vw - 680px' },
    { datei: APP, alt: 'innerWidth - RAIL_RAUM * appZoom()', neu: 'innerWidth - RAIL_RAUM' }], rot: 'Mindestbreite' },
  { teil: '2', name: 'schmal ragt der Name weiter ins Bild', datei: CSS, alt: '@container detail (max-width:559px){.md-detail .rezept-held{--ueber:0px}}', neu: '', rot: 'liegt nicht über dem sichtbaren Bild' },
  { teil: '2', name: 'kurze Wörter dürfen getrennt werden', datei: CSS, alt: ' .md-detail .rezept-held h1{hyphenate-limit-chars:10 4 4}', neu: '', rot: 'kurzes Wort' },
  // 3 · vier Seiten
  { teil: '3', name: 'oben/unten keine Ziele', datei: APP, alt: 'o: y < H * 0.2, u: y > H * 0.8 };', neu: 'o: false, u: false };', rot: 'rastet' },
  { teil: '3', name: 'ohne Beharren auf der jetzigen Seite', datei: APP, alt: '  if (in_[jetzt]) return jetzt;\n', neu: '', rot: 'zuerst die jetzige Seite' },
  { teil: '3', name: 'beharrt auch auf einer unterwegs berührten Seite', datei: APP, alt: 'rz.ziel = railZone(ev.clientX, ev.clientY, railSeite());', neu: 'rz.ziel = railZone(ev.clientX, ev.clientY, rz.ziel || railSeite());', rot: 'oben entlang' },
  { teil: '3', name: 'keine vier Ablageziele', datei: APP, alt: "  if (!document.querySelector('.rail-ort')) document.body.insertAdjacentHTML", neu: "  if (false) document.body.insertAdjacentHTML", rot: 'vier Ablageziele' },
  { teil: '3', name: 'Lage nicht gemerkt', datei: APP, alt: "E.railSeite = seite; s.bibAuf = s.druckAuf = false; sichern(); zeichne(); return true;", neu: "E.railSeite = seite; s.bibAuf = s.druckAuf = false; zeichne(); return true;", rot: 'nach dem Neuladen bleibt' },
  { teil: '3', name: 'Tipp auf ✥ ohne Auswahl', datei: APP, alt: 'class="rail-griff" data-a="rail-seite"', neu: 'class="rail-griff" data-a="rail-x"', rot: 'ein Tipp auf ✥' },
  { teil: '3', name: 'Inhalt unter der Zeile zu hoch (kein --rail-h)', datei: CSS, alt: '.md{height:calc(100svh - var(--rail-h,0px) - env(safe-area-inset-top,0px))}', neu: '.md{height:100svh}', rot: 'nichts verdeckt' },
  { teil: '3', name: 'Zeile scrollt nicht in sich', datei: CSS, alt: 'min-width:0;overflow-x:auto;overflow-y:hidden;margin:0;padding:2px 2px 4px;gap:2px}', neu: 'min-width:0;overflow:visible;margin:0;padding:2px 2px 4px;gap:2px}', rot: 'scrollt in sich' },
  { teil: '3', name: 'Menü nicht fest im Fenster (die Zeile schneidet es ab)', datei: CSS, alt: '{display:grid;position:fixed;z-index:60;', neu: '{display:grid;z-index:60;', rot: 'ganz sichtbar' },
  { teil: '3', name: 'Knopf nicht in die Zeile geholt', datei: APP, alt: 'if (mi && mr && (b0.right > mr.right || b0.left < mr.left))', neu: 'if (false)', rot: 'hängt' },
  { teil: '3', name: 'Tipp daneben schließt nicht', datei: APP, alt: "if (!railQuer() || !(s.bibAuf || s.druckAuf)) return;", neu: "return;", rot: 'Tipp daneben' },
  { teil: '3', name: 'Breiten-Kante auch in der Zeile', datei: APP, alt: "${E.railZu || railQuer() ? '' : `<div class=\"rail-breite\"", neu: "${E.railZu ? '' : `<div class=\"rail-breite\"", rot: 'keine Breiten-Ziehkante' },
  { teil: '3', name: 'Zeile eingeklappt mit Namen', datei: CSS, alt: ' .kopf.zu .t{display:none}', neu: '', rot: 'nur Symbole' },
  // 4 · Drüberstreichen öffnet (fliegende Leiste, schmal)
  { teil: '4', name: 'Streichen über den Griff verschiebt wie früher', datei: APP, alt: '  if (!zug.weit && zug.finger) { flAufStreichen(); return; }', neu: '', rot: 'Streichen über den Griff öffnet' },
  { teil: '4', name: 'kein Wisch vom Rand', datei: APP, alt: 'if (amRand(t.clientX, t.clientY)) rw = { x: t.clientX, y: t.clientY };', neu: '', rot: 'Wisch vom Rand herein öffnet' },
  { teil: '4', name: 'Randwisch ohne Richtung (öffnet auch beim Scrollen)', datei: APP, alt: 'if (hinein >= 24 && hinein > quer * 1.5)', neu: 'if (hinein >= 24 || quer >= 24)', rot: 'entlang streichen öffnet nicht' },
  { teil: '4', name: 'Bildschirm-Wisch beginnt auch im Randstreifen', datei: APP, alt: ' || amRand(ev.touches[0].clientX, ev.touches[0].clientY)) return;', neu: ') return;', rot: 'wechselt nicht den Bildschirm' },
];
const nur = process.env.NUR_FALL || '', faelle = FAELLE.filter((f) => !nur || f.name.includes(nur));
const stellen = (f) => f.stellen || [{ datei: f.datei, alt: f.alt, neu: f.neu }];
let tot = 0;
for (const f of faelle) for (const s of stellen(f)) { const n = readFileSync(join(WURZEL, s.datei), 'utf8').split(s.alt).length - 1; if (n !== 1) { tot++; console.log(`  ✗ TOTER ANKER (${n}×): ${f.name} — ${s.datei}: ${s.alt.slice(0, 60)}`); } }
if (process.env.NUR_ANKER) { console.log(`\n${faelle.length} Fälle · ${tot} tote Anker`); process.exit(tot ? 1 : 0); }
const lauf = (cwd, teil) => new Promise((fertig) => { let aus = ''; const k = spawn('node', ['tests/smoke_neu_leiste_vier.mjs'], { cwd, env: { ...process.env, WURZEL: cwd, NUR: teil } }); k.stdout.on('data', (d) => { aus += d; }); k.stderr.on('data', (d) => { aus += d; }); k.on('close', (c) => fertig({ c, aus })); });
let gefangen = 0, durch = 0, gestolpert = 0;
async function fall(f) {
  const ort = mkdtempSync(join(tmpdir(), 'gegenprobe-vier-'));   /* jede Kopie hat ihre eigenen Ablagen */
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
