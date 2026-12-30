// Probe im echten Browser für Paket K (Klaus 21.12.2026): Läden der Einkaufsliste als eigene Listen, Zutaten ziehen (in einen anderen Laden,
// eine andere Warengruppe, an eine andere Stelle), ein Gericht auf einen Laden ziehen, Notieren je Laden, Umbenennen und Löschen, Druck nach
// Läden – und das Rand-Mitscrollen beim Ziehen (Klaus' Fehler: „bei langer Liste kann man nichts nach oben setzen“).
// 1280 px mit der Maus (Spalten nebeneinander), 360 px mit dem Finger über CDP (untereinander, Langdruck, von unten nach oben).
// Aufruf: node tests/smoke_neu_einkauf_laeden.mjs · WURZEL=<Kopie>   (am Gerät NICHT gemessen)
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd();
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, p)); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const ORT = `http://localhost:${srv.address().port}/neu/`;
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
let browser;
const schluss = async () => { try { await browser?.close(); } catch { /* schon zu */ } srv.close(); console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0; };
process.on('unhandledRejection', async (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); await schluss(); });
browser = await chromium.launch(); const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const idb = (p, was, z) => p.evaluate(async ([was, z]) => { const d = await new Promise((g, s) => { const a = indexedDB.open('KuechenKern-rezeptbuch', 1); a.onsuccess = () => g(a.result); a.onerror = () => s(a.error); });
  return new Promise((g, s) => { const t = d.transaction('zustand', was === 'lies' ? 'readonly' : 'readwrite'); const o = t.objectStore('zustand');
    if (was === 'lies') { const a = o.get('alles'); a.onsuccess = () => g(a.result); a.onerror = () => s(a.error); } else { o.put(z, 'alles'); t.oncomplete = () => g(); t.onerror = () => s(t.error); } }); }, [was, z]);
const stand = async (p) => { for (let i = 0; i < 40; i++) { const z = await idb(p, 'lies'); if (z?.zustand) return z; await warte(150); } return null; };
const standWenn = async (p, pruef) => { let z = await stand(p); for (let i = 0; i < 40 && !pruef(z.zustand.einkauf); i++) { await warte(100); z = await stand(p); } return z.zustand.einkauf; };
const geh = async (p, z) => { await p.keyboard.press('Escape'); if (await p.locator(`.rail-n[data-zu=${z}]`).count()) { await p.click(`.rail-n[data-zu=${z}]`); return; } if (await p.locator('#leiste .fl-griff').count()) await p.click('#leiste .fl-griff'); await p.click(`#leiste [data-zu=${z}]`); };
const GERICHTE = ['Bandnudeln mit Lachs', 'Rotbarschfilet mit Möhren und Senfcreme', 'Ratatouille', 'Bärlauchsuppe', 'Szegediner Gulasch', 'Gnocchi-Brokkoli-Auflauf', 'Linsen-Curry mit Kokosmilch', 'Gebratener Reis', 'Couscous-Salat', 'Klassischer Kartoffelgratin', 'Gemüsesuppe mit Fleisch', 'Bolognese-Sauce mit frischem Gemüse'];
/* Gestellt: zwölf Gerichte auf der Liste (lang), zwei Läden im ALTEN Format (nur Gruppenfolgen, kein zuLaden). */
async function seite(breite, hoehe, handy, extra = {}) {
  const k = await browser.newContext({ locale: 'de-DE', viewport: { width: breite, height: hoehe }, serviceWorkers: 'block', hasTouch: handy, isMobile: handy });
  const p = await k.newPage(); p.fehler = []; p.geladen = []; p.on('pageerror', (e) => p.fehler.push(e.message)); p.on('request', (q) => p.geladen.push(q.url()));
  await p.goto(ORT); await p.waitForSelector('#suchfeld', { timeout: 30000 }); await warte(800);
  const z = await stand(p), uid = (n) => z.zustand.rezepte.find((r) => r.name === n)?.uid;
  z.zustand.einkauf = { posten: GERICHTE.map((n) => ({ uid: uid(n), portionen: 4 })).filter((x) => x.uid), haken: {}, eigene: [], laeden: { Supermarkt: ['gemuese', 'fleisch'], Fischladen: ['fleisch', 'gemuese'] }, laden: 'Fischladen', ...extra };
  await idb(p, 'schreibe', z); p.geladen = []; await p.reload(); await p.waitForSelector('#suchfeld'); await warte(900); p.vorEinkauf = p.geladen.some((u) => u.includes('einkauf-ziehen')); await geh(p, 'einkauf'); await p.waitForSelector('.ek-laden, .ek-gruppe'); await warte(300);
  return { p, k, cdp: handy ? await k.newCDPSession(p) : null, uid };
}
const laden = (p, l) => p.locator(`.ek-laden[data-l="${l}"]`);
const zeileK = (p, text) => p.locator('.ek-laden .ek-zeile', { hasText: text }).first().getAttribute('data-k');
const mitteVon = (p, sel) => p.locator(sel).first().evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, t: r.top, b: r.bottom, l: r.left, r: r.right, w: r.width, h: r.height }; });
const oben = (p, sel, y) => p.locator(sel).first().evaluate((e, y) => scrollBy(0, e.getBoundingClientRect().top - y), y).then(() => warte(100));
const zeileSel = (k) => `.ek-laden .ek-zeile[data-k="${k}"]`;
const ladenVonK = async (p, k) => p.locator(zeileSel(k)).first().evaluate((e) => e.closest('.ek-laden')?.dataset.l);
const gruppeVonK = async (p, k) => p.locator(zeileSel(k)).first().evaluate((e) => e.closest('.ek-gruppe')?.dataset.g);
const rollStand = (p) => p.evaluate(() => { let t = (document.scrollingElement || document.documentElement).scrollTop; for (const e of document.querySelectorAll('#main, .haupt, main')) t += e.scrollTop; return Math.round(t); });
async function mausZug(p, von, nach, { halten = 0, schritte = 10 } = {}) {
  await p.mouse.move(von.x, von.y); await p.mouse.down(); await p.mouse.move(von.x + 3, von.y + 4); await p.mouse.move(von.x + 6, von.y + 8);
  for (let i = 1; i <= schritte; i++) await p.mouse.move(von.x + (nach.x - von.x) * i / schritte, von.y + (nach.y - von.y) * i / schritte);
  if (halten) { const ende = Date.now() + halten; while (Date.now() < ende) { await p.mouse.move(nach.x, nach.y + (Date.now() % 2)); await warte(60); } }
}
const finger = (cdp, type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });

const NUR = process.env.NUR ? process.env.NUR.split(',') : null; const lauf = (n) => !NUR || NUR.includes(String(n));
const block = async (n, f) => { if (!lauf(n)) return; try { await f(); } catch (x) { rot++; console.log('  ✗ ROT: Absturz — ' + (x?.message || x).split('\n')[0]); } };
let p, k, cdp, von, nach, e, a, b, t;
try {
  await block('A', async () => {
  console.log('1 · 1280 px: alte Daten, Spalten nebeneinander');
  ({ p, k } = await seite(1280, 820, false));
  ok(!p.vorEinkauf, 'der Start lädt den Baustein fürs Ziehen nicht (erst die Einkaufsliste)');
  ok(p.geladen.some((u) => u.includes('einkauf-ziehen')), 'mit der Einkaufsliste ist er geladen');
  ok(await p.locator('.ek-laden').count() === 2, 'beide Läden aus den alten Daten stehen da, jeder als eigene Liste', String(await p.locator('.ek-laden').count()));
  ok(await laden(p, 'Fischladen').locator('.ek-zeile').count() === 0 && await laden(p, 'Supermarkt').locator('.ek-zeile').count() > 30, 'ohne Zuordnung steht alles im ersten Laden (Übernahme ohne Verlust)', String(await laden(p, 'Supermarkt').locator('.ek-zeile').count()));
  ok((await laden(p, 'Supermarkt').locator('.ek-gruppe').evaluateAll((g) => g.map((x) => x.dataset.g))).slice(0, 2).join() === 'gemuese,fleisch', 'die Gruppenfolge des Ladens aus den alten Daten bleibt');
  a = await mitteVon(p, '.ek-laden[data-l="Supermarkt"]'); b = await mitteVon(p, '.ek-laden[data-l="Fischladen"]');
  ok(Math.abs(a.t - b.t) < 2 && b.l >= a.r - 1, 'breit: die Läden stehen nebeneinander', `${a.t}/${b.t} ${a.r}/${b.l}`);
  ok(a.w >= 280 && b.w >= 280, 'breit: jede Spalte mindestens 280 px', `${a.w} ${b.w}`);

  console.log('2 · Maus: Zutat in einen anderen Laden, eine andere Gruppe, an eine andere Stelle');
  const lachs = await zeileK(p, 'Lachs'); const grVor = await gruppeVonK(p, lachs);
  await oben(p, zeileSel(lachs), 600); von = await mitteVon(p, zeileSel(lachs)); nach = { x: (await mitteVon(p, '.ek-laden[data-l="Fischladen"]')).x, y: von.y };   /* seitlich in die leere Spalte, weit unter ihrem Inhalt */
  await mausZug(p, von, nach); ok(await laden(p, 'Fischladen').evaluate((e) => e.classList.contains('ek-ziel-in')), 'ein Rahmen zeigt, in welchen Laden es fällt – auch weit unter dem Inhalt einer kurzen Spalte'); await p.mouse.up(); await warte(200);
  e = await standWenn(p, (x) => x.zuLaden?.[lachs]);
  ok(e.zuLaden?.[lachs] === 'Fischladen' && await ladenVonK(p, lachs) === 'Fischladen', 'Lachs steht jetzt im Fischladen, gespeichert', JSON.stringify(e.zuLaden));
  ok(await gruppeVonK(p, lachs) === grVor && !e.haken[lachs], 'seine Warengruppe bleibt, und das Ziehen hat nicht abgehakt', `${grVor} → ${await gruppeVonK(p, lachs)}`);
  /* andere Gruppe: die erste Zeile der Gruppe „gemuese“ auf die Gruppe „fleisch“ */
  const gem = await laden(p, 'Supermarkt').locator('.ek-gruppe[data-g="gemuese"] .ek-zeile').last().getAttribute('data-k');
  await oben(p, '.ek-laden[data-l="Supermarkt"] .ek-gruppe[data-g="fleisch"]', 300); von = await mitteVon(p, zeileSel(gem)); nach = await mitteVon(p, '.ek-laden[data-l="Supermarkt"] .ek-gruppe[data-g="fleisch"] h3');
  await mausZug(p, von, nach); await p.mouse.up(); await warte(200); e = await standWenn(p, (x) => x.zuGruppe?.[gem]);
  ok(e.zuGruppe?.[gem] === 'fleisch' && await gruppeVonK(p, gem) === 'fleisch', 'eine Zutat in eine andere Warengruppe gezogen: dort steht sie, gespeichert', `${gem}: ${JSON.stringify(e.zuGruppe)}`);
  /* Reihenfolge: die dritte Zeile der Gemüse-Gruppe vor die erste */
  const reihe0 = await laden(p, 'Supermarkt').locator('.ek-gruppe[data-g="gemuese"] .ek-zeile').evaluateAll((z) => z.map((x) => x.dataset.k));
  await oben(p, '.ek-laden[data-l="Supermarkt"] .ek-gruppe[data-g="gemuese"]', 120);
  von = await mitteVon(p, zeileSel(reihe0[2])); const erste = await mitteVon(p, zeileSel(reihe0[0])); nach = { x: erste.x, y: erste.t + 4 };
  await mausZug(p, von, nach); ok(await p.locator(zeileSel(reihe0[0])).evaluate((z) => z.classList.contains('ek-ziel-vor')), 'ein Strich zeigt, wohin die Zeile fällt'); await p.mouse.up(); await warte(200);
  let reihe1 = await laden(p, 'Supermarkt').locator('.ek-gruppe[data-g="gemuese"] .ek-zeile').evaluateAll((z) => z.map((x) => x.dataset.k));
  ok(reihe1[0] === reihe0[2] && reihe1[1] === reihe0[0], 'an eine andere Stelle in der Gruppe gezogen: sie steht dort', reihe1.slice(0, 3).join(','));

  console.log('3 · Ein Klick hakt weiter ab; Notieren je Laden');
  const zw = reihe1[3]; await p.locator(zeileSel(zw)).click(); e = await standWenn(p, (x) => x.haken?.[zw]);
  ok(!!e.haken[zw] && await p.locator(zeileSel(zw) + '.ok').count() === 1, 'ein kurzer Klick hakt ab');
  await p.locator('.ek-laden[data-l="Fischladen"] [data-form=ek-eigen] input').fill('Dorade'); await p.keyboard.press('Enter'); await warte(200);
  await p.locator('.ek-laden[data-l="Supermarkt"] [data-form=ek-eigen] input').fill('Küchenrolle'); await p.keyboard.press('Enter'); await warte(200);
  ok(await laden(p, 'Fischladen').locator('.ek-zeile', { hasText: 'Dorade' }).count() === 1 && await laden(p, 'Supermarkt').locator('.ek-zeile', { hasText: 'Dorade' }).count() === 0, 'im Fischladen notiert → steht im Fischladen');
  ok(await laden(p, 'Supermarkt').locator('.ek-zeile', { hasText: 'Küchenrolle' }).count() === 1 && await laden(p, 'Fischladen').locator('.ek-zeile', { hasText: 'Küchenrolle' }).count() === 0, 'im Supermarkt notiert → steht im Supermarkt');
  e = await standWenn(p, (x) => x.eigene?.length === 2); const dor = e.eigene.find((x) => x.text === 'Dorade');
  ok(dor && e.zuLaden['eig:' + dor.id] === 'Fischladen', 'die Zuordnung des selbst notierten Postens ist gespeichert', JSON.stringify(e.zuLaden));

  console.log('4 · Vier Läden, nichts gequetscht: was nicht daneben passt, steht darunter (Klaus 30.12.2026)');
  for (const n of ['Wochenmarkt', 'Bäcker']) { await p.click('[data-a=ek-laden-neu]'); await p.fill('[data-form=laden] input', n); await p.click('[data-form=laden] button[type=submit]'); await warte(200); }
  const sp = await p.locator('.ek-laden').evaluateAll((l) => l.map((x) => { const r = x.getBoundingClientRect(); return { t: Math.round(r.top), w: Math.round(r.width), l: Math.round(r.left), r: Math.round(r.right), b: Math.round(r.bottom) }; }));
  ok(sp.length === 4 && sp.every((x, i) => sp.every((y, j) => i === j || x.r <= y.l || y.r <= x.l || x.b <= y.t || y.b <= x.t)) && sp.filter((x) => x.t === sp[0].t).length >= 2, 'vier Läden: nebeneinander, was passt, der Rest darunter, keiner auf einem anderen', JSON.stringify(sp));
  ok(sp.every((x) => x.w >= 280), 'keine Spalte schmaler als 280 px', JSON.stringify(sp.map((x) => x.w)));
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'die Seite läuft nicht quer');
  ok(sp.every((x) => x.r <= 1280 + 1), 'kein Laden ist am Rand abgeschnitten', JSON.stringify(sp.map((x) => x.r)));
  /* Ein Gericht oben auf einen Laden ziehen: alle seine Zutaten dorthin */
  await p.evaluate(() => scrollTo(0, 0)); const chip = await mitteVon(p, '.quelle-chip:has-text("Ratatouille")');
  await p.locator('.ek-laden[data-l="Wochenmarkt"]').scrollIntoViewIfNeeded(); await p.evaluate(() => scrollTo(0, 0)); nach = await mitteVon(p, '.ek-laden[data-l="Wochenmarkt"] .ek-laden-kopf');
  await mausZug(p, chip, nach); await p.mouse.up(); await warte(300); e = await standWenn(p, (x) => Object.values(x.zuLaden || {}).includes('Wochenmarkt'));
  const aufWm = Object.entries(e.zuLaden).filter(([, v]) => v === 'Wochenmarkt').length;
  ok(aufWm >= 4 && await laden(p, 'Wochenmarkt').locator('.ek-zeile').count() === aufWm, 'ein Gericht auf einen Laden gezogen: seine Zutaten stehen dort', String(aufWm));

  console.log('5 · Umbenennen und Löschen');
  await p.click('.ek-laden[data-l="Fischladen"] [data-a=ek-laden-menue]'); await p.fill('[data-form=laden-um] input', 'Fischhändler'); await p.click('[data-form=laden-um] button[type=submit]'); await warte(200);
  e = await standWenn(p, (x) => x.laeden?.['Fischhändler']);
  ok(Object.keys(e.laeden).join() === 'Supermarkt,Fischhändler,Wochenmarkt,Bäcker' && e.zuLaden[lachs] === 'Fischhändler' && e.laeden['Fischhändler'].join() === 'fleisch,gemuese', 'umbenannt: Platz, Gruppenfolge und Zutaten ziehen mit', Object.keys(e.laeden).join());
  await p.click('.ek-laden[data-l="Wochenmarkt"] [data-a=ek-laden-menue]'); await p.click('[data-a=ek-laden-weg]');
  ok(/zurück in „Supermarkt“/.test(await p.locator('.fenster').innerText()), 'Löschen fragt vorher und sagt, wohin die Zutaten gehen', await p.locator('.fenster').innerText());
  await p.click('[data-a=ja]'); await warte(200); e = await standWenn(p, (x) => !x.laeden?.Wochenmarkt);
  ok(!e.laeden.Wochenmarkt && !Object.values(e.zuLaden).includes('Wochenmarkt') && await laden(p, 'Wochenmarkt').count() === 0, 'gelöscht: seine Zutaten stehen wieder im ersten Laden');

  console.log('6 · Druck nach Läden, Sicherung trägt die Zuordnung');
  await p.evaluate(() => { window.__gedruckt = 0; const alt = HTMLIFrameElement.prototype.__lookupGetter__('contentWindow'); Object.defineProperty(HTMLIFrameElement.prototype, 'contentWindow', { get() { const w = alt.call(this); if (w && this.hasAttribute('data-kern-druck')) w.print = () => { window.__gedruckt++; }; return w; } }); });
  await p.click('.ueber [data-a=ek-drucken]'); await p.waitForFunction(() => window.__gedruckt === 1, null, { timeout: 10000 }).catch(() => {});
  const html = await p.evaluate(() => [...document.querySelectorAll('iframe[data-kern-druck]')].pop()?.srcdoc || '');
  const iS = html.indexOf('<h2 class="abschnitt">Supermarkt'), iF = html.indexOf('<h2 class="abschnitt">Fischhändler'), iD = html.indexOf('Dorade');
  ok(iS > 0 && iF > iS && iD > iF, 'gedruckt wird je Laden unter seiner eigenen Überschrift, die Dorade beim Fischhändler', `${iS} ${iF} ${iD}`);
  ok(!html.includes('Küchenrolle') || html.indexOf('Küchenrolle') < iF, 'die Küchenrolle steht beim Supermarkt');
  const { schreibe } = await import(join(WURZEL, 'kern/sicherung/sicherung.mjs')); const sich = schreibe((await stand(p)).zustand);
  ok(sich.einkauf?.zuLaden?.[lachs] === 'Fischhändler' && sich.einkauf?.zuGruppe?.[gem] === 'fleisch' && Array.isArray(sich.einkauf?.reihen?.Supermarkt), 'die Sicherung trägt Zuordnung, Gruppe und Reihenfolge');
  ok(p.fehler.length === 0, 'keine Fehler auf der Seite', p.fehler.join(' | '));
  await k.close(); });

  await block('B', async () => {
  console.log('7 · 1280 px, kurzes Fenster: Mitscrollen beim Ziehen mit der Maus');
  ({ p, k } = await seite(1280, 520, false));
  /* zuerst das Gruppen-Ziehen (gz, auch für Kategorien und Ordner) – das gab es vorher schon, ohne Mitscrollen (Klaus' Fehler) */
  const gsel = (await p.locator('.ek-laden').count()) ? '.ek-laden[data-l="Supermarkt"] ' : '';
  const letzteGr = await p.locator(gsel + '.ek-gruppe').last().getAttribute('data-g');
  await p.locator(`${gsel}.ek-gruppe[data-g="${letzteGr}"] h3`).scrollIntoViewIfNeeded(); const r0 = await rollStand(p); const h3 = await mitteVon(p, `${gsel}.ek-gruppe[data-g="${letzteGr}"] h3`);
  ok(r0 > 400, 'Ausgangslage: die Liste ist so lang, dass unten gescrollt werden musste', String(r0));
  await p.mouse.move(h3.x, h3.y); await p.mouse.down(); await warte(400); { const ende = Date.now() + 4000; let i = 0; while (Date.now() < ende) { await p.mouse.move(h3.x, 8 + (i++ % 2)); await warte(60); } }
  const r1 = await rollStand(p); const lage = await p.evaluate(() => { const z = document.querySelector('.ek-gruppe.zieht'); return z ? Math.round(z.getBoundingClientRect().top) : null; });
  ok(lage != null && lage > -80 && lage < 120, 'die gezogene Gruppe bleibt beim Mitscrollen unter dem Zeiger', String(lage));
  const g1 = await mitteVon(p, gsel + '.ek-gruppe:not(.zieht) h3'); await p.mouse.move(h3.x, g1.t + 2); await warte(100); await p.mouse.up(); await warte(300);
  ok(r1 < r0 - 300, 'eine ganze Warengruppe: am oberen Rand scrollt die Liste mit', `${r0} → ${r1}`);
  ok((await p.locator(gsel + '.ek-gruppe').first().getAttribute('data-g')) === letzteGr, 'die letzte Gruppe steht danach ganz oben', await p.locator(gsel + '.ek-gruppe').first().getAttribute('data-g'));
  /* dann eine einzelne Zutat von ganz unten nach ganz oben */
  const unten = await laden(p, 'Supermarkt').locator('.ek-zeile').last().getAttribute('data-k'), obenGr = await laden(p, 'Supermarkt').locator('.ek-gruppe').first().getAttribute('data-g');
  await p.locator(zeileSel(unten)).scrollIntoViewIfNeeded(); const roll0 = await rollStand(p);
  von = await mitteVon(p, zeileSel(unten)); await mausZug(p, von, { x: von.x, y: 8 }, { halten: 4000 }); const roll1 = await rollStand(p);
  ok(roll1 < roll0 - 300, 'eine Zutat: am oberen Rand scrollt die Liste mit (Maus)', `${roll0} → ${roll1}`);
  const ziel1 = await mitteVon(p, `.ek-laden[data-l="Supermarkt"] .ek-gruppe[data-g="${obenGr}"] .ek-zeile`);
  for (let i = 1; i <= 6; i++) await p.mouse.move(von.x, 8 + (ziel1.t + 4 - 8) * i / 6); await warte(100); await p.mouse.up(); await warte(300);
  ok(await gruppeVonK(p, unten) === obenGr, 'die Zutat von ganz unten steht jetzt oben in der ersten Gruppe', `${unten}: ${await gruppeVonK(p, unten)}`);
  ok(p.fehler.length === 0, 'keine Fehler auf der Seite', p.fehler.join(' | '));
  await k.close(); });

  await block('C', async () => {
  console.log('8 · 360 px mit dem Finger: untereinander, Langdruck, von unten nach oben mit Mitscrollen');
  ({ p, k, cdp } = await seite(360, 740, true));
  /* Ausgangslage über den echten Weg: eine Zutat in den Fischladen bringen geht am Handy nur gezogen – hier gestellt über den Speicher */
  const fischK = await zeileK(p, 'Lachs'); { const z = await stand(p); z.zustand.einkauf.zuLaden = { [fischK]: 'Fischladen' }; await idb(p, 'schreibe', z); await p.reload(); await p.waitForSelector('#suchfeld'); await warte(900); await geh(p, 'einkauf'); await p.waitForSelector('.ek-laden'); await warte(300); }
  a = await mitteVon(p, '.ek-laden[data-l="Supermarkt"]'); b = await mitteVon(p, '.ek-laden[data-l="Fischladen"]');
  ok(b.t >= a.b - 1 && Math.abs(a.l - b.l) < 2, 'schmal: die Läden stehen untereinander', `${a.b}/${b.t}`);
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'schmal: nichts läuft quer');
  const tipK = await laden(p, 'Supermarkt').locator('.ek-zeile').nth(1).getAttribute('data-k'); await p.locator(zeileSel(tipK)).scrollIntoViewIfNeeded(); t = await mitteVon(p, zeileSel(tipK));
  await finger(cdp, 'touchStart', t.x, t.y); await warte(60); await finger(cdp, 'touchEnd'); e = await standWenn(p, (x) => x.haken?.[tipK]);
  ok(!!e.haken[tipK], 'ein kurzer Fingertipp hakt ab');
  /* sofort bewegen = rollen, kein Ziehen */
  const rollK = await laden(p, 'Supermarkt').locator('.ek-zeile').nth(4).getAttribute('data-k'); t = await mitteVon(p, zeileSel(rollK));
  /* der Finger ist noch unterwegs, wenn die 350 ms ablaufen (10 × 70 ms) */
  await finger(cdp, 'touchStart', t.x, t.y); for (let i = 1; i <= 10; i++) { await finger(cdp, 'touchMove', t.x, t.y - i * 18); await warte(70); } await finger(cdp, 'touchEnd'); await warte(400);
  e = (await stand(p)).zustand.einkauf; ok(!e.zuLaden?.[rollK] && !e.reihen?.Supermarkt?.includes(rollK) && !e.haken?.[rollK], 'eine Bewegung vor dem Langdruck zieht nichts und hakt nicht ab');
  /* von ganz unten (Fischladen) nach ganz oben (erste Gruppe des Supermarkts) */
  await p.locator(zeileSel(fischK)).scrollIntoViewIfNeeded(); const fr0 = await rollStand(p); t = await mitteVon(p, zeileSel(fischK));
  ok(fr0 > 800, 'Ausgangslage: der Fischladen liegt weit unten', String(fr0));
  await finger(cdp, 'touchStart', t.x, t.y); await warte(500); for (let i = 1; i <= 8; i++) { await finger(cdp, 'touchMove', t.x, t.y + (30 - t.y) * i / 8); await warte(25); }
  { const ende = Date.now() + 5000; let i = 0; while (Date.now() < ende) { await finger(cdp, 'touchMove', t.x, 30 + (i++ % 2)); await warte(60); } }
  const fr1 = await rollStand(p);
  ok(fr1 < fr0 - 600, 'am oberen Rand scrollt die Liste unter dem Finger mit', `${fr0} → ${fr1}`);
  const zielF = await mitteVon(p, '.ek-laden[data-l="Supermarkt"] .ek-gruppe .ek-zeile');
  for (let i = 1; i <= 6; i++) { await finger(cdp, 'touchMove', t.x, 30 + (zielF.t + 4 - 30) * i / 6); await warte(30); } await finger(cdp, 'touchEnd'); await warte(400);
  e = (await stand(p)).zustand.einkauf;
  ok(await ladenVonK(p, fischK) === 'Supermarkt' && e.zuLaden?.[fischK] === 'Supermarkt', 'der Lachs ist von unten nach oben in den Supermarkt gezogen, gespeichert', `${await ladenVonK(p, fischK)} ${JSON.stringify(e.zuLaden)}`);
  ok(!e.haken?.[fischK], 'das Ziehen mit dem Finger hat nicht abgehakt');
  ok(p.fehler.length === 0, 'keine Fehler auf der Seite', p.fehler.join(' | '));
  await k.close(); });
} catch (f) { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.stack || f)); }
await schluss();
