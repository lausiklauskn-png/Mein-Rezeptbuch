// Probe im echten Browser: „Erste Schritte“ und „🎁 Rezepte holen“ (Klaus 07.12.2026, Schritt 3.3).
// Klaus: „Wenn die App installiert wurde, egal wie, soll oben erst einmal eine Leiste entstehen. Wie möchtest du Rezepte haben? … vorgekaut mit
// Button … Wenn man keine Rezepte haben will, dann kann man das auch wegklicken … aus den Einstellungen … für Spätentschlossene.“
// Geprüft: (1) erster Start → Leiste mit „Geschenk behalten“, Pakete, Sicherung, „Leer anfangen“; (2) × blendet aus, auch nach dem Neuladen;
// (3) Einstellungen → „Erste Schritte zeigen“ holt sie zurück; (4) „Mehr Rezepte holen“ nennt die Pakete dieses Buches, ohne Alkohol;
// (5) leerer Start → „Geschenkbuch“ lädt 42 Rezepte als Beispiele; (6) „Geschenk behalten“ → eigene Rezepte, Leiste weg; (7) „Leer anfangen“ →
// leer, Leiste weg; (8) APK nachgestellt: der Katalog kommt von der öffentlichen Adresse (neues Paket ohne neue App), ohne Netz aus dem Paket.
// Aufruf: node tests/smoke_neu_erste.mjs   (am Gerät NICHT gemessen)
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join } from 'node:path'; import { createHash } from 'node:crypto';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd();
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, p)); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const ORT = `http://localhost:${srv.address().port}/neu/`;
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
process.on('unhandledRejection', (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); });
const browser = await chromium.launch(), fehler = [];
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
async function seite(adresse = ORT, vorher = null) {
  const k = await browser.newContext({ locale: 'de-DE', viewport: { width: 390, height: 820 }, serviceWorkers: 'block' });
  if (vorher) await vorher(k);
  const p = await k.newPage(); p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_FAILED|net::/.test(m.text()) && fehler.push(m.text()));
  await p.goto(adresse); await p.waitForSelector('#suchfeld', { timeout: 30000 }); return p;
}
const knoepfe = (p) => p.$$eval('#erste .erste-k', (l) => l.map((b) => b.dataset.a));
const ja = async (p) => { await p.click('[data-a=ja]'); await warte(300); };
const einstellungen = async (p) => { if (await p.locator('#leiste .fl-griff').isVisible()) await p.click('#leiste .fl-griff'); await p.click('#leiste [data-zu=werkstatt]'); if (!(await p.locator('[data-a=erste-zeigen]').count())) await p.click('[data-a=werk-auf][data-g=beispiele]'); };

try {
  console.log('1 · Erster Start');
  let p = await seite();
  await p.waitForSelector('#erste', { timeout: 8000 }).catch(() => {});
  ok(await p.locator('#erste').isVisible(), 'oben steht die Leiste „Erste Schritte“');
  /* Seit 07.12.2026 (Tresor-Ordner) steht dort, wo ein Ordner wählbar ist (dieser Chrome: showDirectoryPicker), ein fünfter Weg: „Tresor-Ordner wählen und
     wiederherstellen“. Die Zusicherung „vier Wege“ ist damit ersetzt, nicht stillschweigend getauscht; im Handy-Browser bleiben es vier (smoke_neu_tresorordner). */
  ok(JSON.stringify(await knoepfe(p)) === JSON.stringify(['erste-behalten', 'pakete', 'erste-einlesen', 'erste-tresor', 'erste-leer']), 'fünf Wege: Geschenk behalten, Pakete, Sicherung, Tresor-Ordner, leer anfangen', String(await knoepfe(p)));
  ok((await p.locator('[data-a=erste-behalten]').innerText()).includes('42'), '„Geschenk behalten“ nennt die 42 Rezepte', await p.locator('[data-a=erste-behalten]').innerText());
  const kasten = await p.locator('#erste').boundingBox(), such = await p.locator('#suchfeld').boundingBox();
  ok(kasten && such && kasten.y > such.y && kasten.x >= 0 && kasten.x + kasten.width <= 390, 'die Leiste steht unter der Suche und läuft nicht über den Rand', JSON.stringify(kasten));

  console.log('2 · Wegklicken');
  await p.click('[data-a=erste-weg]'); await warte(200);
  ok(!(await p.locator('#erste').count()) && (await p.locator('#toast').innerText()).includes('Ausgeblendet'), '× blendet aus und sagt, wo sie zurückkommt', await p.locator('#toast').innerText());
  await warte(800); await p.reload(); await p.waitForSelector('.karte', { timeout: 20000 });
  ok(!(await p.locator('#erste').count()), 'nach dem Neuladen bleibt sie weg');

  console.log('3 · Für Spätentschlossene');
  await einstellungen(p);
  ok(await p.locator('[data-a=erste-zeigen]').count() === 1 && await p.locator('[data-a=pakete]').count() >= 1, 'Einstellungen → Rezepte holen: „Erste Schritte zeigen“ und „Rezepte holen“');
  await p.click('[data-a=erste-zeigen]'); await p.waitForSelector('#erste', { timeout: 5000 }).catch(() => {});
  ok(await p.locator('#erste').isVisible(), '„Erste Schritte zeigen“ holt die Leiste auf den Start zurück');

  console.log('4 · Mehr Rezepte holen');
  await p.click('#erste [data-a=pakete]'); await p.waitForSelector('#pakete-liste [data-paket]', { timeout: 8000 }).catch(() => {});
  const ids = await p.$$eval('#pakete-liste [data-paket]', (l) => l.map((b) => b.dataset.paket));
  ok(JSON.stringify(ids) === JSON.stringify(['rezeptbuch-geschenk', 'beispielbuch-mein-rezeptbuch', 'foodzine-beispiele']), 'die Pakete dieses Buches, das mit Alkohol nicht', ids.join(', '));
  await p.context().close();

  console.log('5 · Leerer Start: Geschenkbuch');
  p = await seite(ORT + '?leer');
  await p.waitForSelector('#erste', { timeout: 8000 }).catch(() => {});
  ok(JSON.stringify(await knoepfe(p)) === JSON.stringify(['erste-paket', 'pakete', 'erste-einlesen', 'erste-tresor', 'neu']), 'ohne Beispiele: Geschenkbuch, Pakete, Sicherung, Tresor-Ordner, selbst anfangen', String(await knoepfe(p)));
  await p.click('[data-a=erste-paket]');
  await p.waitForFunction(() => document.querySelectorAll('.karte').length >= 40, null, { timeout: 60000 }).catch(() => {});
  const n = await p.locator('.karte').count();
  ok(n === 42, 'das Geschenkbuch bringt seine 42 Rezepte', String(n));
  await p.waitForSelector('[data-a=erste-behalten]', { timeout: 5000 }).catch(() => {});
  ok(await p.locator('[data-a=erste-behalten]').count() === 1, 'sie kommen als Beispiele; die Leiste bietet jetzt „Geschenk behalten“');

  console.log('6 · Geschenk behalten');
  await p.click('[data-a=erste-behalten]'); await ja(p);
  ok(!(await p.locator('#erste').count()), 'danach ist die Leiste weg (es gibt eigene Rezepte)');
  await einstellungen(p);
  ok(!(await p.locator('[data-a=beispiele-weg]').count()), 'es sind keine Beispiele mehr da (alle gehören jetzt dir)');
  await p.context().close();

  console.log('7 · Leer anfangen');
  p = await seite();
  await p.waitForSelector('[data-a=erste-leer]', { timeout: 8000 }).catch(() => {});
  await p.click('[data-a=erste-leer]'); await ja(p);
  ok(!(await p.locator('.karte').count()) && !(await p.locator('#erste').count()) && await p.locator('.leer.einladung').count() === 1, 'keine Rezepte, keine Leiste, die Einladung „Noch keine Rezepte“');
  await p.context().close();

  console.log('8 · APK nachgestellt: Katalog von der öffentlichen Adresse');
  const katalog = JSON.parse(await readFile(join(WURZEL, 'beispiele/KATALOG.json'), 'utf8'));
  const torte = JSON.stringify({ version: 10, recipes: [{ uid: 'r-torte1', name: 'Schwarzwälder Kirschtorte', cat: 'backen', servings: 12, ings: [], steps: [] }, { uid: 'r-torte2', name: 'Käsetorte', cat: 'backen', servings: 12, ings: [], steps: [] }] });
  const fern = { ...katalog, pakete: [...katalog.pakete, { id: 'torten', titel: 'Torten: 2 Rezepte', datei: 'torten.json', art: 'rezepte', alkohol: false, anzahl: 2, bytes: torte.length, sha256: createHash('sha256').update(torte).digest('hex'), fuer: ['rezeptbuch'] }, { id: 'kaputt', titel: 'Kaputt: 2 Rezepte', datei: 'kaputt.json', art: 'rezepte', alkohol: false, anzahl: 2, bytes: torte.length, sha256: '0'.repeat(64), fuer: ['rezeptbuch'] }] };
  const rufe = [];
  const apk = (netz) => async (k) => {
    await k.addInitScript(() => { window.Capacitor = { isNativePlatform: () => true, Plugins: { App: { getLaunchUrl: async () => undefined, addListener: () => ({ remove() {} }) } }, nativePromise: async () => ({}) }; });
    await k.route('https://lausiklauskn-png.github.io/**', (r) => { rufe.push(r.request().url()); if (!netz) return r.abort(); const u = r.request().url(); if (u.endsWith('/Mein-Rezeptbuch/beispiele/KATALOG.json')) return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(fern) }); if (u.endsWith('/Mein-Rezeptbuch/beispiele/kaputt.json')) return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: torte.replace('Kirschtorte', 'Fremdtorte') }); if (u.endsWith('/Mein-Rezeptbuch/beispiele/torten.json')) return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: torte }); return r.abort(); });
  };
  p = await seite(ORT + '?leer', apk(true));
  await p.waitForSelector('#erste', { timeout: 8000 }).catch(() => {});
  await p.click('#erste [data-a=pakete]'); await p.waitForSelector('#pakete-liste [data-paket]', { timeout: 8000 }).catch(() => {});
  ok(await p.locator('#pakete-liste [data-paket=torten]').count() === 1, 'ein Paket, das nach dem Bau der App dazukam, steht in der Liste', (await p.$$eval('#pakete-liste [data-paket]', (l) => l.map((b) => b.dataset.paket))).join(', '));
  await p.click('#pakete-liste [data-paket=torten]');
  await p.waitForFunction(() => [...document.querySelectorAll('.karte')].some((e) => e.innerText.includes('Kirschtorte')), null, { timeout: 8000 }).catch(() => {});
  ok(await p.locator('.karte', { hasText: 'Kirschtorte' }).count() === 1 && rufe.some((u) => u.endsWith('torten.json')), 'und lädt von dort');
  await p.click('#erste [data-a=pakete]').catch(() => p.click('[data-a=pakete]')); await p.waitForSelector('#pakete-liste [data-paket=kaputt]', { timeout: 8000 }).catch(() => {});
  await p.click('#pakete-liste [data-paket=kaputt]').catch(() => {}); await p.waitForFunction(() => /beschädigt/.test(document.querySelector('#toast')?.innerText || ''), null, { timeout: 8000 }).catch(() => {});
  ok(!(await p.locator('.karte', { hasText: 'Fremdtorte' }).count()) && (await p.locator('#toast').innerText()).includes('beschädigt'), 'ein Paket mit falscher Prüfsumme wird nicht eingelesen', await p.locator('#toast').innerText());
  await p.context().close();
  rufe.length = 0;
  p = await seite(ORT + '?leer', apk(false));
  await p.waitForSelector('#erste', { timeout: 8000 }).catch(() => {});
  await p.click('#erste [data-a=pakete]'); await p.waitForSelector('#pakete-liste [data-paket]', { timeout: 8000 }).catch(() => {});
  const ohne = await p.$$eval('#pakete-liste [data-paket]', (l) => l.map((b) => b.dataset.paket));
  ok(rufe.length > 0 && ohne.includes('rezeptbuch-geschenk') && !ohne.includes('torten'), 'ohne Netz: der Katalog aus dem Paket', ohne.join(', '));
  await p.context().close();

  ok(!fehler.length, 'keine Fehler in der Konsole', fehler.slice(0, 3).join(' | '));
} catch (f) { rot++; console.log('  ✗ ROT: Absturz — ' + f.message); }
await browser.close(); srv.close();
console.log(`\n${gruen} grün · ${rot} ROT`);
process.exitCode = rot ? 1 : 0;
