// Probe: paket/android/nachbessern.mjs setzt die Mikrofon-Erlaubnis (Spracherkennung, Klaus 30.11.2026) genau einmal neben INTERNET,
// an einer nachgebauten Vorlage von Capacitor. Zweimal laufen lassen ändert nichts mehr; fehlt die INTERNET-Zeile, bricht es ab.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';

const ID = 'de.beispiel.rezepte';
function vorlage(mitInternet = true) {
  const o = mkdtempSync(join(tmpdir(), 'nachbessern-')), app = join(o, 'android', 'app'), java = join(app, 'src', 'main', 'java', ...ID.split('.'));
  mkdirSync(java, { recursive: true }); mkdirSync(join(o, 'www'), { recursive: true });
  writeFileSync(join(app, 'build.gradle'), `android {\n    defaultConfig {\n        applicationId "${ID}"\n        versionCode 1\n        versionName "1.0"\n    }\n}\n\ndependencies {\n    implementation fileTree(include: ['*.jar'], dir: 'libs')\n}\n`);
  writeFileSync(join(app, 'src', 'main', 'AndroidManifest.xml'), `<?xml version="1.0" encoding="utf-8"?>\n<manifest xmlns:android="http://schemas.android.com/apk/res/android">\n    <application android:allowBackup="true" android:label="x"></application>\n\n    <!-- Permissions -->\n\n${mitInternet ? '    <uses-permission android:name="android.permission.INTERNET" />\n' : ''}</manifest>\n`);
  writeFileSync(join(java, 'MainActivity.java'), `package ${ID};\n\nimport com.getcapacitor.BridgeActivity;\n\npublic class MainActivity extends BridgeActivity {}\n`);
  writeFileSync(join(o, 'www', 'paket.json'), JSON.stringify({ app: { fassung: '0.22.0' } }));
  writeFileSync(join(o, 'capacitor.config.json'), JSON.stringify({ appId: ID }));
  return o;
}
const lauf = (o) => spawnSync(process.execPath, ['paket/android/nachbessern.mjs', '--ordner', o], { encoding: 'utf8' });
const manifest = (o) => readFileSync(join(o, 'android', 'app', 'src', 'main', 'AndroidManifest.xml'), 'utf8');

test('Mikrofon-Erlaubnis: RECORD_AUDIO und MODIFY_AUDIO_SETTINGS stehen genau einmal unter INTERNET', () => {
  const o = vorlage();
  try {
    const r = lauf(o); assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /Mikrofon-Erlaubnis/);
    const m = manifest(o);
    assert.equal((m.match(/android\.permission\.RECORD_AUDIO/g) || []).length, 1);
    assert.equal((m.match(/android\.permission\.MODIFY_AUDIO_SETTINGS/g) || []).length, 1);
    assert.ok(m.indexOf('INTERNET') < m.indexOf('RECORD_AUDIO'), 'unter der INTERNET-Zeile');
    assert.match(m, /allowBackup="false"/);
  } finally { rmSync(o, { recursive: true, force: true }); }
});

test('ohne INTERNET-Zeile (Vorlage geändert): Abbruch ohne Änderung', () => {
  const o = vorlage(false);
  try { const vorher = manifest(o), r = lauf(o); assert.notEqual(r.status, 0); assert.match(r.stderr, /Mikrofon-Erlaubnis/); assert.equal(manifest(o), vorher); }
  finally { rmSync(o, { recursive: true, force: true }); }
});

test('Modell-Ablage (Klaus 01.12.2026): Plugin liegt mit eigener Kennung da, ist angemeldet, androidx.webkit genau einmal', () => {
  const o = vorlage();
  try {
    const r = lauf(o); assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /Modell-Ablage/);
    const java = join(o, 'android', 'app', 'src', 'main', 'java', ...ID.split('.'));
    const p = readFileSync(join(java, 'ModellAblagePlugin.java'), 'utf8');
    assert.match(p, new RegExp('^package ' + ID.replace(/\./g, '\\.') + ';')); assert.ok(!p.includes('{appId}'));
    assert.match(p, /@CapacitorPlugin\(name = "ModellAblage"/); assert.match(p, /"MxAblageSchreiben"/); assert.match(p, /"\/_modellablage\/"/);
    assert.match(readFileSync(join(java, 'MainActivity.java'), 'utf8'), /registerPlugin\(ModellAblagePlugin\.class\);/);
    const g = readFileSync(join(o, 'android', 'app', 'build.gradle'), 'utf8');
    assert.equal((g.match(/androidx\.webkit:webkit/g) || []).length, 1);
  } finally { rmSync(o, { recursive: true, force: true }); }
});
