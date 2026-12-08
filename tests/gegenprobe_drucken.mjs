// Gegenprobe zu Paket A (Drucken in der APK): je Zusicherung eine Sabotage in einer Wegwerf-Kopie; jede muss ROT werden, und die rote
// Zeile muss den Namen ihrer Zusicherung tragen. Ein Anker, der nicht GENAU EINMAL trifft, ist ein toter Anker (eigene Zählung).
// Aufruf: node tests/gegenprobe_drucken.mjs   ·  NUR_ANKER=1 (nur Anker prüfen, Sekunden)  ·  NUR_FALL=<Teil des Namens>
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path'; import { tmpdir } from 'node:os'; import { spawnSync } from 'node:child_process';
const WURZEL = process.cwd();
const FAELLE = [
  { name: 'Plugin-Weg weg (APK druckt wieder über window.print)', datei: 'kern/ausgabe/druck.mjs', alt: '  if (c) return druckeApk(html, c, { sprache, name });', neu: '',
    test: ['test/kern-drucken-apk.test.js'], smoke: true, erwartet: /geht ans Plugin|Buch-Teil: beginne|not ok .*APK · das Dokument geht ans Plugin/ },
  { name: 'Frist-Abkürzung weg (Aufrufer wartet auf afterprint)', datei: 'kern/ausgabe/druck.mjs',
    alt: "      erfuellt();   /* der Dialog ist offen", neu: "      rahmen.contentWindow.addEventListener('afterprint', () => erfuellt(), { once: true });   /* der Dialog ist offen",
    test: ['test/kern-drucken-apk.test.js'], smoke: true, erwartet: /der Aufrufer ist sofort frei|< 2 s als gedruckt markiert/ },
  { name: 'Teilung weg (ein Teil für das ganze Buch)', datei: 'kern/ausgabe/buch.mjs', alt: 'export const BUCH_TEIL_JE = 25;', neu: 'export const BUCH_TEIL_JE = 1e9;',
    test: ['test/kern-drucken-apk.test.js'], smoke: true, erwartet: /42 Startrezepte → 2 Teile/ },
  { name: 'Halbieren über der Grenze weg', datei: 'kern/ausgabe/buch.mjs', alt: 'x.groesse > grenze && x.anzahl > 1', neu: 'false',
    test: ['test/kern-drucken-apk.test.js'], smoke: false, erwartet: /ein zu großer Teil wird halbiert/ },
  { name: 'Ablehnung ohne Plugin weg (ältere APK bekommt keinen klaren Satz)', datei: 'kern/ausgabe/druck.mjs',
    alt: '  try {\n    const t = String(html ?? \'\'), { id } = await ruf(\'beginne\', {});', neu: '  try { if (0) throw 0;\n    const t = String(html ?? \'\'), { id } = await ruf(\'beginne\', {});', ersetzeAuch: [["  if (typeof c.isPluginAvailable === 'function' && !c.isPluginAvailable('Drucken')) throw alt;\n", ''], ['if (ohnePlugin(f)) throw alt; ', '']],
    test: ['test/kern-drucken-apk.test.js'], smoke: true, erwartet: /APK ohne Plugin|klarer Satz statt Warten/ },
  { name: 'Stücke weg (ein riesiger Aufruf)', datei: 'kern/ausgabe/druck.mjs', alt: 'i += DRUCK_STUECK) await ruf(\'teil\', { id, text: t.slice(i, i + DRUCK_STUECK) });', neu: 'i += t.length) await ruf(\'teil\', { id, text: t });',
    test: ['test/kern-drucken-apk.test.js'], smoke: false, erwartet: /APK · das Dokument geht ans Plugin/ },
  { name: 'Schritt 11 weg (Plugin nicht angemeldet)', datei: 'paket/android/nachbessern.mjs', alt: '        registerPlugin(DruckenPlugin.class);\n', neu: '',
    test: ['test/paket-android-drucken.test.js'], smoke: false, erwartet: /Drucken: Plugin „Drucken“ eingesetzt/ },
  { name: 'Druckdialog vor dem Laden (nicht nach onPageFinished)', datei: 'paket/android/DruckenPlugin.java.vorlage', alt: '@Override public void onPageFinished(WebView v, String url) {', neu: '@Override public void onPageStarted(WebView v, String url, android.graphics.Bitmap b) {',
    test: ['test/paket-android-drucken.test.js'], smoke: false, erwartet: /Drucken: Plugin „Drucken“ eingesetzt/ },
  { name: 'App: Buch wieder als ein Druck (buchTeile nicht genutzt)', datei: 'neu/zusatz.mjs', alt: '        else buchTeileFenster();', neu: '        else { await drucke(buchTeileOffen.map((x) => x.html).join(\'\'), { sprache: spr() }); }',
    test: [], smoke: true, erwartet: /42 Startrezepte → 2 Teile im Fenster/ },
];
const zaehle = (s, t) => t ? s.split(t).length - 1 : 0;
let gefangen = 0, durch = 0, falsch = 0, tot = 0;
const nur = process.env.NUR_FALL;
for (const f of FAELLE) {
  if (nur && !f.name.includes(nur)) continue;
  const quelle = readFileSync(join(WURZEL, f.datei), 'utf8'), paare = [[f.alt, f.neu], ...(f.ersetzeAuch || [])];
  const treffer = paare.map(([a]) => zaehle(quelle, a));
  if (treffer.some((n) => n !== 1)) { tot++; console.log(`  ☠ TOTER ANKER: ${f.name} (Treffer ${treffer.join('/')})`); continue; }
  if (process.env.NUR_ANKER) { console.log(`  · Anker lebt: ${f.name}`); continue; }
  const o = mkdtempSync(join(tmpdir(), 'gp-drucken-'));
  try {
    for (const d of ['kern', 'neu', 'test', 'tests', 'paket', 'beispiele', 'assets', 'ausgaben', 'icons', 'sbkim', 'package.json', 'KERN.json']) if (existsSync(join(WURZEL, d))) cpSync(join(WURZEL, d), join(o, d), { recursive: true });
    let s = quelle; for (const [a, n] of paare) s = s.replace(a, n); writeFileSync(join(o, f.datei), s);
    let aus = '';
    for (const t of f.test) { const r = spawnSync(process.execPath, ['--test', '--test-timeout=20000', t], { cwd: o, encoding: 'utf8', timeout: 120000 }); aus += r.stdout + r.stderr; }
    if (f.smoke) { const r = spawnSync(process.execPath, [join(WURZEL, 'tests/smoke_neu_drucken.mjs')], { cwd: o, env: { ...process.env, WURZEL: o }, encoding: 'utf8', timeout: 300000 }); aus += r.stdout + r.stderr; }
    const rotZeilen = aus.split('\n').filter((z) => /✗ ROT|^not ok/.test(z));
    if (!rotZeilen.length) { durch++; console.log(`  ✗ NICHT GEFANGEN: ${f.name}`); }
    else if (rotZeilen.some((z) => f.erwartet.test(z))) { gefangen++; console.log(`  ✓ gefangen: ${f.name}\n      ${rotZeilen.find((z) => f.erwartet.test(z)).trim()}`); }
    else { falsch++; console.log(`  ⚠ ROT AUS FALSCHEM GRUND: ${f.name}\n      ${rotZeilen.slice(0, 3).map((z) => z.trim()).join('\n      ')}`); }
  } finally { rmSync(o, { recursive: true, force: true }); }
}
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${falsch} aus falschem Grund · ${tot} tote Anker`);
process.exitCode = durch || falsch || tot ? 1 : 0;
