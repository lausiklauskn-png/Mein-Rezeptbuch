// Probe im echten Browser: Bibliothek im Tresor-Ordner (Klaus 08.12.2026: „aha, das sind meine Rezepte, ich muss nicht lange suchen“ ·
// „die alte Datei überschrieben, keine neue angelegt“ · ein anderes Buch: jedes Mal fragen, Wechseln oder Dazunehmen · Ziehen sortiert um).
// Befund vorher: es gab keine feste Ablage der Bücher; der Speichern-Weg der APK ging über Androids „Speichern unter“, und das legte bei
// gleichem Namen „Name (1).json“ an.
// Geprüft:
//  A · Computer-Browser (Chrome) mit echtem Ordner (Origin Private File System, wie tests/smoke_neu_tresorordner.mjs):
//      Start lädt den Baustein nicht · „Bibliothek“ in der fliegenden Leiste, aufklappbar · ohne Ordner: Satz und „Tresor-Ordner wählen“ ·
//      Neues Buch aus dem jetzigen Stand · ein Tipp fragt (Wechseln/Dazunehmen/Abbrechen) · Dazunehmen verliert nichts · gespeichert wird
//      ins offene Buch, eine Datei, keine zweite · genau eine Sicherheitskopie vor der ersten Änderung, keine zweite in 30 min ·
//      Wechseln speichert erst · beim Verlassen der App gespeichert · Ziehen sortiert um, nach dem Neuladen noch so · offenes Buch gemerkt ·
//      ein vorhandener Name wird nicht überschrieben.
//  B · Frisches Gerät: Erste Schritte → Tresor-Ordner wählen und wiederherstellen → das Buch wird angeboten und geöffnet.
//  C · Handy-Browser ohne Ordnerwahl: ein ehrlicher Satz.  D · breiter Schirm: die Bibliothek in der Seitenleiste.
//  E · APK mit gestellter Brücke (Plugin TresorOrdner): zweimal speichern → dieselbe Datei, kein „ (2)“; umbenennen über verschiebe.
//  F · Umbenennen (Paket H, Klaus 08.12.2026: „Mix Rezepte mit Getränken“ ließ sich nicht umbenennen): Tipp → „Umbenennen“, Rechtsklick ·
//      genau eine Datei mit dem neuen Namen, die alte weg, Inhalt gleich · Folge und offenes Buch ziehen mit, auch nach dem Neuladen ·
//      gespeichert wird danach in die neue Datei · die Sicherheitskopie unter dem alten Namen bleibt · ein vergebener Name: gefragt, nichts geändert.
// Aufruf: node tests/smoke_neu_bibliothek.mjs   (am Gerät NICHT gemessen)
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd();
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
const angefragt = [];
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(q.url.split('?')[0]); angefragt.push(p); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, p)); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const ORT = `http://localhost:${srv.address().port}/neu/`;
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
const browser = await chromium.launch(), fehler = [];
let beendet = false;
const ende = async () => { if (beendet) return; beendet = true; await browser.close().catch(() => {}); srv.close(); console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0; };
process.on('unhandledRejection', async (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); await ende(); });
process.on('uncaughtException', async (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); await ende(); });
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const SATZ = 'Lege einen Ordner „Tresor“ an und wähle ihn. Alle Apps wählen denselben.';
const B = 'Mein Rezeptbuch/Bibliothek/', S = 'Mein Rezeptbuch/Sicherungen/';

async function geraet({ picker = true, breite = 420 } = {}) {
  const k = await browser.newContext({ locale: 'de-DE', viewport: { width: breite, height: 860 }, serviceWorkers: 'block' });
  await k.addInitScript((mit) => {
    if (!mit) { try { delete window.showDirectoryPicker; delete Window.prototype.showDirectoryPicker; } catch { /* egal */ } window.showDirectoryPicker = undefined; return; }
    window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('Tresor', { create: true });
  }, picker);
  const p = await k.newPage();
  p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && fehler.push(m.text()));
  await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  return { p, k };
}
const ordnerInhalt = (p) => p.evaluate(async () => { const aus = {}; const geh = async (d, pfad) => { for await (const [n, e] of d.entries()) { if (e.kind === 'directory') await geh(e, pfad + n + '/'); else aus[pfad + n] = await (await e.getFile()).text(); } }; try { await geh(await (await navigator.storage.getDirectory()).getDirectoryHandle('Tresor'), ''); } catch { /* leer */ } return aus; });
const legeAb = (p, pfad, text) => p.evaluate(async ([pfad, text]) => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Tresor', { create: true }); const t = pfad.split('/'); for (const x of t.slice(0, -1)) d = await d.getDirectoryHandle(x, { create: true }); const f = await d.getFileHandle(t.at(-1), { create: true }); const s = await f.createWritable(); await s.write(text); await s.close(); }, [pfad, text]);
const toast = (p) => p.locator('#toast').innerText().catch(() => '');
const bis = (p, f, arg, ms = 8000) => p.waitForFunction(f, arg, { timeout: ms }).then(() => true).catch(() => false);
/* In Node warten (eine async-Prüfung in waitForFunction wäre sofort „wahr“). */
const bisNode = async (f, ms) => { for (const t0 = Date.now(); Date.now() - t0 < ms; await warte(300)) { if (await f()) return true; } return false; };
const leisteAuf = async (p) => { if (await p.locator('#leiste .fl-griff').isVisible().catch(() => false)) await p.click('#leiste .fl-griff'); };
const bibAuf = async (p, sel = '#leiste') => { await leisteAuf(p); if ((await p.locator(`${sel} .bib-kopf`).getAttribute('aria-expanded')) !== 'true') await p.click(`${sel} .bib-kopf`); };
const buecher = (p, sel = '#leiste') => p.locator(`${sel} .bib-buch .bib-b`).allInnerTexts();
const anzahl = (text) => { try { return JSON.parse(text).recipes.length; } catch { return -1; } };
const tue = (p, a) => p.evaluate((a) => { const b = document.createElement('button'); b.dataset.a = a; b.hidden = true; document.body.append(b); b.click(); b.remove(); }, a);
const verlassen = (p) => p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { get: () => 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
const zurueck = (p) => p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { get: () => 'visible', configurable: true }); });
/* Ein Knopf, den es nicht gibt, ist eine rote Zeile mit dem Namen der Zusicherung – kein 30-s-Absturz. */
const klick = async (p, sel, t) => { const da = await p.locator(sel).count() > 0; if (!da) ok(false, t, sel + ' fehlt'); else await p.click(sel); return da; };
const kopien = (inh) => Object.keys(inh).filter((x) => x.startsWith(S) && / \(kopie\) /.test(x));

try {
  console.log('A · Computer-Browser mit echtem Ordner');
  { const { p, k } = await geraet();
    await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 }); await warte(1500);
    ok(!angefragt.some((x) => /bibliothek\.mjs$|tresorordner\.mjs$/.test(x)), 'ohne offenes Buch lädt der Start den Baustein nicht (Lighthouse)', angefragt.filter((x) => /bibliothek|tresorordner/.test(x)).join(', '));
    await leisteAuf(p);
    ok(await p.locator('#leiste .bib-kopf').count() === 1 && (await p.locator('#leiste .bib-kopf').innerText()).includes('Bibliothek'), 'in der Leiste steht „Bibliothek“');
    ok(await p.locator('#leiste .bib-kopf svg.ic').count() >= 1, 'mit Strich-Symbol');
    await bibAuf(p);
    ok(await bis(p, () => document.querySelector('#leiste [data-bib=frei]')), 'ohne Ordner: aufgeklappt mit dem Satz', await p.locator('#leiste .bib-inhalt').innerText().catch(() => '—'));
    ok((await p.locator('#leiste [data-bib=frei]').innerText()).includes(SATZ), 'der Satz ist wortgleich');
    await p.click('#leiste .bib-inhalt [data-a=bib-ordner]'); await p.click('.fenster [data-a=ja]'); await warte(400); await bibAuf(p);   /* ein Tipp ins Fenster schließt die Leiste */
    ok(await bis(p, () => document.querySelector('#leiste [data-bib=leer]')), 'Ordner gewählt: „Noch kein Buch“', await p.locator('#leiste .bib-inhalt').innerText().catch(() => '—'));
    const vorher = await p.locator('.karte').count();
    await p.click('#leiste [data-a=bib-neu]'); await p.fill('#bib-name', 'Torten & Backwaren'); await p.click('.fenster [data-a=bib-neu-los]');
    let inh = {}; await bisNode(async () => (inh = await ordnerInhalt(p))[B + 'Torten & Backwaren.json'], 8000);
    ok(anzahl(inh[B + 'Torten & Backwaren.json']) >= 40, 'Neues Buch aus dem jetzigen Stand: Bibliothek/Torten & Backwaren.json', String(anzahl(inh[B + 'Torten & Backwaren.json'])) + ' · ' + Object.keys(inh).join(', '));
    const n0 = anzahl(inh[B + 'Torten & Backwaren.json']);
    ok(!(await ordnerInhalt(p))[B + 'Torten & Backwaren.json']?.includes('"anthropic"'), 'ohne KI-Schlüssel');
    await leisteAuf(p); await bibAuf(p);
    ok(await bis(p, () => document.querySelector('#leiste .bib-b[aria-current]')?.textContent === 'Torten & Backwaren'), 'das offene Buch ist markiert', (await buecher(p)).join(' | '));

    /* ein zweites Buch, von außen in den Ordner gelegt (wie vom anderen Gerät): drei Rezepte, eines davon ein Beispiel */
    const t = JSON.parse(inh[B + 'Torten & Backwaren.json']);
    const r3 = [0, 1, 2].map((i) => ({ ...t.recipes[i], uid: 'suppe-' + i, name: 'Suppe ' + (i + 1), beispiel: i === 2, steps: ['Kochen ' + i] }));
    await legeAb(p, B + 'Suppen.json', JSON.stringify({ ...t, recipes: r3 }));
    await p.click('#leiste .bib-kopf'); await bibAuf(p);
    ok(await bis(p, () => [...document.querySelectorAll('#leiste .bib-b')].some((b) => b.textContent === 'Suppen')), 'aufklappen liest den Ordner neu', (await buecher(p)).join(' | '));
    await p.click('#leiste .bib-b:text-is("Suppen")');
    ok(await p.locator('.fenster [data-a=bib-wechseln]').count() === 1 && await p.locator('.fenster [data-a=bib-dazu]').count() === 1 && await p.locator('.fenster [data-a=fenster-zu]').count() >= 1, 'ein Tipp fragt: Wechseln · Dazunehmen · Abbrechen');
    ok((await p.locator('#bib-frage').innerText()).includes('„Torten & Backwaren“ wird in seine Datei gespeichert'), 'die Frage sagt, was mit dem offenen Buch geschieht');
    await p.click('.fenster [data-a=fenster-zu]'); await warte(300);
    ok(await p.locator('.karte').count() === vorher, 'Abbrechen ändert nichts');

    /* Dazunehmen → automatisch ins offene Buch, eine Datei, genau eine Kopie (Stand vor der Änderung) */
    await leisteAuf(p); await bibAuf(p); await p.click('#leiste .bib-b:text-is("Suppen")'); await p.click('.fenster [data-a=bib-dazu]');
    ok(await bis(p, () => /\+3 Rezepte/.test(document.querySelector('#toast')?.innerText || '')), 'Dazunehmen: +3 Rezepte', await toast(p));
    ok(await bisNode(async () => anzahl((inh = await ordnerInhalt(p))[B + 'Torten & Backwaren.json']) === n0 + 3, 30000), 'im Leerlauf ins offene Buch gespeichert: nichts verloren', String(anzahl(inh[B + 'Torten & Backwaren.json'])));
    ok(Object.keys(inh).filter((x) => x.startsWith(B)).sort().join(' | ') === `${B}Suppen.json | ${B}Torten & Backwaren.json`, 'überschrieben: keine zweite Datei, kein „ (2)“, kein „(1)“', Object.keys(inh).filter((x) => x.startsWith(B)).join(' | '));
    ok(kopien(inh).length === 1 && anzahl(inh[kopien(inh)[0]]) === n0, 'genau eine Sicherheitskopie, mit dem Stand VOR der Änderung', kopien(inh).map((x) => x + ':' + anzahl(inh[x])).join(', '));

    /* zweite Änderung und gleich Wechseln (ohne die 10 s abzuwarten): das offene Buch wird ERST gespeichert */
    await tue(p, 'beispiele-weg'); await p.click('.fenster [data-a=ja]'); await warte(200);
    await leisteAuf(p); await bibAuf(p); await p.click('#leiste .bib-b:text-is("Suppen")'); await p.click('.fenster [data-a=bib-wechseln]');
    ok(await bis(p, () => /Buch „Suppen“ · 3 Rezepte/.test(document.querySelector('#toast')?.innerText || '')), 'Wechseln: das andere Buch ist offen', await toast(p));
    inh = await ordnerInhalt(p);
    ok(anzahl(inh[B + 'Torten & Backwaren.json']) === 2, 'Wechseln hat das offene Buch erst gespeichert (die letzte Änderung steckt drin)', String(anzahl(inh[B + 'Torten & Backwaren.json'])));
    ok(kopien(inh).length === 1, 'innerhalb von 30 min keine zweite Kopie', kopien(inh).join(', '));
    ok(await p.locator('.karte').count() === 3, 'die App zeigt die Rezepte des neuen Buchs', String(await p.locator('.karte').count()));
    await leisteAuf(p); await bibAuf(p);
    ok(await bis(p, () => document.querySelector('#leiste .bib-b[aria-current]')?.textContent === 'Suppen'), 'jetzt ist „Suppen“ markiert');

    /* beim Verlassen der App: sofort gespeichert (nicht erst nach den 10 s) */
    await tue(p, 'beispiele-weg'); await p.click('.fenster [data-a=ja]'); await warte(200); await verlassen(p);
    ok(await bisNode(async () => anzahl((await ordnerInhalt(p))[B + 'Suppen.json']) === 2, 4000), 'beim Verlassen der App gespeichert'); await zurueck(p);

    /* Ziehen: „Torten & Backwaren“ nach oben (am Griff, mit der Maus) */
    await leisteAuf(p); await bibAuf(p);
    ok(JSON.stringify(await buecher(p)) === JSON.stringify(['Suppen', 'Torten & Backwaren']), 'Folge zuerst nach Namen', (await buecher(p)).join(' | '));
    { const g = await p.locator('#leiste .bib-buch[data-buch="Torten & Backwaren"] .bib-griff').boundingBox(), z = await p.locator('#leiste .bib-buch[data-buch="Suppen"]').boundingBox();
      await p.mouse.move(g.x + g.width / 2, g.y + g.height / 2); await p.mouse.down(); await p.mouse.move(g.x + 4, z.y + 4, { steps: 6 });
      ok(await p.locator('#leiste .bib-buch.davor').count() === 1, 'beim Ziehen zeigt ein Strich, wohin es fällt'); await p.mouse.up(); }
    ok(await bis(p, () => [...document.querySelectorAll('#leiste .bib-b')].map((b) => b.textContent).join('|') === 'Torten & Backwaren|Suppen'), 'gezogen: „Torten & Backwaren“ steht oben', (await buecher(p)).join(' | '));
    await warte(600); await p.reload(); await p.waitForSelector('.karte', { timeout: 30000 }); await bibAuf(p);
    ok(await bis(p, () => [...document.querySelectorAll('#leiste .bib-b')].map((b) => b.textContent).join('|') === 'Torten & Backwaren|Suppen'), 'nach dem Neuladen: die Folge bleibt', (await buecher(p)).join(' | '));
    ok(await bis(p, () => document.querySelector('#leiste .bib-b[aria-current]')?.textContent === 'Suppen'), 'nach dem Neuladen: das offene Buch ist gemerkt');

    /* ein vorhandener Name wird nicht überschrieben */
    const vor = (await ordnerInhalt(p))[B + 'Suppen.json'];
    await p.click('#leiste [data-a=bib-neu]'); await p.fill('#bib-name', 'suppen'); await p.click('.fenster [data-a=bib-neu-los]');
    ok(await bis(p, () => document.querySelector('#bib-da')), 'Neues Buch mit vorhandenem Namen: es wird gefragt');
    ok((await ordnerInhalt(p))[B + 'Suppen.json'] === vor && Object.keys(await ordnerInhalt(p)).filter((x) => x.startsWith(B)).length === 2, 'und nichts überschrieben, nichts angehängt');
    await p.click('.fenster [data-a=fenster-zu]');
    await k.close(); }

  console.log('B · Frisches Gerät: Erste Schritte bieten das Buch an');
  { const { p, k } = await geraet();
    await p.goto(ORT + '?leer'); await p.waitForSelector('#erste', { timeout: 30000 });
    await legeAb(p, B + 'Torten & Backwaren.json', JSON.stringify({ version: 11, exported: new Date().toISOString(), recipes: [{ uid: 't1', name: 'Zitronentarte', ings: [], steps: ['Backen'] }, { uid: 't2', name: 'Apfelkuchen', ings: [], steps: ['Backen'] }], menu: [], folders: [] }));
    await p.click('#erste [data-a=erste-tresor]'); await p.click('.fenster [data-a=ja]');
    ok(await bis(p, () => document.querySelector('#bib-angebot')), 'das Buch aus der Bibliothek wird angeboten');
    await p.click('#bib-angebot [data-buch="Torten & Backwaren"]'); await p.click('.fenster [data-a=bib-wechseln]');
    ok(await bis(p, () => document.querySelectorAll('.karte').length === 2), 'geöffnet: die zwei Rezepte sind da', String(await p.locator('.karte').count()));
    await leisteAuf(p); await bibAuf(p);
    ok(await bis(p, () => document.querySelector('#leiste .bib-b[aria-current]')?.textContent === 'Torten & Backwaren'), 'und es ist das offene Buch');
    await k.close(); }

  console.log('C · Handy-Browser ohne Ordnerwahl');
  { const { p, k } = await geraet({ picker: false });
    await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 }); await bibAuf(p);
    ok(await bis(p, () => document.querySelector('#leiste [data-bib=keiner]')), 'ein ehrlicher Satz statt eines toten Knopfs', await p.locator('#leiste .bib-inhalt').innerText().catch(() => '—'));
    await k.close(); }

  console.log('D · breiter Schirm: Seitenleiste');
  { const { p, k } = await geraet({ breite: 1280 });
    await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 });
    ok(await p.locator('#kopf .bib-kopf').count() === 1, 'in der Seitenleiste steht „Bibliothek“');
    await p.click('#kopf .bib-kopf'); await p.click('#kopf [data-a=bib-ordner]'); await p.click('.fenster [data-a=ja]');
    ok(await bis(p, () => document.querySelector('#kopf [data-bib=leer]')), 'aufgeklappt in der Seitenleiste');
    await k.close(); }

  console.log('E · APK mit gestellter Brücke');
  { const k = await browser.newContext({ locale: 'de-DE', viewport: { width: 420, height: 860 }, serviceWorkers: 'block' });
    await k.addInitScript(() => {
      const dateien = (window.__dateien = {}); window.__rufe = [];
      window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: {}, nativePromise: async (pl, m, o = {}) => {
        if (pl !== 'TresorOrdner') throw new Error('not implemented'); window.__rufe.push(m + ' ' + (o.pfad || o.ordner || ''));
        if (m === 'stand') return { gewaehlt: true, ort: 'Tresor' };
        if (m === 'liste') return { dateien: Object.keys(dateien).filter((x) => x.startsWith(o.ordner + '/') && !x.slice(o.ordner.length + 1).includes('/')).map((x) => ({ name: x.slice(o.ordner.length + 1), groesse: dateien[x].length, datum: 1 })) };
        if (m === 'lies') return dateien[o.pfad] == null ? {} : { text: dateien[o.pfad] };
        if (m === 'schreibe') { dateien[o.pfad] = o.text; return { ok: true }; }
        if (m === 'loesche') { const da = o.pfad in dateien; delete dateien[o.pfad]; return { geloescht: da }; }
        if (m === 'verschiebe') { if (!(o.von in dateien) || o.nach in dateien) throw new Error('Dort liegt schon eine Datei'); dateien[o.nach] = dateien[o.von]; delete dateien[o.von]; window.__rufe.push('verschiebe ' + o.von + ' → ' + o.nach); return { ok: true }; }
        return {}; } };
    });
    const p = await k.newPage(); p.on('pageerror', (e) => fehler.push(e.message)); await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 }); await bibAuf(p);
    ok(await bis(p, () => document.querySelector('#leiste [data-bib=leer]')), 'APK: Ordner gewählt, die Bibliothek ist leer');
    await p.click('#leiste [data-a=bib-neu]'); await p.fill('#bib-name', 'Brot'); await p.click('.fenster [data-a=bib-neu-los]');
    await bis(p, () => Object.keys(window.__dateien).length > 0);
    await tue(p, 'beispiele-weg'); await p.click('.fenster [data-a=ja]'); await warte(200); await verlassen(p);
    ok(await bis(p, () => (window.__dateien['Mein Rezeptbuch/Bibliothek/Brot.json'] || '').length < 2000), 'APK: das Buch wird über das Plugin überschrieben');
    const schreib = await p.evaluate(() => window.__rufe.filter((x) => x.startsWith('schreibe') && x.includes('/Bibliothek/')));
    ok(schreib.length >= 2 && schreib.every((x) => x === 'schreibe Mein Rezeptbuch/Bibliothek/Brot.json'), 'immer dieselbe Datei, nie „ (2)“', schreib.join(' · '));
    /* umbenennen in der APK: über TresorOrdner.verschiebe (gibt es seit den Bons), das Plugin muss dafür nicht neu sein */
    await zurueck(p); await leisteAuf(p); await bibAuf(p); await p.click('#leiste .bib-b:text-is("Brot")');
    if (await klick(p, '.fenster [data-a=bib-umbenennen]', 'APK: im Fenster steht „Umbenennen“')) { await p.fill('#bib-umname', 'Brote'); await p.click('.fenster [data-a=bib-umbenennen-los]'); }
    ok(await bis(p, () => window.__rufe.includes('verschiebe Mein Rezeptbuch/Bibliothek/Brot.json → Mein Rezeptbuch/Bibliothek/Brote.json')), 'APK: umbenennen geht über TresorOrdner.verschiebe', (await p.evaluate(() => window.__rufe.filter((x) => x.startsWith('verschiebe')))).join(' · '));
    ok(await bis(p, () => Object.keys(window.__dateien).filter((x) => x.includes('/Bibliothek/')).join('|') === 'Mein Rezeptbuch/Bibliothek/Brote.json'), 'APK: eine Datei „Brote.json“, „Brot.json“ ist weg');
    await k.close(); }

  console.log('F · Umbenennen');
  { const { p, k } = await geraet();
    await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 }); await bibAuf(p);
    await p.click('#leiste .bib-inhalt [data-a=bib-ordner]'); await p.click('.fenster [data-a=ja]'); await warte(400); await bibAuf(p);
    await p.click('#leiste [data-a=bib-neu]'); await p.fill('#bib-name', 'Mix Rezepte mit Getränken'); await p.click('.fenster [data-a=bib-neu-los]');
    const M = B + 'Mix Rezepte mit Getränken.json', AP = B + 'Aperitivo.json';
    let inh = {}; await bisNode(async () => (inh = await ordnerInhalt(p))[M], 8000);
    await legeAb(p, B + 'Suppen.json', inh[M]); await legeAb(p, B + 'Zucker.json', inh[M]);
    /* eine Änderung, beim Verlassen gespeichert: das legt die Sicherheitskopie unter dem ALTEN Namen an */
    await tue(p, 'beispiele-weg'); await p.click('.fenster [data-a=ja]'); await warte(200); await verlassen(p);
    ok(await bisNode(async () => kopien(inh = await ordnerInhalt(p)).some((x) => x.includes('Mix Rezepte mit Getränken (kopie)')), 6000), 'vorher: eine Sicherheitskopie unter dem alten Namen', kopien(inh).join(', '));
    await zurueck(p);
    const kopieAlt = kopien(inh).find((x) => x.includes('Mix Rezepte mit Getränken (kopie)')), inhaltAlt = inh[M];
    await leisteAuf(p); await p.click('#leiste .bib-kopf'); await bibAuf(p);
    ok(await bis(p, () => [...document.querySelectorAll('#leiste .bib-b')].map((b) => b.textContent).join('|') === 'Mix Rezepte mit Getränken|Suppen|Zucker'), 'drei Bücher', (await buecher(p)).join(' | '));
    { const g = await p.locator('#leiste .bib-buch[data-buch="Zucker"] .bib-griff').boundingBox(), z = await p.locator('#leiste .bib-buch[data-buch="Mix Rezepte mit Getränken"]').boundingBox();
      await p.mouse.move(g.x + g.width / 2, g.y + g.height / 2); await p.mouse.down(); await p.mouse.move(g.x + 4, z.y + 4, { steps: 6 }); await p.mouse.up(); }
    ok(await bis(p, () => [...document.querySelectorAll('#leiste .bib-b')].map((b) => b.textContent).join('|') === 'Zucker|Mix Rezepte mit Getränken|Suppen'), 'gezogen: Zucker | Mix | Suppen', (await buecher(p)).join(' | '));
    await warte(500);
    /* ein Tipp aufs offene Buch: „Umbenennen“ */
    await p.click('#leiste .bib-b:text-is("Mix Rezepte mit Getränken")');
    ok(await p.locator('.fenster [data-a=bib-umbenennen]').count() === 1, 'ein Tipp aufs offene Buch bietet „Umbenennen“ an');
    if (await klick(p, '.fenster [data-a=bib-umbenennen]', '„Umbenennen“ antippen')) {
      ok(await p.inputValue('#bib-umname') === 'Mix Rezepte mit Getränken', 'das Feld trägt den alten Namen');
      await p.fill('#bib-umname', 'Aperitivo'); await p.click('.fenster [data-a=bib-umbenennen-los]'); }
    ok(await bis(p, () => /„Mix Rezepte mit Getränken“ heißt jetzt „Aperitivo“/.test(document.querySelector('#toast')?.innerText || '')), 'die Meldung sagt es', await toast(p));
    inh = await ordnerInhalt(p);
    ok(Object.keys(inh).filter((x) => x.startsWith(B)).sort().join(' | ') === [AP, B + 'Suppen.json', B + 'Zucker.json'].join(' | '), 'genau eine Datei mit dem neuen Namen, die alte ist weg', Object.keys(inh).filter((x) => x.startsWith(B)).join(' | '));
    ok(inh[AP] === inhaltAlt, 'der Inhalt ist Byte für Byte derselbe');
    ok(!!inh[kopieAlt], 'die Sicherheitskopie unter dem alten Namen bleibt', kopieAlt);
    await leisteAuf(p); await bibAuf(p);
    ok(await bis(p, () => [...document.querySelectorAll('#leiste .bib-b')].map((b) => b.textContent).join('|') === 'Zucker|Aperitivo|Suppen'), 'die Folge zieht mit: Aperitivo an der Stelle von Mix', (await buecher(p)).join(' | '));
    ok(await bis(p, () => document.querySelector('#leiste .bib-b[aria-current]')?.textContent === 'Aperitivo'), 'das offene Buch heißt jetzt Aperitivo');
    /* danach eine echte Änderung (Zucker dazunehmen) und gespeichert: in die NEUE Datei, die alte entsteht nicht wieder */
    await leisteAuf(p); await bibAuf(p); await p.click('#leiste .bib-b:text-is("Zucker")'); await p.click('.fenster [data-a=bib-dazu]');
    ok(await bis(p, () => document.querySelectorAll('.karte').length > 0), 'Dazunehmen nach dem Umbenennen: Rezepte da');
    const n1 = await p.locator('.karte').count();
    await verlassen(p);
    ok(await bisNode(async () => anzahl((inh = await ordnerInhalt(p))[AP]) === n1, 6000), 'danach gespeichert: in die neue Datei', String(anzahl(inh[AP])) + ' statt ' + n1);
    await zurueck(p);
    ok(!inh[M], 'beim nächsten Speichern entsteht die alte Datei nicht wieder', Object.keys(inh).filter((x) => x.startsWith(B)).join(' | '));
    await p.reload(); await p.waitForSelector('.karte', { timeout: 30000 }); await bibAuf(p);
    ok(await bis(p, () => [...document.querySelectorAll('#leiste .bib-b')].map((b) => b.textContent).join('|') === 'Zucker|Aperitivo|Suppen'), 'nach dem Neuladen: Folge gleich', (await buecher(p)).join(' | '));
    ok(await bis(p, () => document.querySelector('#leiste .bib-b[aria-current]')?.textContent === 'Aperitivo'), 'nach dem Neuladen: Aperitivo ist offen');
    ok(await p.locator('.karte').count() === n1, 'nach dem Neuladen: dieselben Rezepte', `${await p.locator('.karte').count()} statt ${n1}`);
    /* Rechtsklick auf ein anderes Buch: umbenennen; ein vergebener Name (anders geschrieben) wird nicht überschrieben */
    const vorher = JSON.stringify(Object.entries(await ordnerInhalt(p)).filter(([x]) => x.startsWith(B)));
    await p.click('#leiste .bib-b:text-is("Suppen")', { button: 'right' });
    ok(await bis(p, () => document.querySelector('#bib-umname')?.value === 'Suppen'), 'Rechtsklick (Maus) öffnet „Buch umbenennen“');
    if (await p.locator('#bib-umname').count()) { await p.fill('#bib-umname', 'zucker'); await p.click('.fenster [data-a=bib-umbenennen-los]'); }
    ok(await bis(p, () => document.querySelector('#bib-da')), 'vergebener Name: es wird gefragt');
    ok(JSON.stringify(Object.entries(await ordnerInhalt(p)).filter(([x]) => x.startsWith(B))) === vorher, 'und nichts geändert, nichts überschrieben');
    await p.locator('.fenster [data-a=fenster-zu]').first().click({ timeout: 3000 }).catch(() => {});
    await k.close(); }

  ok(!fehler.length, 'keine Fehler in der Konsole', fehler.slice(0, 3).join(' | '));
} catch (f) { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); }
await ende();
