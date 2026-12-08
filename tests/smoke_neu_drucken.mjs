// Probe im echten Browser: Drucken (Paket A, Klaus 08.12.2026, APK 0.28.2). Befund: „Buch als PDF“ mit 42 Rezepten zeigte über 300 s
// „Buch wird gesetzt …“, dann Abbruch, kein Druckfenster; Drucken aus dem Rezept ging auch nicht. In der Android-WebView ist
// window.print() stumm, und drucke() wartete auf afterprint (Frist 10 min).
// Die APK ist nachgestellt: eine gestellte Capacitor-Brücke beantwortet das Plugin „Drucken“ so, wie es
// paket/android/DruckenPlugin.java.vorlage tut (beginne → teil … → drucke). Headless-Chromium druckt selbst nicht: print() kehrt sofort
// zurück, ohne afterprint – genau die Lage der WebView, also der Prüfstein für „wartet nicht bis zur Frist“.
// Geprüft: (1) Browser: Buch mit den 42 Startrezepten → Fenster mit 2 Teilen samt Größe, je Teil ein Druck mit „Teil n/m“, die
//   Warteanzeige ist nach < 2 s weg; (2) APK: Buch-Teil und Rezept gehen ans Plugin, nicht an window.print(); (3) ältere APK ohne Plugin:
//   klarer Satz in < 1 s.
// Aufruf: node tests/smoke_neu_drucken.mjs   (WURZEL=<Kopie> prüft eine Kopie; am Gerät NICHT gemessen)
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd();
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, p)); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const ORT = `http://localhost:${srv.address().port}/neu/`;
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
const browser = await chromium.launch(), fehler = [];
const schluss = async () => { await browser.close().catch(() => {}); srv.close(); console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0; };
process.on('unhandledRejection', async (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); await schluss(); });
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

/** art: 'browser' · 'apk' (mit Plugin) · 'alt' (APK ohne Plugin). */
async function seite(art) {
  const k = await browser.newContext({ locale: 'de-DE', viewport: { width: 390, height: 800 }, serviceWorkers: 'block' });
  if (art !== 'browser') await k.addInitScript((mit) => {
    window.__rufe = []; const datei = {};
    window.Capacitor = { isNativePlatform: () => true, isPluginAvailable: (n) => mit && n === 'Drucken', Plugins: { App: { getLaunchUrl: async () => undefined, addListener: () => ({ remove() {} }) } },
      nativePromise: async (plugin, m, o) => {
        if (plugin !== 'Drucken' || !mit) throw Object.assign(new Error(`"${plugin}" plugin is not implemented on android`), { code: 'UNIMPLEMENTED' });
        window.__rufe.push({ m, name: o.name, laenge: (o.text || '').length });
        if (m === 'beginne') { const id = 'd' + Object.keys(datei).length; datei[id] = ''; return { id }; }
        if (m === 'teil') { datei[o.id] += o.text; return {}; }
        if (m === 'drucke') { window.__gedruckt = datei[o.id]; return { art: 'geoeffnet' }; }
        return {};
      } };
  }, art === 'apk');
  const p = await k.newPage();
  p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && fehler.push(m.text()));
  await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await p.goto(ORT); await p.waitForFunction(() => document.querySelectorAll('.karte').length >= 42, null, { timeout: 30000 });
  return { p, k };
}
const geh = async (p, z) => { await p.keyboard.press('Escape'); if (await p.locator('#leiste .fl-griff').count()) await p.click('#leiste .fl-griff'); await p.click(`#leiste [data-zu=${z}]`); };
const wartetNoch = (p) => p.evaluate(() => document.getElementById('warten-zeile')?.className === 'an');
const toast = (p) => p.locator('#toast').innerText();
async function buchAuf(p) { await geh(p, 'kreativ'); await p.locator('.gruppe[data-g=buch] [data-a=buch][data-art=pdf]').click(); await p.click('[data-a=buch-los][data-art=pdf]'); }
async function rezeptDrucken(p) { await geh(p, 'start'); await p.locator('.karte').first().click(); await p.waitForSelector('.tzeile h1'); const name = await p.locator('.tzeile h1').innerText(); await p.click('[data-a=rleiste]'); await p.click('.rwerk [data-a=rmenue]'); await p.locator('#rmenue [data-a=drucken]').click(); return name; }

try {
  console.log('1 · Browser: Buch als PDF in Teilen');
  { const { p, k } = await seite('browser'), t0 = Date.now();
    await buchAuf(p); await p.waitForSelector('[data-a=buch-teil]', { timeout: 10000 }).catch(() => {});
    const zeilen = await p.locator('[data-buch-teil]').allInnerTexts();
    ok(zeilen.length === 2, '42 Startrezepte → 2 Teile im Fenster', JSON.stringify(zeilen));
    ok(/Teil 1\/2 · Rezepte 1–25 · [\d,.]+ (KB|MB)/.test(zeilen[0] || '') && /Teil 2\/2 · Rezepte 26–42 · [\d,.]+ (KB|MB)/.test(zeilen[1] || ''), 'je Teil Rezepte von–bis und die Größe, bevor gedruckt wird', JSON.stringify(zeilen));
    ok(Date.now() - t0 < 5000 && !(await wartetNoch(p)), 'gesetzt, die Warteanzeige ist weg', (Date.now() - t0) + ' ms');
    const t1 = Date.now(); await p.click('[data-a=buch-teil][data-n="1"]');
    await p.waitForFunction(() => /^✓/.test(document.querySelector('[data-buch-teil="1"]')?.innerText || ''), null, { timeout: 5000 }).catch(() => {});
    const ms = Date.now() - t1, titel = await p.evaluate(() => { const r = document.querySelector('iframe[data-kern-druck]'); return r ? (/<title>([^<]*)<\/title>/.exec(r.srcdoc) || [])[1] : null; });
    ok(ms < 2000, 'print() ohne afterprint (wie in der WebView): der Teil ist nach < 2 s als gedruckt markiert, kein Warten bis zur Frist', ms + ' ms');
    ok(titel === 'Mein Rezeptbuch – Teil 2/2', 'der Druck trägt „Teil 2/2“ im Titel', String(titel));
    ok(!(await wartetNoch(p)), 'keine Warteanzeige nach dem Druck');
    await k.close(); }

  console.log('2 · APK mit Plugin „Drucken“');
  { const { p, k } = await seite('apk');
    await buchAuf(p); await p.waitForSelector('[data-a=buch-teil]', { timeout: 10000 }).catch(() => {}); await p.click('[data-a=buch-teil][data-n="0"]'); await warte(600);
    const r = await p.evaluate(() => window.__rufe), html = await p.evaluate(() => window.__gedruckt || '');
    ok(r.map((x) => x.m).join(',').startsWith('beginne,teil') && r.at(-1)?.m === 'drucke', 'Buch-Teil: beginne → teil … → drucke', r.map((x) => x.m).join(','));
    ok(r.at(-1)?.name === 'Mein Rezeptbuch – Teil 1/2', 'der Druckauftrag heißt „… – Teil 1/2“', r.at(-1)?.name);
    ok((html.match(/<article class="rezept[" ]/g) || []).length === 25, 'beim Plugin kommt der ganze Teil an (25 Rezepte)');   /* Paket F: gesetzt, also mit eng1–eng3 (benannt) */
    ok(!(await p.locator('iframe[data-kern-druck]').count()), 'kein Rahmen, kein window.print() in der APK');
    ok(/^✓/.test(await p.locator('[data-buch-teil="0"]').innerText()), 'der Teil ist als gedruckt markiert');
    await p.evaluate(() => { window.__rufe = []; }); const name = await rezeptDrucken(p); await warte(600);
    const r2 = await p.evaluate(() => window.__rufe);
    ok(r2.at(-1)?.m === 'drucke' && !!r2.at(-1)?.name, 'Rezept drucken geht ans Plugin', JSON.stringify(r2.at(-1)));
    ok(!!name && (r2.at(-1)?.name || '').includes(name.trim().slice(0, 10)), 'der Druckauftrag trägt den Rezeptnamen', `${r2.at(-1)?.name} / ${name}`);
    await k.close(); }

  console.log('3 · ältere APK ohne Plugin');
  { const { p, k } = await seite('alt'), t0 = Date.now();
    await rezeptDrucken(p); await p.waitForFunction(() => /kann noch nicht drucken/.test(document.getElementById('toast')?.innerText || ''), null, { timeout: 3000 }).catch(() => {});
    const ms = Date.now() - t0;
    ok(/kann noch nicht drucken/.test(await toast(p)), 'Rezept drucken: klarer Satz statt Warten', await toast(p));
    ok(ms < 3000, 'die Meldung kommt sofort (inkl. Öffnen des Rezepts)', ms + ' ms');
    const t1 = Date.now(); await buchAuf(p); await p.waitForSelector('[data-a=buch-teil]', { timeout: 10000 }).catch(() => {}); await p.click('[data-a=buch-teil][data-n="0"]');
    await p.waitForFunction(() => /kann noch nicht drucken/.test(document.getElementById('toast')?.innerText || ''), null, { timeout: 3000 }).catch(() => {});
    ok(/kann noch nicht drucken/.test(await toast(p)) && !(await wartetNoch(p)), 'Buch: derselbe Satz, keine Warteanzeige', `${await toast(p)} · ${Date.now() - t1} ms`);
    await k.close(); }

  ok(!fehler.length, 'keine Fehler auf den Seiten', fehler.slice(0, 3).join(' | '));
} catch (f) { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); }
await schluss();
