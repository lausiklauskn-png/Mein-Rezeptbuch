// Probe: paket/android/nachbessern.mjs meldet das Schema für geteilte Rezepte an (Klaus 07.12.2026: der QR-Code aus der APK führte nach
// https://localhost). Genau ein zweiter intent-filter in der MainActivity, Abbruch ohne Änderung bei falschem Schema.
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

test('Schema der Ausgabe: VIEW + BROWSABLE mit meinrezeptbuch://teilen, genau einmal', () => {
  const o = vorlage();
  try {
    const r = lauf(o); assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /Schema meinrezeptbuch:\/\/teilen/);
    const m = manifest(o);
    assert.equal((m.match(/android:scheme="meinrezeptbuch"/g) || []).length, 1);
    assert.equal((m.match(/<intent-filter>/g) || []).length, 2, 'Start-Filter bleibt, einer kommt dazu');
    assert.match(m, /<data android:scheme="meinrezeptbuch" android:host="teilen" \/>/);
    assert.match(m, /android\.intent\.category\.BROWSABLE/);
    assert.ok(m.indexOf('LAUNCHER') < m.indexOf('meinrezeptbuch') && m.indexOf('meinrezeptbuch') < m.indexOf('</activity>'), 'in der MainActivity, nach dem Start-Filter');
  } finally { rmSync(o, { recursive: true, force: true }); }
});

test('ohne teilen.schema in der Ausgabe: kein zusätzlicher Filter', () => {
  const o = vorlage(true, null);
  try { const r = lauf(o); assert.equal(r.status, 0, r.stderr); assert.equal((manifest(o).match(/<intent-filter>/g) || []).length, 1); } finally { rmSync(o, { recursive: true, force: true }); }
});

test('ungültiges Schema oder fehlender Start-Filter: Abbruch, das Manifest bleibt, wie es war', () => {
  for (const [schema, filter, grund] of [['Mein_Rezeptbuch', true, /kein gültiges Schema/], ['meinrezeptbuch', false, /Schema für geteilte Rezepte/]]) {
    const o = vorlage(true, schema, filter);
    try { const vorher = manifest(o), r = lauf(o); assert.notEqual(r.status, 0); assert.match(r.stderr, grund); if (schema !== 'meinrezeptbuch') assert.equal(manifest(o), vorher); } finally { rmSync(o, { recursive: true, force: true }); }
  }
});
