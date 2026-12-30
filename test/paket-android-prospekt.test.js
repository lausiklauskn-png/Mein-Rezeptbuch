// Probe: paket/android/nachbessern.mjs setzt das Plugin „Prospekt“ ein (Klaus 30.12.2026: Mikrofon über dem Prospekt). Ohne Schritt 15 rot.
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


test('Prospekt: eingesetzt, einmal angemeldet; die fremde Seite bekommt nichts von der App', () => {
  const o = vorlage();
  try {
    const r = lauf(o); assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /· Prospekt ·/); const java = join(o, 'android', 'app', 'src', 'main', 'java', ...ID.split('.')), p = readFileSync(join(java, 'ProspektPlugin.java'), 'utf8');
    assert.match(p, new RegExp('^package ' + ID.replace(/\./g, '\\.') + ';')); assert.doesNotMatch(p, /\{appId\}/); assert.equal((readFileSync(join(java, 'MainActivity.java'), 'utf8').match(/registerPlugin\(ProspektPlugin\.class\)/g) || []).length, 1); assert.doesNotMatch(manifest(o), /Prospekt/);
    const code = p.replace(/^\s*\/\/.*$/gm, ''); assert.doesNotMatch(code, /addJavascriptInterface|evaluateJavascript|loadData|Log\.|FileOutputStream|getCookie/, 'keine Brücke, kein Skript hinein, nichts herausgelesen');
    assert.match(code, /if \(!sicher\(url\)\)/); assert.match(code, /return !sicher\(r\.getUrl/, 'nur https'); for (const x of ['setAllowFileAccess(false)', 'setAllowContentAccess(false)', 'setGeolocationEnabled(false)', 'MIXED_CONTENT_NEVER_ALLOW', 'r.deny()']) assert.ok(code.includes(x), x);
    assert.match(code, /notifyListeners\("gut"/, 'der Haken'); assert.ok(code.indexOf('antwort.addView(rueck') < code.indexOf('antwort.addView(new View(a)') && code.indexOf('antwort.addView(new View(a)') < code.indexOf('antwort.addView(haken'), '„Rückgängig“ links, der Haken rechts, Platz dazwischen');
    assert.match(code, /onRenderProcessGone[^}]*return true/, 'stürzt die fremde Seite ab, bleibt die App'); assert.match(code, /handleOnDestroy\(\) \{ abbauen\(\)/);
  } finally { rmSync(o, { recursive: true, force: true }); }
});

test('Laden-App: Dienst, Rechte und Sichtbarkeit genau einmal; aus der fremden App wird nichts gelesen', () => {
  const o = vorlage();
  try {
    const r = lauf(o); assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /· Laden-App ·/); const java = join(o, 'android', 'app', 'src', 'main', 'java', ...ID.split('.')), p = readFileSync(join(java, 'LadenAppPlugin.java'), 'utf8'), m = manifest(o), n = (x) => m.split(x).length - 1;
    assert.match(p, new RegExp('^package ' + ID.replace(/\./g, '\\.') + ';')); assert.doesNotMatch(p, /\{appId\}/); assert.equal((readFileSync(join(java, 'MainActivity.java'), 'utf8').match(/registerPlugin\(LadenAppPlugin\.class\)/g) || []).length, 1);
    for (const x of ['SYSTEM_ALERT_WINDOW"', 'FOREGROUND_SERVICE"', 'FOREGROUND_SERVICE_MICROPHONE"']) assert.equal(n('android.permission.' + x), 1, x); assert.equal(n('<service android:name=".LadenAppPlugin$Dienst" android:exported="false" android:foregroundServiceType="microphone" />'), 1); assert.doesNotMatch(m, /QUERY_ALL_PACKAGES|BIND_ACCESSIBILITY|MEDIA_PROJECTION/);
    const code = p.replace(/^\s*\/\/.*$/gm, ''); assert.doesNotMatch(code, /Accessibility(Service|Event|NodeInfo)|MediaProjection|PixelCopy|UsageStats|Log\.|HttpURL|FileOutputStream/); assert.match(code, /FLAG_NOT_FOCUSABLE \| WindowManager\.LayoutParams\.FLAG_NOT_TOUCH_MODAL/, 'neben der Leiste gehört jeder Tipp der anderen App');
    assert.match(code, /handleOnResume\(\)[^}]*beenden\(\)/, 'zurück in der App: die Leiste ist weg'); assert.match(code, /onTaskRemoved\(Intent i\) \{ schluss\(\)/); assert.match(code, /dienst = null; SprachePlugin\.weiter = false/, 'ohne Leiste hört im Hintergrund niemand zu');
    assert.match(readFileSync(join(java, 'SprachePlugin.java'), 'utf8'), /if \(!weiter\) getActivity\(\)\.runOnUiThread\(\(\) -> beenden\("aborted"\)\)/);
    const vorher = m; const zwei = lauf(o); assert.ok(zwei.status !== 0 || manifest(o) === vorher, 'ein zweiter Lauf verdoppelt nichts');
  } finally { rmSync(o, { recursive: true, force: true }); }
});
