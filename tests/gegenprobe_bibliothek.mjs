// Gegenprobe zur Bibliothek im Tresor-Ordner (Klaus 08.12.2026): je Fall eine Wegwerf-Kopie, eine Sabotage an genau einer Stelle, dann die Probe.
// Jeder Fall muss ROT werden, und zwar mit dem NAMEN seiner Zusicherung (eine andere rote Zeile oder ein Absturz zählt als „aus falschem Grund“).
//   node tests/gegenprobe_bibliothek.mjs              alle Fälle (Browser, Node, Windows-Hülle wenn ELECTRON gesetzt ist)
//   NUR_ANKER=1 node tests/gegenprobe_bibliothek.mjs  nur prüfen, dass jeder Anker genau einmal trifft (Sekunden)
//   NUR_FALL=<teil des Namens> …                      nur passende Fälle
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { spawn } from 'node:child_process';
const WURZEL = process.cwd(), ELECTRON = process.env.ELECTRON || '';
const FAELLE = [
  /* Kern: die Buch-Datei */
  { name: 'eindeutig() im Buch-Weg', datei: 'kern/oberflaeche/tresorordner.mjs', alt: "      await nativ.schreibe(`${ordB}/${datei}`, text);\n      return { art: 'geschrieben'", neu: "      await nativ.schreibe(`${ordB}/${eindeutig(b, nur(await nativ.liste(ordB).catch(() => [])).map((x) => x.name))}`, text);\n      return { art: 'geschrieben'", probe: 'node', rot: 'keine zweite Datei' },
  { name: 'eindeutig() im Buch-Weg (Browser)', datei: 'kern/oberflaeche/tresorordner.mjs', alt: "      await nativ.schreibe(`${ordB}/${datei}`, text);\n      return { art: 'geschrieben'", neu: "      await nativ.schreibe(`${ordB}/${eindeutig(b, nur(await nativ.liste(ordB).catch(() => [])).map((x) => x.name))}`, text);\n      return { art: 'geschrieben'", probe: 'browser', rot: 'keine zweite Datei' },
  { name: 'eindeutig() im Buch-Weg (Hülle)', datei: 'kern/oberflaeche/tresorordner.mjs', alt: "      await nativ.schreibe(`${ordB}/${datei}`, text);\n      return { art: 'geschrieben'", neu: "      await nativ.schreibe(`${ordB}/${eindeutig(b, nur(await nativ.liste(ordB).catch(() => [])).map((x) => x.name))}`, text);\n      return { art: 'geschrieben'", probe: 'windows', rot: 'eine Datei je Buch' },
  { name: 'Kopie weg', datei: 'kern/oberflaeche/tresorordner.mjs', alt: '      if (kopieFaellig(m, jetzt)) {', neu: '      if (false) {', probe: 'node', rot: 'Sicherheitskopie: genau eine' },
  { name: 'Kopie weg (Browser)', datei: 'kern/oberflaeche/tresorordner.mjs', alt: '      if (kopieFaellig(m, jetzt)) {', neu: '      if (false) {', probe: 'browser', rot: 'genau eine Sicherheitskopie' },
  { name: 'Kopie bei jedem Speichern', datei: 'kern/oberflaeche/tresorordner.mjs', alt: '  return !k || jetzt.getTime() - k >= KOPIE_ABSTAND;', neu: '  return true;', probe: 'node', rot: 'Sicherheitskopie: genau eine' },
  { name: 'Kopie bei jedem Speichern (Browser)', datei: 'kern/oberflaeche/tresorordner.mjs', alt: '  return !k || jetzt.getTime() - k >= KOPIE_ABSTAND;', neu: '  return true;', probe: 'browser', rot: 'innerhalb von 30 min keine zweite Kopie' },
  { name: 'Rotation auf 10', datei: 'kern/oberflaeche/tresorordner.mjs', alt: 'export const KOPIEN_BEHALTEN = 5;', neu: 'export const KOPIEN_BEHALTEN = 10;', probe: 'node', rot: 'Höchstens 5 Kopien' },
  { name: 'Rotation nimmt Handsicherungen', datei: 'kern/oberflaeche/tresorordner.mjs', alt: 'return neuesteZuerst(liste.filter((x) => istKopie(x.name))).slice(behalten)', neu: 'return neuesteZuerst(liste.filter((x) => /\\.json$/i.test(x.name))).slice(behalten)', probe: 'node', rot: 'Höchstens 5 Kopien' },
  { name: 'Tages-Sicherungen weiter zehn', datei: 'kern/oberflaeche/tresorordner.mjs', alt: 'export const AUTO_BEHALTEN = 5;', neu: 'export const AUTO_BEHALTEN = 10;', probe: 'node', rot: 'Höchstens 5 Kopien' },
  { name: 'Wechseln ohne Speichern', datei: 'kern/oberflaeche/tresorordner.mjs', alt: 'const gespeichert = offen ? await t.buchSpeichern(offen, textOffen, merkerOffen, jetzt) : null;', neu: 'const gespeichert = null;', probe: 'node', rot: 'Wechseln speichert erst' },
  { name: 'Wechseln ohne Speichern (Browser)', datei: 'kern/oberflaeche/tresorordner.mjs', alt: 'const gespeichert = offen ? await t.buchSpeichern(offen, textOffen, merkerOffen, jetzt) : null;', neu: 'const gespeichert = null;', probe: 'browser', rot: 'Wechseln hat das offene Buch erst gespeichert' },
  { name: 'vorhandener Name wird überschrieben', datei: 'kern/oberflaeche/tresorordner.mjs', alt: "      if (da) return { art: 'da', name: datei.slice(0, -5) };\n", neu: '', probe: 'node', rot: 'Neues Buch: Name bereinigt' },
  { name: 'Zeitstempel zählt als Änderung', datei: 'kern/oberflaeche/tresorordner.mjs', alt: `"exported":"[^"]*",/, '$1'));`, neu: `"exported":"[^"]*",/, '$1') + Math.random());`, probe: 'node', rot: 'Nur der Zeitstempel anders' },
  /* App */
  { name: 'Folge nicht gespeichert', datei: 'neu/bibliothek.mjs', alt: '    app.sichern(true); app.navNeu();\n  };', neu: '    app.navNeu();\n  };', probe: 'browser', rot: 'nach dem Neuladen: die Folge bleibt' },
  { name: 'Dazunehmen ersetzt', datei: 'neu/bibliothek.mjs', alt: '    app.dazu(eingang);', neu: '    app.ersetzeBuch(eingang);', probe: 'browser', rot: 'Dazunehmen: +3 Rezepte' },
  { name: 'Tipp öffnet ohne Frage', datei: 'neu/bibliothek.mjs', alt: "    app.fenster(`<h2 class=\"imp-kopf\">${ic('bibliothek')}<span>${esc(name)}", neu: "    return wechseln(name); app.fenster(`<h2 class=\"imp-kopf\">${ic('bibliothek')}<span>${esc(name)}", probe: 'browser', rot: 'ein Tipp fragt' },
  { name: 'Handy-Browser schweigt', datei: 'neu/bibliothek.mjs', alt: 'data-bib="keiner"', neu: 'data-bib=""', probe: 'browser', rot: 'ein ehrlicher Satz' },
  { name: 'beim Verlassen nicht gespeichert', datei: 'neu/app.mjs', alt: 'tresorAutoOrdner(); if (E.buch) bibUi().then((u) => u.speichern()).catch(() => {}); }', neu: 'tresorAutoOrdner(); }', probe: 'browser', rot: 'beim Verlassen der App gespeichert' },
  { name: 'Start lädt den Baustein immer', datei: 'neu/app.mjs', alt: '  if (E.buch) (globalThis.requestIdleCallback', neu: '  bibUi(); if (E.buch) (globalThis.requestIdleCallback', probe: 'browser', rot: 'ohne offenes Buch lädt der Start den Baustein nicht' },
  { name: 'Erste Schritte ohne Bibliothek', datei: 'neu/app.mjs', alt: '  if (await bibUi().then((u) => u.angebot()).catch(() => false)) return;', neu: '', probe: 'browser', rot: 'das Buch aus der Bibliothek wird angeboten' },
  { name: 'Seitenleiste ohne Bibliothek', datei: 'neu/app.mjs', alt: "${bibNavi('rail')}", neu: '', probe: 'browser', rot: 'in der Seitenleiste steht' },
];
const PROBE = { browser: ['node', ['tests/smoke_neu_bibliothek.mjs']], node: ['node', ['--test', 'test/kern-bibliothek.test.js']], windows: ['xvfb-run', ['-a', 'node', 'tests/smoke_windows_tresor.mjs']] };
const nur = process.env.NUR_FALL || '', faelle = FAELLE.filter((f) => !nur || f.name.includes(nur));

let tot = 0;
for (const f of faelle) { const n = readFileSync(join(WURZEL, f.datei), 'utf8').split(f.alt).length - 1; if (n !== 1) { tot++; console.log(`  ✗ TOTER ANKER (${n}×): ${f.name} — ${f.datei}`); } }
if (process.env.NUR_ANKER) { console.log(`\n${faelle.length - tot} Anker gut · ${tot} tote Anker`); process.exit(tot ? 1 : 0); }

const lauf = (befehl, args, cwd) => new Promise((fertig) => { let aus = ''; const k = spawn(befehl, args, { cwd, env: { ...process.env, WURZEL: cwd, ELECTRON } }); k.stdout.on('data', (d) => { aus += d; }); k.stderr.on('data', (d) => { aus += d; }); k.on('close', (c) => fertig({ c, aus })); });
let gefangen = 0, durch = 0, gestolpert = 0, uebersprungen = 0;
for (const f of faelle) {
  if (f.probe === 'windows' && !ELECTRON) { uebersprungen++; console.log(`  – übersprungen (ELECTRON fehlt): ${f.name}`); continue; }
  const ort = mkdtempSync(join(tmpdir(), 'gegenprobe-bibliothek-'));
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
