// Probe im echten Browser (Klaus 22.12.2026, Handy, 0.39.0: „Die Leiste lässt sich nicht nach oben ziehen … Vorbild Familienakte … größer wird,
// wenn man mit der Maus oder mit dem Finger drauf geht“). Griff der fliegenden Leiste nach Meine Familienakte (app/fliegend.tsx):
//  1 · Ziehen am Griff (Finger, CDP) verschiebt ihn sofort am Rand, gemerkt, Andocken am Werksplatz, Tipp öffnet
//  2 · Maus nah / Finger darauf → ≈ 1,5×, danach zurück; Maus zieht ebenso
//  3 · Fangzone ≥ 44 px nur über Unbedienbarem; ein Knopf daneben bleibt tippbar; daneben scrollt die Seite, in der Zone nicht
//  4 · Leiste unten: waagrecht ziehen, kein Bildschirmwechsel; Langdruck legt sie an eine andere Seite
//  5 · breit, Seitenleiste eingeklappt: ✥ wächst über einen Ring, ohne zu verschieben
//  6 · kein Querlaufen
// Aufruf: node tests/smoke_neu_griff.mjs   (NUR=1,…; am Gerät NICHT gemessen)
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd(), NUR = (process.env.NUR || '1,2,3,4,5,6').split(',');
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
const griff = (p) => p.evaluate(() => { const e = document.querySelector('#leiste .fl-griff'); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, nah: e.dataset.nah || '', fasst: e.dataset.fasst || '' }; });
const auf = (p) => p.evaluate(() => !!document.querySelector('#leiste .fl-knoepfe'));
const zu = async (p) => { if (await auf(p)) { await p.click('#leiste [data-a="leiste-zu"]'); await warte(300); } };
const T = (cdp, type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
async function strich(cdp, von, bis, n = 10) { await T(cdp, 'touchStart', [{ x: von[0], y: von[1] }]); for (let i = 1; i <= n; i++) { await T(cdp, 'touchMove', [{ x: von[0] + (bis[0] - von[0]) * i / n, y: von[1] + (bis[1] - von[1]) * i / n }]); await warte(16); } await T(cdp, 'touchEnd', []); await warte(400); }
async function tipp(cdp, x, y) { await warte(700); await T(cdp, 'touchStart', [{ x, y }]); await warte(60); await T(cdp, 'touchEnd', []); await warte(400); }   /* Abstand zur vorigen Berührung: sonst kein click (gemessen) */

try {
  if (NUR.includes('1')) try {
    console.log('1 · Finger: Ziehen am Griff verschiebt ihn am Rand (412 und 800 px), gemerkt, Andocken, Tipp öffnet');
    for (const [bw, bh] of [[412, 900], [800, 1000]]) {
      const p = await seite({ breite: bw, hoehe: bh, finger: true }); const cdp = await p.context().newCDPSession(p); const fall = `${bw} px`;
      /* Die erste Berührung startet das Nachladen der Startbilder (bilderNachladenPlanen), und das speichert die Einstellungen mit. Vorher auslösen und abwarten,
         sonst misst „gemerkt“ ein fremdes Speichern (gemessen: unter Last grün ohne das eigene). */
      await p.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true }))); await warte(2500);
      let g = await griff(p); ok(!!g && !(await auf(p)), `${fall}: Selbst-Riegel – Griff da, Leiste zu`, JSON.stringify(g));
      /* zuerst nur drei kleine Schritte (30 px), gleich gemessen: der Griff wandert SOFORT mit, nicht erst nach dem Langdruck (450 ms) */
      const t0 = Date.now(); await T(cdp, 'touchStart', [{ x: g.x, y: g.y }]); for (let i = 1; i <= 3; i++) await T(cdp, 'touchMove', [{ x: g.x, y: g.y - i * 10 }]);
      const frueh = await griff(p), ms = Date.now() - t0, frei = await p.evaluate(() => document.getElementById('leiste').classList.contains('zieht'));
      ok(ms < 400 && !!frueh && frueh.y < g.y - 10 && !frei, `${fall}: der Griff wandert sofort mit (nach ${ms} ms schon ${frueh ? Math.round(g.y - frueh.y) : '–'} px, ohne Langdruck)`, JSON.stringify({ ms, frei, y: [g.y, frueh?.y], offen: await auf(p) }));
      for (let i = 4; i <= 16; i++) { await T(cdp, 'touchMove', [{ x: g.x, y: g.y - i * 10 }]); await warte(16); } await T(cdp, 'touchEnd', []); await warte(400);
      let g2 = await griff(p), e = (await lies(p))?.einstellungen?.leiste;
      ok(Math.abs(g2.y - (g.y - 160)) <= 8 && Math.abs(g2.x - g.x) <= 2, `${fall}: nach oben gezogen steht der Griff 160 px höher, am selben Rand`, `${Math.round(g.y)} → ${Math.round(g2.y)}`);
      ok(!(await auf(p)), `${fall}: das Ziehen öffnet die Leiste nicht`);
      for (let i = 0; i < 4 && Math.abs((e?.pos ?? 64) - 64) < 1; i++) { await warte(150); e = (await lies(p))?.einstellungen?.leiste; }   /* gespeichert wird gebündelt (150 ms); länger warten hieße, auf irgendein späteres Speichern zu warten */
      ok(e?.seite === 'r' && Math.abs(e.pos / 100 * bh - g2.y) <= 6, `${fall}: die Lage ist gemerkt (Seite r, neue Höhe)`, JSON.stringify(e));
      await neuLaden(p); const g3 = await griff(p);
      ok(Math.abs(g3.y - g2.y) <= 4, `${fall}: nach dem Neuladen steht der Griff an derselben Stelle`, `${Math.round(g2.y)} → ${Math.round(g3.y)}`);
      /* Andocken: zurück in die Nähe des Werksplatzes (64 %) */
      const werk = 0.64 * bh; await strich(cdp, [g3.x, g3.y], [g3.x, werk + 15]); await warte(300);
      e = (await lies(p))?.einstellungen?.leiste; const g4 = await griff(p);
      ok(e?.seite === 'r' && e.pos === 64 && Math.abs(g4.y - werk) <= 3, `${fall}: 15 px neben dem Werksplatz losgelassen → angedockt (genau 64 %)`, `${JSON.stringify(e)} · y ${Math.round(g4.y)} / ${Math.round(werk)}`);
      await tipp(cdp, g4.x, g4.y);
      ok(await auf(p), `${fall}: ein Tipp auf den Griff öffnet die Leiste`);
      await p.context().close();
    }
  } catch (e) { rot++; console.log('  ✗ ROT: Teil bricht ab — ' + (e?.message || e)   .split(String.fromCharCode(10))[0]); for (const c of browser.contexts()) await c.close().catch(() => {}); }
  if (NUR.includes('2')) try {
    console.log('2 · Nähe und Berührung vergrößern ≈ 1,5×, Loslassen verkleinert');
    const m = await seite({ breite: 800, hoehe: 1000 }); let g = await griff(m);
    await m.mouse.move(g.x - 30, g.y); await warte(300); let n = await griff(m);
    ok(n.nah === 'ja' && n.w >= g.w * 1.4 && n.h >= g.h * 1.4, 'Maus 30 px daneben: der Griff wird ≈ 1,5× so groß', `${g.w}×${g.h} → ${n.w}×${n.h}`);
    await m.mouse.move(g.x - 200, g.y); await warte(300); n = await griff(m);
    ok(!n.nah && Math.abs(n.w - g.w) < 0.5 && Math.abs(n.h - g.h) < 0.5, 'Maus weit weg: wieder klein', `${n.w}×${n.h}`);
    /* Maus zieht ebenso sofort (ab 6 px) */
    g = await griff(m); await m.mouse.move(g.x, g.y); await m.mouse.down(); for (let i = 1; i <= 8; i++) await m.mouse.move(g.x, g.y - i * 15); await m.mouse.up(); await warte(400);
    n = await griff(m); ok(Math.abs(n.y - (g.y - 120)) <= 8 && !(await auf(m)), 'Maus: Ziehen am Griff verschiebt ihn am Rand, ohne zu öffnen', `${Math.round(g.y)} → ${Math.round(n.y)}`);
    await m.context().close();
    const f = await seite({ breite: 412, hoehe: 900, finger: true }); const cdp = await f.context().newCDPSession(f); g = await griff(f);
    await T(cdp, 'touchStart', [{ x: g.x, y: g.y }]); await warte(250); n = await griff(f);
    ok(n.fasst === 'ja' && n.w >= g.w * 1.4 && n.h >= g.h * 1.4, 'ein Finger auf dem Griff: der Griff wird ≈ 1,5× so groß', `${g.w}×${g.h} → ${n.w}×${n.h}`);
    for (let i = 1; i <= 4; i++) { await T(cdp, 'touchMove', [{ x: g.x, y: g.y - i * 8 }]); await warte(16); }   /* ein kurzer Zug, damit der Tipp die Leiste nicht öffnet */
    await T(cdp, 'touchEnd', []); await warte(400); n = await griff(f);
    ok(!!n && !n.fasst && Math.abs(n.w - g.w) < 0.5, 'losgelassen: wieder klein', JSON.stringify(n));
    await f.context().close();
  } catch (e) { rot++; console.log('  ✗ ROT: Teil bricht ab — ' + (e?.message || e)   .split(String.fromCharCode(10))[0]); for (const c of browser.contexts()) await c.close().catch(() => {}); }
  if (NUR.includes('3')) try {
    console.log('3 · Fangzone: greift nur, wo darunter nichts Bedienbares liegt; daneben scrollt die Seite');
    const p = await seite({ breite: 412, hoehe: 900, finger: true }); const cdp = await p.context().newCDPSession(p); let g = await griff(p);
    await p.evaluate(({ y }) => { const d = document.createElement('div'); d.id = 'probe-frei'; d.style.cssText = 'position:fixed;right:0;top:0;bottom:0;width:70px;z-index:1;background:rgba(0,0,0,.02)'; document.body.appendChild(d);
      const b = document.createElement('button'); b.id = 'probe-knopf'; b.textContent = '·'; b.style.cssText = `position:fixed;right:15px;top:${y + 40}px;width:26px;height:26px;z-index:2`; window.__knopf = 0; b.addEventListener('click', () => { window.__knopf++; }); document.body.appendChild(b); }, { y: Math.round(g.y) });
    const fangX = g.x - 26;   /* 26 px neben der Griffmitte: außerhalb des 12-px-Griffs, innerhalb der 44-px-Zone */
    ok(await p.evaluate(([x, y]) => document.elementFromPoint(x, y)?.id, [fangX, g.y]) === 'probe-frei', 'Selbst-Riegel: unter der Fangzone liegt nichts Bedienbares');
    await strich(cdp, [fangX, g.y], [fangX, g.y - 120]);
    let n = await griff(p); ok(Math.abs(n.y - (g.y - 120)) <= 8 && !(await auf(p)), 'ein Zug in der Fangzone neben dem Griff verschiebt den Griff', `${Math.round(g.y)} → ${Math.round(n.y)}`);
    g = n; await tipp(cdp, g.x - 26, g.y);
    ok(await auf(p), 'ein Tipp in der Fangzone (ohne Bewegung) öffnet die Leiste');
    await zu(p);
    /* Knopf direkt neben dem Griff, innerhalb der Zone: der Tipp gehört dem Knopf */
    await p.evaluate(({ y }) => { const b = document.getElementById('probe-knopf'); b.style.top = (y - 13) + 'px'; }, { y: Math.round(g.y) });
    const kb = await p.evaluate(() => { const r = document.getElementById('probe-knopf').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await tipp(cdp, kb.x, kb.y);
    ok(await p.evaluate(() => window.__knopf) === 1 && !(await auf(p)), 'ein Knopf direkt neben dem Griff bleibt tippbar (die Zone greift dort nicht)', String(await p.evaluate(() => window.__knopf)));
    /* Seiten-Scrollen: daneben ja, in der Zone nein */
    await p.evaluate(() => { document.getElementById('probe-knopf').remove(); scrollTo(0, 0); });   /* die unbedienbare Fläche bleibt: über einer Karte (Knopf) greift die Zone zu Recht nicht */
    g = await griff(p); const y0 = await p.evaluate(() => scrollY);
    await strich(cdp, [g.x - 120, g.y + 40], [g.x - 120, g.y - 200]); await warte(300);
    const y1 = await p.evaluate(() => scrollY); ok(y1 > y0 + 50, 'ein senkrechter Strich neben der Zone scrollt die Seite', `${y0} → ${y1}`);
    const gv = await griff(p); ok(await p.evaluate(([x, y]) => document.elementFromPoint(x, y)?.id, [gv.x - 20, gv.y]) === 'probe-frei', 'Selbst-Riegel: unter dem zweiten Strich liegt nichts Bedienbares'); await strich(cdp, [gv.x - 20, gv.y], [gv.x - 20, gv.y - 150]); await warte(300);
    const y2 = await p.evaluate(() => scrollY), gn = await griff(p);
    ok(Math.abs(y2 - y1) <= 2 && gn.y < gv.y - 100, 'in der Zone scrollt der Finger die Seite nicht, er zieht den Griff', `scroll ${y1} → ${y2}, Griff ${Math.round(gv.y)} → ${Math.round(gn.y)}`);
    await p.context().close();
  } catch (e) { rot++; console.log('  ✗ ROT: Teil bricht ab — ' + (e?.message || e)   .split(String.fromCharCode(10))[0]); for (const c of browser.contexts()) await c.close().catch(() => {}); }
  if (NUR.includes('4')) try {
    console.log('4 · Leiste unten: Ziehen waagrecht, kein Bildschirmwechsel; Langdruck legt sie an eine andere Seite');
    const p = await seite({ breite: 412, hoehe: 900, finger: true, einst: { leiste: { seite: 'u', pos: 50 } } }); const cdp = await p.context().newCDPSession(p);
    const a0 = await p.evaluate(() => document.body.dataset.ansicht || 'start'); let g = await griff(p);
    await T(cdp, 'touchStart', [{ x: g.x, y: g.y }]); for (let i = 1; i <= 3; i++) await T(cdp, 'touchMove', [{ x: g.x - i * 10, y: g.y }]);
    const frueh = await griff(p); ok(!!frueh && frueh.x < g.x - 10 && Math.abs(frueh.y - g.y) <= 4, 'unten: der Griff wandert sofort waagrecht mit (senkrecht nur um das Wachsen beim Fassen, 12 → 18 px)', JSON.stringify({ x: [g.x, frueh?.x], y: [g.y, frueh?.y] }));
    for (let i = 4; i <= 12; i++) { await T(cdp, 'touchMove', [{ x: g.x - i * 10, y: g.y }]); await warte(16); } await T(cdp, 'touchEnd', []); await warte(400); let n = await griff(p);
    ok(Math.abs(n.x - (g.x - 120)) <= 8 && Math.abs(n.y - g.y) <= 2 && !(await auf(p)), 'unten: Ziehen verschiebt den Griff waagrecht am unteren Rand', `${Math.round(g.x)} → ${Math.round(n.x)}`);
    ok(await p.evaluate(() => document.body.dataset.ansicht || 'start') === a0, 'unten: das Ziehen wechselt nicht den Bildschirm');
    g = n; await warte(700); await T(cdp, 'touchStart', [{ x: g.x, y: g.y }]); await warte(600);
    for (let i = 1; i <= 10; i++) { await T(cdp, 'touchMove', [{ x: g.x + (395 - g.x) * i / 10, y: g.y - 400 * i / 10 }]); await warte(16); }
    await T(cdp, 'touchEnd', []); await warte(400);
    ok(await p.evaluate(() => document.getElementById('leiste').classList.contains('r')), 'lange halten und ziehen legt die Leiste an eine andere Seite (rechts)');
    await p.context().close();
  } catch (e) { rot++; console.log('  ✗ ROT: Teil bricht ab — ' + (e?.message || e)   .split(String.fromCharCode(10))[0]); for (const c of browser.contexts()) await c.close().catch(() => {}); }
  if (NUR.includes('5')) try {
    console.log('5 · Breit, Seitenleiste eingeklappt: der Griff ✥ wird bei Nähe und Berührung sichtbar größer, ohne zu verschieben');
    const p = await seite({ breite: 1280, hoehe: 800, einst: { railZu: true } });
    const mass = () => p.evaluate(() => { const e = document.querySelector('#kopf .rail-griff'), r = e.getBoundingClientRect(), a = getComputedStyle(e, '::after'); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, top: r.top, ring: parseFloat(a.top), nah: e.dataset.nah || '', fasst: e.dataset.fasst || '' }; });
    const v = await mass(); await p.mouse.move(v.x + 30, v.y + 25); await warte(300); const n = await mass();
    ok(n.nah === 'ja' && n.ring <= -6, 'Maus nah: der Ring um ✥ wird größer', JSON.stringify({ ring: n.ring, nah: n.nah }));
    ok(n.w === v.w && n.top === v.top, 'der Kasten von ✥ bleibt (nichts darunter verschiebt sich)', JSON.stringify({ v, n }));
    await p.mouse.move(700, 400); await warte(300); const w = await mass();
    ok(!w.nah && w.ring === 0, 'Maus weit weg: Ring wieder klein', String(w.ring));
    await p.mouse.move(v.x, v.y); await p.mouse.down(); await warte(200); const f = await mass(); await p.mouse.up(); await warte(300);
    ok(f.fasst === 'ja' && f.ring <= -6, 'gedrückt: der Ring ist groß', JSON.stringify({ ring: f.ring }));
    ok(!(await mass()).fasst, 'losgelassen: nicht mehr gefasst');
    await p.context().close();
  } catch (e) { rot++; console.log('  ✗ ROT: Teil bricht ab — ' + (e?.message || e)   .split(String.fromCharCode(10))[0]); for (const c of browser.contexts()) await c.close().catch(() => {}); }
  if (NUR.includes('6')) try {
    console.log('6 · Kein Querlaufen, keine Fehler');
    for (const bw of [360, 412, 800]) { const p = await seite({ breite: bw, hoehe: 900, finger: true }); ok(await quer(p) <= 0 && !p.fehler.length, `${bw} px: nichts läuft quer, keine Fehler`, p.fehler.join(' | ')); await p.context().close(); }
  } catch (e) { rot++; console.log('  ✗ ROT: Teil bricht ab — ' + (e?.message || e)   .split(String.fromCharCode(10))[0]); for (const c of browser.contexts()) await c.close().catch(() => {}); }
  console.log('');
} catch (e) { rot++; console.log('  ✗ ROT: Absturz — ' + (e?.message || e)); }
await schluss();
