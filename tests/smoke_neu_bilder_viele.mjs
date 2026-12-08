// Probe im echten Browser: viele große Fotos ins Kreativbuch „Aus Bildern“ (Klaus 08.12.2026, APK 0.28.2: über 30 Fotos → Absturz).
// Gestellt werden 35 Fotos mit 4000 × 3000 Bildpunkten aus Rauschen (eine glatte Fläche wäre wenige KB groß und mäße nichts).
// Gemessen: die Meldung „nur die ersten …“ steht, BEVOR ein Foto dekodiert wird · nur so viele werden dekodiert, wie Platz ist · jedes Foto
// ist danach zu, jede Leinwand 0 × 0 · zwischen den Bildern eine Atempause · der Merker für einen Neustart (Dateiwahl, Verkleinern) und
// seine Meldung beim nächsten Start · ein volles Buch dekodiert nichts mehr. Der Speicher des Browsers (Summe RSS, Spitze) wird nur genannt.
// Aufruf: node tests/smoke_neu_bilder_viele.mjs   (WURZEL=<Kopie> prüft eine Kopie, für die Gegenprobe)
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
import { mitThemen } from './neu-hilfe.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join } from 'node:path';
const WURZEL = process.env.WURZEL || process.cwd();
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, p)); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } }).listen(0);
const ORT = `http://localhost:${srv.address().port}/neu/`, URL0 = ORT + '?leer';
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
const browser = await chromium.launch(); const fehler = [];
process.on('unhandledRejection', (e) => { rot++; console.log('  ✗ ROT: Probe abgebrochen — ' + String(e?.message || e).split('\n')[0]); });
const MERKER = 'mrzbildlauf9m', MERKER_MUTTIS = 'mrzbildlauf9';

/* Mitschrift im Browser: Fotos, die dekodiert und wieder geschlossen werden; Leinwände; Atempausen; was im #toast stand, als das erste Foto kam. */
const MITSCHRIFT = () => {
  const m = window.__mess = { dekodiert: 0, zu: 0, toastBeimErsten: null, pausen: 0, leinen: [], an: false };
  const cib = window.createImageBitmap;
  window.createImageBitmap = async function (q, ...r) {
    const foto = m.an && q instanceof Blob; if (foto) { if (m.dekodiert === 0) m.toastBeimErsten = document.querySelector('#toast')?.textContent || ''; m.dekodiert++; }
    const b = await cib.call(this, q, ...r); if (foto) { const c = b.close.bind(b); let einmal = false; b.close = () => { if (!einmal) { einmal = true; m.zu++; } c(); }; } return b;
  };
  const ce = Document.prototype.createElement; Document.prototype.createElement = function (t, ...r) { const e = ce.call(this, t, ...r); if (m.an && String(t).toLowerCase() === 'canvas') m.leinen.push(e); return e; };
  const ric = window.requestIdleCallback; if (ric) window.requestIdleCallback = function (f, o) { if (m.an) m.pausen++; return ric.call(this, f, o); };
};
async function seite() {
  const k = await browser.newContext({ viewport: { width: 390, height: 800 }, serviceWorkers: 'block', locale: 'de-DE' }), p = mitThemen(await k.newPage());
  p.setDefaultTimeout(10000);
  p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && fehler.push(m.text()));
  await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await p.addInitScript(MITSCHRIFT);
  await p.goto(URL0); await p.waitForSelector('.gruss'); return { p, k };
}
const geh = async (p, z) => { await p.keyboard.press('Escape'); if (await p.locator('#leiste .fl-griff').count()) await p.click('#leiste .fl-griff'); await p.click(`#leiste [data-zu=${z}]`); };
const ebAuf = async (p) => { await geh(p, 'kreativ'); await p.locator('.gruppe[data-g=buch] [data-a=kreativ]').click(); await p.waitForSelector('#kb-stile'); await p.click('.fenster [data-a=eb-auf]'); await p.waitForSelector('#eb-gitter'); };
const toast = (p) => p.locator('#toast').innerText().catch(() => '');
const wennToast = (p, muster, ms = 12000) => p.waitForFunction((m) => new RegExp(m).test(document.querySelector('#toast')?.textContent || ''), muster, { timeout: ms }).then(() => true, () => false);
const merker = (p, k = MERKER) => p.evaluate((k) => localStorage.getItem(k), k);
/* Fotos im Browser erzeugen (window.__fotos): n Stück, 4000 × 3000, Rauschen, JPEG. */
const fotos = (p, n) => p.evaluate(async (n) => {
  window.__fotos = [];
  for (let i = 0; i < n; i++) {
    const c = new OffscreenCanvas(4000, 3000), g = c.getContext('2d'), d = g.createImageData(4000, 3000), u = new Uint32Array(d.data.buffer); let s = i * 7919 + 1;
    for (let j = 0; j < u.length; j++) { s = (s * 1103515245 + 12345) >>> 0; u[j] = (s >>> 8) | 0xff000000; }
    g.putImageData(d, 0, 0); const b = await c.convertToBlob({ type: 'image/jpeg', quality: 0.45 }); window.__fotos.push(new File([b], `Foto ${String(i + 1).padStart(2, '0')}.jpg`, { type: 'image/jpeg' }));
  }
  const m = await createImageBitmap(window.__fotos[0]), masse = [m.width, m.height]; m.close();
  return { n: window.__fotos.length, kleinste: Math.min(...window.__fotos.map((f) => f.size)), masse };
}, n);
/* Die Fotos von..bis in das Dateifeld legen (wie die Dateiwahl) – Mitschrift an, alles andere bleibt. */
const lege = (p, von, bis) => p.evaluate(([von, bis]) => { const m = window.__mess; Object.assign(m, { dekodiert: 0, zu: 0, toastBeimErsten: null, pausen: 0, leinen: [], an: true });
  const dt = new DataTransfer(); window.__fotos.slice(von, bis).forEach((f) => dt.items.add(f)); const e = document.getElementById('eb-datei'); e.files = dt.files; e.dispatchEvent(new Event('change', { bubbles: true })); }, [von, bis]);
const mess = (p) => p.evaluate(() => { const m = window.__mess; return { dekodiert: m.dekodiert, zu: m.zu, toastBeimErsten: m.toastBeimErsten, pausen: m.pausen, leinen: m.leinen.length, belegt: m.leinen.filter((c) => c.width || c.height).length }; });
const fertig = async (p, stand) => p.waitForFunction((s) => (document.getElementById('eb-stand')?.textContent || '').trim() === s && !document.querySelector('.warte, #warte:not([hidden])'), stand, { timeout: 120000 }).then(() => true, () => false);
const rss = () => { try { return +execSync("ps -eo rss,args | grep -i chrom | grep -v grep | awk '{s+=$1} END {print s}'").toString(); } catch { return 0; } };

try {
  console.log('1 · 10 Fotos, dann 25 dazu (Platz für 20), dann eins zu viel');
  let { p, k } = await seite();
  const f = await fotos(p, 36);
  ok(f.n === 36 && f.kleinste > 1.5 * 1048576 && f.masse[0] === 4000 && f.masse[1] === 3000, 'Selbst-Riegel: 36 gestellte Fotos, jedes über 1,5 MB und 4000 × 3000', `${f.n} · ${(f.kleinste / 1048576).toFixed(2)} MB · ${f.masse}`);
  await ebAuf(p);
  const basis = rss(); let spitze = basis; const uhr = setInterval(() => { spitze = Math.max(spitze, rss()); }, 40);
  await lege(p, 0, 10); ok(await fertig(p, '10 / 30'), 'zehn Fotos kommen an (10 / 30)', await p.locator('#eb-stand').innerText().catch(() => ''));
  let m = await mess(p);
  ok(m.dekodiert === 10 && !/nur die ersten/.test(m.toastBeimErsten || ''), 'bei zehn: zehn dekodiert, keine Meldung „nur die ersten“', JSON.stringify(m));
  ok(m.zu === m.dekodiert, 'jedes dekodierte Foto ist wieder zu', JSON.stringify(m));
  ok(m.leinen >= 20 && m.belegt === 0, 'jede Leinwand des Laufs ist danach 0 × 0', JSON.stringify(m));
  ok(m.pausen >= 10, 'nach jedem Bild eine Atempause', JSON.stringify(m));
  ok(await merker(p) === null, 'nach dem Lauf steht kein Merker mehr');
  await lege(p, 10, 35);
  ok(await fertig(p, '30 / 30'), 'von 25 weiteren kommen 20 an (30 / 30)', await p.locator('#eb-stand').innerText().catch(() => ''));
  clearInterval(uhr);
  m = await mess(p);
  ok(/25 gewählt – nur die ersten 20 werden genommen/.test(m.toastBeimErsten || ''), 'die Meldung „nur die ersten 20“ steht, BEVOR das erste Foto dekodiert wird', m.toastBeimErsten);
  ok(m.dekodiert === 20, 'nur 20 werden dekodiert, nicht 25', String(m.dekodiert));
  ok(m.zu === m.dekodiert && m.belegt === 0, 'auch hier: alle Fotos zu, alle Leinwände frei', JSON.stringify(m));
  ok(await wennToast(p, '\\+20 Bilder.*5 ohne Platz'), 'die Schlussmeldung nennt +20 und 5 ohne Platz', await toast(p));
  const b0 = await p.locator('#eb-gitter .eb-kachel[data-i="0"] img').getAttribute('src');
  const gr = await p.evaluate(async (s) => { const b = await createImageBitmap(await (await fetch(s)).blob()), r = [b.width, b.height]; b.close(); return r; }, b0);
  ok(gr[0] === 320 && gr[1] === 240, 'die Vorschau hat 320 × 240 (aus der großen Leinwand gerechnet)', String(gr));
  console.log(`  · Speicher des Browsers (Summe RSS): Basis ${(basis / 1024).toFixed(0)} MB, Spitze ${(spitze / 1024).toFixed(0)} MB, Zuwachs ${((spitze - basis) / 1024).toFixed(0)} MB`);
  await lege(p, 35, 36);
  ok(await wennToast(p, 'Das Buch ist voll'), 'ein volles Buch sagt es', await toast(p));
  m = await mess(p); ok(m.dekodiert === 0, 'und dekodiert kein Foto mehr', String(m.dekodiert));
  ok(await merker(p) === null, 'auch dann bleibt kein Merker stehen');
  await k.close();

  console.log('2 · Neustart mitten im Verkleinern, während der Dateiwahl, Abbrechen, alter Merker');
  ({ p, k } = await seite());
  await p.evaluate(([k]) => localStorage.setItem(k, JSON.stringify({ art: 'verkleinern', n: 30, zeit: Date.now() })), [MERKER]);
  await p.reload(); await p.waitForSelector('.gruss');
  ok(await wennToast(p, 'Verkleinern von 30 Bildern wurde die App neu gestartet'), 'nach einem Neustart im Verkleinern: die Meldung sagt es, mit der Zahl', await toast(p));
  ok(await merker(p) === null && await merker(p, MERKER_MUTTIS) === null, 'der Merker ist danach weg; der Schlüssel von Muttis Rezeptbuch bleibt leer');
  await ebAuf(p);
  await Promise.all([p.waitForEvent('filechooser'), p.click('[data-a=eb-dazu]')]);
  ok(JSON.parse(await merker(p) || '{}').art === 'wahl', 'beim Öffnen der Dateiwahl steht der Merker „wahl“', await merker(p));
  await p.reload(); await p.waitForSelector('.gruss');
  ok(await wennToast(p, 'während der Bildauswahl neu gestartet'), 'nach einem Neustart in der Dateiwahl: die Meldung nennt Android', await toast(p));
  await ebAuf(p);
  await Promise.all([p.waitForEvent('filechooser'), p.click('[data-a=eb-dazu]')]);
  await p.evaluate(() => document.getElementById('eb-datei').dispatchEvent(new Event('cancel', { bubbles: true })));
  ok(await merker(p) === null, 'Abbrechen der Dateiwahl räumt den Merker');
  await p.evaluate(([k]) => localStorage.setItem(k, JSON.stringify({ art: 'verkleinern', n: 5, zeit: Date.now() - 31 * 60000 })), [MERKER]);
  await p.reload(); await p.waitForSelector('.gruss');
  ok(!(await wennToast(p, 'neu gestartet', 2500)), 'ein Merker älter als 30 Minuten meldet nichts', await toast(p));
  ok(await merker(p) === null, 'und ist trotzdem weg');
  await k.close();
  ok(fehler.length === 0, 'keine Fehler in der Konsole', fehler.slice(0, 3).join(' · '));
} catch (e) { rot++; console.log('  ✗ ROT: Probe abgebrochen — ' + String(e.message).split('\n')[0]); }
await browser.close(); srv.close();
console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0;
