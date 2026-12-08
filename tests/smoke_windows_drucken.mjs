// Probe mit der echten Windows-Hülle (Electron, unter Linux mit xvfb gefahren): öffnet Drucken einen Dialog? (Paket A, 08.12.2026)
// In der APK war window.print() stumm. Hier gemessen: print() im Sandbox-Rahmen von drucke() öffnet den Druckdialog des Systems
// (unter Linux GTK mit „Print to File“) und hält die Seite modal an. Die Hülle braucht deshalb keinen eigenen Druck-Weg.
// Geprüft: (1) vor dem Tipp antwortet die Seite; (2) nach „Drucken“ antwortet sie nicht mehr (modaler Dialog offen); (3) ein Bild des
// Bildschirms liegt in $BILD (zum Ansehen). Woran das hängt, ist eine Deutung: blockiert die Seite, ist ein modaler Dialog offen.
// Aufruf: ELECTRON=<pfad zum electron-Programm> xvfb-run -a -s "-screen 0 1280x900x24" node tests/smoke_windows_drucken.mjs
//   (unter Windows NICHT gemessen; dort erscheint der Windows-Druckdialog mit „Microsoft Print to PDF“ – nicht gesehen)
import { createRequire } from 'node:module';
import { cpSync, mkdtempSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
const require = createRequire(import.meta.url); const { _electron } = require('playwright');
const WURZEL = process.env.WURZEL || process.cwd(), ELECTRON = process.env.ELECTRON, BILD = process.env.BILD || join(tmpdir(), 'windows-druck.png');
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
if (!ELECTRON || !existsSync(ELECTRON)) { console.log('ELECTRON fehlt (Pfad zum electron-Programm).'); process.exit(2); }
const antwortet = (p, ms) => Promise.race([p.evaluate(() => true), new Promise((r) => setTimeout(() => r(false), ms))]);
const O = mkdtempSync(join(tmpdir(), 'huelle-')), H = join(O, 'app'), HEIM = join(O, 'heim');
for (const d of [H, join(H, 'www'), HEIM]) mkdirSync(d, { recursive: true });
for (const d of ['haupt.cjs', 'pfad.cjs']) cpSync(join(WURZEL, 'paket/windows', d), join(H, d));
writeFileSync(join(H, 'paket-windows.json'), JSON.stringify({ ausgabe: 'rezeptbuch', titel: 'Probe', appId: 'de.probe.huelle', datenOrdner: 'probe-huelle', grund: '#2a1a10' }));
writeFileSync(join(H, 'package.json'), JSON.stringify({ name: 'probe-huelle', main: 'haupt.cjs' }));
for (const d of ['neu', 'kern', 'assets', 'ausgaben', 'icons', 'sbkim', 'beispiele']) if (existsSync(join(WURZEL, d))) cpSync(join(WURZEL, d), join(H, 'www', d), { recursive: true });
writeFileSync(join(H, 'www', 'index.html'), '<!doctype html><meta http-equiv="refresh" content="0;url=neu/index.html">');
const env = { ...process.env, HOME: HEIM, XDG_CONFIG_HOME: join(HEIM, '.config'), LANG: 'de_DE.UTF-8' };
const app = await _electron.launch({ executablePath: ELECTRON, args: ['--no-sandbox', '--lang=de', H], env });
const p = await app.firstWindow(); await p.waitForSelector('.karte', { timeout: 30000 });
await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(500, 700));
ok(await antwortet(p, 3000), 'vor dem Tipp antwortet die Seite');
await p.locator('.karte').first().click(); await p.waitForSelector('.tzeile h1'); await p.click('[data-a=rleiste]'); await p.click('.rwerk [data-a=rmenue]');
p.locator('#rmenue [data-a=drucken]').click().catch((f) => console.log('click', f.message));
await new Promise((r) => setTimeout(r, 4000));
ok(!(await antwortet(p, 3000)), 'nach „Drucken“ hält ein modaler Dialog die Seite an (der Druckdialog des Systems ist offen)');
try { execSync(`import -window root ${JSON.stringify(BILD)}`, { env: process.env }); console.log('  · Bild des Schirms: ' + BILD); } catch { console.log('  · kein Bild (ImageMagick „import“ fehlt)'); }
await app.close().catch(() => {});
console.log(`\n${gruen} grün · ${rot} ROT`); process.exit(rot ? 1 : 0);
