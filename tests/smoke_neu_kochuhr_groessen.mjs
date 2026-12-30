// Probe im echten Browser: Kochuhr in jeder Fenstergröße (Gerätefunde Klaus 22.12.2026, Tab S6, 0.41.0; PWA 0.41.1).
//  1 · Pille im Rezept: Rezept mit laufender Uhr öffnen bei 2000/1280/1000/510/412 px → SOFORT (ohne resize) in der Zeile der Personen, so hoch wie der
//      Personen-Knopf, gleicher Rahmen und gleiche Ecken, laufend und ruhend; auch nach 2000 → 1000 → 2000 und nach hidden/visible
//  2 · Schwebende Uhr: Matrix 360…2000 × 600…1200, in Einkauf/Planer/Start/Einstellungen: feste Größe (Höhe ≤ 80, Breite < 300), ganz im Fenster,
//      nicht über Kopf/Seitenleiste, fliegender Leiste oder Griff; „In den Hintergrund“ erreichbar; nach Ziehen und Größenwechsel ins Fenster geklemmt,
//      nie ein Oval; Leiste oben/unten nicht überdeckt; Tipp aufs Symbol → große Uhr, Tipp auf die Ziffern → Start/Stopp
//  3 · Doppeltipp aufs Uhr-Symbol der Pille wechselt Zubereitung ↔ Kochen (läuft eine, hält sie an, die andere läuft), öffnet die große Uhr NICHT;
//      Einzeltipp öffnet sie; Maus und Finger (CDP-Touch); auch schwebend
//  4 · Standby: Zeit läuft über gestellte ±10 min und hidden/visible weiter; Zahnrad „Standby“: Schalter „Bildschirm anlassen“ (Vorgabe an, gemerkt,
//      wirkt auf Kochuhr.wach), APK mit fehlenden Rechten → ✗ und Knöpfe, die die Systemseiten öffnen; Rechte da → ✓; Browser: ehrlicher Satz
// Aufruf: node tests/smoke_neu_kochuhr_groessen.mjs   (NUR=1,2,3; WURZEL=<Kopie>; am Gerät NICHT gemessen)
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
const TON = `(() => { class G { constructor() { this.gain = { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} }; } connect(d) { return d; } disconnect() {} }
  class O { constructor() { this.frequency = { value: 0 }; } connect(d) { return d; } start() {} stop() {} }
  class C { constructor() { this.currentTime = 0; this.destination = {}; } createGain() { return new G(); } createOscillator() { return new O(); } resume() { return Promise.resolve(); } close() {} }
  window.AudioContext = C; window.webkitAudioContext = C; })()`;
const VERSTECKT = (an) => `(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => '${an ? 'hidden' : 'visible'}' }); document.dispatchEvent(new Event('visibilitychange')); })()`;
const DB = `(async (fn) => { const d = await new Promise((g, s) => { const a = indexedDB.open('KuechenKern-rezeptbuch', 1); a.onsuccess = () => g(a.result); a.onerror = () => s(a.error); });
  const alt = await new Promise((g, s) => { const a = d.transaction('zustand', 'readonly').objectStore('zustand').get('alles'); a.onsuccess = () => g(a.result); a.onerror = () => s(a.error); });
  if (!fn) return alt; const neu = fn(alt);
  await new Promise((g, s) => { const t = d.transaction('zustand', 'readwrite'); t.objectStore('zustand').put(neu, 'alles'); t.oncomplete = g; t.onerror = () => s(t.error); }); return neu; })`;
const lies = async (p) => { for (let i = 0; i < 40; i++) { const z = await p.evaluate(`${DB}()`); if (z?.zustand) return z; await warte(150); } return null; };
const geh = (p, ansicht, uid) => p.evaluate(([a, u]) => { history.pushState({ ansicht: a, uid: u }, ''); dispatchEvent(new PopStateEvent('popstate', { state: { ansicht: a, uid: u } })); }, [ansicht, uid || null]);
/** Seite mit laufender Uhr (Wecker, Zubereitung, seit 2 min). lauf=false: Uhr steht bei 3 min. */
async function seite(breite, hoehe, { lauf = true, finger = false, einst = {}, vorher = [] } = {}) {
  const k = await browser.newContext({ locale: 'de-DE', viewport: { width: breite, height: hoehe }, serviceWorkers: 'block', hasTouch: finger });
  await k.addInitScript(TON); for (const v of vorher) await k.addInitScript(v);
  const p = await k.newPage(); p.fehler = []; p.on('pageerror', (e) => p.fehler.push(e.message));
  await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await p.goto(ORT); await p.waitForSelector('#suchfeld', { timeout: 30000 }); await warte(500);
  const z = await lies(p), uid = z.zustand.rezepte.find((r) => r.name && r.steps?.length)?.uid; p.uid = uid;
  await p.evaluate(`${DB}((z) => ({ ...z, einstellungen: { ...z.einstellungen, ...${JSON.stringify(einst)}, kochuhr: { t: { vor: ${lauf ? 0 : 180000}, koch: 0 }, phase: 'vor', lauf: ${lauf}, ab: Date.now() - 120000, modus: 'wecker', weck: { vor: 20, koch: 45 }, uid: '${uid}' } } }))`);
  await p.reload(); await p.waitForSelector('#suchfeld', { timeout: 30000 });
  await p.waitForFunction(() => !!document.querySelector('.uhr-pille'), null, { timeout: 15000 }).catch(() => {});
  await warte(300); return p;
}
/** Lage der Pille im Rezept gegen den Personen-Knopf. */
const reihe = (p) => p.evaluate(() => {
  const g = document.querySelector('#main .rz-aktion'), pl = g?.querySelector('.uhr-pille'), po = g?.querySelector('.portion'); if (!pl || !po) return null;
  const a = pl.getBoundingClientRect(), b = po.getBoundingClientRect(), ca = getComputedStyle(pl), cb = getComputedStyle(po);
  const nach = [...g.children].filter((c) => c !== pl && c.offsetParent !== null).map((c) => c.getBoundingClientRect().height);
  /* die Höhe, die die Personen OHNE Pille hätten: mit align-items:stretch wüchsen sie sonst mit einer zu hohen Pille mit */
  pl.style.display = 'none'; const hP0 = po.getBoundingClientRect().height; pl.style.display = '';
  const lang = pl.querySelector('.uhr-p-lang'), langSicht = !!lang && getComputedStyle(lang).display !== 'none';
  /* „nur wenn wirklich kein Platz ist, umbrechen“: frei = Breite der Gruppe hinter dem letzten Knopf in der Zeile der Personen */
  const zeile1 = [...g.children].filter((c) => c !== pl && c.offsetParent !== null && Math.abs(c.getBoundingClientRect().top - b.top) < 3), gap = parseFloat(getComputedStyle(g).columnGap) || 0;
  const frei = g.getBoundingClientRect().right - Math.max(...zeile1.map((c) => c.getBoundingClientRect().right)) - gap;
  return { gleicheZeile: Math.abs(a.top - b.top) < 3 || a.width > frei + 1, wirklichDaneben: Math.abs(a.top - b.top) < 3, frei: Math.round(frei), w: Math.round(a.width), h: Math.round(a.height), hP: Math.round(b.height), hP0: Math.round(hP0), langSicht, hMax: Math.round(Math.max(...nach)), rand: ca.borderTopWidth, randP: cb.borderTopWidth, ecke: parseFloat(ca.borderTopLeftRadius), eckeP: parseFloat(cb.borderTopLeftRadius), zeilen: new Set([...g.children].filter((c) => c.offsetParent !== null).map((c) => Math.round(c.getBoundingClientRect().top))).size };
});
const flieg = (p) => p.evaluate(() => {
  const f = document.getElementById('uhr-flieg'); if (!f) return null; const r = f.getBoundingClientRect(), pl = f.querySelector('.uhr-pille')?.getBoundingClientRect(), hb = f.querySelector('.uhr-hinten');
  const hr = hb?.getBoundingClientRect(), ueber = (q) => q && q.width && q.height ? Math.max(0, Math.min(r.right, q.right) - Math.max(r.left, q.left)) * Math.max(0, Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top)) : 0;
  const hinder = ['#kopf', '.fl-griff', '#leiste'].map((s) => [...document.querySelectorAll(s)]).flat().filter((e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed').filter((e) => getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none');
  const deckt = hinder.map((e) => ({ s: e.id || e.className, a: Math.round(ueber(e.getBoundingClientRect())) })).filter((x) => x.a > 0);
  const hbTreff = hr ? document.elementFromPoint(hr.left + hr.width / 2, hr.top + hr.height / 2) : null;
  return { w: Math.round(r.width), h: Math.round(r.height), pw: Math.round(pl?.width || 0), ph: Math.round(pl?.height || 0), hbh: Math.round(hr?.height || 0), hbw: Math.round(hr?.width || 0),
    drin: r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5, deckt, hbErreichbar: !!hbTreff && (hbTreff === hb || hb.contains(hbTreff)) };
});
const ovalFrei = (f) => f && f.ph <= 80 && f.pw < 300 && f.hbh <= 48 && f.hbw < 300 && f.h <= 140;

try {
  if (NUR.includes('1')) try {
    console.log('1 · Pille im Rezept: sofort kompakt in der Zeile der Personen, gleiche Höhe, gleicher Rahmen');
    for (const lauf of [true, false]) for (const [bw, bh] of [[2000, 1200], [1280, 800], [1000, 800], [510, 900], [412, 915]]) {
      const p = await seite(bw, bh, { lauf }), fall = `${bw}×${bh} ${lauf ? 'laufend' : 'ruhend'}`;
      await geh(p, 'rezept', p.uid); await p.waitForSelector('#main .rz-aktion .uhr-pille', { timeout: 8000 }).catch(() => {}); await warte(150);
      const r = await reihe(p);
      console.log("    " + fall + " " + JSON.stringify(r && { daneben: r.wirklichDaneben, frei: r.frei, w: r.w, h: r.h, hP: r.hP })); ok(r && r.gleicheZeile, `${fall}: ohne resize steht die Pille in der Zeile der Personen (außer es ist dort wirklich kein Platz)`, JSON.stringify(r));
      ok(r && r.h <= r.hP + 1 && r.h >= r.hP - 1, `${fall}: Pille so hoch wie der Personen-Knopf (±1)`, r && `${r.h} gegen ${r.hP}`);
      ok(r && r.h <= r.hMax + 1 && r.h <= r.hP0 + 1, `${fall}: Pille nie höher als die Nachbarknöpfe (gegen die Personen ohne Pille)`, r && `${r.h} gegen ${r.hMax}/${r.hP0}`);
      ok(r && !r.langSicht, `${fall}: im Rezept kompakt (Kürzel statt „Zubereitung · Wecker“)`);
      ok(r && r.rand === r.randP && Math.abs(r.ecke - r.eckeP) <= 1, `${fall}: gleicher Rahmen und gleiche Ecken wie der Personen-Knopf`, r && `${r.rand}/${r.ecke} gegen ${r.randP}/${r.eckeP}`);
      if (bw === 2000 && lauf) {
        /* Nur die Gruppe wird schmaler (wie beim Ziehen der Seitenleiste), das Fenster nicht: der ResizeObserver muss neu einpassen */
        await p.evaluate(() => { document.querySelector('#main .rz-aktion').style.maxWidth = '230px';   /* gemessen: bei 230 px muss sie umbrechen */ }); await warte(300);
        let q = await reihe(p); ok(q && q.gleicheZeile && Math.abs(q.h - q.hP) <= 1, `${fall}: nur die Gruppe schmaler → neu eingepasst, so hoch wie die Personen`, JSON.stringify(q));
        await p.evaluate(() => { document.querySelector('#main .rz-aktion').style.maxWidth = ''; }); await warte(300);
        q = await reihe(p); ok(q && q.wirklichDaneben, `${fall}: Gruppe wieder breit → wieder neben den Personen`, JSON.stringify(q));
      }
      if (bw === 2000 && lauf) {   /* Wechsel 2000 → 1000 → 2000 und hidden/visible: bleibt kompakt in der Zeile */
        for (const w of [1000, 2000, 1000, 2000]) { await p.setViewportSize({ width: w, height: bh }); await warte(250); const q = await reihe(p); ok(q && q.gleicheZeile && q.h <= q.hP + 1, `${fall}: nach Wechsel auf ${w} px weiter in der Zeile und nicht höher`, JSON.stringify(q)); }
        for (let i = 0; i < 2; i++) { await p.evaluate(VERSTECKT(true)); await warte(100); await p.evaluate(VERSTECKT(false)); await warte(250); }
        const q = await reihe(p); ok(q && q.gleicheZeile && q.h <= q.hP + 1, `${fall}: nach hidden/visible weiter in der Zeile und nicht höher`, JSON.stringify(q));
      }
      ok(!p.fehler.length, `${fall}: keine Fehler`, p.fehler.join(' | '));
      await p.context().close();
    }
  } catch (f) { rot++; console.log('  ✗ ROT: Teil 1 abgebrochen — ' + f.message); }

  if (NUR.includes('2')) try {
    console.log('2 · Schwebende Uhr in jeder Fenstergröße');
    const BREIT = [360, 412, 510, 600, 800, 1000, 1280, 2000], HOCH = [600, 900, 1200];
    const p = await seite(1280, 800);
    for (const bh of HOCH) for (const bw of BREIT) {
      await p.setViewportSize({ width: bw, height: bh }); await warte(120);
      for (const a of ['einkauf', 'plan', 'werkstatt']) {
        await geh(p, a); await warte(160); const f = await flieg(p), fall = `${bw}×${bh} ${a}`;
        if (!f) { ok(false, `${fall}: die Uhr schwebt`); continue; }
        ok(ovalFrei(f), `${fall}: feste Größe, nie ein Oval`, JSON.stringify(f));
        ok(f.drin, `${fall}: ganz im Fenster`, JSON.stringify(f));
        ok(!f.deckt.length, `${fall}: nicht über Kopf, Seitenleiste, Leiste oder Griff`, JSON.stringify(f.deckt));
        ok(f.hbErreichbar, `${fall}: „In den Hintergrund“ erreichbar`);
      }
    }
    /* Ziehen, dann Fenster kleiner: zurück ins Fenster geklemmt, nie gestreckt */
    await p.setViewportSize({ width: 2000, height: 1200 }); await geh(p, 'einkauf'); await warte(200);
    let r = await p.evaluate(() => { const q = document.querySelector('#uhr-flieg .uhr-p-zeit').getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; });
    await p.mouse.move(r.x, r.y); await p.mouse.down(); for (let i = 1; i <= 10; i++) await p.mouse.move(r.x + i * 150, r.y - i * 70); await p.mouse.up(); await warte(400);
    for (const [w, h] of [[1000, 800], [510, 900], [360, 600], [2000, 1200], [1000, 800]]) {
      await p.setViewportSize({ width: w, height: h }); await warte(250); const f = await flieg(p);
      ok(f && f.drin && ovalFrei(f), `gezogen, dann ${w}×${h}: ins Fenster geklemmt, feste Größe`, JSON.stringify(f));
    }
    /* nur die Höhe ändert sich, am Handy (Kopf bleibt gleich groß): das Fenster selbst muss klemmen */
    await p.setViewportSize({ width: 412, height: 900 }); await warte(250);
    r = await p.evaluate(() => { const q = document.querySelector('#uhr-flieg .uhr-p-zeit').getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; });
    await p.mouse.move(r.x, r.y); await p.mouse.down(); for (let i = 1; i <= 8; i++) await p.mouse.move(r.x, r.y + i * 30); await p.mouse.up(); await warte(400);
    await p.setViewportSize({ width: 412, height: 600 }); await warte(300);
    let g0 = await flieg(p); ok(g0 && g0.drin && ovalFrei(g0), 'unten abgelegt, dann nur niedriger (412 × 900 → 600): ins Fenster geklemmt', JSON.stringify(g0));
    await p.setViewportSize({ width: 1000, height: 800 }); await warte(250);
    for (let i = 0; i < 3; i++) { await p.evaluate(VERSTECKT(true)); await warte(80); await p.evaluate(VERSTECKT(false)); await warte(200); }
    let f = await flieg(p); ok(f && f.drin && ovalFrei(f), 'hidden/visible mehrmals: nie ein Oval', JSON.stringify(f));
    /* In den Hintergrund und zurück */
    await p.click('#uhr-flieg .uhr-hinten'); await warte(250); ok(await p.evaluate(() => document.getElementById('uhr-flieg')?.classList.contains('hinten')), '„In den Hintergrund“ wirkt');
    await p.click('#uhr-flieg .uhr-hinten'); await warte(250); ok(await p.evaluate(() => !document.getElementById('uhr-flieg')?.classList.contains('hinten')), '„Nach vorn“ wirkt');
    /* Ziffern: Start/Stopp; Symbol: große Uhr */
    const lauf0 = await p.evaluate(() => document.querySelector('#uhr-flieg .uhr-pille').classList.contains('lauft'));
    await p.click('#uhr-flieg .uhr-p-zeit'); await warte(400); const lauf1 = await p.evaluate(() => document.querySelector('#uhr-flieg .uhr-pille')?.classList.contains('lauft'));
    ok(lauf0 && lauf1 === false, 'schwebend: Tipp auf die Ziffern hält an', `${lauf0} → ${lauf1}`);
    await p.click('#uhr-flieg .uhr-p-zeit'); await warte(400);
    await p.click('#uhr-flieg .uhr-p-sym'); await warte(700); ok(!!(await p.$('#uhr-gross')), 'schwebend: Tipp aufs Symbol öffnet die große Uhr');
    await p.click('#uhr-gross [data-a="uhr-zu"] >> nth=0'); await warte(300);
    ok(!p.fehler.length, 'keine Fehler', p.fehler.join(' | '));
    await p.context().close();
    /* Leiste oben / unten am breiten Schirm */
    for (const seiteL of ['o', 'u']) {
      const q = await seite(1280, 800, { einst: { railSeite: seiteL } }); await geh(q, 'einkauf'); await warte(250); const g = await flieg(q);
      ok(g && !g.deckt.length && g.drin && ovalFrei(g), `Leiste ${seiteL === 'o' ? 'oben' : 'unten'}: die Uhr überdeckt die Leiste nicht`, JSON.stringify(g));
      await q.context().close();
    }
  } catch (f) { rot++; console.log('  ✗ ROT: Teil 2 abgebrochen — ' + f.message); }

  if (NUR.includes('3')) try {
    console.log('3 · Doppeltipp aufs Uhr-Symbol: Zubereitung ↔ Kochen');
    const zustand = (p) => p.evaluate(`${DB}()`).then((z) => { const k = z.einstellungen.kochuhr; return { phase: k.phase, lauf: k.lauf }; });
    for (const art of ['maus', 'finger']) for (const wo of ['rezept', 'flieg']) {
      const p = await seite(1280, 800, { finger: art === 'finger' }), fall = `${art}, ${wo === 'rezept' ? 'im Rezept' : 'schwebend'}`;
      if (wo === 'rezept') await geh(p, 'rezept', p.uid); else await geh(p, 'einkauf');
      await warte(300); const sel = wo === 'rezept' ? '#main .uhr-pille .uhr-p-sym' : '#uhr-flieg .uhr-p-sym';
      const b = await p.evaluate((s) => { const q = document.querySelector(s)?.getBoundingClientRect(); return q ? { x: q.left + q.width / 2, y: q.top + q.height / 2 } : null; }, sel);
      if (!b) { ok(false, `${fall}: Symbol da`); await p.context().close(); continue; }
      const t = await p.evaluate((s) => document.querySelector(s).title + ' ' + document.querySelector(s).getAttribute('aria-label'), sel);
      ok(/Doppeltipp/.test(t), `${fall}: title/aria-label nennt den Doppeltipp`, t);
      const tippe = async () => { if (art === 'maus') await p.mouse.click(b.x, b.y); else { const c = await p.context().newCDPSession(p); await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: b.x, y: b.y }] }); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await c.detach(); } };
      await tippe(); await warte(90); await tippe(); await warte(600);
      let z = await zustand(p);
      ok(z.phase === 'koch' && z.lauf, `${fall}: Doppeltipp → Kochen läuft, Zubereitung hält an`, JSON.stringify(z));
      ok(!(await p.$('#uhr-gross')), `${fall}: Doppeltipp öffnet die große Uhr NICHT`);
      await tippe(); await warte(90); await tippe(); await warte(600); z = await zustand(p);
      ok(z.phase === 'vor' && z.lauf, `${fall}: noch ein Doppeltipp → zurück zur Zubereitung`, JSON.stringify(z));
      await tippe(); await warte(700); ok(!!(await p.$('#uhr-gross')), `${fall}: Einzeltipp öffnet die große Uhr`);
      z = await zustand(p); ok(z.phase === 'vor', `${fall}: Einzeltipp wechselt die Phase nicht`, JSON.stringify(z));
      ok(!p.fehler.length, `${fall}: keine Fehler`, p.fehler.join(' | '));
      await p.context().close();
    }
    /* ruhend: Doppeltipp stellt nur um, startet nichts */
    const p = await seite(1280, 800, { lauf: false }); await geh(p, 'rezept', p.uid); await warte(300);
    await p.dblclick('#main .uhr-pille .uhr-p-sym'); await warte(600); let z = await zustand(p); for (let i = 0; i < 20 && z.phase !== 'koch'; i++) { await warte(150); z = await zustand(p); }   /* gelesen wird der Speicher; geschrieben wird gebündelt, auf einem langsamen Gerät etwas später */
    ok(z.phase === 'koch' && !z.lauf, 'ruhend: Doppeltipp stellt auf Kochen um, ohne zu starten', JSON.stringify(z));
    await p.context().close();
  } catch (f) { rot++; console.log('  ✗ ROT: Teil 3 abgebrochen — ' + f.message); }
  if (NUR.includes('4')) try {
    console.log('4 · Standby');
    const ZEIT = `(() => { const n = Date.now.bind(Date), vor = () => +(sessionStorage.getItem('__vor') || 0); Date.now = () => n() + vor(); window.__vorstellen = (ms) => sessionStorage.setItem('__vor', String(vor() + ms)); })()`;
    const APK = (rechte) => `(() => { const R = window.__apk = []; const P = new Proxy({}, { get: (_, m) => (a) => { R.push({ m, a: a ? JSON.parse(JSON.stringify(a)) : null }); return Promise.resolve(m === 'rechte' ? ${JSON.stringify(rechte)} : { genau: true, erlaubt: true }); } });
      window.Capacitor = { isNativePlatform: () => true, Plugins: { Kochuhr: P } }; })()`;
    const ziffer = (p) => p.evaluate(() => { const t = document.querySelector('#uhr-flieg [data-uhr-z]')?.textContent || ''; const m = t.split(':').map(Number); return m.length === 3 ? m[0] * 3600 + m[1] * 60 + m[2] : m[0] * 60 + m[1]; });
    /* Zeit im Standby: gestellte Uhr +10 min, Seite verborgen und zurück */
    let p = await seite(412, 900, { vorher: [ZEIT] }); await geh(p, 'einkauf'); await warte(300);
    const a = await ziffer(p); await p.evaluate(VERSTECKT(true)); await p.evaluate(() => window.__vorstellen(10 * 60000)); await warte(300); await p.evaluate(VERSTECKT(false)); await warte(400);
    const b = await ziffer(p); ok(Math.abs((a - b) - 600) <= 3, 'Standby: nach 10 min verborgen zeigt die Uhr 10 min weniger Restzeit (Startzeitpunkt, keine Ticks)', `${a} → ${b}`);
    await p.click('#uhr-flieg .uhr-p-sym'); await warte(700); await p.click('#uhr-gross [data-a="uhr-einst"]'); await warte(300);
    let t = await p.evaluate(() => ({ da: !!document.getElementById('uhr-standby'), satz: document.getElementById('uhr-standby-satz')?.textContent || '', an: document.querySelector('[data-a="uhr-wach-an"]')?.getAttribute('aria-pressed'), rechte: document.querySelectorAll('[data-uhr-recht]').length }));
    ok(t.da && t.an === 'true', 'Zahnrad hat den Abschnitt „Standby“, Schalter „Bildschirm anlassen“ ist vorgegeben an', JSON.stringify(t));
    ok(/App installieren/.test(t.satz) && t.rechte === 0, 'Browser: ehrlicher Satz zum Ton im Standby, keine Rechte-Zeilen', t.satz);
    await p.click('[data-a="uhr-wach-an"]'); await warte(300);
    const k = await p.evaluate(`${DB}()`).then((z) => z.einstellungen.kochuhr.wachAn);
    ok(k === false && (await p.evaluate(() => document.querySelector('[data-a="uhr-wach-an"]').getAttribute('aria-pressed'))) === 'false', 'Schalter aus wird gemerkt', String(k));
    await p.context().close();
    /* APK, Rechte fehlen */
    p = await seite(412, 900, { vorher: [APK({ genau: false, akku: false, meldung: false, vollbild: false })] });
    let R = await p.evaluate(() => window.__apk); ok(R.some((x) => x.m === 'wach' && x.a?.an === true), 'APK: läuft die Uhr, bleibt der Bildschirm an (Vorgabe)');
    await geh(p, 'einkauf'); await warte(300); await p.click('#uhr-flieg .uhr-p-sym'); await warte(700); await p.click('#uhr-gross [data-a="uhr-einst"]'); await warte(500);
    t = await p.evaluate(() => ({ satz: document.getElementById('uhr-standby-satz')?.textContent || '', nein: document.querySelectorAll('[data-uhr-recht="nein"]').length, genau: !!document.querySelector('[data-a="uhr-genau"]'), akku: !!document.querySelector('[data-a="uhr-akku"]') }));
    ok(/klingelt zur Zeit/.test(t.satz), 'APK: „Die Uhr läuft auch im Standby weiter und klingelt zur Zeit.“', t.satz);
    ok(t.nein === 3 && t.genau && t.akku, 'APK, Rechte fehlen: drei ✗-Zeilen, Knöpfe „Genaue Wecker erlauben“ und „Im Hintergrund weiterlaufen lassen“', JSON.stringify(t));
    await p.evaluate(() => { window.__apk.length = 0; }); await p.click('[data-a="uhr-genau"]'); await p.click('[data-a="uhr-akku"]'); await warte(200);
    R = await p.evaluate(() => window.__apk.map((x) => x.m)); ok(R.includes('genauErlauben') && R.includes('akkuErlauben'), 'die Knöpfe öffnen die Systemseiten (genauErlauben, akkuErlauben)', JSON.stringify(R));
    await p.evaluate(() => { window.__apk.length = 0; }); await p.click('[data-a="uhr-wach-an"]'); await warte(300);
    R = await p.evaluate(() => window.__apk); ok(R.some((x) => x.m === 'wach' && x.a?.an === false), 'Schalter aus: der Bildschirm darf ausgehen (Kochuhr.wach aus), obwohl die Uhr läuft', JSON.stringify(R.map((x) => x.m)));
    await p.context().close();
    /* APK, Rechte da */
    p = await seite(412, 900, { vorher: [APK({ genau: true, akku: true, meldung: true, vollbild: true })] });
    await geh(p, 'einkauf'); await warte(300); await p.click('#uhr-flieg .uhr-p-sym'); await warte(700); await p.click('#uhr-gross [data-a="uhr-einst"]'); await warte(500);
    t = await p.evaluate(() => ({ ja: document.querySelectorAll('[data-uhr-recht="ja"]').length, nein: document.querySelectorAll('[data-uhr-recht="nein"]').length, knoepfe: document.querySelectorAll('[data-a="uhr-genau"],[data-a="uhr-akku"]').length }));
    ok(t.ja === 2 && t.nein === 0 && t.knoepfe === 0, 'APK, Rechte da: ✓ genaue Wecker, ✓ Akku, keine Knöpfe', JSON.stringify(t));
    ok(!p.fehler.length, 'keine Fehler', p.fehler.join(' | '));
    await p.context().close();
  } catch (f) { rot++; console.log('  ✗ ROT: Teil 4 abgebrochen — ' + f.message); }
} finally { await schluss(); }
