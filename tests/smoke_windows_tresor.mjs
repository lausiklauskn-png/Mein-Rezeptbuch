// Probe mit der echten Windows-Hülle (Electron, unter Linux gefahren): gemeinsamer Tresor-Ordner (Klaus 07.12.2026: „alles an einem Ort“).
// Befund vorher: unter Windows fragte jede Sicherung mit „Speichern unter“, nichts landete von selbst an einem festen Ort.
// Geprüft: (1) die Hülle meldet den Tresor (/_huelle) · (2) Ordnerwahl beginnt in Dokumente\Tresor (wird angelegt), Satz davor ·
// (3) Sichern schreibt ohne Dialog in <Ordner>/Mein Rezeptbuch/Sicherungen · (4) automatisch im Leerlauf · (5) einzelne Rezepte ·
// (6) „Sicherung einlesen“ zeigt die Dateien · (7) nichts außerhalb des Ordners: „..“, absolute Pfade, Verknüpfungen nach draußen ·
// (8) nach einem Neustart der Hülle gemerkt · (9) weiter keine Brücke (kein require, kein Capacitor).
// Der Dialog selbst ist ersetzt (dialog.showOpenDialog in der Probe), er merkt sich die Vorgabe.
// Aufruf: ELECTRON=<pfad zum electron-Programm> xvfb-run -a node tests/smoke_windows_tresor.mjs   (unter Windows NICHT gemessen)
import { createRequire } from 'node:module';
import { cpSync, mkdtempSync, writeFileSync, existsSync, readFileSync, mkdirSync, readdirSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
const require = createRequire(import.meta.url); const { _electron } = require('playwright');
const WURZEL = process.env.WURZEL || process.cwd(), ELECTRON = process.env.ELECTRON;
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
if (!ELECTRON || !existsSync(ELECTRON)) { console.log('ELECTRON fehlt (Pfad zum electron-Programm).'); process.exit(2); }
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

const O = mkdtempSync(join(tmpdir(), 'huelle-tresor-')), H = join(O, 'app'), HEIM = join(O, 'heim'), DOK = join(O, 'Dokumente'), DRAUSSEN = join(O, 'draussen');
for (const d of [H, join(H, 'www'), HEIM, DOK, DRAUSSEN]) mkdirSync(d, { recursive: true });
writeFileSync(join(DRAUSSEN, 'geheim.json'), '{"geheim":1}');
for (const d of ['haupt.cjs', 'pfad.cjs']) cpSync(join(WURZEL, 'paket/windows', d), join(H, d));
writeFileSync(join(H, 'paket-windows.json'), JSON.stringify({ ausgabe: 'rezeptbuch', titel: 'Probe', appId: 'de.probe.huelle', datenOrdner: 'probe-huelle-tresor', grund: '#2a1a10' }));
writeFileSync(join(H, 'package.json'), JSON.stringify({ name: 'probe-huelle', main: 'haupt.cjs' }));
for (const d of ['neu', 'kern', 'assets', 'ausgaben', 'icons', 'sbkim', 'beispiele']) if (existsSync(join(WURZEL, d))) cpSync(join(WURZEL, d), join(H, 'www', d), { recursive: true });
writeFileSync(join(H, 'www', 'index.html'), '<!doctype html><meta http-equiv="refresh" content="0;url=neu/index.html">');
const env = { ...process.env, HOME: HEIM, XDG_CONFIG_HOME: join(HEIM, '.config'), XDG_DOCUMENTS_DIR: DOK, LANG: 'de_DE.UTF-8', LANGUAGE: 'de' };
let VORGABE = '', S = '', R = '';   /* Dokumente: so, wie Electron ihn findet (unter Linux über die XDG-Ordner, sonst der Heimordner) */
const SATZ = 'Lege einen Ordner „Tresor“ an und wähle ihn. Alle Apps wählen denselben.';
const ls = (d) => { try { return readdirSync(d).sort(); } catch { return []; } };

async function starte() {
  const app = await _electron.launch({ executablePath: ELECTRON, args: ['--no-sandbox', '--lang=de', H], env });
  /* der Ersatz für den Dialog: nimmt die Vorgabe (wie ein Klick auf „Ordner auswählen“) und merkt sie sich für die Probe */
  await app.evaluate(({ dialog }) => { globalThis.__vorgabe = []; dialog.showOpenDialog = async (fenster, o) => { globalThis.__vorgabe.push(o); return { canceled: false, filePaths: [o.defaultPath] }; }; });
  const p = await app.firstWindow(); const fehler = [];
  p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && fehler.push(m.text()));
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(420, 820));
  await p.waitForSelector('.karte', { timeout: 30000 });
  return { app, p, fehler };
}
const einstellungen = async (p) => { if (await p.locator('#leiste .fl-griff').isVisible()) await p.click('#leiste .fl-griff'); await p.click('#leiste [data-zu=werkstatt]'); if (!(await p.locator('[data-a=werk-auf][data-g=sichern][aria-expanded=true]').count())) await p.click('[data-a=werk-auf][data-g=sichern]'); await p.waitForFunction(() => document.querySelector('#to-stand')?.dataset.to, null, { timeout: 8000 }).catch(() => {}); };
const toast = (p) => p.locator('#toast').innerText().catch(() => '');
async function bisDa(f, ms = 15000) { for (const t0 = Date.now(); Date.now() - t0 < ms; await warte(300)) if (f()) return true; return false; }

let app;
try {
  console.log('1 · Erster Start, Ordner wählen');
  let s = await starte(); app = s.app; const { p } = s;
  VORGABE = join(await app.evaluate(({ app: a }) => a.getPath('documents')), 'Tresor'); S = join(VORGABE, 'Mein Rezeptbuch', 'Sicherungen'); R = join(VORGABE, 'Mein Rezeptbuch', 'Rezepte');
  ok(await p.evaluate(async () => (await (await fetch('/_huelle')).json()).tresor === 1), '/_huelle meldet den Tresor-Ordner');
  await einstellungen(p);
  ok(await p.locator('#to-stand[data-to=frei]').count() === 1, 'Einstellungen: „Tresor-Ordner wählen“');
  await p.click('#to-stand'); await p.waitForSelector('#to-satz', { timeout: 5000 }).catch(() => {});
  ok((await p.locator('#to-satz').innerText().catch(() => '')) === SATZ, 'der Satz steht vor der Wahl');
  await p.click('.fenster [data-a=ja]');
  await p.waitForFunction(() => document.querySelector('#to-stand')?.dataset.to === 'gewaehlt', null, { timeout: 8000 }).catch(() => {});
  const v = await app.evaluate(() => globalThis.__vorgabe);
  ok(v.length === 1 && v[0].defaultPath === VORGABE && v[0].properties.includes('openDirectory') && existsSync(VORGABE), 'die Wahl beginnt in Dokumente\\Tresor (angelegt)', JSON.stringify(v[0]?.defaultPath));
  ok((await p.locator('#to-stand').innerText()).includes('„Tresor“'), 'die Zeile nennt den Ordner');

  console.log('2 · Automatisch und von Hand');
  ok(await bisDa(() => ls(S).some((x) => x.endsWith('(auto).json'))), 'automatische Sicherung im Leerlauf, ohne Dialog', ls(S).join(' · '));
  await p.click('.gruppe[data-g=sichern] [data-a=sichern]'); await warte(800);
  const hand = ls(S).filter((x) => !x.includes('(auto)'));
  ok(hand.length === 1 && (await toast(p)).includes(hand[0]), 'Sichern legt die Datei in Mein Rezeptbuch/Sicherungen, die Meldung nennt sie', (await toast(p)) + ' / ' + hand.join(' · '));
  let sich = null; try { sich = JSON.parse(readFileSync(join(S, hand[0]), 'utf8')); } catch { /* null */ }
  ok(sich?.recipes?.length > 0 && sich.version === 11, 'dort liegt die Komplett-Sicherung', String(sich?.recipes?.length));
  ok(!ls(S).some((x) => x.includes('.schreibt-')), 'keine halbe Nebendatei bleibt liegen');

  console.log('3 · Einzelne Rezepte und Einlesen');
  await einstellungen(p); await p.click('[data-a=to-rezepte]'); await p.waitForSelector('.to-wahl', { timeout: 5000 }).catch(() => {});
  await p.locator('.to-wahl').nth(0).check(); await p.click('[data-a=to-rezepte-los]'); await warte(800);
  ok(ls(R).length === 1, 'ein Rezept als eigene Datei in Mein Rezeptbuch/Rezepte', ls(R).join(' · '));
  await einstellungen(p); await p.click('.gruppe[data-g=sichern] [data-a=einlesen]'); await p.waitForSelector('[data-teil=sicherungen]', { timeout: 5000 }).catch(() => {});
  ok(await p.locator('[data-teil=sicherungen] [data-a=to-lesen]').count() === 2 && await p.locator('[data-teil=rezepte] [data-a=to-lesen]').count() === 1, '„Sicherung einlesen“ zeigt Sicherungen und Rezepte getrennt');
  await p.locator('[data-teil=sicherungen] [data-a=to-lesen]').first().click(); await p.waitForSelector('#datei-inhalt', { timeout: 5000 }).catch(() => {});
  ok((await p.locator('#datei-inhalt').innerText().catch(() => '')).includes(`${sich?.recipes?.length} Rezepte`), 'ein Tipp liest die Datei');
  await p.click('.fenster [data-a=fenster-zu]').catch(() => {});

  console.log('3b · Bibliothek (08.12.2026): das offene Buch wird überschrieben, keine zweite Datei');
  { const BIB = join(VORGABE, 'Mein Rezeptbuch', 'Bibliothek');
    const leiste = async () => { if (await p.locator('#leiste .fl-griff').isVisible().catch(() => false)) await p.click('#leiste .fl-griff'); if ((await p.locator('#leiste .bib-kopf').getAttribute('aria-expanded')) !== 'true') await p.click('#leiste .bib-kopf'); };
    await leiste(); await p.waitForSelector('#leiste [data-bib=leer]', { timeout: 8000 }).catch(() => {});
    await p.click('#leiste [data-a=bib-neu]'); await p.fill('#bib-name', 'Brot'); await p.click('.fenster [data-a=bib-neu-los]');
    ok(await bisDa(() => ls(BIB).includes('Brot.json')), 'Neues Buch: Mein Rezeptbuch/Bibliothek/Brot.json', ls(BIB).join(' · '));
    const n0 = JSON.parse(readFileSync(join(BIB, 'Brot.json'), 'utf8')).recipes.length;
    /* eine Änderung, die die Karten stehen lässt (Teil 5 braucht sie): ein zweites Buch von außen, „Dazunehmen“ */
    { const t = JSON.parse(readFileSync(join(BIB, 'Brot.json'), 'utf8')); writeFileSync(join(BIB, 'Suppen.json'), JSON.stringify({ ...t, recipes: [{ ...t.recipes[0], uid: 'suppe-x', name: 'Suppe X', steps: ['Kochen'] }] })); }
    await leiste(); await p.click('#leiste .bib-kopf'); await leiste(); await p.waitForSelector('#leiste .bib-b[data-buch=Suppen]', { timeout: 8000 }).catch(() => {});
    await p.click('#leiste .bib-b[data-buch=Suppen]'); await p.click('.fenster [data-a=bib-dazu]'); await warte(300);
    await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { get: () => 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    const n1 = () => { try { return JSON.parse(readFileSync(join(BIB, 'Brot.json'), 'utf8')).recipes.length; } catch { return -1; } };
    ok(await bisDa(() => n1() !== n0, 8000), 'beim Verlassen in seine Datei geschrieben', `${n0} → ${n1()}`);
    ok(n1() === n0 + 1 && ls(BIB).join(' · ') === 'Brot.json · Suppen.json', 'überschrieben: eine Datei je Buch, kein „ (2)“, keine halbe Nebendatei', ls(BIB).join(' · '));
    ok(ls(S).filter((x) => x.includes(' (kopie) ')).length === 1, 'genau eine Sicherheitskopie in Sicherungen', ls(S).join(' · '));
    await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { get: () => 'visible', configurable: true }); }); }

  console.log('4 · Nichts außerhalb des Ordners');
  symlinkSync(DRAUSSEN, join(VORGABE, 'weg'));
  const st = await p.evaluate(async () => { const f = (a, o) => fetch(a, o).then((r) => r.status); return {
    hoch: await f('/_tresor/datei?pfad=' + encodeURIComponent('../draussen/geheim.json')),
    absolut: await f('/_tresor/datei?pfad=' + encodeURIComponent('/etc/passwd')),
    verkn: await f('/_tresor/datei?pfad=' + encodeURIComponent('weg/geheim.json')),
    schreibHoch: await f('/_tresor/datei?pfad=' + encodeURIComponent('../boese.json'), { method: 'PUT', body: '{}' }),
    keinJson: await f('/_tresor/datei?pfad=' + encodeURIComponent('Mein Rezeptbuch/x.exe'), { method: 'PUT', body: 'MZ' }),
    loeschHoch: await f('/_tresor/datei?pfad=' + encodeURIComponent('../draussen/geheim.json'), { method: 'DELETE' }) }; });
  ok(Object.values(st).every((x) => x === 400), '„..“, absolute Pfade, Verknüpfungen nach draußen und andere Endungen: abgelehnt', JSON.stringify(st));
  ok(existsSync(join(DRAUSSEN, 'geheim.json')) && !existsSync(join(VORGABE, '..', 'boese.json')), 'draußen ist nichts gelesen, geschrieben oder gelöscht');

  console.log('5 · Neustart');
  await app.close(); s = await starte(); app = s.app;
  await einstellungen(s.p);
  ok(await s.p.locator('#to-stand[data-to=gewaehlt]').count() === 1, 'nach dem Neustart ist der Ordner gemerkt, ohne neue Wahl');
  ok((await app.evaluate(() => globalThis.__vorgabe)).length === 0, 'kein Dialog beim Neustart');
  ok(await s.p.evaluate(() => typeof require === 'undefined' && typeof process === 'undefined' && typeof window.Capacitor === 'undefined'), 'weiter keine Brücke: kein require, kein process, kein Capacitor');
  ok(!s.fehler.length, 'keine Fehler in der Konsole', s.fehler.slice(0, 3).join(' | '));
} catch (f) { rot++; console.log('  ✗ ROT: Absturz — ' + f.message); }
await app?.close().catch(() => {});
console.log(`\n${gruen} grün · ${rot} ROT`);
process.exitCode = rot ? 1 : 0;
