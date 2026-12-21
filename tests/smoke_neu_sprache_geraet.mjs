// Probe im echten Browser: Spracheingabe des Geräts in der Android-App (Paket L, Klaus 21.12.2026: „Es gibt die Standard-Handy-Einstellungen
// für die Spracheingabe. Die sind meistens schon sehr gut. Nimm für Android.“). Die APK ist nachgestellt: window.Capacitor mit
// isNativePlatform() und dem Plugin „Sprache“ (verfuegbar, hoeren, halt, abbrechen, Ereignis „zwischen“), wie es
// paket/android/SprachePlugin.java.vorlage liefert. Gradle läuft erst im Release; am Gerät misst Klaus.
// Geprüft:
//  1 · APK: der Mikrofon-Knopf der Suche hört über das Gerät (Sprache der Oberfläche, offline gewünscht); Zwischen- und Endergebnis stehen im Feld.
//  2 · APK: Einstellungen › Spracherkennung zeigt „Spracheingabe des Geräts (empfohlen)“ (gewählt) und „Auf dem Gerät (Whisper)“, KEIN Google
//      (die WebView hat keinen Erkennungsdienst); das Testfeld hat einen Knopf „Gerät“, der über das Plugin misst.
//  3 · Browser (ohne Capacitor): Google und „Auf dem Gerät“ wie bisher, keine Spracheingabe des Geräts; das Diktat geht an die Browser-Erkennung.
//  4 · Eine Wahl „Google“ von früher wird in der APK nicht stumm: sie fällt auf die Spracheingabe des Geräts.
//  5 · APK, am Gerät kein Erkenner: Hinweis in den Einstellungen, das Diktat sagt den klaren Satz (ohne Whisper-Stufe kein Rückfall).
//  6 · Ältere APK ohne das Plugin: keine Spracheingabe des Geräts, kein Google; ohne Whisper-Stufe kein Mikrofon-Knopf.
// Aufruf: node tests/smoke_neu_sprache_geraet.mjs
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd();
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, p)); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const ORT = `http://localhost:${srv.address().port}/neu/`;
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
const browser = await chromium.launch(), fehler = [];
let beendet = false;
const ende = async () => { if (beendet) return; beendet = true; await browser.close().catch(() => {}); srv.close(); console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0; };
process.on('unhandledRejection', async (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + String(f?.message || f).split('\n')[0]); await ende(); });
const bis = (p, f, arg, ms = 6000) => p.waitForFunction(f, arg, { timeout: ms }).then(() => true).catch(() => false);
const gruppe = '.gruppe[data-g="spracherkennung"]';

/* art: 'apk' (Plugin, Erkenner da) · 'apk-leer' (Plugin, kein Erkenner) · 'apk-alt' (APK ohne Plugin) · 'browser'.
   Mit localStorage.__art lässt sich die Art im selben Kontext für den nächsten Start umstellen (Probe 4). */
async function kontext(art) {
  const k = await browser.newContext({ locale: 'de-DE', viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
  await k.addInitScript((vorgabe) => {
    let art = vorgabe; try { art = localStorage.getItem('__art') || vorgabe; } catch { /* privat */ }
    window.__rufe = []; window.__browserStart = 0;
    /* Chromium kennt SpeechRecognition auch ohne Präfix: beide nachstellen, sonst ginge der Browser-Fall an die echte Erkennung. */
    window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { window.__browserStart++; setTimeout(() => this.onend && this.onend(), 0); } stop() {} abort() {} };
    if (art === 'browser') return;
    const P = { hoerer: {}, offen: null,
      addListener(n, f) { P.hoerer[n] = f; return Promise.resolve({ remove() { delete P.hoerer[n]; } }); },
      verfuegbar: async () => { window.__rufe.push(['verfuegbar']); return { da: art !== 'apk-leer', offline: true }; },
      hoeren: (o) => { window.__rufe.push(['hoeren', o]); if (art === 'apk-leer') return Promise.reject(Object.assign(new Error('Kein Erkenner am Gerät'), { code: 'kein-erkenner' })); return new Promise((gut) => { P.offen = gut; }); },
      halt: async () => { window.__rufe.push(['halt']); if (P.offen) { const g = P.offen; P.offen = null; g({ text: window.__letzter || '' }); } },
      abbrechen: async () => { window.__rufe.push(['abbrechen']); } };
    window.__sprache = { zwischen(t) { window.__letzter = t; P.hoerer.zwischen && P.hoerer.zwischen({ text: t }); }, sage(t) { const g = P.offen; P.offen = null; g && g({ text: t }); } };
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', nativePromise: async () => { throw Object.assign(new Error('not implemented'), { code: 'UNIMPLEMENTED' }); },
      Plugins: { App: { getLaunchUrl: async () => undefined, addListener: () => ({ remove() {} }) }, ...(art === 'apk-alt' ? {} : { Sprache: P }) } };
  }, art);
  return k;
}
async function seite(k) {
  const p = await k.newPage();
  p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && fehler.push(m.text()));
  await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 });
  await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(800);   /* der Start zeichnet nach dem Laden noch einmal (Beispiele, Stand) */
  return p;
}
const einstellungen = async (p) => { await p.evaluate(() => document.querySelector('[data-a="geh"][data-zu="werkstatt"]').click()); await p.waitForSelector('.themen');
  if (!(await p.$(gruppe + '.auf'))) await p.click(`.gkopf[data-g="spracherkennung"]`); await p.waitForSelector(gruppe + '.auf .sr-wahl'); };
const wahlen = (p) => p.$$eval(gruppe + ' [data-a="sr-weg"]', (l) => l.map((b) => b.dataset.weg + (b.getAttribute('aria-checked') === 'true' ? '*' : '') + (b.disabled ? '-' : '')));
const rufe = (p, m) => p.evaluate((m) => window.__rufe.filter((r) => r[0] === m), m);

try {
  console.log('1 · APK: Mikrofon-Knopf der Suche hört über die Spracheingabe des Geräts');
  { const k = await kontext('apk'), p = await seite(k);
    ok(await p.locator('#suchfeld ~ .mik[data-a="diktat"]').count() === 1, 'die Suche hat einen Mikrofon-Knopf (ohne Browser-Google, ohne Whisper)');
    await p.click('.suche .mik[data-a="diktat"]');
    ok(await bis(p, () => window.__rufe.some((r) => r[0] === 'hoeren')), 'ein Tipp ruft das Plugin „Sprache“ (hoeren)');
    const h = (await rufe(p, 'hoeren'))[0]?.[1] || {};
    ok(h.sprache === 'de-DE', 'Sprache der Oberfläche geht ans Gerät', JSON.stringify(h)); ok(h.offline === true, 'offline gewünscht, wenn möglich');
    ok(await p.evaluate(() => window.__browserStart) === 0, 'die Browser-Erkennung bleibt unberührt');
    ok(await p.$eval('.suche .mik', (b) => b.getAttribute('aria-pressed')) === 'true', 'der Knopf zeigt „hört zu“', JSON.stringify(await p.evaluate(() => window.__rufe)) + ' ' + await p.$eval('#toast', (e) => e.textContent));
    await p.evaluate(() => window.__sprache.zwischen('Apfel'));
    ok(await bis(p, () => document.querySelector('#suchfeld').value === 'Apfel'), 'das Zwischenergebnis steht im Suchfeld', await p.$eval('#suchfeld', (e) => e.value));
    await p.evaluate(() => window.__sprache.sage('Apfelkuchen'));
    ok(await bis(p, () => document.querySelector('#suchfeld').value === 'Apfelkuchen'), 'das Endergebnis steht im Suchfeld', await p.$eval('#suchfeld', (e) => e.value));
    ok(await bis(p, () => document.querySelector('.suche .mik')?.getAttribute('aria-pressed') === 'false'), 'danach hört es nicht mehr zu');

    console.log('2 · APK: Einstellungen › Spracherkennung');
    await einstellungen(p);
    const w = await wahlen(p);
    ok(w[0] === 'system*', '„Spracheingabe des Geräts“ steht zuerst und ist gewählt (Vorgabe)', w.join(' '));
    ok(/Spracheingabe des Geräts \(empfohlen\)/.test(await p.$eval(gruppe + ' [data-weg="system"]', (b) => b.textContent)), 'Beschriftung „Spracheingabe des Geräts (empfohlen)“');
    ok(w.includes('geraet-') && /Auf dem Gerät \(Whisper\)/.test(await p.$eval(gruppe + ' [data-weg="geraet"]', (b) => b.textContent)), '„Auf dem Gerät (Whisper)“ daneben, gesperrt ohne Stufe');
    ok(!w.some((x) => x.startsWith('google')), 'kein Google in der APK (die WebView hat keinen Erkennungsdienst)', w.join(' '));
    await p.click(gruppe + ' [data-a="sr-test"]'); await p.waitForSelector('#sr-test');
    const kn = await p.$$eval('.sr-los [data-a="sr-test-los"]', (l) => l.map((b) => b.dataset.weg + ':' + b.textContent.trim()));
    ok(kn.join(' ') === 'system:Gerät geraet:Whisper', 'Testfeld: Knöpfe „Gerät“ und „Whisper“', kn.join(' '));
    const vor = (await rufe(p, 'hoeren')).length;
    await p.click('.sr-los [data-a="sr-test-los"][data-weg="system"]');
    ok(await bis(p, (n) => window.__rufe.filter((r) => r[0] === 'hoeren').length > n, vor), '„Gerät“ im Testfeld hört über das Plugin');
    ok(await bis(p, () => !!document.querySelector('[data-a="sr-test-stopp"]')), '„Fertig“ steht da, solange das Gerät zuhört');
    await p.evaluate(() => window.__sprache.zwischen('250 Gramm Mehl'));
    await p.click('[data-a="sr-test-stopp"]');
    ok(await bis(p, () => /250 Gramm Mehl/.test(document.querySelector('.sr-tab tr[data-weg="system"] .sr-text')?.textContent || ''), null, 8000), 'das Gerät steht mit dem erkannten Text in der Tabelle');
    ok(await bis(p, () => /%/.test(document.querySelector('.sr-tab tr[data-weg="system"] td:nth-child(4)')?.textContent || '')), 'mit Trefferquote (gemessen)');
    await k.close(); }

  console.log('3 · Browser: wie bisher (Google oder Whisper), keine Spracheingabe des Geräts');
  { const k = await kontext('browser'), p = await seite(k);
    await einstellungen(p);
    const w = await wahlen(p);
    ok(w.join(' ') === 'google* geraet-', 'Google (gewählt) und „Auf dem Gerät“ (gesperrt)', w.join(' '));
    await p.click(gruppe + ' [data-a="sr-test"]'); await p.waitForSelector('#sr-test');
    ok((await p.$$eval('.sr-los [data-a="sr-test-los"]', (l) => l.map((b) => b.dataset.weg))).join(' ') === 'google geraet', 'Testfeld: Google und Whisper, kein „Gerät“');
    await p.evaluate(() => document.querySelector('[data-a="geh"][data-zu="start"]')?.click()); await p.waitForSelector('#suchfeld');
    await p.click('.suche .mik[data-a="diktat"]');
    ok(await bis(p, () => window.__browserStart > 0), 'das Diktat geht an die Browser-Erkennung');
    await k.close(); }

  console.log('4 · Eine Wahl „Google“ von früher wird in der APK nicht stumm');
  { const k = await kontext('browser'), p = await seite(k);
    await einstellungen(p); await p.click(gruppe + ' [data-a="sr-weg"][data-weg="google"]'); await p.waitForTimeout(600);   /* gespeichert (sichern nach 150 ms) */
    await p.evaluate(() => localStorage.setItem('__art', 'apk')); await p.reload(); await p.waitForSelector('.karte');
    await einstellungen(p);
    ok((await wahlen(p))[0] === 'system*', 'gespeichert war Google, in der APK gilt die Spracheingabe des Geräts', (await wahlen(p)).join(' '));
    await p.evaluate(() => document.querySelector('[data-a="geh"][data-zu="start"]')?.click()); await p.waitForSelector('#suchfeld');
    await p.click('.suche .mik[data-a="diktat"]');
    ok(await bis(p, () => window.__rufe.some((r) => r[0] === 'hoeren')), 'das Diktat hört über das Gerät, nicht über Google');
    await k.close(); }

  console.log('5 · APK ohne Erkenner am Gerät: klarer Satz');
  { const k = await kontext('apk-leer'), p = await seite(k);
    await einstellungen(p);
    ok(await bis(p, (g) => /keine Spracheingabe eingerichtet/.test(document.querySelector(g + ' .sr-wahl')?.textContent || ''), gruppe), 'die Einstellungen sagen: keine Spracheingabe eingerichtet');
    await p.evaluate(() => document.querySelector('[data-a="geh"][data-zu="start"]')?.click()); await p.waitForSelector('#suchfeld');
    await p.click('.suche .mik[data-a="diktat"]');
    ok(await bis(p, () => /keine Spracheingabe eingerichtet.*Whisper/.test(document.getElementById('toast')?.textContent || '')), 'das Diktat sagt den Satz mit dem Weg zu Whisper', await p.$eval('#toast', (e) => e.textContent));
    await k.close(); }

  console.log('6 · Ältere APK ohne Plugin');
  { const k = await kontext('apk-alt'), p = await seite(k);
    ok(await p.locator('.suche .mik').count() === 0, 'ohne Plugin und ohne Whisper-Stufe kein Mikrofon-Knopf (Google gibt es in der WebView nicht)');
    await einstellungen(p);
    const w = await wahlen(p);
    ok(!w.some((x) => /^(system|google)/.test(x)), 'weder Spracheingabe des Geräts noch Google', w.join(' '));
    await k.close(); }

  ok(!fehler.length, 'keine Fehler auf der Seite', fehler.join(' | '));
} catch (f) { rot++; console.log('  ✗ ROT: Absturz — ' + String(f?.message || f).split('\n')[0]); }
await ende();
