// Probe im echten Browser (Runde 4c, Klaus 22.12.2026, von der Hauptsitzung weitergegeben) – drei Teile:
//  1 · Bedeutungssuche mit Schwelle: Modul 04 ist gestellt und antwortet mit den KOSINUSSEN, die mit dem echten Modell (multilingual-e5-small,
//      quantisiert) an den 42 Startrezepten gemessen wurden (tests/sinn_messwerte.json, Herkunft in CLAUDE.md). „Irgendwas mit Kaffee“ → 2 statt 12,
//      „passendes Getränk zu Gulasch“ → nur die zwei Gulasch-Gerichte und der Hinweis auf „KI prüft“, „Steuererklärung abgeben“ → oben ehrlich nichts.
//      Darunter eingeklappt „Weniger passend · n“ in Rangfolge bis 12 (Karottenkuchen bei „Kuchen mit Obst“, Frucht-Shake und Couscous bei Gulasch).
//  2 · Sinn-Suche nach einer Unterbrechung: Modul 03 ist gestellt. Die erste Ladung hängt; nach Verstecken und Wieder-Zeigen der Seite wird sie
//      verworfen, Modul 03 frisch geladen, und der zweite Versuch gelingt. Ein Fehlerfall zeigt „Erneut versuchen“, der Knopf bringt Treffer.
//      Der Wächter (Frist ohne Fortschritt, hier über globalThis.__semFrist verkürzt) beendet eine hängende Ladung auch ohne Sichtbarkeitswechsel.
//  3 · Vollbild am Handy (360 × 740): „nur das Rezept“ nimmt Kopfleiste und fliegende Leiste weg, das Bild beginnt oben, der Knopf bleibt erreichbar;
//      derselbe Knopf, Esc und die Zurück-Geste holen alles zurück.
// Aufruf: node tests/smoke_neu_sinn_vollbild.mjs   (NUR=1,2,3; am Gerät NICHT gemessen; das echte Modell läuft hier nicht im Browser)
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { readFileSync } from 'node:fs'; import { extname, join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd(), NUR = (process.env.NUR || '1,2,3').split(',');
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
  var init = function () { ${art === 'gut' ? 'return Promise.resolve();' : art === 'fehler' ? 'return Promise.reject(new Error("gestellt"));' : 'return new Promise(function () {});'} };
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

try {
  if (NUR.includes('1')) {
    console.log('1 · Bedeutungssuche mit Schwelle (gemessene Kosinusse des echten Modells)');
    const p = await seite();
    await frage(p, 'Irgendwas mit Kaffee'); await warteAuf(p, () => /nach Bedeutung|nichts gefunden/.test(document.getElementById('sinn-status')?.textContent || ''));
    let t = await treffer(p);
    ok(t.length === 2 && t.some((x) => x.startsWith('Melya')) && t.some((x) => x.startsWith('Heißer Ingwer')), '„Irgendwas mit Kaffee“: zwei Treffer (Ingwer-Trunk und Melya) statt zwölf', JSON.stringify(t));
    ok(/2 nach Bedeutung · 10 weniger passend/.test(await status(p)), 'die Statuszeile nennt beides: 2 nach Bedeutung · 10 weniger passend', await status(p));
    let w = await weniger(p);
    ok(w.offen === false && w.namen.length === 10, 'darunter eingeklappt „Weniger passend · 10“', JSON.stringify(w));
    ok(/Weniger passend · 10/.test(w.titel), 'die Zeile heißt „Weniger passend · 10“', w.titel);
    ok(w.namen[0]?.startsWith('Frucht-Shake') && !w.namen.some((x) => x.startsWith('Melya')), 'unten in Rangfolge, ohne die Treffer von oben', JSON.stringify(w.namen));
    ok(!(await p.locator('#sinn-passt').count()), 'keine „passt zu“-Frage: kein Hinweis auf „KI prüft“');
    await frage(p, 'passendes Getränk zu Gulasch'); await warteAuf(p, () => document.querySelectorAll('#sinn-treffer .karte').length > 0 && !document.getElementById('sinn-treffer').textContent.includes('Melya'));
    t = await treffer(p);
    ok(t.length && t.every((x) => /Gulasch/.test(x)), '„passendes Getränk zu Gulasch“: höchstens die Gulasch-Gerichte', JSON.stringify(t));
    w = await weniger(p);
    ok(!t.some((x) => /Frucht-Shake|Couscous/.test(x)) && w.namen.some((x) => x.startsWith('Frucht-Shake')) && w.namen.some((x) => x.startsWith('Couscous')), 'Frucht-Shake und Couscous stehen nicht oben, aber eingeklappt darunter', JSON.stringify({ t, w: w.namen }));
    ok(await p.locator('#sinn-passt').isVisible(), 'unter den Treffern steht der Hinweis, dass „KI prüft“ so etwas beurteilen kann', await p.evaluate(() => document.getElementById('sinn-passt')?.textContent || 'fehlt'));
    await frage(p, 'Steuererklärung abgeben'); await warteAuf(p, () => /Auch nach Bedeutung nichts gefunden/.test(document.getElementById('sinn-status')?.textContent || ''));   /* nicht nur „nichts gefunden“: das steht schon in „Nach Wort nichts gefunden · 2 …“ */
    ok((await treffer(p)).length === 0 && /Auch nach Bedeutung nichts gefunden/.test(await status(p)), '„Steuererklärung abgeben“: ehrlich nichts', JSON.stringify({ st: await status(p), t: await treffer(p), wort: await p.evaluate(() => document.querySelectorAll('main .gitter:not(#sinn-treffer) .karte').length), aufrufe: await p.evaluate(() => window.__aufrufe) }));
    w = await weniger(p);
    ok(w.namen.length === 12 && /Auch nach Bedeutung nichts gefunden · 12 weniger passend/.test(await status(p)), 'Fremdes: oben nichts, unten trotzdem die Rangfolge (12, eingeklappt)', JSON.stringify({ st: await status(p), w }));
    await frage(p, 'Kuchen mit Obst'); await warteAuf(p, () => /6 nach Bedeutung · 6 weniger passend/.test(document.getElementById('sinn-status')?.textContent || ''));
    if (await p.locator('#sinn-weniger summary').count()) await p.click('#sinn-weniger summary'); w = await weniger(p);
    const karotte = await p.evaluate(() => { const k = [...document.querySelectorAll('#sinn-weniger .karte')].find((e) => /Karottenkuchen/.test(e.textContent)); return k ? k.getBoundingClientRect().height > 0 : false; });
    ok(w.offen && karotte, '„Kuchen mit Obst“: Saftiger Karottenkuchen steht im aufgeklappten Teil und ist zu sehen', JSON.stringify({ t: await treffer(p), w }));
    ok(!p.fehler.length, 'keine Fehler auf der Seite', p.fehler.join(' | '));
    await p.context().close();
  }
  if (NUR.includes('2')) {
    console.log('2 · Sinn-Suche nach einer Unterbrechung');
    /* A · erste Ladung hängt; Seite verstecken und wieder zeigen → verworfen, frisch geladen, Treffer */
    let p = await seite({ folge: ['haengt', 'gut'] });
    await frage(p, 'Irgendwas mit Kaffee'); await warte(1500);
    ok((await treffer(p)).length === 0 && (await p.evaluate(() => window.__lad)).join() === 'haengt', 'Selbst-Riegel: die erste Ladung hängt, noch keine Treffer', JSON.stringify(await p.evaluate(() => window.__lad)));
    const sicht = (z) => p.evaluate((z) => { Object.defineProperty(document, 'visibilityState', { value: z, configurable: true }); Object.defineProperty(document, 'hidden', { value: z === 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, z);
    await sicht('hidden'); await warte(300); await sicht('visible');
    const da = await warteAuf(p, () => document.querySelectorAll('#sinn-treffer .karte').length === 2, 12000);
    ok(da, 'nach dem Wieder-Zeigen wird die hängende Ladung verworfen, und der zweite Versuch bringt die Treffer', JSON.stringify({ lad: await p.evaluate(() => window.__lad), status: await status(p) }));
    ok((await p.evaluate(() => window.__lad)).length === 2, 'Modul 03 wurde dafür genau einmal frisch geladen', JSON.stringify(await p.evaluate(() => window.__lad)));
    await p.context().close();
    /* B · Wächter: hängt, ohne Sichtbarkeitswechsel → nach der Frist verworfen, zweiter Versuch gelingt */
    p = await seite({ folge: ['haengt', 'gut'], frist: 1500 });
    await frage(p, 'Irgendwas mit Kaffee');
    ok(await warteAuf(p, () => document.querySelectorAll('#sinn-treffer .karte').length === 2, 10000), 'der Wächter beendet eine hängende Ladung nach der Frist ohne Fortschritt, der zweite Versuch gelingt', JSON.stringify({ lad: await p.evaluate(() => window.__lad), status: await status(p) }));
    await p.context().close();
    /* C · Fehlerfall: Ladung scheitert → „Erneut versuchen“, der Knopf bringt Treffer */
    p = await seite({ folge: ['fehler', 'gut'] });
    await frage(p, 'Irgendwas mit Kaffee');
    const knopf = await warteAuf(p, () => !!document.querySelector('#sinn-status [data-a="sinn-erneut"]'), 8000);
    ok(knopf, 'nach einem Fehler steht in der Statuszeile „Erneut versuchen“', await status(p));
    if (knopf) { await p.click('#sinn-status [data-a="sinn-erneut"]');
      ok(await warteAuf(p, () => document.querySelectorAll('#sinn-treffer .karte').length === 2, 8000), '„Erneut versuchen“ bringt die Treffer', JSON.stringify({ lad: await p.evaluate(() => window.__lad), status: await status(p) })); }
    /* D · eingeschaltet ohne Frage (wie Klaus über ✦): die Meldung bietet „Erneut versuchen“ */
    await p.context().close();
    p = await seite({ folge: ['fehler', 'gut'], sinn: false });
    await p.evaluate(`${DB}((z) => ({ ...z, einstellungen: { ...z.einstellungen, sinn: false } }))`);
    await p.click('[data-a="sinn"]'); await warte(300);
    const ja = p.locator('.fenster .knopf.akz, .fenster [data-a="ja"]').first(); if (await ja.count()) await ja.click(); await warte(1500);
    const meld = await p.evaluate(() => document.getElementById('toast')?.textContent || '');
    ok(/nicht laden/.test(meld) && await p.locator('#toast [data-a="toast-tun"]').count() === 1, 'eingeschaltet ohne Frage: die Meldung „ließ sich nicht laden“ bietet „Erneut versuchen“', meld);
    if (await p.locator('#toast [data-a="toast-tun"]').count()) { await p.click('#toast [data-a="toast-tun"]'); await warte(1500);
      ok(/bereit/.test(await p.evaluate(() => document.getElementById('toast')?.textContent || '')), '„Erneut versuchen“: Sinn-Suche bereit', await p.evaluate(() => document.getElementById('toast')?.textContent || '')); }
    await p.context().close();
  }
  if (NUR.includes('3')) {
    console.log('3 · Vollbild am Handy (360 × 740)');
    const p = await seite({ breite: 360, hoehe: 740, sinn: false });
    await p.locator('.karte').first().click(); await p.waitForSelector('.rezept-held .held-voll', { timeout: 8000 }); await warte(300);
    const lage = () => p.evaluate(() => { const sicht = (e) => !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 0; const h = document.querySelector('.rezept-held'), k = document.querySelector('.rezept-held .held-voll'), kr = k?.getBoundingClientRect();
      return { kopf: sicht(document.getElementById('kopf')), leiste: sicht(document.getElementById('leiste')), heldOben: Math.round(h.getBoundingClientRect().top + scrollY), knopf: !!kr && document.elementFromPoint(kr.left + kr.width / 2, kr.top + kr.height / 2)?.closest('.held-voll') === k, ansicht: document.body.dataset.ansicht }; });
    const vor = await lage(); ok(vor.kopf && vor.leiste && vor.ansicht === 'rezept', 'Selbst-Riegel: Rezept offen, Kopfleiste und Griff sind da', JSON.stringify(vor));
    await p.click('.rezept-held .held-voll'); await warte(400); let an = await lage();
    ok(!an.kopf && !an.leiste, 'Vollbild an: Kopfleiste und fliegende Leiste sind weg', JSON.stringify(an));
    ok(an.heldOben <= 1, 'das Bild beginnt ganz oben', String(an.heldOben));
    ok(an.knopf, 'der Knopf ⛶ ist erreichbar (obenauf)');
    await p.click('.rezept-held .held-voll'); await warte(400); let aus = await lage();
    ok(aus.kopf && aus.leiste && aus.ansicht === 'rezept', 'derselbe Knopf: alles wieder da, das Rezept bleibt offen', JSON.stringify(aus));
    await p.click('.rezept-held .held-voll'); await warte(400); await p.goBack(); await warte(500); aus = await lage();
    ok(aus.kopf && aus.leiste && aus.ansicht === 'rezept', 'die Zurück-Geste holt alles zurück und bleibt beim Rezept', JSON.stringify(aus));
    await p.click('.rezept-held .held-voll'); await warte(400); await p.keyboard.press('Escape'); await warte(500); aus = await lage();
    ok(aus.kopf && aus.leiste && aus.ansicht === 'rezept', 'Esc holt alles zurück', JSON.stringify(aus));
    await p.goBack(); await warte(500);
    ok(await p.evaluate(() => document.body.dataset.ansicht) !== 'rezept', 'danach führt Zurück wie gewohnt aus dem Rezept (kein verwaister Schritt im Verlauf)', await p.evaluate(() => document.body.dataset.ansicht));
    ok(!p.fehler.length, 'keine Fehler auf der Seite', p.fehler.join(' | '));
    await p.context().close();
    /* am breiten Schirm unverändert */
    const b = await seite({ breite: 1280, hoehe: 800, sinn: false });
    await b.click('.md-detail .held-voll'); await warte(400);
    ok(await b.evaluate(() => document.body.classList.contains('nur') && !document.body.classList.contains('nur-schmal')), 'am breiten Schirm bleibt es wie heute (body.nur)');
    await b.context().close();
  }
  console.log('');
} catch (e) { rot++; console.log('  ✗ ROT: Absturz — ' + (e?.message || e)); }
await schluss();
