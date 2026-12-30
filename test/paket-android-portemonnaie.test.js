// Probe: paket/android/nachbessern.mjs setzt das Plugin „Portemonnaie“ ein (Klaus 29.12.2026: Verbinden ohne Ziffern auf demselben Handy). Ohne Schritt 14 rot.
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


test('Portemonnaie: eingesetzt, einmal angemeldet, sieht nur die Private Akte; ohne Prüfung von Name und Signatur geht nichts hinaus', () => {
  const o = vorlage();
  try {
    const r = lauf(o); assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /· Portemonnaie ·/);
    const java = join(o, 'android', 'app', 'src', 'main', 'java', ...ID.split('.')), p = readFileSync(join(java, 'PortemonnaiePlugin.java'), 'utf8'), m = manifest(o);
    assert.match(p, new RegExp('^package ' + ID.replace(/\./g, '\\.') + ';')); assert.doesNotMatch(p, /\{appId\}/); assert.equal((readFileSync(join(java, 'MainActivity.java'), 'utf8').match(/registerPlugin\(PortemonnaiePlugin\.class\)/g) || []).length, 1);
    for (const a of ['privateakte', 'familienakte']) assert.equal(m.split(`<package android:name="de.familyprojekt.${a}" />`).length, 2, a); assert.doesNotMatch(m, /QUERY_ALL_PACKAGES/);
    const u = p.slice(p.indexOf('void uebergeben'), p.indexOf('@ActivityCallback')); assert.ok(u.indexOf('getData().remove("liste")') > 0 && u.indexOf('if (!echt(getContext(), app))') > u.indexOf('remove(') && u.indexOf('startActivityForResult') > u.indexOf('if (!echt(getContext(), app))'), 'erst prüfen, dann hinaus; der Schlüssel bleibt nicht im abgelegten Aufruf');
    assert.match(p, /setComponent\(stelle\(app\)\)/, 'nur an die benannte Stelle'); assert.equal((p.match(/\{ "de\.familyprojekt\.[a-z]+", "[0-9a-f]{64}", /g) || []).length, 2, 'jede App mit ihrem Zeugnis'); assert.match(p, /if \(a == null\) return false;/, 'wer nicht in der Liste steht, bekommt nichts'); assert.doesNotMatch(p, /Log\.|sendBroadcast|FileOutputStream/, 'kein Protokoll, keine Datei');
    assert.equal(m.split(`<provider android:name=".HandyFach" android:authorities="${ID}.handyfach" android:exported="true" />`).length, 2, 'der Briefkasten auf dem Handy, einmal'); for (const d of ['HandyLager', 'HandyFach']) assert.doesNotMatch(readFileSync(join(java, d + '.java'), 'utf8'), /\{appId\}/); assert.match(p, /notifyListeners\("bitte"/);
    assert.equal(lauf(o).status, 1, 'ein zweiter Lauf bricht ab, statt doppelt einzusetzen');
  } finally { rmSync(o, { recursive: true, force: true }); }
});
