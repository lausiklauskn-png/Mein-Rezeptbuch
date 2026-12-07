// Probe im echten Browser: ein Rezept per QR-Code teilen und empfangen (Klaus 07.12.2026).
// Befund damals: aus der APK geteilt, stand https://localhost/… im Code – das andere Handy öffnete sich selbst, „nichts passierte“.
// Geprüft wird hier: (1) der Code trägt im Browser die eigene Seite, im Paket die öffentliche Adresse der Ausgabe;
// (2) ein leeres Gerät beginnt NUR mit dem geteilten Rezept; (3) das Empfangsfenster schließt nicht bei einem Tipp daneben;
// (4) „Nein, danke“ auf einem leeren Gerät gibt den gewöhnlichen Start; (5) ein Link über „Teilen“ an die App ist ein Rezept, keine Webseite;
// (6) im Android-Browser steht „In meiner App öffnen“, nach ?keine-app der Hinweis; (7) die APK liest ihre Start-Adresse (Schema).
// Aufruf: node tests/smoke_neu_teilen.mjs   (am Gerät NICHT gemessen; die APK ist hier nur nachgestellt)
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join } from 'node:path';
import { teilLink } from '../kern/teilen/qr.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd();
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, p)); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const ORT = `http://localhost:${srv.address().port}/neu/`;
const AUSGABE = JSON.parse(await readFile(join(WURZEL, 'ausgaben/rezeptbuch/ausgabe.json'), 'utf8')), OEFF = AUSGABE.teilen.webAdresse;
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
const browser = await chromium.launch(), fehler = [];
const REZEPT = { uid: 'r-teil', name: 'Grießbrei mit Zimt', cat: 'suppe', servings: 2, prepTime: 15, flavors: [], ings: [{ amt: '500', unit: 'ml', name: 'Milch' }, { amt: '60', unit: 'g', name: 'Grieß' }], steps: [{ txt: 'Milch aufkochen.' }, { txt: 'Grieß einrühren.' }, { txt: 'Mit Zimt bestreuen.' }] };
const LINK = await teilLink(REZEPT, ORT), LAST = LINK.slice(LINK.indexOf('#share='));

async function seite(adresse, { ua, paket, launch } = {}) {
  const k = await browser.newContext({ locale: 'de-DE', viewport: { width: 390, height: 800 }, serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'], ...(ua ? { userAgent: ua } : {}) });
  if (paket) await k.addInitScript((u) => { window.Capacitor = { isNativePlatform: () => true, Plugins: { App: { getLaunchUrl: async () => (u ? { url: u } : undefined), addListener: () => ({ remove() {} }) } } }; }, launch || '');
  const p = await k.newPage();
  p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && fehler.push(m.text()));
  await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await p.goto(adresse); return { p, k };
}
const rezepte = (p) => p.evaluate(() => new Promise((ja) => { const a = indexedDB.open('KuechenKern-rezeptbuch', 1); a.onupgradeneeded = () => a.result.createObjectStore('zustand'); a.onsuccess = () => { const g = a.result.transaction('zustand').objectStore('zustand').get('alles'); g.onsuccess = () => ja((g.result?.zustand?.rezepte || []).filter((r) => r && r.name).map((r) => r.name)); g.onerror = () => ja(null); }; }));
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

try {
  console.log('1 · Der Code trägt die richtige Adresse');
  { const { p, k } = await seite(ORT);
    await p.waitForSelector('.karte'); await p.locator('.karte').first().click(); await p.waitForSelector('.rezept-held h1');
    if (!(await p.locator('.rwerk').count())) await p.click('[data-a=rleiste]'); await p.click('.rwerk [data-a=rmenue]'); await p.click('#rmenue [data-a=qr]'); await p.waitForSelector('#qr-bild svg');
    await p.click('[data-a=qr-kopieren]'); const l = await p.evaluate(() => navigator.clipboard.readText());
    ok(l.startsWith(ORT + '#share=') || l.startsWith(ORT + 'index.html#share='), 'im Browser: die Seite, auf der die App läuft', l.slice(0, 60)); await k.close(); }
  { const { p, k } = await seite(ORT, { paket: true });
    await p.waitForSelector('.karte'); await p.locator('.karte').first().click(); await p.waitForSelector('.rezept-held h1');
    if (!(await p.locator('.rwerk').count())) await p.click('[data-a=rleiste]'); await p.click('.rwerk [data-a=rmenue]'); await p.click('#rmenue [data-a=qr]'); await p.waitForSelector('#qr-bild svg');
    await p.click('[data-a=qr-kopieren]'); const l = await p.evaluate(() => navigator.clipboard.readText());
    ok(l.startsWith(OEFF + '#share=') && !/localhost/.test(l), 'im Paket (APK nachgestellt): die öffentliche Adresse der Ausgabe, kein localhost', l.slice(0, 70)); await k.close(); }

  console.log('2 · Leeres Gerät: nur das geteilte Rezept');
  { const { p, k } = await seite(ORT + LAST);
    await p.waitForSelector('#empfang', { timeout: 15000 });
    ok((await p.locator('.empf-name').innerText()).includes(REZEPT.name) && (await p.locator('.empf-umfang').innerText()).includes('2 Zutaten · 3 Schritte'), 'das Fenster nennt Rezept, Zutaten und Schritte');
    ok(!(await p.locator('#empf-app').count()), 'am Rechner (kein Android) kein „In meiner App öffnen“');
    await p.mouse.click(195, 30); await warte(300);
    ok(await p.locator('#empfang').count() === 1, 'ein Tipp daneben schließt das Fenster NICHT (in der alten App ging das Rezept so verloren)');
    ok(!new URL(p.url()).hash, 'der Link steht nicht mehr in der Adressleiste (Neuladen bietet es nicht noch einmal an)');
    await p.click('[data-a=empf-ja]'); await warte(800);
    const n = await rezepte(p); ok(Array.isArray(n) && n.length === 1 && n[0] === REZEPT.name, 'im Buch steht genau dieses eine Rezept, keine Startrezepte', JSON.stringify(n));
    await p.reload(); await p.waitForSelector('.karte'); await warte(500);
    const n2 = await rezepte(p); ok(n2.length === 1 && !(await p.locator('#empfang').count()), 'nach dem Neuladen: bleibt eins, kein zweites Angebot', JSON.stringify(n2)); await k.close(); }

  console.log('3 · Gerät mit Rezepten: kommt dazu');
  { const { p, k } = await seite(ORT); await p.waitForSelector('.karte'); await warte(800); const vorher = (await rezepte(p)).length;
    await p.goto(ORT + 'index.html' + LAST); await p.waitForSelector('#empfang'); await p.click('[data-a=empf-ja]'); await warte(800);
    const n = await rezepte(p); ok(vorher > 1 && n.length === vorher + 1 && n.includes(REZEPT.name), `aus ${vorher} werden ${n.length}`); await k.close(); }

  console.log('4 · „Nein, danke“ auf einem leeren Gerät');
  { const { p, k } = await seite(ORT + LAST); await p.waitForSelector('#empfang'); await p.click('[data-a=empf-nein]'); await warte(1200);
    const n = await rezepte(p); ok(n.length > 1 && !n.includes(REZEPT.name), 'gewöhnlicher Start mit den Startrezepten, das geteilte Rezept nicht', String(n.length)); await k.close(); }

  console.log('5 · Über „Teilen“ an die App (WhatsApp-Text mit dem Link)');
  { const { p, k } = await seite(ORT + '?text=' + encodeURIComponent('Schau mal: ' + LINK + ' 😋'));
    await p.waitForSelector('#empfang', { timeout: 15000 }).catch(() => {});
    ok(await p.locator('#empfang').count() === 1, 'ein Teil-Link im geteilten Text öffnet das Empfangsfenster');
    ok(!(await p.locator('#web-adresse, [data-form=web]').count()), 'kein Web-Import der eigenen Seite'); await k.close(); }

  console.log('6 · Im Android-Browser');
  const ANDROID = 'Mozilla/5.0 (Linux; Android 14; SM-X700) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
  { const { p, k } = await seite(ORT + 'index.html' + LAST, { ua: ANDROID }); await p.waitForSelector('#empfang');
    const h = await p.locator('#empf-app').getAttribute('href').catch(() => '');
    ok(/^intent:\/\/teilen\?share=/.test(h || '') && h.includes(';scheme=' + AUSGABE.teilen.schema + ';') && !/package=/.test(h), '„In meiner App öffnen“ über das Schema der Ausgabe', (h || '').slice(0, 60));
    ok(decodeURIComponent((h.match(/browser_fallback_url=([^;]+)/) || [])[1] || '').includes('?keine-app#share='), 'fehlt die App, kommt Chrome mit ?keine-app zurück'); await k.close(); }
  { const { p, k } = await seite(ORT + 'index.html?keine-app' + LAST, { ua: ANDROID }); await p.waitForSelector('#empfang');
    ok(await p.locator('#empf-keine-app').count() === 1 && !(await p.locator('#empf-app').count()), 'nach ?keine-app: der Hinweis, kein zweiter App-Knopf'); await k.close(); }

  console.log('7 · Die APK wird über ihr Schema gestartet (nachgestellt)');
  { const { p, k } = await seite(ORT, { paket: true, launch: AUSGABE.teilen.schema + '://teilen?share=' + encodeURIComponent(LAST.slice(7)) });
    await p.waitForSelector('#empfang', { timeout: 15000 }).catch(() => {});
    ok(await p.locator('#empfang').count() === 1 && (await p.locator('.empf-name').innerText()).includes(REZEPT.name), 'getLaunchUrl → Empfangsfenster');
    ok(!(await p.locator('#empf-app').count()), 'in der App kein „In meiner App öffnen“'); await k.close(); }

  ok(!fehler.length, 'keine Fehler in der Konsole', fehler.slice(0, 3).join(' | '));
} catch (f) { rot++; console.log('  ✗ ROT: Abbruch — ' + (f && f.message)); }
await browser.close(); srv.close();
console.log(`${gruen} grün · ${rot} ROT`);
process.exitCode = rot ? 1 : 0;
