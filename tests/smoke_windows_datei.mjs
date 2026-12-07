// Probe mit der echten Windows-Hülle (Electron, unter Linux gefahren): Dateien hinaus und hinein (Klaus 07.12.2026, Schritt 3.2 für Windows).
// Befund vorher: ein Download öffnete „Speichern unter“, die App meldete aber sofort „gespeichert“ – auch nach „Abbrechen“; eine .json ließ
// sich nicht mit der App öffnen.
// Geprüft: (1) Start mit einer .json auf der Befehlszeile („Öffnen mit“) → Frage Hinzufügen/Ersetzen; (2) Sichern legt die Datei ab, die
// Meldung nennt den Ort; (3) „Abbrechen“ im Dialog → „Nicht gespeichert“; (4) eine zweite .json an die schon offene App → wieder die Frage;
// (5) die Seite hat weiter keine Brücke (kein require, kein Capacitor).
// Der Dialog selbst ist hier ersetzt: ein zusätzlicher will-download-Hörer in der Probe setzt den Pfad oder bricht ab.
// Aufruf: ELECTRON=<pfad zum electron-Programm> xvfb-run -a node tests/smoke_windows_datei.mjs   (unter Windows NICHT gemessen)
import { createRequire } from 'node:module';
import { cpSync, mkdtempSync, writeFileSync, existsSync, readFileSync, mkdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
const require = createRequire(import.meta.url); const { _electron } = require('playwright');
const WURZEL = process.env.WURZEL || process.cwd(), ELECTRON = process.env.ELECTRON;
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
if (!ELECTRON || !existsSync(ELECTRON)) { console.log('ELECTRON fehlt (Pfad zum electron-Programm).'); process.exit(2); }
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

/* Ordner wie im Paket: haupt.cjs, pfad.cjs, paket-windows.json, www/ mit Startseite */
const O = mkdtempSync(join(tmpdir(), 'huelle-')), H = join(O, 'app'), HEIM = join(O, 'heim'), DOK = join(O, 'ablage');
for (const d of [H, join(H, 'www'), HEIM, DOK]) mkdirSync(d, { recursive: true });
for (const d of ['haupt.cjs', 'pfad.cjs']) cpSync(join(WURZEL, 'paket/windows', d), join(H, d));
writeFileSync(join(H, 'paket-windows.json'), JSON.stringify({ ausgabe: 'rezeptbuch', titel: 'Probe', appId: 'de.probe.huelle', datenOrdner: 'probe-huelle', grund: '#2a1a10' }));
writeFileSync(join(H, 'package.json'), JSON.stringify({ name: 'probe-huelle', main: 'haupt.cjs' }));
for (const d of ['neu', 'kern', 'assets', 'ausgaben', 'icons', 'sbkim', 'beispiele']) if (existsSync(join(WURZEL, d))) cpSync(join(WURZEL, d), join(H, 'www', d), { recursive: true });
writeFileSync(join(H, 'www', 'index.html'), '<!doctype html><meta http-equiv="refresh" content="0;url=neu/index.html">');
const SICH = (wort, uid) => JSON.stringify({ version: 10, recipes: [{ uid: uid + '1', name: 'Linsensuppe ' + wort, cat: 'suppe', servings: 2, ings: [], steps: [] }, { uid: uid + '2', name: 'Apfelkuchen ' + wort, cat: 'backen', servings: 4, ings: [], steps: [] }] });
const EINS = join(O, 'aus der Mail.json'), ZWEI = join(O, 'zweite.json');
writeFileSync(EINS, SICH('aus der Mail', 'r-ml')); writeFileSync(ZWEI, SICH('vom Stick', 'r-st'));
const env = { ...process.env, HOME: HEIM, XDG_CONFIG_HOME: join(HEIM, '.config'), XDG_DOCUMENTS_DIR: DOK, LANG: 'de_DE.UTF-8', LANGUAGE: 'de' };

const app = await _electron.launch({ executablePath: ELECTRON, args: ['--no-sandbox', '--lang=de', H, EINS], env });
const fehler = [];
try {
  /* der Ersatz für den Dialog: Pfad setzen oder abbrechen, gesteuert über globalThis.__wahl */
  await app.evaluate(({ session }, dok) => { globalThis.__wahl = 'speichern'; globalThis.__spur = []; session.defaultSession.on('will-download', (e, item) => { globalThis.__spur.push(item.getFilename()); item.once('done', (x, z) => globalThis.__spur.push(z)); if (globalThis.__wahl === 'speichern') item.setSavePath(dok + '/' + item.getFilename()); else item.cancel(); }); }, DOK);
  const p = await app.firstWindow();
  p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && fehler.push(m.text()));
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(420, 820));   /* schmal wie in den übrigen Proben: die Leiste trägt „Sichern“ */
  await p.waitForSelector('.karte', { timeout: 30000 });
  const toast = () => p.locator('#toast').innerText();
  const sichern = async () => { if (await p.locator('#leiste .fl-griff').isVisible()) await p.click('#leiste .fl-griff'); await p.click('#leiste [data-a=sichern]', { timeout: 10000 }); };

  console.log('1 · Start mit einer .json („Öffnen mit“)');
  await p.waitForSelector('#datei-inhalt', { timeout: 8000 }).catch(() => {});
  ok((await p.locator('#datei-inhalt').count()) === 1 && (await p.locator('#datei-inhalt').innerText()).includes('2 Rezepte'), 'die Frage „Hinzufügen / Ersetzen“ steht da, mit der Zahl der Rezepte');
  await p.click('[data-a=datei-dazu]').catch(() => {});
  await p.waitForFunction(() => [...document.querySelectorAll('.karte')].some((e) => e.innerText.includes('Linsensuppe aus der Mail')), null, { timeout: 8000 }).catch(() => {});
  ok(await p.locator('.karte', { hasText: 'Linsensuppe aus der Mail' }).count() === 1, '„Hinzufügen“ nimmt die Rezepte ins Buch');
  ok(await p.evaluate(async () => (await fetch('/_eingang')).status) === 204, 'die Datei wird nur einmal ausgegeben (danach 204)');

  console.log('2 · Sichern');
  const n = await p.locator('.karte').count();
  await sichern();
  await p.waitForFunction(() => /gespeichert/i.test(document.querySelector('#toast')?.innerText || ''), null, { timeout: 8000 }).catch(() => {});
  const t1 = await toast(), datei = (t1.match(/· (.+\.json)/) || [])[1] || '';
  let sich = null; try { sich = JSON.parse(readFileSync(datei, 'utf8')); } catch { /* null */ }
  ok(t1.startsWith('Sicherung gespeichert · ') && datei.startsWith(DOK), 'die Meldung nennt den Ort, an dem die Datei liegt', t1);
  ok(sich?.recipes?.length === n && n > 0, 'dort liegt die ganze Sicherung', `${sich?.recipes?.length} von ${n}`);

  console.log('3 · „Abbrechen“ im Dialog');
  await app.evaluate(() => { globalThis.__wahl = 'abbrechen'; });
  await p.evaluate(() => { document.querySelector('#toast').innerText = ''; });
  await sichern();
  await p.waitForFunction(() => /gespeichert/i.test(document.querySelector('#toast')?.innerText || ''), null, { timeout: 8000 }).catch(() => {});
  ok((await toast()).includes('Nicht gespeichert') && !(await toast()).includes('Sicherung gespeichert'), 'nach „Abbrechen“: „Nicht gespeichert“ – nie „gespeichert“', await toast());

  console.log('4 · Eine zweite .json an die offene App');
  const zweit = spawn(ELECTRON, ['--no-sandbox', H, ZWEI], { env, stdio: 'ignore' });
  const ende = await Promise.race([new Promise((r) => zweit.on('exit', (c) => r('ende ' + c))), warte(15000).then(() => 'läuft noch')]);
  ok(ende.startsWith('ende'), 'der zweite Start beendet sich sofort (ein Fenster, ein Datenordner)', ende); if (!ende.startsWith('ende')) zweit.kill();
  await p.waitForSelector('#datei-inhalt', { timeout: 8000 }).catch(() => {});
  ok((await p.locator('#datei-inhalt').count()) === 1 && (await p.locator('#datei-inhalt').innerText()).includes('2 Rezepte'), 'die Frage steht wieder da (Ereignis appdateieingang)');
  await p.click('[data-a=datei-dazu]').catch(() => {});
  await p.waitForFunction(() => [...document.querySelectorAll('.karte')].some((e) => e.innerText.includes('Apfelkuchen vom Stick')), null, { timeout: 8000 }).catch(() => {});
  ok(await p.locator('.karte', { hasText: 'Apfelkuchen vom Stick' }).count() === 1, 'und „Hinzufügen“ nimmt sie ins Buch');

  console.log('5 · Keine Brücke');
  ok(await p.evaluate(() => typeof require === 'undefined' && typeof process === 'undefined' && typeof window.Capacitor === 'undefined'), 'die Seite hat kein require, kein process, kein Capacitor');
  ok(await p.evaluate(() => location.href.startsWith('app://paket/')), 'die Seite läuft unter app://paket/', await p.evaluate(() => location.href));
  ok(!fehler.length, 'keine Fehler in der Konsole', fehler.slice(0, 3).join(' | '));
} catch (f) { rot++; console.log('  ✗ ROT: Absturz — ' + f.message); }
await app.close().catch(() => {});
console.log(`\n${gruen} grün · ${rot} ROT`);
process.exitCode = rot ? 1 : 0;
