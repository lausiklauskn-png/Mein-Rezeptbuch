// Gegenprobe zum Tresor-Ordner (Klaus 07.12.2026): je Fall eine Wegwerf-Kopie, eine Sabotage an genau einer Stelle, dann die Probe.
// Jeder Fall muss ROT werden, und zwar mit dem NAMEN seiner Zusicherung (eine andere rote Zeile oder ein Absturz zählt als „gestolpert“).
//   node tests/gegenprobe_tresorordner.mjs              alle Fälle (Browser, Node, Windows-Hülle wenn ELECTRON gesetzt ist)
//   NUR_ANKER=1 node tests/gegenprobe_tresorordner.mjs  nur prüfen, dass jeder Anker genau einmal trifft (Sekunden)
//   NUR_FALL=<teil des Namens> …                        nur passende Fälle
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { spawn } from 'node:child_process';
const WURZEL = process.cwd(), ELECTRON = process.env.ELECTRON || '';
const FAELLE = [
  { name: 'Satz vor der Wahl fehlt', datei: 'neu/app.mjs', alt: '`<p id="to-satz">${esc(toSatz())}</p>', neu: '`<p id="to-satz"></p>', probe: 'browser', rot: 'vor der Wahl steht der Satz' },
  { name: 'Sichern geht am Ordner vorbei', datei: 'neu/app.mjs', alt: "sichern: async () => { if (E.tresorOrdner && await toKlar(false)) return toSichern();", neu: 'sichern: async () => {', probe: 'browser', rot: 'Sichern legt die Sicherung in den Ordner' },
  { name: 'Aufräumen nimmt auch von Hand gespeicherte', datei: 'kern/oberflaeche/tresorordner.mjs', alt: 'liste.filter((x) => istAuto(x.name) && /\\.json$/i.test(x.name))', neu: 'liste.filter((x) => /\\.json$/i.test(x.name))', probe: 'browser', rot: 'die von Hand gespeicherte bleibt' },
  { name: 'sechs statt fünf bleiben', datei: 'kern/oberflaeche/tresorordner.mjs', alt: 'export const AUTO_BEHALTEN = 5;', neu: 'export const AUTO_BEHALTEN = 6;', probe: 'browser', rot: 'fünf automatische bleiben' },
  { name: 'keine automatische nach der Wahl', datei: 'neu/app.mjs', alt: "melde(fuelle(L('Tresor-Ordner: „{0}“', 'Vault folder: “{0}”'), st?.ort || '')); tresorAutoPlanen(1500);", neu: "melde(fuelle(L('Tresor-Ordner: „{0}“', 'Vault folder: “{0}”'), st?.ort || ''));", probe: 'browser', rot: 'kurz nach der Wahl: eine automatische Sicherung' },
  { name: 'zweimal am selben Tag', datei: 'kern/oberflaeche/tresorordner.mjs', alt: 'return m.tag !== tagVon(jetzt) && m.pruef !== pruef;', neu: 'return m.pruef !== pruef || true;', probe: 'browser', rot: 'beim Verlassen am selben Tag keine zweite' },
  { name: 'Start lädt den Baustein immer', datei: 'neu/app.mjs', alt: '  tresorAutoPlanen();   /*', neu: '  tresorOrdnerBereit(); tresorAutoPlanen();   /*', probe: 'browser', rot: 'ohne gewählten Ordner lädt der Start den Baustein nicht' },
  { name: 'Einzelrezept trägt Notizen-Block', datei: 'kern/sicherung/sicherung.mjs', alt: '  return rest;\n}', neu: '  return { ...rest, notizen };\n}', probe: 'browser', rot: 'Format: eine Sicherung mit genau diesem Rezept' },
  { name: 'Doppelte Namen überschreiben', datei: 'kern/oberflaeche/tresorordner.mjs', alt: "  if (!da.has((basis + endung).toLowerCase())) return basis + endung;", neu: '  return basis + endung;', probe: 'browser', rot: 'derselbe Name noch einmal' },
  { name: 'älteste zuerst', datei: 'kern/oberflaeche/tresorordner.mjs', alt: '(b.datum || 0) - (a.datum || 0) || String(b.name).localeCompare(String(a.name))', neu: '(a.datum || 0) - (b.datum || 0) || String(a.name).localeCompare(String(b.name))', probe: 'browser', rot: 'Sicherungen: alle sieben, die neueste zuerst' },
  { name: 'kein Wiederherstellen in Erste Schritte', datei: 'neu/app.mjs', alt: "(tresorMoeglich() ? k('erste-tresor'", neu: "(false ? k('erste-tresor'", probe: 'browser', rot: 'steht in den ersten Schritten' },
  { name: 'Handy-Browser schweigt', datei: 'neu/app.mjs', alt: "Sicherungen landen im Download-Ordner. In der App und am Computer (Chrome, Edge) geht es.', 'This browser", neu: "', 'This browser", probe: 'browser', rot: 'die Einstellungen sagen ehrlich' },
  { name: 'ältere APK: still', datei: 'neu/app.mjs', alt: "? L('Diese Fassung der App kennt den Tresor-Ordner noch nicht. Bitte die App aktualisieren.', 'This version of the app does not know the vault folder yet. Please update the app.') :", neu: "? '' :", probe: 'browser', rot: 'ältere APK ohne Plugin' },
  { name: 'Kern nicht app-neutral', datei: 'kern/oberflaeche/tresorordner.mjs', alt: "const app = dateiName(titel, 'App')", neu: "const app = 'Mein Rezeptbuch'", probe: 'node', rot: 'Mixarium mit eigenem Ordner' },
  /* tresorPfad hat drei Riegel, die einander decken (Teile ohne „..“/„.“ · Ziel im Ordner · echter Pfad im Ordner). Ein einzelner fehlender Riegel
     bleibt deshalb grün – gemessen am 07.12.2026, „Hülle lässt „..“ durch“ rutschte durch. Sabotiert wird die ganze Prüfung; benannte Grenze. */
  { name: 'Hülle ohne Pfadprüfung', datei: 'paket/windows/pfad.cjs', alt: "  const teile = r.split('/');\n", neu: "  return path.resolve(wurzel, r);\n", probe: 'windows', rot: '„..“, absolute Pfade' },
  { name: 'Hülle folgt Verknüpfungen', datei: 'paket/windows/pfad.cjs', alt: "if (echt !== echteW && !echt.startsWith(echteW + path.sep)) return '';", neu: '', probe: 'windows', rot: '„..“, absolute Pfade' },
];
const PROBE = { browser: ['node', ['tests/smoke_neu_tresorordner.mjs']], node: ['node', ['--test', 'test/kern-tresorordner.test.js']], windows: ['xvfb-run', ['-a', 'node', 'tests/smoke_windows_tresor.mjs']] };
const nur = process.env.NUR_FALL || '', faelle = FAELLE.filter((f) => !nur || f.name.includes(nur));

let tot = 0;
for (const f of faelle) { const n = readFileSync(join(WURZEL, f.datei), 'utf8').split(f.alt).length - 1; if (n !== 1) { tot++; console.log(`  ✗ TOTER ANKER (${n}×): ${f.name} — ${f.datei}`); } }
if (process.env.NUR_ANKER) { console.log(`\n${faelle.length - tot} Anker gut · ${tot} tote Anker`); process.exit(tot ? 1 : 0); }

const lauf = (befehl, args, cwd) => new Promise((fertig) => { let aus = ''; const k = spawn(befehl, args, { cwd, env: { ...process.env, WURZEL: cwd, ELECTRON } }); k.stdout.on('data', (d) => { aus += d; }); k.stderr.on('data', (d) => { aus += d; }); k.on('close', (c) => fertig({ c, aus })); });
let gefangen = 0, durch = 0, gestolpert = 0, uebersprungen = 0;
for (const f of faelle) {
  if (f.probe === 'windows' && !ELECTRON) { uebersprungen++; console.log(`  – übersprungen (ELECTRON fehlt): ${f.name}`); continue; }
  const ort = mkdtempSync(join(tmpdir(), 'gegenprobe-tresor-'));
  try {
    for (const d of ['neu', 'kern', 'ausgaben', 'icons', 'beispiele', 'assets', 'sbkim', 'tests', 'test', 'paket/windows', 'tools', 'package.json']) if (existsSync(join(WURZEL, d))) cpSync(join(WURZEL, d), join(ort, d), { recursive: true });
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
