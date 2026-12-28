// Probe im echten Browser (Auftrag R8, Klaus 26.12.2026: „Es muss funktionieren.“): die Vektoren der Sinn-Suche überleben den Neustart, gelesen wird
// nur der Unterschied. Modul 03/04 gestellt (zählt jede Einbettung), Modell im Cache gestellt (Lesen beim Start erlaubt), Vektorspeicher echt (IndexedDB).
//  A · erster Start liest alle 42; Neustart: 0 Einbettungen, kein Modell, kein Ladebalken, „bereit · 42“
//  B · ein Rezept geändert: genau 1 Einbettung, mit „1 neue/geänderte Rezepte werden gelesen“ · C · ein neues: 1 · D · ein gelöschtes: entfernt, 0
//  E · andere Modellkennung: alle neu, mit Meldung · F · gescheiterter Eintrag: nicht gespeichert, beim nächsten Start erneut versucht
//  G · kaputter Speicher (falsche Länge, NaN, fremd): verworfen und neu gelesen · H · Speicher voll: läuft im Arbeitsspeicher, sagt es einmal
//  I · die Vektoren liegen nicht im Zustand der App (also nicht in Sicherung/Tresor) · J · 2800 gestellte Einträge: Abgleich beim Start < 1 s (gemessen)
//  K · abgebrochenes Lesen beginnt nicht von vorn (blockweise gespeichert) · L · eine fremd angelegte Datenbank ohne Tabelle wird nachgerüstet
// Aufruf: node tests/smoke_neu_vektoren.mjs   (NUR=A,B,…,J; am Gerät NICHT gemessen)
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd(), NUR = (process.env.NUR || 'A,B,C,D,E,M,F,G,H,I,J,K,L').split(',');
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, p)); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const BASIS = `http://localhost:${srv.address().port}`, ORT = BASIS + '/neu/';
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
const browser = await chromium.launch(); const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const schluss = async () => { await browser.close().catch(() => {}); srv.close(); console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0; };
process.on('unhandledRejection', async (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); await schluss(); });
const VDB = 'KuechenKern-vektoren-rezeptbuch';
const ZUSTAND = `(async (fn) => { const d = await new Promise((g, s) => { const a = indexedDB.open('KuechenKern-rezeptbuch', 1); a.onsuccess = () => g(a.result); a.onerror = () => s(a.error); });
  const alt = await new Promise((g, s) => { const a = d.transaction('zustand', 'readonly').objectStore('zustand').get('alles'); a.onsuccess = () => g(a.result); a.onerror = () => s(a.error); });
  if (!fn) return alt; const neu = fn(alt);
  await new Promise((g, s) => { const t = d.transaction('zustand', 'readwrite'); t.objectStore('zustand').put(neu, 'alles'); t.oncomplete = g; t.onerror = () => s(t.error); }); return neu; })`;
const VEKTOREN = `(async (fn) => { const d = await new Promise((g) => { const a = indexedDB.open('${VDB}'); a.onupgradeneeded = () => a.transaction.abort(); a.onsuccess = () => g(a.result); a.onerror = () => g(null); });   /* legt nie eine leere Datenbank an */
  if (!d) return []; if (!d.objectStoreNames.contains('v')) { d.close(); return []; }
  const alle = await new Promise((g) => { const a = d.transaction('v').objectStore('v').getAll(); a.onsuccess = () => g(a.result); });
  if (fn) { const t = d.transaction('v', 'readwrite'), st = t.objectStore('v'); for (const e of fn(alle) || []) st.put(e); await new Promise((g) => { t.oncomplete = g; }); }
  d.close(); return alle.map((e) => ({ uid: e.uid, n: e.vec && e.vec.length, m: e.m })); })`;
const M04 = `window.SbkimMatch = { queryLocal: async (t, k, o) => [], match: () => 0.7, parseExclusions: () => null, applyExclusions: (c) => c };`;
/* Gestelltes Modul 03: zählt Einbettungen (window.__n) und init (window.__init); art 'gut' | 'teil' (Texte mit „Gulasch“ scheitern); ms: Dauer je Einbettung. */
const M03 = (art, ms) => `(function (g) { var bereit = false; g.SbkimEmbedding = { init: function () { g.__init = (g.__init || 0) + 1; bereit = true; return Promise.resolve(); }, isReady: function () { return bereit; },
  embedPassage: function (t) { return new Promise(function (gut, schlecht) { setTimeout(function () { if ('${art}' === 'teil' && /Gulasch/.test(t)) { schlecht(new Error('gestellt')); return; } g.__n = (g.__n || 0) + 1; var v = new Float32Array(384); v[0] = 1; v[1] = t.length; gut(v); }, ${ms}); }); },
  embedQuery: function () { var v = new Float32Array(384); v[0] = 1; return Promise.resolve(v); } }; })(window);`;
const MITSCHRIFT = () => { const mit = (id, k) => { const t = document.getElementById(id)?.textContent?.trim(); const l = (window[k] = window[k] || []); if (t && l[l.length - 1] !== t) l.push(t); };
  setInterval(() => { mit('toast', '__toasts'); const z = document.getElementById('warten-zeile'); if (z && z.className.includes('an')) mit('warten-zeile', '__zeilen'); }, 20); };
const CACHE = `(async () => { const c = await caches.open('transformers-cache'); for (const d of ['config.json', 'tokenizer.json', 'tokenizer_config.json', 'onnx/model_quantized.onnx']) await c.put('https://huggingface.co/Xenova/multilingual-e5-small/resolve/main/' + d, new Response('x')); })()`;
const warteAuf = async (p, fn, ms = 15000) => { const bis = Date.now() + ms; while (Date.now() < bis) { if (await p.evaluate(fn)) return true; await warte(100); } return false; };

/** Ein Gerät: eigener Kontext (eigene IndexedDB). neustart(art, ms) lädt die Seite neu, mit dieser Art von Modul 03. */
async function geraet({ vorher = null } = {}) {
  const k = await browser.newContext({ locale: 'de-DE', viewport: { width: 412, height: 900 }, serviceWorkers: 'block' });
  await k.addInitScript(MITSCHRIFT); if (vorher) await k.addInitScript(vorher);
  const p = await k.newPage(); p.draussen = []; p.fehler = []; p.on('pageerror', (e) => p.fehler.push(e.message));
  await p.route(/^https?:\/\/(?!localhost)/, (r) => { p.draussen.push(r.request().url()); r.abort(); });
  let art = 'gut', ms = 0;
  await p.route(/\/sbkim\/03_embedding\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: M03(art, ms) }));
  await p.route(/\/sbkim\/04_match\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: M04 }));
  await p.goto(ORT); await p.waitForSelector('#suchfeld', { timeout: 30000 }); await warte(600);
  for (let i = 0; i < 40 && !(await p.evaluate(`${ZUSTAND}()`))?.zustand; i++) await warte(150);
  await p.evaluate(CACHE); await p.evaluate(`${ZUSTAND}((z) => ({ ...z, einstellungen: { ...z.einstellungen, sinn: true } }))`);
  p.neustart = async (a = 'gut', m = 0) => { art = a; ms = m; await p.reload(); await p.waitForSelector('#suchfeld', { timeout: 30000 }); };
  p.bereit = () => warteAuf(p, () => (window.__toasts || []).some((t) => /Sinn-Suche bereit · \d+ Rezepte/.test(t) || /konnten nicht gelesen/.test(t)), 20000);
  p.stand = () => p.evaluate(() => ({ n: window.__n || 0, init: window.__init || 0, toasts: window.__toasts || [], zeilen: window.__zeilen || [] }));
  return p;
}

try {
  let p = await geraet();
  await p.neustart();
  if (NUR.includes('A')) {
    console.log('A · erster Start liest alle, der Neustart nichts');
    ok(await p.bereit(), 'erster Start: „Sinn-Suche bereit“', JSON.stringify((await p.stand()).toasts));
    const s1 = await p.stand(); ok(s1.n === 42, 'erster Start: 42 Einbettungen', String(s1.n));
    ok((await p.evaluate(`${VEKTOREN}()`)).length === 42, 'im Vektorspeicher liegen 42 Einträge', String((await p.evaluate(`${VEKTOREN}()`)).length));
    await p.neustart('gut', 300);
    ok(await p.bereit(), 'Neustart: „Sinn-Suche bereit“');
    const s2 = await p.stand();
    ok(s2.n === 0, 'Neustart: 0 Einbettungen', String(s2.n));
    ok(s2.init === 0, 'Neustart: das Modell wird gar nicht erst gestartet', String(s2.init));
    ok(s2.toasts.some((t) => /Sinn-Suche bereit · 42 Rezepte/.test(t)), '„Sinn-Suche bereit · 42 Rezepte gelesen“', JSON.stringify(s2.toasts));
    ok(!s2.zeilen.some((z) => /Sinn-Suche|Sprachmodell/.test(z)), 'kein Ladebalken', JSON.stringify(s2.zeilen));
  }
  if (NUR.includes('B')) {
    console.log('B · ein Rezept geändert: genau eine Einbettung');
    await p.evaluate(`${ZUSTAND}((z) => { z.zustand.rezepte[3].name = z.zustand.rezepte[3].name + ' (neu gewürzt)'; return z; })`);
    await p.neustart('gut', 400); ok(await p.bereit(), 'bereit');
    const s = await p.stand(); ok(s.n === 1, 'genau 1 Einbettung', String(s.n));
    ok(s.zeilen.some((z) => /1 neue\/geänderte Rezepte werden gelesen/.test(z)), 'der Ladebalken nennt „1 neue/geänderte Rezepte werden gelesen“', JSON.stringify(s.zeilen));
  }
  if (NUR.includes('C')) {
    console.log('C · ein neues Rezept: eine Einbettung');
    await p.evaluate(`${ZUSTAND}((z) => { z.zustand.rezepte.push({ ...z.zustand.rezepte[0], uid: 'neu-c', name: 'Omas Quittenschnitte' }); return z; })`);
    await p.neustart(); ok(await p.bereit(), 'bereit');
    ok((await p.stand()).n === 1, 'genau 1 Einbettung', String((await p.stand()).n));
    ok((await p.evaluate(`${VEKTOREN}()`)).length === 43, 'im Speicher 43', String((await p.evaluate(`${VEKTOREN}()`)).length));
  }
  if (NUR.includes('D')) {
    console.log('D · ein gelöschtes Rezept wird entfernt');
    await p.evaluate(`${ZUSTAND}((z) => { z.zustand.rezepte = z.zustand.rezepte.filter((r) => r.uid !== 'neu-c'); return z; })`);
    await p.neustart(); ok(await p.bereit(), 'bereit');
    ok((await p.stand()).n === 0, '0 Einbettungen', String((await p.stand()).n));
    const v = await p.evaluate(`${VEKTOREN}()`); ok(v.length === 42 && !v.some((e) => e.uid === 'neu-c'), 'der Eintrag ist aus dem Speicher entfernt', String(v.length));
  }
  if (NUR.includes('E')) {
    console.log('E · andere Modellkennung: alle neu');
    await p.bereit();
    await p.evaluate(`${VEKTOREN}((alle) => alle.map((e) => ({ ...e, m: 'altes-modell' })))`);
    await p.neustart(); ok(await p.bereit(), 'bereit');
    const s = await p.stand(); ok(s.n === 42, 'alle 42 neu eingebettet', String(s.n));
    ok(s.toasts.some((t) => /Neues Sprachmodell – alle Rezepte werden einmal neu gelesen/.test(t)), 'Meldung „Neues Sprachmodell – alle Rezepte werden einmal neu gelesen“', JSON.stringify(s.toasts));
    ok((await p.evaluate(`${VEKTOREN}()`)).every((e) => e.m !== 'altes-modell'), 'kein Eintrag mit der alten Kennung bleibt');
  }
  if (NUR.includes('M')) {
    console.log('M · Bestand ohne Kennung gilt als heutiges Modell (e5-small 761b726d, 384): nichts neu, nichts verworfen');
    await p.bereit();
    await p.evaluate(`${VEKTOREN}((alle) => alle.map(({ m, ...e }) => e))`);
    ok((await p.evaluate(`${VEKTOREN}()`)).every((e) => e.m === undefined), 'Selbst-Riegel: kein Eintrag trägt eine Kennung');
    await p.neustart(); ok(await p.bereit(), 'bereit');
    const s = await p.stand(); ok(s.n === 0, 'ohne Kennung: kein Rezept neu eingebettet', String(s.n));
    ok(!s.toasts.some((t) => /Neues Sprachmodell/.test(t)), 'keine Meldung „Neues Sprachmodell“', JSON.stringify(s.toasts));
  }
  if (NUR.includes('G')) {
    console.log('G · kaputter Speicher wird verworfen');
    await p.bereit();
    await p.evaluate(`${VEKTOREN}((alle) => [{ ...alle[0], vec: new Float32Array(10) }, { ...alle[1], vec: new Float32Array(384).fill(NaN) }, { uid: alle[2].uid, fp: 'x', vec: 'kein vektor', m: alle[2].m }])`);
    await p.neustart(); ok(await p.bereit(), 'bereit');
    ok((await p.stand()).n === 3, 'die drei kaputten werden neu eingebettet, sonst nichts', String((await p.stand()).n));
    ok((await p.evaluate(`${VEKTOREN}()`)).every((e) => e.n === 384), 'danach sind alle Einträge heil');
  }
  if (NUR.includes('I')) {
    console.log('I · die Vektoren liegen nicht im Zustand (Sicherung, Tresor)');
    const z = await p.evaluate(`${ZUSTAND}().then((z) => JSON.stringify(z, (k, v) => (v instanceof Float32Array ? '__F32__' : v)))`);
    ok(!/__F32__|passageVec|"vec"/.test(z), 'kein Vektor im Zustand der App', z.length + ' Zeichen');
    ok(p.draussen.length === 0, 'kein Abruf nach draußen', JSON.stringify(p.draussen.slice(0, 3)));
  }
  await p.context().close();

  if (NUR.includes('F')) {
    console.log('F · gescheiterter Eintrag: nicht gespeichert, beim nächsten Start erneut versucht');
    p = await geraet(); await p.neustart('teil');
    await p.bereit();
    ok((await p.stand()).toasts.some((t) => /2 von 42 Rezepten konnten nicht gelesen werden/.test(t)), 'Selbst-Riegel: zwei scheitern', JSON.stringify((await p.stand()).toasts));
    ok((await p.evaluate(`${VEKTOREN}()`)).length === 40, 'gespeichert sind nur die 40 gelungenen', String((await p.evaluate(`${VEKTOREN}()`)).length));
    await p.neustart('gut'); ok(await p.bereit(), 'bereit');
    ok((await p.stand()).n === 2, 'beim nächsten Start: genau die 2 erneut', String((await p.stand()).n));
    ok((await p.evaluate(`${VEKTOREN}()`)).length === 42, 'jetzt 42 im Speicher');
    await p.context().close();
  }
  if (NUR.includes('H')) {
    console.log('H · Speicher voll: weiter im Arbeitsspeicher, einmal gesagt');
    p = await geraet({ vorher: () => { const put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (...a) { if (this.name === 'v') throw new DOMException('voll', 'QuotaExceededError'); return put.apply(this, a); }; } });
    await p.neustart();
    ok(await warteAuf(p, () => (window.__toasts || []).some((t) => /Speicher des Geräts nimmt die Sinn-Suche nicht auf/.test(t)), 15000), 'die App sagt es: „Der Speicher des Geräts nimmt die Sinn-Suche nicht auf …“', JSON.stringify((await p.stand()).toasts));
    await p.fill('#suchfeld', 'gibt es nicht xyz'); await warte(1500);
    ok(/nach Bedeutung/.test(await p.evaluate(() => document.getElementById('sinn-status')?.textContent || '')), 'die Suche nach Bedeutung läuft trotzdem (im Arbeitsspeicher)', await p.evaluate(() => document.getElementById('sinn-status')?.textContent || ''));
    const zahl = await p.evaluate(() => (window.__toasts || []).filter((t) => /Speicher des Geräts/.test(t)).length);
    await p.fill('#suchfeld', 'noch etwas xyz'); await warte(1500);
    ok(await p.evaluate(() => (window.__toasts || []).filter((t) => /Speicher des Geräts/.test(t)).length) === zahl, 'nur einmal gesagt');
    await p.context().close();
  }
  if (NUR.includes('K')) {
    console.log('K · abgebrochenes Lesen beginnt nicht von vorn');
    p = await geraet(); await p.neustart('gut', 60);
    await warteAuf(p, () => (window.__n || 0) >= 30, 15000); const bisher = (await p.stand()).n;
    await p.neustart('gut', 0);   /* mitten im Lesen neu geladen */
    const gespeichert = (await p.evaluate(`${VEKTOREN}()`)).length;
    ok(gespeichert >= 25 && gespeichert < 42, 'Selbst-Riegel: abgebrochen nach ' + bisher + ' Einbettungen, im Speicher ' + gespeichert, String(gespeichert));
    ok(await p.bereit(), 'bereit');
    ok((await p.stand()).n === 42 - gespeichert, 'danach nur der Rest: ' + (42 - gespeichert) + ' Einbettungen', String((await p.stand()).n));
    await p.context().close();
  }
  if (NUR.includes('L')) {
    console.log('L · eine Datenbank ohne Tabelle wird nachgerüstet');
    p = await geraet();
    await p.evaluate((n) => new Promise((g) => { const a = indexedDB.open(n, 1); a.onsuccess = () => { a.result.close(); g(); }; }), VDB);   /* leer, ohne Tabelle */
    await p.neustart(); ok(await p.bereit(), 'bereit');
    ok((await p.evaluate(`${VEKTOREN}()`)).length === 42, 'trotzdem 42 gespeichert', String((await p.evaluate(`${VEKTOREN}()`)).length));
    ok(!(await p.stand()).toasts.some((t) => /Speicher des Geräts/.test(t)), 'kein „Speicher voll“');
    await p.context().close();
  }
  if (NUR.includes('J')) {
    console.log('J · 2800 gestellte Einträge: Abgleich beim Start');
    p = await geraet();
    const t = await p.evaluate(async () => {
      const V = await import('/kern/suche/vektorspeicher.mjs'), B = await import('/kern/suche/bedeutung.mjs');
      const rs = Array.from({ length: 2800 }, (_, i) => ({ uid: 'm' + i, name: 'Rezept Nummer ' + i, flavors: ['würzig'], ings: Array.from({ length: 8 }, (_, j) => ({ name: 'Zutat ' + j + ' von ' + i })) }));
      const vs = V.vektorspeicher('messung-2800'), k = () => 'Hauptgerichte';
      await V.korpusAbgleichen(rs, k, vs, V.MODELL_KENNUNG, { einbetten: async () => { const v = new Float32Array(384); v[0] = 1; return v; } });
      B.korpusVergessen(); let n = 0;
      const t0 = performance.now();
      const vs2 = V.vektorspeicher('messung-2800');
      const r = await V.korpusAbgleichen(rs, k, vs2, V.MODELL_KENNUNG, { einbetten: async () => { n++; return new Float32Array(384); } });
      return { ms: Math.round(performance.now() - t0), n, len: r.length, zuLesen: r.zuLesen };
    });
    console.log(`     gemessen: Abgleich von 2800 Einträgen ${t.ms} ms (${t.n} Einbettungen, Korpus ${t.len})`);
    ok(t.n === 0 && t.len === 2800 && t.zuLesen === 0, 'alle 2800 kommen aus dem Speicher, keine Einbettung', JSON.stringify(t));
    ok(t.ms < 1000, 'der Abgleich beim Start bleibt unter einer Sekunde', t.ms + ' ms');
    await p.context().close();
  }
} catch (f) { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.stack || f)); }
await schluss();
