// Gegenprobe zu Paket L (Klaus 21.12.2026): Spracheingabe des Geräts in der Android-App. Je Fall eine Wegwerf-Kopie, eine Sabotage an
// genau einer Stelle, dann die Probe. Jeder Fall muss ROT werden, und zwar mit dem NAMEN seiner Zusicherung (eine andere rote Zeile oder
// ein Absturz zählt als „aus falschem Grund“).
//   node tests/gegenprobe_sprache_geraet.mjs              alle Fälle
//   NUR_ANKER=1 node tests/gegenprobe_sprache_geraet.mjs  nur prüfen, dass jeder Anker genau einmal trifft (Sekunden)
//   NUR_FALL=<teil des Namens> …                          nur passende Fälle
// Benannte Grenzen (zwei Riegel decken einander, kein eigener Fall): die Vorgabe 'system' in Ez() neben dem Rückfall in wegGewaehlt(),
// und diktatWahl() 'system'/'google' neben der Vorgabe-Erkennung des Kerns. Jeder der beiden Partner hat seinen eigenen Fall.
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { spawn } from 'node:child_process';
const WURZEL = process.cwd();
const D = 'kern/oberflaeche/diktat.mjs', S = 'neu/spracherkennung.mjs', V = 'paket/android/SprachePlugin.java.vorlage', N = 'paket/android/nachbessern.mjs';
const FAELLE = [
  /* Android */
  { name: 'Schritt 12 setzt das Plugin nicht ein', datei: N, alt: "writeFileSync(join(javaOrdner, 'SprachePlugin.java'), readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'SprachePlugin.java.vorlage'), 'utf8').replaceAll('{appId}', cap.appId));\n", neu: '', probe: 'node-paket', rot: 'Sprache: eingesetzt' },
  { name: 'Plugin nicht angemeldet', datei: N, alt: '        registerPlugin(SprachePlugin.class);\n', neu: '', probe: 'node-paket', rot: 'Sprache: angemeldet' },
  { name: 'queries fehlt', datei: N, alt: "if (!m.includes('android.speech.RecognitionService')) m =", neu: "if (false) m =", probe: 'node-paket', rot: 'Sprache: queries' },
  { name: 'nicht offline', datei: V, alt: 'if (offline) i.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true);', neu: '', probe: 'node-paket', rot: 'Sprache: offline' },
  { name: 'ohne Erkenner kein eigener Code', datei: V, alt: 'call.reject("Kein Erkenner am Gerät", "kein-erkenner"); return;', neu: 'call.reject("x", "unbekannt"); return;', probe: 'node-paket', rot: 'Sprache: ohne Erkenner' },
  { name: 'Mikrofon bleibt im Hintergrund', datei: V, alt: '        getActivity().runOnUiThread(() -> beenden("aborted"));   /* im Hintergrund', neu: '        /* im Hintergrund', probe: 'node-paket', rot: 'Sprache: im Hintergrund' },
  /* Kern */
  { name: 'Vorgabe bleibt die Browser-Erkennung', datei: D, alt: 'const erkennung = () => geraetSprache(spracheBruecke()) || browserErkennung();', neu: 'const erkennung = () => browserErkennung();', probe: 'node-kern', rot: 'Vorgabe in der APK ist das Gerät' },
  { name: 'Brücke ohne Prüfung auf die APK', datei: D, alt: 'return (c?.isNativePlatform?.() && c.Plugins?.Sprache) || null;', neu: 'return (c?.Plugins?.Sprache) || null;', probe: 'node-kern', rot: 'Brücke: nur in der APK' },
  { name: 'feste Sprache statt der Oberfläche', datei: D, alt: 'P.hoeren({ sprache: self.lang,', neu: "P.hoeren({ sprache: 'de-DE',", probe: 'node-kern', rot: 'Sprache: englische Oberfläche' },
  { name: 'kein offline-Wunsch', datei: D, alt: 'zwischen: !!self.interimResults, offline: true })', neu: 'zwischen: !!self.interimResults, offline: false })', probe: 'node-kern', rot: 'Vorgabe in der APK ist das Gerät' },
  { name: 'Zwischenergebnisse verschluckt', datei: D, alt: 'if (!self._ende && !self._aus && self.interimResults && d && d.text) melde(String(d.text), false);', neu: '', probe: 'node-kern', rot: 'Vorgabe in der APK ist das Gerät' },
  { name: 'kein-erkenner ohne eigenen Satz', datei: D, alt: "  if (name === 'kein-erkenner') return 'geraet';", neu: '', probe: 'node-kern', rot: 'Fehler des Geräts werden ein Satz' },
  { name: 'stopp hält das Gerät nicht an', datei: D, alt: 'stop() { this._halt = true; try { Promise.resolve(P.halt()).catch(() => {}); }', neu: 'stop() { this._halt = true; try { }', probe: 'node-kern', rot: 'stopp()' },
  { name: 'Abbrechen meldet einen Fehler', datei: D, alt: 'if (!(self._aus && code === \'aborted\') && self.onerror)', neu: 'if (self.onerror)', probe: 'node-kern', rot: 'Klasse direkt: abort()' },
  /* App */
  { name: 'Google in der APK angeboten', datei: S, alt: 'const googleDa = () => !istApp && !istHuelle() &&', neu: 'const googleDa = () => !istHuelle() &&', probe: 'browser', rot: 'kein Google in der APK' },
  { name: 'kein Knopf „Spracheingabe des Geräts“', datei: S, alt: "${sysP ? chip('system',", neu: "${false ? chip('system',", probe: 'browser', rot: 'steht zuerst und ist gewählt' },
  { name: 'Wahl Google von früher fällt nicht aufs Gerät', datei: S, alt: "return sysP ? 'system' : googleDa() ? 'google' :", neu: "return googleDa() ? 'google' :", probe: 'browser', rot: 'gespeichert war Google' },
  { name: 'Testfeld ohne „Gerät“', datei: S, alt: "const sofort = [...(sysP ? ['system'] : []),", neu: 'const sofort = [', probe: 'browser', rot: 'Testfeld: Knöpfe „Gerät“ und „Whisper“' },
  { name: 'kein Hinweis ohne Erkenner', datei: S, alt: '${sysP && sys.da === false ? `<small class="sr-warn">', neu: '${false ? `<small class="sr-warn">', probe: 'browser', rot: 'die Einstellungen sagen' },
];
const PROBE = { browser: ['node', ['tests/smoke_neu_sprache_geraet.mjs']], 'node-kern': ['node', ['--test', 'test/kern-diktat-geraet.test.js']], 'node-paket': ['node', ['--test', 'test/paket-android-sprache.test.js']] };
const nur = process.env.NUR_FALL || '', faelle = FAELLE.filter((f) => !nur || f.name.includes(nur));

let tot = 0;
for (const f of faelle) { const n = readFileSync(join(WURZEL, f.datei), 'utf8').split(f.alt).length - 1; if (n !== 1) { tot++; console.log(`  ✗ TOTER ANKER (${n}×): ${f.name} — ${f.datei}`); } }
if (process.env.NUR_ANKER) { console.log(`\n${faelle.length - tot} Anker gut · ${tot} tote Anker`); process.exit(tot ? 1 : 0); }

const lauf = (befehl, args, cwd) => new Promise((fertig) => { let aus = ''; const k = spawn(befehl, args, { cwd, env: { ...process.env, WURZEL: cwd } }); k.stdout.on('data', (d) => { aus += d; }); k.stderr.on('data', (d) => { aus += d; }); k.on('close', (c) => fertig({ c, aus })); });
let gefangen = 0, durch = 0, gestolpert = 0;
for (const f of faelle) {
  const ort = mkdtempSync(join(tmpdir(), 'gegenprobe-sprache-'));
  try {
    for (const d of ['neu', 'kern', 'ausgaben', 'icons', 'beispiele', 'assets', 'sbkim', 'tests', 'test', 'paket', 'tools', 'package.json']) if (existsSync(join(WURZEL, d))) cpSync(join(WURZEL, d), join(ort, d), { recursive: true });
    const p = join(ort, f.datei), t = readFileSync(p, 'utf8'); if (t.split(f.alt).length !== 2) { tot++; console.log(`  ✗ TOTER ANKER: ${f.name}`); continue; }
    writeFileSync(p, t.replace(f.alt, f.neu));
    const [b, a] = PROBE[f.probe], r = await lauf(b, a, ort);
    const rote = r.aus.split('\n').filter((z) => /✗ ROT|not ok|✖/.test(z));
    if (!rote.length && r.c === 0) { durch++; console.log(`  ✗ DURCHGERUTSCHT: ${f.name}`); }
    else if (rote.some((z) => z.includes(f.rot))) { gefangen++; console.log(`  ✓ gefangen: ${f.name}`); }
    else { gestolpert++; console.log(`  ✗ ROT AUS FALSCHEM GRUND: ${f.name} — ${rote.slice(0, 2).join(' | ') || 'Rückgabe ' + r.c}`); }
  } finally { rmSync(ort, { recursive: true, force: true }); }
}
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${gestolpert} aus falschem Grund · ${tot} tote Anker`);
process.exitCode = durch || gestolpert || tot ? 1 : 0;
