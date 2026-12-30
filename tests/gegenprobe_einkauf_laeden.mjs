// Gegenprobe zu tests/smoke_neu_einkauf_laeden.mjs (Paket K, Klaus 21.12.2026). Je Fall eine Wegwerf-Kopie, eine Sabotage, dann der betroffene
// Block der Probe im Browser (A = 1280 px Abschnitte 1–6, B = Mitscrollen mit der Maus, C = 360 px mit dem Finger). Jeder Fall muss ROT werden,
// mit dem Namen seiner Zusicherung.   node tests/gegenprobe_einkauf_laeden.mjs · NUR_ANKER=1 … · NUR_FALL=<name> … · PARALLEL=3
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { spawn } from 'node:child_process';
const WURZEL = process.cwd();
const CSS = 'neu/einkauf.css', APP = 'neu/app.mjs', ZIEH = 'neu/einkauf-ziehen.mjs', KERN = 'kern/modell/laeden.mjs';
const FAELLE = [
  // A · Läden als Listen, Ziehen, Notieren, Umbenennen, Löschen, Druck
  { teil: 'A', name: 'breit untereinander statt nebeneinander', datei: ZIEH, alt: "for (;; n--) { setz(n, 440);", neu: "for (n = 1;; n--) { setz(n, 440);", rot: 'breit: die Läden stehen nebeneinander' },
  { teil: 'A', name: 'kurze Spalte endet oben', datei: ZIEH, alt: 'letzte.forEach(([x, ab], s) => { x.style', neu: '[].forEach(([x, ab], s) => { x.style', rot: 'auch weit unter dem Inhalt einer kurzen Spalte' },
  { teil: 'A', name: 'Spalten werden gequetscht', datei: ZIEH, alt: 'setz(n, 440); if (passt()) break;', neu: 'n = l.length; setz(n, 440); break;', rot: 'keine Spalte schmaler als 280 px' },
  { teil: 'A', name: 'Läden bleiben in einer Reihe', datei: ZIEH, alt: 'const s = spalte.indexOf(Math.min(...spalte)); x.style.gridArea = `${spalte[s] + 1} / ${s + 1}', neu: 'const s = i; spalte[s] ??= 0; x.style.gridArea = `1 / ${s + 1}', rot: 'keine Spalte schmaler als 280 px' },
  { teil: 'A', name: 'ohne Zuordnung gilt der letzte Laden', datei: KERN, alt: 'return l && Object.prototype.hasOwnProperty.call(obj(lae?.laeden), l) ? l : ladenListe(lae)[0]; }', neu: 'return l && Object.prototype.hasOwnProperty.call(obj(lae?.laeden), l) ? l : ladenListe(lae).at(-1); }', rot: 'ohne Zuordnung steht alles im ersten Laden' },
  { teil: 'A', name: 'Gruppenfolge des Ladens vergessen', datei: KERN, alt: 'const gs = gruppenFolge(obj(lae?.laeden)[laden] || [], gruppen)', neu: 'const gs = gruppenFolge([], gruppen)', rot: 'Gruppenfolge des Ladens aus den alten Daten' },
  { teil: 'A', name: 'Laden-Zuordnung nicht gespeichert', datei: KERN, alt: 'const zuLaden = { ...obj(lae?.zuLaden), [k]: l }, zuGruppe', neu: 'const zuLaden = { ...obj(lae?.zuLaden) }, zuGruppe', rot: 'Lachs steht jetzt im Fischladen' },
  { teil: 'A', name: 'kein Rahmen um den Ziel-Laden', datei: ZIEH, alt: "laden.classList.add('ek-ziel-in'); ez.ziel = { laden: laden.dataset.l, gruppe: null };", neu: 'ez.ziel = { laden: laden.dataset.l, gruppe: null };', rot: 'ein Rahmen zeigt' },
  { teil: 'A', name: 'Gruppe je Zutat nicht gespeichert', datei: 'neu/einkauf-ziehen.mjs', alt: 'app.setzeEinkauf(x && e.ziel.gruppe !== jetzt ? zuordnen(neu, x, e.ziel.gruppe) : neu)', neu: 'app.setzeEinkauf({ ...neu, zuGruppe: {}, abtMerk: {} })', rot: 'in eine andere Warengruppe gezogen' },
  { teil: 'A', name: 'kein Strich an der Zielzeile', datei: ZIEH, alt: "zeile.classList.add(vorher ? 'ek-ziel-vor' : 'ek-ziel-nach'); ", neu: '', rot: 'ein Strich zeigt' },
  { teil: 'A', name: 'eigene Reihenfolge nicht beachtet', datei: KERN, alt: '.sort((a, b) => platz(a[0].schluessel) - platz(b[0].schluessel) || a[1] - b[1])', neu: '.sort((a, b) => a[1] - b[1])', rot: 'an eine andere Stelle in der Gruppe' },
  { teil: 'A', name: 'jeder Klick wird verschluckt', datei: ZIEH, alt: 'ezMarkenWeg(); if (!e.weit) return;', neu: 'ezMarkenWeg(); if (false) return;', rot: 'ein kurzer Klick hakt ab' },
  { teil: 'A', name: 'notiert landet im ersten Laden', datei: ZIEH, alt: "if (l && l !== ladenListe(app.Z().einkauf)[0]) app.setzeEinkauf(zeilenInLaden(app.Z().einkauf, ['eig:' + id], l));", neu: '', rot: 'im Fischladen notiert' },
  { teil: 'A', name: 'Gericht auf Laden tut nichts', datei: ZIEH, alt: 'app.setzeEinkauf(zeilenInLaden(app.Z().einkauf, ks, e.ziel.laden)); sichern();', neu: 'sichern();', rot: 'ein Gericht auf einen Laden' },
  { teil: 'A', name: 'Umbenennen vergisst die Zutaten', datei: KERN, alt: 'zuLaden: Object.fromEntries(Object.entries(obj(lae.zuLaden)).map(([k, v]) => [k, v === alt ? n : v]))', neu: 'zuLaden: obj(lae.zuLaden)', rot: 'umbenannt' },
  { teil: 'A', name: 'Löschen sagt nicht, wohin', datei: ZIEH, alt: "L('Seine {0} Posten gehen zurück in „{1}“.'", neu: "L('Seine {0} Posten gehen weg.'", rot: 'Löschen fragt vorher' },
  { teil: 'A', name: 'Löschen behält die Zuordnung', datei: KERN, alt: 'const zuLaden = Object.fromEntries(Object.entries(obj(lae.zuLaden)).filter(([, v]) => v !== name)), zurueck', neu: 'const zuLaden = obj(lae.zuLaden), zurueck', rot: 'gelöscht' },
  { teil: 'A', name: 'Druck ohne Läden', datei: ZIEH, alt: '...(mehr ? { abschnitt: ladenName(laden) } : {})', neu: '...({})', rot: 'gedruckt wird je Laden' },
  { teil: 'A', name: 'Start lädt den Baustein immer', datei: APP, alt: 'const EKZ = { m: null, laedt: null };', neu: 'const EKZ = { m: null, laedt: null }; setTimeout(() => ekZiehen(), 0);', rot: 'der Start lädt den Baustein' },
  // B · Mitscrollen mit der Maus
  { teil: 'B', name: 'Gruppe ziehen ohne Mitscrollen', datei: APP, alt: 'if (EKZ.m?.randScroll(gz.x, gz.cy, gz.gr)) gzZiel();', neu: 'if (false) gzZiel();', rot: 'eine ganze Warengruppe: am oberen Rand' },
  { teil: 'B', name: 'Zutat ziehen ohne Mitscrollen', datei: ZIEH, alt: 'if (randScroll(ez.x, ez.y, ez.el)) ezZiel();', neu: 'if (false) ezZiel();', rot: 'eine Zutat: am oberen Rand' },
  { teil: 'B', name: 'Gruppe wandert beim Mitscrollen nicht mit', datei: APP, alt: '${gz.cy - gz.y + gzRahmenTop() - gz.s0}px', neu: '${gz.cy - gz.y}px', rot: 'bleibt beim Mitscrollen unter dem Zeiger' },
  // C · 360 px mit dem Finger
  { teil: 'C', name: 'schmal nebeneinander', datei: CSS, alt: '.ek-laeden{display:flex;flex-direction:column;', neu: '.ek-laeden{display:flex;flex-direction:row;', rot: 'schmal: die Läden stehen untereinander' },
  /* Benannte Grenze: „eine Bewegung vor dem Langdruck bricht ab“ (weg > 10 px) hat keinen Fall – in Chromium beendet der Browser selbst den Zug mit
     pointercancel, sobald der Finger die Seite rollt; die Sabotage ist von ihrem Fehlen nicht zu unterscheiden (gemessen 21.12.2026). Der Riegel bleibt für
     Browser, die beim Rollen kein pointercancel schicken. */
  { teil: 'C', name: 'Finger zieht ohne Mitscrollen', datei: ZIEH, alt: 'if (randScroll(ez.x, ez.y, ez.el)) ezZiel();', neu: 'if (false) ezZiel();', rot: 'unter dem Finger mit' },
];
const nur = process.env.NUR_FALL || '', faelle = FAELLE.filter((f) => !nur || f.name.includes(nur));
const stellen = (f) => f.stellen || [{ datei: f.datei, alt: f.alt, neu: f.neu }];
let tot = 0;
for (const f of faelle) for (const s of stellen(f)) { const n = readFileSync(join(WURZEL, s.datei), 'utf8').split(s.alt).length - 1; if (n !== 1) { tot++; console.log(`  ✗ TOTER ANKER (${n}×): ${f.name} — ${s.datei}: ${s.alt.slice(0, 60)}`); } }
if (process.env.NUR_ANKER) { console.log(`\n${faelle.length} Fälle · ${tot} tote Anker`); process.exit(tot ? 1 : 0); }
const lauf = (cwd, teil) => new Promise((fertig) => { let aus = ''; const k = spawn('node', ['tests/smoke_neu_einkauf_laeden.mjs'], { cwd, env: { ...process.env, WURZEL: cwd, NUR: teil } }); k.stdout.on('data', (d) => { aus += d; }); k.stderr.on('data', (d) => { aus += d; }); k.on('close', (c) => fertig({ c, aus })); });
let gefangen = 0, durch = 0, gestolpert = 0;
async function fall(f) {
  const ort = mkdtempSync(join(tmpdir(), 'gegenprobe-einkauf-'));   /* jede Kopie hat ihre eigenen Ablagen */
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
