// Probe: paket/android/nachbessern.mjs setzt das Plugin „Sprache“ ein und meldet es an (Paket L, Klaus 21.12.2026: „Es gibt die Standard-
// Handy-Einstellungen für die Spracheingabe … Nimm für Android.“). Die WebView hat keinen Erkennungsdienst. Ohne Schritt 12 rot.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
const ID = 'de.beispiel.rezepte';

function vorlage(mitInternet = true, schema = 'meinrezeptbuch', mitFilter = true) {
  const o = mkdtempSync(join(tmpdir(), 'nachbessern-')), app = join(o, 'android', 'app'), java = join(app, 'src', 'main', 'java', ...ID.split('.'));
  mkdirSync(java, { recursive: true }); mkdirSync(join(o, 'www'), { recursive: true });
  writeFileSync(join(app, 'build.gradle'), `android {\n    defaultConfig {\n        applicationId "${ID}"\n        versionCode 1\n        versionName "1.0"\n    }\n}\n\ndependencies {\n    implementation fileTree(include: ['*.jar'], dir: 'libs')\n}\n`);
  writeFileSync(join(app, 'src', 'main', 'AndroidManifest.xml'), `<?xml version="1.0" encoding="utf-8"?>\n<manifest xmlns:android="http://schemas.android.com/apk/res/android">\n    <application android:allowBackup="true" android:label="x">\n        <activity android:name=".MainActivity" android:launchMode="singleTask" android:exported="true">\n${mitFilter ? '            <intent-filter>\n                <action android:name="android.intent.action.MAIN" />\n                <category android:name="android.intent.category.LAUNCHER" />\n            </intent-filter>\n' : ''}        </activity>\n    </application>\n\n    <!-- Permissions -->\n\n${mitInternet ? '    <uses-permission android:name="android.permission.INTERNET" />\n' : ''}</manifest>\n`);
  mkdirSync(join(app, 'src', 'main', 'res', 'xml'), { recursive: true });
  writeFileSync(join(app, 'src', 'main', 'res', 'xml', 'file_paths.xml'), `<?xml version="1.0" encoding="utf-8"?>\n<paths xmlns:android="http://schemas.android.com/apk/res/android">\n    <external-path name="my_images" path="." />\n    <cache-path name="my_cache_images" path="." />\n</paths>\n`);
  writeFileSync(join(java, 'MainActivity.java'), `package ${ID};\n\nimport com.getcapacitor.BridgeActivity;\n\npublic class MainActivity extends BridgeActivity {}\n`);
  writeFileSync(join(o, 'www', 'paket.json'), JSON.stringify({ ausgabe: 'rezeptbuch', app: { fassung: '0.22.0' } }));
  mkdirSync(join(o, 'www', 'ausgaben', 'rezeptbuch'), { recursive: true }); writeFileSync(join(o, 'www', 'ausgaben', 'rezeptbuch', 'ausgabe.json'), JSON.stringify({ name: 'rezeptbuch', ...(schema === null ? {} : { teilen: { webAdresse: 'https://x.example/', schema } }) }));
  writeFileSync(join(o, 'capacitor.config.json'), JSON.stringify({ appId: ID }));
  return o;
}
const lauf = (o) => spawnSync(process.execPath, ['paket/android/nachbessern.mjs', '--ordner', o], { encoding: 'utf8' });
const manifest = (o) => readFileSync(join(o, 'android', 'app', 'src', 'main', 'AndroidManifest.xml'), 'utf8');


/* Ein Lauf für alle Zusicherungen: jede Zusicherung ist ein eigener Test, damit die Gegenprobe sie beim Namen fangen kann. */
let O, JAVA, P = '', A = '', M = '', R = { status: -1, stderr: '', stdout: '' };
test.before(() => {
  O = vorlage(); R = lauf(O); JAVA = join(O, 'android', 'app', 'src', 'main', 'java', ...ID.split('.'));
  try { P = readFileSync(join(JAVA, 'SprachePlugin.java'), 'utf8'); } catch { P = ''; }
  try { A = readFileSync(join(JAVA, 'MainActivity.java'), 'utf8'); } catch { A = ''; }
  M = manifest(O);
});
test.after(() => { rmSync(O, { recursive: true, force: true }); });

test('Sprache: eingesetzt mit eigener Kennung (Schritt 12)', () => {
  assert.equal(R.status, 0, R.stderr); assert.match(R.stdout, /· Spracheingabe ·/);
  assert.match(P, new RegExp('^package ' + ID.replace(/\./g, '\\.') + ';')); assert.doesNotMatch(P, /\{appId\}/);
  assert.match(P, /@CapacitorPlugin\(name = "Sprache"\)/);
  for (const m of ['verfuegbar', 'hoeren', 'halt', 'abbrechen']) assert.match(P, new RegExp('@PluginMethod\\s+public void ' + m + '\\(PluginCall call\\)'), m);
});
test('Sprache: angemeldet, genau einmal, vor super.onCreate', () => {
  assert.equal((A.match(/registerPlugin\(SprachePlugin\.class\)/g) || []).length, 1);
  assert.ok(A.indexOf('registerPlugin(SprachePlugin.class)') < A.indexOf('super.onCreate'));
});
test('Sprache: queries für den Erkenner im Manifest, genau einmal, außerhalb von application', () => {
  assert.equal((M.match(/android\.speech\.RecognitionService/g) || []).length, 1);
  assert.ok(M.indexOf('<queries>') > M.indexOf('</application>') && M.indexOf('<queries>') < M.indexOf('</manifest>'));
  assert.equal((M.match(/android\.permission\.RECORD_AUDIO/g) || []).length, 1, 'Mikrofon-Erlaubnis aus Schritt 5');
});
test('Sprache: der Erkenner des Systems, Sprache der Oberfläche, Zwischenergebnisse als Ereignis', () => {
  assert.match(P, /SpeechRecognizer\.createSpeechRecognizer\(getContext\(\)\)/);
  assert.match(P, /EXTRA_LANGUAGE, sprache\)/);
  assert.match(P, /EXTRA_PARTIAL_RESULTS, zwischen\)/); assert.match(P, /notifyListeners\("zwischen"/);
  assert.doesNotMatch(P, /saveCall|startActivityForResult/, 'kein gespeicherter Aufruf (0-KB-Lehre), keine Oberfläche des Systems');
});
test('Sprache: offline, wenn möglich', () => { assert.match(P, /if \(offline\) i\.putExtra\(RecognizerIntent\.EXTRA_PREFER_OFFLINE, true\)/); });
test('Sprache: ohne Erkenner ein eigener Code, ohne Erlaubnis kein Start', () => {
  assert.match(P, /SpeechRecognizer\.isRecognitionAvailable\(getContext\(\)\)\) \{ call\.reject\("Kein Erkenner am Gerät", "kein-erkenner"\)/);
  assert.match(P, /checkSelfPermission\(getContext\(\), Manifest\.permission\.RECORD_AUDIO\)[^\n]*"not-allowed"/);
});
test('Sprache: Fehler des Systems als Code der Browser-Erkennung', () => {
  assert.match(P, /case 6: case 7: return "no-speech";/); assert.match(P, /case 12: case 13: return "language-not-supported";/); assert.match(P, /case 9: return "not-allowed";/);
});
test('Sprache: im Hintergrund ist das Mikrofon frei', () => { assert.match(P, /protected void handleOnPause\(\)[\s\S]{0,120}beenden\("aborted"\)/); });
