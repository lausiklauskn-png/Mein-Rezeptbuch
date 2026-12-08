// Probe im echten Browser: gemeinsamer Tresor-Ordner (Klaus 07.12.2026: „Die Sicherungen können als JSON gemacht werden, aber das Backup
// der App, und das soll alles im Prinzip alles an einem Ort sein. Auch von meinem Mixarium.“).
// Befund vorher: im Browser landete jede Sicherung im Download-Ordner, in der APK fragte Android jedes Mal, unter Windows „Speichern unter“.
// Geprüft:
//  A · Computer-Browser (Chrome): der Ordner ist ein echter Ordner der Dateisystem-API (Origin Private File System), showDirectoryPicker
//      gibt ihn zurück. Satz vor der Wahl · Sichern legt in <Ordner>/Mein Rezeptbuch/Sicherungen ab, kein Download · automatisch im
//      Leerlauf, fünf bleiben (bis Kern 0.44 zehn; Klaus 08.12.2026, Bibliothek), von Hand gespeicherte bleiben · einzelne Rezepte je Datei, Doppelte mit Zusatz · „Sicherung einlesen“ zeigt
//      die Dateien, neueste zuerst, getrennt · nach dem Neuladen gemerkt · ohne Ordner lädt der Start den Kern-Baustein nicht.
//  B · Frisches Gerät: „Erste Schritte“ → Tresor-Ordner wählen → neueste Sicherung einlesen → Ersetzen.
//  C · Handy-Browser (ohne showDirectoryPicker): die Einstellungen sagen es, kein Knopf in „Erste Schritte“, Sichern bleibt ein Download.
//  D · APK mit gestellter Brücke (Plugin TresorOrdner wie paket/android/TresorOrdnerPlugin.java.vorlage); ältere APK ohne Plugin.
// Aufruf: node tests/smoke_neu_tresorordner.mjs   (am Gerät NICHT gemessen)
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
const ende = async () => { await browser.close().catch(() => {}); srv.close(); console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0; };
process.on('unhandledRejection', async (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); await ende(); });
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const SATZ = 'Lege einen Ordner „Tresor“ an und wähle ihn. Alle Apps wählen denselben.';

/* Computer-Browser: showDirectoryPicker gibt einen echten Ordner im Origin Private File System zurück. */
async function computer(mitPicker = true) {
  const k = await browser.newContext({ locale: 'de-DE', viewport: { width: 420, height: 860 }, serviceWorkers: 'block', acceptDownloads: true });
  await k.addInitScript((mit) => {
    window.__abbruch = false;
    if (!mit) { try { delete window.showDirectoryPicker; delete Window.prototype.showDirectoryPicker; } catch { /* egal */ } window.showDirectoryPicker = undefined; return; }
    window.showDirectoryPicker = async () => { if (window.__abbruch) throw new DOMException('abgebrochen', 'AbortError'); return (await navigator.storage.getDirectory()).getDirectoryHandle('Tresor', { create: true }); };
  }, mitPicker);
  const p = await k.newPage();
  p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && fehler.push(m.text()));
  await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  return { p, k };
}
/* Dateien im gestellten Ordner (OPFS): { 'Mein Rezeptbuch/Sicherungen/x.json': text } */
const ordnerInhalt = (p) => p.evaluate(async () => { const aus = {}; const geh = async (d, pfad) => { for await (const [n, e] of d.entries()) { if (e.kind === 'directory') await geh(e, pfad + n + '/'); else aus[pfad + n] = await (await e.getFile()).text(); } }; try { await geh(await (await navigator.storage.getDirectory()).getDirectoryHandle('Tresor'), ''); } catch { /* leer */ } return aus; });
const legeAb = (p, pfad, text) => p.evaluate(async ([pfad, text]) => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Tresor', { create: true }); const t = pfad.split('/'); for (const x of t.slice(0, -1)) d = await d.getDirectoryHandle(x, { create: true }); const f = await d.getFileHandle(t.at(-1), { create: true }); const s = await f.createWritable(); await s.write(text); await s.close(); }, [pfad, text]);
const toast = (p) => p.locator('#toast').innerText().catch(() => '');
const einstellungen = async (p) => { if (await p.locator('#leiste .fl-griff').isVisible()) await p.click('#leiste .fl-griff'); await p.click('#leiste [data-zu=werkstatt]'); if (!(await p.locator('[data-a=werk-auf][data-g=sichern][aria-expanded=true]').count())) await p.click('[data-a=werk-auf][data-g=sichern]'); await p.waitForFunction(() => document.querySelector('#to-stand')?.dataset.to, null, { timeout: 8000 }).catch(() => {}); };
const bis = (p, f, arg, ms = 8000) => p.waitForFunction(f, arg, { timeout: ms }).then(() => true).catch(() => false);
const S = 'Mein Rezeptbuch/Sicherungen/', R = 'Mein Rezeptbuch/Rezepte/';

try {
  console.log('A · Computer-Browser mit echtem Ordner (Dateisystem-API)');
  let sicherungText = '';
  { const { p, k } = await computer();
    await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 }); await warte(1500);
    ok(!angefragt.some((x) => x.endsWith('tresorordner.mjs')), 'ohne gewählten Ordner lädt der Start den Baustein nicht (Lighthouse)');
    /* elf alte automatische und eine von Hand, damit das Aufräumen etwas zu tun hat */
    /* die von Hand gespeicherte ZUERST: sie ist dann die älteste Datei – nimmt das Aufräumen sie mit, fällt genau ihre Zusicherung (Gegenprobe) */
    await legeAb(p, `${S}Mein Rezeptbuch 2025-12-24 18-00.json`, '{"recipes":[]}'); await warte(20);
    for (let i = 1; i <= 11; i++) await legeAb(p, `${S}Mein Rezeptbuch 2026-01-${String(i).padStart(2, '0')} 12-00 (auto).json`, '{"recipes":[]}'); await legeAb(p, 'Mein Mixarium/Sicherungen/fremd.json', '{"recipes":[]}');
    await einstellungen(p);
    ok(await p.locator('#to-stand[data-to=frei]').count() === 1 && (await p.locator('#to-stand').innerText()).includes(SATZ), 'Einstellungen → Sichern: „Tresor-Ordner wählen“ mit dem Satz', await p.locator('#to-stand').innerText().catch(() => '—'));
    await p.click('#to-stand'); await p.waitForSelector('#to-satz', { timeout: 5000 }).catch(() => {});
    ok((await p.locator('#to-satz').innerText().catch(() => '')) === SATZ, 'vor der Wahl steht der Satz, wortgleich für alle Apps');
    await p.evaluate(() => { window.__abbruch = true; }); await p.click('.fenster [data-a=ja]'); await warte(400);
    ok((await toast(p)).includes('Kein Ordner gewählt') && await p.locator('#to-stand[data-to=frei]').count() === 1, 'abgebrochen: kein Ordner, die Zeile bleibt „wählen“', await toast(p));
    await p.evaluate(() => { window.__abbruch = false; }); await p.click('#to-stand'); await p.click('.fenster [data-a=ja]');
    ok(await bis(p, () => document.querySelector('#to-stand')?.dataset.to === 'gewaehlt'), 'gewählt: die Zeile nennt den Ordner');
    ok((await p.locator('#to-stand').innerText()).includes('„Tresor“'), 'der Name des Ordners steht da', await p.locator('#to-stand').innerText());
    /* fertig ist die automatische erst, wenn sie Inhalt hat und das Aufräumen durch ist (die Datei entsteht leer, der Inhalt kommt beim Schließen).
       Gewartet wird hier in Node: ein waitForFunction mit async-Prüfung ist sofort „wahr“ (eine Zusage ist ein Objekt) – so war es zuerst blind. */
    const autoFertig = async (ms) => { for (const t0 = Date.now(); Date.now() - t0 < ms; await warte(300)) { const i = await ordnerInhalt(p), a = Object.keys(i).filter((x) => x.startsWith(S) && /\(auto\)(?: \(\d+\))?\.json$/.test(x)); if (a.some((x) => !x.includes('2026-01-') && i[x].length > 0) && a.length <= 5) return true; } return false; };
    ok(await autoFertig(15000), 'kurz nach der Wahl: eine automatische Sicherung im Leerlauf');
    let inh = await ordnerInhalt(p); const n = await p.locator('.karte').count().catch(() => 0);
    const AUTO = /\(auto\)(?: \(\d+\))?\.json$/; const auto = Object.keys(inh).filter((x) => x.startsWith(S) && AUTO.test(x));
    ok(auto.length === 5, 'fünf automatische bleiben', String(auto.length) + ' ' + auto.map((x) => x.slice(S.length) + ':' + inh[x].length).join(', '));
    ok(!(S + 'Mein Rezeptbuch 2026-01-01 12-00 (auto).json' in inh) && !(S + 'Mein Rezeptbuch 2026-01-07 12-00 (auto).json' in inh) && (S + 'Mein Rezeptbuch 2026-01-08 12-00 (auto).json' in inh), 'die sieben ältesten automatischen sind gelöscht');
    ok(S + 'Mein Rezeptbuch 2025-12-24 18-00.json' in inh, 'die von Hand gespeicherte bleibt, auch wenn sie älter ist');
    ok('Mein Mixarium/Sicherungen/fremd.json' in inh, 'der Ordner der anderen App bleibt unberührt');
    const neuAuto = auto.find((x) => !x.includes('2026-01-')); let a = null; try { a = JSON.parse(inh[neuAuto]); } catch { /* bleibt null */ }
    ok(a?.recipes?.length > 0 && a.version === 11 && !JSON.stringify(a).match(/sk-ant|"anthropic"\s*:\s*"sk/), 'die automatische ist eine Komplett-Sicherung (Fassung 11), ohne KI-Schlüssel', String(a?.recipes?.length));
    await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await warte(1200);
    inh = await ordnerInhalt(p); ok(Object.keys(inh).filter((x) => AUTO.test(x) && !x.includes('2026-01-')).length === 1, 'beim Verlassen am selben Tag keine zweite automatische');
    await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); });

    let dl = false; p.on('download', () => { dl = true; });
    await einstellungen(p); await p.click('.gruppe[data-g=sichern] [data-a=sichern]'); await warte(800);
    inh = await ordnerInhalt(p); const hand = Object.keys(inh).filter((x) => x.startsWith(S) && /\d\d-\d\d\.json$/.test(x) && !x.includes('2025-12-24'));
    ok(hand.length === 1 && !dl, 'Sichern legt die Sicherung in den Ordner, kein Download', hand.join(', '));
    ok((await toast(p)).includes('Sicherung gespeichert') && (await toast(p)).includes(hand[0]?.slice(S.length) || '§'), 'die Meldung nennt die Datei', await toast(p));
    sicherungText = inh[hand[0]] || ''; let h = null; try { h = JSON.parse(sicherungText); } catch { /* null */ }
    ok(h?.recipes?.length === a?.recipes?.length && h.recipes.length > 0, 'von Hand: dieselbe Komplett-Sicherung', `${h?.recipes?.length}`);

    console.log('   einzelne Rezepte');
    await einstellungen(p); await p.click('[data-a=to-rezepte]'); await p.waitForSelector('.to-wahl', { timeout: 5000 }).catch(() => {});
    const namen = await p.locator('.to-wahl').evaluateAll((l) => l.slice(0, 2).map((x) => x.closest('label').querySelector('span').firstChild.textContent));
    await p.locator('.to-wahl').nth(0).check(); await p.locator('.to-wahl').nth(1).check();
    ok((await p.locator('#to-anzahl').innerText()) === '2 Rezepte speichern', 'der Knopf zählt mit', await p.locator('#to-anzahl').innerText());
    await p.click('[data-a=to-rezepte-los]'); await warte(800); inh = await ordnerInhalt(p);
    const rz = Object.keys(inh).filter((x) => x.startsWith(R));
    ok(rz.length === 2 && namen.every((nm) => rz.includes(R + nm.replace(/[\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim() + '.json')), 'je Rezept eine Datei unter seinem Namen', rz.join(' · ') + ' / ' + namen.join(' · '));
    let e1 = null; try { e1 = JSON.parse(inh[rz.find((x) => x.includes(namen[0]))]); } catch { /* null */ }
    ok(e1?.recipes?.length === 1 && e1.recipes[0].name === namen[0] && e1.version === 11 && !('notizen' in e1), 'Format: eine Sicherung mit genau diesem Rezept, ohne Notizen-Block', JSON.stringify(e1?.recipes?.map((r) => r.name)));
    await p.click('[data-a=to-rezepte]'); await p.waitForSelector('.to-wahl'); await p.locator('.to-wahl').nth(0).check(); await p.click('[data-a=to-rezepte-los]'); await warte(800);
    inh = await ordnerInhalt(p); ok(Object.keys(inh).some((x) => x === R + namen[0] + ' (2).json'), 'derselbe Name noch einmal → „ (2)“, nichts überschrieben', Object.keys(inh).filter((x) => x.startsWith(R)).join(' · '));

    console.log('   Sicherung einlesen');
    await einstellungen(p); await p.click('.gruppe[data-g=sichern] [data-a=einlesen]'); await p.waitForSelector('[data-teil=sicherungen]', { timeout: 5000 }).catch(() => {});
    const sl = await p.locator('[data-teil=sicherungen] [data-a=to-lesen]').evaluateAll((l) => l.map((x) => x.dataset.name));
    ok(sl.length === 7 && sl[0] === hand[0].slice(S.length), 'Sicherungen: alle sieben, die neueste zuerst', sl[0]);
    ok(!sl.includes('fremd.json'), 'die Sicherungen der anderen App stehen nicht darin');
    const rl = await p.locator('[data-teil=rezepte] [data-a=to-lesen]').count();
    ok(rl === 3, 'einzelne Rezepte getrennt darunter', String(rl));
    ok(await p.locator('.fenster [data-a=einlesen-datei]').count() === 1, 'der Dateiwähler bleibt als zweiter Weg');
    await p.locator(`[data-teil=rezepte] [data-name="${namen[1]}.json"]`).click(); await p.waitForSelector('#datei-inhalt', { timeout: 5000 }).catch(() => {});
    ok((await p.locator('#datei-inhalt').innerText().catch(() => '')) === '1 Rezept in der Datei' && (await p.locator('#datei-name').innerText().catch(() => '')) === namen[1] + '.json', 'ein Tipp liest die Datei: Frage Hinzufügen/Ersetzen mit Dateinamen');
    await p.click('[data-a=datei-dazu]'); await warte(400); ok((await toast(p)).includes('schon da'), 'Hinzufügen erkennt das vorhandene Rezept', await toast(p));

    console.log('   neu laden');
    await p.reload(); await p.waitForSelector('.karte', { timeout: 30000 }); await einstellungen(p);
    ok(await p.locator('#to-stand[data-to=gewaehlt]').count() === 1 && (await p.locator('#to-stand').innerText()).includes('automatisch zuletzt'), 'nach dem Neuladen gemerkt, mit der letzten automatischen', await p.locator('#to-stand').innerText().catch(() => '—'));
    await k.close(); }

  console.log('B · Frisches Gerät: Erste Schritte → wiederherstellen');
  { const { p, k } = await computer();
    await p.goto(ORT + '?leer'); await p.waitForSelector('#erste', { timeout: 30000 });
    await legeAb(p, S + 'Mein Rezeptbuch 2026-12-01 08-00 (auto).json', '{"version":11,"recipes":[{"uid":"r-alt","name":"Alte Suppe","cat":"suppe","ings":[],"steps":[]}]}');
    await legeAb(p, S + 'Mein Rezeptbuch 2026-12-07 09-00.json', sicherungText);
    const n = JSON.parse(sicherungText).recipes.length;
    ok(await p.locator('#erste [data-a=erste-tresor]').count() === 1, '„Tresor-Ordner wählen und wiederherstellen“ steht in den ersten Schritten');
    await p.click('#erste [data-a=erste-tresor]'); await p.waitForSelector('#to-satz', { timeout: 5000 }).catch(() => {}); await p.click('.fenster [data-a=ja]');
    await p.waitForSelector('#datei-inhalt', { timeout: 8000 }).catch(() => {});
    ok((await p.locator('#datei-name').innerText().catch(() => '')) === 'Mein Rezeptbuch 2026-12-07 09-00.json', 'die neueste Komplett-Sicherung wird gelesen', await p.locator('#datei-name').innerText().catch(() => '—'));
    await p.click('[data-a=datei-ersetzen]'); await warte(800);
    const z = await p.evaluate(() => document.querySelectorAll('.karte').length);
    ok((await toast(p)).includes(`Ersetzt: ${n} Rezepte`), 'Ersetzen: alle Rezepte der Sicherung sind da', await toast(p) + ` · ${z} Karten`);
    await k.close(); }

  console.log('C · Handy-Browser ohne Ordnerwahl');
  { const { p, k } = await computer(false);
    await p.goto(ORT + '?leer'); await p.waitForSelector('#erste', { timeout: 30000 });
    ok(await p.locator('#erste [data-a=erste-tresor]').count() === 0, 'kein Tresor-Knopf in den ersten Schritten');
    await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 }); await einstellungen(p);
    ok(await p.locator('#to-stand[data-to=keiner]').count() === 1 && /Download-Ordner/.test(await p.locator('#to-stand').innerText()), 'die Einstellungen sagen ehrlich: hier landen Sicherungen im Download-Ordner', await p.locator('#to-stand').innerText().catch(() => '—'));
    const dl = p.waitForEvent('download', { timeout: 5000 }).then((d) => d.suggestedFilename()).catch(() => '');
    await p.click('.gruppe[data-g=sichern] [data-a=sichern]');
    ok(/\.json$/.test(await dl), 'Sichern bleibt ein Download');
    await k.close(); }

  console.log('D · APK (gestellte Brücke)');
  async function apk(mitPlugin = true) {
    const k = await browser.newContext({ locale: 'de-DE', viewport: { width: 390, height: 800 }, serviceWorkers: 'block' });
    await k.addInitScript((mit) => {
      window.__dateien = {}; window.__rufe = []; window.__gewaehlt = false;
      window.Capacitor = { isNativePlatform: () => true, Plugins: { App: { getLaunchUrl: async () => undefined, addListener: () => ({ remove() {} }) } },
        nativePromise: async (plugin, m, o) => {
          if (plugin !== 'TresorOrdner' || !mit) throw Object.assign(new Error(`"${plugin}" plugin is not implemented on android`), { code: 'UNIMPLEMENTED' });
          window.__rufe.push(m);
          const D = window.__dateien;
          if (m === 'stand') return { gewaehlt: window.__gewaehlt, ort: window.__gewaehlt ? 'Tresor' : '' };
          if (m === 'waehlen') { window.__gewaehlt = true; return { ort: 'Tresor' }; }
          if (!window.__gewaehlt) throw new Error('kein Ordner gewählt');
          if (m === 'liste') return { dateien: Object.keys(D).filter((x) => x.startsWith(o.ordner + '/') && !x.slice(o.ordner.length + 1).includes('/')).map((x) => ({ name: x.slice(o.ordner.length + 1), groesse: D[x].length, datum: Date.now() })) };
          if (m === 'lies') return D[o.pfad] != null ? { text: D[o.pfad] } : {};
          if (m === 'schreibe') { D[o.pfad] = o.text; return { ok: true }; }
          if (m === 'loesche') { const da = o.pfad in D; delete D[o.pfad]; return { geloescht: da }; }
          return {};
        } };
    }, mitPlugin);
    const p = await k.newPage(); p.on('pageerror', (e) => fehler.push(e.message));
    await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 }); return { p, k };
  }
  { const { p, k } = await apk();
    await einstellungen(p);
    ok(await p.locator('#to-stand[data-to=frei]').count() === 1, 'APK: „Tresor-Ordner wählen“ steht da');
    await p.click('#to-stand'); await p.click('.fenster [data-a=ja]');
    ok(await bis(p, () => document.querySelector('#to-stand')?.dataset.to === 'gewaehlt'), 'APK: Ordnerwahl über das Plugin (waehlen)');
    ok(await bis(p, () => Object.keys(window.__dateien).some((x) => x.endsWith('(auto).json')), null, 15000), 'APK: automatische Sicherung über das Plugin');
    await p.click('.gruppe[data-g=sichern] [data-a=sichern]'); await warte(600);
    const d = await p.evaluate(() => Object.keys(window.__dateien));
    ok(d.some((x) => /^Mein Rezeptbuch\/Sicherungen\/Mein Rezeptbuch \d{4}-\d\d-\d\d \d\d-\d\d\.json$/.test(x)), 'APK: Sichern schreibt in Sicherungen/, ohne Android-Dialog', d.join(' · '));
    ok(!(await p.evaluate(() => window.__rufe)).includes('speichern'), 'APK: der Speichern-Dialog (AppDatei) wird nicht gerufen');
    await k.close(); }
  { const { p, k } = await apk(false);
    await einstellungen(p); await p.click('#to-stand'); await p.click('.fenster [data-a=ja]'); await warte(500);
    ok((await toast(p)).includes('kennt den Tresor-Ordner noch nicht'), 'ältere APK ohne Plugin: sagt es, statt still nichts zu tun', await toast(p));
    await k.close(); }

  ok(!fehler.length, 'keine Fehler auf der Seite', fehler.slice(0, 3).join(' | '));
} catch (f) { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.stack || f)); }
await ende();
