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
    assert.equal((m.match(/<intent-filter>/g) || []).length, 6, 'Start-Filter bleibt, dazu Schema, Öffnen mit und Teilen (json) und seit „Quanto costa?“ Öffnen mit und Teilen für Bons (pdf, text)');
    assert.match(m, /<data android:scheme="meinrezeptbuch" android:host="teilen" \/>/);
    assert.match(m, /android\.intent\.category\.BROWSABLE/);
    assert.ok(m.indexOf('LAUNCHER') < m.indexOf('meinrezeptbuch') && m.indexOf('meinrezeptbuch') < m.indexOf('</activity>'), 'in der MainActivity, nach dem Start-Filter');
  } finally { rmSync(o, { recursive: true, force: true }); }
});

test('ohne teilen.schema in der Ausgabe: kein zusätzlicher Filter', () => {
  const o = vorlage(true, null);
  try { const r = lauf(o); assert.equal(r.status, 0, r.stderr); assert.equal((manifest(o).match(/<intent-filter>/g) || []).length, 5); assert.doesNotMatch(manifest(o), /android:scheme=/); } finally { rmSync(o, { recursive: true, force: true }); }
});

test('ungültiges Schema oder fehlender Start-Filter: Abbruch, das Manifest bleibt, wie es war', () => {
  for (const [schema, filter, grund] of [['Mein_Rezeptbuch', true, /kein gültiges Schema/], ['meinrezeptbuch', false, /Schema für geteilte Rezepte/]]) {
    const o = vorlage(true, schema, filter);
    try { const vorher = manifest(o), r = lauf(o); assert.notEqual(r.status, 0); assert.match(r.stderr, grund); if (schema !== 'meinrezeptbuch') assert.equal(manifest(o), vorher); } finally { rmSync(o, { recursive: true, force: true }); }
  }
});

// Schritt 9 (Klaus 07.12.2026, Schritt 3.2): in der APK meldete „Sicherung gespeichert“, obwohl die WebView nichts herunterlädt.
test('Dateien hinaus und hinein: Plugin AppDatei angemeldet, Öffnen mit und Teilen für application/json, Cache-Ordner teilen/', () => {
  const o = vorlage();
  try {
    const r = lauf(o); assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /Dateien \(AppDatei\)/);
    const java = join(o, 'android', 'app', 'src', 'main', 'java', ...ID.split('.')), p = readFileSync(join(java, 'AppDateiPlugin.java'), 'utf8');
    assert.ok(p.startsWith(`package ${ID};`) && !p.includes('{appId}'), 'eigene Kennung eingesetzt');
    assert.match(p, /@CapacitorPlugin\(name = "AppDatei"\)/);
    for (const m of ['speichern', 'teilen', 'eingang']) assert.match(p, new RegExp(`public void ${m}\\(PluginCall call\\)`), m);
    assert.match(p, /ACTION_CREATE_DOCUMENT/); assert.match(p, /triggerWindowJSEvent\("appdateieingang"\)/);
    /* Klaus 07.12.2026: große Sicherung = 0 KB. Die Bytes dürfen nicht im offenen Aufruf über den Dialog getragen werden (Bundle ~1 MB). */
    const sp = p.slice(p.indexOf('public void speichern('), p.indexOf('public void teilen('));
    assert.ok(sp.indexOf('remove("b64")') > 0 && sp.indexOf('remove("b64")') < sp.indexOf('startActivityForResult'), 'b64 verlässt den Aufruf vor dem Dialog');
    assert.match(sp, /getCacheDir\(\), "speichern"/, 'Zwischendatei im Cache');
    assert.match(sp, /DocumentsContract\.deleteDocument/, 'eine leere Datei bleibt nicht stehen');
    assert.equal((readFileSync(join(java, 'MainActivity.java'), 'utf8').match(/registerPlugin\(AppDateiPlugin\.class\)/g) || []).length, 1);
    const m = manifest(o);
    for (const a of ['VIEW', 'SEND']) assert.equal((m.match(new RegExp(`<action android:name="android\\.intent\\.action\\.${a}" />\\s*<category android:name="android\\.intent\\.category\\.DEFAULT" />\\s*<data android:mimeType="application/json" />`, 'g')) || []).length, 1, a);
    assert.ok(m.lastIndexOf('application/json') < m.indexOf('</activity>'), 'in der MainActivity');
    const pf = readFileSync(join(o, 'android', 'app', 'src', 'main', 'res', 'xml', 'file_paths.xml'), 'utf8');
    assert.equal((pf.match(/<cache-path name="teilen" path="teilen\/" \/>/g) || []).length, 1);
  } finally { rmSync(o, { recursive: true, force: true }); }
});

// Schritt 10 (Klaus 07.12.2026): gemeinsamer Tresor-Ordner, „alles an einem Ort“.
test('Tresor-Ordner: Plugin TresorOrdner eingesetzt und angemeldet, mit Ordnerwahl und allen sechs Aufrufen', () => {
  const o = vorlage();
  try {
    const r = lauf(o); assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /Tresor-Ordner/);
    const java = join(o, 'android', 'app', 'src', 'main', 'java', ...ID.split('.')), p = readFileSync(join(java, 'TresorOrdnerPlugin.java'), 'utf8');
    assert.ok(p.startsWith(`package ${ID};`) && !p.includes('{appId}'), 'eigene Kennung eingesetzt');
    assert.match(p, /@CapacitorPlugin\(name = "TresorOrdner"\)/);
    for (const m of ['stand', 'waehlen', 'liste', 'lies', 'schreibe', 'loesche']) assert.match(p, new RegExp(`public void ${m}\\(PluginCall call\\)`), m);
    assert.match(p, /ACTION_OPEN_DOCUMENT_TREE/); assert.match(p, /takePersistableUriPermission/);
    assert.match(p, /x\.equals\("\.\."\)/, 'kein „..“ im Pfad');
    assert.equal((readFileSync(join(java, 'MainActivity.java'), 'utf8').match(/registerPlugin\(TresorOrdnerPlugin\.class\)/g) || []).length, 1);
  } finally { rmSync(o, { recursive: true, force: true }); }
});

// Bons (Klaus 07.12.2026, „Quanto costa?“): PDF und Text vom Scanner über „Öffnen mit“/„Teilen“, Tresor/Bons lesen und nach erledigt legen.
test('Bons: intent-filter für application/pdf und text/plain (VIEW und SEND), einmal; AppDatei gibt PDF als b64', () => {
  const o = vorlage();
  try {
    const r = lauf(o); assert.equal(r.status, 0, r.stderr);
    const m = manifest(o), act = m.slice(m.indexOf('<activity'), m.indexOf('</activity>'));
    for (const a of ['VIEW', 'SEND']) assert.equal((act.match(new RegExp(`<action android:name="android\\.intent\\.action\\.${a}" />\\s*<category android:name="android\\.intent\\.category\\.DEFAULT" />\\s*<data android:mimeType="application/pdf" />\\s*<data android:mimeType="text/plain" />`, 'g')) || []).length, 1, a);
    const java = join(o, 'android', 'app', 'src', 'main', 'java', ...ID.split('.')), p = readFileSync(join(java, 'AppDateiPlugin.java'), 'utf8');
    assert.match(p, /o\.put\("b64", Base64\.encodeToString/, 'ein PDF kommt als b64, nicht als kaputter Text');
    assert.match(p, /EXTRA_TEXT/, 'geteilter Text ohne Datei');
    const t = readFileSync(join(java, 'TresorOrdnerPlugin.java'), 'utf8');
    for (const x of ['liesDaten', 'verschiebe']) assert.match(t, new RegExp(`public void ${x}\\(PluginCall call\\)`), x);
    assert.match(t, /x\.equals\("json"\) \|\| x\.equals\("pdf"\) \|\| x\.equals\("txt"\)/, 'nur .json, .pdf, .txt');
    assert.match(t, /SDK_INT >= 24/, 'moveDocument nur ab Android 7');
  } finally { rmSync(o, { recursive: true, force: true }); }
});

// Paket H (Klaus 08.12.2026 mit APK 0.31.0: „Teilen wird nur in die Zwischenablage kopiert.“): Text und Links über Androids Teilen-Menü.
test('AppDatei kann Text teilen: teileText mit ACTION_SEND text/plain, EXTRA_TEXT und Auswahl, ohne die App selbst', () => {
  const o = vorlage();
  try {
    const r = lauf(o); assert.equal(r.status, 0, r.stderr);
    const p = readFileSync(join(o, 'android', 'app', 'src', 'main', 'java', ...ID.split('.'), 'AppDateiPlugin.java'), 'utf8');
    const i = p.indexOf('public void teileText(PluginCall call)'); assert.ok(i > 0, 'teileText ist eine Plugin-Methode');
    assert.match(p.slice(p.lastIndexOf('@PluginMethod', i), i), /@PluginMethod\s*$/, 'mit @PluginMethod angemeldet');
    const t = p.slice(i, p.indexOf('\n    }', i));
    assert.match(t, /new Intent\(Intent\.ACTION_SEND\)/); assert.match(t, /setType\("text\/plain"\)/); assert.match(t, /putExtra\(Intent\.EXTRA_TEXT, text\)/);
    assert.match(t, /Intent\.createChooser\(/); assert.match(t, /EXTRA_EXCLUDE_COMPONENTS/, 'die App selbst nimmt geteilten Text an (Bons) – sie steht nicht in der Auswahl');
    assert.match(t, /startActivity\(wahl\)/); assert.doesNotMatch(t, /ClipboardManager|setPrimaryClip/, 'keine Zwischenablage');
    assert.match(p, /^import android\.content\.ComponentName;$/m);
  } finally { rmSync(o, { recursive: true, force: true }); }
});
test('TresorOrdner.verschiebe benennt im selben Ordner um (Buch umbenennen), ohne die Bytes zu kopieren', () => {
  const o = vorlage();
  try {
    const r = lauf(o); assert.equal(r.status, 0, r.stderr);
    const p = readFileSync(join(o, 'android', 'app', 'src', 'main', 'java', ...ID.split('.'), 'TresorOrdnerPlugin.java'), 'utf8');
    const v = p.slice(p.indexOf('public void verschiebe('), p.indexOf('public void', p.indexOf('public void verschiebe(') + 10));
    const ruf = v.indexOf('bewegt = DocumentsContract.renameDocument(cr(), quelle, zn)');   /* der Aufruf, nicht das Wort im Kommentar */
    assert.ok(ruf > 0 && ruf < v.indexOf('byte[] daten = bytes('), 'erst umbenennen, kopieren nur als Rückfall');
    assert.match(v, /kind\(b, zielId, zn\) != null\) throw/, 'ein vorhandenes Ziel wird nie überschrieben');
  } finally { rmSync(o, { recursive: true, force: true }); }
});
