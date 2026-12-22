// Probe im echten Browser: Kochuhr (Klaus 22.12.2026, Entwurf v4 „Perfekt, genau so“; dazu „auf die Größe des Handys angepasst“ und
// „nicht mehr als 2 Zeilen“). Ton, Android-Plugin und Windows-Hülle sind gestellt; gemessen wird, was die Seite damit tut.
//  1 · Handy und Tablet (360×740, 412×915, hoch und quer, 300 schmal, 1000 und 1280 breit): bei 0 nur das Symbol, Gruppe ≤ 2 Zeilen; Tipp → große
//      Uhr über den ganzen Schirm, Kopf in einer Zeile mit Knöpfen ≥ 44 px, Fuß ohne Überlauf, Ziffern nicht abgeschnitten (auch „1:23:45“ und mit
//      Schrift ×1,3); Hälften starten/halten; Pille mit Ziffern, Tipp auf die Ziffern stoppt; Verkleinern über beide Knöpfe; ≤ 2 Zeilen mit Pille,
//      auch ×1,3; kein Querlaufen
//  2 · Zeit übernehmen: Blatt von unten, Minuten von Hand, schreibt r.zeiten und prepTime, Karte zeigt die Summe, Rezept die Aufteilung; Uhr auf null;
//      Rückgängig stellt beides her; Sicherung trägt die Zeiten; ↺ mit Rückgängig
//  3 · Wecker: Zeit um → große Uhr, blinkt rot, klingelt (Ton gestellt), Lautstärke wirkt sofort (Verstärkung gemessen), „Aus“; Einstellungen
//      gemerkt; Blatt scrollbar, Regler greifbar
//  4 · Unterwegs: schwebt in Einkauf, Planer, Einstellungen, verdeckt weder Griff noch untere Leiste, ziehbar (Platz gemerkt), Hintergrund; bei 0
//      schwebt nichts; Zeit läuft über Neuladen weiter
//  5 · Aussehen: alle Beschriftungen ≥ 4,5:1 in Anzeige (jede Farbe der App, hell und dunkel), Klar, Nacht, Küche und beim Klingeln
//  6 · APK (Plugin gestellt): Weckton des Handys wählbar, Klingel als WAV auf dem Wecker-Kanal, Lautstärke an Android, Bildschirm an, Meldung im
//      Hintergrund; Windows: /_vorn beim Klingeln; Kochansicht trägt das Symbol, der Schritt-Wecker bleibt
// Aufruf: node tests/smoke_neu_kochuhr.mjs   (NUR=1,…; WURZEL=<Kopie>; am Gerät NICHT gemessen)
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

/* Ton gestellt: zählt Oszillator-Starts und merkt die Verstärkung, die an den Ausgang geht. Die APK-Brücke und die Hülle auf Wunsch. */
const TON = `(() => { const T = window.__ton = { osz: 0, haupt: null, ctx: 0 };
  class G { constructor(ctx) { this.ctx = ctx; this._v = 1; const s = this; this.gain = { get value() { return s._v; }, set value(v) { s._v = v; }, setValueAtTime() {}, exponentialRampToValueAtTime() {} }; } connect(d) { if (d === this.ctx.destination) T.haupt = this; return d; } disconnect() { if (T.haupt === this) T.haupt = null; } }
  class O { constructor() { this.frequency = { value: 0 }; this.type = ''; } connect(d) { return d; } start() { T.osz++; } stop() {} }
  class C { constructor() { T.ctx++; this.currentTime = 0; this.destination = {}; } createGain() { return new G(this); } createOscillator() { return new O(); } resume() { return Promise.resolve(); } close() {} }
  window.AudioContext = C; window.webkitAudioContext = C; })()`;
const APK = `(() => { const R = window.__apk = []; const P = new Proxy({}, { get: (_, m) => (a) => { R.push({ m, a: a ? JSON.parse(JSON.stringify(a)) : null }); return Promise.resolve({ genau: true, erlaubt: true }); } });
  window.Capacitor = { isNativePlatform: () => true, Plugins: { Kochuhr: P } }; })()`;
const DB = `(async (fn) => { const d = await new Promise((g, s) => { const a = indexedDB.open('KuechenKern-rezeptbuch', 1); a.onsuccess = () => g(a.result); a.onerror = () => s(a.error); });
  const alt = await new Promise((g, s) => { const a = d.transaction('zustand', 'readonly').objectStore('zustand').get('alles'); a.onsuccess = () => g(a.result); a.onerror = () => s(a.error); });
  if (!fn) return alt; const neu = fn(alt);
  await new Promise((g, s) => { const t = d.transaction('zustand', 'readwrite'); t.objectStore('zustand').put(neu, 'alles'); t.oncomplete = g; t.onerror = () => s(t.error); }); return neu; })`;
const lies = async (p) => { for (let i = 0; i < 40; i++) { const z = await p.evaluate(`${DB}()`); if (z?.zustand) return z; await warte(150); } return null; };
const neuLaden = async (p) => { await p.reload(); await p.waitForSelector('#suchfeld', { timeout: 30000 }); await warte(700); };
async function seite({ breite = 360, hoehe = 740, finger = false, apk = false, uhr = null, einst = null } = {}) {
  const k = await browser.newContext({ locale: 'de-DE', viewport: { width: breite, height: hoehe }, serviceWorkers: 'block', hasTouch: finger, isMobile: false });
  await k.addInitScript(TON); if (apk) await k.addInitScript(APK);
  const p = await k.newPage(); p.fehler = []; p.on('pageerror', (e) => p.fehler.push(e.message));
  await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await p.goto(ORT); await p.waitForSelector('#suchfeld', { timeout: 30000 }); await warte(600);
  if (uhr || einst) { await lies(p); await p.evaluate(`${DB}((z) => ({ ...z, einstellungen: { ...z.einstellungen, ...${JSON.stringify(einst || {})}${uhr ? `, kochuhr: { ...${JSON.stringify(uhr)}, ...(${uhr.abVor || 0} ? { ab: Date.now() - ${uhr.abVor || 0} } : {}) }` : ''} } }))`);   /* abVor: Startzeitpunkt erst beim Schreiben gerechnet */ await neuLaden(p); }
  return p;
}
/** Ein Rezept öffnen (schmal: die erste Karte; breit: es steht schon rechts). */
async function rezeptAuf(p) { if (!(await p.$('#main .rz-aktion'))) { await p.click('#main .karte'); await warte(500); } await p.waitForSelector('#main .rz-aktion'); }
const zeilen = (p) => p.evaluate(() => { const g = document.querySelector('#main .rz-aktion'); return g ? new Set([...g.children].map((c) => Math.round(c.getBoundingClientRect().top))).size : -1; });
const quer = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
/** Wie Androids Schriftgröße in der WebView (textZoom): jede Schrift im Bereich wächst um f, Breiten und Abstände in px bleiben. */
const SCHRIFT = (sel, f) => { for (const e of document.querySelectorAll(sel)) { if (!e.dataset.fs0) e.dataset.fs0 = getComputedStyle(e).fontSize; e.style.fontSize = parseFloat(e.dataset.fs0) * f + 'px'; } dispatchEvent(new Event('resize')); };
const gross = (p) => p.evaluate(() => { const g = document.getElementById('uhr-gross'); if (!g) return null; const r = g.getBoundingClientRect();
  const kopf = [...g.querySelectorAll('.uhr-kopf button')].map((b) => b.getBoundingClientRect()), fuss = g.querySelector('.uhr-fuss'), h = [...g.querySelectorAll('.uhr-h')];
  return { deckt: r.left <= 0 && r.top <= 0 && r.right >= innerWidth && r.bottom >= innerHeight, knoepfe: kopf.length, eineZeile: new Set(kopf.map((b) => Math.round(b.top))).size === 1, min44: kopf.every((b) => b.width >= 44 && b.height >= 44),
    fussUeber: fuss ? [...fuss.children].some((c) => { const q = c.getBoundingClientRect(); return q.left < 0 || q.right > innerWidth || q.bottom > innerHeight + 0.5; }) : true,
    ziffern: h.map((x) => { const a = x.getBoundingClientRect(), z = x.querySelector('.uhr-zif').getBoundingClientRect(); return { text: x.querySelector('.uhr-zif').textContent, drin: z.left >= a.left - 0.5 && z.right <= a.right + 0.5 && z.top >= a.top - 0.5 && z.bottom <= a.bottom + 0.5, groesse: Math.round(z.height), breite: Math.round(z.width), hb: Math.round(a.width) }; }),
    nebeneinander: h.length === 2 && Math.abs(h[0].getBoundingClientRect().top - h[1].getBoundingClientRect().top) < 2, laeuft: h.map((x) => x.getAttribute('aria-pressed')) }; });
const uhrZ = (p) => p.evaluate(`${DB}()`).then((z) => z?.einstellungen?.kochuhr || null);

try {
  if (NUR.includes('1')) try {
    console.log('1 · Handy und Tablet: Symbol bei 0, große Uhr, Hälften, Pille, Verkleinern, höchstens 2 Zeilen, nichts abgeschnitten');
    const GR = process.env.GROESSEN ? process.env.GROESSEN.split(',').map((x) => x.split('x').map(Number)) : [[360, 740], [412, 915], [740, 360], [915, 412], [568, 320], [300, 640], [1000, 800], [1280, 800]];   /* GROESSEN=360x740,… für die Gegenprobe */
    for (const [bw, bh] of GR) {
      const p = await seite({ breite: bw, hoehe: bh }), fall = `${bw}×${bh}`; await rezeptAuf(p);
      ok(await p.$('#main .rz-aktion .uhr-sym') && !(await p.$('#main .uhr-pille')) && !(await p.$('#uhr-flieg')), `${fall}: bei 0 steht neben den Personen nur das Uhr-Symbol, nichts schwebt`);
      ok(await p.evaluate(() => { const s = document.querySelector('#main .uhr-sym'), q = document.querySelector('#main .portion'); return !!s && s.previousElementSibling === q; }), `${fall}: das Symbol steht direkt rechts neben den Personen`);
      let z = await zeilen(p); ok(z >= 1 && z <= 2, `${fall}: Knopfgruppe mit Symbol in höchstens 2 Zeilen`, `${z}`);
      await p.click('#main .uhr-sym'); await warte(500); let g = await gross(p);
      ok(g && g.deckt, `${fall}: Tipp aufs Symbol → große Uhr über den ganzen Schirm`);
      ok(g && g.knoepfe === 3 && g.eineZeile && g.min44, `${fall}: Kopf mit Uhr, Verkleinern und Zahnrad in einer Zeile, jeder ≥ 44 px`, JSON.stringify(g && { k: g.knoepfe, z: g.eineZeile, m: g.min44 }));
      ok(g && !g.fussUeber, `${fall}: Fuß (Zusammen, ↺, Fertig) ohne Überlauf`);
      ok(g && g.ziffern.every((x) => x.drin), `${fall}: Ziffern ganz in ihrer Hälfte`, JSON.stringify(g?.ziffern));
      ok(g && (bw >= 600 || bh < bw ? g.nebeneinander : !g.nebeneinander), `${fall}: Hälften ${bw >= 600 || bh < bw ? 'nebeneinander (quer bzw. breit)' : 'untereinander (hoch)'}`);
      if (bw === 360 || bw === 740) ok(g && g.ziffern.every((x) => x.groesse >= (bw === 360 ? 90 : 70)), `${fall}: Ziffern groß, von fern lesbar`, JSON.stringify(g?.ziffern.map((x) => x.groesse)));
      ok(await p.evaluate(() => { const b = document.querySelector('#uhr-gross .uhr-kopf .uhr-rund:nth-of-type(2)'), z = document.querySelector('#uhr-gross [data-a="uhr-einst"]'); return !!b && b.dataset.a === 'uhr-zu' && b.nextElementSibling === z && !!b.querySelector('svg path[d*="M4 14h6v6"]'); }), `${fall}: Verkleinern (zwei Pfeile, die sich begegnen) steht links neben dem Zahnrad`);
      /* Hälften: Tipp startet die eine, hält die andere an */
      await p.click('#uhr-gross .uhr-h[data-k="vor"]'); await warte(1300); g = await gross(p);
      ok(g.laeuft[0] === 'true' && g.laeuft[1] === 'false' && g.ziffern[0].text !== '00:00', `${fall}: Tipp auf „Zubereitung“ startet sie`, JSON.stringify(g.laeuft) + ' ' + g.ziffern[0].text);
      await p.click('#uhr-gross .uhr-h[data-k="koch"]'); await warte(300); g = await gross(p); const k1 = await uhrZ(p);
      ok(g.laeuft[0] === 'false' && g.laeuft[1] === 'true' && k1?.phase === 'koch' && k1.t.vor >= 1000, `${fall}: Tipp auf „Kochen“ hält die Zubereitung an und startet Kochen`, JSON.stringify(k1?.t));
      await p.click('#uhr-gross .uhr-h[data-k="koch"]'); await warte(300); g = await gross(p);
      ok(g.laeuft[0] === 'false' && g.laeuft[1] === 'false', `${fall}: Tipp auf die laufende Hälfte hält an`);
      /* mit Stunden und mit Androids Schrift ×1,3: nichts abgeschnitten */
      await p.evaluate(() => { document.querySelector('#uhr-gross [data-uhr-z="vor"]').textContent = '1:23:45'; document.querySelector('#uhr-gross [data-uhr-z="koch"]').textContent = '12:34:56'; dispatchEvent(new Event('resize')); }); await warte(200);
      g = await gross(p); ok(g.ziffern.every((x) => x.drin), `${fall}: auch „1:23:45“ und „12:34:56“ ganz in der Hälfte`, JSON.stringify(g.ziffern));
      await p.evaluate(`(${SCHRIFT.toString()})('#uhr-gross .uhr-n, #uhr-gross .uhr-z, #uhr-gross .uhr-kopf h2 *, #uhr-gross .uhr-fuss *', 1.3)`);
      await p.evaluate(() => { for (const z of document.querySelectorAll('#uhr-gross .uhr-h .uhr-zif')) z.style.fontSize = parseFloat(getComputedStyle(z).fontSize) * 1.3 + 'px'; dispatchEvent(new Event('resize')); }); await warte(200);
      g = await gross(p); ok(g.ziffern.every((x) => x.drin) && !g.fussUeber && g.eineZeile, `${fall}: mit Schrift ×1,3 nichts abgeschnitten, Kopf in einer Zeile, Fuß ohne Überlauf`, JSON.stringify({ z: g.ziffern, f: g.fussUeber, k: g.eineZeile }));
      ok((await quer(p)) <= 0, `${fall}: große Uhr läuft nicht quer`);
      /* Verkleinern über den Pfeil-Knopf, dann Pille mit Ziffern */
      await p.click('#uhr-gross .uhr-kopf .uhr-rund:nth-of-type(2)'); await warte(400);
      ok(!(await p.$('#uhr-gross')) && !!(await p.$('#main .rz-aktion .uhr-pille .uhr-p-zeit .uhr-zif')), `${fall}: Verkleinern (Pfeile) schließt; neben den Personen steht jetzt die Pille mit Ziffern`);
      ok((await p.$$('#main .rz-aktion .uhr-sym, #main .rz-aktion .uhr-pille .ic')).length === 1, `${fall}: kein zweites Uhr-Symbol neben der Pille`);
      z = await zeilen(p); ok(z <= 2, `${fall}: mit Pille höchstens 2 Zeilen`, `${z}`);
      if (bw === 300) ok(await p.evaluate(() => { const k = document.querySelector('#main .uhr-pille .uhr-p-kurz'); return !!k && k.offsetHeight > 0 && /Kochen/.test(k.textContent); }), `${fall}: eng genügt – die Pille trägt noch das Kürzel der Phase`);
      await p.click('#main .uhr-p-zeit'); await warte(1200); let k2 = await uhrZ(p);
      ok(k2?.lauf === true && k2.phase === 'koch', `${fall}: Tipp auf die Ziffern startet die aktive Phase`);
      await p.click('#main .uhr-p-zeit'); await warte(300); k2 = await uhrZ(p);
      ok(k2?.lauf === false, `${fall}: Tipp auf die Ziffern stoppt`);
      await p.click('#main .uhr-p-zeit'); await warte(300);
      /* Stunden in der Pille und Schrift ×1,3: weiter ≤ 2 Zeilen */
      await p.evaluate(() => { const z = document.querySelector('#main [data-uhr-z="pille"]'); z.textContent = '1:23:45'; dispatchEvent(new Event('resize')); }); await warte(200);
      z = await zeilen(p); ok(z <= 2, `${fall}: Pille mit „1:23:45“ höchstens 2 Zeilen`, `${z}`);
      await p.evaluate(`(${SCHRIFT.toString()})('#main .rz-aktion > :not(.uhr-pille), #main .rz-aktion > :not(.uhr-pille) *', 1.3)`); await warte(200);
      z = await zeilen(p); ok(z <= 2, `${fall}: mit Schrift ×1,3 höchstens 2 Zeilen`, `${z}`);
      ok(await p.evaluate(() => { const p = document.querySelector('#main .uhr-pille'), z = p.querySelector('.uhr-zif').getBoundingClientRect(), q = p.getBoundingClientRect(); return z.left >= q.left && z.right <= q.right + 0.5; }), `${fall}: Ziffern der Pille nicht abgeschnitten`);
      /* Verkleinern über das Uhr-Symbol der großen Uhr */
      await p.click('#main .uhr-p-sym'); await warte(400); ok(!!(await p.$('#uhr-gross')), `${fall}: Tipp aufs Symbol der Pille öffnet die große Uhr`);
      await p.click('#uhr-gross .uhr-kopf .uhr-rund:first-child'); await warte(400); ok(!(await p.$('#uhr-gross')), `${fall}: Uhr-Symbol im Kopf verkleinert ebenso`);
      ok((await quer(p)) <= 0, `${fall}: kein Querlaufen`); ok(!p.fehler.length, `${fall}: keine Fehler auf der Seite`, p.fehler.join(' | '));
      await p.context().close();
    }
  } catch (f) { rot++; console.log('  ✗ ROT: Teil 1 abgebrochen — ' + f.message); }

  if (NUR.includes('2')) try {
    console.log('2 · Zeit übernehmen, Rückgängig, ↺');
    const p = await seite({ breite: 412, hoehe: 915 }); await rezeptAuf(p);
    const uid = await p.evaluate(() => document.querySelector('#main .rz-aktion').closest('#main') && history.state?.uid);
    await p.click('#main .uhr-sym'); await warte(400); await p.click('#uhr-gross .uhr-h[data-k="vor"]'); await warte(1200); await p.click('#uhr-gross [data-a="uhr-fertig"]'); await warte(400);
    const b = await p.evaluate(() => { const b = document.querySelector('#uhr-gross .uhr-blatt'); if (!b) return null; const r = b.getBoundingClientRect(); return { unten: Math.abs(r.bottom - innerHeight) < 2, felder: b.querySelectorAll('input[type=number]').length, bisher: /Bisher im Rezept/.test(b.textContent), knoepfe: [...b.querySelectorAll('button')].map((x) => x.textContent.trim()) }; });
    ok(b && b.unten && b.felder === 2 && b.bisher, 'Blatt von unten mit zwei Minutenfeldern und „Bisher im Rezept“', JSON.stringify(b));
    ok(b && ['Übernehmen', 'Neu messen', 'Nicht übernehmen'].every((t) => b.knoepfe.includes(t)), 'Übernehmen / Neu messen / Nicht übernehmen');
    await p.fill('#uhr-gross [name="vor"]', '25'); await p.fill('#uhr-gross [name="koch"]', '100'); await p.click('#uhr-gross [data-a="uhr-ja"]'); await warte(600);
    let z = await lies(p), r = z.zustand.rezepte.find((x) => x.uid === uid);
    ok(r && r.zeiten?.zubereitung === 25 && r.zeiten?.kochen === 100 && r.prepTime === 125, 'übernommen: r.zeiten getrennt, prepTime = Summe', JSON.stringify(r && { z: r.zeiten, p: r.prepTime }));
    ok(await p.evaluate(() => /25 Min Zubereitung · 1 Std 40 Kochen/.test(document.querySelector('#main .rz-zeit')?.textContent || '')), 'im Rezept: „25 Min Zubereitung · 1 Std 40 Kochen“', await p.evaluate(() => document.querySelector('#main .rz-zeit')?.textContent));
    ok(!(await p.$('#uhr-gross')) && !!(await p.$('#main .uhr-sym')) && (await uhrZ(p))?.t?.vor === 0, 'danach: große Uhr zu, Uhr auf null, wieder nur das Symbol');
    await p.click('#toast [data-a="toast-tun"]', { timeout: 2000 }).catch(() => {}); await warte(500); z = await lies(p); r = z.zustand.rezepte.find((x) => x.uid === uid);
    ok(r && !r.zeiten && (await uhrZ(p))?.t?.vor > 0 && !!(await p.$('#main .uhr-pille')), 'Rückgängig stellt Rezeptzeit UND Uhr wieder her', JSON.stringify({ z: r?.zeiten, t: (await uhrZ(p))?.t }));
    await p.click('#main .uhr-p-sym'); await warte(400); await p.click('#uhr-gross [data-a="uhr-fertig"]'); await warte(300); await p.fill('#uhr-gross [name="vor"]', '25'); await p.fill('#uhr-gross [name="koch"]', '100'); await p.click('#uhr-gross [data-a="uhr-ja"]'); await warte(500);
    await p.evaluate(() => history.back()); await warte(600);
    ok(await p.evaluate((u) => { const k = document.querySelector(`#main .karte[data-uid="${u}"] small`) || document.querySelector(`#main [data-uid="${u}"] .meta`); return !!k && /125 Min/.test(k.textContent) && !/Kochen/.test(k.textContent); }, uid), 'vorn auf der Karte steht nur die Summe (125 Min)');
    const { schreibe } = await import(join(WURZEL, 'kern/sicherung/sicherung.mjs')); z = await lies(p);
    const s = schreibe(z.zustand); r = s.recipes.find((x) => x.uid === uid); ok(r?.zeiten?.kochen === 100 && r.prepTime === 125, 'die Sicherung trägt die Zeiten mit');
    /* ↺ mit Rückgängig */
    await rezeptAuf(p); await p.click(`#main .uhr-sym`); await warte(400); await p.click('#uhr-gross .uhr-h[data-k="koch"]'); await warte(1200); await p.click('#uhr-gross [data-a="uhr-null"]'); await warte(300);
    let k = await uhrZ(p); ok(k && k.t.vor === 0 && k.t.koch === 0 && !k.lauf, '↺ setzt beide auf null');
    await p.click('#toast [data-a="toast-tun"]', { timeout: 2000 }).catch(() => {}); await warte(300); k = await uhrZ(p); ok(k && k.t.koch >= 1000, '↺ hat Rückgängig in der Meldung', JSON.stringify(k?.t));
    /* Von Hand geänderte Zeit im Formular: die Aufteilung fällt weg (Gesamtzeit unverändert: sie bleibt) */
    const form = async (min) => { await p.click('#main [data-a="rleiste"]'); await warte(200); await p.click('#main [data-a="bearbeiten"]'); await warte(400); if (min != null) await p.fill('form[data-form="rezept"] [name="prepTime"]', String(min)); await p.evaluate(() => document.querySelector('form[data-form="rezept"]').requestSubmit()); await warte(700); };
    await p.click('#uhr-gross [data-a="uhr-zu"] >> nth=0'); await warte(300);
    await form(null); z = await lies(p); r = z.zustand.rezepte.find((x) => x.uid === uid);
    ok(r?.zeiten?.kochen === 100, 'im Formular gespeichert, Zeit nicht angefasst: die Aufteilung bleibt', JSON.stringify(r?.zeiten));
    await form(90); z = await lies(p); r = z.zustand.rezepte.find((x) => x.uid === uid);
    ok(r && r.prepTime === 90 && !r.zeiten, 'Zeit im Formular von Hand geändert: die Aufteilung fällt weg', JSON.stringify(r && { p: r.prepTime, z: r.zeiten }));
    ok(!p.fehler.length, 'keine Fehler auf der Seite', p.fehler.join(' | '));
    await p.context().close();
  } catch (f) { rot++; console.log('  ✗ ROT: Teil 2 abgebrochen — ' + f.message); }

  if (NUR.includes('3')) try {
    console.log('3 · Wecker: Zeit um → groß, rot, klingelt; Lautstärke wirkt sofort; „Aus“; Einstellungen gemerkt');
    const uhr = { t: { vor: 0, koch: 0 }, phase: 'vor', lauf: true, abVor: 5 * 60000 - 5000, modus: 'wecker', weck: { vor: 5, koch: 45 }, look: 'app', ton: 'alarm', vol: 50 };
    const p = await seite({ breite: 360, hoehe: 740, uhr }); await warte(300);
    ok(!!(await p.$('#uhr-flieg')) && !(await p.$('#uhr-gross.klingelt')), 'Wecker läuft (nach dem Neuladen weiter aus dem Startzeitpunkt), noch nicht um');
    await p.waitForSelector('#uhr-gross.klingelt', { timeout: 9000 }).catch(() => {}); await warte(300);
    const kl = await p.evaluate(() => ({ g: !!document.querySelector('#uhr-gross.klingelt'), aus: !!document.querySelector('#uhr-gross [data-a="uhr-aus"]'), bg: getComputedStyle(document.getElementById('uhr-gross') || document.body).backgroundColor, osz: window.__ton.osz, v: window.__ton.haupt?.gain.value }));
    ok(kl.g && kl.aus, 'Zeit um: große Uhr geht auf, „Aus“ steht da', JSON.stringify(kl));
    ok(/^rgb\((1[0-9]{2}|[2][0-9]{2}|[6-9][0-9]), ?([0-9]|[1-4][0-9]), ?([0-9]|[1-4][0-9])\)/.test(kl.bg), 'sie ist rot', kl.bg);
    ok(kl.osz > 0 && Math.abs(kl.v - 0.225) < 0.001, 'es klingelt, Verstärkung (50 %)² · 0,9 = 0,225', JSON.stringify(kl));
    const osz1 = await p.evaluate(() => window.__ton.osz); await warte(1300); ok((await p.evaluate(() => window.__ton.osz)) > osz1, 'es klingelt weiter, bis „Aus“');
    await p.evaluate(() => document.querySelector('#uhr-gross [data-a="uhr-aus"]') && 0);
    /* Lautstärke während des Klingelns: Einstellungen sind beim Klingeln nicht da – Regler über den Test-Weg nach „Aus“ */
    await p.click('#uhr-gross [data-a="uhr-aus"]'); await warte(300);
    const aus = await p.evaluate(() => ({ g: !!document.querySelector('#uhr-gross.klingelt'), h: window.__ton.haupt, osz: window.__ton.osz })); await warte(1300);
    ok(!aus.g && !aus.h && (await p.evaluate(() => window.__ton.osz)) === aus.osz, '„Aus“: kein Blinken, kein Ton mehr');
    const k = await uhrZ(p); ok(k && !k.klingelt && k.t.vor === 5 * 60000 && !k.lauf, 'nach „Aus“ steht die Weckzeit als gemessene Zeit');
    await p.click('#uhr-gross [data-a="uhr-einst"]'); await warte(300);
    const bl = await p.evaluate(() => { const b = document.querySelector('#uhr-gross .uhr-blatt'), r = b.getBoundingClientRect(), reg = b.querySelector('#uhr-vol').getBoundingClientRect(); return { scroll: getComputedStyle(b).overflowY, unten: Math.abs(r.bottom - innerHeight) < 2, reg: Math.round(reg.height), regB: Math.round(reg.width), passt: b.scrollHeight > b.clientHeight ? 'scrollt' : 'passt', modus: [...b.querySelectorAll('[data-a=uhr-modus]')].map((x) => x.getAttribute('aria-pressed')), weck: b.querySelectorAll('[data-a=uhr-weck]').length, looks: b.querySelectorAll('[data-a=uhr-look]').length, toene: [...b.querySelectorAll('[data-a=uhr-ton]')].map((x) => x.dataset.t) }; });
    ok(bl.scroll === 'auto' && bl.unten && bl.reg >= 40 && bl.regB > 250, 'Einstellungen: Blatt von unten, scrollbar, Regler gut greifbar', JSON.stringify(bl));
    ok(bl.modus[1] === 'true' && bl.weck === 12 && bl.looks === 4, 'Wecker gewählt, Weckzeiten 5–30 und 10–120 Min, vier Aussehen', JSON.stringify(bl));
    ok(['alarm', 'glocke', 'gong', 'kuckuck', 'sanft'].every((t) => bl.toene.includes(t)) && !bl.toene.includes('geraet'), 'fünf Klingeltöne; „Weckton des Handys“ nur in der APK', JSON.stringify(bl.toene));
    ok(await p.evaluate(() => /Browser klingelt die Uhr nur zuverlässig/.test(document.getElementById('uhr-hin-hg')?.textContent || '')), 'ehrlich: im Browser klingelt es im Hintergrund nicht zuverlässig');
    await p.click('#uhr-gross [data-a="uhr-test"]'); await warte(200);
    ok(Math.abs((await p.evaluate(() => window.__ton.haupt?.gain.value)) - 0.225) < 0.001, 'Klingel testen: klingelt mit der Verstärkung des Reglers');
    await p.evaluate(() => { const r = document.getElementById('uhr-vol'); r.value = '100'; r.dispatchEvent(new Event('input', { bubbles: true })); }); await warte(100);
    ok(Math.abs((await p.evaluate(() => window.__ton.haupt?.gain.value)) - 0.9) < 0.001 && /100 %/.test(await p.textContent('#uhr-vol-z')), 'Regler auf 100 %: wirkt sofort, auch während es klingelt (0,9)');
    await p.evaluate(() => { const r = document.getElementById('uhr-vol'); r.value = '20'; r.dispatchEvent(new Event('input', { bubbles: true })); }); await warte(100);
    ok(Math.abs((await p.evaluate(() => window.__ton.haupt?.gain.value)) - 0.036) < 0.001, 'Regler auf 20 %: 0,036');
    await p.click('#uhr-gross [data-a="uhr-test-stopp"]'); await warte(200); ok(!(await p.evaluate(() => window.__ton.haupt)), 'Stopp beendet den Test');
    await p.click('#uhr-gross [data-a="uhr-look"][data-l="nacht"]'); await p.click('#uhr-gross [data-a="uhr-ton"][data-t="gong"]'); await warte(400);
    await neuLaden(p); const k2 = await uhrZ(p); ok(k2 && k2.look === 'nacht' && k2.ton === 'gong' && k2.vol === 20 && k2.modus === 'wecker', 'Einstellungen gemerkt (Aussehen, Ton, Lautstärke, Art)', JSON.stringify(k2 && { l: k2.look, t: k2.ton, v: k2.vol }));
    ok(!p.fehler.length, 'keine Fehler auf der Seite', p.fehler.join(' | '));
    await p.context().close();
  } catch (f) { rot++; console.log('  ✗ ROT: Teil 3 abgebrochen — ' + f.message); }

  if (NUR.includes('4')) try {
    console.log('4 · Unterwegs: schwebt, ziehen, Hintergrund; bei 0 nichts; Zeit überlebt Neuladen');
    for (const [bw, bh, finger] of [[360, 740, true], [1280, 800, false]]) {
      const p = await seite({ breite: bw, hoehe: bh, finger }), fall = `${bw} px`; await rezeptAuf(p);
      await p.click('#main .uhr-sym'); await warte(400); await p.click('#uhr-gross .uhr-h[data-k="vor"]'); await warte(300); await p.click('#uhr-gross [data-a="uhr-zu"] >> nth=0'); await warte(300);
      for (const ziel of ['einkauf', 'plan', 'werkstatt']) {
        await p.evaluate((z) => { const b = document.createElement('button'); b.dataset.a = 'geh'; b.dataset.zu = z; document.body.appendChild(b); b.click(); b.remove(); }, ziel); await warte(400);
        const f = await p.evaluate(() => { const f = document.getElementById('uhr-flieg'); if (!f) return null; const r = f.getBoundingClientRect(), g = document.querySelector('#leiste .fl-griff, #leiste')?.getBoundingClientRect(), dr = (a, b) => a && b && b.width && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
          const k = document.getElementById('kopf').getBoundingClientRect(); return { sicht: r.width > 0 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, griff: !!dr(r, g), kopf: !!dr(r, k), ziffern: /\d\d:\d\d/.test(f.textContent), hinten: !!f.querySelector('[data-a="uhr-hinten"]') }; });
        ok(f && f.sicht && f.ziffern && f.hinten, `${fall} ${ziel}: die Pille schwebt mit Ziffern und „In den Hintergrund“`, JSON.stringify(f));
        ok(f && !f.griff && !f.kopf, `${fall} ${ziel}: sie verdeckt weder Griff/Leiste noch Kopf`, JSON.stringify(f));
      }
      const r0 = await p.evaluate(() => { const r = document.querySelector('#uhr-flieg .uhr-p-zeit').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
      if (finger) { const cdp = await p.context().newCDPSession(p); const T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
        await T('touchStart', [{ x: r0.x, y: r0.y }]); for (let i = 1; i <= 10; i++) { await T('touchMove', [{ x: r0.x + i * 8, y: r0.y - i * 20 }]); await warte(16); } await T('touchEnd', []); }
      else { await p.mouse.move(r0.x, r0.y); await p.mouse.down(); for (let i = 1; i <= 10; i++) { await p.mouse.move(r0.x + i * 8, r0.y - i * 20); await warte(16); } await p.mouse.up(); }
      await warte(500); const lauf1 = (await uhrZ(p))?.lauf;
      const r1 = await p.evaluate(() => { const r = document.querySelector('#uhr-flieg .uhr-p-zeit').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
      ok(Math.abs(r1.x - r0.x - 80) < 6 && Math.abs(r1.y - r0.y + 200) < 6, `${fall}: ziehen verschiebt die Pille`, JSON.stringify({ r0, r1 }));
      ok(lauf1 === true, `${fall}: das Ziehen ist kein Tipp (die Uhr läuft weiter)`);
      const pos = (await uhrZ(p))?.pos; ok(pos && pos.x > 0 && pos.y > 0, `${fall}: Platz gemerkt`, JSON.stringify(pos));
      await p.click('#uhr-flieg [data-a="uhr-hinten"]'); await warte(350);
      const h = await p.evaluate(() => { const f = document.getElementById('uhr-flieg'), z = f.querySelector('.uhr-zif'); return { hinten: f.classList.contains('hinten'), op: +getComputedStyle(f).opacity, zif: z.getBoundingClientRect().height, text: f.querySelector('[data-a="uhr-hinten"]').textContent }; });
      ok(h.hinten && h.op < 0.8 && h.op >= 0.4 && h.zif >= 14 && h.text === 'Nach vorn', `${fall}: „In den Hintergrund“ – halb durchsichtig, kleiner, Ziffern lesbar, Knopf heißt „Nach vorn“`, JSON.stringify(h));
      await p.click('#uhr-flieg [data-a="uhr-hinten"]'); await warte(300); ok(!(await p.$('#uhr-flieg.hinten')), `${fall}: „Nach vorn“ holt sie zurück`);
      const vor = await p.textContent('#uhr-flieg [data-uhr-z="pille"]'); await warte(1200); await neuLaden(p); await warte(400);
      if (bw >= 1000) await p.evaluate(() => { const b = document.createElement('button'); b.dataset.a = 'geh'; b.dataset.zu = 'einkauf'; document.body.appendChild(b); b.click(); b.remove(); });   /* breit steht nach dem Start ein Rezept rechts – dort steht die Pille in der Zeile */
      await warte(300); const nach = await p.textContent('#uhr-flieg [data-uhr-z="pille"]').catch(() => '');
      const sek = (t) => t.split(':').reduce((s, x) => s * 60 + +x, 0);
      ok(nach && sek(nach) >= sek(vor) + 1, `${fall}: die Zeit läuft über das Neuladen weiter`, `${vor} → ${nach}`);
      ok(await p.evaluate((ps) => { const f = document.getElementById('uhr-flieg'); return Math.abs(f.getBoundingClientRect().left - ps.x * innerWidth) < 3; }, pos), `${fall}: nach dem Neuladen am gemerkten Platz`);
      await p.click('#uhr-flieg .uhr-p-sym'); await warte(300); await p.click('#uhr-gross [data-a="uhr-null"]'); await warte(200); await p.click('#uhr-gross [data-a="uhr-zu"] >> nth=0'); await warte(300);
      ok(!(await p.$('#uhr-flieg')), `${fall}: steht die Uhr bei 0, schwebt nichts`);
      ok(!p.fehler.length, `${fall}: keine Fehler auf der Seite`, p.fehler.join(' | '));
      await p.context().close();
    }
  } catch (f) { rot++; console.log('  ✗ ROT: Teil 4 abgebrochen — ' + f.message); }

  if (NUR.includes('5')) try {
    console.log('5 · Aussehen: alle Beschriftungen ≥ 4,5:1');
    const KONTRAST = () => {
      const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); c.canvas.width = c.canvas.height = 1;
      const farbe = (s) => { c.clearRect(0, 0, 1, 1); c.fillStyle = '#000'; c.fillStyle = s; c.fillRect(0, 0, 1, 1); const d = c.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
      const grund = (e) => { for (let x = e; x; x = x.parentElement) { const f = farbe(getComputedStyle(x).backgroundColor); if (f[3] > 0.95) return f; } return farbe(getComputedStyle(document.body).backgroundColor); };
      const lum = ([r, g, b]) => { const k = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * k(r) + 0.7152 * k(g) + 0.0722 * k(b); };
      const kr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
      const aus = [];
      for (const e of document.querySelectorAll('#uhr-gross *')) { if (!e.childNodes.length || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue; if (e.closest('[disabled]')) continue;
        const v = farbe(getComputedStyle(e).color), h = grund(e), mix = [0, 1, 2].map((i) => v[i] * v[3] + h[i] * (1 - v[3])); aus.push({ t: e.textContent.trim().slice(0, 30), k: +kr(mix, h).toFixed(2) }); }
      return aus;
    };
    const FARBEN = Object.keys((await import(join(WURZEL, 'kern/oberflaeche/farben.mjs'))).FARBEN);
    const p = await seite({ breite: 412, hoehe: 915 }); await rezeptAuf(p);
    await p.click('#main .uhr-sym'); await warte(400); await p.click('#uhr-gross .uhr-h[data-k="vor"]'); await warte(200); await p.click('#uhr-gross [data-a="uhr-einst"]'); await warte(300);
    const schlecht = [];
    for (const look of ['app', 'klar', 'nacht', 'kueche']) {
      await p.click(`#uhr-gross [data-a="uhr-look"][data-l="${look}"]`); await warte(150);
      const faelle = look === 'app' ? FARBEN.flatMap((f) => [[f, 'hell'], [f, 'dunkel']]) : [['braun', 'hell']];
      for (const [f, t] of faelle) {
        if (look === 'app') await p.evaluate(async ([f, t]) => { const { farbeSetzen } = await import('../kern/oberflaeche/farben.mjs'); farbeSetzen(document.documentElement, f, t, {}); }, [f, t]);
        const k = await p.evaluate(KONTRAST); const unter = k.filter((x) => x.k < 4.5);
        if (unter.length) schlecht.push(`${look}/${f}/${t}: ${unter.slice(0, 3).map((x) => `„${x.t}“ ${x.k}`).join(', ')}`);
        if (look !== 'app' || (f === 'braun' && t === 'hell')) ok(!unter.length && k.length > 20, `${look === 'app' ? 'Anzeige' : look}: ${k.length} Beschriftungen, alle ≥ 4,5:1 (kleinste ${Math.min(...k.map((x) => x.k)).toFixed(2)})`, unter.slice(0, 4).map((x) => `„${x.t}“ ${x.k}`).join(', '));
      }
    }
    ok(!schlecht.length, `Anzeige in jeder Farbe der App (${FARBEN.length} × hell/dunkel): alle Beschriftungen ≥ 4,5:1`, schlecht.slice(0, 4).join(' | '));
    await p.click('#uhr-gross [data-a="uhr-look"][data-l="app"]'); await p.click('#uhr-gross [data-a="uhr-blatt-zu"]'); await warte(200);
    await p.evaluate(async () => { const { farbeSetzen } = await import('../kern/oberflaeche/farben.mjs'); farbeSetzen(document.documentElement, 'braun', 'hell', {}); });   /* dunkle Schrift der App: die schwerste Lage auf Rot */
    await p.evaluate(() => { document.getElementById('uhr-gross').classList.add('klingelt'); document.getElementById('uhr-gross').style.animation = 'none'; }); await warte(100);
    let k = await p.evaluate(KONTRAST), min = Math.min(...k.map((x) => x.k)); ok(min >= 4.5, `beim Klingeln (rot): alle ≥ 4,5:1 (kleinste ${min.toFixed(2)})`);
    await p.evaluate(() => { const g = document.getElementById('uhr-gross'); g.style.background = '#6e0905'; }); k = await p.evaluate(KONTRAST); min = Math.min(...k.map((x) => x.k)); ok(min >= 4.5, `auch in der dunklen Phase des Blinkens (kleinste ${min.toFixed(2)})`);
    await p.context().close();
  } catch (f) { rot++; console.log('  ✗ ROT: Teil 5 abgebrochen — ' + f.message); }

  if (NUR.includes('6')) try {
    console.log('6 · APK (gestellt), Windows (gestellt), Kochansicht');
    const uhr = { t: { vor: 0, koch: 0 }, phase: 'vor', lauf: true, abVor: 5 * 60000 - 6000, modus: 'wecker', weck: { vor: 5, koch: 45 }, look: 'app', ton: 'alarm', vol: 50 };
    const p = await seite({ breite: 360, hoehe: 740, apk: true, uhr }); await warte(500);
    ok((await p.evaluate(() => window.__apk.some((x) => x.m === 'wach' && x.a?.an === true))), 'APK: Bildschirm an, solange die Uhr läuft (Plugin wach)');
    await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await warte(200);
    const pl = await p.evaluate(() => window.__apk.filter((x) => x.m === 'planen').pop()?.a);
    ok(pl && pl.wann > Date.now() && pl.wann - Date.now() < 6000 && pl.text.includes('Zubereitung'), 'APK im Hintergrund: Endzeit mit Text an Android (planen)', JSON.stringify(pl));
    await p.waitForSelector('#uhr-gross.klingelt', { timeout: 9000 }).catch(() => {}); await warte(500);
    ok(await p.evaluate(() => !!document.querySelector('#uhr-gross.klingelt') && !window.__apk.some((x) => x.m === 'klingel') && window.__ton.osz === 0), 'APK im Hintergrund: Zeit um – es klingelt nur die Meldung von Android, nicht die Seite');
    await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await warte(500);
    ok(await p.evaluate(() => window.__apk.some((x) => x.m === 'absagen')), 'APK wieder vorn: Meldung abgesagt, die App klingelt selbst');
    const kl = await p.evaluate(() => window.__apk.filter((x) => x.m === 'klingel').pop()?.a);
    ok(kl && kl.art === 'eigen' && /^UklGR/.test(kl.b64 || '') && Math.abs(kl.lautstaerke - 0.225) < 0.001, 'APK: Klingel als WAV auf dem Wecker-Kanal über Android, mit der Verstärkung des Reglers', JSON.stringify(kl && { art: kl.art, b: (kl.b64 || '').slice(0, 8), l: kl.lautstaerke }));
    ok((await p.evaluate(() => window.__ton.osz)) === 0, 'APK: kein zweiter Ton über die Seite');
    await p.click('#uhr-gross [data-a="uhr-aus"]'); await warte(200); ok(await p.evaluate(() => window.__apk.some((x) => x.m === 'stopp')), 'APK: „Aus“ stoppt die Klingel in Android');
    await p.click('#uhr-gross [data-a="uhr-einst"]'); await warte(300);
    ok(await p.evaluate(() => !!document.querySelector('#uhr-gross [data-a="uhr-ton"][data-t="geraet"]') && /meldet Android die Zeit mit Ton/.test(document.getElementById('uhr-hin-hg').textContent)), 'APK: „Weckton des Handys“ wählbar, Hinweis auf die Meldung im Hintergrund');
    await p.click('#uhr-gross [data-a="uhr-ton"][data-t="geraet"]'); await warte(300);
    ok(await p.evaluate(() => window.__apk.filter((x) => x.m === 'klingel').pop()?.a?.art === 'geraet'), 'APK: „Weckton des Handys“ geht an Android (RingtoneManager)');
    await p.evaluate(() => { const r = document.getElementById('uhr-vol'); r.value = '80'; r.dispatchEvent(new Event('input', { bubbles: true })); }); await warte(100);
    ok(await p.evaluate(() => Math.abs((window.__apk.filter((x) => x.m === 'lautstaerke').pop()?.a?.wert ?? -1) - 0.576) < 0.001), 'APK: Regler wirkt sofort in Android (0,576 bei 80 %)');
    await p.context().close();
    /* Windows: beim Klingeln holt die Seite das Fenster nach vorn – gestellt über eine abgefangene Anfrage */
    const k = await browser.newContext({ locale: 'de-DE', viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' }); await k.addInitScript(TON);
    const w = await k.newPage(); await w.route(/^https?:\/\/(?!localhost)/, (r) => r.abort()); await w.goto(ORT); await w.waitForSelector('#suchfeld'); await warte(500);
    const src = await readFile(join(WURZEL, 'neu/kochuhr.mjs'), 'utf8');
    ok(/if \(huelle\(\)\) fetch\('\/_vorn', \{ method: 'POST' \}\)/.test(src) && /const huelle = \(\) => location\.protocol === 'app:'/.test(src), 'Windows: beim Klingeln ruft die Seite app://paket/_vorn (Hülle nicht im Browser nachstellbar)');
    /* Kochansicht: Symbol neben dem Namen, Schritt-Wecker unverändert */
    await w.setViewportSize({ width: 412, height: 915 }); await warte(300); await rezeptAuf(w); await w.click('#main [data-a="kochen"]'); await warte(500);
    ok(!!(await w.$('#kochort .k-kopf .uhr-sym')), 'Kochansicht: das Uhr-Symbol steht im Kopf');
    await w.click('#kochort .uhr-sym'); await warte(400); ok(!!(await w.$('#uhr-gross')), 'Kochansicht: Tipp öffnet die große Uhr darüber');
    await w.click('#uhr-gross .uhr-h[data-k="koch"]'); await warte(200); await w.click('#uhr-gross [data-a="uhr-zu"] >> nth=0'); await warte(300);
    ok(!!(await w.$('#kochort .k-kopf .uhr-pille')) && !(await w.$('#uhr-flieg')), 'Kochansicht: Pille im Kopf, nichts schwebt darüber');
    const srcApp = await readFile(join(WURZEL, 'neu/app.mjs'), 'utf8');
    /* benannt nachgezogen (0.41.1): der Schritt-Wecker zählt jetzt über die Kochuhr und trägt beim Klingeln die Klasse „klingelt“ (smoke_neu_schritt_wecker) */
    ok(/const wecker = min \? `<button class="k-timer\$\{klingelt \? ' klingelt' : ''\}" data-a="wecker" data-min="\$\{min\}">/.test(srcApp), 'der Schritt-Wecker der Kochansicht (k-timer) bleibt derselbe Knopf');
    await k.close();
  } catch (f) { rot++; console.log('  ✗ ROT: Teil 6 abgebrochen — ' + f.message); }
} finally { await schluss(); }
