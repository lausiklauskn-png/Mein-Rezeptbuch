// Probe der neuen PWA in der Rolle der APK (Mein Rezeptbuch 0.22.0, übernommen aus Mein Mixarium vor59): gemeinsame Ablage der Sprachmodelle (Klaus 01.12.2026, Bauregel Sage
// docs/BAUREGEL_WHISPER_ABLAGE.md). Das Android-Plugin „ModellAblage“ ist gestellt (ein Ordner auf der Platte, Lesen unter
// https://localhost/_modellablage/ wie in der APK); Whisper Klein lädt ECHT (transformers.js, Pin, Prüfsumme) in diesen Ordner und
// erkennt von dort. Dazu: Testfeld misst Google und Whisper NACHEINANDER, drehende Punkte mit laufender Zeit am Suchfeld,
// Weitermachen nach der Mikrofon-Erlaubnis.
// Aufruf: TRANSFORMERS_NPM=<…/node_modules> WHISPER_KLEIN=<Ordner mit den Dateien von whisper-base am festen Stand> node tests/smoke_neu_modellablage.mjs
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'node:http'; import { readFile, writeFile, mkdir, rm, rename, readdir, stat } from 'node:fs/promises'; import { existsSync, mkdtempSync } from 'node:fs';
import { extname, join, dirname } from 'node:path'; import { tmpdir } from 'node:os'; import { createHash } from 'node:crypto';
const WURZEL = process.env.WURZEL || process.cwd(), NPM = process.env.TRANSFORMERS_NPM, KLEIN = process.env.WHISPER_KLEIN;
if (!NPM || !KLEIN || !existsSync(join(KLEIN, 'onnx/encoder_model_int8.onnx'))) { console.log('TRANSFORMERS_NPM und WHISPER_KLEIN fehlen – Probe übersprungen.'); process.exit(2); }
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm', '.png': 'image/png' };
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(q.url.split('?')[0]).replace(/^\/Mein-Rezeptbuch/, ''); if (p.endsWith('/')) p += 'index.html';
  try { const d = await readFile(join(WURZEL, p)); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const ORT = `http://localhost:${srv.address().port}/Mein-Rezeptbuch/neu/`;
const ORDNER = mkdtempSync(join(tmpdir(), 'ablage-')), PIN = '27a07b4b52b3a4c5886134bb4320e93e1a4bbc7c';
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t + (mehr ? ' · ' + mehr : '')); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const ende = async () => { try { await browser.close(); } catch { /* zu */ } srv.close(); await rm(ORDNER, { recursive: true, force: true }); console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0; };
process.on('unhandledRejection', async (e) => { rot++; console.log('  ✗ ROT: Absturz — ' + String(e?.message || e).split('\n')[0]); await ende(); process.exit(1); });
const zaehl = { hf: 0, lokal: 0 };
const pf = (p) => join(ORDNER, ...p.split('/').filter(Boolean));
const offen = new Map();

const k = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block', locale: 'de-DE' });
/* das gestellte Plugin: dieselben Aufrufe wie paket/android/ModellAblagePlugin.java.vorlage, auf einem Ordner der Platte */
await k.exposeBinding('__ablage', async (_, art, a) => {
  if (art === 'stand') return { gewaehlt: existsSync(join(ORDNER, '.gewaehlt')), ort: 'SD-Karte', schreiben: true, binaer: false };
  if (art === 'wahl') { await writeFile(join(ORDNER, '.gewaehlt'), ''); return { ort: 'SD-Karte' }; }
  if (art === 'info') { try { const s = await stat(pf(a.pfad)); return { da: true, ordner: s.isDirectory(), groesse: s.isDirectory() ? 0 : s.size }; } catch { return { da: false, groesse: 0 }; } }
  if (art === 'pruefsumme') { try { return { sha256: createHash('sha256').update(await readFile(pf(a.pfad))).digest('hex') }; } catch { return { sha256: '' }; } }
  if (art === 'schreibeText') { await mkdir(dirname(pf(a.pfad)), { recursive: true }); await writeFile(pf(a.pfad), a.text); return {}; }
  if (art === 'loeschen') { const da = existsSync(pf(a.pfad)); await rm(pf(a.pfad), { recursive: true, force: true }); return { geloescht: da }; }
  if (art === 'umbenennen') { const neu = join(dirname(pf(a.pfad)), a.name); if (existsSync(neu)) return { ok: false, vorhanden: true }; await rename(pf(a.pfad), neu); return { ok: true }; }
  if (art === 'kanal') { const m = a; if (m.startsWith('b64:')) { offen.get('d').push(Buffer.from(m.slice(4), 'base64')); return 'ok'; }
    const j = JSON.parse(m); if (j.art === 'auf') { offen.set('p', j.pfad); offen.set('d', []); return 'ok'; }
    if (j.art === 'zu') { await mkdir(dirname(pf(offen.get('p'))), { recursive: true }); await writeFile(pf(offen.get('p')), Buffer.concat(offen.get('d'))); return 'ok'; } }
  return null;
});
await k.addInitScript(() => {
  const P = {}; for (const n of ['stand', 'wahl', 'info', 'pruefsumme', 'schreibeText', 'loeschen', 'umbenennen']) P[n] = (a) => window.__ablage(n, a);
  P.checkPermissions = async () => ({ mikrofon: 'granted' }); P.requestPermissions = async () => ({ mikrofon: 'granted' });
  window.Capacitor = { Plugins: { ModellAblage: P } };
  window.MxAblageSchreiben = { onmessage: null, postMessage(m) { window.__ablage('kanal', m).then((r) => this.onmessage && this.onmessage({ data: r })); } };
  /* Mikrofon mitzählen: wie viele Spuren laufen gerade? */
  const gum = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); window.__spuren = 0;
  navigator.mediaDevices.getUserMedia = async (c) => { const s = await gum(c); window.__spuren++; s.getTracks().forEach((t) => { const st = t.stop.bind(t); t.stop = () => { window.__spuren--; st(); }; }); return s; };
  /* Google gestellt: merkt sich, ob beim Start schon jemand das Mikrofon hatte */
  window.__google = []; window.webkitSpeechRecognition = class { start() { const erster = !window.__googleLauf; window.__googleLauf = true; window.__google.push({ spuren: window.__spuren }); setTimeout(() => { this.onspeechend?.(); setTimeout(() => {
    if (erster) { const e = [{ transcript: 'Für 4 Gläser 200 Milliliter Ananassaft' }]; e.isFinal = true; this.onresult?.({ results: [e] }); } this.onend?.(); }, 120); }, 300); } stop() { window.__googleLauf = false; } abort() { window.__googleLauf = false; } }; window.SpeechRecognition = window.webkitSpeechRecognition;
});
const p = await k.newPage(), fehler = [];
p.on('pageerror', (e) => fehler.push(e.message));
await p.route(/^https:\/\//, async (r) => { const u = new URL(r.request().url()); let d = null, m, kopf = {};
  if (u.host === 'cdn.jsdelivr.net' && (m = /^\/npm\/@huggingface\/transformers@4\.3\.2\/dist\/(.+)$/.exec(u.pathname))) d = join(NPM, '@huggingface/transformers/dist', m[1]);
  else if (u.host === 'cdn.jsdelivr.net' && (m = /^\/npm\/onnxruntime-web@[^/]+\/dist\/(.+)$/.exec(u.pathname))) d = join(NPM, 'onnxruntime-web/dist', m[1]);
  else if (u.host === 'huggingface.co' && (m = new RegExp('^/onnx-community/whisper-base/resolve/' + PIN + '/(.+)$').exec(u.pathname))) { zaehl.hf++; d = join(KLEIN, m[1]); }
  else if (u.host === 'localhost' && u.pathname.startsWith('/_modellablage/')) { zaehl.lokal++; d = pf(decodeURIComponent(u.pathname.slice('/_modellablage/'.length))); kopf = { vary: '*', 'cache-control': 'no-store' }; if (!existsSync(d) || (await stat(d)).isDirectory()) return r.fulfill({ status: 404, body: '' }); }
  if (!d || !existsSync(d)) return r.abort();
  return r.fulfill({ status: 200, body: await readFile(d), headers: { 'content-type': TYP[extname(d)] || 'application/octet-stream', 'content-length': String((await stat(d)).size), 'access-control-allow-origin': '*', ...kopf } }); });
const gruppe = '.gruppe[data-g="spracherkennung"]', tick = () => p.waitForTimeout(100);
const einstellungen = async () => { await p.evaluate(() => document.querySelector('[data-a="geh"][data-zu="werkstatt"]').click()); await p.waitForSelector('.themen', { timeout: 8000 });
  if (!(await p.$(gruppe + '.auf'))) { await p.click(`.gkopf[data-g="spracherkennung"]`); await tick(); } };
const laden = async (q = '') => { await p.goto(ORT + q); await p.waitForSelector('#app nav, .karte, .themen', { timeout: 15000 }); };
const cacheEintraege = () => p.evaluate(async () => { try { const c = await caches.open('transformers-cache'); return (await c.keys()).map((r) => r.url); } catch { return []; } });
const liesmich = () => readFile(join(ORDNER, 'Whisper-Sprachmodelle', 'LIESMICH.txt'), 'utf8').catch(() => '');

console.log('\n1 · Ablage wählen, und eine schon geladene Stufe zieht um (wie am Tab S6: Mittel lag im Speicher der App)');
await laden();
await p.evaluate(async () => { const m = await import('/Mein-Rezeptbuch/kern/oberflaeche/spracherkennung.mjs'); await m.stufeLaden('klein'); m.freigeben(); });   /* lädt wie ohne Ablage: in den Speicher der App */
const vorUmzug = (await cacheEintraege()).filter((u) => /whisper-base/.test(u)).length, hfVorUmzug = zaehl.hf;
ok(vorUmzug >= 7 && vorUmzug < 12, 'im Speicher der App liegen nur die Dateien, die transformers.js holt (nicht alle 12)', String(vorUmzug));
await einstellungen();
ok(await p.$eval(gruppe + ' [data-a="sr-ablage"]', (e) => e.textContent.trim()) === 'Ablage wählen', 'Knopf „Ablage wählen“ (nur mit dem Android-Plugin)');
ok(/Lege einen Ordner „KI-Modelle“ an und wähle ihn\. Alle Apps wählen denselben\./.test(await p.$eval(gruppe, (e) => e.textContent)), 'vor der Wahl steht: „Lege einen Ordner „KI-Modelle“ an und wähle ihn. Alle Apps wählen denselben.“');
await p.click(gruppe + ' [data-a="sr-ablage"]'); await p.waitForFunction(() => /SD-Karte/.test(document.querySelector('.sr-ablage')?.textContent || ''), null, { timeout: 8000 });
ok(/Whisper-Sprachmodelle/.test(await p.$eval('.sr-ablage', (e) => e.textContent)), 'zeigt Ordner und Ort', await p.$eval('.sr-ablage small', (e) => e.textContent));
ok(!/Lege einen Ordner „KI-Modelle“/.test(await p.$eval(gruppe, (e) => e.textContent)), 'nach der Wahl steht der Satz nicht mehr da');
ok(/bleibt beim Deinstallieren erhalten/.test(await p.$eval(gruppe, (e) => e.textContent)), 'Hinweis zum Deinstallieren steht dauerhaft da');
const lm = await liesmich();
ok(/^Whisper-Sprachmodelle\n/.test(lm) && /Benutzt von:\n  - Mein Rezeptbuch\n/.test(lm), 'LIESMICH.txt angelegt, Mein Rezeptbuch eingetragen');
ok(existsSync(join(ORDNER, 'Bedeutungsmodelle', 'LIESMICH.txt')), 'auch „Bedeutungsmodelle/LIESMICH.txt“');
await p.waitForFunction(() => /vorhanden/.test(document.querySelector('.sr-stufe[data-st="klein"] small')?.textContent || ''), null, { timeout: 60000 }).catch(() => {});
ok(/vorhanden \(von Mein Rezeptbuch geladen\)/.test(await p.$eval('.sr-stufe[data-st="klein"] small', (e) => e.textContent)), 'die schon geladene Stufe ist umgezogen');
ok(existsSync(join(ORDNER, 'Whisper-Sprachmodelle', 'Klein (whisper-base)', 'onnx', 'decoder_model_merged_int8.onnx')), 'Dateien liegen im Ordner');
ok(!(await cacheEintraege()).some((u) => /whisper-base/.test(u)), 'und nicht mehr im Speicher der App');
ok(zaehl.hf === hfVorUmzug, 'ohne Download (die kleinen Dateien lagen alle im Speicher)', `${zaehl.hf - hfVorUmzug} Abrufe`);
/* für Abschnitt 2 wieder leer: */
await rm(join(ORDNER, 'Whisper-Sprachmodelle', 'Klein (whisper-base)'), { recursive: true, force: true }); await laden(); await einstellungen(); zaehl.hf = 0;

console.log('\n2 · Klein in den Ordner laden (echt, mit Prüfsumme)');
await p.evaluate(() => document.querySelector('[data-a="sr-laden"][data-st="klein"]').click()); await p.waitForSelector('.fenster [data-a="ja"]');
ok(/in den gewählten Ordner/.test(await p.$eval('.fenster', (e) => e.textContent)), 'Rückfrage nennt den Ordner');
await p.click('.fenster [data-a="ja"]');
await p.waitForFunction(() => /vorhanden/.test(document.querySelector('.sr-stufe[data-st="klein"] small')?.textContent || ''), null, { timeout: 120000 });
ok(/vorhanden \(von Mein Rezeptbuch geladen\)/.test(await p.$eval('.sr-stufe[data-st="klein"] small', (e) => e.textContent)), 'Stufe zeigt „vorhanden (von Mein Rezeptbuch geladen)“');
ok(existsSync(join(ORDNER, 'Whisper-Sprachmodelle', 'Klein (whisper-base)', 'onnx', 'encoder_model_int8.onnx')), 'Dateien liegen unter „Klein (whisper-base)“ wie bei Hugging Face');
ok(!(await readdir(join(ORDNER, 'Whisper-Sprachmodelle'))).some((n) => n.startsWith('.laedt-')), 'kein Ladeordner bleibt liegen');
ok(zaehl.hf === 7, 'sieben Dateien von Hugging Face geladen (2 große, 5 kleine)', String(zaehl.hf));
ok(/Klein \(whisper-base\) · 77 MB · geladen von Mein Rezeptbuch/.test(await liesmich()), 'LIESMICH: „geladen von Mein Rezeptbuch“');
ok(!(await cacheEintraege()).some((u) => /whisper-base/.test(u)), 'nichts davon im Speicher der App (kein Doppel)');

console.log('\n3 · Zweite App findet die Stufe ohne Download');
await writeFile(join(ORDNER, 'Whisper-Sprachmodelle', 'LIESMICH.txt'), (await liesmich()).replace('  - Mein Rezeptbuch\n', '  - Mein Rezeptbuch\n  - Mein Mixarium\n').replace('geladen von Mein Rezeptbuch', 'geladen von Mein Mixarium'));
const hfVorher = zaehl.hf; await laden(); await einstellungen(); await p.waitForFunction(() => /vorhanden/.test(document.querySelector('.sr-stufe[data-st="klein"] small')?.textContent || ''), null, { timeout: 20000 });
ok(/vorhanden \(von Mein Mixarium geladen\)/.test(await p.$eval('.sr-stufe[data-st="klein"] small', (e) => e.textContent)), 'nach Neustart: „vorhanden (von Mein Mixarium geladen)“');
ok(zaehl.hf === hfVorher, 'ohne Download');
ok(!(await p.$eval('[data-weg="geraet"]', (e) => e.disabled)), '„Auf dem Gerät“ ist wählbar');

console.log('\n4 · Testfeld: zwei Knöpfe, Google und Whisper, jeder hört bis „Fertig“ (Klaus 30.11., Tab S6)');
await p.click(gruppe + ' [data-a="sr-test"]'); await tick();
ok(/erst wenn du „Fertig“ tippst/i.test(await p.$eval('#sr-test', (e) => e.textContent)) || /Es hört erst auf, wenn du „Fertig“ tippst/.test(await p.$eval('#sr-test', (e) => e.textContent)), 'Hinweis: hört erst auf, wenn du „Fertig“ tippst');
ok((await p.$$eval('.sr-los [data-a="sr-test-los"]', (l) => l.map((b) => b.dataset.weg + ':' + b.textContent.trim()))).join(' ') === 'google:Google geraet:Whisper', 'zwei Knöpfe nebeneinander: Google und Whisper');
await p.click('.sr-los [data-weg="google"]');
await p.waitForSelector('[data-a="sr-test-stopp"]', { timeout: 5000 });
await p.waitForTimeout(2500);   /* Luft holen: länger als ein Lauf der Erkennung */
ok(!!(await p.$('[data-a="sr-test-stopp"]')), 'Google hört nach einer Pause weiter zu (nichts bricht von selbst ab)');
ok((await p.evaluate(() => window.__google.length)) >= 2, 'die Erkennung ist von selbst wieder angelaufen', String(await p.evaluate(() => window.__google.length)));
ok((await p.evaluate(() => window.__google[0].spuren)) === 0, 'als Google begann, hatte niemand sonst das Mikrofon');
await p.click('[data-a="sr-test-stopp"]');
await p.waitForFunction(() => document.querySelector('#sr-test tr[data-weg="google"] .sr-text')?.textContent.includes('Ananassaft'), null, { timeout: 8000 });
ok(/^\d+ %$/.test(await p.$eval('#sr-test tr[data-weg="google"] td[data-l="Trefferquote"]', (e) => e.textContent.trim())), 'Google: Trefferquote gemessen', await p.$eval('#sr-test tr[data-weg="google"] td[data-l="Trefferquote"]', (e) => e.textContent.trim()));
ok(!(await p.$('input[hidden][aria-hidden="true"]')), 'das unsichtbare Feld für Google ist wieder weg');
ok((await p.evaluate(() => window.__spuren)) === 0 && !!(await p.$('.sr-los [data-weg="geraet"]')), 'Whisper startet NICHT von selbst, der Knopf steht bereit');
await p.click('.sr-los [data-weg="geraet"]');
await p.waitForFunction(() => /Whisper hört zu/.test(document.querySelector('.sr-los')?.textContent || ''), null, { timeout: 8000 });
await p.waitForTimeout(2500);
ok(/Whisper hört zu/.test(await p.$eval('.sr-los', (e) => e.textContent)), 'Whisper hört nach einer Pause weiter zu (nur „Fertig“ beendet)');
await p.click('[data-a="sr-test-stopp"]');
const denkTest = await p.waitForFunction(() => document.querySelector('#sr-test .denkt')?.textContent || '', null, { timeout: 15000 }).then((h) => h.jsonValue()).catch(() => '');
ok(/Klein: Modell (lädt|erkennt) … \d+ s/.test(denkTest), 'Testfeld: drehende Punkte mit Stufe, Tätigkeit und Sekunden', denkTest);
/* Klaus 30.11.: „der Zähler bleibt bei 9 Sekunden stehen“ – Whisper rechnet jetzt im Hintergrund, die Seite zählt weiter */
await p.waitForFunction(() => /erkennt/.test(document.querySelector('#sr-test .denkt')?.textContent || ''), null, { timeout: 60000 }).catch(() => {});   /* gemessen wird beim RECHNEN, nicht beim Laden (das blockiert die Seite nicht) */
const zaehlerA = await p.$eval('#sr-test .denkt', (e) => e.textContent).catch(() => ''); await p.waitForTimeout(1500);
const zaehlerB = await p.$eval('#sr-test .denkt', (e) => e.textContent).catch(() => '');
ok(/erkennt/.test(zaehlerA) && !!zaehlerB && zaehlerA !== zaehlerB, 'der Zähler läuft weiter, während Whisper RECHNET', `${zaehlerA} → ${zaehlerB || 'fertig'}`);
await p.waitForFunction(() => { const z = document.querySelector('#sr-test tr[data-weg="klein"] .sr-text'); return z && !/noch nicht gesprochen/.test(z.textContent); }, null, { timeout: 120000 });
ok(await p.evaluate(async () => (await import('/Mein-Rezeptbuch/kern/oberflaeche/spracherkennung.mjs')).rechenStand().worker), 'Whisper hat im Hintergrund gerechnet (Arbeiter)');
ok(/^\d+/.test(await p.$eval('#sr-test tr[data-weg="klein"] td[data-l="Kerne"]', (e) => e.textContent).catch(() => '')), 'die Karte nennt die gemessenen Kerne', await p.$eval('#sr-test tr[data-weg="klein"] td[data-l="Kerne"]', (e) => e.textContent).catch(() => 'fehlt'));
ok(true, 'Whisper Klein hat aus dem Ordner gerechnet', await p.$eval('#sr-test tr[data-weg="klein"] .sr-text', (e) => e.textContent.slice(0, 60)));
const breite = await p.$eval('#sr-test tr[data-weg="google"] .sr-text', (e) => e.getBoundingClientRect().width), karte = await p.$eval('#sr-test', (e) => e.getBoundingClientRect().width);
ok(breite > karte * 0.8, 'der erkannte Text hat (fast) die ganze Breite des Testfelds', `${Math.round(breite)} von ${Math.round(karte)} px`);
ok(zaehl.lokal > 0 && zaehl.hf === hfVorher, 'gelesen über https://localhost/_modellablage/, nichts von Hugging Face', `lokal ${zaehl.lokal}`);
ok(!(await cacheEintraege()).some((u) => /whisper-base|_modellablage/.test(u)), 'auch nach dem Erkennen nichts im Speicher der App');

console.log('\n5 · Diktat ins Suchfeld: drehende Punkte mit laufender Zeit');
await p.click('[data-a="sr-weg"][data-weg="geraet"]'); await tick();
await p.evaluate(async () => { (await import('/Mein-Rezeptbuch/kern/oberflaeche/spracherkennung.mjs')).freigeben(); });   /* damit „lädt“ zu sehen ist */
await p.evaluate(() => document.querySelector('[data-a="geh"][data-zu="start"]').click()); await p.waitForSelector('.mik[data-feld="#suchfeld"]');
await p.click('.mik[data-feld="#suchfeld"]'); await p.waitForTimeout(1500); await p.click('.mik[data-feld="#suchfeld"]');
const d1v = await p.waitForFunction(() => { const e = document.querySelector('.denkt[data-anker="#suchfeld"]'); if (!e) return ''; const pk = e.querySelector('.punkte');
  return JSON.stringify({ t: e.textContent, drehen: !!pk && getComputedStyle(pk).animationName === 'denkt-drehen' && pk.children.length === 3 }); }, null, { timeout: 8000 }).then(async (h) => JSON.parse(await h.jsonValue())).catch(() => null);
const d1 = (d1v && d1v.t) || '';
ok(/^Modell (lädt|erkennt) … \d+ s$/.test(d1), 'am Suchfeld steht, was das Modell tut, mit Sekunden', d1);
ok(!!(d1v && d1v.drehen), 'drei Punkte drehen im Kreis (gemessen, während die Anzeige dasteht)');
await p.waitForTimeout(2200);
const d2 = await p.$eval('.denkt[data-anker="#suchfeld"]', (e) => e.textContent).catch(() => '');
ok(!d2 || Number((d2.match(/(\d+) s/) || [])[1]) >= 2, 'die Zeit läuft (oder es ist schon fertig)', d2 || 'fertig');
await p.waitForFunction(() => !document.querySelector('.denkt[data-anker="#suchfeld"]'), null, { timeout: 120000 }).catch(() => {});
ok(!(await p.$('.denkt[data-anker="#suchfeld"]')), 'nach dem Erkennen verschwindet die Anzeige');

console.log('\n6 · Mülleimer fragt, wenn eine andere App eingetragen ist');
await einstellungen();
console.log('\n5b · Handy (360 px): Testfeld passt, Text in voller Breite');
await p.setViewportSize({ width: 360, height: 800 }); await tick();
if (!(await p.$('#sr-test'))) { await p.click(gruppe + ' [data-a="sr-test"]'); await tick(); }
ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'nichts läuft quer', String(await p.evaluate(() => document.documentElement.scrollWidth)));
const hb = await p.$eval('#sr-test tr[data-weg="google"] .sr-text', (e) => e.getBoundingClientRect().width), hk = await p.$eval('#sr-test', (e) => e.getBoundingClientRect().width);
ok(hb > hk * 0.8, 'erkannter Text über die ganze Breite', `${Math.round(hb)} von ${Math.round(hk)} px`);
ok(await p.$$eval('.sr-los button', (l) => l.every((b) => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; })), 'beide Knöpfe ganz im Bild');
await p.setViewportSize({ width: 1280, height: 900 }); await tick();
await einstellungen(); await p.click('.sr-stufe[data-st="klein"] [data-a="sr-loeschen"]'); await p.waitForSelector('.fenster');
ok(/Wird auch von Mein Mixarium benutzt\. Trotzdem löschen\?/.test(await p.$eval('.fenster', (e) => e.textContent)), '„Wird auch von Mein Mixarium benutzt. Trotzdem löschen?“');
await p.click('.fenster [data-a="ja"]'); await p.waitForFunction(() => /Download 77 MB/.test(document.querySelector('.sr-stufe[data-st="klein"] small')?.textContent || ''), null, { timeout: 8000 }).catch(() => {});
ok(!existsSync(join(ORDNER, 'Whisper-Sprachmodelle', 'Klein (whisper-base)')), 'gelöscht im gemeinsamen Ordner');
ok(/Klein \(whisper-base\) · 77 MB · nicht geladen/.test(await liesmich()), 'LIESMICH: „nicht geladen“');

console.log('\n7 · App ging bei der Mikrofon-Erlaubnis zu: dort weitermachen');
await p.evaluate(() => localStorage.setItem('mrzsrweiter9m', JSON.stringify({ wo: 'testfeld', zeit: Date.now() })));
await laden(); await p.waitForSelector('#sr-test', { timeout: 8000 }).catch(() => {});
ok(!!(await p.$('#sr-test')), 'nach dem Neustart steht das Testfeld offen da');
ok(await p.waitForFunction(() => /Mikrofon ist erlaubt/.test(document.body.textContent), null, { timeout: 4000 }).then(() => true).catch(() => false), 'Hinweis „Das Mikrofon ist erlaubt. Bitte noch einmal tippen.“');
ok(await p.evaluate(() => localStorage.getItem('mrzsrweiter9m') === null), 'der Vermerk ist danach weg');

ok(!fehler.length, 'keine Fehler auf der Seite', fehler.slice(0, 3).join(' | '));
await ende();
