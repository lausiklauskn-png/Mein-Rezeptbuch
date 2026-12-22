#!/usr/bin/env node
// Vorschaubilder des Handbuchs (Klaus 22.12.2026: „Wenn ich mit der Maus auf den Punkt gehe, sehe ich als Vorschau ein Bild davon, und die Stelle ist
// rot eingekreist.“). Die Bilder werden ERZEUGT, nicht gemalt: das Werkzeug startet die App mit den Startrezepten (Playwright, 1280 × 800), öffnet das
// echte Handbuch, tippt je Punkt auf „Zeigen“ und nimmt auf, was der Nutzer sieht – Seite mit rotem Ring (ohne Puls: weniger Bewegung). Ausschnitt
// 480 × 300 um den Ring, webp, höchstens 25 KB, nach neu/handbuch-bilder/<bild>.webp. Ändert sich die App, neu erzeugen.
//
//   node tools/handbuch-bilder.mjs              alle Bilder neu
//   node tools/handbuch-bilder.mjs --pruefen    nur prüfen (nichts schreiben): jeder Punkt mit Selektor öffnet seine Seite, der Selektor trifft genau
//                                               ein sichtbares Element, der Ring liegt darum. Rückgabe 1, wenn einer fehlschlägt.
//   NUR=<teil der Bildkennung> …                nur passende Punkte
//   WURZEL=<Ordner>                             eine Kopie (Gegenprobe)
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile, writeFile, mkdir } from 'node:fs/promises'; import { extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = resolve(process.env.WURZEL || process.cwd()), PRUEFEN = process.argv.includes('--pruefen'), NUR = process.env.NUR || '';
const BREIT = 480, HOCH = 300, GRENZE = 25 * 1024, ORDNER = join(WURZEL, 'neu/handbuch-bilder');
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, p)); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((ok) => srv.listen(0, ok));
const ORT = `http://localhost:${srv.address().port}/neu/`;

const { handbuch } = await import(pathToFileURL(join(WURZEL, 'neu/handbuch.mjs')).href);
const h = handbuch((de) => de), punkte = [];
h.themen.forEach(([, titel, ps], i) => ps.forEach((x, j) => { if (x.wahl && (!NUR || NUR.split(',').some((n) => x.bild.includes(n)))) punkte.push({ ...x, id: `${i}.${j}`, titel }); }));

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, serviceWorkers: 'block', locale: 'de-DE', reducedMotion: 'reduce' });
await ctx.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
if (!PRUEFEN) await mkdir(ORDNER, { recursive: true });
let gut = 0, schlecht = 0, summe = 0; const fehler = [];
const page = await ctx.newPage(); page.on('pageerror', (e) => fehler.push(e.message));

for (const x of punkte) {
  let grund = '';
  try {
    await page.goto(ORT); await page.waitForSelector('.gruss'); await page.waitForTimeout(400);
    await page.click('[data-a=geh][data-zu=werkstatt]');
    const kopf = page.locator('.gruppe[data-g=hilfe] [data-a=werk-auf]'); if (await kopf.getAttribute('aria-expanded') !== 'true') await kopf.click();
    await page.locator('.gruppe[data-g=hilfe] [data-a=handbuch]').click(); await page.waitForSelector('#handbuch');
    await page.evaluate((id) => { document.querySelector(`li[data-hb="${id}"]`).closest('details').open = true; }, x.id);
    await page.click(`li[data-hb="${x.id}"] .hb-zeig`);
    const ring = await page.waitForSelector('.hb-ring', { timeout: 6000 }).catch(() => null);
    if (!ring) grund = 'kein Ring: ' + ((await page.locator('#toast').innerText().catch(() => '')) || 'Stelle nicht gefunden');
    const lage = await page.evaluate(async (wahl) => {
      const K = await import('/kern/oberflaeche/handbuch.mjs'), s = K.sichtbar(wahl), r = document.querySelector('.hb-ring')?.getBoundingClientRect();
      const e = s[0]?.getBoundingClientRect();
      return { n: s.length, ring: r && { x: r.left, y: r.top, b: r.width, h: r.height }, drin: !!(r && e && r.left <= e.left && r.top <= e.top && r.right >= e.right && r.bottom >= e.bottom) };
    }, x.wahl);
    if (!grund && lage.n !== 1) grund = `Selektor trifft ${lage.n} sichtbare Elemente`;
    if (!grund && !lage.drin) grund = 'Ring liegt nicht um die Stelle';
    if (!grund && !PRUEFEN) {
      const cx = lage.ring.x + lage.ring.b / 2, cy = lage.ring.y + lage.ring.h / 2;
      /* Der Ausschnitt fasst den ganzen Ring mit etwas Rand; ist der Ring größer als 480 × 300, wird der Ausschnitt größer und danach verkleinert. */
      const w = Math.min(1280, Math.max(BREIT, lage.ring.b + 60, (lage.ring.h + 60) * BREIT / HOCH)), hh = Math.min(800, w * HOCH / BREIT);
      const clip = { x: Math.round(Math.max(0, Math.min(1280 - w, cx - w / 2))), y: Math.round(Math.max(0, Math.min(800 - hh, cy - hh / 2))), width: Math.round(w), height: Math.round(hh) };
      const png = (await page.screenshot({ clip, type: 'png' })).toString('base64');
      const webp = await page.evaluate(async ({ png, grenze, breit, hoch }) => {
        const bild = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), c = document.createElement('canvas'); c.width = breit; c.height = hoch; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(bild, 0, 0, breit, hoch);
        for (let q = 0.7; ; q -= 0.08) { const b = await new Promise((ok) => c.toBlob(ok, 'image/webp', q)); if (b.size <= grenze || q < 0.2) return [...new Uint8Array(await b.arrayBuffer())]; }
      }, { png, grenze: GRENZE, breit: BREIT, hoch: HOCH });
      const buf = Buffer.from(webp); if (buf.length > GRENZE) grund = `Bild zu groß (${buf.length} B)`; else { await writeFile(join(ORDNER, x.bild + '.webp'), buf); summe += buf.length; }
    }
  } catch (f) { grund = 'Absturz: ' + String(f.message || f).split('\n')[0]; }
  if (grund) { schlecht++; console.log(`  ✗ ROT: ${x.bild} (${x.titel}: ${x.t.slice(0, 50)}) — ${grund}`); } else { gut++; console.log(`  ✓ ${x.bild}`); }
}
await browser.close(); srv.close();
if (fehler.length) { schlecht++; console.log('  ✗ ROT: Fehler auf der Seite — ' + [...new Set(fehler)].slice(0, 3).join(' | ')); }
console.log(`\n${gut} gut · ${schlecht} ROT${PRUEFEN ? '' : ` · ${(summe / 1024).toFixed(0)} KB zusammen`}`);
process.exitCode = schlecht ? 1 : 0;
