// Gegenprobe zu tests/smoke_neu_schritt_wecker.mjs (Klaus 22.12.2026: Schritt-Wecker über die Kochuhr). Je Fall eine Wegwerf-Kopie, eine Sabotage,
// dann der betroffene Teil der Probe im Browser. Jeder Fall muss ROT werden, mit dem Namen seiner Zusicherung.
//   node tests/gegenprobe_schritt_wecker.mjs · NUR_ANKER=1 … (nur die Anker) · NUR_FALL=<name> … · PARALLEL=3
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { spawn } from 'node:child_process';
const WURZEL = process.cwd();
const U = 'neu/kochuhr.mjs', C = 'neu/kochuhr.css', APP = 'neu/app.mjs';
const FAELLE = [
  { teil: '1', name: 'Ticks statt Endzeitpunkt', datei: U, alt: "const s = Math.max(0, Math.ceil((w.ende - Date.now()) / 1000));", neu: "w.ende -= 0; const s = Math.max(0, Math.ceil((w.ende - performance.timeOrigin - performance.now()) / 1000));", rot: 'springt auf ~5:00' },
  { teil: '1', name: 'Endzeitpunkt nicht gemerkt', datei: APP, alt: "E.schrittUhr = { ende: Date.now() + +e.dataset.min * 60000, min: +e.dataset.min, uid: r.uid, i: K.i, klingelt: false }; sichern(true);", neu: "E.schrittUhr = { ende: Date.now() + +e.dataset.min * 60000, min: +e.dataset.min, uid: r.uid, i: K.i, klingelt: false };", rot: 'gemerkt wird der Endzeitpunkt' },
  { teil: '1', name: 'Rückkehr wartet auf den Takt', datei: U, alt: "if (document.visibilityState === 'visible') { takt(); wachSetzen();", neu: "if (document.visibilityState === 'visible') { wachSetzen();", rot: 'im selben Augenblick' },
  { teil: '1', name: 'Takt läuft nicht für den Schritt-Wecker', datei: U, alt: "const n = K.lauf || K.klingelt || U.offen || swLauf() || swKlingelt();", neu: "const n = K.lauf || K.klingelt || U.offen;", rot: 'springt auf ~5:00' },
  { teil: '2', name: 'eigener Piep statt gemeinsamer Klingel', datei: U, alt: "    if (!bruecke() || document.visibilityState !== 'hidden') klingel(true);", neu: "    if (!bruecke() || document.visibilityState !== 'hidden') { try { const c = new AudioContext(), o = c.createOscillator(), g = c.createGain(); o.connect(g); g.connect(c.destination); g.gain.value = 0.15; o.start(); } catch {} }", rot: 'gilt auch für den Schritt-Wecker' }   /* im Teil-1-Lauf deckt ihn der Rückkehr-Riegel (visibilitychange → klingel) im selben Ereignis */,
  { teil: '2', name: 'Knopf heißt beim Klingeln nicht „Aus“', datei: APP, alt: "${klingelt ? esc(L('Aus', 'Off')) : hier ?", neu: "${hier ?", rot: 'heißt beim Klingeln „Aus“' },
  { teil: '2', name: '„Aus“ stoppt die Klingel nicht', datei: U, alt: "if (U.ton && !swKlingelt() && !K.klingelt) klingel(false);", neu: "", rot: 'stoppt die Klingel' },
  { teil: '2', name: 'Toast ohne „Aus“', datei: U, alt: "melde(L('Die Zeit ist um.', 'Time is up.'), L('Aus', 'Off'), schrittAus);", neu: "melde(L('Die Zeit ist um.', 'Time is up.'));", rot: 'mit „Aus“' },
  { teil: '2', name: 'piep bleibt in app.mjs', datei: APP, alt: "function weckerAus() {", neu: "function piep() { try { const c = new (window.AudioContext || window.webkitAudioContext)(); } catch {} }\nfunction weckerAus() {", rot: 'keine zweite Klingel-Logik' },
  { teil: '3', name: 'Neuladen hält den Wecker an', datei: APP, alt: "if (K.warKochen) weckerAus(); }", neu: "weckerAus(); }", rot: 'noch gemerkt' },
  { teil: '3', name: 'Kochansicht öffnet bei Schritt 1', datei: APP, alt: "K.i = w && schrittLaeuft() && r && w.uid === r.uid ? Math.min(w.i, r.steps.length - 1) : 0;", neu: "K.i = 0;", rot: 'beim Schritt des Weckers' },
  { teil: '3', name: 'Start lädt die Kochuhr nicht für den Schritt-Wecker', datei: APP, alt: "  if (uhrAktiv() || schrittLaeuft()) uhrLaden()", neu: "  if (uhrAktiv()) uhrLaden()", rot: 'klingelt es sofort' },
  { teil: '3', name: 'kein bleibendes „Aus“ außerhalb der Kochansicht', datei: U, alt: "if (!swKlingelt() || sichtbar) { f?.remove(); return; }", neu: "{ f?.remove(); return; }", rot: 'steht unten ein „Aus“' },
  { teil: '4', name: 'Kochansicht verlassen läuft weiter', datei: APP, alt: "if (K.warKochen) weckerAus(); }", neu: "}", rot: 'Kochansicht verlassen' },
  { teil: '4', name: 'zweiter Tipp startet neu', datei: APP, alt: "if (schrittHier(r, K.i)) { weckerAus(); kochZeichnen(); return; }", neu: "", rot: 'zweiter Tipp hält an' },
  { teil: '5', name: 'APK: Bildschirm nicht an', datei: U, alt: "const soll = K.lauf || K.klingelt || swLauf() || swKlingelt(), P = bruecke();", neu: "const soll = K.lauf || K.klingelt, P = bruecke();", rot: 'Bildschirm bleibt an' },
  { teil: '5', name: 'APK: keine Endzeit im Hintergrund', datei: U, alt: "const nimmSchritt = sw > jetzt && !(uhr > jetzt && uhr <= sw), wann = nimmSchritt ? sw : uhr;", neu: "const nimmSchritt = false, wann = uhr;", rot: 'Endzeit des Schritt-Weckers' },
  { teil: '5', name: 'APK: Klingel über die Seite statt Android', datei: U, alt: 'if (P) {   /* APK: auf dem Wecker-Kanal', neu: 'if (false) {   /* APK: auf dem Wecker-Kanal', rot: 'Klingel über das Plugin' },
];
const nur = process.env.NUR_FALL || '', faelle = FAELLE.filter((f) => !nur || f.name.includes(nur));
let tot = 0;
for (const f of faelle) { const n = readFileSync(join(WURZEL, f.datei), 'utf8').split(f.alt).length - 1; if (n !== 1) { tot++; console.log(`  ✗ TOTER ANKER (${n}×): ${f.name} — ${f.datei}: ${f.alt.slice(0, 70)}`); } }
if (process.env.NUR_ANKER) { console.log(`\n${faelle.length} Fälle · ${tot} tote Anker`); process.exit(tot ? 1 : 0); }
const lauf = (cwd, f) => new Promise((fertig) => { let aus = ''; const k = spawn('node', ['tests/smoke_neu_schritt_wecker.mjs'], { cwd, env: { ...process.env, WURZEL: cwd, NUR: f.teil } }); k.stdout.on('data', (d) => { aus += d; }); k.stderr.on('data', (d) => { aus += d; }); k.on('close', (c) => fertig({ c, aus })); });
let gefangen = 0, durch = 0, gestolpert = 0;
async function fall(f) {
  const ort = mkdtempSync(join(tmpdir(), 'gegenprobe-schritt-wecker-'));   /* jede Kopie hat ihre eigenen Ablagen */
  try {
    for (const d of ['neu', 'kern', 'ausgaben', 'icons', 'beispiele', 'assets', 'sbkim', 'tests', 'package.json']) if (existsSync(join(WURZEL, d))) cpSync(join(WURZEL, d), join(ort, d), { recursive: true, filter: (q) => !q.includes('node_modules') });
    const p = join(ort, f.datei), t = readFileSync(p, 'utf8'); if (t.split(f.alt).length !== 2) { tot++; console.log(`  ✗ TOTER ANKER: ${f.name}`); return; } writeFileSync(p, t.replace(f.alt, () => f.neu));
    const r = await lauf(ort, f), rote = r.aus.split('\n').filter((z) => /✗ ROT/.test(z));
    if (!rote.length && r.c === 0) { durch++; console.log(`  ✗ DURCHGERUTSCHT: ${f.name}`); }
    else if (rote.some((z) => z.includes(f.rot))) { gefangen++; console.log(`  ✓ gefangen: ${f.name}`); }
    else { gestolpert++; console.log(`  ✗ ROT AUS FALSCHEM GRUND: ${f.name} — ${rote.slice(0, 2).join(' | ').slice(0, 300) || 'Rückgabe ' + r.c}`); }
  } finally { rmSync(ort, { recursive: true, force: true }); }
}
const schlange = [...faelle], P = +(process.env.PARALLEL || 3);
await Promise.all(Array.from({ length: P }, async () => { while (schlange.length) await fall(schlange.shift()); }));
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${gestolpert} aus falschem Grund · ${tot} tote Anker`);
process.exitCode = durch || gestolpert || tot ? 1 : 0;
