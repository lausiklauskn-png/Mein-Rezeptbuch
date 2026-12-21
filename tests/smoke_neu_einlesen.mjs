// Probe im echten Browser: Einlese-Fenster mit Bibliothek (Paket J, Klaus 21.12.2026).
// Kommt eine Komplett-Sicherung herein und ein Tresor-Ordner ist gewählt, fragt die App:
//   „„Kuchen“ einlesen – 3 Rezepte“ · [In die Bibliothek übernehmen] (eigenes Buch, das offene bleibt) · [Zu „<Buch>“ dazunehmen] · [Abbrechen]
//   und ganz unten nur ein kleiner Textlink „Stattdessen ersetzen …“, der in die Rückfrage führt.
// Geprüft:
//  A · Computer-Browser mit echtem Ordner (OPFS): Fenster und Namen (beide Bücher beim Namen) · Abbrechen ändert nichts · Bibliothek legt
//      Bibliothek/Kuchen.json an, das offene Buch und die Rezepte bleiben · derselbe Name noch einmal → „Kuchen (2)“, nichts überschrieben ·
//      Dazunehmen · Ersetzen nur über den Textlink und die Rückfrage (Abbrechen dort ändert nichts) · Tresor-Liste geht denselben Weg ·
//      Einzelrezept-Datei geht den bisherigen Weg · eine JSON, die man selbst in Bibliothek/ legt, erscheint als Buch ·
//      Neustart: dasselbe Buch offen, dieselben Rezepte, kein leeres Buch von selbst.
//  B · Kein Buch offen: „Zu meinen Rezepten dazunehmen“.
//  C · Handy-Browser ohne Ordnerwahl: kein neues Fenster, der bisherige Weg.
//  D · APK mit gestellter Brücke: „Öffnen mit“ beim Start → das Fenster; Bibliothek schreibt über TresorOrdner.
// Aufruf: node tests/smoke_neu_einlesen.mjs   (BILDER=docs/bilder legt Bilder bei 360 und 1280 px ab; am Gerät NICHT gemessen)
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile, mkdir } from 'node:fs/promises'; import { extname, join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd(), BILDER = process.env.BILDER || '';
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, p)); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const ORT = `http://localhost:${srv.address().port}/neu/`;
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
const browser = await chromium.launch();
let beendet = false;
const ende = async () => { if (beendet) return; beendet = true; await browser.close().catch(() => {}); srv.close(); console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0; };
process.on('unhandledRejection', async (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); await ende(); });
process.on('uncaughtException', async (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); await ende(); });
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const B = 'Mein Rezeptbuch/Bibliothek/', S = 'Mein Rezeptbuch/Sicherungen/';

async function geraet({ picker = true, breite = 420 } = {}) {
  const k = await browser.newContext({ locale: 'de-DE', viewport: { width: breite, height: 860 }, serviceWorkers: 'block' });
  await k.addInitScript((mit) => {
    if (!mit) { try { delete window.showDirectoryPicker; delete Window.prototype.showDirectoryPicker; } catch { /* egal */ } window.showDirectoryPicker = undefined; return; }
    window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('Tresor', { create: true });
  }, picker);
  const p = await k.newPage(); await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  return { p, k };
}
const ordnerInhalt = (p) => p.evaluate(async () => { const aus = {}; const geh = async (d, pfad) => { for await (const [n, e] of d.entries()) { if (e.kind === 'directory') await geh(e, pfad + n + '/'); else aus[pfad + n] = await (await e.getFile()).text(); } }; try { await geh(await (await navigator.storage.getDirectory()).getDirectoryHandle('Tresor'), ''); } catch { /* leer */ } return aus; });
const legeAb = (p, pfad, text) => p.evaluate(async ([pfad, text]) => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Tresor', { create: true }); const t = pfad.split('/'); for (const x of t.slice(0, -1)) d = await d.getDirectoryHandle(x, { create: true }); const f = await (await d.getFileHandle(t.at(-1), { create: true })).createWritable(); await f.write(text); await f.close(); }, [pfad, text]);
const toast = (p) => p.locator('#toast').innerText().catch(() => '');
const bis = (p, f, arg, ms = 8000) => p.waitForFunction(f, arg, { timeout: ms }).then(() => true).catch(() => false);
const bisNode = async (f, ms) => { for (const t0 = Date.now(); Date.now() - t0 < ms; await warte(300)) { if (await f()) return true; } return false; };
const leisteAuf = async (p) => { if (await p.locator('#leiste .fl-griff').isVisible().catch(() => false)) await p.click('#leiste .fl-griff'); };
const bibAuf = async (p) => { await leisteAuf(p); if ((await p.locator('#leiste .bib-kopf').getAttribute('aria-expanded')) !== 'true') await p.click('#leiste .bib-kopf'); };
const anzahl = (text) => { try { return JSON.parse(text).recipes.length; } catch { return -1; } };
const txt = (p, sel) => p.locator(sel).innerText().catch(() => '');
const klick = async (p, sel, t) => { const da = await p.locator(sel).count() > 0; if (!da) ok(false, t, sel + ' fehlt'); else await p.click(sel); return da; };
const sicherung = (namen) => JSON.stringify({ version: 11, exported: new Date().toISOString(), recipes: namen.map((n, i) => ({ uid: 'ein-' + n.toLowerCase().replace(/\W/g, '') + i, name: n, ings: [{ menge: '1', einheit: '', name: 'Mehl' }], steps: ['Backen ' + i] })), menu: [] });
const kopienDa = (inh) => Object.keys(inh).filter((x) => / \(kopie\) /.test(x)).length;
const KUCHEN = sicherung(['Zitronenkuchen', 'Marmorkuchen', 'Apfelkuchen']);
const datei = async (p, name, text) => { await p.setInputFiles('#datei-sicherung', { name, mimeType: 'application/json', buffer: Buffer.from(text) }); };
const fensterDa = (p) => bis(p, () => document.querySelector('#ein-titel'), null, 6000);
/* Sichtbarer Text eines Bereichs: innerText (was ein Mensch liest) plus title/aria-label/placeholder. */
const sichtbar = (p, sel) => p.evaluate((sel) => [...document.querySelectorAll(sel)].map((e) => e.innerText + ' ' + [...e.querySelectorAll('[title],[aria-label],[placeholder]')].map((x) => [x.title, x.getAttribute('aria-label'), x.placeholder].join(' ')).join(' ')).join(' '), sel);
const ohneJson = async (p, sel, t) => { const x = await sichtbar(p, sel); ok(x.trim() && !/json/i.test(x), t, (x.match(/.{0,30}json.{0,10}/i) || [x.slice(0, 60)])[0]); };
const bild = async (p, name) => { if (!BILDER) return; await warte(900); await mkdir(BILDER, { recursive: true }); await p.screenshot({ path: join(BILDER, name) }); };

try {
  console.log('A · Computer-Browser mit echtem Ordner');
  { const { p, k } = await geraet();
    await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 }); await warte(800);
    await bibAuf(p); await p.click('#leiste .bib-inhalt [data-a=bib-ordner]'); await p.click('.fenster [data-a=ja]'); await warte(400); await bibAuf(p);
    await p.click('#leiste [data-a=bib-neu]'); await p.fill('#bib-name', 'Torten'); await p.click('.fenster [data-a=bib-neu-los]');
    let inh = {}; await bisNode(async () => (inh = await ordnerInhalt(p))[B + 'Torten.json'], 8000);
    const n0 = await p.locator('.karte').count(), t0 = anzahl(inh[B + 'Torten.json']);
    ok(t0 >= 40 && n0 > 0, 'Ausgangslage: Buch „Torten“ offen', `${t0} · ${n0}`);

    await datei(p, 'Kuchen 2026-12-07 14-30 (auto).json', KUCHEN);
    ok(await fensterDa(p), 'eine Komplett-Sicherung mit Tresor-Ordner: das Einlese-Fenster');
    ok((await txt(p, '#ein-titel')).includes('„Kuchen“ einlesen – 3 Rezepte'), 'Titel: Buchname aus dem Dateinamen (ohne Datum, „(auto)“, .json) und die Zahl', await txt(p, '#ein-titel'));
    ok((await txt(p, '#ein-bib')).includes('In die Bibliothek übernehmen') && (await txt(p, '#ein-bib-hin')).includes('Wird ein eigenes Buch „Kuchen“. „Torten“ bleibt, wie es ist.'), 'erster Knopf nennt beide Bücher beim Namen', await txt(p, '#ein-bib'));
    ok((await txt(p, '#ein-dazu')).includes('Zu „Torten“ dazunehmen') && (await txt(p, '#ein-dazu-hin')).includes('Die 3 Rezepte kommen zu deinen dazu.'), 'zweiter Knopf: Zu „Torten“ dazunehmen', await txt(p, '#ein-dazu'));
    ok(await p.locator('.fenster [data-a=datei-ersetzen]').count() === 0 && await p.locator('.fenster .knopf', { hasText: /^Ersetzen$/ }).count() === 0, '„Ersetzen“ steht NICHT als Knopf da');
    ok(await p.locator('#ein-ersetzen.textlink').count() === 1 && (await txt(p, '#ein-ersetzen')).includes('Stattdessen ersetzen'), 'nur ein kleiner Textlink „Stattdessen ersetzen …“');
    { const bb = async (sel) => (await p.locator(sel).count() ? p.locator(sel).boundingBox() : null), b1 = await bb('#ein-bib'), l = await bb('#ein-ersetzen'); ok(b1 && l && l.y > b1.y && l.height < b1.height, 'der Textlink steht unten und ist kleiner als die Knöpfe', JSON.stringify([b1, l])); }
    await ohneJson(p, '.fenster', 'Einlese-Fenster: kein „json“ im sichtbaren Text (auch nicht der Dateiname)');
    await p.click('#ein-ab'); await warte(400);
    inh = await ordnerInhalt(p);
    ok(await p.locator('.karte').count() === n0 && !inh[B + 'Kuchen.json'], 'Abbrechen ändert nichts (keine Rezepte, kein Buch)');

    await datei(p, 'Kuchen.json', KUCHEN); await fensterDa(p); await p.click('#ein-bib');
    ok(await bisNode(async () => anzahl((inh = await ordnerInhalt(p))[B + 'Kuchen.json']) === 3, 8000), 'Bibliothek: Bibliothek/Kuchen.json mit 3 Rezepten', Object.keys(inh).join(', '));
    ok(await bis(p, () => /„Kuchen“ liegt jetzt in der Bibliothek/.test(document.querySelector('#toast')?.innerText || '')), 'Meldung nennt das neue Buch', await toast(p));
    ok(!/json/i.test(await toast(p)), 'die Meldung ohne „json“', await toast(p));
    ok(await p.locator('.karte').count() === n0, 'die offenen Rezepte bleiben, wie sie sind', String(await p.locator('.karte').count()));
    await bibAuf(p);
    ok(await bis(p, () => document.querySelector('#leiste .bib-b[aria-current]')?.textContent === 'Torten' && [...document.querySelectorAll('#leiste .bib-b')].some((b) => b.textContent === 'Kuchen')), '„Kuchen“ steht in der Bibliothek, „Torten“ bleibt offen');
    ok(anzahl(inh[B + 'Torten.json']) === t0, '„Torten.json“ ist unverändert', String(anzahl(inh[B + 'Torten.json'])));

    const kuchenVor = inh[B + 'Kuchen.json'];
    await datei(p, 'Kuchen.json', KUCHEN); await fensterDa(p);
    ok((await txt(p, '#ein-da')).includes('Das neue Buch heißt „Kuchen (2)“') && (await txt(p, '#ein-bib-hin')).includes('„Kuchen (2)“'), 'Doppelname: „Kuchen (2)“ wird vorgeschlagen', await txt(p, '#ein-da'));
    await p.click('#ein-bib');
    ok(await bisNode(async () => anzahl((inh = await ordnerInhalt(p))[B + 'Kuchen (2).json']) === 3, 8000) && inh[B + 'Kuchen.json'] === kuchenVor, '„Kuchen (2).json“ angelegt, „Kuchen.json“ nicht überschrieben', Object.keys(inh).filter((x) => x.startsWith(B)).join(' | '));

    await datei(p, 'Kuchen.json', KUCHEN); await fensterDa(p); await p.click('#ein-dazu');
    ok(await bis(p, () => /\+3 Rezepte/.test(document.querySelector('#toast')?.innerText || '')), 'Dazunehmen: +3 Rezepte', await toast(p));
    ok(await bis(p, (n) => document.querySelectorAll('.karte').length === n + 3, n0), 'die drei sind dazugekommen');
    const n1 = n0 + 3;

    await datei(p, 'Kuchen.json', KUCHEN); await fensterDa(p); await p.click('#ein-ersetzen');
    ok(await bis(p, () => document.querySelector('#ein-rueckfrage')), 'der Textlink führt in die Rückfrage');
    ok((await txt(p, '#ein-rueckfrage')).includes(`Die ${n1} Rezepte in „Torten“ werden durch die 3 aus der Datei ersetzt`), 'die Rückfrage nennt Zahl und Buch', await txt(p, '#ein-rueckfrage'));
    await p.click('.fenster [data-a=fenster-zu]'); await warte(400);
    ok(await p.locator('.karte').count() === n1, 'Abbrechen in der Rückfrage ersetzt nichts');
    await datei(p, 'Kuchen.json', KUCHEN); await fensterDa(p); await p.click('#ein-ersetzen'); await bis(p, () => document.querySelector('#ein-rueckfrage')); await p.click('.fenster [data-a=ja]');
    ok(await bis(p, () => /Ersetzt: 3 Rezepte/.test(document.querySelector('#toast')?.innerText || '')) && await bis(p, () => document.querySelectorAll('.karte').length === 3), 'Ersetzen geht nicht verloren: nach „Ersetzen“ 3 Rezepte', await toast(p));

    await legeAb(p, S + 'Brot 2026-12-01 10-00.json', sicherung(['Roggenbrot', 'Dinkelbrot']));
    await leisteAuf(p); await p.click('#leiste [data-zu=werkstatt]'); await p.click('[data-a=werk-auf][data-g=sichern]'); await p.click('[data-a=einlesen]');
    if (await bis(p, () => document.querySelector('[data-a=to-lesen][data-name^="Brot"]'))) await p.click('[data-a=to-lesen][data-name^="Brot"]'); else ok(false, 'Tresor-Liste zeigt die Sicherung', 'fehlt');
    ok(await fensterDa(p) && (await txt(p, '#ein-titel')).includes('„Brot“ einlesen – 2 Rezepte'), 'Tresor-Liste: dasselbe Fenster', await txt(p, '#ein-titel'));
    await p.click('#ein-ab'); await warte(300);

    const einzel = JSON.stringify({ ...JSON.parse(sicherung(['Einzelstück'])), einzeln: true });
    await datei(p, 'Einzelstück.json', einzel);
    ok(await bis(p, () => document.querySelector('#datei-inhalt')) && await p.locator('#ein-titel').count() === 0, 'eine Einzelrezept-Datei geht den bisherigen Weg');
    await p.click('.fenster [data-a=fenster-zu]'); await warte(300);

    await legeAb(p, B + 'Selbst gelegt.json', sicherung(['Hefezopf']));
    await bibAuf(p); await p.click('#leiste .bib-kopf'); await bibAuf(p);
    ok(await bis(p, () => [...document.querySelectorAll('#leiste .bib-b')].some((b) => b.textContent === 'Selbst gelegt')), 'eine JSON, die man selbst in Bibliothek/ legt, erscheint als Buch');
    ok(await bisNode(async () => kopienDa(await ordnerInhalt(p)) >= 1, 25000), 'Selbst-Riegel: im Ordner liegt mindestens eine Sicherheitskopie');
    await legeAb(p, B + 'Torten (kopie) 2026-12-08 10-15.json', sicherung(['Kopie']));
    await p.click('#leiste .bib-kopf'); await bibAuf(p); await bis(p, () => [...document.querySelectorAll('#leiste .bib-b')].some((b) => b.textContent === 'Selbst gelegt'));
    ok(!(await p.locator('#leiste .bib-b').allInnerTexts()).some((x) => /kopie|\(auto\)/i.test(x)), 'eine Sicherheitskopie erscheint nie als Buch, auch nicht in Bibliothek/', (await p.locator('#leiste .bib-b').allInnerTexts()).join(' | '));
    await ohneJson(p, '#leiste .bib-inhalt', 'Bibliothek in der Navi: kein „json“ im sichtbaren Text');
    /* Fenster „Neues Buch“ und „Umbenennen“ (Klaus 21.12.2026: straffen, Mikrofon) */
    await p.click('#leiste [data-a=bib-neu]');
    ok(await p.locator('.fenster #bib-name').count() === 1 && !/(^|\n)\s*Name\s*($|\n)/.test(await txt(p, '.fenster')) && await p.locator('.fenster label:has(#bib-name)').count() === 0, 'Neues Buch: keine Beschriftung „Name“ vor dem Feld');
    ok((await p.locator('#bib-name').getAttribute('aria-label')) === 'Name des Buches', 'Neues Buch: das Feld heißt für Vorleser „Name des Buches“');
    ok(await p.locator('.fenster .bib-feld .mik[data-feld="#bib-name"]').count() === 1, 'Neues Buch: Mikrofon im Feld');
    ok(await p.evaluate(() => { const f = document.querySelector('#bib-name').getBoundingClientRect(), w = document.querySelector('.fenster').getBoundingClientRect(), m = document.querySelector('.fenster .mik').getBoundingClientRect(); return f.width >= w.width - 60 && m.left >= f.left && m.right <= f.right && m.top >= f.top && m.bottom <= f.bottom; }), 'Neues Buch: Feld volle Breite, Mikrofon im Feld rechts');
    ok(await p.evaluate(() => { const f = document.querySelector('#bib-name'); const st = getComputedStyle(f), el = f.parentElement, pst = getComputedStyle(el); return parseFloat(st.borderTopWidth) > 0 && parseFloat(pst.borderTopWidth) === 0 && parseFloat(st.paddingLeft) >= 8; }), 'Neues Buch: ein Rahmen, Innenabstand');
    await ohneJson(p, '.fenster', 'Neues Buch: kein „json“');
    await p.click('.fenster [data-a=fenster-zu]'); await warte(200);
    await bibAuf(p); await p.click('#leiste .bib-b:text-is("Kuchen")'); await klick(p, '.fenster [data-a=bib-umbenennen]', 'Umbenennen-Knopf');
    ok(await p.locator('.fenster .bib-feld .mik[data-feld="#bib-umname"]').count() === 1 && await p.locator('.fenster label:has(#bib-umname)').count() === 0, 'Umbenennen: Feld ohne Beschriftung, mit Mikrofon');
    await p.click('.fenster [data-a=fenster-zu]'); await warte(200);

    /* Neustart: dasselbe Buch offen, dieselben Rezepte, kein leeres Buch von selbst */
    await bisNode(async () => anzahl((await ordnerInhalt(p))[B + 'Torten.json']) === 3, 20000);
    await leisteAuf(p); await p.click('#leiste [data-zu=start]'); await p.waitForSelector('.karte', { timeout: 8000 }).catch(() => {});
    const vorNeu = Object.keys(await ordnerInhalt(p)).filter((x) => x.startsWith(B)).sort().join('|'), kVor = await p.locator('.karte').count();
    await p.reload(); await p.waitForSelector('.karte', { timeout: 30000 }); await warte(1500); await bibAuf(p);
    ok(await bis(p, () => document.querySelector('#leiste .bib-b[aria-current]')?.textContent === 'Torten'), 'Neustart: „Torten“ ist wieder offen');
    ok(await p.locator('.karte').count() === kVor, 'Neustart: dieselben Rezepte', `${await p.locator('.karte').count()} statt ${kVor}`);
    await warte(1500);
    ok(Object.keys(await ordnerInhalt(p)).filter((x) => x.startsWith(B)).sort().join('|') === vorNeu, 'Neustart: kein leeres Buch von selbst', Object.keys(await ordnerInhalt(p)).filter((x) => x.startsWith(B)).join('|'));
    await k.close(); }

  console.log('B · Kein Buch offen');
  { const { p, k } = await geraet({ breite: 360 });
    await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 });
    await datei(p, 'Kuchen.json', KUCHEN);
    ok(await bis(p, () => document.querySelector('#datei-inhalt')) && await p.locator('#ein-titel').count() === 0, 'Computer-Browser, Ordner noch nicht gewählt: der bisherige Weg');
    await p.click('.fenster [data-a=fenster-zu]'); await warte(300);
    await bibAuf(p); await p.click('#leiste .bib-inhalt [data-a=bib-ordner]'); await p.click('.fenster [data-a=ja]'); await warte(500);
    await datei(p, 'Kuchen.json', KUCHEN); await fensterDa(p);
    ok((await txt(p, '#ein-dazu')).includes('Zu meinen Rezepten dazunehmen'), 'ohne offenes Buch: „Zu meinen Rezepten dazunehmen“', await txt(p, '#ein-dazu'));
    ok((await txt(p, '#ein-bib-hin')).includes('Deine Rezepte bleiben, wie sie sind'), 'und „Deine Rezepte bleiben, wie sie sind“', await txt(p, '#ein-bib-hin'));
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '360 px: nichts läuft quer');
    await bild(p, 'einlesen-360.png');
    await p.click('#ein-ab'); await warte(300); await bibAuf(p); await p.click('#leiste [data-a=bib-neu]');
    ok((await txt(p, '.fenster .bib-fkopf')) === 'Neues Buch', '360 px: Kopf nur „Neues Buch“', await txt(p, '.fenster .bib-fkopf'));
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '360 px: Neues Buch läuft nicht quer');
    await bild(p, 'neues-buch-360.png');
    await p.click('.fenster [data-a=fenster-zu]'); await warte(200);
    await k.close(); }

  console.log('E · breiter Schirm');
  { const { p, k } = await geraet({ breite: 1280 });
    await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 });
    await p.click('#kopf .bib-kopf'); await p.click('#kopf [data-a=bib-ordner]'); await p.click('.fenster [data-a=ja]'); await warte(500);
    await datei(p, 'Kuchen 2026-12-07 14-30 (auto).json', KUCHEN);
    ok(await fensterDa(p) && (await txt(p, '#ein-titel')).includes('„Kuchen“ einlesen – 3 Rezepte'), '1280 px: das Fenster steht da');
    { const f = await p.locator('.fenster').boundingBox(); ok(f && f.width <= 700, '1280 px: das Fenster bleibt schmal', JSON.stringify(f)); }
    await bild(p, 'einlesen-1280.png');
    const einzeilig = (sel) => p.evaluate((sel) => { const h = document.querySelector(sel); if (!h) return false; const sp = h.querySelector(':scope>span'); const lh = parseFloat(getComputedStyle(sp).lineHeight) || 24; return sp.getBoundingClientRect().height < lh * 1.6 && !h.querySelector('small') && sp.scrollWidth <= sp.clientWidth + 1; }, sel);
    ok(await einzeilig('#ein-titel') && (await txt(p, '#ein-titel')).startsWith('Bibliothek · „Kuchen“ einlesen'), '1280 px: Kopf „Bibliothek · „Kuchen“ einlesen – 3 Rezepte“ in einer Zeile', await txt(p, '#ein-titel'));
    await p.click('#ein-ab'); await warte(300);
    await p.click('#kopf [data-a=bib-neu]');
    ok(await einzeilig('.fenster .bib-fkopf') && (await txt(p, '.fenster .bib-fkopf')) === 'Bibliothek · Neues Buch', '1280 px: Kopf „Bibliothek · Neues Buch“ in einer Zeile', await txt(p, '.fenster .bib-fkopf'));
    await bild(p, 'neues-buch-1280.png');
    await p.click('.fenster [data-a=fenster-zu]'); await warte(200);
    await k.close(); }

  console.log('F · Zahlen in der Navi neben dem Symbol');
  for (const [breite, zu] of [[360, false], [800, false], [1280, false], [1280, true]]) {
    const { p, k } = await geraet({ breite });
    await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 });
    if (zu) { await p.click('#kopf [data-a=rail]'); await warte(300); }
    await leisteAuf(p); await warte(300);
    for (const dreistellig of [false, true]) {
      if (dreistellig) await p.evaluate(() => document.querySelectorAll('.kopf .zahl, #leiste .zahl').forEach((z) => { z.textContent = '123'; }));
      const r = await p.evaluate(() => [...document.querySelectorAll('.kopf .zahl, #leiste .zahl')].filter((z) => z.offsetParent && z.getBoundingClientRect().width).map((z) => { const k = z.closest('button'), ic = k?.querySelector('svg.ic'), a = z.getBoundingClientRect(), c = ic?.getBoundingClientRect(), kopf = z.closest('.kopf')?.getBoundingClientRect(); return { text: z.textContent, ueber: !!c && a.left < c.right && a.right > c.left && a.top < c.bottom && a.bottom > c.top, raus: !!kopf && (a.right > kopf.right + 0.5 || a.left < kopf.left - 0.5) }; }));
      ok(r.length >= 1, `${breite} px${zu ? ' eingeklappt' : ''}: Selbst-Riegel, eine Zahl ist zu sehen`, JSON.stringify(r));
      ok(r.length && r.every((x) => !x.ueber), `${breite} px${zu ? ' eingeklappt' : ''}${dreistellig ? ' (dreistellig)' : ''}: die Zahl verdeckt das Symbol nicht`, JSON.stringify(r));
      ok(r.every((x) => !x.raus), `${breite} px${zu ? ' eingeklappt' : ''}${dreistellig ? ' (dreistellig)' : ''}: die Zahl bleibt in der Leiste`, JSON.stringify(r));
    }
    if (zu) { const w = await p.locator('#kopf').evaluate((e) => e.getBoundingClientRect().width); ok(w === 62, '1280 px eingeklappt: die Leiste bleibt 62 px breit', String(w)); await bild(p, 'navi-zahl-1280-zu.png'); }
    await k.close(); }

  console.log('C · Handy-Browser ohne Ordnerwahl');
  { const { p, k } = await geraet({ picker: false });
    await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 });
    await datei(p, 'Kuchen.json', KUCHEN);
    ok(await bis(p, () => document.querySelector('#datei-inhalt')) && await p.locator('#ein-titel').count() === 0, 'ohne Tresor-Ordner: kein neues Fenster, der bisherige Weg');
    await k.close(); }

  console.log('D · APK mit gestellter Brücke („Öffnen mit“)');
  { const k = await browser.newContext({ locale: 'de-DE', viewport: { width: 420, height: 860 }, serviceWorkers: 'block' });
    await k.addInitScript((text) => {
      const dateien = (window.__dateien = {}); let eingang = { name: 'Kuchen.json', text };
      window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: {}, nativePromise: async (pl, m, o = {}) => {
        if (pl === 'AppDatei') { if (m === 'eingang') { const x = eingang; eingang = null; return x || {}; } return {}; }
        if (pl !== 'TresorOrdner') throw Object.assign(new Error('not implemented'), { code: 'UNIMPLEMENTED' });
        if (m === 'stand') return { gewaehlt: true, ort: 'Tresor' };
        if (m === 'liste') return { dateien: Object.keys(dateien).filter((x) => x.startsWith(o.ordner + '/') && !x.slice(o.ordner.length + 1).includes('/')).map((x) => ({ name: x.slice(o.ordner.length + 1), groesse: dateien[x].length, datum: 1 })) };
        if (m === 'lies') return dateien[o.pfad] == null ? {} : { text: dateien[o.pfad] };
        if (m === 'schreibe') { dateien[o.pfad] = o.text; return { ok: true }; }
        if (m === 'loesche') { const da = o.pfad in dateien; delete dateien[o.pfad]; return { geloescht: da }; }
        return {}; } };
    }, KUCHEN);
    const p = await k.newPage(); await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 });
    ok(await fensterDa(p), 'APK: „Öffnen mit“ → das Einlese-Fenster');
    if (await klick(p, '#ein-bib', 'APK: Knopf „In die Bibliothek übernehmen“')) ok(await bis(p, () => (window.__dateien['Mein Rezeptbuch/Bibliothek/Kuchen.json'] || '').includes('Marmorkuchen')), 'APK: Bibliothek/Kuchen.json über TresorOrdner geschrieben', await p.evaluate(() => Object.keys(window.__dateien).join(', ')));
    await k.close(); }
} catch (f) { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); }
await ende();
