// Probe im echten Browser (Auftrag R7, Klaus 25.12.2026): die Bedeutungssuche läuft auch, wenn die Wortsuche etwas findet.
//  1 · Modell geladen: „Mango“ findet 2 nach Wort, die Bedeutungssuche bringt 2 weitere (Bora Bora, Tropical Creamwave – gemessen mit dem echten
//      Modell, tests/sinn_messwerte.json) unter „Passt auch nach Bedeutung“. Nichts doppelt, „Weniger passend“ bis 12, Statuszeile nennt beides.
//      Die Worttreffer bleiben dieselben Elemente an derselben Stelle, die Scrollposition bleibt. „Fleisch“: 11 nach Wort, 2 nach Bedeutung dazu.
//  2 · Modell NICHT geladen: mit Worttreffern kein Laden (init nicht gerufen, Modul 03 nicht geholt, kein „Modell lädt …“); ohne Worttreffer lädt es.
//  3 · Sinn-Suche aus: kein Laden, kein Bedeutungsteil.
// Aufruf: node tests/smoke_neu_sinn_wort.mjs   (NUR=1,2,3; am Gerät NICHT gemessen; das echte Modell läuft hier nicht im Browser)
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { readFileSync } from 'node:fs'; import { extname, join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd(), NUR = (process.env.NUR || '1,2,3,4').split(',');
const MESS = JSON.parse(readFileSync(join(WURZEL, 'tests/sinn_messwerte.json'), 'utf8'));
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, p)); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const ORT = `http://localhost:${srv.address().port}/neu/`;
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
const browser = await chromium.launch(); const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const schluss = async () => { await browser.close().catch(() => {}); srv.close(); console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0; };
process.on('unhandledRejection', async (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); await schluss(); });
const DB = `(async (fn) => { const d = await new Promise((g, s) => { const a = indexedDB.open('KuechenKern-rezeptbuch', 1); a.onsuccess = () => g(a.result); a.onerror = () => s(a.error); });
  const alt = await new Promise((g, s) => { const a = d.transaction('zustand', 'readonly').objectStore('zustand').get('alles'); a.onsuccess = () => g(a.result); a.onerror = () => s(a.error); });
  if (!fn) return alt; const neu = fn(alt);
  await new Promise((g, s) => { const t = d.transaction('zustand', 'readwrite'); t.objectStore('zustand').put(neu, 'alles'); t.oncomplete = g; t.onerror = () => s(t.error); }); return neu; })`;
const lies = async (p) => { for (let i = 0; i < 40; i++) { const z = await p.evaluate(`${DB}()`); if (z?.zustand) return z; await warte(150); } return null; };

/* Gestelltes Modul 04: antwortet je Frage mit den gemessenen Kosinussen (queryLocal ab dem Boden 0,80 wie das echte, und match() für die
   Rangfolge unten). Die Vektoren aus dem gestellten Modul 03 tragen im ersten Wert die Nummer des Textes (window.__texte / __fragen). */
const M04 = `(function (g) { var MESS = ${JSON.stringify(MESS)};
  function kos(frage, text) { var l = MESS[String(frage).toLowerCase()] || [], best = null; l.forEach(function (x) { if (String(text).indexOf(x.l) === 0 && (!best || x.l.length > best.l.length)) best = x; }); return best ? best.c : 0.7; }
  function antwort(text, corpus) { var l = (MESS[String(text).toLowerCase()] || []).filter(function (x) { return x.c >= 0.80; }); return l.map(function (x) { var c = corpus.find(function (e) { return e.label === x.l; }); return c ? { label: c.label, score: x.c, anchorId: c.anchorId, bm25: 0 } : null; }).filter(Boolean); }
  g.SbkimMatch = { queryLocal: function (t, k, o) { g.__aufrufe = (g.__aufrufe || 0) + 1; return Promise.resolve(antwort(t, o.corpus).slice(0, k)); },
    queryLocalMulti: function (q, k, o) { g.__aufrufe = (g.__aufrufe || 0) + 1; return Promise.resolve(antwort(q[0], o.corpus).slice(0, k)); },
    match: function (q, p) { return kos(g.__fragen[-q[0] - 1], g.__texte[p[0] - 1]); },
    parseExclusions: function () { return null; }, applyExclusions: function (c) { return c.slice(); },
    expandQuerySimple: function (t) { return [t]; } }; })(window);`;
/* Gestelltes Modul 03. art: 'gut' | 'haengt' | 'fehler'. Jede Ladung zählt mit (window.__lad). */
const M03 = (art) => `(function (g) { g.__lad = (g.__lad || []).concat(['${art}']);
  var init = function () { g.__init = (g.__init || 0) + 1; ${art === 'gut' ? 'return Promise.resolve();' : art === 'fehler' ? 'return Promise.reject(new Error("gestellt"));' : 'return new Promise(function () {});'} };
  g.SbkimEmbedding = { init: init, isReady: function () { return ${art === 'gut'}; }, embedPassage: function (t) { g.__texte = g.__texte || []; g.__texte.push(t); var v = new Float32Array(384); v[0] = g.__texte.length; return Promise.resolve(v); },
    embedQuery: function (t) { g.__fragen = g.__fragen || []; g.__fragen.push(t); var v = new Float32Array(384); v[0] = -g.__fragen.length; return Promise.resolve(v); } }; })(window);`;

/** folge: Art je Ladung von Modul 03 (die erste, dann jede frische); danach immer 'gut'. */
async function seite({ breite = 412, hoehe = 900, folge = ['gut'], frist = 0, sinn = true } = {}) {
  const k = await browser.newContext({ locale: 'de-DE', viewport: { width: breite, height: hoehe }, serviceWorkers: 'block', hasTouch: breite < 1000 });
  if (frist) await k.addInitScript((f) => { globalThis.__semFrist = f; }, frist);
  const p = await k.newPage(); p.fehler = []; p.on('pageerror', (e) => p.fehler.push(e.message));
  await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  let n = 0;
  await p.route(/\/sbkim\/03_embedding\.js/, (r) => { const art = folge[n] || 'gut'; n++; r.fulfill({ status: 200, contentType: 'text/javascript', body: M03(art) }); });
  await p.route(/\/sbkim\/04_match\.js/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: M04 }));
  await p.goto(ORT); await p.waitForSelector('#suchfeld', { timeout: 30000 }); await warte(600);
  if (sinn) { await lies(p); await p.evaluate(`${DB}((z) => ({ ...z, einstellungen: { ...z.einstellungen, sinn: true } }))`); await p.reload(); await p.waitForSelector('#suchfeld', { timeout: 30000 }); await warte(600); }
  return p;
}
const frage = async (p, t) => { await p.fill('#suchfeld', ''); await p.fill('#suchfeld', t); };
const treffer = (p) => p.evaluate(() => [...document.querySelectorAll('#sinn-treffer .karte strong')].map((e) => e.textContent.trim()));
const weniger = (p) => p.evaluate(() => { const d = document.getElementById('sinn-weniger'); return { offen: d ? d.open : null, titel: d?.querySelector('summary')?.textContent.trim() || '', namen: d ? [...d.querySelectorAll('.karte strong')].map((e) => e.textContent.trim()) : [] }; });
const status = (p) => p.evaluate(() => document.getElementById('sinn-status')?.textContent.trim() || '');
async function warteAuf(p, fn, ms = 8000) { const bis = Date.now() + ms; while (Date.now() < bis) { if (await p.evaluate(fn)) return true; await warte(150); } return false; }

const namen = (p, sel) => p.evaluate((sel) => [...document.querySelectorAll(sel + ' .karte strong')].map((e) => e.textContent.trim()), sel);
const ueberSinn = (p) => p.evaluate(() => document.getElementById('sinn-treffer')?.previousElementSibling?.querySelector('h2')?.textContent.trim() || '');

try {
  if (NUR.includes('1')) {
    console.log('1 · Modell geladen: Wort- und Bedeutungstreffer zusammen');
    const p = await seite({ hoehe: 420 });
    await frage(p, 'Irgendwas mit Kaffee'); await warteAuf(p, () => /nach Bedeutung/.test(document.getElementById('sinn-status')?.textContent || ''));
    ok((await p.evaluate(() => window.__init)) === 1, 'Selbst-Riegel: das Modell ist geladen (eine Frage ohne Worttreffer)', String(await p.evaluate(() => window.__init)));
    await frage(p, 'Mango'); await warte(120);
    const vorher = await p.evaluate(() => { const g = document.getElementById('wort-treffer'); if (!g) return null; g.firstElementChild.__marke = 'alt'; window.scrollTo(0, 160);
      return { y: window.scrollY, top: g.getBoundingClientRect().top, n: g.children.length, sinn: !!document.getElementById('sinn-treffer') }; });
    ok(vorher && vorher.n === 2 && !vorher.sinn, 'die Worttreffer stehen sofort da (2), noch vor der Bedeutungssuche', JSON.stringify(vorher));
    ok(vorher && vorher.y > 0, 'Selbst-Riegel: die Seite ist gescrollt (sonst misst „Scrollposition bleibt“ nichts)', JSON.stringify(vorher));
    const da = await warteAuf(p, () => document.querySelectorAll('#sinn-treffer .karte').length > 0);
    ok(da, 'danach kommen Bedeutungstreffer dazu, obwohl die Wortsuche etwas fand', await status(p));
    const wort = await namen(p, '#wort-treffer'), sinn = await namen(p, '#sinn-treffer'), wen = (await weniger(p)).namen;
    ok(wort.length === 2 && wort.some((x) => x.startsWith('Tropische Kokostraum')) && wort.some((x) => x.startsWith('Tropical-Sunrise')), 'nach Wort: Tropische Kokostraum-Bowle und Tropical-Sunrise-Bowle', JSON.stringify(wort));
    ok(sinn.length === 2 && sinn.includes('Bora Bora') && sinn.includes('Tropical Creamwave'), 'nach Bedeutung dazu: Bora Bora und Tropical Creamwave (gemessen)', JSON.stringify(sinn));
    ok(!wort.some((x) => sinn.includes(x) || wen.includes(x)), 'nichts doppelt: kein Worttreffer steht oben oder unten bei der Bedeutung', JSON.stringify({ wort, sinn, wen }));
    /* ersetzt (R8, Klaus 26.12.2026): mit Worttreffern unten nur ab dem Boden 0,80, höchstens 5, Kosinus absteigend – nicht mehr bis 12 aufgefüllt */
    const kosM = (n) => (MESS.mango.find((x) => x.l === n) || {}).c;
    ok(wen.length >= 1 && wen.length <= 5 && wen[0] === 'Melya' && wen.every((n) => kosM(n) >= 0.80) && wen.every((n, i) => i === 0 || kosM(wen[i - 1]) >= kosM(n)), '„Weniger passend“ mit Worttreffern: nur ab 0,80, höchstens 5, absteigend (Melya zuerst)', JSON.stringify(wen.map((n) => n + ' ' + kosM(n))));
    ok(/^Passt auch nach Bedeutung/.test(await ueberSinn(p)), 'die Überschrift heißt „Passt auch nach Bedeutung“', await ueberSinn(p));
    ok(new RegExp('2 nach Wort · 2 nach Bedeutung · ' + wen.length + ' weniger passend').test(await status(p)), 'die Statuszeile nennt beides: 2 nach Wort · 2 nach Bedeutung · n weniger passend', await status(p));
    const nachher = await p.evaluate(() => { const g = document.getElementById('wort-treffer'); return { y: window.scrollY, top: g.getBoundingClientRect().top, marke: [...g.children].some((e) => e.__marke === 'alt') ? 'alt' : '' }; });
    ok(nachher.marke === 'alt', 'die Worttreffer sind dieselben Elemente (nicht neu gezeichnet; seit „Nach Passung“ dürfen sie die Stelle tauschen)', JSON.stringify(nachher));
    ok(Math.abs(nachher.y - vorher.y) < 1 && Math.abs(nachher.top - vorher.top) < 1, 'die Liste springt nicht: Scrollposition und Lage der Worttreffer bleiben', JSON.stringify({ vorher, nachher }));
    await frage(p, 'Fleisch'); await warteAuf(p, () => /nach Wort · /.test(document.getElementById('sinn-status')?.textContent || '') && /Bärlauch/.test(document.getElementById('sinn-treffer')?.textContent || ''));
    const w2 = await namen(p, '#wort-treffer'), s2 = await namen(p, '#sinn-treffer'), n2 = (await weniger(p)).namen;
    ok(w2.length === 11 && s2.length === 2 && s2.includes('Bärlauchsuppe') && s2.includes('Bandnudeln mit Lachs'), '„Fleisch“: 11 nach Wort, 2 nach Bedeutung dazu (Bärlauchsuppe, Bandnudeln mit Lachs)', JSON.stringify({ w2, s2 }));
    ok(!w2.some((x) => s2.includes(x) || n2.includes(x)) && /11 nach Wort · 2 nach Bedeutung/.test(await status(p)), '„Fleisch“: nichts doppelt, Statuszeile 11 nach Wort · 2 nach Bedeutung', JSON.stringify({ st: await status(p), n2 }));
    ok((await p.evaluate(() => (window.__lad || []).length)) === 1, 'Modul 03 wurde dafür nicht noch einmal geholt (init selbst ist im echten Modul nach dem ersten Mal sofort fertig)', JSON.stringify(await p.evaluate(() => window.__lad)));
    ok(!p.fehler.length, 'keine Fehler auf der Seite', p.fehler.join(' | '));
    await p.context().close();
  }
  if (NUR.includes('2')) {
    console.log('2 · Modell nicht geladen: mit Worttreffern kein Laden');
    const p = await seite();
    await p.evaluate(() => { window.__denkt = []; new MutationObserver(() => { const t = document.body.innerText; if (/Modell lädt|Sprachmodell wird geladen|vorbereitet/.test(t)) window.__denkt.push(1); }).observe(document.body, { subtree: true, childList: true, characterData: true }); });
    await frage(p, 'Mango'); await warte(1500);
    const z = await p.evaluate(() => ({ init: window.__init || 0, lad: window.__lad || [], denkt: window.__denkt.length, sinn: !!document.getElementById('sinn-treffer'), wort: document.querySelectorAll('#wort-treffer .karte').length, st: document.getElementById('sinn-status')?.textContent.trim() || '' }));
    ok(z.wort === 2, 'Selbst-Riegel: die Worttreffer stehen da', JSON.stringify(z));
    ok(z.init === 0 && z.lad.length === 0, 'mit Worttreffern und ohne geladenes Modell: init nicht gerufen, Modul 03 nicht geholt', JSON.stringify(z));
    ok(z.denkt === 0 && !z.st && !z.sinn, 'kein „Modell lädt …“, keine Statusmeldung, kein Bedeutungsteil', JSON.stringify(z));
    await frage(p, 'Irgendwas mit Kaffee');
    ok(await warteAuf(p, () => (window.__init || 0) === 1 && document.querySelectorAll('#sinn-treffer .karte').length === 2), 'ohne Worttreffer lädt das Modell wie bisher und bringt Treffer', JSON.stringify(await p.evaluate(() => ({ init: window.__init, st: document.getElementById('sinn-status')?.textContent }))));
    ok(!p.fehler.length, 'keine Fehler auf der Seite', p.fehler.join(' | '));
    await p.context().close();
  }
  if (NUR.includes('3')) {
    console.log('3 · Sinn-Suche aus');
    const p = await seite({ sinn: false });
    await frage(p, 'Mango'); await warte(1200);
    const z = await p.evaluate(() => ({ init: window.__init || 0, sinn: !!document.getElementById('sinn-treffer'), st: !!document.getElementById('sinn-status'), wort: document.querySelectorAll('#wort-treffer .karte').length }));
    ok(z.wort === 2 && z.init === 0 && !z.sinn && !z.st, 'Sinn-Suche aus: nur die Worttreffer, kein Laden, keine Statuszeile', JSON.stringify(z));
    await p.context().close();
  }
  if (NUR.includes('4')) {
    console.log('4 · „Nach Passung“ (Klaus 26.12.2026): Sinn-Suche an und Index da → Worttreffer nach Kosinus; Sinn-Suche aus → eigene Reihenfolge');
    const kos = (n) => (MESS.ananas.find((x) => n.startsWith(x.l)) || {}).c;
    const aus_ = await seite({ sinn: false });
    await frage(aus_, 'Ananas'); await warte(1200);
    const eigen = await namen(aus_, '#wort-treffer');
    ok(eigen.length >= 3, 'Selbst-Riegel: „Ananas“ hat mehrere Worttreffer', JSON.stringify(eigen));
    ok(!eigen.every((n, i) => i === 0 || kos(eigen[i - 1]) >= kos(n)), 'Selbst-Riegel: die eigene Reihenfolge ist NICHT schon nach Kosinus (sonst misst das Sortieren nichts)', JSON.stringify(eigen.map((n) => n + ' ' + kos(n))));
    await frage(aus_, ''); await frage(aus_, 'Ananas'); await warte(900);
    ok(JSON.stringify(await namen(aus_, '#wort-treffer')) === JSON.stringify(eigen), 'Sinn-Suche aus: die Folge bleibt die eigene', JSON.stringify(await namen(aus_, '#wort-treffer')));
    await aus_.context().close();
    const p = await seite({ hoehe: 420 });
    await frage(p, 'Irgendwas mit Kaffee'); await warteAuf(p, () => /nach Bedeutung/.test(document.getElementById('sinn-status')?.textContent || ''));
    await frage(p, 'Ananas'); await warte(100);
    const vor = await p.evaluate(() => { const g = document.getElementById('wort-treffer'); [...g.children].forEach((e) => { e.__marke = e.dataset.uid; }); window.scrollTo(0, 120); return { y: window.scrollY, n: g.children.length }; });
    ok(JSON.stringify(await namen(p, '#wort-treffer')) === JSON.stringify(eigen), 'bevor die Bedeutungssuche fertig ist: die eigene Reihenfolge', JSON.stringify(await namen(p, '#wort-treffer')));
    await warteAuf(p, () => /nach Wort/.test(document.getElementById('sinn-status')?.textContent || ''));
    const neu = await namen(p, '#wort-treffer');
    ok(neu.length === eigen.length && neu.every((n, i) => i === 0 || kos(neu[i - 1]) >= kos(n)), 'danach: die Worttreffer stehen nach Kosinus absteigend', JSON.stringify(neu.map((n) => n + ' ' + kos(n))));
    ok(neu.slice(0, 4).map((n) => n.split(' ')[0]).join(',') === 'Bora,Tropical-Sunrise-Bowle,Tropical,Tropische', 'Bora Bora vor Sunrise vor Creamwave vor Kokostraum', JSON.stringify(neu));
    const nach = await p.evaluate(() => { const g = document.getElementById('wort-treffer'); return { y: window.scrollY, gleich: [...g.children].every((e) => e.__marke === e.dataset.uid) }; });
    ok(nach.gleich, 'dieselben Elemente, nur umgestellt (nicht neu gezeichnet)', JSON.stringify(nach));
    ok(Math.abs(nach.y - vor.y) < 1, 'die Scrollposition bleibt', JSON.stringify({ vor, nach }));
    await p.fill('#suchfeld', 'Ananas '); await warte(60);   /* dieselbe Frage, neu gezeichnet – noch bevor die Suche erneut läuft */
    const neu2 = await namen(p, '#wort-treffer');
    ok(JSON.stringify(neu2) === JSON.stringify(neu), 'neu gezeichnet bei derselben Frage: gleich nach Passung, ohne zu warten', JSON.stringify(neu2));
    await p.locator('[data-a=sinn]:visible').first().click(); await warte(300);
    ok(JSON.stringify(await namen(p, '#wort-treffer')) === JSON.stringify(eigen), 'Sinn-Suche ausgeschaltet: wieder die eigene Reihenfolge', JSON.stringify(await namen(p, '#wort-treffer')));
    await p.context().close();
  }
} catch (f) { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); }
await schluss();
