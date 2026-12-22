// Probe im echten Browser: das Handbuch (Klaus 22.12.2026) – Einleitung „Was das Rezeptbuch kann“, Themen nur mit Stichpunkten, Suchfeld,
// lädt erst beim Öffnen. Inhalt und Aktionsnamen prüft test/neu-handbuch.test.js.
// Aufruf: node tests/smoke_neu_handbuch.mjs   (WURZEL=<Ordner> prüft eine Kopie)
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'node:http'; import { spawn } from 'node:child_process'; import { readFile } from 'node:fs/promises'; import { extname, join } from 'node:path';
const WURZEL = process.env.WURZEL || process.cwd();
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, p)); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((ok) => srv.listen(0, ok));
const ORT = `http://localhost:${srv.address().port}/neu/?leer`;
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
const browser = await chromium.launch(); const fehler = [];
/* Eine Probe, die wirft, ist rot – nicht ein toter Lauf: Schlusszeile trotzdem drucken. */
const schluss = async (f) => { if (f) { rot++; console.log('  ✗ ROT: Absturz — ' + String(f?.message || f).split('\n')[0]); } await browser.close().catch(() => {}); srv.close(); console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0; };
process.on('unhandledRejection', schluss); process.on('uncaughtException', schluss);

async function seite(locale = 'de-DE', { breit = 390, finger = false, mitRezepten = false } = {}) {
  const k = await browser.newContext({ viewport: { width: breit, height: 800 }, serviceWorkers: 'block', locale, hasTouch: finger, isMobile: finger }), p = await k.newPage(), geladen = [];
  p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && fehler.push(m.text()));
  p.on('request', (r) => geladen.push(r.url()));
  await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await p.goto(mitRezepten ? ORT.replace('?leer', '') : ORT); await p.waitForSelector('.gruss'); return { p, k, geladen };
}
const handbuchOeffnen = async (p) => {
  await p.keyboard.press('Escape'); if (await p.locator('#leiste .fl-griff').isVisible()) await p.click('#leiste .fl-griff');
  await p.click('[data-a=geh][data-zu=werkstatt]');
  const kopf = p.locator('.gruppe[data-g=hilfe] [data-a=werk-auf]'); if (await kopf.getAttribute('aria-expanded') !== 'true') await kopf.click();
  await p.locator('.gruppe[data-g=hilfe] [data-a=handbuch]').click(); await p.waitForSelector('#handbuch');
};
const lage = (p) => p.evaluate(() => {
  const sicht = (e) => !!e && e.checkVisibility({ visibilityProperty: true });   /* getClientRects meldet auch Punkte in zugeklappten details */
  const th = [...document.querySelectorAll('#handbuch details')];
  return { themen: th.length, sichtbar: th.filter(sicht).length, offen: th.filter((d) => d.open).length, offenSichtbar: th.filter((d) => d.open && sicht(d)).map((d) => d.querySelector('summary').textContent),
    /* gemessen wird, was man SIEHT (getClientRects), nicht das Attribut hidden: eine CSS-Regel kann ein verborgenes li sichtbar lassen. */
    li: [...document.querySelectorAll('#handbuch li')].filter((l) => sicht(l)).map((l) => l.textContent),
    leer: sicht(document.getElementById('hb-leer')), einl: sicht(document.querySelector('.hb-einl')) };
});
const suche = async (p, t) => { await p.fill('#hb-suche', t); await p.waitForTimeout(60); return lage(p); };

try {
  console.log('1 · lädt erst beim Öffnen');
  let { p, k, geladen } = await seite();
  await p.waitForTimeout(1500);
  ok(!geladen.some((u) => /handbuch\.mjs/.test(u)), 'beim Start wird handbuch.mjs nicht geladen', geladen.filter((u) => /handbuch/.test(u)).join(' '));
  await handbuchOeffnen(p);
  ok(geladen.some((u) => /handbuch\.mjs/.test(u)), 'beim Öffnen wird handbuch.mjs geladen');

  console.log('2 · Einleitung und Stichpunkte');
  ok((await p.locator('.fenster h2').first().innerText()) === 'Handbuch', 'das Fenster heißt „Handbuch“');
  const einl = await p.evaluate(() => { const s = document.querySelector('.hb-einl'), d = document.querySelector('#handbuch details'); return { h: s?.querySelector('h3')?.textContent, n: s?.querySelectorAll('li').length || 0, vorn: !!s && !!d && s.getBoundingClientRect().top < d.getBoundingClientRect().top }; });
  ok(einl.h === 'Was das Rezeptbuch kann' && einl.n >= 8 && einl.n <= 12 && einl.vorn, 'ganz oben steht „Was das Rezeptbuch kann“ mit 8–12 Stichpunkten, vor den Themen', JSON.stringify(einl));
  const l0 = await lage(p);
  ok(l0.themen >= 15 && l0.offen === 0, 'darunter mindestens 15 Themen, alle eingeklappt', `${l0.themen} Themen, ${l0.offen} offen`);
  const form = await p.evaluate(() => ({ p: document.querySelectorAll('#handbuch details p').length, li: document.querySelectorAll('#handbuch details li').length, lang: [...document.querySelectorAll('#handbuch li')].map((l) => l.textContent).filter((t) => t.length > 140) }));
  ok(form.p === 0 && form.li >= 100 && !form.lang.length, 'die Themen tragen nur Stichpunkte (keine Absätze), keiner über 140 Zeichen', JSON.stringify(form).slice(0, 200));
  await p.locator('#handbuch summary').first().click();
  const auf = await p.evaluate(() => { const d = document.querySelector('#handbuch details[open]'); return d ? [...d.querySelectorAll('li')].filter((l) => l.getClientRects().length).length : 0; });
  ok(auf >= 3, 'ein Tipp klappt ein Thema auf und zeigt seine Stichpunkte', String(auf));
  await p.locator('#handbuch summary').first().click();

  console.log('3 · Suchfeld');
  const s1 = await suche(p, 'Kochuhr');
  ok(s1.offenSichtbar.includes('Kochuhr') && s1.sichtbar < s1.themen && s1.offen === s1.sichtbar, '„Kochuhr“ zeigt nur passende Themen, aufgeklappt', JSON.stringify(s1.offenSichtbar));
  ok(s1.li.length >= 5 && !s1.li.some((t) => /Fischladen/.test(t)), 'im Kochuhr-Thema stehen seine Punkte, Fremdes ist weg', String(s1.li.length));
  const s2 = await suche(p, 'verkleinern');
  ok(s2.li.length >= 1 && s2.li.every((t) => /verkleinern/i.test(t)) && s2.offenSichtbar.length >= 1, 'ein Wort zeigt nur die Punkte, in denen es steht', JSON.stringify(s2.li));
  const s3a = await suche(p, 'ziehen'), s3 = await suche(p, 'ziehen laden');
  ok(s3.li.length >= 1 && s3.li.length < s3a.li.length && s3.li.every((t) => /ziehen/i.test(t)), 'zwei Wörter: beide müssen passen (weniger Treffer als mit einem)', `${s3a.li.length} → ${s3.li.length}`);
  const s4 = await suche(p, 'xyzqq');
  ok(s4.sichtbar === 0 && s4.leer && !s4.einl, 'nichts passt → „Nichts gefunden.“, keine Themen', JSON.stringify(s4));
  const s5 = await suche(p, '');
  ok(s5.sichtbar === s5.themen && s5.offen === 0 && !s5.leer && s5.einl && s5.li.length === (await p.evaluate(() => [...document.querySelectorAll('#handbuch .hb-einl li')].length)), 'leeres Feld → alles wie vorher, eingeklappt', JSON.stringify({ ...s5, li: s5.li.length }));
  const s6 = await suche(p, 'BIBLIOTHEK');
  ok(s6.offenSichtbar.some((t) => /Bibliothek/.test(t)), 'Groß- und Kleinschreibung egal', JSON.stringify(s6.offenSichtbar));
  await k.close();

  console.log('4 · andere Sprachen');
  ({ p, k } = await seite('en-US')); await handbuchOeffnen(p);
  ok((await p.locator('.fenster h2').first().innerText()) === 'Manual' && (await p.locator('.hb-einl h3').innerText()) === 'What the recipe book can do' && (await p.getAttribute('#hb-suche', 'placeholder')) === 'Search the manual …', 'auf Englisch: Manual, „What the recipe book can do“, Suchfeld englisch');
  await k.close();
  ({ p, k } = await seite('fr-FR')); await handbuchOeffnen(p);
  const fr = await p.locator('.hb-einl h3').innerText();
  ok(fr === 'Ce que le livre de recettes sait faire', 'auf Französisch kommt die Einleitung aus der Tabelle', fr);
  await k.close();


  console.log('5 · Vorschau mit der Maus und mit der Tastatur, Zeigen (1280 px)');
  ({ p, k, geladen } = await seite('de-DE', { breit: 1280, mitRezepten: true })); await handbuchOeffnen(p);
  ok(!geladen.some((u) => /handbuch-bilder/.test(u)), 'beim Öffnen des Handbuchs lädt noch kein Vorschaubild');
  await p.locator('#handbuch summary', { hasText: 'Kochuhr' }).click();
  const zahnrad = p.locator('#handbuch li[data-hb]', { hasText: 'Zahnrad → Stoppuhr' });
  await zahnrad.locator('.hb-t').hover(); await p.waitForFunction(() => document.querySelector('#hb-vorschau img')?.complete && document.querySelector('#hb-vorschau img').naturalWidth > 0, null, { timeout: 4000 }).catch(() => {});
  const v1 = await p.evaluate(() => { const v = document.getElementById('hb-vorschau'), i = v?.querySelector('img'), r = v?.getBoundingClientRect(); return v && { offen: !v.hidden && r.width > 100, src: i.getAttribute('src'), b: i.naturalWidth, h: i.naturalHeight, drin: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight }; });
  ok(v1?.offen && /handbuch-bilder\/uhr-einst\.webp$/.test(v1.src) && v1.b === 480 && v1.h === 300 && v1.drin, 'Vorschau erscheint beim Überfahren: das Bild dieses Punkts (480 × 300), ganz im Fenster', JSON.stringify(v1));
  ok(geladen.filter((u) => /handbuch-bilder/.test(u)).length === 1, 'geladen wird nur das eine Bild, das gezeigt wird', String(geladen.filter((u) => /handbuch-bilder/.test(u)).length));
  await p.mouse.move(5, 790); await p.waitForTimeout(150);
  ok(await p.evaluate(() => document.getElementById('hb-vorschau').hidden), 'Maus weg → Vorschau weg');
  await p.fill('#hb-suche', 'verkleinern'); let fokus = '';
  for (let i = 0; i < 6 && !fokus; i++) { await p.keyboard.press('Tab'); fokus = await p.evaluate(() => document.activeElement?.closest('li[data-hb]') ? document.getElementById('hb-vorschau')?.querySelector('img')?.getAttribute('src') || 'ohne' : ''); }
  ok(/uhr-zu\.webp$/.test(fokus) && !(await p.evaluate(() => document.getElementById('hb-vorschau').hidden)), 'Tastatur: Fokus auf dem Punkt zeigt seine Vorschau', fokus);
  await p.fill('#hb-suche', 'Zahnrad');
  await zahnrad.locator('.hb-zeig').click();
  await p.waitForSelector('.hb-ring', { timeout: 6000 }).catch(() => {});
  const z1 = await p.evaluate(() => { const r = document.querySelector('.hb-ring')?.getBoundingClientRect(), e = document.querySelector('#uhr-gross [data-a=uhr-einst]')?.getBoundingClientRect(); return { toast: document.querySelector('#toast')?.textContent, uhr: !!document.querySelector('#uhr-gross'), fenster: !!document.getElementById('handbuch'), ring: !!r, drum: !!(r && e && r.left <= e.left && r.right >= e.right && r.top <= e.top && r.bottom >= e.bottom) }; });
  ok(!z1.fenster && z1.ring && z1.drum, 'Zeigen: das Handbuch geht zu, die große Uhr auf, ein roter Ring liegt um das Zahnrad', JSON.stringify(z1));
  await p.waitForTimeout(4400);
  ok(!(await p.locator('.hb-ring').count()), 'der Ring verschwindet nach etwa 4 s');
  await k.close();

  console.log('6 · Handy mit dem Finger: Tipp aufs Bild-Symbol, Zeigen öffnet die Leiste');
  ({ p, k } = await seite('de-DE', { finger: true, mitRezepten: true })); await handbuchOeffnen(p);
  await p.locator('#handbuch summary', { hasText: 'Kochuhr' }).tap();
  await p.locator('#handbuch li[data-hb]', { hasText: 'Zahnrad → Stoppuhr' }).locator('.hb-bild').tap(); await p.waitForTimeout(200);
  const v2 = await p.evaluate(() => { const v = document.getElementById('hb-vorschau'), r = v.getBoundingClientRect(); return { offen: !v.hidden, drin: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight }; });
  ok(v2.offen && v2.drin, 'ein Tipp aufs 🖼 zeigt die Vorschau, ganz auf dem Schirm', JSON.stringify(v2));
  await p.waitForTimeout(450);   /* ein zweiter Tipp innerhalb von 400 ms gilt als Teil des ersten (Fokus/Zeiger öffnen schon vor dem Klick) */
  await p.locator('#handbuch li[data-hb]', { hasText: 'Zahnrad → Stoppuhr' }).locator('.hb-bild').tap(); await p.waitForTimeout(150);
  ok(await p.evaluate(() => document.getElementById('hb-vorschau').hidden), 'noch ein Tipp aufs 🖼 schließt sie');
  await p.fill('#hb-suche', 'Kreativbuch');
  await p.locator('#handbuch li[data-hb]', { hasText: 'Rezepte anhaken' }).locator('.hb-zeig').tap();
  await p.waitForSelector('.hb-ring', { timeout: 6000 }).catch(() => {});
  const z2 = await p.evaluate(() => { const r = document.querySelector('.hb-ring')?.getBoundingClientRect(), e = [...document.querySelectorAll('[data-a=geh][data-zu=kreativ]')].find((x) => x.getClientRects().length)?.getBoundingClientRect(); return { ring: !!r, drum: !!(r && e && r.left <= e.left + 1 && r.right >= e.right - 1 && r.top <= e.top && r.bottom >= e.bottom), leiste: !!document.querySelector('#leiste.auf, #leiste[data-auf], #leiste .fl-menue') }; });
  ok(z2.ring && z2.drum, 'Zeigen am Handy: der Knopf in der fliegenden Leiste bekommt den Ring (die Leiste geht dafür auf)', JSON.stringify(z2));
  await k.close();

  console.log('7 · jeder Punkt mit Stelle: Seite geht auf, der Selektor trifft genau ein sichtbares Element, der Ring liegt darum');
  const lauf = await new Promise((fertig) => { let aus = ''; const c = spawn('node', ['tools/handbuch-bilder.mjs', '--pruefen'], { cwd: WURZEL, env: { ...process.env, WURZEL } }); c.stdout.on('data', (d) => { aus += d; }); c.stderr.on('data', (d) => { aus += d; }); c.on('close', (code) => fertig({ aus, code })); });
  const schl = (lauf.aus.trim().split('\n').pop() || ''), m = /(\d+) gut · (\d+) ROT/.exec(schl);
  ok(lauf.code === 0 && m && +m[1] >= 25 && m[2] === '0', 'jeder Punkt mit Stelle wird gefunden (Wache gegen veraltete Punkte)', schl + ' ' + lauf.aus.split('\n').filter((z) => /ROT:/.test(z)).slice(0, 3).join(' | '));

  ok(!fehler.length, 'keine Fehler auf der Seite', fehler.slice(0, 3).join(' | '));
} catch (f) { await schluss(f); }
if (!process.exitCode && process.exitCode !== 0) await schluss();
