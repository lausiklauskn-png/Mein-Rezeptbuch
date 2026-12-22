// Probe im echten Browser für Paket G (Klaus 08.12.2026, Tab S6 quer, APK 0.31.0):
// (1) Erste Schritte: kein Kacheltext läuft über seine Kachel – bei 320/412/800/1280/2000 px, Seitenleiste offen, in allen acht Sprachen,
//     mit 100, 130 und 150 % Schrift wie Androids Schriftgröße in der WebView (so sah Klaus es am Tablet; im Desktop-Browser passte es);
// (2) Seitenleiste frei in der Breite ziehbar (Maus und Finger), gemerkt nach dem Neuladen, Grenzen (Hälfte des Fensters, einklappen unter 120 px),
//     Doppelklick = Vorgabe, rechts liegende Leiste zieht andersherum, kein Querlaufen, der App-Name steht ganz;
// (4) „Drucken“ in der Navi: aufklappbar in Seitenleiste und fliegender Leiste, jeder Unterpunkt löst den vorhandenen Druckweg aus
//     (APK-Brücke „Drucken“ gestellt, so ist das gedruckte Dokument lesbar), „Dieses Rezept“ nur bei offenem Rezept.
// Aufruf: node tests/smoke_neu_navi.mjs   (am Gerät NICHT gemessen)
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd();
const NUR = process.env.NUR || '';   // z. B. NUR=2 – nur ein Teil
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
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
const aendere = (p, fnText) => p.evaluate(`${DB}(${fnText})`);

/** apk: Drucken-Brücke gestellt (das gedruckte HTML landet in window.__gedruckt). */
async function seite({ breite = 1280, hoehe = 800, sprache = 'de-DE', apk = false } = {}) {
  const k = await browser.newContext({ locale: sprache, viewport: { width: breite, height: hoehe }, serviceWorkers: 'block' });
  if (apk) await k.addInitScript(() => {
    window.__gedruckt = []; const datei = {};
    window.Capacitor = { isNativePlatform: () => true, isPluginAvailable: (n) => n === 'Drucken', Plugins: { App: { getLaunchUrl: async () => undefined, addListener: () => ({ remove() {} }) } },
      nativePromise: async (plugin, m, o) => {
        if (plugin !== 'Drucken') throw Object.assign(new Error(`"${plugin}" plugin is not implemented on android`), { code: 'UNIMPLEMENTED' });
        if (m === 'beginne') { const id = 'd' + Object.keys(datei).length; datei[id] = ''; return { id }; }
        if (m === 'teil') { datei[o.id] += o.text; return {}; }
        if (m === 'drucke') { window.__gedruckt.push(datei[o.id]); return { art: 'geoeffnet' }; }
        return {};
      } };
  });
  const p = await k.newPage(); p.fehler = []; p.on('pageerror', (e) => p.fehler.push(e.message));
  await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await p.goto(ORT); await p.waitForSelector('#suchfeld', { timeout: 30000 }); await warte(600);
  return p;
}
/** Wie Androids Schriftgröße in der WebView (textZoom): jede Schrift wächst um f, Breiten und Abstände in px bleiben. Von den Ausgangswerten aus gerechnet. */
const SCHRIFT = (f) => { const alle = [...document.querySelectorAll('#erste, #erste *')];
  for (const e of alle) if (!e.dataset.fs0) e.dataset.fs0 = getComputedStyle(e).fontSize;
  for (const e of alle) e.style.fontSize = parseFloat(e.dataset.fs0) * f + 'px'; };
const neuLaden = async (p) => { await p.reload(); await p.waitForSelector('#suchfeld', { timeout: 30000 }); await warte(600); };
const kopfB = (p) => p.evaluate(() => Math.round(document.getElementById('kopf').getBoundingClientRect().width));
const quer = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);

try {
  if (!NUR || NUR === '1') {
    console.log('1 · Erste Schritte: kein Kacheltext über den Rand (5 Breiten × 8 Sprachen × Schrift 100/130/150 %, Seitenleiste offen)');
    const SPR = ['de-DE', 'en-US', 'es-ES', 'fr-FR', 'it-IT', 'pt-PT', 'ru-RU', 'zh-CN'], fehl = [];
    let kacheln = 0, mitTresor = 0;
    for (const sprache of SPR) for (const breite of [320, 412, 800, 1280, 2000]) {
      const p = await seite({ breite, sprache });
      await p.waitForSelector('#erste .erste-k', { timeout: 8000 }).catch(() => {});
      for (const f of [1, 1.3, 1.5]) {   /* Android-Schriftgröße (textZoom, am Tablet „groß“): nur die Schrift wächst, die Kacheln nicht – so ragte „wiederherstellen“ bei Klaus hinaus */
      if (f > 1) await p.evaluate(SCHRIFT, f);
      const m = await p.evaluate(() => { const aus = []; let n = 0, tresor = 0;
        for (const k of document.querySelectorAll('#erste .erste-k')) { n++; if (k.dataset.a === 'erste-tresor') tresor++; const r = k.getBoundingClientRect();
          if (k.scrollWidth > k.clientWidth + 1 || k.scrollHeight > k.clientHeight + 1) aus.push(`${k.dataset.a}: Kachel ${k.clientWidth}×${k.clientHeight}, Inhalt ${k.scrollWidth}×${k.scrollHeight}`);
          for (const t of k.querySelectorAll('strong,small')) { const q = t.getBoundingClientRect(); if (q.right > r.right + 0.5 || q.left < r.left - 0.5 || q.bottom > r.bottom + 0.5 || t.scrollWidth > t.clientWidth + 1) aus.push(`${k.dataset.a} „${t.textContent}“ ragt hinaus (${Math.round(q.right - r.right)} px)`); } }
        const leiste = document.getElementById('kopf'); return { n, tresor, aus, rail: innerWidth >= 1000 ? !leiste.classList.contains('zu') : null }; });
      if (f === 1) { kacheln += m.n; mitTresor += m.tresor; }
      if (m.aus.length) fehl.push(`${sprache} ${breite} px Schrift ${f * 100} %: ${m.aus.join(' · ')}`);
      if (m.rail === false) fehl.push(`${sprache} ${breite} px: Seitenleiste nicht offen`);
      }
      await p.context().close();
    }
    ok(kacheln >= 40 * 4, 'Selbst-Riegel: in jedem Lauf stehen Kacheln da', `${kacheln} Kacheln`);
    ok(mitTresor === 40, 'Selbst-Riegel: die Tresor-Kachel ist in allen 40 Läufen dabei', String(mitTresor));
    ok(!fehl.length, 'kein Kacheltext breiter oder höher als seine Kachel', fehl.slice(0, 6).join(' | ') + (fehl.length > 6 ? ` … (+${fehl.length - 6})` : ''));
    const p = await seite({ breite: 1280 });
    const t = await p.evaluate(() => { const k = document.querySelector('#erste [data-a=erste-tresor]'); return k && { s: k.querySelector('strong').textContent, title: k.title }; });
    ok(t?.s === 'Aus dem Tresor holen', 'Tresor-Kachel: kurzer Titel', JSON.stringify(t));
    ok(/neueste Sicherung/.test(t?.title || ''), 'die lange Erklärung steht als Hinweis (title) daneben', JSON.stringify(t));
    await p.context().close();
  }

  if (!NUR || NUR === '2') {
    console.log('2 · Seitenleiste: Breite ziehen');
    let p = await seite({ breite: 1280 });
    const b0 = await kopfB(p);
    ok(b0 === 204, 'Vorgabe 204 px', String(b0));
    const n0 = await p.evaluate(() => { const n = document.querySelector('#kopf .rail-oben .name'); const r = n.getBoundingClientRect(), z = document.createRange(); z.selectNodeContents(n.firstChild); const tr = z.getBoundingClientRect();
      return { text: n.firstChild.textContent, ganz: tr.right <= r.right + 0.5 && n.scrollWidth <= n.clientWidth + 1, b: Math.round(r.width) }; });
    ok(n0.text === 'Mein Rezeptbuch' && n0.ganz, 'bei Vorgabebreite steht der App-Name ganz (nicht „Mei…“)', JSON.stringify(n0));
    const g = await p.evaluate(() => { const e = document.querySelector('#kopf .rail-breite'); if (!e) return null; const r = e.getBoundingClientRect(), k = document.getElementById('kopf').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, rand: Math.abs(r.left + r.width / 2 - k.right), h: r.height }; });
    ok(!!g, 'Griff am Rand der Seitenleiste vorhanden');
    if (g) {
      ok(g.rand <= 2 && g.h > 400, 'Griff sitzt am inneren Rand, über die ganze Höhe', JSON.stringify(g));
      const zieh = async (dx) => { await p.mouse.move(g.x, g.y); await p.mouse.down(); for (let i = 1; i <= 8; i++) await p.mouse.move(g.x + (dx * i) / 8, g.y); await p.mouse.up(); await warte(300); };
      await zieh(200);
      const b1 = await kopfB(p);
      ok(Math.abs(b1 - 404) <= 2, 'Maus: 200 px nach rechts → 404 px breit', String(b1));
      ok((await quer(p)) <= 0, 'kein Querlaufen nach dem Ziehen', String(await quer(p)));
      ok(!(await p.evaluate(() => document.getElementById('kopf').classList.contains('zu'))), 'ein Zug am Griff klappt die Leiste nicht zu und verschiebt sie nicht');
      ok((await p.evaluate(() => document.body.dataset.rail)) === 'l', 'die Leiste bleibt links (kein Seitenwechsel durch den Zug)');
      await warte(400); await neuLaden(p);
      ok(Math.abs((await kopfB(p)) - 404) <= 2, 'nach dem Neuladen gleich breit', String(await kopfB(p)));
      const e = await lies(p); ok(Math.abs((e?.einstellungen?.railBreite || 0) - 404) <= 2, 'gemerkt in den Einstellungen dieser App (railBreite)', String(e?.einstellungen?.railBreite));
      const g2 = await p.evaluate(() => { const r = document.querySelector('#kopf .rail-breite').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
      await p.mouse.move(g2.x, g2.y); await p.mouse.down(); await p.mouse.move(g2.x + 900, g2.y, { steps: 8 }); await p.mouse.up(); await warte(300);
      ok((await kopfB(p)) === 600, 'Grenze: höchstens die Hälfte des Fensters und rechts Platz für Liste und Rezept (600 von 1280)', String(await kopfB(p)));   /* benannt ersetzt 22.12.2026: bis dahin 640 = die Hälfte; dann blieb dem Rezept 160 px (Klaus' Foto vom Tab S6) */
      ok((await quer(p)) <= 0, 'kein Querlaufen bei der größten Breite');
      await p.setViewportSize({ width: 1000, height: 800 }); await warte(400);
      ok((await kopfB(p)) <= 500, 'schmaleres Fenster: die Leiste bleibt bei der Hälfte', String(await kopfB(p)));
      await p.setViewportSize({ width: 1280, height: 800 }); await warte(400);
      // Doppelklick = Vorgabe
      const g3 = await p.evaluate(() => { const r = document.querySelector('#kopf .rail-breite').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
      await p.mouse.click(g3.x, g3.y); await p.mouse.click(g3.x, g3.y); await warte(400);
      ok((await kopfB(p)) === 204, 'Doppelklick auf den Griff: zurück auf 204 px', String(await kopfB(p)));
      // Finger
      const fz = await p.evaluate(async () => { const e = document.querySelector('#kopf .rail-breite'), r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + 300;
        const pe = (typ, cx, ziel = e) => ziel.dispatchEvent(new PointerEvent(typ, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: cx, clientY: y, button: 0, buttons: typ === 'pointerup' ? 0 : 1 }));
        pe('pointerdown', x); await new Promise((g) => setTimeout(g, 600));   /* erst ruhig halten: länger als der Langdruck, der die Leiste verschiebt */
        let zieht = false; for (let i = 1; i <= 6; i++) { pe('pointermove', x + i * 20, document); await new Promise((g) => setTimeout(g, 16)); zieht ||= document.body.classList.contains('rail-zieht'); } pe('pointerup', x + 120, document);
        await new Promise((g) => setTimeout(g, 300)); return { b: Math.round(document.getElementById('kopf').getBoundingClientRect().width), zieht, seite: document.body.dataset.rail }; });
      ok(Math.abs(fz.b - 324) <= 2, 'Finger: halten, dann 120 px nach rechts → 324 px', JSON.stringify(fz));
      ok(!fz.zieht && fz.seite === 'l', 'Halten am Breiten-Griff startet nicht das Verschieben der Leiste', JSON.stringify(fz));
      // unter 120 px → eingeklappt, die gemerkte Breite bleibt
      const g4 = await p.evaluate(() => { const r = document.querySelector('#kopf .rail-breite').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
      await p.mouse.move(g4.x, g4.y); await p.mouse.down(); await p.mouse.move(g4.x - 260, g4.y, { steps: 8 }); await p.mouse.up(); await warte(400);
      ok(await p.evaluate(() => document.getElementById('kopf').classList.contains('zu')), 'unter 120 px gezogen: die Leiste klappt ein');
      ok((await kopfB(p)) === 62, 'eingeklappt 62 px wie bisher', String(await kopfB(p)));
      ok(!(await p.locator('#kopf .rail-breite').count()), 'eingeklappt: kein Breiten-Griff');
      await p.click('#kopf .rail-klapp'); await warte(400);
      ok(Math.abs((await kopfB(p)) - 324) <= 2, 'wieder ausgeklappt: die gemerkte Breite (324) ist zurück', String(await kopfB(p)));
      // Tastatur
      await p.focus('#kopf .rail-breite'); await p.keyboard.press('ArrowRight'); await warte(200);
      ok(Math.abs((await kopfB(p)) - 340) <= 2, 'Tastatur: Pfeil rechts +16 px', String(await kopfB(p)));
      // breiter Name
      await p.evaluate(() => { const n = document.querySelector('#kopf .rail-oben .name'); return n.getBoundingClientRect().height; }).then((h) => ok(h < 60, 'breite Leiste: der Name braucht nicht mehr als zwei Zeilen', String(h)));
    }
    await p.context().close();
    // rechts liegende Leiste zieht andersherum
    p = await seite({ breite: 1280 });
    await aendere(p, `(z) => ({ ...z, einstellungen: { ...z.einstellungen, railSeite: 'r' } })`); await neuLaden(p);
    ok((await p.evaluate(() => document.body.dataset.rail)) === 'r', 'Selbst-Riegel: Leiste rechts');
    const gr = await p.evaluate(() => { const e = document.querySelector('#kopf .rail-breite'); if (!e) return null; const r = e.getBoundingClientRect(), k = document.getElementById('kopf').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, rand: Math.abs(r.left + r.width / 2 - k.left) }; });
    ok(gr && gr.rand <= 2, 'rechts: der Griff sitzt am linken (inneren) Rand', JSON.stringify(gr));
    if (gr) { await p.mouse.move(gr.x, gr.y); await p.mouse.down(); await p.mouse.move(gr.x - 150, gr.y, { steps: 8 }); await p.mouse.up(); await warte(300);
      ok(Math.abs((await kopfB(p)) - 354) <= 2, 'rechts: 150 px nach links → 354 px', String(await kopfB(p))); ok((await quer(p)) <= 0, 'rechts: kein Querlaufen'); }
    ok(!p.fehler.length, 'keine Skriptfehler', p.fehler.join(' | '));
    await p.context().close();
  }

  if (!NUR || NUR === '4') {
    console.log('4 · „Drucken“ in der Navi');
    let p = await seite({ breite: 1280, apk: true });
    ok(await p.locator('#kopf .dr-kopf').count() === 1, 'Seitenleiste: Eintrag „Drucken“ vorhanden');
    if (await p.locator('#kopf .dr-kopf').count()) {
      ok((await p.locator('#kopf .dr-kopf span.t').innerText()) === 'Drucken', 'beschriftet „Drucken“');
      ok(!(await p.locator('#kopf [data-druck]').count()), 'zugeklappt: keine Unterpunkte');
      await p.click('#kopf .dr-kopf'); await warte(200);
      ok((await p.getAttribute('#kopf .dr-kopf', 'aria-expanded')) === 'true', 'klappt auf (aria-expanded)');
      const punkte = await p.$$eval('#kopf [data-druck]', (l) => l.map((b) => b.dataset.druck));
      ok(['buch', 'einkauf', 'plan', 'kreativ'].every((x) => punkte.includes(x)), 'Unterpunkte Buch, Einkaufsliste, Wochenplan, Kreativbuch', punkte.join(','));
      ok(punkte.includes('rezept'), 'breiter Start: rechts steht ein Rezept, also „Dieses Rezept“', punkte.join(','));
      ok(!punkte.includes('karte'), 'ohne Event-Ordner mit Rezepten keine Menükarte', punkte.join(','));
      const vorher = await p.evaluate(() => window.__gedruckt.length);
      // Einkauf leer → die vorhandene Meldung des Druckwegs
      await p.click('#kopf [data-druck=einkauf]'); await warte(300);
      ok(/nichts Offenes/.test(await p.locator('#toast').innerText()), 'Einkaufsliste leer: die Meldung des vorhandenen Druckwegs', await p.locator('#toast').innerText());
      await p.click('#kopf [data-druck=plan]'); await warte(300);
      ok(/nichts geplant/.test(await p.locator('#toast').innerText()), 'Wochenplan leer: die Meldung des vorhandenen Druckwegs', await p.locator('#toast').innerText());
      ok((await p.evaluate(() => window.__gedruckt.length)) === vorher, 'leer: nichts gedruckt');
      // Daten: Einkauf, Plan, Event-Ordner mit zwei Rezepten
      await aendere(p, `(z) => { const r = z.zustand.rezepte.filter((x) => x.name), heute = new Date(), iso = heute.getFullYear() + '-' + String(heute.getMonth() + 1).padStart(2, '0') + '-' + String(heute.getDate()).padStart(2, '0');
        const ord = { id: 'o1', name: 'Sommerfest', event: { datum: iso } };
        return { ...z, zustand: { ...z.zustand, einkauf: { ...(z.zustand.einkauf || {}), posten: z.zustand.einkauf?.posten || [], eigene: [{ id: 'e1', text: 'Probe-Zitronen' }] }, plan: { [iso]: [r[0].uid] }, ordner: [ord], rezepte: z.zustand.rezepte.map((x) => (x.uid === r[1].uid || x.uid === r[2].uid ? { ...x, folder: 'o1' } : x)) } }; }`);
      await neuLaden(p); await p.click('#kopf .dr-kopf'); await warte(200);
      const druckt = async (sel) => { const n = await p.evaluate(() => window.__gedruckt.length); await p.click(sel); for (let i = 0; i < 30; i++) { await warte(100); const m = await p.evaluate(() => window.__gedruckt.length); if (m > n) return p.evaluate(() => window.__gedruckt.at(-1)); } return ''; };
      let d = await druckt('#kopf [data-druck=einkauf]'); ok(/Einkaufsliste/.test(d) && /Probe-Zitronen/.test(d), 'Einkaufsliste: druckt die Liste (über den vorhandenen Weg)', d.slice(0, 80));
      d = await druckt('#kopf [data-druck=plan]'); ok(/Wochenplan/.test(d), 'Wochenplan: druckt den Plan der Woche', d.slice(0, 80));
      ok(await p.locator('#kopf [data-druck=karte]').count() === 1, 'mit Event-Ordner: „Menükarte · Sommerfest“ steht da');
      d = await druckt('#kopf [data-druck=karte]'); ok(/Sommerfest/.test(d), 'Menükarte: druckt die Karte des Ordners', d.slice(0, 80));
      await p.click('#kopf [data-druck=buch]'); await warte(300);
      ok(/Buch als PDF/.test(await p.locator('.fenster h2, #fenster h2').first().innerText().catch(() => '')), 'Buch als PDF: öffnet das vorhandene Buch-Fenster');
      await p.keyboard.press('Escape'); await warte(200); if (await p.locator('.fenster [data-a=fenster-zu]').count()) await p.locator('.fenster [data-a=fenster-zu]').first().click(); await warte(200);
      // Rezept offen (ein anderes als das erste)
      await p.locator('.md-liste .karte').nth(3).click(); await warte(400); const name = await p.locator('.md-detail .tzeile h1').innerText(); await warte(200);
      if (!(await p.locator('#kopf [data-druck]').count())) await p.click('#kopf .dr-kopf');
      ok(await p.locator('#kopf [data-druck=rezept]').count() === 1, 'Rezept offen: „Dieses Rezept“ steht da');
      d = await druckt('#kopf [data-druck=rezept]'); ok(!!name && d.includes(name), 'Dieses Rezept: druckt genau das gezeigte Rezept', name + ' · ' + d.slice(0, 60));
      await p.click('#kopf .rail-n[data-zu=werkstatt]'); await warte(300); if (!(await p.locator('#kopf [data-druck]').count())) await p.click('#kopf .dr-kopf'); await warte(100);
      ok(!(await p.locator('#kopf [data-druck=rezept]').count()) && (await p.locator('#kopf [data-druck=buch]').count()) === 1, 'Einstellungen: kein Rezept zu sehen, also kein „Dieses Rezept“');
      await p.click('#kopf [data-druck=kreativ]'); await warte(300);
      ok((await p.getAttribute('#kopf .rail-n[data-zu=kreativ]', 'aria-current')) === 'page', 'Kreativbuch & Food-Zine: führt zum Kreativbuch');
      // eingeklappt: Aufklappen öffnet die Leiste
      await p.click('#kopf .rail-klapp'); await warte(200); if (await p.locator('#kopf [data-druck]').count()) await p.click('#kopf .dr-kopf'); await warte(100);
      await p.click('#kopf .dr-kopf'); await warte(300);
      ok(!(await p.evaluate(() => document.getElementById('kopf').classList.contains('zu'))), 'eingeklappte Leiste: „Drucken“ klappt sie aus');
      ok(!p.fehler.length, 'keine Skriptfehler', p.fehler.join(' | '));
    }
    await p.context().close();
    // fliegende Leiste (schmal) und Englisch
    p = await seite({ breite: 412, sprache: 'en-US', apk: true });
    await p.click('#leiste .fl-griff'); await warte(200);
    ok(await p.locator('#leiste .dr-kopf').count() === 1, 'fliegende Leiste: Eintrag vorhanden');
    if (await p.locator('#leiste .dr-kopf').count()) {
      ok(/Print/.test(await p.locator('#leiste .dr-kopf').innerText()), 'Englisch: „Print“', await p.locator('#leiste .dr-kopf').innerText());
      await p.click('#leiste .dr-kopf'); await warte(200);
      const punkte = await p.$$eval('#leiste [data-druck]', (l) => l.map((b) => b.dataset.druck));
      ok(punkte.includes('buch') && punkte.includes('einkauf'), 'fliegende Leiste: Unterpunkte da', punkte.join(','));
      ok(!punkte.includes('rezept'), 'schmaler Start: kein Rezept offen, also kein „This recipe“', punkte.join(','));
      ok((await p.locator('#leiste [data-druck=einkauf]').innerText()).trim() === 'Shopping list', 'Unterpunkte englisch', await p.locator('#leiste [data-druck=einkauf]').innerText());
      ok((await quer(p)) <= 0, 'schmal: kein Querlaufen');
    }
    await p.context().close();
  }
} catch (f) { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); }
await schluss();
