// Probe im echten Browser (Klaus 22.12.2026, Tab S6 quer, APK 0.38.0): „wenn ich auf der linken Seite die Navi-Leiste scrollen will …
// scrollt die rechte Seite … ich kann nicht unten die Bibliothek mit den Büchern sehen.“
// Die Seitenleiste war genau so hoch wie der Schirm und hatte keinen eigenen Scroll: was unten überstand, war abgeschnitten,
// und das Rad (oder der Finger) ging an die Seite rechts. Geprüft wird bei einem niedrigen Fenster, mit aufgeklappter Bibliothek und „Drucken“:
//  A · die Leiste ist wirklich höher als der Schirm (sonst misst die Probe nichts – Selbst-Riegel),
//  B · das Rad über der Leiste scrollt die Leiste, nicht die Seite,
//  C · danach ist der letzte Eintrag („Farbe“) ganz zu sehen,
//  D · der Breiten-Griff bleibt über die volle Höhe und wandert beim Scrollen nicht mit,
//  E · eingeklappt: die Navi-Zahl neben dem Symbol wird vom Scroll-Kasten nicht abgeschnitten,
//  F · mit dem Finger (echte Berührungen über CDP) scrollt ebenfalls die Leiste,
//  G · am Ende der Leiste läuft das Rad nicht auf die Seite rechts über.
// Aufruf: node tests/smoke_neu_leiste_scroll.mjs   (am Gerät NICHT gemessen)
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd();
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, p)); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const ORT = `http://localhost:${srv.address().port}/neu/`;
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
const browser = await chromium.launch(); const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const schluss = async () => { await browser.close().catch(() => {}); srv.close(); console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0; };
process.on('unhandledRejection', async (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); await schluss(); });

async function seite({ breite = 1280, hoehe = 560, finger = false } = {}) {
  const k = await browser.newContext({ locale: 'de-DE', viewport: { width: breite, height: hoehe }, serviceWorkers: 'block', hasTouch: finger });
  const p = await k.newPage(); p.fehler = []; p.on('pageerror', (e) => p.fehler.push(e.message));
  await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await p.goto(ORT); await p.waitForSelector('#suchfeld', { timeout: 30000 }); await warte(600);
  return p;
}
/** Der Kasten, der in der Leiste scrollt: das erste Element in #kopf (oder #kopf selbst), dessen Inhalt höher ist und das scrollen darf. */
const KASTEN = `(() => { const k = document.getElementById('kopf'); const alle = [k, ...k.querySelectorAll('*')];
  return alle.find((e) => { const o = getComputedStyle(e).overflowY; return (o === 'auto' || o === 'scroll') && e.scrollHeight > e.clientHeight + 2; }) || null; })()`;
const aufklappen = async (p) => {
  for (const s of ['#kopf [data-a="bib-auf"]', '#kopf [data-a="druck-auf"]', '#kopf .dr-kopf']) {
    const b = await p.$(s); if (b && (await b.getAttribute('aria-expanded')) !== 'true') { await b.click(); await warte(250); }
  }
};

try {
  console.log('Seitenleiste scrollt selbst (1280 × 560, Bibliothek und Drucken aufgeklappt)');
  const p = await seite();
  await aufklappen(p);
  const vor = await p.evaluate(() => { const k = document.getElementById('kopf'); const f = k.querySelector('[data-a="farbe"]'); const r = f.getBoundingClientRect();
    return { kopfH: Math.round(k.getBoundingClientRect().height), farbeUnten: Math.round(r.bottom), hoehe: innerHeight, seiteKannScrollen: [document.documentElement, ...document.querySelectorAll('main *, .md-liste')].some((e) => e !== k && !k.contains(e) && e.scrollHeight > e.clientHeight + 50 && (e === document.documentElement || ['auto', 'scroll'].includes(getComputedStyle(e).overflowY))) }; });
  ok(vor.farbeUnten > vor.hoehe, 'A · Selbst-Riegel: der letzte Eintrag liegt anfangs unter dem Schirmrand (sonst misst die Probe nichts)', JSON.stringify(vor));
  ok(vor.seiteKannScrollen, 'A · Selbst-Riegel: auch die Seite rechts kann scrollen (sonst ist „scrollt die falsche Seite“ nicht zu sehen)');
  ok(vor.kopfH <= vor.hoehe + 1, 'A · die Leiste ist nicht höher als der Schirm (sie scrollt innen)', `${vor.kopfH} > ${vor.hoehe}`);

  const griffVor = await p.evaluate(() => { const g = document.querySelector('#kopf .rail-breite'); if (!g) return null; const r = g.getBoundingClientRect(); return { top: Math.round(r.top), h: Math.round(r.height) }; });
  const box = await p.evaluate(() => { const r = document.querySelector('#kopf [data-a="werkstatt"], #kopf [data-zu="werkstatt"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  const RECHTS = `(() => { const k = document.getElementById('kopf'); return [scrollY, ...[...document.querySelectorAll('body *')].filter((e) => !k.contains(e) && ['auto', 'scroll'].includes(getComputedStyle(e).overflowY)).map((e) => Math.round(e.scrollTop))].join(','); })()`;
  const scrollVor = await p.evaluate(RECHTS);
  await p.mouse.move(box.x, box.y);
  for (let i = 0; i < 8; i++) { await p.mouse.wheel(0, 120); await warte(60); }
  await warte(300);
  const nach = await p.evaluate(`(() => { const k = ${KASTEN}; const f = document.querySelector('#kopf [data-a="farbe"]').getBoundingClientRect();
    return { kasten: !!k, oben: k ? Math.round(k.scrollTop) : 0, farbeUnten: Math.round(f.bottom), farbeOben: Math.round(f.top), seite: ${RECHTS}, hoehe: innerHeight }; })()`);
  ok(nach.kasten, 'B · in der Leiste gibt es einen Kasten, der scrollen kann');
  ok(nach.oben > 0, 'B · das Rad über der Leiste scrollt die Leiste', `scrollTop ${nach.oben}`);
  ok(nach.seite === scrollVor, 'B · die Seite rechts bleibt dabei stehen', `${scrollVor} → ${nach.seite}`);
  ok(nach.farbeUnten <= nach.hoehe && nach.farbeOben >= 0, 'C · danach ist „Farbe“ (der letzte Eintrag) ganz zu sehen', JSON.stringify(nach));

  for (let i = 0; i < 12; i++) { await p.mouse.wheel(0, 200); await warte(40); }   /* weiter drehen, obwohl die Leiste unten ist */
  await warte(400);
  const amEnde = await p.evaluate(RECHTS);
  ok(amEnde === scrollVor, 'G · am Ende der Leiste läuft das Rad nicht auf die Seite rechts über', `${scrollVor} → ${amEnde}`);
  const griffNach = await p.evaluate(() => { const g = document.querySelector('#kopf .rail-breite'); if (!g) return null; const r = g.getBoundingClientRect(); return { top: Math.round(r.top), h: Math.round(r.height) }; });
  ok(griffVor && griffNach && griffNach.top === griffVor.top && griffNach.h === griffVor.h && griffNach.h >= vor.kopfH - 2, 'D · der Breiten-Griff reicht über die volle Höhe und wandert nicht mit', `${JSON.stringify(griffVor)} → ${JSON.stringify(griffNach)}`);

  console.log('Eingeklappt: die Zahl neben dem Symbol wird nicht abgeschnitten');
  await p.click('#kopf [data-a="rail"]'); await warte(400);
  const zahl = await p.evaluate(`(() => { const z = document.querySelector('#kopf .rail-n .zahl'); if (!z) return null; const r = z.getBoundingClientRect();
    let e = z.parentElement, clip = { left: -1e9, right: 1e9 };
    while (e && e.id !== 'kopf') { const o = getComputedStyle(e); if (o.overflowX !== 'visible' || o.overflowY !== 'visible') { const b = e.getBoundingClientRect(); clip = { left: Math.max(clip.left, b.left), right: Math.min(clip.right, b.right) }; } e = e.parentElement; }
    const k = document.getElementById('kopf').getBoundingClientRect();
    return { links: Math.round(r.left), rechts: Math.round(r.right), clipL: Math.round(clip.left), clipR: Math.round(clip.right), kopfR: Math.round(k.right) }; })()`);
  ok(!!zahl, 'E · eingeklappt steht eine Zahl an einem Navi-Eintrag');
  ok(zahl && zahl.rechts <= zahl.clipR + 0.5 && zahl.links >= zahl.clipL - 0.5, 'E · kein Scroll-Kasten schneidet die Zahl ab', JSON.stringify(zahl));
  await p.click('#kopf [data-a="rail"]'); await warte(300);
  ok(!p.fehler.length, 'keine Fehler auf der Seite', p.fehler.join(' | '));
  await p.context().close();

  console.log('Mit dem Finger (Tab quer, 1280 × 560)');
  const f = await seite({ finger: true });
  await aufklappen(f);
  const fb = await f.evaluate(() => { const r = document.querySelector('#kopf [data-zu="werkstatt"]').getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; });
  const RECHTS2 = `(() => { const k = document.getElementById('kopf'); return [scrollY, ...[...document.querySelectorAll('body *')].filter((e) => !k.contains(e) && ['auto', 'scroll'].includes(getComputedStyle(e).overflowY)).map((e) => Math.round(e.scrollTop))].join(','); })()`;
  const fSeite = await f.evaluate(RECHTS2);
  const cdp = await f.context().newCDPSession(f);
  /* echte Berührungen (synthesizeScrollGesture rollt im kopflosen Chromium gar nichts, auch nicht die Liste rechts) */
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: fb.x, y: fb.y }] });
  for (let i = 1; i <= 15; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: fb.x, y: fb.y - i * 20 }] }); await warte(16); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await warte(500);
  const fn = await f.evaluate(`(() => { const k = ${KASTEN}; return { oben: k ? Math.round(k.scrollTop) : 0, seite: ${RECHTS2} }; })()`);
  ok(fn.oben > 0, 'F · ein Wisch über der Leiste scrollt die Leiste', `scrollTop ${fn.oben}`);
  ok(fn.seite === fSeite, 'F · die Seite rechts bleibt dabei stehen', `${fSeite} → ${fn.seite}`);
  await f.context().close();

  console.log('In jeder Ansicht (Klaus: „auch in den anderen Ansichten scrollt die gesamte Fläche“) – Einkauf mit langer Liste');
  const v = await seite();
  await aufklappen(v);
  await v.click('#kopf [data-zu="einkauf"]'); await warte(500);
  for (let i = 1; i <= 40; i++) { await v.fill('#ek-feld', 'Posten ' + i); await v.press('#ek-feld', 'Enter'); await warte(30); }
  await warte(400);
  for (const zu of ['einkauf', 'start', 'baum', 'plan', 'werkstatt', 'kreativ']) {
    await v.click(`#kopf [data-zu="${zu}"]`); await warte(500);
    await v.evaluate(`(() => { const k = ${KASTEN}; if (k) k.scrollTop = 0; scrollTo(0, 0); })()`); await warte(100);
    const b = await v.evaluate(() => { const r = document.querySelector('#kopf [data-zu="werkstatt"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    const vor = await v.evaluate(RECHTS);
    await v.mouse.move(b.x, b.y);
    for (let i = 0; i < 16; i++) { await v.mouse.wheel(0, 160); await warte(40); }   /* bis ans Ende der Leiste und darüber hinaus */
    await warte(400);
    const n = await v.evaluate(`(() => { const k = ${KASTEN}; return { oben: k ? Math.round(k.scrollTop) : 0, rechts: ${RECHTS} }; })()`);
    ok(n.oben > 0 && n.rechts === vor, `H · Ansicht „${zu}“: das Rad scrollt nur die Leiste, rechts bleibt alles stehen`, `Leiste ${n.oben}, rechts ${vor} → ${n.rechts}`);
  }
  ok(!v.fehler.length, 'keine Fehler auf der Seite', v.fehler.join(' | '));
  await v.context().close();
} catch (e) { rot++; console.log('  ✗ ROT: Absturz — ' + e.message); }
await schluss();
