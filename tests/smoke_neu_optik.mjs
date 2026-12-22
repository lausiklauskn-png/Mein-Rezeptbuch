// Probe im echten Browser für Klaus' Befunde vom 08.12.2026 (Paket E): Logo im Kopf größer bei gleicher Kopfhöhe, „＋ Rezept“ in der Seitenleiste,
// vegan/laktosefrei/glutenfrei sehen aus „aus“ aus, Zahlen in der Navi (Rezepte, Ordner, Notizbuch) wie im alten Rezeptbuch, ein × im Notizbuch.
// Aufruf: node tests/smoke_neu_optik.mjs   (am Gerät NICHT gemessen)
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd();
const KOPF_MAX = +(process.env.KOPF_MAX || 52);   // Kopfhöhe am schmalen Schirm vor dieser Änderung (gemessen auf main 0.28.2: 52 px)
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, p)); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const ORT = `http://localhost:${srv.address().port}/neu/`;
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
process.on('unhandledRejection', (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); });
const browser = await chromium.launch(); const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const idb = (p) => p.evaluate(async () => { const d = await new Promise((g, s) => { const a = indexedDB.open('KuechenKern-rezeptbuch', 1); a.onsuccess = () => g(a.result); a.onerror = () => s(a.error); });
  return new Promise((g, s) => { const a = d.transaction('zustand', 'readonly').objectStore('zustand').get('alles'); a.onsuccess = () => g(a.result); a.onerror = () => s(a.error); }); });
const stand = async (p) => { for (let i = 0; i < 40; i++) { const z = await idb(p); if (z?.zustand) return z.zustand; await warte(150); } return null; };
const neueSeite = async (breite, hoehe = 820) => { const k = await browser.newContext({ locale: 'de-DE', viewport: { width: breite, height: hoehe }, serviceWorkers: 'block' }); const p = await k.newPage(); p.fehler = []; p.on('pageerror', (e) => p.fehler.push(e.message)); await p.goto(ORT); await p.waitForSelector('#suchfeld', { timeout: 30000 }); await warte(800); return p; };
/* Kontrast wie WCAG; Farben kommen als rgb(…) oder color(srgb …) aus getComputedStyle */
const KONTRAST = `(() => { const lies = (c) => { let m = c.match(/rgba?\\(([^)]+)\\)/); if (m) { const v = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [v[0] / 255, v[1] / 255, v[2] / 255, v[3] ?? 1]; }
    m = c.match(/color\\(srgb ([^)]+)\\)/); if (m) { const v = m[1].split(/[ /]+/).filter(Boolean).map(Number); return [v[0], v[1], v[2], v[3] ?? 1]; } return [0, 0, 0, 0]; };
  const lum = (f) => { const k = f.slice(0, 3).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * k[0] + 0.7152 * k[1] + 0.0722 * k[2]; };
  const grund = (el) => { for (let e = el; e; e = e.parentElement) { const f = lies(getComputedStyle(e).backgroundColor); if (f[3] > 0.5 && !/gradient/.test(getComputedStyle(e).backgroundImage)) return f; } return lies(getComputedStyle(document.body).backgroundColor); };
  return (el) => { const a = lum(lies(getComputedStyle(el).color)), b = lum(grund(el.parentElement)); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); }; })()`;

try {
  console.log('1 · Logo im Kopf: größer, Kopfhöhe bleibt, nichts läuft quer');
  const hoehen = {};
  for (const b of [320, 412, 1280]) {
    const p = await neueSeite(b);
    const m = await p.evaluate(() => { const l = document.querySelector('.kopf .logo'), k = document.querySelector('.kopf'), r = l.getBoundingClientRect(); return { w: r.width, h: r.height, kopf: k.getBoundingClientRect().height, quer: document.documentElement.scrollWidth - innerWidth, nat: l.naturalWidth }; });
    hoehen[b] = m.kopf;
    ok(m.w >= 40 && m.h >= 40, `${b} px: Logo mindestens 40 px groß`, `${m.w}×${m.h}`);
    ok(m.nat >= 2 * m.w, `${b} px: das Bild hat genug Pixel für einen scharfen Anstrich (2×)`, `${m.nat} für ${m.w}`);
    ok(m.quer <= 0, `${b} px: kein Querlaufen`, `${m.quer} px zu breit`);
    if (b < 1000 && KOPF_MAX) ok(m.kopf <= KOPF_MAX + 0.5, `${b} px: Kopfhöhe nicht höher als auf main (${KOPF_MAX} px)`, `${m.kopf}`);
    console.log(`    gemessen ${b} px: Logo ${m.w}×${m.h}, Kopf ${m.kopf} px`);
    await p.context().close();
  }
  ok(hoehen[320] === hoehen[412], 'Kopfhöhe bei 320 und 412 px gleich', JSON.stringify(hoehen));

  console.log('2 · Seitenleiste: „＋ Rezept“, vorgelesen „Neues Rezept“');
  let p = await neueSeite(1280);
  const nk = await p.evaluate(() => { const b = document.querySelector('.rail-neu'); return b && { t: b.querySelector('.t')?.textContent, aria: b.getAttribute('aria-label'), plus: !!b.querySelector('svg') }; });
  ok(nk?.t === 'Rezept', 'sichtbarer Text „Rezept“', JSON.stringify(nk));
  ok(nk?.aria === 'Neues Rezept', 'aria-label bleibt „Neues Rezept“', JSON.stringify(nk));
  ok(nk?.plus, 'mit ＋-Symbol');

  console.log('3 · Zahlen in der Navi (Seitenleiste)');
  const zahl = (sel) => p.evaluate((sel) => document.querySelector(sel)?.querySelector('.zahl')?.textContent ?? null, sel);
  let z = await stand(p); const nRez = z.rezepte.filter((r) => r.name && !r.blank).length;
  const zRez = await zahl('.rail-n[data-zu="start"]');
  const alleStart = await p.evaluate(() => document.querySelector('.fotokat [data-kat="alle"] small')?.textContent ?? null);
  ok(zRez != null && zRez === alleStart, 'Rezepte: dieselbe Zahl wie „Alle“ auf der Startseite', `${zRez} gegen ${alleStart}`);
  ok(+zRez === nRez, 'Rezepte: Zahl = eigene Rezepte im Speicher', `${zRez} gegen ${nRez}`);
  ok((await zahl('.rail-n[data-zu="baum"]')) === null, 'Ordner: ohne Ordner keine Pille');
  ok((await zahl('.rail-n.nz-kopf')) === null, 'Notizbuch: ohne Einträge keine Pille');
  // Ordner +1 / −1
  await p.click('.rail-n[data-zu="baum"]'); await warte(400); await p.click('[data-a="baum-ordner-neu"]'); await warte(200);
  await p.fill('#fensterort input[name=n]', 'Sommerfest'); await p.click('[data-a="baum-form-ok"]'); await warte(500);
  ok((await zahl('.rail-n[data-zu="baum"]')) === '1', 'Ordner: nach dem Anlegen sofort 1');
  z = await stand(p); const oid = z.ordner[0]?.id;
  await p.evaluate((oid) => { const b = document.createElement('button'); b.dataset.a = 'ordner-weg'; b.dataset.oid = oid; document.querySelector('main').appendChild(b); b.click(); }, oid); await warte(500);
  ok((await zahl('.rail-n[data-zu="baum"]')) === null, 'Ordner: nach dem Löschen sofort wieder keine Pille');
  // Notizbuch +1 / −1 und das ×
  await p.click('.rail-n.nz-kopf'); await warte(300);
  await p.fill('#nz-text', 'Morgen Sushi'); await p.click('[data-a="nz-speichern"]'); await warte(400);
  ok((await zahl('.rail-n.nz-kopf')) === '1', 'Notizbuch: nach dem Speichern sofort 1');
  await p.fill('#nz-text', 'Foto vom Markt'); await p.click('[data-a="nz-speichern"]'); await warte(400);
  ok((await zahl('.rail-n.nz-kopf')) === '2', 'Notizbuch: zählt jeden Eintrag, nicht nur die fälligen (2)');
  await p.click('[data-a="nz-weg"]'); await warte(400);
  ok((await zahl('.rail-n.nz-kopf')) === '1', 'Notizbuch: nach dem Löschen sofort 1');
  console.log('4 · Notizbuch: × oben rechts schließt');
  const x = await p.evaluate(() => { const b = document.querySelector('#nz .imp-kopf > button:last-child'); if (!b) return null; const r = b.getBoundingClientRect(), f = document.querySelector('.fenster').getBoundingClientRect(); return { aria: b.getAttribute('aria-label'), w: r.width, h: r.height, rechts: f.right - r.right, oben: r.top - f.top }; });
  ok(!!x, 'das Notizbuch hat ein × in der Kopfzeile');
  ok(x?.aria === 'Schließen', 'aria-label „Schließen“', JSON.stringify(x));
  ok(x && x.w >= 32 && x.h >= 32, 'Trefferfläche mindestens 32 px', JSON.stringify(x));
  ok(x && x.rechts < 40 && x.oben < 40, 'steht oben rechts', JSON.stringify(x));
  if (x) await p.click('#nz .imp-kopf > button:last-child'); else await p.keyboard.press('Escape'); await warte(300);
  ok(x && !(await p.locator('#nz').count()), 'ein Tipp aufs × schließt das Fenster');
  if (await p.locator('#nz').count()) { await p.mouse.click(5, 400); await warte(300); }
  await p.click('.rail-n.nz-kopf'); await warte(300); await p.mouse.click(5, 400); await warte(300);
  ok(!(await p.locator('#nz').count()), 'ein Tipp daneben schließt weiter');
  // Rezepte −1 / +1
  await p.click('.rail-n[data-zu="start"]'); await warte(300);
  const uid = z.rezepte.find((r) => r.name && !r.blank).uid;
  await p.click(`[data-a=rezept][data-uid="${uid}"]`); await warte(500);
  if (!(await p.locator('[data-a=loeschen]').count())) await p.click('[data-a=rleiste]'); await warte(200);
  await p.click('[data-a=loeschen]'); await warte(600);
  ok(+(await zahl('.rail-n[data-zu="start"]')) === nRez - 1, 'Rezepte: nach dem Löschen sofort eins weniger', await zahl('.rail-n[data-zu="start"]'));
  await p.click('text=Rückgängig'); await warte(600);
  ok(+(await zahl('.rail-n[data-zu="start"]')) === nRez, 'Rezepte: nach „Rückgängig“ wieder dieselbe Zahl');
  console.log('3b · Leiste eingeklappt: die Zahlen bleiben, nichts läuft quer');
  await p.fill('#nz-text', '').catch(() => {}); await p.click('.rail-n.nz-kopf'); await warte(300); await p.fill('#nz-text', 'Noch eine'); await p.click('[data-a="nz-speichern"]'); await warte(300); await p.mouse.click(5, 400); await warte(300);
  for (const seite of ['links', 'rechts']) {
    if (seite === 'rechts') { await p.click('[data-a="rail-seite"]'); await warte(250); await p.click('.rail-wahl [data-l="r"]'); await warte(400); }   /* seit 22.12.2026 öffnet ein Tipp auf ✥ die Auswahl der vier Lagen */
    await p.click('[data-a="rail"]'); await warte(400);
    const e = await p.evaluate(() => { const k = document.querySelector('.kopf'), kr = k.getBoundingClientRect(); return { zu: k.classList.contains('zu'), quer: k.scrollWidth - k.clientWidth, seite: document.documentElement.scrollWidth - innerWidth,
      pillen: [...k.querySelectorAll('.rail-n .zahl')].map((z) => { const r = z.getBoundingClientRect(); return r.width > 0 && r.left >= kr.left && r.right <= kr.right + 0.5; }) }; });
    ok(e.zu && e.quer <= 0 && e.seite <= 0, `eingeklappt (${seite}): die Leiste läuft nicht quer`, JSON.stringify(e));
    ok(e.pillen.length >= 2 && e.pillen.every(Boolean), `eingeklappt (${seite}): Rezepte- und Notizbuch-Zahl stehen sichtbar in der Leiste`, JSON.stringify(e.pillen));
    await p.click('[data-a="rail"]'); await warte(400);
  }
  ok(!p.fehler.length, 'keine Fehler auf der Seite (breit)', p.fehler.join(' | '));
  await p.context().close();

  console.log('5 · Zahlen in der unteren Leiste (schmal)');
  p = await neueSeite(390);
  await p.click('[data-a="leiste-auf"]'); await warte(300);
  const unten = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('#leiste [data-a="geh"]')].map((b) => [b.dataset.zu, b.querySelector('.zahl')?.textContent ?? null])));
  ok(unten.start != null && +unten.start > 0, 'Rezepte tragen ihre Zahl auch unten', JSON.stringify(unten));
  ok(unten.baum === null, 'Ordner unten ohne Pille, solange es keinen gibt', JSON.stringify(unten));
  const kopfNz = await p.evaluate(() => document.querySelector('.kopf .nz-kopf .zahl')?.textContent ?? null);
  ok(kopfNz === null, 'Notizbuch-Knopf im Kopf ohne Pille, solange es keine Einträge gibt');
  ok(!p.fehler.length, 'keine Fehler auf der Seite (schmal)', p.fehler.join(' | '));
  await p.context().close();

  console.log('6 · vegan/laktosefrei/glutenfrei: aus sieht aus wie aus');
  for (const ton of ['hell', 'dunkel']) {
    p = await neueSeite(390);
    if (ton === 'dunkel') { await p.click('[data-a="leiste-auf"]'); await warte(200); await p.click('[data-a="ton"][data-ton="dunkel"]'); await warte(300); await p.keyboard.press('Escape'); await p.mouse.click(200, 300); await warte(200); }
    const u = (await stand(p)).rezepte.find((r) => r.name && !r.blank).uid;
    await p.click(`[data-a=rezept][data-uid="${u}"]`); await warte(500);
    const m = await p.evaluate(`(() => { const k = ${KONTRAST}; return [...document.querySelectorAll('.chip.merk')].map((b) => { const s = getComputedStyle(b), e = getComputedStyle(b.querySelector('span')); return { an: b.getAttribute('aria-pressed') === 'true', bg: s.backgroundColor, rand: s.borderStyle, filter: e.filter, op: +e.opacity, haken: !!b.querySelector('.merk-h'), text: b.textContent, kontrast: k(b) }; }); })()`);
    const aus = m.filter((x) => !x.an);
    ok(m.length >= 3 && aus.length >= 1, `${ton}: Merkmal-Knöpfe da, mindestens einer aus`, JSON.stringify(m.map((x) => x.text)));
    ok(aus.every((x) => /transparent|rgba\(0, 0, 0, 0\)/.test(x.bg)), `${ton}: aus = Hintergrund durchsichtig`, JSON.stringify(aus.map((x) => x.bg)));
    ok(aus.every((x) => x.rand === 'dashed'), `${ton}: aus = gestrichelt`);
    ok(aus.every((x) => /grayscale\(1\)/.test(x.filter) && x.op <= 0.5), `${ton}: aus = Symbol grau und blass`, JSON.stringify(aus.map((x) => [x.filter, x.op])));
    ok(aus.every((x) => !x.haken), `${ton}: aus = kein ✓`);
    ok(aus.every((x) => x.kontrast >= 3), `${ton}: aus = Schrift noch lesbar (Kontrast ≥ 3:1)`, aus.map((x) => x.kontrast.toFixed(2)).join(' '));
    // anschalten
    await p.click('.chip.merk[aria-pressed="false"]'); await warte(400);
    const an = await p.evaluate(() => { const b = document.querySelector('.chip.merk[aria-pressed="true"]'); if (!b) return null; const s = getComputedStyle(b), e = getComputedStyle(b.querySelector('span')); return { bg: s.backgroundImage + ' ' + s.backgroundColor, rand: s.borderStyle, filter: e.filter, op: +e.opacity, haken: b.querySelector('.merk-h')?.textContent }; });
    ok(an && an.filter === 'none' && an.op === 1, `${ton}: an = Symbol farbig`, JSON.stringify(an));
    ok(an?.haken === '✓', `${ton}: an = ✓ vor dem Wort`, JSON.stringify(an));
    ok(an && an.rand === 'solid' && /gradient/.test(an.bg), `${ton}: an = gefüllt, durchgezogener Rand`, JSON.stringify(an));
    ok(!p.fehler.length, `${ton}: keine Fehler auf der Seite`, p.fehler.join(' | '));
    await p.context().close();
  }
} catch (f) { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); }
await browser.close(); srv.close();
console.log(`${gruen} grün · ${rot} ROT`);
process.exitCode = rot ? 1 : 0;
