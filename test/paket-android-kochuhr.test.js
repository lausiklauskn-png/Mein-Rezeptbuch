// Probe: paket/android/nachbessern.mjs setzt das Plugin „Kochuhr“ ein und meldet es an (Klaus 22.12.2026, Kochuhr): Klingel auf dem
// Wecker-Kanal, Weckton des Handys, Bildschirm an, Meldung mit Ton zur Endzeit im Hintergrund. Ohne Schritt 13 rot.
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


test('Kochuhr: Plugin eingesetzt und genau einmal angemeldet; Wecker-Kanal, Weckton des Handys, Bildschirm an, Meldung zur Endzeit', () => {
  const o = vorlage();
  try {
    const r = lauf(o); assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /· Kochuhr ·/);
    const java = join(o, 'android', 'app', 'src', 'main', 'java', ...ID.split('.')), p = readFileSync(join(java, 'KochuhrPlugin.java'), 'utf8');
    assert.match(p, new RegExp('^package ' + ID.replace(/\./g, '\\.') + ';')); assert.doesNotMatch(p, /\{appId\}/);
    assert.match(p, /@CapacitorPlugin\(name = "Kochuhr"/);
    for (const m of ['klingel', 'lautstaerke', 'stopp', 'wach', 'planen', 'absagen']) assert.match(p, new RegExp('@PluginMethod\\s+public void ' + m + '\\(PluginCall call\\)'), m);
    assert.match(p, /setUsage\(AudioAttributes\.USAGE_ALARM\)/, 'Wecker-Kanal');
    assert.match(p, /m\.setAudioAttributes\(weckerKanal\(\)\)/, 'die Klingel spielt auf dem Wecker-Kanal');
    assert.match(p, /RingtoneManager\.TYPE_ALARM/, 'Weckton des Handys');
    assert.match(p, /m\.setLooping\(true\)/, 'klingelt, bis „Aus“');
    assert.match(p, /public void lautstaerke\(PluginCall call\)[\s\S]{0,300}spieler\.setVolume\(v, v\)/, 'Lautstärke wirkt während es klingelt');
    assert.match(p, /FLAG_KEEP_SCREEN_ON/, 'Bildschirm an');
    /* benannt ersetzt (0.41.1, Standby): genau jetzt mit setAlarmClock statt setExactAndAllowWhileIdle – klingelt auch im Doze, Wecker-Symbol */
    assert.match(p, /am\.setAlarmClock\(new AlarmManager\.AlarmClockInfo\(wann\.longValue\(\), oeffnen\(c\)\), pi\)/); assert.match(p, /canScheduleExactAlarms\(\)/, 'genau nur, wenn Android es erlaubt');
    assert.match(p, /FLAG_INSISTENT/, 'der Ton der Meldung wiederholt, bis sie angetippt wird');
    assert.match(p, /public static class Wecker extends BroadcastReceiver/);
    assert.match(p, /requestPermissionForAlias\("meldung"/, 'ab Android 13 fragt es nach der Erlaubnis für Meldungen');
    assert.match(p, /FLAG_IMMUTABLE/);
    const a = readFileSync(join(java, 'MainActivity.java'), 'utf8');
    assert.equal((a.match(/registerPlugin\(KochuhrPlugin\.class\)/g) || []).length, 1);
    assert.ok(a.indexOf('registerPlugin(KochuhrPlugin.class)') < a.indexOf('super.onCreate'), 'vor super.onCreate angemeldet');
    const m = manifest(o);
    assert.equal((m.match(/android\.permission\.POST_NOTIFICATIONS/g) || []).length, 1);
    assert.equal((m.match(/android\.permission\.SCHEDULE_EXACT_ALARM/g) || []).length, 1);
    assert.equal((m.match(/<receiver android:name="\.KochuhrPlugin\$Wecker" android:exported="false" \/>/g) || []).length, 1, 'Empfänger, nicht exportiert');
    assert.ok(m.indexOf('KochuhrPlugin$Wecker') < m.indexOf('</application>'), 'Empfänger in der application');
  } finally { rmSync(o, { recursive: true, force: true }); }
});

test('Kochuhr im Standby (Klaus 22.12.2026): Rechte abfragen, Systemseiten öffnen, Meldung über dem Sperrbildschirm', () => {
  const o = vorlage();
  try {
    const r = lauf(o); assert.equal(r.status, 0, r.stderr);
    const p = readFileSync(join(o, 'android', 'app', 'src', 'main', 'java', ...ID.split('.'), 'KochuhrPlugin.java'), 'utf8'), m = manifest(o);
    for (const n of ['rechte', 'genauErlauben', 'akkuErlauben']) assert.match(p, new RegExp('@PluginMethod\\s+public void ' + n + '\\(PluginCall call\\)'), n);
    assert.match(p, /o\.put\("genau", Build\.VERSION\.SDK_INT < 31 \|\| am\.canScheduleExactAlarms\(\)\)/);
    assert.match(p, /o\.put\("akku", pm != null && pm\.isIgnoringBatteryOptimizations\(/);
    assert.match(p, /Settings\.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri\.parse\("package:"/, 'Knopf „Genaue Wecker erlauben“ öffnet die Systemseite dieser App');
    assert.match(p, /Settings\.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS/, 'Akku: die Einstellungsseite, ohne Sondererlaubnis');
    assert.doesNotMatch(m, /REQUEST_IGNORE_BATTERY_OPTIMIZATIONS/, 'keine Erlaubnis, die Google Play nur Ausnahme-Apps gibt');
    assert.match(p, /if \(tipp != null && vollbildErlaubt\(c\)\) b\.setFullScreenIntent\(tipp, true\)/, 'über dem Sperrbildschirm, wenn erlaubt');
    assert.match(p, /canUseFullScreenIntent\(\)/);
    assert.equal((m.match(/android\.permission\.USE_FULL_SCREEN_INTENT/g) || []).length, 1);
    assert.equal((m.match(/android\.permission\.SCHEDULE_EXACT_ALARM/g) || []).length, 1);
  } finally { rmSync(o, { recursive: true, force: true }); }
});
