// Probe im echten Browser: Text/Link teilen (Paket H, Klaus 08.12.2026 mit APK 0.31.0: „Teilen wird nur in die Zwischenablage kopiert.“).
// Befund vorher: das QR-Fenster zeigte „Link teilen“ nur, wenn es navigator.share gibt – in der WebView der APK gibt es das nicht. Übrig blieb
// „Link kopieren“, also die Zwischenablage. Kern teileText (kern/oberflaeche/dateiausgabe.mjs) geht in der APK über Androids Teilen-Menü
// (Plugin AppDatei „teileText“, ACTION_SEND text/plain).
// Geprüft:
//  1 · APK (gestellte Brücke): „Link teilen“ steht da und ruft AppDatei.teileText mit dem Link und dem Rezeptnamen – NICHT die Zwischenablage.
//      Auch im Fenster „Mehrere Rezepte per QR-Code“.
//  2 · ältere APK ohne teileText: der Link landet in der Zwischenablage, und die Meldung sagt es samt „bitte aktualisieren“.
//  3 · Browser mit navigator.share: geteilt wird über das Teilen-Menü des Browsers (als url).
//  4 · ohne Teilen (wie die Windows-Hülle): kein „Link teilen“, nur „Link kopieren“ (benannte Grenze: Electron kennt kein Teilen).
// Aufruf: node tests/smoke_neu_text_teilen.mjs   (am Gerät NICHT gemessen; die APK ist hier nachgestellt, Gradle läuft erst im Release)
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd();
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, p)); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const ORT = `http://localhost:${srv.address().port}/neu/`;
const OEFF = JSON.parse(await readFile(join(WURZEL, 'ausgaben/rezeptbuch/ausgabe.json'), 'utf8')).teilen.webAdresse;
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
const browser = await chromium.launch(), fehler = [];
let beendet = false;
const ende = async () => { if (beendet) return; beendet = true; await browser.close().catch(() => {}); srv.close(); console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0; };
process.on('unhandledRejection', async (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); await ende(); });
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const bis = (p, f, arg, ms = 6000) => p.waitForFunction(f, arg, { timeout: ms }).then(() => true).catch(() => false);

/* art: 'apk' (Plugin mit teileText) · 'apk-alt' (Plugin ohne teileText) · 'share' (Browser mit navigator.share) · 'ohne' (kein Teilen) */
async function seite(art) {
  const k = await browser.newContext({ locale: 'de-DE', viewport: { width: 390, height: 800 }, serviceWorkers: 'block' });
  await k.addInitScript((art) => {
    window.__ablage = []; window.__rufe = []; window.__share = [];
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.__ablage.push(t); }, readText: async () => window.__ablage.at(-1) || '' }, configurable: true });
    if (art === 'share') navigator.share = async (o) => { window.__share.push(o); };
    else { try { delete Navigator.prototype.share; delete Navigator.prototype.canShare; } catch { /* egal */ } navigator.share = undefined; }
    if (art.startsWith('apk')) window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { App: { getLaunchUrl: async () => undefined, addListener: () => ({ remove() {} }) } },
      nativePromise: async (pl, m, o = {}) => {
        window.__rufe.push([pl, m, o]);
        if (pl === 'AppDatei' && m === 'teileText') { if (art === 'apk-alt') { const f = new Error(`"AppDatei.teileText()" is not implemented on android`); f.code = 'UNIMPLEMENTED'; throw f; } return {}; }
        if (pl === 'AppDatei' && m === 'eingang') return {};
        throw Object.assign(new Error('not implemented'), { code: 'UNIMPLEMENTED' }); } };
  }, art);
  const p = await k.newPage();
  p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && fehler.push(m.text()));
  await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 });
  return { p, k };
}
async function qr(p) {
  await p.locator('.karte').first().click(); await p.waitForSelector('.rezept-held h1');
  if (!(await p.locator('.rwerk').count())) await p.click('[data-a=rleiste]'); await p.click('.rwerk [data-a=rmenue]'); await p.click('#rmenue [data-a=qr]'); await p.waitForSelector('#qr-bild svg');
  return (await p.locator('.rezept-held h1').innerText()).trim();
}
const teilRufe = (p) => p.evaluate(() => window.__rufe.filter(([pl, m]) => pl === 'AppDatei' && m === 'teileText'));

try {
  console.log('1 · APK: Androids Teilen-Menü statt Zwischenablage');
  { const { p, k } = await seite('apk'), name = await qr(p);
    ok(await p.locator('[data-a=qr-teilen]').count() === 1, 'in der APK steht „Link teilen“');
    if (await p.locator('[data-a=qr-teilen]').count()) await p.click('[data-a=qr-teilen]');
    await bis(p, () => window.__rufe.some(([, m]) => m === 'teileText'));
    const r = await teilRufe(p);
    ok(r.length === 1 && r[0][2].text.startsWith(OEFF + '#share=') && r[0][2].titel === name, 'ruft AppDatei.teileText mit dem Link (öffentliche Adresse) und dem Rezeptnamen', JSON.stringify(r).slice(0, 160));
    ok((await p.evaluate(() => window.__ablage.length)) === 0, 'nichts in der Zwischenablage');
    ok(!/Zwischenablage/.test(await p.locator('#toast').innerText().catch(() => '')), 'keine Meldung „Zwischenablage“');
    /* mehrere Rezepte per QR-Code: derselbe Weg */
    await p.keyboard.press('Escape'); await p.evaluate(() => { const b = document.createElement('button'); b.dataset.a = 'qr-paket'; b.hidden = true; document.body.append(b); b.click(); b.remove(); });
    await p.waitForSelector('.pq-wahl', { timeout: 8000 });
    for (const c of await p.locator('.pq-wahl:checked').all()) await c.uncheck();
    for (const c of (await p.locator('.pq-wahl').all()).slice(0, 2)) await c.check();
    await bis(p, () => !document.querySelector('#pq-zeigen')?.disabled); await p.click('#pq-zeigen');
    ok(await bis(p, () => document.querySelector('.fenster [data-a=qr-teilen]'), null, 8000), 'Mehrere Rezepte per QR-Code: auch dort „Link teilen“');
    if (await p.locator('.fenster [data-a=qr-teilen]').count()) await p.click('.fenster [data-a=qr-teilen]');
    await bis(p, () => window.__rufe.filter(([, m]) => m === 'teileText').length === 2);
    const r2 = await teilRufe(p);
    ok(r2.length === 2 && /#paket=/.test(r2[1]?.[2]?.text || ''), 'und es geht als Paket-Link an AppDatei.teileText', String(JSON.stringify(r2.at(-1) ?? null)).slice(0, 120));
    await k.close(); }

  console.log('2 · ältere APK ohne teileText');
  { const { p, k } = await seite('apk-alt'); await qr(p);
    if (await p.locator('[data-a=qr-teilen]').count()) await p.click('[data-a=qr-teilen]');
    ok(await bis(p, () => window.__ablage.length === 1 && window.__ablage[0].includes('#share=')), 'der Link landet in der Zwischenablage');
    ok(await bis(p, () => /Diese Fassung der App kann noch nicht teilen – in die Zwischenablage kopiert/.test(document.querySelector('#toast')?.innerText || '')), 'und die Meldung sagt es ehrlich, mit „bitte aktualisieren“', await p.locator('#toast').innerText().catch(() => ''));
    await k.close(); }

  console.log('3 · Browser mit navigator.share');
  { const { p, k } = await seite('share'), name = await qr(p);
    await p.click('[data-a=qr-teilen]');
    ok(await bis(p, () => window.__share.length === 1), 'geteilt über das Teilen-Menü des Browsers');
    const o = await p.evaluate(() => window.__share[0]);
    ok(o?.title === name && /#share=/.test(o?.url || ''), 'als url mit dem Rezeptnamen', JSON.stringify(o).slice(0, 100));
    ok((await p.evaluate(() => window.__ablage.length)) === 0, 'nichts in der Zwischenablage');
    await k.close(); }

  console.log('4 · ohne Teilen (Windows-Hülle, Electron)');
  { const { p, k } = await seite('ohne'); await qr(p);
    ok(await p.locator('[data-a=qr-teilen]').count() === 0 && await p.locator('[data-a=qr-kopieren]').count() === 1, 'kein „Link teilen“, nur „Link kopieren“');
    await k.close(); }

  ok(!fehler.length, 'keine Fehler in der Konsole', fehler.slice(0, 3).join(' | '));
} catch (f) { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); }
await ende();
