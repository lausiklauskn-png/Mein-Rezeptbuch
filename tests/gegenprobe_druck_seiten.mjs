// Gegenprobe zu Paket F (Seitenaufteilung beim Drucken): je Zusicherung eine Sabotage in einer Wegwerf-Kopie; jede muss ROT werden, und die
// rote Zeile muss den Namen ihrer Zusicherung tragen. Ein Anker, der nicht GENAU EINMAL trifft, ist ein toter Anker (eigene Zählung).
// Aufruf: node tests/gegenprobe_druck_seiten.mjs   ·  NUR_ANKER=1 (nur Anker prüfen, Sekunden)  ·  NUR_FALL=<Teil des Namens>
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync, symlinkSync } from 'node:fs';
import { join } from 'node:path'; import { tmpdir } from 'node:os'; import { spawnSync } from 'node:child_process';
const WURZEL = process.cwd(), D = 'kern/ausgabe/druck.mjs';
const FAELLE = [
  { name: 'Zubereitung hält nicht zusammen', datei: D, alt: '.zubereitung{break-inside:avoid;page-break-inside:avoid}\n', neu: '', erwartet: /Zubereitung geschlossen/ },
  { name: 'Buch: keine neue Seite je Rezept', datei: 'kern/ausgabe/buch.mjs', alt: '.rezept+.rezept{break-before:page;page-break-before:always}\n', neu: '', erwartet: /beginnt oben auf einer neuen Seite/ },
  { name: 'Verkleinerung im Stil weg', datei: D, alt: '.rezept.eng1{zoom:.94}\n.rezept.eng2{zoom:.88}\n.rezept.eng3{zoom:.82}\n', neu: '', erwartet: /steht im PDF auf einer Seite|es steht auf EINER Seite/ },
  { name: 'druckSetzen verkleinert nie', datei: D, alt: '      if (h0 > seite) {', neu: '      if (h0 > seite && false) {', erwartet: /etwas kleiner gesetzt|erst etwas kleiner auf eine Seite/ },
  { name: 'Zwei Seiten: Seite 1 nicht etwas kleiner', datei: D, alt: 'if (zub && (k0 > seite || z0 > seite))', neu: 'if (false)', erwartet: /Zubereitung geschlossen/ },
  { name: 'Lange Zubereitung hält trotzdem zusammen', datei: D, alt: '.rezept.lang .zubereitung{break-inside:auto;page-break-inside:auto}\n', neu: '', erwartet: /keine fast leere Seite/ },
  { name: 'drucke() setzt nicht vorher', datei: D, alt: "  if (!gesetzt && String(html ?? '').includes(REZEPT_MARKE) && kannMessen(dok)) return", neu: '  if (0) return', erwartet: /Plugin bekommt das gesetzte Dokument/ },
  { name: 'Mess-Rahmen bleibt stehen', datei: D, alt: '  } catch { return t; } finally { rahmen.remove(); }', neu: '  } catch { return t; }', erwartet: /Mess-Rahmen ist danach wieder weg/ },
];
const zaehle = (s, t) => t ? s.split(t).length - 1 : 0;
let gefangen = 0, durch = 0, falsch = 0, tot = 0;
const nur = process.env.NUR_FALL;
for (const f of FAELLE) {
  if (nur && !f.name.includes(nur)) continue;
  const quelle = readFileSync(join(WURZEL, f.datei), 'utf8'), n = zaehle(quelle, f.alt);
  if (n !== 1) { tot++; console.log(`  ☠ TOTER ANKER: ${f.name} (Treffer ${n})`); continue; }
  if (process.env.NUR_ANKER) { console.log(`  · Anker lebt: ${f.name}`); continue; }
  const o = mkdtempSync(join(tmpdir(), 'gp-druckseiten-'));
  try {
    for (const d of ['kern', 'neu', 'tests', 'package.json']) if (existsSync(join(WURZEL, d))) cpSync(join(WURZEL, d), join(o, d), { recursive: true });
    if (existsSync(join(WURZEL, 'node_modules'))) symlinkSync(join(WURZEL, 'node_modules'), join(o, 'node_modules'));
    writeFileSync(join(o, f.datei), quelle.replace(f.alt, f.neu));
    const r = spawnSync(process.execPath, [join(WURZEL, 'tests/smoke_druck_seiten.mjs')], { cwd: o, env: { ...process.env, WURZEL: o }, encoding: 'utf8', timeout: 300000 });
    const rotZeilen = (r.stdout + r.stderr).split('\n').filter((z) => /✗ ROT/.test(z));
    if (!rotZeilen.length) { durch++; console.log(`  ✗ NICHT GEFANGEN: ${f.name}`); }
    else if (rotZeilen.some((z) => f.erwartet.test(z))) { gefangen++; console.log(`  ✓ gefangen: ${f.name}\n      ${rotZeilen.find((z) => f.erwartet.test(z)).trim().slice(0, 200)}`); }
    else { falsch++; console.log(`  ⚠ ROT AUS FALSCHEM GRUND: ${f.name}\n      ${rotZeilen.slice(0, 3).map((z) => z.trim().slice(0, 200)).join('\n      ')}`); }
  } finally { rmSync(o, { recursive: true, force: true }); }
}
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${falsch} aus falschem Grund · ${tot} tote Anker`);
process.exitCode = durch || falsch || tot ? 1 : 0;
