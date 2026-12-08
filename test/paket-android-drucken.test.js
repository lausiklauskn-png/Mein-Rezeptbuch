// Probe: paket/android/nachbessern.mjs setzt das Plugin „Drucken“ ein und meldet es an (Paket A, Klaus 08.12.2026: „Buch als PDF“ wartete in
// der APK über 300 s, kein Druckfenster; window.print() ist in der WebView stumm). Ohne Schritt 11 rot.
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


test('Drucken: Plugin „Drucken“ eingesetzt und genau einmal angemeldet; Dokument über Zwischendatei, Druckdialog nach onPageFinished', () => {
  const o = vorlage();
  try {
    const r = lauf(o); assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /· Drucken ·/);
    const java = join(o, 'android', 'app', 'src', 'main', 'java', ...ID.split('.')), p = readFileSync(join(java, 'DruckenPlugin.java'), 'utf8');
    assert.match(p, new RegExp('^package ' + ID.replace(/\./g, '\\.') + ';')); assert.doesNotMatch(p, /\{appId\}/);
    assert.match(p, /@CapacitorPlugin\(name = "Drucken"\)/);
    for (const m of ['beginne', 'teil', 'drucke']) assert.match(p, new RegExp('@PluginMethod\\s+public void ' + m + '\\(PluginCall call\\)'), m);
    assert.match(p, /getCacheDir\(\), "drucken"/, 'Zwischendatei im Cache');
    assert.match(p, /public void onPageFinished\([\s\S]*pm\.print\(name, new Huelle\(v\.createPrintDocumentAdapter\(name\)/, 'Druckdialog erst nach onPageFinished');
    assert.match(p, /setJavaScriptEnabled\(false\)/); assert.match(p, /setBlockNetworkLoads\(true\)/);
    assert.match(p, /public void onFinish\(\)[^\n]*weg\(v, f\)/, 'WebView lebt bis zum Ende des Druckauftrags');
    assert.doesNotMatch(p, /saveCall|startActivityForResult/, 'kein gespeicherter Aufruf (0-KB-Lehre)');
    const a = readFileSync(join(java, 'MainActivity.java'), 'utf8');
    assert.equal((a.match(/registerPlugin\(DruckenPlugin\.class\)/g) || []).length, 1);
    assert.ok(a.indexOf('registerPlugin(DruckenPlugin.class)') < a.indexOf('super.onCreate'), 'vor super.onCreate angemeldet');
    assert.doesNotMatch(manifest(o), /Drucken|PRINT/i, 'keine Stelle im Manifest, keine Sonderrechte');
  } finally { rmSync(o, { recursive: true, force: true }); }
});
