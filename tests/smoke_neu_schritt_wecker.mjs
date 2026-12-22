// Probe im echten Browser: Schritt-Wecker der Kochansicht (Klaus 22.12.2026, „Ja, Schritt-Wecker umstellen“, PWA 0.41.1).
// Vorher zählte er Ticks (setInterval, K.rest--) und piepte über einen eigenen AudioContext. Jetzt: Endzeitpunkt in E.schrittUhr, Klingel der Kochuhr.
//  1 · Zeit aus dem Endzeitpunkt: Uhr um 5 min vorgestellt → Anzeige springt um 5 min; Rückkehr in den Vordergrund meldet eine abgelaufene Zeit sofort
//  2 · Klingel: dieselbe wie die Kochuhr (Verstärkung aus dem Lautstärkeregler, wiederholt bis „Aus“), Knopf heißt „Aus“, Toast mit „Aus“; „Aus“ stoppt
//  3 · Neuladen: die Restzeit bleibt, die Kochansicht öffnet beim Schritt des Weckers; ist die Zeit inzwischen um, klingelt es sofort mit einem „Aus“, das bleibt
//  4 · Verhalten wie bisher: Schrittwechsel und Verlassen der Kochansicht halten den Wecker an; ein zweiter Tipp hält an
//  5 · APK (Plugin gestellt): Bildschirm an, Meldung zur Endzeit im Hintergrund, Klingel über das Plugin, „Aus“ stoppt dort
// Aufruf: node tests/smoke_neu_schritt_wecker.mjs   (NUR=1,…; WURZEL=<Kopie>; am Gerät NICHT gemessen)
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd(), NUR = (process.env.NUR || '1,2,3,4,5').split(',');
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, p)); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const ORT = `http://localhost:${srv.address().port}/neu/`;
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
const browser = await chromium.launch(); const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const schluss = async () => { await browser.close().catch(() => {}); srv.close(); console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0; };
process.on('unhandledRejection', async (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); await schluss(); });

/* Ton gestellt wie in smoke_neu_kochuhr: zählt Oszillator-Starts, merkt die Verstärkung am Ausgang. */
const TON = `(() => { const T = window.__ton = { osz: 0, haupt: null, ctx: 0 };
  class G { constructor(ctx) { this.ctx = ctx; this._v = 1; const s = this; this.gain = { get value() { return s._v; }, set value(v) { s._v = v; }, setValueAtTime() {}, exponentialRampToValueAtTime() {} }; } connect(d) { if (d === this.ctx.destination) T.haupt = this; return d; } disconnect() { if (T.haupt === this) T.haupt = null; } }
  class O { constructor() { this.frequency = { value: 0 }; this.type = ''; } connect(d) { return d; } start() { T.osz++; } stop() {} }
  class C { constructor() { T.ctx++; this.currentTime = 0; this.destination = {}; } createGain() { return new G(this); } createOscillator() { return new O(); } resume() { return Promise.resolve(); } close() {} }
  window.AudioContext = C; window.webkitAudioContext = C; })()`;
/* Uhr gestellt: Date.now läuft um einen Versatz vor, der ein Neuladen übersteht (sessionStorage). Timer laufen dabei in echter Zeit weiter. */
const ZEIT = `(() => { const n = Date.now.bind(Date), vor = () => +(sessionStorage.getItem('__vor') || 0); Date.now = () => n() + vor(); window.__vorstellen = (ms) => sessionStorage.setItem('__vor', String(vor() + ms)); })()`;
const APK = `(() => { const R = window.__apk = []; const P = new Proxy({}, { get: (_, m) => (a) => { R.push({ m, a: a ? JSON.parse(JSON.stringify(a)) : null }); return Promise.resolve({ genau: true, erlaubt: true }); } });
  window.Capacitor = { isNativePlatform: () => true, Plugins: { Kochuhr: P } }; })()`;
const VERSTECKT = (an) => `(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => '${an ? 'hidden' : 'visible'}' }); document.dispatchEvent(new Event('visibilitychange')); })()`;
const DB = `(async (fn) => { const d = await new Promise((g, s) => { const a = indexedDB.open('KuechenKern-rezeptbuch', 1); a.onsuccess = () => g(a.result); a.onerror = () => s(a.error); });
  const alt = await new Promise((g, s) => { const a = d.transaction('zustand', 'readonly').objectStore('zustand').get('alles'); a.onsuccess = () => g(a.result); a.onerror = () => s(a.error); });
  if (!fn) return alt; const neu = fn(alt);
  await new Promise((g, s) => { const t = d.transaction('zustand', 'readwrite'); t.objectStore('zustand').put(neu, 'alles'); t.oncomplete = g; t.onerror = () => s(t.error); }); return neu; })`;
const lies = async (p) => { for (let i = 0; i < 40; i++) { const z = await p.evaluate(`${DB}()`); if (z?.zustand) return z; await warte(150); } return null; };
const neuLaden = async (p) => { await p.reload(); await p.waitForSelector('#suchfeld', { timeout: 30000 }); await warte(800); };
const NAME = 'Wecker-Probe';
async function seite({ apk = false, einst = null } = {}) {
  const k = await browser.newContext({ locale: 'de-DE', viewport: { width: 412, height: 915 }, serviceWorkers: 'block' });
  await k.addInitScript(TON); await k.addInitScript(ZEIT); if (apk) await k.addInitScript(APK);
  const p = await k.newPage(); p.fehler = []; p.on('pageerror', (e) => p.fehler.push(e.message));
  await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await p.goto(ORT); await p.waitForSelector('#suchfeld', { timeout: 30000 }); await warte(600); await lies(p);
  /* ein Rezept mit einer Zeit im zweiten Schritt, ganz vorn */
  await p.evaluate(`${DB}((z) => { const r = { ...z.zustand.rezepte[0], uid: 'wecker-probe', id: 999999, name: '${NAME}', steps: [{ txt: 'Zwiebeln schneiden.' }, { txt: 'Alles 10 Minuten köcheln lassen.' }, { txt: 'Servieren.' }] };
    return { ...z, zustand: { ...z.zustand, rezepte: [r, ...z.zustand.rezepte] }, einstellungen: { ...z.einstellungen, ...${JSON.stringify(einst || {})} } }; })`);
  await neuLaden(p); return p;
}
async function kochenAuf(p) {
  if (!(await p.$(`#main .rz-name:has-text("${NAME}"), #main h1:has-text("${NAME}")`))) { await p.click(`#main .karte:has-text("${NAME}")`); await warte(500); }
  await p.click('#main [data-a="kochen"]'); await warte(400);
}
const zumSchritt2 = async (p) => { await p.click('#kochort .k-fuss [data-a="k-schritt"][data-d="1"]'); await warte(300); };
const knopf = (p) => p.evaluate(() => { const b = [...document.querySelectorAll('#kochort .k-timer')].find((x) => x.offsetParent !== null); return b ? { text: b.textContent.trim(), klingelt: b.classList.contains('klingelt') } : null; });
const sek = (t) => { const m = /(\d+):(\d\d)/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : -1; };
const wecker = (p) => p.evaluate(`${DB}()`).then((z) => z?.einstellungen?.schrittUhr ?? null);
const tippe = (p) => p.evaluate(() => [...document.querySelectorAll('#kochort .k-timer')].find((x) => x.offsetParent !== null)?.click());

try {
  if (NUR.includes('1') || NUR.includes('2')) try {
    console.log('1 · Zeit aus dem Endzeitpunkt  ·  2 · gemeinsame Klingel');
    const p = await seite(); await kochenAuf(p); await zumSchritt2(p);
    let k = await knopf(p); ok(k && /Wecker 10 Min/.test(k.text), 'Schritt mit „10 Minuten“ trägt den Knopf „Wecker 10 Min“ (unverändert)', JSON.stringify(k));
    await tippe(p); await warte(1200); k = await knopf(p);
    ok(k && sek(k.text) >= 597 && sek(k.text) <= 600, 'Tipp startet: Anzeige ~10:00', k?.text);
    await p.evaluate(() => window.__vorstellen(5 * 60000)); await warte(700); k = await knopf(p);
    ok(k && sek(k.text) >= 295 && sek(k.text) <= 300, 'Uhr um 5 min vorgestellt: die Anzeige springt auf ~5:00 (Endzeitpunkt, keine Ticks)', k?.text);
    const w = await wecker(p); ok(w && w.ende > 0 && w.uid === 'wecker-probe' && w.i === 1 && w.min === 10, 'gemerkt wird der Endzeitpunkt (E.schrittUhr: ende, uid, Schritt, Minuten)', JSON.stringify(w));
    /* Rückkehr in den Vordergrund: Zeit inzwischen um → sofort, nicht erst beim nächsten Takt */
    const osz0 = await p.evaluate(() => window.__ton.osz);
    const sofort = await p.evaluate(() => { window.__vorstellen(6 * 60000); document.dispatchEvent(new Event('visibilitychange')); const b = [...document.querySelectorAll('#kochort .k-timer')].find((x) => x.offsetParent !== null); return !!b?.classList.contains('klingelt'); });
    ok(sofort, 'zurück in den Vordergrund mit abgelaufener Zeit: klingelt sofort (im selben Augenblick)');
    await warte(2300); k = await knopf(p);
    ok(k && k.klingelt && /^Aus$/.test(k.text.replace(/\s+/g, '')), 'der Knopf am Schritt heißt beim Klingeln „Aus“', JSON.stringify(k));
    const t = await p.evaluate(() => ({ osz: window.__ton.osz, g: window.__ton.haupt?.gain.value ?? null, toast: document.getElementById('toast').textContent }));
    ok(t.osz - osz0 >= 6, 'die Klingel wiederholt sich (Takt der Kochuhr), statt einmal zu piepen', `${t.osz - osz0} Oszillatoren in ~2 s`);
    ok(t.g !== null && Math.abs(t.g - Math.pow(50 / 100, 2) * 0.9) < 1e-9, 'Verstärkung = Lautstärkeregler der Kochuhr (Vorgabe 50 % → 0,225)', String(t.g));
    ok(/Die Zeit ist um\./.test(t.toast) && /Aus/.test(t.toast), 'Toast „Die Zeit ist um.“ mit „Aus“', t.toast);
    ok(!(await p.$('#schritt-aus')), 'steht der Knopf im Bild, kein zusätzliches „Aus“ unten');
    await tippe(p); await warte(400);
    const n = await p.evaluate(() => ({ haupt: !!window.__ton.haupt, osz: window.__ton.osz })); await warte(1300); const n2 = await p.evaluate(() => window.__ton.osz);
    ok(!n.haupt && n2 === n.osz, '„Aus“ am Knopf stoppt die Klingel', JSON.stringify({ n, n2 }));
    k = await knopf(p); ok(k && /Wecker 10 Min/.test(k.text) && !k.klingelt && (await wecker(p)) === null, 'danach wieder „Wecker 10 Min“, nichts gemerkt', JSON.stringify(k));
    /* Lautstärke aus den Einstellungen der Kochuhr */
    await p.context().close();
    const q = await seite({ einst: { kochuhr: { vol: 80 } } }); await kochenAuf(q); await zumSchritt2(q); await tippe(q); await warte(300);
    await q.evaluate(() => window.__vorstellen(11 * 60000)); await warte(900);
    const g = await q.evaluate(() => window.__ton.haupt?.gain.value ?? null);
    ok(g !== null && Math.abs(g - Math.pow(0.8, 2) * 0.9) < 1e-9, 'Lautstärke 80 % der Kochuhr gilt auch für den Schritt-Wecker (0,576)', String(g));
    await q.click('#toast [data-a="toast-tun"]'); await warte(400);
    ok(!(await q.evaluate(() => !!window.__ton.haupt)) && (await wecker(q)) === null, '„Aus“ im Toast stoppt die Klingel');
    const src = await readFile(join(WURZEL, 'neu/app.mjs'), 'utf8');
    ok(!/function piep\(/.test(src) && !/new \(window\.AudioContext/.test(src), 'keine zweite Klingel-Logik in app.mjs (piep und eigener AudioContext sind weg)');
    ok(!p.fehler.length && !q.fehler.length, 'keine Fehler auf der Seite', [...p.fehler, ...q.fehler].join(' | '));
    await q.context().close();
  } catch (f) { rot++; console.log('  ✗ ROT: Teil 1/2 abgebrochen — ' + f.message); }

  if (NUR.includes('3')) try {
    console.log('3 · Neuladen');
    const p = await seite(); await kochenAuf(p); await zumSchritt2(p); await tippe(p); await warte(400);
    await p.evaluate(() => window.__vorstellen(4 * 60000)); await neuLaden(p);
    ok((await wecker(p))?.ende > 0, 'nach dem Neuladen ist der Wecker noch gemerkt');
    await kochenAuf(p); let k = await knopf(p);
    ok(k && sek(k.text) >= 355 && sek(k.text) <= 360, 'Kochansicht öffnet beim Schritt des Weckers, Restzeit ~6:00', JSON.stringify(k));
    ok(await p.evaluate(() => /Schritt 2 von 3/.test(document.querySelector('#kochort .k-nr')?.textContent || '')), 'es ist Schritt 2');
    /* Zeit während der Pause um → nach dem Neuladen klingelt es sofort, mit einem „Aus“, das bleibt */
    await p.evaluate(() => window.__vorstellen(7 * 60000)); await neuLaden(p); await warte(600);
    const t = await p.evaluate(() => ({ haupt: !!window.__ton.haupt, aus: !!document.querySelector('#schritt-aus button'), text: document.getElementById('schritt-aus')?.textContent || '' }));
    ok(t.haupt, 'Zeit inzwischen um: nach dem Neuladen klingelt es sofort');
    ok(t.aus && /Die Zeit ist um/.test(t.text), 'außerhalb der Kochansicht steht unten ein „Aus“ (bleibt, auch wenn der Toast geht)', t.text);
    await warte(7600); ok(!!(await p.$('#schritt-aus button')), 'nach 7,6 s (Toast weg) steht das „Aus“ noch');
    await p.click('#schritt-aus button'); await warte(400);
    ok(!(await p.evaluate(() => !!window.__ton.haupt)) && !(await p.$('#schritt-aus')) && (await wecker(p)) === null, '„Aus“ unten stoppt und verschwindet');
    ok(!p.fehler.length, 'keine Fehler auf der Seite', p.fehler.join(' | '));
    await p.context().close();
  } catch (f) { rot++; console.log('  ✗ ROT: Teil 3 abgebrochen — ' + f.message); }

  if (NUR.includes('4')) try {
    console.log('4 · Verhalten wie bisher');
    const p = await seite(); await kochenAuf(p); await zumSchritt2(p); await tippe(p); await warte(300);
    await tippe(p); await warte(300); let k = await knopf(p);
    ok(k && /Wecker 10 Min/.test(k.text) && (await wecker(p)) === null, 'zweiter Tipp hält an');
    await tippe(p); await warte(300); await p.click('#kochort .k-fuss [data-a="k-schritt"][data-d="-1"]'); await warte(300);
    ok((await wecker(p)) === null, 'Schrittwechsel hält den Wecker an');
    await zumSchritt2(p); await tippe(p); await warte(300); await p.click('#kochort [data-a="zurueck"] >> nth=0'); await warte(500);
    ok((await wecker(p)) === null, 'Kochansicht verlassen hält den Wecker an');
    await p.context().close();
  } catch (f) { rot++; console.log('  ✗ ROT: Teil 4 abgebrochen — ' + f.message); }

  if (NUR.includes('5')) try {
    console.log('5 · APK (Plugin gestellt)');
    const p = await seite({ apk: true }); await kochenAuf(p); await zumSchritt2(p); await p.evaluate(() => { window.__apk.length = 0; }); await tippe(p); await warte(800);
    let R = await p.evaluate(() => window.__apk);
    ok(R.some((x) => x.m === 'wach' && x.a?.an === true), 'Bildschirm bleibt an (Kochuhr.wach an)', JSON.stringify(R.map((x) => x.m)));
    const ende = (await wecker(p))?.ende;
    await p.evaluate(VERSTECKT(true)); await warte(200); R = await p.evaluate(() => window.__apk);
    const pl = R.filter((x) => x.m === 'planen').pop();
    ok(pl && pl.a.wann === ende && /Schritt-Wecker/.test(pl.a.text), 'im Hintergrund bekommt Android die Endzeit des Schritt-Weckers (Kochuhr.planen)', JSON.stringify(pl?.a));
    await p.evaluate(VERSTECKT(false)); await warte(200);
    await p.evaluate(() => { window.__apk.length = 0; window.__vorstellen(11 * 60000); }); await warte(1200); R = await p.evaluate(() => window.__apk);
    const kl = R.find((x) => x.m === 'klingel');
    ok(kl && kl.a.art === 'eigen' && kl.a.b64?.length > 100 && Math.abs(kl.a.lautstaerke - 0.225) < 1e-9, 'Zeit um: Klingel über das Plugin (Wecker-Kanal, WAV, Lautstärke)', JSON.stringify(kl && { art: kl.a.art, n: kl.a.b64?.length, l: kl.a.lautstaerke }));
    ok(!(await p.evaluate(() => !!window.__ton.haupt)), 'in der APK klingelt nicht zusätzlich die Seite');
    await p.evaluate(() => { window.__apk.length = 0; }); await tippe(p); await warte(400); R = await p.evaluate(() => window.__apk);
    ok(R.some((x) => x.m === 'stopp') && R.some((x) => x.m === 'wach' && x.a?.an === false), '„Aus“: Kochuhr.stopp, Bildschirm frei', JSON.stringify(R.map((x) => x.m)));
    ok(!p.fehler.length, 'keine Fehler auf der Seite', p.fehler.join(' | '));
    await p.context().close();
  } catch (f) { rot++; console.log('  ✗ ROT: Teil 5 abgebrochen — ' + f.message); }
} finally { await schluss(); }
