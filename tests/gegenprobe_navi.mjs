// Gegenprobe zu tests/smoke_neu_navi.mjs (Paket G, Klaus 08.12.2026). Je Fall eine Wegwerf-Kopie, eine Sabotage, dann der betroffene Teil der
// Probe im Browser. Jeder Fall muss ROT werden, mit dem Namen seiner Zusicherung.
//   node tests/gegenprobe_navi.mjs · NUR_ANKER=1 … (nur die Anker) · NUR_FALL=<name> … · PARALLEL=3
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { spawn } from 'node:child_process';
const WURZEL = process.cwd();
const CSS = 'neu/app.css', APP = 'neu/app.mjs';
/* Ein Fall kann mehrere Stellen zugleich sabotieren (stellen), wenn zwei Riegel einander decken – das steht dann im Namen. */
const FAELLE = [
  // 1 · Erste Schritte
  { teil: '1', name: 'langer Titel zurück', datei: APP, alt: "L('Aus dem Tresor holen', 'Restore from vault')", neu: "L('Tresor-Ordner wählen und wiederherstellen', 'Choose vault folder and restore')", rot: 'kurzer Titel' },
  { teil: '1', name: 'kein Umbruch im Kacheltext und langer Titel (zwei Riegel decken einander)', stellen: [
    { datei: CSS, alt: '.erste-k strong,.erste-k small{min-width:0;overflow-wrap:anywhere;-webkit-hyphens:auto;hyphens:auto}', neu: '' },
    { datei: CSS, alt: '.erste-k span{min-width:0;overflow-wrap:anywhere;-webkit-hyphens:auto;hyphens:auto}', neu: '' },
    { datei: APP, alt: "L('Aus dem Tresor holen', 'Restore from vault')", neu: "L('Tresor-Ordner wählen und wiederherstellen', 'Choose vault folder and restore')" }], rot: 'kein Kacheltext breiter' },
  // 2 · Breite ziehen
  { teil: '2', name: 'kein Griff', datei: APP, alt: "${E.railZu || railQuer() ? '' : `<div class=\"rail-breite\"", neu: "${true ? '' : `<div class=\"rail-breite\"", rot: 'Griff am Rand der Seitenleiste vorhanden' },
  { teil: '2', name: 'Breite nicht gemerkt', datei: APP, alt: 'else E.railBreite = Math.max(RAIL_MIN, z.jetzt);', neu: 'else railBreiteSetzen(Math.max(RAIL_MIN, z.jetzt));', rot: 'nach dem Neuladen gleich breit' },
  { teil: '2', name: 'keine Obergrenze (JS und CSS decken einander)', stellen: [
    { datei: APP, alt: 'const railMax = () => Math.max(RAIL_MIN, Math.round(Math.min(innerWidth / 2, innerWidth - RAIL_RAUM * appZoom())));', neu: 'const railMax = () => 5000;' },
    { datei: CSS, alt: ' .kopf:not(.zu){width:min(var(--rail-b,204px),50vw)}', neu: ' .kopf:not(.zu){width:var(--rail-b,204px)}' },
    { datei: CSS, alt: ' .kopf:not(.zu){width:max(150px,min(var(--rail-b,204px),50vw,100vw - 680px * var(--z,1)))}', neu: '' }], rot: 'höchstens die Hälfte' },
  { teil: '2', name: 'Obergrenze nur in JS (Fenster wird schmaler)', stellen: [
    { datei: CSS, alt: ' .kopf:not(.zu){width:min(var(--rail-b,204px),50vw)}', neu: ' .kopf:not(.zu){width:var(--rail-b,204px)}' },
    { datei: CSS, alt: ' .kopf:not(.zu){width:max(150px,min(var(--rail-b,204px),50vw,100vw - 680px * var(--z,1)))}', neu: '' }], rot: 'schmaleres Fenster' },
  { teil: '2', name: 'Doppelklick setzt nicht zurück', datei: APP, alt: 'rbTipp = 0; delete E.railBreite;', neu: 'rbTipp = 0;', rot: 'Doppelklick auf den Griff' },
  { teil: '2', name: 'Halten am Griff startet das Verschieben', datei: APP, alt: 'ev.button > 0) return; ev.stopPropagation();', neu: 'ev.button > 0) return;', rot: 'Halten am Breiten-Griff' },
  { teil: '2', name: 'unter 120 px klappt nicht ein', datei: APP, alt: 'if (z.jetzt < RAIL_ZU) { E.railZu = true;', neu: 'if (false) { E.railZu = true;', rot: 'unter 120 px gezogen' },
  { teil: '2', name: 'rechte Leiste zieht falsch herum', datei: APP, alt: "* (railSeite() === 'r' ? -1 : 1);", neu: '* 1;', rot: 'rechts: 150 px nach links' },
  { teil: '2', name: 'Griff rechts am falschen Rand', datei: CSS, alt: ' body[data-rail="r"] .kopf:not(.zu) .rail-breite{right:auto;left:-5px}', neu: '', rot: 'rechts: der Griff sitzt am linken' },
  { teil: '2', name: 'Name wieder abgeschnitten', datei: CSS, alt: ' .kopf:not(.zu) .rail-oben .name{order:9;', neu: ' .kopf:not(.zu) .rail-oben .name-weg{order:9;', rot: 'App-Name ganz' },
  { teil: '2', name: 'Tastatur tut nichts', datei: APP, alt: "['ArrowLeft', 'ArrowRight', 'Home'].includes(ev.key)", neu: "[].includes(ev.key)", rot: 'Tastatur' },
  // 4 · Drucken
  { teil: '4', name: 'kein Drucken in der Seitenleiste', datei: APP, alt: "${druckNavi('rail')}${bibNavi('rail')}", neu: "${bibNavi('rail')}", rot: 'Seitenleiste: Eintrag „Drucken“ vorhanden' },
  { teil: '4', name: 'kein Drucken in der fliegenden Leiste', datei: APP, alt: "+ druckNavi('fl') + bibNavi('fl')", neu: "+ bibNavi('fl')", rot: 'fliegende Leiste: Eintrag vorhanden' },
  { teil: '4', name: '„Dieses Rezept“ immer', datei: APP, alt: "(breit() && ['start', 'baum'].includes(s.ansicht))) ? rezept(s.uid) : null", neu: "true) ? rezept(s.uid) || Z.rezepte[0] : null", rot: 'kein „Dieses Rezept“' },
  { teil: '4', name: '„Dieses Rezept“ nur schmal', datei: APP, alt: "(breit() && ['start', 'baum'].includes(s.ansicht))) ? rezept(s.uid) : null", neu: "false) ? rezept(s.uid) : null", rot: 'breiter Start' },
  { teil: '4', name: 'Einkauf druckt den Plan', datei: APP, alt: "z('ek-drucken', 'einkauf'", neu: "z('plan-drucken', 'einkauf'", rot: 'Einkaufsliste leer' },
  { teil: '4', name: 'keine Menükarte', datei: APP, alt: '.filter((o) => imOrdner(Z.rezepte, Z.ordner, o.id).length).sort(', neu: '.filter(() => false).sort(', rot: 'Menükarte · Sommerfest' },
  { teil: '4', name: 'Buch öffnet „zum Blättern“', datei: APP, alt: `'data-art="pdf" data-druck="buch"'`, neu: `'data-art="blaettern" data-druck="buch"'`, rot: 'Buch als PDF' },
  { teil: '4', name: 'eingeklappt: Drucken klappt nicht aus', datei: APP, alt: "if (s.druckAuf && E.railZu && breit() && !railQuer()) { E.railZu = false; sichern(true); }", neu: '', rot: 'eingeklappte Leiste' },
  { teil: '4', name: 'nicht übersetzt', datei: APP, alt: "t = L('Drucken', 'Print')", neu: "t = L('Drucken', 'Drucken')", rot: 'Englisch' },
];
const nur = process.env.NUR_FALL || '', faelle = FAELLE.filter((f) => !nur || f.name.includes(nur));
const stellen = (f) => f.stellen || [{ datei: f.datei, alt: f.alt, neu: f.neu }];
let tot = 0;
for (const f of faelle) for (const s of stellen(f)) { const n = readFileSync(join(WURZEL, s.datei), 'utf8').split(s.alt).length - 1; if (n !== 1) { tot++; console.log(`  ✗ TOTER ANKER (${n}×): ${f.name} — ${s.datei}: ${s.alt.slice(0, 60)}`); } }
if (process.env.NUR_ANKER) { console.log(`\n${faelle.length} Fälle · ${tot} tote Anker`); process.exit(tot ? 1 : 0); }
const lauf = (cwd, teil) => new Promise((fertig) => { let aus = ''; const k = spawn('node', ['tests/smoke_neu_navi.mjs'], { cwd, env: { ...process.env, WURZEL: cwd, NUR: teil } }); k.stdout.on('data', (d) => { aus += d; }); k.stderr.on('data', (d) => { aus += d; }); k.on('close', (c) => fertig({ c, aus })); });
let gefangen = 0, durch = 0, gestolpert = 0;
async function fall(f) {
  const ort = mkdtempSync(join(tmpdir(), 'gegenprobe-navi-'));   /* jede Kopie hat ihre eigenen Ablagen */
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
