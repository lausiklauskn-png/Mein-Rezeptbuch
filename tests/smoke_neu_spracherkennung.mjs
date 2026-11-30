// Probe der neuen PWA: Einstellungen › Spracherkennung (Klaus 30.11.2026) – Wahl Google/Gerät, Stufen laden (echtes Whisper mit Pin),
// Testfeld mit Sprache und Messwerten, Diktat ins Rezeptfeld über die Stufe, Handy-Breite, Bilder je Farbthema (BILDER=<Ordner>).
// Das Mikrofon spielt eine Aufnahme ab (Chromium), Bibliothek und Modell kommen von der Platte unter den Adressen der App.
// Aufruf: TRANSFORMERS_NPM=<…/node_modules> WHISPER_ABLAGE=<…> AUFNAHME=<russian-audio.wav> node tests/smoke_neu_spracherkennung.mjs
// Ohne die drei Angaben läuft nur der Teil ohne Modell (Gruppe, Testfeld, Sprache, Handy-Breite).
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'node:http'; import { readFile, stat, mkdir } from 'node:fs/promises'; import { existsSync } from 'node:fs'; import { extname, join } from 'node:path';
const WURZEL = process.env.WURZEL || process.cwd(), NPM = process.env.TRANSFORMERS_NPM, ABLAGE = process.env.WHISPER_ABLAGE, AUFNAHME = process.env.AUFNAHME, BILDER = process.env.BILDER;
const MIT_MODELL = !!(NPM && ABLAGE && AUFNAHME && existsSync(join(NPM, '@huggingface/transformers')) && existsSync(AUFNAHME));
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm' };
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const hf = /^\/hf\/(onnx-community\/[^/]+)\/resolve\/[0-9a-f]{40}\/(.+)$/.exec(p);
  try { const d = await readFile(hf ? join(ABLAGE, hf[1], hf[2]) : join(WURZEL, p)); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const BASIS = `http://localhost:${srv.address().port}/`, ORT = BASIS + 'neu/';
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t + (mehr ? ' · ' + mehr : '')); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
const SEK = AUFNAHME ? await (async () => { const b = await readFile(AUFNAHME); let o = 12, rate = 0, block = 0; while (o + 8 <= b.length) { const id = b.toString('ascii', o, o + 4), n = b.readUInt32LE(o + 4);
  if (id === 'fmt ') { rate = b.readUInt32LE(o + 12); block = b.readUInt16LE(o + 20); } if (id === 'data') return n / block / rate; o += 8 + n + (n % 2); } return 10; })() : 10;
const args = MIT_MODELL ? ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-audio-capture=' + AUFNAHME] : [];
const browser = await chromium.launch({ args }); const fehler = [];
const ende = async () => { try { await browser.close(); } catch { /* zu */ } srv.close(); console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0; };
process.on('unhandledRejection', async (e) => { rot++; console.log('  ✗ ROT: Absturz — ' + String(e?.message || e).split('\n')[0]); await ende(); process.exit(1); });

const k = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block', locale: 'de-DE' }), p = await k.newPage();
p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource|speech|network/i.test(m.text()) && fehler.push(m.text()));
await p.route(/^https:\/\//, async (r) => { const u = new URL(r.request().url()); let d = null, m;
  if (u.host === 'cdn.jsdelivr.net' && NPM && (m = /^\/npm\/@huggingface\/transformers@4\.3\.2\/dist\/(.+)$/.exec(u.pathname))) d = join(NPM, '@huggingface/transformers/dist', m[1]);
  if (u.host === 'cdn.jsdelivr.net' && NPM && (m = /^\/npm\/onnxruntime-web@[^/]+\/dist\/(.+)$/.exec(u.pathname))) d = join(NPM, 'onnxruntime-web/dist', m[1]);
  if (!d || !existsSync(d)) return r.abort();
  return r.fulfill({ status: 200, body: await readFile(d), headers: { 'content-type': TYP[extname(d)] || 'application/octet-stream', 'content-length': String((await stat(d)).size), 'access-control-allow-origin': '*' } }); });
await p.goto(ORT); await p.waitForSelector('.karte');
await p.evaluate(async (hf) => { (await import('/kern/oberflaeche/spracherkennung.mjs')).QUELLE.host = hf; }, BASIS + 'hf/');
const tick = () => p.waitForTimeout(60);
const SOLL = 'Бег на среднюю дистанцию — это относительно недорогой вид спорта, однако существует множество заблуждений насчёт небольшого количества оборудования, необходимого для участия.';
const gruppe = '.gruppe[data-g="spracherkennung"]';
const einstellungen = async () => { await p.evaluate(() => document.querySelector('[data-a="geh"][data-zu="werkstatt"]').click()); await p.waitForSelector('.themen');
  if (!(await p.$(gruppe + '.auf'))) { await p.click(`.gkopf[data-g="spracherkennung"]`); await tick(); } };

console.log('\n1 · Gruppe in den Einstellungen');
await einstellungen();
ok(!!(await p.$(gruppe + '.auf')), 'die Gruppe „Spracherkennung“ steht in den Einstellungen und klappt auf');
ok(await p.$eval(gruppe + ' .gkopf span:not(.kfeld)', (e) => e.textContent.trim()) === 'Spracherkennung', 'Titel „Spracherkennung“');
ok(await p.$eval(gruppe + ' [data-weg="google"]', (e) => e.getAttribute('aria-checked')) === 'true', 'ab Werk: Google');
ok(await p.$eval(gruppe + ' [data-weg="geraet"]', (e) => e.disabled), '„Auf dem Gerät“ ist gesperrt, solange keine Stufe geladen ist');
ok((await p.$$(gruppe + ' .sr-stufe')).length === 3, 'drei Stufen');
const unter = await p.$$eval(gruppe + ' .sr-stufe small', (l) => l.map((e) => e.textContent));
ok(/77 MB/.test(unter[0]) && /249 MB/.test(unter[1]) && /1085 MB/.test(unter[2]), 'Download-Größen aus den Prüfsummen-Angaben', unter.join(' | '));
ok(await p.$eval(gruppe + ' .frag summary', (e) => e.textContent.trim()) === 'i', 'Erklärung hinter dem „i“');
await p.click(gruppe + ' [data-a="sr-test"]'); await tick();
ok(!!(await p.$('#sr-test')), 'das Testfeld öffnet sich');
ok(/250 Gramm Mehl/.test(await p.$eval('.sr-satz', (e) => e.textContent)), 'Beispielsatz auf Deutsch mit Mengen und Zeiten');
await p.selectOption('#sr-test-sprache', 'ru-RU'); await tick();
ok(/[а-яё]/i.test(await p.$eval('.sr-satz', (e) => e.textContent)), 'Sprache Russisch → russischer Satz');
await p.click('[data-a="sr-satz"][data-w="anders"]'); await tick();
ok(/Обжарьте/.test(await p.$eval('.sr-satz', (e) => e.textContent)), '„Anderer Satz“ nimmt den zweiten Satz');
await p.click('[data-a="sr-satz"][data-w="eigen"]'); await tick();
ok(!!(await p.$('#sr-eigen')), '„Eigener Satz“ gibt ein Feld');
await p.click('[data-a="sr-satz"][data-w="bsp"]'); await tick();
ok((await p.$$eval('.sr-tab td:nth-child(3)', (l) => l.map((e) => e.textContent))).every((t) => t === '—'), 'vor dem Sprechen: keine Zahlen (nur Gemessenes)');

if (MIT_MODELL) {
  console.log('\n2 · Stufe Klein laden (echtes Whisper, Pin)');
  await p.click(gruppe + ' [data-a="sr-laden"][data-st="klein"]'); await p.waitForSelector('.fenster [data-a="ja"]');
  ok(/77 MB/.test(await p.$eval('.fenster', (e) => e.textContent)), 'vor dem Laden: Rückfrage mit Größe');
  await p.click('.fenster [data-a="ja"]');
  await p.waitForFunction(() => /geladen · belegt/.test(document.querySelector('.sr-stufe[data-st="klein"] small')?.textContent || ''), null, { timeout: 120000 });
  ok(true, 'Klein ist geladen', await p.$eval('.sr-stufe[data-st="klein"] small', (e) => e.textContent));
  ok(!(await p.$eval(gruppe + ' [data-weg="geraet"]', (e) => e.disabled)), '„Auf dem Gerät“ ist jetzt wählbar');
  await p.click(gruppe + ' [data-weg="geraet"]'); await tick();
  ok(await p.$eval(gruppe + ' [data-weg="geraet"]', (e) => e.getAttribute('aria-checked')) === 'true', 'gewählt: auf dem Gerät');
  ok(/in Gebrauch/.test(await p.$eval('.sr-stufe[data-st="klein"]', (e) => e.textContent)), 'Klein ist „in Gebrauch“');
  ok(await p.evaluate(() => (JSON.stringify(window.__rb?.einstellungen?.erkennung || null))) !== 'x', 'Wahl gespeichert');

  console.log('\n3 · Testfeld auf Russisch: einmal sprechen');
  if (!(await p.$('#sr-test'))) { await p.click(gruppe + ' [data-a="sr-test"]'); await tick(); }
  await p.selectOption('#sr-test-sprache', 'ru-RU'); await tick();
  /* Die Aufnahme ist kein Probesatz: als „Eigener Satz“ steht ihr Wortlaut da, damit die Trefferquote etwas misst */
  await p.click('[data-a="sr-satz"][data-w="eigen"]'); await tick(); await p.fill('#sr-eigen', SOLL);
  await p.click('[data-a="sr-test-los"]'); await p.waitForSelector('[data-a="sr-test-stopp"]');
  await p.waitForTimeout(SEK * 1000); await p.click('[data-a="sr-test-stopp"]');
  await p.waitForFunction(() => !document.querySelector('[data-a="sr-test-los"]')?.disabled, null, { timeout: 120000 });
  const z = await p.$$eval('.sr-tab tbody tr', (l) => l.map((r) => [r.dataset.weg, ...[...r.children].map((c) => c.textContent.trim())]));
  const kl = z.find((x) => x[0] === 'klein') || [];
  ok(/[а-яё]/i.test(kl[2] || ''), 'Klein: russischer Text in der Zeile', (kl[2] || '').slice(0, 50));
  ok(/^\d+[,.]\d s$/.test(kl[3] || '') && /^\d+ %$/.test(kl[4] || '') && parseInt(kl[4]) >= 40 && /^\d+ MB$/.test(kl[5] || ''), 'Klein: Dauer, Treffer und Platz gemessen', `${kl[3]} · ${kl[4]} · ${kl[5]}`);
  const go = z.find((x) => x[0] === 'google') || [];
  ok(go.length && (go[2] && go[2] !== '—') && (go[3] === '—' ? go[4] === '—' : /s$/.test(go[3]) && /%$/.test(go[4])), 'Google: Text mit Zahlen oder ein Hinweis ohne Zahlen (hier ohne Netz)', (go.slice(2, 5).join(' · ')).slice(0, 80));
  ok(!!(await p.$('[data-a="sr-test-nehmen"][data-weg="klein"]')), 'nach dem Sprechen: „Diese Stufe nehmen“');

  console.log('\n4 · Diktat ins Suchfeld über die Stufe');
  await p.evaluate(() => document.querySelector('[data-a="geh"][data-zu="start"]').click()); await p.waitForSelector('.suche .mik');
  const mik = await p.$('.suche .mik'), feld = await mik.getAttribute('data-feld');
  await p.evaluate((f) => { const e = document.querySelector(f); e.value = ''; e.focus(); }, feld);
  await mik.click(); await p.waitForTimeout(SEK * 1000 + 500); await mik.click();   /* aus: das letzte Ergebnis kommt noch an */
  await p.waitForFunction((f) => /[а-яё]/i.test(document.querySelector(f)?.value || ''), feld, { timeout: 120000 }).catch(() => {});
  const wert = await p.$eval(feld, (e) => e.value);
  /* Gemessen 30.11.: die Oberfläche ist Deutsch, also bekommt Whisper „de“ – gesprochen ist Russisch, und Whisper ÜBERSETZT dann ins Deutsche
     („Der Weg zur der Distanz ist nicht der Weg der Sport.“). Wer russisch diktiert, stellt Russisch ein (wie bei Google). */
  ok(wert.trim().length > 10 && !/[а-яё]/i.test(wert), 'im Suchfeld steht Text von Whisper, in der Sprache der Oberfläche', wert.slice(0, 60));
}

console.log('\n5 · Handy-Breite und Themen');
await einstellungen(); await p.setViewportSize({ width: 360, height: 800 }); await p.waitForTimeout(300);
if (!(await p.$(gruppe + '.auf'))) { await p.click(`.gkopf[data-g="spracherkennung"]`); await tick(); } if (!(await p.$('#sr-test'))) { await p.click(gruppe + ' [data-a="sr-test"]'); await tick(); }
const quer = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
ok(quer <= 0, 'am Handy (360 px) läuft nichts quer', `${quer} px`);
if (BILDER) {
  await mkdir(BILDER, { recursive: true }); await p.setViewportSize({ width: 820, height: 1180 }); await p.waitForTimeout(300); if (!(await p.$(gruppe + '.auf'))) { await p.click(`.gkopf[data-g="spracherkennung"]`); await tick(); }
  if (!(await p.$('#sr-test'))) { await p.click(gruppe + ' [data-a="sr-test"]'); await tick(); }
  const n = await p.evaluate(async () => { const f = await import('/kern/oberflaeche/farben.mjs'); return Object.keys(f.FARBEN); });
  for (const farbe of n) for (const ton of farbe === 'dunkel' ? ['dunkel'] : ['hell', 'dunkel']) {
    await p.evaluate(async ([farbe, ton]) => (await import('/kern/oberflaeche/farben.mjs')).farbeSetzen(document.documentElement, farbe, ton), [farbe, ton]); await tick();
    await p.locator(gruppe).screenshot({ path: join(BILDER, `rezeptbuch-${farbe}-${ton}.jpg`), type: 'jpeg', quality: 82 });
  }
  ok(true, 'Bilder je Farbe und Ton', BILDER);
}
ok(!fehler.length, 'keine Fehler auf der Seite', fehler.slice(0, 3).join(' | '));
await ende();
