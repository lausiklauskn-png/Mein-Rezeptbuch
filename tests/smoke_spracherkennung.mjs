// Probe: Spracherkennung auf dem Gerät (Kern oberflaeche/spracherkennung.mjs) im echten Browser mit ECHTEM Whisper.
// Das Mikrofon ist nachgestellt (Chromium spielt eine Aufnahme ab), das Netz auch: Bibliothek und Modell kommen aus Ordnern auf der Platte,
// unter genau den Adressen, die die App im Netz fragt. Gemessen wird Laden (mit Pin), Aufnahme, Stille, Erkennung, Diktat ins Feld.
// Aufruf: TRANSFORMERS_NPM=<…/node_modules> WHISPER_ABLAGE=<Ordner mit onnx-community/whisper-base/…> AUFNAHME=<russian-audio.wav> \
//         node tests/smoke_spracherkennung.mjs   (STUFE=mittel misst die mittlere Stufe; ohne die Ordner: Hinweis und Ende ohne Wertung)
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'node:http'; import { readFile, stat } from 'node:fs/promises'; import { existsSync } from 'node:fs'; import { extname, join } from 'node:path';
const WURZEL = process.env.WURZEL || process.cwd(), NPM = process.env.TRANSFORMERS_NPM, ABLAGE = process.env.WHISPER_ABLAGE, AUFNAHME = process.env.AUFNAHME, STUFE = process.env.STUFE || 'klein';
if (!NPM || !ABLAGE || !AUFNAHME || !existsSync(join(NPM, '@huggingface/transformers')) || !existsSync(AUFNAHME)) {
  console.log('Übersprungen: TRANSFORMERS_NPM, WHISPER_ABLAGE und AUFNAHME fehlen (siehe Kopf der Datei). Nichts gemessen.'); process.exit(0);
}
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.onnx': 'application/octet-stream' };
const srv = http.createServer(async (q, a) => { const p = decodeURIComponent(q.url.split('?')[0]), hf = /^\/hf\/(onnx-community\/[^/]+)\/resolve\/[0-9a-f]{40}\/(.+)$/.exec(p); try { const d = await readFile(hf ? join(ABLAGE, hf[1], hf[2]) : join(WURZEL, p)); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const ORT = `http://localhost:${srv.address().port}/`;
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t + (mehr ? ' · ' + mehr : '')); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-audio-capture=' + AUFNAHME, '--autoplay-policy=no-user-gesture-required'] });
const ende = async () => { try { await browser.close(); } catch { /* zu */ } srv.close(); console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0; };
process.on('unhandledRejection', async (e) => { rot++; console.log('  ✗ ROT: Absturz — ' + String(e?.message || e).split('\n')[0]); await ende(); });

const k = await browser.newContext({ serviceWorkers: 'block' }), p = await k.newPage(), fehler = [], netz = [];
p.on('pageerror', (e) => fehler.push(e.message));
await p.route(/^https:\/\//, async (r) => {
  const u = new URL(r.request().url()); netz.push(u.host + u.pathname.slice(0, 60)); if (process.env.ZEIGE) console.log("    Netz:", u.href.slice(0, 140));
  let datei = null;
  let m = /^\/npm\/@huggingface\/transformers@4\.3\.2\/dist\/(.+)$/.exec(u.pathname); if (u.host === 'cdn.jsdelivr.net' && m) datei = join(NPM, '@huggingface/transformers/dist', m[1]);
  m = /^\/npm\/onnxruntime-web@[^/]+\/dist\/(.+)$/.exec(u.pathname); if (u.host === 'cdn.jsdelivr.net' && m) datei = join(NPM, 'onnxruntime-web/dist', m[1]);
  m = /^\/(onnx-community\/[^/]+)\/resolve\/[0-9a-f]{40}\/(.+)$/.exec(u.pathname); if (u.host === 'huggingface.co' && m) datei = join(ABLAGE, m[1], m[2]);
  if (!datei || !existsSync(datei)) return r.fulfill({ status: 404, body: '' });
  const n = (await stat(datei)).size;
  return r.fulfill({ status: 200, body: await readFile(datei), headers: { 'content-type': TYP[extname(datei)] || 'application/octet-stream', 'content-length': String(n), 'access-control-allow-origin': '*' } });
});
await p.goto(ORT + 'neu/app.css');
/* Länge der Aufnahme aus dem WAV-Kopf: das nachgestellte Mikrofon spielt sie in Schleife, also wird genau so lange aufgenommen */
const SEK = await (async () => { const b = await readFile(AUFNAHME); let o = 12, rate = 0, block = 0; while (o + 8 <= b.length) { const id = b.toString('ascii', o, o + 4), n = b.readUInt32LE(o + 4);
  if (id === 'fmt ') { rate = b.readUInt32LE(o + 12); block = b.readUInt16LE(o + 20); } if (id === 'data') return n / block / rate; o += 8 + n + (n % 2); } return 10; })();
const SE = ORT + 'kern/oberflaeche/spracherkennung.mjs', HF = ORT + 'hf/', DK = ORT + 'kern/oberflaeche/diktat.mjs';
const SOLL = 'Бег на среднюю дистанцию — это относительно недорогой вид спорта, однако существует множество заблуждений насчёт небольшого количества оборудования, необходимого для участия.';

console.log(`\n1 · Laden der Stufe „${STUFE}“ mit Pin`);
const l = await p.evaluate(async ({ SE, HF, STUFE }) => { const m = await import(SE); m.QUELLE.host = HF; const vorher = await m.stufeDa(STUFE), st = [], t = Date.now();
  await m.stufeLaden(STUFE, { fortschritt: (a) => st.push(a) }); return { vorher, ms: Date.now() - t, letzter: st.at(-1), schritte: st.length, nachher: await m.stufeDa(STUFE), belegt: await m.belegt(STUFE), gross: m.ladeGroesse(STUFE) }; }, { SE, HF, STUFE });
ok(!l.vorher, 'vor dem Laden ist die Stufe nicht da');
ok(l.nachher, 'nach dem Laden liegt sie im Speicher', `${(l.ms / 1000).toFixed(1)} s`);
ok(l.schritte > 1 && l.letzter === 1, 'der Fortschritt läuft bis 100 %', `${l.schritte} Meldungen`);
ok(l.belegt >= l.gross, 'gemessener Platz ≥ Größe der beiden Dateien', `${Math.round(l.belegt / 1e6)} MB`);

console.log('\n2 · Aufnahme vom (nachgestellten) Mikrofon und Erkennung auf Russisch');
const e = await p.evaluate(async ({ SE, HF, STUFE, SOLL, SEK }) => { const m = await import(SE); m.QUELLE.host = HF;
  const a = m.aufnehmen({ maxSek: SEK, stilleEnde: 99 }); const { audio, sek } = await a.fertig; const r = await m.erkenne(audio, { stufe: STUFE, sprache: 'ru-RU' });
  return { sek, stille: m.istStille(audio), text: r.text, ms: r.ms, quote: m.trefferquote(SOLL, r.text, 'ru').quote }; }, { SE, HF, STUFE, SOLL, SEK });
ok(e.sek > SEK - 1 && !e.stille, 'die Aufnahme hat Ton', `${e.sek.toFixed(1)} s`);
ok(/[а-яё]/i.test(e.text), 'der Text ist kyrillisch', JSON.stringify(e.text.slice(0, 90)));
ok(e.quote >= (STUFE === 'klein' ? 0.4 : 0.6), 'Trefferquote zum Satz', `${Math.round(e.quote * 100)} % · ${(e.ms / 1000).toFixed(1)} s Rechenzeit`);

console.log('\n3 · Stille geht nicht ans Modell');
const s = await p.evaluate(async ({ SE, HF, STUFE }) => { const m = await import(SE); m.QUELLE.host = HF; return m.erkenne(new Float32Array(48000), { stufe: STUFE, sprache: 'de' }); }, { SE, HF, STUFE });
ok(s.stille && s.text === '' && s.ms === 0, 'drei Sekunden Stille ergeben keinen Text (Whisper hätte einen erfunden)');

console.log('\n4 · Diktat ins Textfeld mit der Erkennung auf dem Gerät');
const d = await p.evaluate(async ({ SE, HF, DK, STUFE, SEK }) => { const m = await import(SE); m.QUELLE.host = HF; const dk = await import(DK);
  const f = document.createElement('textarea'); document.body.appendChild(f); const arbeit = [];
  const Erk = m.geraetErkennung({ stufe: STUFE, beiArbeit: (an) => arbeit.push(an), aufnahme: (o) => m.aufnehmen({ ...o, maxSek: SEK, stilleEnde: 99 }) });
  await new Promise((fertig) => { const s = dk.diktiere(f, { sprache: 'ru-RU', dauer: false, Erkennung: Erk, beiStand: (an) => { if (!an) fertig(); } }); setTimeout(() => s.stopp(), 60000); });
  return { wert: f.value, arbeit }; }, { SE, HF, DK, STUFE, SEK });
ok(/[а-яё]/i.test(d.wert), 'im Feld steht der russische Text', JSON.stringify(d.wert.slice(0, 60)));
ok(d.arbeit.join() === 'true,false', '„rechnet“ wird an- und wieder abgemeldet');

console.log('\n5 · Pin: eine veränderte Datei wird erkannt und die Stufe gelöscht');
const pin = await p.evaluate(async ({ SE, HF, STUFE }) => { const m = await import(SE); m.QUELLE.host = HF; const c = await caches.open('transformers-cache');
  const url = (await c.keys()).map((r) => r.url).find((u) => u.includes(m.STUFEN[STUFE].modell) && u.endsWith('decoder_model_merged_int8.onnx'));
  await c.put(url, new Response(new Uint8Array([1, 2, 3])));
  let fehler = ''; try { await m.pruefePin(STUFE); } catch (f) { fehler = f.name; } return { fehler, da: await m.stufeDa(STUFE) }; }, { SE, HF, STUFE });
ok(pin.fehler === 'PinFehler', 'die Prüfsumme stimmt nicht → Fehler');
ok(!pin.da, 'danach ist die Stufe nicht mehr da (wird neu geladen)');

console.log('\n6 · Ins Netz ging nur, was gebraucht wird');
ok(netz.every((x) => /^cdn\.jsdelivr\.net\/npm\/(@huggingface\/transformers@4\.3\.2|onnxruntime-web@)/.test(x)), 'ins Netz nur die Bibliothek (das Modell kommt hier vom eigenen Server unter derselben Pfad-Form)', [...new Set(netz.map((x) => x.split('/')[0]))].join(', '));
ok(!fehler.length, 'keine Fehler auf der Seite', fehler.slice(0, 2).join(' | '));
await ende();
