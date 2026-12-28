// Probe im echten Browser (Auftrag R9, 28.12.2026): die Sage-Module von Sage main 77bce5d3 in Mein Rezeptbuch.
//  A · Modul 03 „eigener Vorrat“ (#1220/#1228): ein schon geladenes Modell wird beim Wechsel der Quelle weiter gefunden und NICHT neu geladen;
//      eine geteilte Kopie bleibt beim Rückfall liegen, nur die eigene wird weggeräumt. transformers.js gestellt (jsDelivr ist hier gesperrt).
//  B · Modul 04: die App setzt SAGE_KI_MASKE_AUS, bevor 04 lädt → KI-Richter nicht gesperrt; „KI prüft“ (neu) nur auf Knopfdruck; die alte App sendet beim Laden nichts.
//  C · Modul 23 + Zurücksetzen der alten App: nur EIGENE Vorräte und Schlüssel verschwinden, die anderer Apps unter github.io bleiben.
//  D · Wechsel des Offline-Vorrats (neuer Service Worker 0.45.0): der alte eigene Vorrat geht, das Modell im „transformers-cache“ bleibt und wird gefunden.
// Aufruf: node tests/smoke_r9_sage_module.mjs   (NUR=A,B,C,D; am Gerät NICHT gemessen)
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd(), NUR = (process.env.NUR || 'A,B,C,D').split(',');
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, p)); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const BASIS = `http://localhost:${srv.address().port}`;
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
const browser = await chromium.launch(); const warte = (ms) => new Promise((r) => setTimeout(r, ms));
let fertig = false;
const schluss = async () => { if (fertig) return; fertig = true; await browser.close().catch(() => {}); srv.close(); console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0; };
process.on('unhandledRejection', async (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); await schluss(); });
const warteAuf = async (p, fn, ms = 15000) => { const bis = Date.now() + ms; while (Date.now() < bis) { if (await p.evaluate(fn).catch(() => false)) return true; await warte(100); } return false; };

const MODELL = 'Xenova/multilingual-e5-small', DATEIEN = ['config.json', 'tokenizer.json', 'tokenizer_config.json', 'onnx/model_quantized.onnx'];
const CDN = 'https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2';
/* Gestelltes transformers.js: merkt sich jedes Laden samt Umgebung; mit __lokalKaputt scheitert das Laden aus einer lokalen Wurzel. */
const TRANSFORMERS = `export const env = {};
export async function pipeline(task, model, o) {
  (globalThis.__laden = globalThis.__laden || []).push({ lokal: env.allowLocalModels, netz: env.allowRemoteModels, pfad: env.localModelPath, cache: env.useBrowserCache });
  if (env.allowLocalModels && globalThis.__lokalKaputt) throw new Error('gestellt: lokale Kopie kaputt');
  const v = new Float32Array(384).fill(1 / Math.sqrt(384));
  return async () => ({ data: v });
}`;
/* Eine leere Seite unter /__probe/, die nur Modul 03 lädt. */
async function probeSeite({ wurzel = null, vorrat = [], lokalKaputt = false, eigeneConfig = false } = {}) {
  const k = await browser.newContext({ serviceWorkers: 'block' }); const p = await k.newPage(); p.netz = []; p.fehler = [];
  p.on('pageerror', (e) => p.fehler.push(e.message));
  await p.route(/^https?:\/\/(?!localhost)/, (r) => { const u = r.request().url(); if (u.startsWith(CDN)) return r.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: TRANSFORMERS }); p.netz.push(u); r.abort(); });
  await p.route(BASIS + '/__probe/**', (r) => { const u = r.request().url();
    if (u.endsWith('/__probe/')) return r.fulfill({ contentType: 'text/html', body: '<!DOCTYPE html><meta charset="utf-8"><title>Probe</title>' });
    if (eigeneConfig && u.includes('/__probe/modelle/' + MODELL + '/config.json')) return r.fulfill({ contentType: 'application/json', body: '{"model_type":"bert"}' });
    r.fulfill({ status: 404, body: '' }); });
  await p.goto(BASIS + '/__probe/');
  await p.evaluate(async ({ vorrat, MODELL, DATEIEN }) => { const c = await caches.open('transformers-cache'); for (const w of vorrat) for (const d of DATEIEN) await c.put(new URL(w + MODELL + '/' + d, location.href).href, new Response('x')); }, { vorrat, MODELL, DATEIEN });
  await p.evaluate(({ wurzel, lokalKaputt }) => { if (wurzel) window.SBKIM_MODEL_ROOT = wurzel; if (lokalKaputt) window.__lokalKaputt = true; }, { wurzel, lokalKaputt });
  await p.addScriptTag({ url: BASIS + '/sbkim/03_embedding.js' });
  p.init = () => p.evaluate(() => window.SbkimEmbedding.init({ worker: false, probeTimeoutMs: 3000 }).then(() => 'ok', (f) => 'Fehler: ' + (f && f.message)));
  p.zustand = () => p.evaluate(async ({ MODELL }) => { const E = window.SbkimEmbedding; const c = await caches.open('transformers-cache'); const keys = (await c.keys()).map((k) => k.url);
    return { quelle: E.getModelSource(), wurzel: E.getModelRoot ? E.getModelRoot() : null, rueckfall: E.getModelFallback(), laden: window.__laden || [], eintraege: keys }; }, { MODELL });
  return { p, k };
}

try {
  if (NUR.includes('A')) {
    console.log('A · Modul 03: das Modell im eigenen Vorrat wird gefunden und nicht neu geladen');
    const FREMD = 'https://ablage.example.invalid/modelle/';   /* nicht im Ordner der Seite, antwortet nicht (z. B. Speicher-Ordner nicht erreichbar, Server weg) */
    let { p, k } = await probeSeite({ wurzel: FREMD, vorrat: [FREMD] });
    const e1 = await p.init(); const z1 = await p.zustand();
    ok(e1 === 'ok', 'init gelingt', e1);
    ok(z1.quelle === 'local' && z1.wurzel === FREMD, 'die Quelle bleibt der Vorrat, obwohl die Wurzel nicht antwortet', JSON.stringify({ q: z1.quelle, w: z1.wurzel }));
    ok(z1.laden.length === 1 && z1.laden[0].lokal === true && z1.laden[0].netz === false, 'geladen wird genau einmal, aus dem Vorrat, das Netz ist aus (kein Herunterladen, 118 MB)', JSON.stringify(z1.laden));
    ok(!p.netz.some((u) => /huggingface\.co/.test(u)), 'keine Anfrage an Hugging Face', p.netz.join(' '));
    const e1b = await p.evaluate(() => window.SbkimEmbedding.embedQuery('test').then((v) => v.length)); const z1b = await p.zustand();
    ok(e1b === 384 && z1b.laden.length === 1, 'eine Frage danach lädt nichts nach', `${e1b} · ${z1b.laden.length}`);
    await k.close();

    ({ p, k } = await probeSeite({ wurzel: FREMD, vorrat: [FREMD], lokalKaputt: true }));
    const e2 = await p.init(); const z2 = await p.zustand();
    ok(e2 === 'ok' && z2.quelle === 'remote', 'scheitert die geteilte Kopie, geht es über das Netz weiter', `${e2} · ${z2.quelle}`);
    ok(z2.rueckfall && z2.rueckfall.sharedKept === true && z2.rueckfall.droppedCacheEntries === 0, 'beim Rückfall wird die geteilte Kopie nicht gelöscht', JSON.stringify(z2.rueckfall));
    ok(z2.eintraege.filter((u) => u.startsWith(FREMD)).length === 4, 'alle vier Dateien der geteilten Kopie liegen noch im Vorrat', String(z2.eintraege.length));
    await k.close();

    const EIGEN = '/__probe/modelle/';
    ({ p, k } = await probeSeite({ wurzel: EIGEN, vorrat: [EIGEN], lokalKaputt: true, eigeneConfig: true }));
    const e3 = await p.init(); const z3 = await p.zustand();
    ok(e3 === 'ok' && z3.rueckfall && z3.rueckfall.sharedKept === false && z3.rueckfall.droppedCacheEntries === 4, 'die EIGENE kaputte Kopie wird weiter weggeräumt', JSON.stringify(z3.rueckfall));
    ok(z3.eintraege.filter((u) => u.startsWith(BASIS + EIGEN)).length === 0, 'danach liegt von der eigenen Kopie nichts mehr im Vorrat', String(z3.eintraege.length));
    await k.close();
  }

  if (NUR.includes('B')) {
    console.log('B · Modul 04: Maske aus, bevor 04 lädt; „KI prüft“ nur auf Knopfdruck');
    /* neu: echtes Modul 04, gestelltes Modell (wie smoke_neu_zusatz) */
    const STELL = `(function(){const v=(t)=>{const a=new Float32Array(384);const s=/eintopf/i.test(t)||/gulasch/i.test(t)?'gulasch':String(t).toLowerCase();for(const c of s)a[c.charCodeAt(0)%384]+=1;let n=0;for(const x of a)n+=x*x;n=Math.sqrt(n)||1;return a.map((x)=>x/n)};window.SbkimEmbedding={init:async()=>{},isReady:()=>true,embedPassage:async(t)=>v(t),embedQuery:async(t)=>v(t)}})();`;
    const k = await browser.newContext({ serviceWorkers: 'block', locale: 'de-DE', viewport: { width: 390, height: 800 } }); const p = await k.newPage(); const claude = []; const fehler = [];
    p.on('pageerror', (e) => fehler.push(e.message));
    await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    await p.route('https://api.anthropic.com/**', (r) => { claude.push(r.request().postData() || ''); r.fulfill({ contentType: 'application/json', body: JSON.stringify({ content: [{ type: 'text', text: '{"urteile":[]}' }], stop_reason: 'end_turn' }) }); });
    await p.route('**/sbkim/03_embedding.js', (r) => r.fulfill({ contentType: 'text/javascript', body: STELL }));
    await p.addInitScript(() => { window.__maskeVor04 = 'offen'; const seh = () => { if (window.SbkimMatch && window.__maskeVor04 === 'offen') window.__maskeVor04 = window.SAGE_KI_MASKE_AUS === true; }; new MutationObserver(seh).observe(document, { childList: true, subtree: true }); setInterval(seh, 5); });
    await p.goto(BASIS + '/neu/app.css');
    await p.evaluate(() => new Promise((ja, nein) => { const a = indexedDB.open('KuechenKern-rezeptbuch', 1); a.onupgradeneeded = () => a.result.createObjectStore('zustand'); a.onerror = () => nein(a.error); a.onsuccess = () => { const t = a.result.transaction('zustand', 'readwrite'), l = t.objectStore('zustand');
      const R = (n, name) => ({ uid: 'r-' + n, id: n, name, cat: 'fleisch', servings: 4, ings: [{ amt: '500', unit: 'g', name: 'Rind', note: '' }], steps: [{ txt: 'Schmoren.' }], created: '2026-11-01T10:00:00.000Z', modified: '2026-11-01T10:00:00.000Z' });
      l.put({ fassung: 1, einstellungen: { ton: 'hell', sinn: true }, zustand: { rezepte: [R(1, 'Rindergulasch'), R(2, 'Szegediner Gulasch'), R(3, 'Linsensuppe')], ordner: [], menu: [], kategorien: {}, plan: {} } }, 'alles'); l.put('sk-ant-probe', 'schluessel-anthropic'); t.oncomplete = () => { a.result.close(); ja(); }; }; }));
    await p.goto(BASIS + '/neu/?leer'); await p.waitForSelector('#suchfeld', { timeout: 30000 });
    ok(await p.evaluate(() => window.SAGE_KI_MASKE_AUS === true), 'neu: SAGE_KI_MASKE_AUS ist beim Start gesetzt');
    await p.fill('#suchfeld', 'eintopf');
    const knopf = await p.waitForSelector('[data-a=richter]', { timeout: 20000 }).then(() => true, () => false);
    ok(knopf, 'neu: unter „Nach Bedeutung“ steht „KI prüft“');
    ok(await p.evaluate(() => window.__maskeVor04) === true, 'neu: der Schalter stand schon, als Modul 04 geladen war', String(await p.evaluate(() => window.__maskeVor04)));
    ok(await p.evaluate(() => !!window.SbkimMatch && typeof window.SbkimMatch.kiRichterSperre === 'function' && window.SbkimMatch.kiRichterSperre() === null), 'neu: das echte Modul 04 meldet keine Sperre', String(await p.evaluate(() => window.SbkimMatch?.kiRichterSperre?.())));
    await warte(2500);
    ok(claude.length === 0, 'neu: ohne Tipp geht nichts an Anthropic', String(claude.length));
    if (knopf) { await p.click('[data-a=richter]'); await warteAuf(p, () => !document.querySelector('[data-a=richter]') || /passen|gesendet/.test(document.querySelector('#toast')?.textContent || ''), 10000); }
    ok(claude.length === 1 && /eintopf/.test(claude[0]) && !/⟦/.test(claude[0]), 'neu: ein Tipp auf „KI prüft“ sendet genau einmal, die Frage im Klartext', `${claude.length} · ${claude[0] ? claude[0].slice(0, 80) : ''}`);
    ok(!fehler.length, 'neu: keine Seitenfehler', fehler.join(' | '));
    await k.close();

    /* alte App (Wurzel-index.html, über build.py gebaut) */
    const k2 = await browser.newContext({ serviceWorkers: 'block', locale: 'de-DE' }); const p2 = await k2.newPage(); const claude2 = [];
    await p2.route(/^https?:\/\/(?!localhost)/, (r) => { if (/api\.anthropic\.com/.test(r.request().url())) claude2.push(r.request().url()); r.abort(); });
    await p2.addInitScript(() => { window.__maskeVor04 = 'offen'; const seh = () => { if (window.SbkimMatch && window.__maskeVor04 === 'offen') window.__maskeVor04 = window.SAGE_KI_MASKE_AUS === true; }; new MutationObserver(seh).observe(document, { childList: true, subtree: true }); setInterval(seh, 5); });
    await p2.goto(BASIS + '/index.html');
    const da = await warteAuf(p2, () => !!window.SbkimMatch && !!window.SbkimRendezvous, 30000);
    ok(da, 'alte App: Modul 04 und 23 sind geladen');
    ok(await p2.evaluate(() => window.__maskeVor04) === true, 'alte App: der Schalter stand schon, als Modul 04 geladen war', String(await p2.evaluate(() => window.__maskeVor04)));
    ok(await p2.evaluate(() => typeof window.SbkimMatch?.kiRichterSperre === 'function' && window.SbkimMatch.kiRichterSperre() === null), 'alte App: der KI-Richter (Schalter in den Einstellungen) ist nicht gesperrt', String(await p2.evaluate(() => window.SbkimMatch?.kiRichterSperre?.())));
    await warte(1500);
    ok(claude2.length === 0, 'alte App: beim Laden geht nichts an Anthropic', String(claude2.length));
    await k2.close();
  }

  if (NUR.includes('C')) {
    console.log('C · Modul 23 und Zurücksetzen der alten App: nur das Eigene');
    const k = await browser.newContext({ serviceWorkers: 'block', locale: 'de-DE' }); const p = await k.newPage();
    await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    p.on('dialog', (d) => d.accept());
    await p.goto(BASIS + '/sicherheit.html');
    await p.evaluate(async () => { for (const n of ['meinrezeptbuch-v1', 'mixarium-v5', 'rezeptbuch-neu-0.44.0', 'transformers-cache', 'muttisrezeptbuch-v9']) await (await caches.open(n)).put('/x-' + n, new Response('x'));
      localStorage.setItem('mrz9m', '[{"id":1,"name":"Probe"}]'); localStorage.setItem('mms9m', '[]'); localStorage.setItem('mfd9m', '[]');
      localStorage.setItem('mxlang9m', 'en'); localStorage.setItem('mrz9', '[{"id":7,"name":"Muttis"}]'); localStorage.setItem('sage-probe', 'bleibt'); });
    await p.goto(BASIS + '/index.html');
    ok(await warteAuf(p, () => !!window.SbkimRendezvous, 30000), 'Modul 23 ist geladen');
    ok(await p.evaluate(() => window.SBKIM_VORRAT_PRAEFIX) === 'meinrezeptbuch-', 'SBKIM_VORRAT_PRAEFIX ist der Name des eigenen Vorrats', String(await p.evaluate(() => window.SBKIM_VORRAT_PRAEFIX)));
    const r = await p.evaluate(() => window.SbkimRendezvous.cleanupSharedOrigin({ deleteSharedDb: false }));
    const namen = await p.evaluate(() => caches.keys());
    ok(!namen.includes('meinrezeptbuch-v1') && r.cachesDeleted >= 1, 'Modul 23 räumt den eigenen Vorrat weg', JSON.stringify({ namen, r: r.cachesDeleted }));
    ok(['mixarium-v5', 'rezeptbuch-neu-0.44.0', 'transformers-cache', 'muttisrezeptbuch-v9'].every((n) => namen.includes(n)), 'die Vorräte anderer Apps und das Sprachmodell bleiben', namen.join(', '));
    ok(!(r.notes || []).some((t) => /Kein eigener Vorrats-Name/.test(t)), 'Modul 23 meldet nicht „kein eigener Vorrats-Name“', JSON.stringify(r.notes));
    /* Zurücksetzen über die Hilfe, auf dem Weg ohne clearAll (der Weg, auf dem localStorage.clear() stand) */
    await p.evaluate(() => { window.clearAll = undefined; helpAction('reset'); });
    await p.waitForLoadState('load'); await warte(1500);
    const ls = await p.evaluate(() => ({ mrz9m: localStorage.getItem('mrz9m'), mms9m: localStorage.getItem('mms9m'), mxlang9m: localStorage.getItem('mxlang9m'), mrz9: localStorage.getItem('mrz9'), sage: localStorage.getItem('sage-probe') }));
    ok(ls.mrz9m === null || ls.mrz9m === '[]' || !/Probe/.test(ls.mrz9m), 'Zurücksetzen löscht die eigenen Rezepte', JSON.stringify(ls));
    ok(ls.mxlang9m === 'en' && /Muttis/.test(ls.mrz9 || '') && ls.sage === 'bleibt', 'Zurücksetzen lässt die Schlüssel anderer Apps stehen (Mixarium, Muttis, Sage)', JSON.stringify(ls));
    await k.close();
  }

  if (NUR.includes('D')) {
    console.log('D · neuer Offline-Vorrat (Service Worker 0.45.0): das Modell bleibt und wird gefunden');
    const k = await browser.newContext({ locale: 'de-DE' }); const p = await k.newPage(); const hf = [];
    await p.route(/^https?:\/\/(?!localhost)/, (r) => { if (/huggingface/.test(r.request().url())) hf.push(r.request().url()); r.abort(); });
    await p.goto(BASIS + '/neu/app.css');
    await p.evaluate(async ({ MODELL, DATEIEN }) => { for (const n of ['rezeptbuch-neu-0.44.0', 'mixarium-neu-10.0.89']) await (await caches.open(n)).put('/x-' + n, new Response('x'));
      const c = await caches.open('transformers-cache'); for (const d of DATEIEN) await c.put(`https://huggingface.co/${MODELL}/resolve/main/${d}`, new Response('x')); }, { MODELL, DATEIEN });
    await p.goto(BASIS + '/neu/?leer'); await p.waitForSelector('#suchfeld', { timeout: 30000 });
    const neu = await warteAuf(p, async () => (await caches.keys()).includes('rezeptbuch-neu-0.45.0') && !(await caches.keys()).includes('rezeptbuch-neu-0.44.0'), 30000);
    const namen = await p.evaluate(() => caches.keys());
    ok(neu, 'der neue Vorrat steht, der alte eigene ist weg', namen.join(', '));
    ok(namen.includes('mixarium-neu-10.0.89'), 'der Vorrat einer anderen App bleibt', namen.join(', '));
    ok(await p.evaluate(async () => (await (await caches.open('transformers-cache')).keys()).length) === 4, 'das Sprachmodell liegt weiter im „transformers-cache“ (4 Dateien)');
    ok(await p.evaluate(async () => (await import('/kern/suche/bedeutung.mjs')).modellImCache()) === true, 'die App findet das Modell auf dem Gerät (Lesen beim Start erlaubt)');
    ok(hf.length === 0, 'nichts wird von Hugging Face geholt', hf.join(' '));
    await k.close();
  }
} catch (f) { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.stack || f)); }
await schluss();
