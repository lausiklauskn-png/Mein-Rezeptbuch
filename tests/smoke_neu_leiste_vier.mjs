// Probe im echten Browser (Klaus 22.12.2026, Tab S6 quer, 0.38.1) – drei Befunde, ein Paket:
//  1 · „die Stückzahlen sollen in der Mitte sein“: die Ziffern in den Zahl-Pillen der Navi (Seitenleiste breit und eingeklappt, fliegende Leiste
//      seitlich und unten) haben oben und unten gleich viel Luft (±1 px), auch wenn die Schrift um 30 % wächst (Androids Schriftgröße, textZoom).
//      Gemessen an der TINTE: Bildschirmfoto der Pille, Zeilen mit Farbabstand zum Pillengrund (createImageBitmap/OffscreenCanvas im Browser).
//  2 · Rezeptkopf bei schmaler Detail-Spalte (Foto: Leiste bis zur Mitte gezogen, Name „Tobiko Sushi mit Ebi Tempura“ Wort für Wort über dem Bild):
//      die Spalte behält ihre Mindestbreite, der Name liegt nie über dem sichtbaren Bild (nur im auslaufenden Rand, und schmal gar nicht), kein
//      kurzes Wort wird getrennt, die Knöpfe Kochen/Einkaufen/Planen/Rechner brechen nicht einzeln um. 1280 × 800 und 2000 × 1200,
//      Leiste 204 px / halbe Breite / eingeklappt, Schrift der App 100/120/140 %.
//  3 · Seitenleiste links, rechts, OBEN, UNTEN: Langdruck mit dem Finger (CDP) und Ziehen mit der Maus am Griff ✥, vier Ablageziele, nach dem
//      Neuladen bleibt sie; ein Tipp auf ✥ wählt die Lage (Vorleser); oben/unten eine Zeile, nichts läuft quer (1000/1280/2000), Bibliothek und
//      Drucken öffnen ganz sichtbar, der Inhalt wird nicht verdeckt. Schmales Fenster (Handy, Tablet-Teilansicht 600–900 px): die fliegende Leiste.
//  4 · Nachtrag Klaus 22.12.2026, Handy und Tablet-Teilansicht: ein Wisch vom Rand herein (schmaler Streifen nahe dem Griff) öffnet die fliegende
//      Leiste ohne Tipp; ein Strich über den Griff öffnet seit dem Familienakte-Griff NICHT mehr (er zieht ihn, siehe tests/smoke_neu_griff.mjs). Senkrechtes Scrollen daneben und am Rand öffnet nicht, das Wischen
//      zwischen den Bildschirmen geht in der Mitte weiter, Tippen öffnet weiter, der Langdruck verschiebt weiter. Echte Berührungen über CDP.
// Aufruf: node tests/smoke_neu_leiste_vier.mjs   (NUR=1,2,3,4 für einzelne Teile; am Gerät NICHT gemessen)
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd(), NUR = (process.env.NUR || '1,2,3,4').split(',');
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
const neuLaden = async (p) => { await p.reload(); await p.waitForSelector('#suchfeld', { timeout: 30000 }); await warte(600); };
/** einst: Einstellungen, die vor dem (zweiten) Laden gesetzt werden; name: das gezeigte Rezept bekommt diesen Namen. */
async function seite({ breite = 1280, hoehe = 800, finger = false, dpr = 1, einst = null, name = null } = {}) {
  const k = await browser.newContext({ locale: 'de-DE', viewport: { width: breite, height: hoehe }, serviceWorkers: 'block', hasTouch: finger, deviceScaleFactor: dpr });
  const p = await k.newPage(); p.fehler = []; p.on('pageerror', (e) => p.fehler.push(e.message));
  await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await p.goto(ORT); await p.waitForSelector('#suchfeld', { timeout: 30000 }); await warte(600);
  if (einst || name) { await lies(p);
    const uid = name ? await p.evaluate(() => { const h = document.querySelector('.md-detail h1')?.textContent; return h; }) : null;
    await p.evaluate(`${DB}((z) => ({ ...z, einstellungen: { ...z.einstellungen, ...${JSON.stringify(einst || {})} }, zustand: ${name ? `{ ...z.zustand, rezepte: z.zustand.rezepte.map((r) => (r.name === ${JSON.stringify(uid)} ? { ...r, name: ${JSON.stringify(name)} } : r)) }` : 'z.zustand'} }))`);
    await neuLaden(p); }
  return p;
}
const quer = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);

/* ---------- Tinte einer Pille ---------- */
async function tinte(p, el, dpr) {
  await el.evaluate((e) => { e.style.boxShadow = `0 0 0 40px ${getComputedStyle(e).backgroundColor}`; });   /* die runden Enden mit Pillengrund umgeben */
  const b = await el.boundingBox(); if (!b) return null;
  const png = await p.screenshot({ clip: { x: b.x, y: b.y, width: b.width, height: b.height }, animations: 'disabled' });
  await el.evaluate((e) => { e.style.boxShadow = ''; });
  return p.evaluate(async ({ s, dpr }) => {
    const bild = await createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob());
    const c = new OffscreenCanvas(bild.width, bild.height), x = c.getContext('2d'); x.drawImage(bild, 0, 0);
    const d = x.getImageData(0, 0, bild.width, bild.height).data, W = bild.width, H = bild.height;
    const px = (i, j) => { const o = (j * W + i) * 4; return [d[o], d[o + 1], d[o + 2]]; };
    const zaehl = new Map(); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = px(i, j).join(','); zaehl.set(k, (zaehl.get(k) || 0) + 1); }
    const bg = [...zaehl.entries()].sort((a, c) => c[1] - a[1])[0][0].split(',').map(Number);   /* der Pillengrund: die häufigste Farbe */
    const ab = (a) => Math.abs(a[0] - bg[0]) + Math.abs(a[1] - bg[1]) + Math.abs(a[2] - bg[2]);
    const innen = []; for (let i = 0; i < W; i++) if (ab(px(i, 0)) < 40 && ab(px(i, H - 1)) < 40) innen.push(i);   /* nur Spalten mit Pillengrund oben und unten: nichts von außerhalb */
    const ink = []; for (let j = 0; j < H; j++) { let m = 0; for (const i of innen) m = Math.max(m, ab(px(i, j))); if (m > 120) ink.push(j); }
    if (!ink.length || innen.length < W / 3) return { leer: true, W, H, innen: innen.length };
    return { oben: +(ink[0] / dpr).toFixed(2), unten: +((H - 1 - ink[ink.length - 1]) / dpr).toFixed(2), h: +(H / dpr).toFixed(1) };
  }, { s: png.toString('base64'), dpr });
}
const SCHRIFT13 = () => { for (const e of document.querySelectorAll('.zahl')) { if (!e.dataset.fs0) e.dataset.fs0 = getComputedStyle(e).fontSize; e.style.fontSize = parseFloat(e.dataset.fs0) * 1.3 + 'px'; } };

try {
  if (NUR.includes('1')) {
    console.log('1 · Zahl-Pillen: Ziffer in der Mitte (Tinte oben = unten ±1 px), auch bei Schrift ×1,3');
    const lagen = [
      ['Seitenleiste breit', { breite: 1280 }, '#kopf .zahl', null],
      ['Seitenleiste eingeklappt', { breite: 1280, einst: { railZu: true } }, '#kopf .zahl', null],
      ['fliegende Leiste (Tablet-Teilansicht 800 px)', { breite: 800, hoehe: 900 }, '#leiste .zahl', async (p) => { await p.click('#leiste .fl-griff'); await warte(300); }],
      ['fliegende Leiste unten (Handy 412 px)', { breite: 412, hoehe: 900, einst: { leiste: { seite: 'u', pos: 50 } } }, '#leiste .zahl', async (p) => { await p.click('#leiste .fl-griff'); await warte(300); }],
      ['Leiste oben (Zeile)', { breite: 1280, einst: { railSeite: 'o' } }, '#kopf .zahl', null],
      ['Leiste unten eingeklappt (Zeile)', { breite: 1280, einst: { railSeite: 'u', railZu: true } }, '#kopf .zahl', null],
    ];
    for (const [name, opt, sel, vor] of lagen) {
      const p = await seite({ ...opt, dpr: 2 }); if (vor) await vor(p);
      for (const f of [1, 1.3]) {
        if (f > 1) await p.evaluate(SCHRIFT13); await warte(150);
        const els = await p.$$(sel); ok(els.length > 0, `${name} ×${f}: Selbst-Riegel – es gibt eine Zahl-Pille`);
        for (const el of els) { const t = await tinte(p, el, 2), z = (await el.textContent()).trim();
          ok(t && !t.leer && Math.abs(t.oben - t.unten) <= 1 && t.oben >= 1 && t.unten >= 1, `${name} ×${f}: „${z}“ mittig, nichts abgeschnitten`, JSON.stringify(t));
          /* die Pille steht in ihrem Knopf (eingeklappte Spalte: in der Leiste; dort steht sie neben dem Symbol) – nicht über dem Nachbarn, nicht abgeschnitten */
          const lage = await el.evaluate((e) => { const b = e.getBoundingClientRect(), zuSpalte = !!e.closest('.kopf.zu') && ['l', 'r'].includes(document.body.dataset.rail), rahmen = (zuSpalte ? e.closest('#kopf') : e.closest('button')).getBoundingClientRect();
            return { zuSpalte, drin: b.left >= rahmen.left - 0.5 && b.right <= rahmen.right + 0.5 && b.top >= rahmen.top - 0.5 && b.bottom <= rahmen.bottom + 0.5, b: [b.left, b.right, b.top, b.bottom].map(Math.round), r: [rahmen.left, rahmen.right, rahmen.top, rahmen.bottom].map(Math.round) }; });
          ok(lage.drin, `${name} ×${f}: „${z}“ steht ganz in ${lage.zuSpalte ? 'der Leiste' : 'ihrem Knopf'}`, JSON.stringify(lage)); }
      }
      await p.context().close();
    }
  }

  if (NUR.includes('2')) {
    console.log('2 · Rezeptkopf bei schmaler Detail-Spalte (Titel nie über dem sichtbaren Bild, kein Wort getrennt)');
    const NAME = 'Tobiko Sushi mit Ebi Tempura';
    for (const [bw, bh] of [[1280, 800], [2000, 1200]]) for (const leiste of ['204', 'halb', 'zu']) for (const schrift of [100, 120, 140]) {
      const einst = { schrift, railZu: leiste === 'zu', railBreite: leiste === 'halb' ? Math.round(bw / 2) : 204 };
      const p = await seite({ breite: bw, hoehe: bh, einst, name: NAME });
      await p.waitForSelector('.md-detail .rezept-held>img', { timeout: 5000 }).catch(() => {});
      await p.evaluate(() => new Promise((g) => { const i = document.querySelector('.md-detail .rezept-held>img'); if (!i || i.complete) g(); else { i.onload = g; i.onerror = g; setTimeout(g, 3000); } }));
      await warte(250);
      const m = await p.evaluate(() => {
        const z = +getComputedStyle(document.documentElement).getPropertyValue('--z') || 1, d = document.querySelector('.md-detail'), h = d?.querySelector('.rezept-held h1'), img = d?.querySelector('.rezept-held>img');
        if (!h) return null; const hr = h.getBoundingClientRect(), ir = img?.getBoundingClientRect(), dr = d.getBoundingClientRect();
        /* jedes Wort: liegt es auf mehr als einer Zeile, ist es getrennt */
        const getrennt = []; const tn = h.firstChild; let pos = 0;
        for (const w of h.textContent.split(' ')) { const r = document.createRange(); r.setStart(tn, pos); r.setEnd(tn, pos + w.length); const tops = new Set([...r.getClientRects()].map((q) => Math.round(q.top))); if (tops.size > 1) getrennt.push(w); pos += w.length + 1; }
        const zeilen = new Set([...(() => { const r = document.createRange(); r.selectNodeContents(h); return r.getClientRects(); })()].map((q) => Math.round(q.top))).size;
        const syms = [...d.querySelectorAll('.rz-aktion>*')].map((e) => e.getBoundingClientRect()); const reihen = new Set(syms.map((q) => Math.round(q.top / 6))).size;
        const symHoehe = Math.max(...syms.map((q) => q.height)), symMin = Math.min(...syms.map((q) => q.height));
        return { z, spalte: Math.round(dr.width), titel: { top: Math.round(hr.top), unten: Math.round(hr.bottom) }, bild: ir ? { top: Math.round(ir.top), unten: Math.round(ir.bottom), h: Math.round(ir.height) } : null, getrennt, zeilen, reihen, symHoehe: Math.round(symHoehe), symMin: Math.round(symMin), fs: getComputedStyle(h).fontSize, quer: document.documentElement.scrollWidth - innerWidth };
      });
      const fall = `${bw}×${bh} Leiste ${leiste} Schrift ${schrift} %`;
      if (!m) { ok(false, `${fall}: Rezeptkopf da`); await p.context().close(); continue; }
      ok(!!m.bild && m.bild.h > 40, `${fall}: Selbst-Riegel – das Rezept hat ein Bild`, JSON.stringify(m.bild));
      ok(m.spalte >= Math.floor(420 * m.z) - 2, `${fall}: die Detail-Spalte behält ihre Mindestbreite (420 × Schrift)`, `${m.spalte} px`);
      const hinein = m.bild ? m.bild.unten - m.titel.top : 0, schmal = m.spalte / m.z < 560;
      ok(m.bild && (schmal ? hinein <= 1 : hinein <= Math.min(60 * m.z, m.bild.h * 0.25) + 1), `${fall}: der Name liegt nicht über dem sichtbaren Bild${schmal ? ' (schmal: gar nicht hinein)' : ' (nur im auslaufenden Rand)'}`, `ragt ${hinein} px in ${m.bild?.h} px Bild, Spalte ${m.spalte}`);
      ok(!m.getrennt.length && m.zeilen <= 3, `${fall}: kein Wort getrennt, höchstens 3 Zeilen`, JSON.stringify({ getrennt: m.getrennt, zeilen: m.zeilen, fs: m.fs }));
      ok(m.reihen <= 2 && m.symHoehe <= m.symMin * 1.4 + 2, `${fall}: Kochen/Einkaufen/Planen/Rechner höchstens in zwei Reihen, keiner einzeln umgebrochen`, JSON.stringify({ reihen: m.reihen, h: [m.symMin, m.symHoehe] }));
      ok(m.quer <= 0, `${fall}: nichts läuft quer`, String(m.quer));
      if (bw === 1280 && leiste === 'halb' && schrift === 100) {   /* einmal: den Namen in 10-px-Schritten schmaler setzen – kein Wort unter 10 Zeichen darf je getrennt werden */
        const tr = await p.evaluate(() => { const h = document.querySelector('.md-detail .rezept-held h1'), tn = h.firstChild, fund = [];
          h.style.width = '2000px'; h.style.flex = 'none'; let breitestes = 0, p0 = 0; for (const wort of h.textContent.split(' ')) { const r = document.createRange(); r.setStart(tn, p0); r.setEnd(tn, p0 + wort.length); breitestes = Math.max(breitestes, r.getBoundingClientRect().width); p0 += wort.length + 1; }
          for (let w = 400; w >= Math.ceil(breitestes) + 2; w -= 10) {   /* schmaler als das breiteste Wort muss jedes umbrechen: dort misst die Probe nichts */ h.style.width = w + 'px'; h.style.flex = 'none'; let pos = 0;
            for (const wort of h.textContent.split(' ')) { const r = document.createRange(); r.setStart(tn, pos); r.setEnd(tn, pos + wort.length); if (wort.length < 10 && new Set([...r.getClientRects()].map((q) => Math.round(q.top))).size > 1) fund.push(w + ':' + wort); pos += wort.length + 1; } }
          h.style.width = ''; h.style.flex = ''; return { fund, breitestes: Math.round(breitestes), lang: document.documentElement.lang, hy: getComputedStyle(h).hyphens }; });
        ok(tr.hy === 'auto' && !tr.fund.length, `${fall}: bei keiner Breite (400 px bis zum breitesten Wort) wird ein kurzes Wort getrennt`, JSON.stringify(tr));
      }
      await p.context().close();
    }
  }

  if (NUR.includes('3')) {
    console.log('3 · Seitenleiste links, rechts, oben, unten');
    /* A · Maus am Griff ✥ in alle vier Lagen, jede bleibt nach dem Neuladen */
    const p = await seite({ breite: 1280, hoehe: 800 });
    const ziel = { o: [640, 20], u: [640, 785], r: [1265, 400], l: [15, 400] };
    for (const sz of ['o', 'r', 'u', 'l']) {
      const g = await p.locator('#kopf .rail-griff').boundingBox(); await p.mouse.move(g.x + g.width / 2, g.y + g.height / 2); await p.mouse.down();
      await p.mouse.move(g.x + 30, g.y + 30, { steps: 3 }); const vier = await p.locator('.rail-ort').count(), zuerst = await p.evaluate(() => document.getElementById('rail-ziel')?.className || '');
      const vorher = await p.evaluate(() => document.body.dataset.rail);
      await p.mouse.move(ziel[sz][0], ziel[sz][1], { steps: 10 }); const an = await p.evaluate(() => document.getElementById('rail-ziel')?.className || '');
      await p.mouse.up(); await warte(350);
      ok(vier === 4, `Maus → ${sz}: beim Ziehen erscheinen vier Ablageziele`, String(vier));
      ok(zuerst.split(' ').includes(vorher), `Maus → ${sz}: kurz nach dem Griff ist zuerst die jetzige Seite markiert (der Griff liegt am Rand, er springt nicht gleich)`, `${vorher}: ${zuerst}`);
      ok(an.split(' ').includes(sz), `Maus → ${sz}: das Ziel unter dem Zeiger ist markiert`, an);
      ok(await p.evaluate(() => document.body.dataset.rail) === sz && await p.locator('.rail-ort').count() === 0, `Maus → ${sz}: losgelassen rastet sie ein, die Ziele sind weg`);
      for (let i = 0; i < 20 && (await lies(p))?.einstellungen?.railSeite !== sz; i++) await warte(150);   /* gespeichert wird gebündelt (150 ms) */
      await neuLaden(p);
      { const da = await p.evaluate(() => document.body.dataset.rail), gem = (await lies(p))?.einstellungen?.railSeite; ok(da === sz && gem === sz, `Maus → ${sz}: nach dem Neuladen bleibt sie`, `${da} · ${gem}`); }
    }
    /* von rechts oben entlang nach links: landet links, nicht oben (der Weg führt durch das obere Gebiet) */
    await p.evaluate(`${DB}((z) => ({ ...z, einstellungen: { ...z.einstellungen, railSeite: 'r' } }))`); await neuLaden(p);
    { const g = await p.locator('#kopf .rail-griff').boundingBox(); await p.mouse.move(g.x + g.width / 2, g.y + g.height / 2); await p.mouse.down();
      for (const x of [1100, 900, 640, 400, 15]) await p.mouse.move(x, g.y + 20, { steps: 4 }); await p.mouse.up(); await warte(350);
      ok(await p.evaluate(() => document.body.dataset.rail) === 'l', 'oben entlang von rechts nach links gezogen: landet links, nicht oben', await p.evaluate(() => document.body.dataset.rail)); }
    await p.context().close();

    /* B · Finger: Langdruck auf einen Bereich der Leiste (nicht auf ✥), dann ziehen (echte Berührungen über CDP) */
    const f = await seite({ breite: 1280, hoehe: 800, finger: true }); const cdp = await f.context().newCDPSession(f);
    for (const sz of ['u', 'o', 'r', 'l']) {
      const b = await f.evaluate(() => { const e = document.querySelector('#kopf .rail-n[data-zu="plan"]'); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: b.x, y: b.y }] }); await warte(650);
      const los = await f.evaluate(() => document.body.classList.contains('rail-zieht'));
      for (let i = 1; i <= 16; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: b.x + (ziel[sz][0] - b.x) * i / 16, y: b.y + (ziel[sz][1] - b.y) * i / 16 }] });
      await warte(60); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await warte(450);
      ok(los, `Finger → ${sz}: nach dem Langdruck löst sich die Leiste sichtbar`);
      ok(await f.evaluate(() => document.body.dataset.rail) === sz, `Finger → ${sz}: rastet dort ein`, await f.evaluate(() => document.body.dataset.rail));
      ok(await f.locator('.fenster').count() === 0 && ['start', 'rezept'].includes(await f.evaluate(() => document.body.dataset.ansicht || 'start')), `Finger → ${sz}: der Zug ist kein Tipp (kein Bereich gewechselt)`, await f.evaluate(() => document.body.dataset.ansicht));
    }
    /* ein kurzer Tipp zieht nicht */
    const pl = await f.evaluate(() => { const r = document.querySelector('#kopf .rail-n[data-zu="einkauf"]').getBoundingClientRect(); return { x: r.left + 20, y: r.top + r.height / 2 }; });
    await f.touchscreen.tap(pl.x, pl.y); await warte(400);
    ok(await f.evaluate(() => document.body.dataset.rail) === 'l' && !(await f.evaluate(() => document.body.classList.contains('rail-zieht'))), 'ein kurzer Tipp verschiebt nichts');
    await f.context().close();

    /* C · Tipp auf ✥: Auswahl mit vier Lagen (Vorleser) */
    const t = await seite({ breite: 1280, hoehe: 800 });
    await t.click('#kopf .rail-griff'); await warte(250);
    const wahl = await t.$$eval('.rail-wahl [data-a="rail-lage"]', (b) => b.map((x) => [x.dataset.l, x.getAttribute('aria-pressed'), x.textContent.trim()]));
    ok(wahl.length === 4 && wahl.find((w) => w[0] === 'l')?.[1] === 'true', 'ein Tipp auf ✥ zeigt die vier Lagen, die jetzige ist gedrückt', JSON.stringify(wahl));
    await t.click('.rail-wahl [data-l="u"]'); await warte(350);
    ok(await t.evaluate(() => document.body.dataset.rail) === 'u' && await t.locator('.fenster').count() === 0, '„Unten“ legt sie nach unten und schließt die Auswahl');
    await t.context().close();

    /* D · oben/unten: Gestalt, nichts verdeckt, kein Querlaufen, Menüs ganz sichtbar */
    for (const sz of ['o', 'u']) for (const bw of [1000, 1280, 2000]) for (const zu of [false, true]) {
      const q = await seite({ breite: bw, hoehe: 800, einst: { railSeite: sz, railZu: zu } }); const fall = `${sz === 'o' ? 'oben' : 'unten'} ${bw} px${zu ? ' eingeklappt' : ''}`;
      const g = await q.evaluate(() => { const k = document.getElementById('kopf').getBoundingClientRect(), md = document.querySelector('.md')?.getBoundingClientRect(), mi = document.querySelector('#kopf .rail-mitte');
        return { k: { top: k.top, bottom: k.bottom, h: k.height, w: k.width }, md: md && { top: md.top, bottom: md.bottom }, scrollt: mi ? getComputedStyle(mi).overflowX : '', breite: !!document.querySelector('#kopf .rail-breite'), namen: [...document.querySelectorAll('#kopf .rail-mitte .rail-n .t')].filter((e) => e.offsetWidth > 0).length, h: innerHeight }; });
      ok(g.k.w >= bw - 1 && g.k.h <= 70 && (sz === 'o' ? g.k.top <= 1 : g.k.bottom >= g.h - 1), `${fall}: eine Zeile über die volle Breite am ${sz === 'o' ? 'oberen' : 'unteren'} Rand`, JSON.stringify(g.k));
      ok(g.md && (sz === 'o' ? g.md.top >= g.k.bottom - 1 && g.md.bottom <= g.h + 1 : g.md.bottom <= g.k.top + 1 && g.md.top >= -1), `${fall}: Liste und Rezept liegen daneben, nichts verdeckt`, JSON.stringify(g.md));
      ok(g.scrollt === 'auto' && !g.breite, `${fall}: die Zeile scrollt in sich, keine Breiten-Ziehkante`);
      ok(zu ? g.namen === 0 : g.namen >= 5, `${fall}: ${zu ? 'nur Symbole' : 'Symbol und Name'}`, String(g.namen));
      ok(await quer(q) <= 0, `${fall}: nichts läuft quer`, String(await quer(q)));
      for (const [a, m] of [['bib-auf', '.bib-inhalt'], ['druck-auf', '.dr-inhalt']]) {
        await q.click(`#kopf [data-a="${a}"]`); await warte(400);
        const r = await q.evaluate((m) => { const e = document.querySelector('#kopf ' + m); if (!e) return null; const b = e.getBoundingClientRect(), k = document.getElementById('kopf').getBoundingClientRect(), kn = e.parentElement.querySelector('.bib-kopf, .dr-kopf').getBoundingClientRect();
          const mitte = document.elementFromPoint(b.left + b.width / 2, b.top + Math.min(20, b.height / 2));
          return { b: { l: b.left, r: b.right, t: b.top, u: b.bottom, h: b.height }, k: { t: k.top, u: k.bottom }, knopf: { l: kn.left, r: kn.right }, oben: !!mitte && e.contains(mitte), W: innerWidth, H: innerHeight }; }, m);
        ok(r && r.b.h > 30 && r.b.l >= 0 && r.b.r <= r.W && r.b.t >= 0 && r.b.u <= r.H && r.oben, `${fall}: ${a === 'bib-auf' ? 'Bibliothek' : 'Drucken'} öffnet ganz sichtbar und liegt obenauf`, JSON.stringify(r));
        ok(r && (sz === 'o' ? r.b.t >= r.k.u - 1 : r.b.u <= r.k.t + 1) && r.b.r >= r.knopf.l && r.b.l <= r.knopf.r, `${fall}: das Menü hängt ${sz === 'o' ? 'unter' : 'über'} seinem Knopf`, JSON.stringify(r));
        await q.mouse.click(Math.round(bw * 0.25), 400); await warte(300);
        ok(await q.locator(`#kopf ${m}`).count() === 0, `${fall}: ein Tipp daneben schließt das Menü`);
      }
      await q.context().close();
    }
    /* E · links/rechts unverändert: Breiten-Ziehkante da, Spalte */
    for (const sz of ['l', 'r']) { const q = await seite({ breite: 1280, hoehe: 800, einst: { railSeite: sz } });
      const g = await q.evaluate(() => ({ breite: !!document.querySelector('#kopf .rail-breite'), h: document.getElementById('kopf').getBoundingClientRect().height, H: innerHeight }));
      ok(g.breite && g.h >= g.H - 1, `${sz === 'l' ? 'links' : 'rechts'}: hohe Spalte mit Breiten-Ziehkante wie bisher`, JSON.stringify(g)); await q.context().close(); }

    /* F · schmales Fenster: die fliegende Leiste, keine gequetschte Seitenleiste – auch mit gemerkter Lage „oben“ */
    for (const [bw, bh] of [[412, 900], [600, 960], [800, 1000], [900, 1000], [999, 800]]) {
      const q = await seite({ breite: bw, hoehe: bh, finger: true, einst: { railSeite: 'o' } });
      const g = await q.evaluate(() => ({ rail: !!document.querySelector('#kopf .rail-mitte'), fl: (() => { const e = document.getElementById('leiste'); const s = getComputedStyle(e); return s.display !== 'none' && e.getBoundingClientRect().width > 0; })(), kopfH: Math.round(document.getElementById('kopf').getBoundingClientRect().height) }));
      ok(!g.rail && g.fl && g.kopfH < 80, `${bw} px: fliegende Leiste statt Seitenleiste (Handy / Tablet-Teilansicht)`, JSON.stringify(g));
      ok(await quer(q) <= 0, `${bw} px: nichts läuft quer`);
      await q.context().close();
    }
  }
  if (NUR.includes('4')) {
    console.log('4 · Fliegende Leiste: Drüberstreichen öffnet (Finger, CDP)');
    const auf = (p) => p.evaluate(() => !!document.querySelector('#leiste .fl-knoepfe'));
    const streich = async (cdp, von, bis, n = 8) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: von[0], y: von[1] }] });
      for (let i = 1; i <= n; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: von[0] + (bis[0] - von[0]) * i / n, y: von[1] + (bis[1] - von[1]) * i / n }] }); await warte(16); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await warte(350); };
    for (const [bw, bh, sz] of [[412, 900, 'r'], [800, 1000, 'r'], [412, 900, 'l'], [412, 900, 'u']]) {
      const fall = `${bw} px, Leiste ${sz}`, einst = { leiste: { seite: sz, pos: sz === 'u' ? 50 : 50 } };
      const p = await seite({ breite: bw, hoehe: bh, finger: true, einst }); const cdp = await p.context().newCDPSession(p);
      const griff = async () => p.evaluate(() => { const r = document.querySelector('#leiste .fl-griff').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; });
      const innen = (g, d) => (sz === 'l' ? [g.x + d, g.y] : sz === 'r' ? [g.x - d, g.y] : [g.x, g.y - d]);
      const zu = async () => { if (await auf(p)) { await p.click('#leiste [data-a="leiste-zu"]'); await warte(250); } };
      ok(!(await auf(p)), `${fall}: Selbst-Riegel – die Leiste ist anfangs zu`);
      /* A · Streichen über den Griff nach innen */
      let g = await griff(); await streich(cdp, [g.x, g.y], innen(g, 40));
      ok(!(await auf(p)), `${fall}: ein Strich nach innen über den Griff öffnet die Leiste NICHT (er zieht den Griff; benannt ersetzt 22.12.2026, Vorbild Familienakte)`);
      ok((await lies(p))?.einstellungen?.leiste?.seite === sz, `${fall}: das Streichen verschiebt die Leiste nicht`, JSON.stringify((await lies(p))?.einstellungen?.leiste));
      await zu();
      /* B · Wisch vom Rand herein, neben dem Griff (nicht auf ihm) */
      g = await griff(); const ansicht0 = await p.evaluate(() => document.body.dataset.ansicht || '');
      const rand = sz === 'l' ? [4, g.y + 70] : sz === 'r' ? [bw - 4, g.y + 70] : [g.x + 70, bh - 4];
      const randInnen = sz === 'l' ? [rand[0] + 90, rand[1]] : sz === 'r' ? [rand[0] - 90, rand[1]] : [rand[0], rand[1] - 90];
      await streich(cdp, rand, randInnen);
      ok(await auf(p), `${fall}: ein Wisch vom Rand herein öffnet die Leiste`);
      ok(await p.evaluate(() => document.body.dataset.ansicht || '') === ansicht0, `${fall}: der Wisch vom Rand wechselt nicht den Bildschirm`, await p.evaluate(() => document.body.dataset.ansicht));
      await zu();
      /* C · senkrecht scrollen daneben (Mitte) und den Rand entlang öffnet nicht */
      await streich(cdp, [bw / 2, bh * 0.7], [bw / 2, bh * 0.3]);
      ok(!(await auf(p)), `${fall}: senkrechtes Scrollen in der Mitte öffnet nicht`);
      const entlang = sz === 'u' ? [[g.x + 60, bh - 4], [g.x - 60, bh - 4]] : [[rand[0], g.y + 80], [rand[0], g.y - 80]];
      await streich(cdp, entlang[0], entlang[1]);
      ok(!(await auf(p)), `${fall}: am Rand ${sz === 'u' ? 'waagrecht' : 'senkrecht'} entlang streichen öffnet nicht`);
      /* D · Tippen öffnet weiter */
      await p.evaluate(() => { window.__log = []; for (const t of ['pointerdown', 'pointerup', 'click', 'pointercancel']) document.addEventListener(t, (e) => window.__log.push(t + ':' + (e.target.className?.baseVal ?? e.target.className ?? e.target.tagName)), true); });
      await warte(700); g = await griff(); await p.touchscreen.tap(g.x, g.y); await warte(300);   /* Abstand zur vorigen Berührung: gemessen kam mit 300 ms kein click an (pointerdown und pointerup schon), mit 700 ms in jedem Lauf */
      ok(await auf(p), `${fall}: ein Tipp auf den Griff öffnet weiter`, JSON.stringify({ g, oben: await p.evaluate(([x, y]) => document.elementFromPoint(x, y)?.outerHTML.slice(0, 120), [g.x, g.y]), log: await p.evaluate(() => window.__log), fenster: await p.locator('.fenster').count(), ansicht: await p.evaluate(() => document.body.dataset.ansicht) }));
      await zu();
      /* E · Langdruck verschiebt weiter */
      if (sz === 'r') { g = await griff(); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: g.x, y: g.y }] }); await warte(600);
        for (let i = 1; i <= 10; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: g.x - (g.x - 20) * i / 10, y: g.y }] }); await warte(16); }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await warte(400);
        ok(await p.evaluate(() => document.getElementById('leiste').classList.contains('l')) && !(await auf(p)), `${fall}: lange drücken und ziehen verschiebt die Leiste (nach links), ohne sie zu öffnen`); }
      /* F · das Wischen zwischen den Bildschirmen geht in der Mitte weiter */
      if (sz === 'r' && bw === 412) { const a0 = await p.evaluate(() => document.body.dataset.ansicht || 'start');
        await streich(cdp, [bw * 0.75, bh / 2], [bw * 0.2, bh / 2]);
        ok(await p.evaluate(() => document.body.dataset.ansicht || 'start') !== a0 && !(await auf(p)), 'ein Wisch in der Mitte wechselt weiter den Bildschirm und öffnet nicht die Leiste', `${a0} → ${await p.evaluate(() => document.body.dataset.ansicht)}`); }
      await p.context().close();
    }
  }
  console.log('');
} catch (e) { rot++; console.log('  ✗ ROT: Absturz — ' + (e?.message || e)); }
await schluss();
