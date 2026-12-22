// Gegenprobe zum Handbuch (Klaus 22.12.2026, neu/handbuch.mjs): je Fall eine Wegwerf-Kopie, eine Sabotage an genau einer Stelle, dann die Probe.
// Jeder Fall muss ROT werden, und zwar mit dem NAMEN seiner Zusicherung.
//   node tests/gegenprobe_handbuch.mjs              alle Fälle
//   NUR_ANKER=1 node tests/gegenprobe_handbuch.mjs  nur prüfen, dass jeder Anker genau einmal trifft (Sekunden)
//   NUR_FALL=<teil des Namens> …                    nur passende Fälle · PARALLEL=<n> Fälle zugleich (Vorgabe 3)
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { spawn } from 'node:child_process';
const WURZEL = process.cwd(), ELECTRON = process.env.ELECTRON || '';
const H = 'neu/handbuch.mjs', Z = 'neu/zusatz.mjs', K = 'kern/oberflaeche/handbuch.mjs';
const F = (name, datei, alt, neu, probe, rot, weitere = []) => ({ name, datei, alt, neu, probe, rot, weitere });   /* weitere: [[datei, alt, neu]] – Riegel, die einander decken */
const FAELLE = [
  /* Inhalt (test/neu-handbuch.test.js) */
  F('einleitung-zu-kurz', H, "  ],\n  themen: [", "  ].slice(0, 5),\n  themen: [", 'node', 'Einleitung'),
  F('absatz-statt-stichpunkt', H, "p(L('Sterne → bewerten', 'Stars → rate'), 'stern')", "p(L('Sterne → bewerten: ein Tipp auf den ersten Stern setzt einen, ein Tipp auf den fünften setzt fünf, noch ein Tipp auf denselben nimmt ihn wieder weg', 'Stars → rate'), 'stern')", 'node', 'jedes Thema'),
  F('zwei-saetze', H, "p(L('Sterne → bewerten', 'Stars → rate'), 'stern')", "p(L('Sterne → bewerten. Noch ein Tipp nimmt sie weg.', 'Stars → rate'), 'stern')", 'node', 'jedes Thema'),
  F('punkt-ist-nur-text', K, "  return { t, a, zeig(", "  return { t: { text: t }, a, zeig(", 'node', 'jedes Thema'),
  F('ohne-pfeil', K, "  return { t, a, zeig(", "  return { t: t.replace(/→/g, ':'), a, zeig(", 'node', 'Muster'),
  F('aktion-erfunden', H, "'uhr-hinten'),", "'uhr-hinten', 'uhr-schweben'),", 'node', 'jede genannte Aktion'),
  F('aktion-im-code-weg', 'neu/kochuhr.mjs', "'uhr-hinten': () =>", "'uhr-hintenX': () =>", 'node', 'jede genannte Aktion'),
  F('pflicht-fehlt', H, "or Esc → back'), 'vollbild')", "or Esc → back'))", 'node', 'ausdrücklich nennt'),
  F('bild-fehlt', H, ".zeig('neu', '.imp-tabs [data-t=scan]', 'scan')", ".zeig('neu', '.imp-tabs [data-t=scan]', 'scan2')", 'node', 'Vorschau und Zeigen'),
  F('bild-im-start-vorrat', 'neu/sw.js', '"./handbuch.mjs",', '"./handbuch.mjs", "./handbuch-bilder/scan.webp",', 'node', 'Start-Vorrat'),
  F('beim-start-geladen', Z, "import { drucke, druckListe } from '../kern/ausgabe/druck.mjs';", "import { drucke, druckListe } from '../kern/ausgabe/druck.mjs';\nimport { handbuch } from './handbuch.mjs';", 'browser', 'beim Start wird handbuch.mjs nicht geladen'),
  /* Fenster und Suche (tests/smoke_neu_handbuch.mjs) */
  F('einleitung-nicht-gezeichnet', K, '<section class="hb-einl"><h3>${esc(h.titel)}</h3>${liste(h.einleitung)}</section>', '', 'browser', 'ganz oben steht'),
  F('absaetze-statt-liste', K, '<span class="hb-t">${esc(typeof x === \'string\' ? x : x.t)}</span>', '<p class="hb-t">${esc(typeof x === \'string\' ? x : x.t)}</p>', 'browser', 'nur Stichpunkte'),
  F('suche-tot', K, "feld.addEventListener('input',", "feld.addEventListener('x-input',", 'browser', '„Kochuhr“ zeigt nur passende'),
  F('suche-klappt-nicht-auf', K, "if (block.tagName === 'DETAILS') block.open = !!w.length && !!da;", "", 'browser', 'aufgeklappt'),
  F('suche-oder-statt-und', K, "const ok = w.every((x)", "const ok = w.some((x)", 'browser', 'zwei Wörter'),
  F('ohne-nichts-gefunden', K, "$('#hb-leer').hidden = !w.length || n > 0;", "", 'browser', 'Nichts gefunden'),
  F('gross-klein-zaehlt', K, "String(t).toLocaleLowerCase().normalize", "String(t).normalize", 'browser', 'Groß- und Kleinschreibung'),
  F('leeren-schliesst-nicht', K, "block.open = !!w.length && !!da;", "block.open = block.open || (!!w.length && !!da);", 'browser', 'leeres Feld'),
  /* Benannte Grenze: „.handbuch [hidden]{display:none}“ im Kern hat hier keinen Fall – app.css Zeile 16 ([hidden]{display:none!important}) deckt es
     schon ab. Die Regel bleibt für Apps ohne diese Zeile (Mixarium). */
  F('franzoesisch-fehlt', 'neu/sprachen/fr.mjs', '  "Was das Rezeptbuch kann": "Ce que le livre de recettes sait faire",\n', '', 'browser', 'auf Französisch'),
  /* Vorschau und Zeigen */
  F('vorschau-nie', K, "seit = Date.now(); vor.hidden = false;", "seit = Date.now(); vor.hidden = true;", 'browser', 'Vorschau erscheint beim Überfahren'),
  F('bilder-vorab', K, '<img alt="" decoding="async" loading="lazy">', '<img alt="" src="./handbuch-bilder/scan.webp">', 'browser', 'lädt noch kein Vorschaubild'),
  F('maus-weg-bleibt', K, "if (e.pointerType !== 'touch' && offen && !offen.contains(e.relatedTarget)) weg();", "", 'browser', 'Maus weg'),
  F('tastatur-ohne-vorschau', K, "if (li && e.target.matches(':focus-visible')) zeige(li);", "if (false) zeige(li);", 'browser', 'Tastatur'),
  /* Benannte Grenze: „Fokus nur mit :focus-visible“ und „ein Klick schließt erst nach 400 ms“ decken einander (einzeln je durchgerutscht) – sabotiert wird beides. */
  F('finger-fokus-und-sofort-zurueck', K, "if (li && e.target.matches(':focus-visible')) zeige(li);", "if (li) zeige(li);", 'browser', 'ein Tipp aufs 🖼', [[K, " && Date.now() - seit > 400) weg();", ") weg();"]]),
  F('zeigen-ohne-ring', Z, "if (el) K.zeigeRing(el); else", "if (el) {} else", 'browser', 'Zeigen: das Handbuch'),
  F('ring-bleibt', K, "const uhr = setTimeout(weg, dauer);", "const uhr = 0;", 'browser', 'Ring verschwindet'),
  F('handy-ohne-leiste', Z, "if (!el && document.querySelector('#leiste .fl-griff')) {", "if (false) {", 'browser', 'Zeigen am Handy'),
  F('selektor-doppelt', H, "'rezept', '[data-a=kochen]')", "'rezept', '[data-a]')", 'browser', 'jeder Punkt mit Stelle'),
  F('gruppe-bleibt-zu', Z, "if (ort === 'werkstatt' && teil && !app.s.werkAuf.has(teil))", "if (false)", 'browser', 'jeder Punkt mit Stelle'),
  F('kochen-ohne-schritte', Z, "for (let i = 0; !el && String(x.weg).startsWith('kochen')", "for (let i = 0; false", 'browser', 'jeder Punkt mit Stelle'),
];
const PROBE = { browser: ['node', ['tests/smoke_neu_handbuch.mjs']], node: ['node', ['--test', 'test/neu-handbuch.test.js']] };
const nur = process.env.NUR_FALL || '', faelle = FAELLE.filter((f) => !nur || f.name.includes(nur));

let tot = 0;
for (const f of faelle) for (const [datei, alt] of [[f.datei, f.alt], ...f.weitere]) { const n = readFileSync(join(WURZEL, datei), 'utf8').split(alt).length - 1; if (n !== 1) { tot++; console.log(`  ✗ TOTER ANKER (${n}×): ${f.name} — ${datei}`); } }
if (process.env.NUR_ANKER) { console.log(`\n${faelle.length - tot} Anker gut · ${tot} tote Anker`); process.exit(tot ? 1 : 0); }

const lauf = (befehl, args, cwd) => new Promise((fertig) => { let aus = ''; const k = spawn(befehl, args, { cwd, env: { ...process.env, WURZEL: cwd, ELECTRON } }); k.stdout.on('data', (d) => { aus += d; }); k.stderr.on('data', (d) => { aus += d; }); k.on('close', (c) => fertig({ c, aus })); });
let gefangen = 0, durch = 0, gestolpert = 0, uebersprungen = 0;
async function fall(f) {
  if (f.probe === 'windows' && !ELECTRON) { uebersprungen++; console.log(`  – übersprungen (ELECTRON fehlt): ${f.name}`); return; }
  const ort = mkdtempSync(join(tmpdir(), 'gegenprobe-handbuch-'));
  try {
    for (const d of ['neu', 'kern', 'ausgaben', 'icons', 'beispiele', 'assets', 'sbkim', 'tests', 'test', 'paket/windows', 'tools', 'package.json']) if (existsSync(join(WURZEL, d))) cpSync(join(WURZEL, d), join(ort, d), { recursive: true });
    const p = join(ort, f.datei), t = readFileSync(p, 'utf8'); if (t.split(f.alt).length !== 2) { tot++; console.log(`  ✗ TOTER ANKER: ${f.name}`); return; }
    writeFileSync(p, t.replace(f.alt, f.neu));
    for (const [datei, alt, neu] of f.weitere) { const q = join(ort, datei); writeFileSync(q, readFileSync(q, 'utf8').replace(alt, neu)); }
    const [b, a] = PROBE[f.probe], r = await lauf(b, a, ort);
    const rote = r.aus.split('\n').filter((z) => /✗ ROT|not ok|✖/.test(z));
    if (!rote.length && r.c === 0) { durch++; console.log(`  ✗ DURCHGERUTSCHT: ${f.name}`); }
    else if (rote.some((z) => z.includes(f.rot))) { gefangen++; console.log(`  ✓ gefangen: ${f.name}`); }
    else { gestolpert++; console.log(`  ✗ ROT AUS FALSCHEM GRUND: ${f.name} — ${rote.slice(0, 2).join(' | ') || 'Rückgabe ' + r.c}`); }
  } finally { rmSync(ort, { recursive: true, force: true }); }
}
/* PARALLEL=<n> Fälle zugleich (Vorgabe 3): jede Kopie hat ihren eigenen Ordner und ihren eigenen Server. */
const reihe = [...faelle]; await Promise.all(Array.from({ length: Math.max(1, +process.env.PARALLEL || 3) }, async () => { while (reihe.length) await fall(reihe.shift()); }));
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${gestolpert} aus falschem Grund · ${tot} tote Anker${uebersprungen ? ` · ${uebersprungen} übersprungen` : ''}`);
process.exitCode = durch || gestolpert || tot ? 1 : 0;
