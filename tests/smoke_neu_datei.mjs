// Probe im echten Browser: Dateien hinaus und hinein in der APK (Klaus 07.12.2026, Schritt 3.2). Die APK ist nachgestellt: eine gestellte
// Capacitor-Brücke beantwortet das Plugin AppDatei so, wie es paket/android/AppDateiPlugin.java.vorlage tut.
// Befund vorher: in der APK meldete „Sicherung gespeichert“, ohne dass eine Datei lag (die WebView lädt nichts über <a download>), „Sicherung
// teilen“ fehlte (kein navigator.share), und eine .json aus WhatsApp war in der Dateiwahl grau.
// Geprüft: (1) Sichern ruft den Speichern-Dialog mit der echten Sicherung, die Meldung nennt den Ort; (2) ohne Wahl „Nicht gespeichert“;
// (3) „Sicherung teilen“ steht da und ruft das Teilen-Menü; (4) „Öffnen mit“ führt zur Frage Hinzufügen/Ersetzen, auch wenn die Datei kommt,
// während die App läuft; (5) die Dateiwahl filtert nicht nach Typ; (6) im Browser bleibt es beim Download.
// Aufruf: node tests/smoke_neu_datei.mjs   (am Gerät NICHT gemessen)
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd();
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, p)); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const ORT = `http://localhost:${srv.address().port}/neu/`;
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
process.on('unhandledRejection', (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); });
const browser = await chromium.launch(), fehler = [];
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const SICH = JSON.stringify({ version: 10, recipes: [{ uid: 'r-wa1', name: 'Linsensuppe aus WhatsApp', cat: 'suppe', servings: 2, ings: [{ amt: '200', unit: 'g', name: 'Linsen' }], steps: [{ txt: 'Kochen.' }] }, { uid: 'r-wa2', name: 'Apfelkuchen aus WhatsApp', cat: 'backen', servings: 4, ings: [], steps: [] }] });

/* Die gestellte Brücke: antwortet wie das Plugin; window.__antwort steuert „gewählt“ oder „abgebrochen“, window.__eingang ist die Datei aus „Öffnen mit“. */
async function apk(eingang = null) {
  const k = await browser.newContext({ locale: 'de-DE', viewport: { width: 390, height: 800 }, serviceWorkers: 'block' });
  await k.addInitScript((e) => {
    window.__rufe = []; window.__antwort = 'gewaehlt'; window.__eingang = e;
    /* wie die Android-WebView: kein Web-Teilen */ try { delete Navigator.prototype.share; delete Navigator.prototype.canShare; } catch { /* egal */ }
    window.Capacitor = { isNativePlatform: () => true, Plugins: { App: { getLaunchUrl: async () => undefined, addListener: () => ({ remove() {} }) } },
      nativePromise: async (plugin, m, o) => {
        if (plugin !== 'AppDatei') throw Object.assign(new Error(`"${plugin}" plugin is not implemented on android`), { code: 'UNIMPLEMENTED' });
        window.__rufe.push({ m, name: o.name, typ: o.typ, text: o.b64 ? new TextDecoder().decode(Uint8Array.from(atob(o.b64), (c) => c.charCodeAt(0))) : '' });
        if (m === 'speichern') return window.__antwort === 'gewaehlt' ? { ort: o.name } : {};
        if (m === 'teilen') return undefined;
        if (m === 'eingang') { const x = window.__eingang; window.__eingang = null; return x || {}; }
        return {};
      } };
  }, eingang);
  const p = await k.newPage();
  p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && fehler.push(m.text()));
  await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await p.goto(ORT); await p.waitForSelector('.karte'); return { p, k };
}
const toast = (p) => p.locator('#toast').innerText();
const rufe = (p) => p.evaluate(() => window.__rufe);

try {
  console.log('1 · Sichern in der APK');
  { const { p, k } = await apk(), n = await p.locator('.karte').count();
    let dl = false; p.on('download', () => { dl = true; });
    await p.click('#leiste .fl-griff'); await p.click('#leiste [data-a=sichern]'); await warte(500);
    const r = (await rufe(p)).find((x) => x.m === 'speichern'); let sich = null; try { sich = JSON.parse(r?.text || ''); } catch { /* bleibt null */ }
    ok(!!r && /\.json$/.test(r.name) && r.typ === 'application/json', 'Sichern ruft Androids Speichern-Dialog (AppDatei.speichern) mit .json', JSON.stringify(r?.name));
    ok(sich?.recipes?.length === n && n > 0, 'was hinausgeht, ist die ganze Sicherung', `${sich?.recipes?.length} von ${n}`);
    ok((await toast(p)).includes('Sicherung gespeichert') && (await toast(p)).includes(r?.name || '§'), 'die Meldung nennt den Ort, an dem die Datei liegt', await toast(p));
    ok(!dl, 'kein Browser-Download nebenher');
    await p.evaluate(() => { window.__antwort = 'abgebrochen'; }); await p.click('#leiste .fl-griff'); await p.click('#leiste [data-a=sichern]'); await warte(500);
    ok((await toast(p)).includes('Nicht gespeichert') && !(await toast(p)).includes('Sicherung gespeichert'), 'ohne Wahl im Dialog: „Nicht gespeichert“ – nie „gespeichert“', await toast(p));

    console.log('2 · Teilen in der APK');
    await p.click('#leiste .fl-griff'); await p.click('#leiste [data-zu=werkstatt]'); await p.click('[data-a=werk-auf][data-g=sichern]');
    ok(await p.locator('[data-a=sicherung-teilen]').count() === 1, '„Sicherung teilen“ steht da, obwohl die WebView kein navigator.share kennt', String(await p.evaluate(() => typeof navigator.canShare))); ok(await p.evaluate(() => typeof navigator.canShare === 'undefined' && typeof navigator.share === 'undefined'), 'Selbst-Riegel: in der nachgestellten APK gibt es wirklich kein Web-Teilen');
    await p.click('[data-a=sicherung-teilen]'); await warte(500);
    const t = (await rufe(p)).find((x) => x.m === 'teilen'); let ts = null; try { ts = JSON.parse(t?.text || ''); } catch { /* null */ }
    ok(!!t && ts?.recipes?.length === n, 'es ruft das Teilen-Menü von Android (AppDatei.teilen) mit der ganzen Sicherung', JSON.stringify(t?.name));
    ok(await p.locator('#datei-sicherung').evaluate((e) => !e.hasAttribute('accept')), 'die Dateiwahl „Sicherung einlesen“ filtert nicht nach Typ (eine .json aus WhatsApp ist nicht grau)');
    ok(await p.locator('#kbp-datei-ein').count() === 0 || await p.locator('#kbp-datei-ein').evaluate((e) => !e.hasAttribute('accept')), 'die Projekt-Dateiwahl des Kreativbuchs auch nicht');
    await k.close(); }

  console.log('3 · „Öffnen mit“');
  { const { p, k } = await apk({ name: 'aus-whatsapp.json', text: SICH });
    await p.waitForSelector('#datei-inhalt', { timeout: 8000 }).catch(() => {});
    ok((await p.locator('#datei-inhalt').count()) === 1 && (await p.locator('#datei-inhalt').innerText()).includes('2 Rezepte'), 'beim Start mit einer Datei: die Frage „Hinzufügen / Ersetzen“ mit der Zahl der Rezepte');
    await p.click('[data-a=datei-dazu]'); await p.waitForFunction(() => [...document.querySelectorAll('.karte')].some((e) => e.innerText.includes('Linsensuppe aus WhatsApp')), null, { timeout: 8000 }).catch(() => {});
    ok(await p.locator('.karte', { hasText: 'Linsensuppe aus WhatsApp' }).count() === 1, '„Hinzufügen“ nimmt die Rezepte ins Buch');
    await p.evaluate((s) => { window.__eingang = { name: 'zweite.json', text: s.replace(/aus WhatsApp/g, 'aus der Mail').replace(/r-wa/g, 'r-ml') }; window.dispatchEvent(new Event('appdateieingang')); }, SICH);
    await p.waitForSelector('#datei-inhalt', { timeout: 8000 }).catch(() => {});
    ok(await p.locator('#datei-inhalt').count() === 1, 'kommt eine Datei, während die App läuft (Ereignis appdateieingang), steht die Frage wieder da');
    await p.evaluate(() => { window.__eingang = { name: 'kaputt.json', text: 'kein json' }; window.dispatchEvent(new Event('appdateieingang')); }); await warte(500);
    ok(/gelesen|keine gültige Sicherung/i.test(await toast(p)), 'eine unlesbare Datei wird gemeldet, nichts geht verloren', await toast(p));
    await k.close(); }

  console.log('4 · Im Browser bleibt es beim Download');
  { const k = await browser.newContext({ locale: 'de-DE', viewport: { width: 390, height: 800 }, serviceWorkers: 'block', acceptDownloads: true }), p = await k.newPage();
    await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort()); await p.goto(ORT); await p.waitForSelector('.karte');
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }), (async () => { await p.click('#leiste .fl-griff'); await p.click('#leiste [data-a=sichern]'); })()]);
    ok(/\.json$/.test(dl.suggestedFilename()) && (await toast(p)) === 'Sicherung gespeichert', 'Download mit .json, die Meldung wie bisher', await toast(p));
    await k.close(); }
  ok(!fehler.length, 'keine Fehler in der Konsole', fehler.slice(0, 3).join(' | '));
} catch (f) { rot++; console.log('  ✗ ROT: Absturz — ' + f.message); }
await browser.close(); srv.close();
console.log(`\n${gruen} grün · ${rot} ROT`);
process.exitCode = rot ? 1 : 0;
