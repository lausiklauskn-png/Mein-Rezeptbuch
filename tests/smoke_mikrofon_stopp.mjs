// Probe im echten Browser: das Mikrofon bleibt nach „Stopp“ nicht an (Kern 0.55.1, gemeldet von der Workflow-Hauptsitzung 22.12.2026).
// Befund auf main (944dac9): tippte man „Stopp“, bevor getUserMedia fertig war (Erlaubnis-Abfrage von Android, Sprachwechsel), ging das
// Mikrofon danach trotzdem auf und schloss nie; die Aufnahme-Zusage hing für immer (der Wächter in ende() las `onaudioprocess === null`,
// und das war vor dem Start immer null).
// getUserMedia ist gestellt: es liefert nach 1,5 s einen echten MediaStream (MediaStreamDestination, Spuren „live“). Alle Ströme werden gezählt.
// Geprüft:
//  1 · aufnehmen: Stopp nach 0,2 s → die Zusage endet sofort mit `abgebrochen`, kein Ton; nach dem Eintreffen bleibt keine Spur „live“.
//  2 · aufnehmen zweimal schnell hintereinander → höchstens ein offener Strom, nach Stopp keiner.
//  3 · Normaler Weg (Start, warten, Stopp): Ergebnis mit `abgebrochen: false`, alle Spuren aus; beiOffen kommt erst, wenn das Mikrofon offen ist.
//  4 · geraetErkennung (Whisper im Diktat): Phase „startet“ bis zum Mikrofon, früher Stopp → onend ohne Fehler und ohne Ergebnis, nichts an Whisper.
//  6 · Der Aufbau scheitert nach dem Öffnen (AudioContext, ScriptProcessor oder Verbinden wirft) → Fehler gemeldet, Mikrofon zu.
//  5 · diktat() mit der Whisper-Erkennung: Knopf zweimal tippen (an, aus) vor dem Mikrofon → keine Spur „live“; zweiter start() derselben Erkennung
//      hinterlässt keinen zweiten Strom.
// Aufruf: node tests/smoke_mikrofon_stopp.mjs
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd();
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.json': 'application/json' };
const srv = http.createServer(async (q, a) => { if (q.url === '/leer') { a.writeHead(200, { 'content-type': 'text/html' }); a.end('<!doctype html><title>leer</title>'); return; } let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, p)); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const ORT = `http://localhost:${srv.address().port}/`;
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
const browser = await chromium.launch();
let beendet = false;
const ende = async () => { if (beendet) return; beendet = true; await browser.close().catch(() => {}); srv.close(); console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0; };
process.on('unhandledRejection', async (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + String(f?.message || f).split('\n')[0]); await ende(); });

const k = await browser.newContext({ serviceWorkers: 'block' });
await k.addInitScript(() => {
  window.__stroeme = [];
  const ac = () => (window.__ac ||= new AudioContext());
  navigator.mediaDevices.getUserMedia = () => new Promise((gut) => setTimeout(() => { const s = ac().createMediaStreamDestination().stream; window.__stroeme.push(s); gut(s); }, 1500));
  window.__live = () => window.__stroeme.reduce((n, s) => n + s.getTracks().filter((t) => t.readyState === 'live').length, 0);
  window.__offen = () => window.__stroeme.filter((s) => s.getTracks().some((t) => t.readyState === 'live')).length;
});
const p = await k.newPage();
await p.goto(ORT + 'leer');   /* gleiche Herkunft, ohne App */
const imp = `const SR = await import('${ORT}kern/oberflaeche/spracherkennung.mjs'); const D = await import('${ORT}kern/oberflaeche/diktat.mjs');`;
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

console.log('1 · Stopp nach 0,2 s');
{
  const r = await p.evaluate(`(async () => { ${imp}
    const a = SR.aufnehmen({ stilleEnde: Infinity }); await new Promise((r) => setTimeout(r, 200)); const t0 = performance.now(); a.stopp();
    const erg = await Promise.race([a.fertig, new Promise((r) => setTimeout(() => r('hängt'), 3000))]);
    const ms = performance.now() - t0;
    await new Promise((r) => setTimeout(r, 1800));
    return { erg: erg === 'hängt' ? erg : { abgebrochen: erg.abgebrochen, n: erg.audio.length }, ms, live: window.__live(), stroeme: window.__stroeme.length }; })()`);
  ok(r.erg !== 'hängt', 'die Aufnahme endet nach Stopp (hängt nicht)', JSON.stringify(r.erg));
  ok(r.erg !== 'hängt' && r.ms < 500, 'sie endet sofort, nicht erst mit dem Mikrofon', Math.round(r.ms) + ' ms');
  ok(r.erg?.abgebrochen === true && r.erg?.n === 0, 'kein Aufnahme-Ergebnis (abgebrochen, 0 Proben)', JSON.stringify(r.erg));
  ok(r.stroeme === 1, 'das Mikrofon ist danach wirklich aufgegangen (Selbst-Riegel)', String(r.stroeme));
  ok(r.live === 0, 'nach dem Eintreffen bleibt keine Spur „live“', String(r.live));
}

console.log('2 · zweimal Start schnell hintereinander');
{
  await p.reload();
  const r = await p.evaluate(`(async () => { ${imp}
    const a = SR.aufnehmen({ stilleEnde: Infinity }); await new Promise((r) => setTimeout(r, 100)); const b = SR.aufnehmen({ stilleEnde: Infinity });
    await new Promise((r) => setTimeout(r, 2200)); const offen = window.__offen(), stroeme = window.__stroeme.length;
    b.stopp(); await Promise.race([b.fertig, new Promise((r) => setTimeout(r, 2000))]); await new Promise((r) => setTimeout(r, 200));
    const ea = await Promise.race([a.fertig.then((x) => x.abgebrochen), new Promise((r) => setTimeout(() => r('hängt'), 500))]);
    return { offen, stroeme, nachher: window.__live(), ea }; })()`);
  ok(r.stroeme === 2, 'beide haben getUserMedia gerufen (Selbst-Riegel)', String(r.stroeme));
  ok(r.offen <= 1, 'höchstens ein Strom ist offen', String(r.offen));
  ok(r.ea === true, 'die erste Aufnahme endet als abgebrochen', String(r.ea));
  ok(r.nachher === 0, 'nach Stopp ist keiner mehr offen', String(r.nachher));
}

console.log('3 · normaler Weg');
{
  await p.reload();
  const r = await p.evaluate(`(async () => { ${imp}
    let offenBei = -1; const t0 = performance.now();
    const a = SR.aufnehmen({ stilleEnde: Infinity, beiOffen: () => { if (offenBei < 0) offenBei = performance.now() - t0; } }); await new Promise((r) => setTimeout(r, 2200));
    const liveVor = window.__live(); a.stopp();
    const erg = await Promise.race([a.fertig, new Promise((r) => setTimeout(() => r('hängt'), 3000))]);
    return { liveVor, erg: erg === 'hängt' ? erg : { abgebrochen: erg.abgebrochen, rate: erg.rate }, offenBei, live: window.__live() }; })()`);
  ok(r.liveVor === 1, 'während der Aufnahme ist das Mikrofon offen', String(r.liveVor));
  ok(r.erg?.abgebrochen === false && r.erg?.rate === 16000, 'Stopp nach dem Öffnen gibt ein Aufnahme-Ergebnis', JSON.stringify(r.erg));
  ok(r.offenBei >= 1400, 'beiOffen kommt erst mit dem Mikrofon', Math.round(r.offenBei) + ' ms');
  ok(r.live === 0, 'danach sind alle Spuren aus', String(r.live));
}

console.log('4 · geraetErkennung: früher Stopp');
{
  await p.reload();
  const r = await p.evaluate(`(async () => { ${imp}
    const phasen = []; const E = SR.geraetErkennung({ stufe: 'klein', beiPhase: (x) => phasen.push(x) }); const e = new E(); const ev = [];
    e.onresult = () => ev.push('ergebnis'); e.onerror = (x) => ev.push('fehler:' + x.error); const zu = new Promise((r) => { e.onend = () => { ev.push('ende'); r(); }; });
    e.start(); await new Promise((r) => setTimeout(r, 200)); const phaseVor = phasen.slice(); e.stop();
    await Promise.race([zu, new Promise((r) => setTimeout(r, 3000))]); await new Promise((r) => setTimeout(r, 1800));
    return { phaseVor, phasen, ev, live: window.__live(), whisper: SR.geladeneStufe() }; })()`);
  ok(r.phaseVor.includes('startet') && !r.phaseVor.includes('hoert'), 'vor dem Mikrofon steht die Phase „startet“', JSON.stringify(r.phaseVor));
  ok(r.ev.join() === 'ende', 'Stopp → nur ein Ende, kein Fehler, kein Ergebnis', JSON.stringify(r.ev));
  ok(!r.phasen.includes('laedt') && !r.phasen.includes('erkennt') && !r.whisper, 'nichts geht an Whisper', JSON.stringify(r.phasen));
  ok(r.live === 0, 'keine Spur bleibt „live“', String(r.live));
}

console.log('5 · Diktat mit Whisper: an, aus vor dem Mikrofon · zweiter start()');
{
  await p.reload();
  const r = await p.evaluate(`(async () => { ${imp}
    const f = document.createElement('textarea'); document.body.append(f); const E = SR.geraetErkennung({ stufe: 'klein' });
    const stand = []; D.diktat(f, 'de', (an) => stand.push(an), { Erkennung: E }); await new Promise((r) => setTimeout(r, 300));
    D.diktat(f, 'de', (an) => stand.push(an), { Erkennung: E });
    await new Promise((r) => setTimeout(r, 2000)); const live1 = window.__live(), s1 = window.__stroeme.length;
    const e = new E(); e.onend = () => {}; e.start(); await new Promise((r) => setTimeout(r, 100)); e.start();
    await new Promise((r) => setTimeout(r, 2000)); const offen = window.__offen(); e.stop(); await new Promise((r) => setTimeout(r, 300));
    return { stand, live1, s1, offen, live2: window.__live(), laeuft: D.diktatLaeuft ? D.diktatLaeuft() : null }; })()`);
  ok(r.s1 === 1, 'das Diktat hat das Mikrofon angefragt (Selbst-Riegel)', String(r.s1));
  ok(r.live1 === 0, 'Diktat an und gleich aus → kein Mikrofon bleibt offen', String(r.live1));
  ok(r.stand.at(-1) === false, 'der Knopf steht danach auf aus', JSON.stringify(r.stand));
  ok(r.offen <= 1, 'zweimal start() derselben Erkennung → höchstens ein offener Strom', String(r.offen));
  ok(r.live2 === 0, 'nach Stopp keiner', String(r.live2));
}
console.log('6 · der Aufbau scheitert NACH dem Öffnen');
{
  await p.reload();
  const r = await p.evaluate(`(async () => { ${imp}
    const echt = window.AudioContext, aus = {};
    class AcWirft { constructor() { throw new Error('AudioContext kaputt'); } }
    class SpWirft extends echt { createScriptProcessor() { throw new Error('ScriptProcessor kaputt'); } }
    class VerbWirft extends echt { createScriptProcessor(...a) { const k = super.createScriptProcessor(...a); k.connect = () => { throw new Error('connect kaputt'); }; return k; } }
    for (const [n, AC] of [['ac', AcWirft], ['sp', SpWirft], ['verb', VerbWirft]]) {
      const vor = window.__stroeme.length; const a = SR.aufnehmen({ stilleEnde: Infinity, AC });
      const e = await Promise.race([a.fertig.then(() => 'gut', (f) => 'fehler:' + f.message), new Promise((r) => setTimeout(() => r('hängt'), 3000))]);
      aus[n] = { e, offen: window.__stroeme.length > vor, live: window.__live() };
    }
    const E = SR.geraetErkennung({ stufe: 'klein', aufnahme: (o) => SR.aufnehmen({ ...o, AC: SpWirft }) }); const g = new E(); const ev = [];
    g.onerror = (x) => ev.push('fehler'); const zu = new Promise((r) => { g.onend = () => { ev.push('ende'); r(); }; }); g.start();
    await Promise.race([zu, new Promise((r) => setTimeout(r, 3000))]);
    aus.erk = { ev, live: window.__live() };
    return aus; })()`);
  for (const [n, name] of [['ac', 'AudioContext wirft'], ['sp', 'ScriptProcessor wirft'], ['verb', 'Verbinden wirft']]) {
    ok(r[n].offen, `${name}: das Mikrofon war offen (Selbst-Riegel)`, JSON.stringify(r[n]));
    ok(String(r[n].e).startsWith('fehler:'), `${name}: die Aufnahme meldet den Fehler`, r[n].e);
    ok(r[n].live === 0, `${name}: danach ist das Mikrofon zu`, String(r[n].live));
  }
  ok(r.erk.ev.join() === 'fehler,ende', 'geraetErkennung meldet den Fehler und endet', JSON.stringify(r.erk.ev));
  ok(r.erk.live === 0, 'geraetErkennung: danach ist das Mikrofon zu', String(r.erk.live));
}
await ende();
