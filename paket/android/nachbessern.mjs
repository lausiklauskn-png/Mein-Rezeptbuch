#!/usr/bin/env node
// Android-Hülle · bessert das von `npx cap add android` frisch erzeugte Projekt an drei Stellen nach. Mehr wird nicht angefasst.
//   1. Fassung: versionName = Fassung der App (aus www/paket.json), versionCode = --nummer (ganze Zahl, muss mit jeder
//      Veröffentlichung steigen; für eine Probe-APK genügt 1).
//   2. Sicherung durch Android/Google: android:allowBackup wird „false“ (Vorgabe). Grund: im Speicher der App liegen auch die
//      KI-Schlüssel, und die sollen das Gerät nicht verlassen; gesichert wird über den Tresor und die Sicherungsdatei der App.
//      Mit --android-sicherung an bleibt es bei „true“ (Klaus entscheidet, siehe docs/BAU_APK_WINDOWS.md).
//   3. Gegenkontrolle: die App-Kennung im Projekt ist die aus capacitor.config.json.
//   4. Echtes Vollbild (Klaus 27.11.2026): Capacitor beendet das Vollbild der Seite sofort wieder (onCustomViewHidden). Darum bekommt die
//      MainActivity ein kleines Plugin „AppVollbild“ (setzen {an}), das die Leisten des Systems aus- und einblendet; die Seite ruft es
//      über kern/oberflaeche/vollbild.mjs. Die MainActivity muss genau die leere Vorlage von Capacitor sein, sonst Abbruch.
//   5. Mikrofon (Klaus 30.11.2026, Spracherkennung): RECORD_AUDIO und MODIFY_AUDIO_SETTINGS kommen neben die INTERNET-Erlaubnis.
//      Ohne sie bekommt die Seite in der APK kein Mikrofon, weder für Google noch für Whisper; Capacitor fragt dann beim ersten
//      Diktat selbst nach der Erlaubnis.
//   6. Gemeinsame Ablage der Sprachmodelle (Klaus 30.11./01.12.2026, Bauregel Sage docs/BAUREGEL_WHISPER_ABLAGE.md): das Plugin
//      „ModellAblage“ aus paket/android/ModellAblagePlugin.java.vorlage (Ordnerwahl, Lesen unter https://localhost/_modellablage/,
//      Schreibkanal, Mikrofon-Erlaubnis) und androidx.webkit für den Schreibkanal.
//   7. Update-Fähnchen (Klaus 01.12.2026, Muster Private Akte): die fünf Java-Dateien aus paket/android/update/ (byte-gleich aus dem
//      Datei-Organizer, Pin update/HERKUNFT.json, nur über update-nachziehen.mjs) unter de/familyprojekt/dateiorganizer/, Plugin „DoUpdates“,
//      das Ziel aus paket/android/update-ziel.json als vier Meta-Daten der Anwendung, REQUEST_INSTALL_PACKAGES, die Ed25519-Bibliothek
//      und der Cache-Ordner update/ für den FileProvider. Ohne öffentlichen Schlüssel meldet das Plugin „nicht eingerichtet“ (kein Fähnchen).
//   8. Geteilte Rezepte (Klaus 07.12.2026): die MainActivity meldet das Schema der Ausgabe an (`teilen.schema` in
//      www/ausgaben/<ausgabe>/ausgabe.json, z. B. meinrezeptbuch://teilen?share=…). Die Empfangsseite im Browser öffnet damit die
//      installierte App; die App liest die Adresse über @capacitor/app (getLaunchUrl, appUrlOpen). Ohne Ausgabe-Datei (Probe) entfällt der Schritt.
//   9. Dateien hinaus und hinein (Klaus 07.12.2026, Schritt 3.2): das Plugin „AppDatei“ aus paket/android/AppDateiPlugin.java.vorlage
//      (Speichern-Dialog von Android, Teilen-Menü, Datei aus „Öffnen mit“/„Teilen“), dazu zwei intent-filter in der MainActivity
//      (VIEW und SEND mit application/json) und der Cache-Ordner teilen/ für den FileProvider. Die WebView kennt keinen Download über
//      <a download> – ohne das Plugin meldete die App „Sicherung gespeichert“, und nichts war gespeichert.
//  10. Gemeinsamer Tresor-Ordner (Klaus 07.12.2026: „alles an einem Ort“): das Plugin „TresorOrdner“ aus
//      paket/android/TresorOrdnerPlugin.java.vorlage (Ordnerwahl des Systems, dauerhafte Erlaubnis; Sicherungen und einzelne Rezepte unter
//      <Tresor>/<App>/…). Keine Sonderrechte, keine weitere Stelle im Manifest.
//      Dazu Bons (Klaus 07.12.2026, „Quanto costa?“): <Tresor>/Bons/ als PDF oder .txt lesen und nach Bons/erledigt/ legen (liesDaten,
//      verschiebe), und zwei weitere intent-filter (VIEW und SEND mit application/pdf und text/plain) für „Öffnen mit“/„Teilen“ aus der
//      App des Scanners. Ein PDF kommt über AppDatei als b64.
//  11. Drucken (Klaus 08.12.2026, Paket A): das Plugin „Drucken“ aus paket/android/DruckenPlugin.java.vorlage. In der WebView ist
//      window.print() stumm – „Buch als PDF“ wartete 10 Minuten, kein Dialog. Das Plugin öffnet Androids Druckdialog (PrintManager,
//      „Als PDF speichern“); das Dokument kommt in Stücken über eine Zwischendatei im Cache. Keine Sonderrechte, keine Stelle im Manifest.
//  12. Spracheingabe des Geräts (Klaus 21.12.2026, Paket L): das Plugin „Sprache“ aus paket/android/SprachePlugin.java.vorlage. Die WebView
//      hat keinen Erkennungsdienst; das Plugin nimmt Androids SpeechRecognizer (die am Gerät eingestellte Spracheingabe). Dazu im Manifest
//      <queries> mit android.speech.RecognitionService (Paket-Sichtbarkeit ab Android 11; ohne sie findet die App keinen Erkenner).
//      RECORD_AUDIO kommt aus Schritt 5.
//  13. Kochuhr (Klaus 22.12.2026): das Plugin „Kochuhr“ aus paket/android/KochuhrPlugin.java.vorlage – Klingel auf dem Wecker-Kanal
//      (eigene Töne als WAV, „Weckton des Handys“ aus RingtoneManager), Bildschirm an, solange eine Uhr läuft, und zur Endzeit eine Meldung
//      mit Ton, wenn die App im Hintergrund ist (AlarmManager, genau mit setAlarmClock). Dazu im Manifest POST_NOTIFICATIONS, SCHEDULE_EXACT_ALARM,
//      USE_FULL_SCREEN_INTENT (Meldung über dem Sperrbildschirm) und der
//      Empfänger KochuhrPlugin$Wecker (nicht exportiert).
//  15. Prospekt (Klaus 30.12.2026, Mikrofon über dem Prospekt): das Plugin „Prospekt“ aus paket/android/ProspektPlugin.java.vorlage. Keine Stelle im Manifest.
//  16. App des Ladens (Klaus 30.12.2026, Sprechleiste über der Laden-App): das Plugin „LadenApp“ aus paket/android/LadenAppPlugin.java.vorlage. Dazu im Manifest SYSTEM_ALERT_WINDOW (über anderen
//      Apps anzeigen, fragt der Mensch selbst frei), FOREGROUND_SERVICE und FOREGROUND_SERVICE_MICROPHONE, der Dienst LadenAppPlugin$Dienst (nicht exportiert, Art microphone) und <queries> auf
//      startbare Apps (nur ihre Namen, bleibt auf dem Gerät).
//  14. Portemonnaie (Klaus 29.12.2026, Verbinden ohne Ziffern): das Plugin „Portemonnaie“ aus paket/android/PortemonnaiePlugin.java.vorlage reicht den
//      Schlüssel der Einkaufsliste an die Private Akte auf demselben Handy weiter (Paketname und Signatur geprüft). Dazu im Manifest <queries> mit
//      genau diesen Paketen (Private Akte, Familienakte; Sichtbarkeit ab Android 11). Seit 0.55.0 ohne Server (Klaus 30.12.2026: „innerhalb des Handys“): HandyLager und HandyFach, ein Briefkasten im eigenen Speicher;
//      der Anbieter im Manifest ist exportiert, hinein lässt er nur die Private Akte (Paketname und Signatur).
// Jede Stelle muss GENAU EINMAL treffen, sonst Abbruch ohne Änderung (die Vorlage von Capacitor hat sich dann geändert).
//
//   Für ein Release setzt --fassung X.Y.Z den versionName (aus paket/release-fassung.mjs; sonst gilt die Fassung der App).
//
//   node paket/android/nachbessern.mjs --ordner paket/aus/<ausgabe>-android [--nummer 1] [--fassung X.Y.Z] [--android-sicherung aus|an]
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const arg = (n, vorgabe) => { const i = process.argv.indexOf('--' + n); return i < 0 ? vorgabe : process.argv[i + 1]; };
const halt = (t) => { console.error('✗ ' + t); process.exit(1); };
const ordner = resolve(arg('ordner') || halt('Aufruf: node paket/android/nachbessern.mjs --ordner <arbeitsordner> [--nummer N] [--android-sicherung aus|an]'));
const nummer = String(arg('nummer', '1')), sicherung = arg('android-sicherung', 'aus');
if (!/^[1-9]\d{0,8}$/.test(nummer)) halt(`--nummer muss eine ganze Zahl ab 1 sein: ${nummer}`);
if (!['aus', 'an'].includes(sicherung)) halt(`--android-sicherung kennt nur aus und an: ${sicherung}`);
const gradle = join(ordner, 'android', 'app', 'build.gradle'), manifest = join(ordner, 'android', 'app', 'src', 'main', 'AndroidManifest.xml');
for (const p of [gradle, manifest, join(ordner, 'www', 'paket.json'), join(ordner, 'capacitor.config.json')]) if (!existsSync(p)) halt(`fehlt: ${p} (erst zusammenstellen, dann „npx cap add android“)`);
const zettel = JSON.parse(readFileSync(join(ordner, 'www', 'paket.json'), 'utf8')), cap = JSON.parse(readFileSync(join(ordner, 'capacitor.config.json'), 'utf8'));
const fassung = String(arg('fassung', '') || zettel.app.fassung); if (arg('fassung', '') && !/^\d+\.\d+\.\d+$/.test(fassung)) halt(`--fassung muss X.Y.Z sein: ${fassung}`); if (!/^[0-9A-Za-z.+-]{1,40}$/.test(fassung)) halt(`Fassung der App ist nicht brauchbar: ${fassung}`);

const ausgabeDatei = zettel.ausgabe ? join(ordner, 'www', 'ausgaben', zettel.ausgabe, 'ausgabe.json') : '';
const schema = ausgabeDatei && existsSync(ausgabeDatei) ? JSON.parse(readFileSync(ausgabeDatei, 'utf8')).teilen?.schema || '' : '';
if (zettel.ausgabe && !existsSync(ausgabeDatei)) halt(`fehlt: ${ausgabeDatei}`);
if (schema && !/^[a-z][a-z0-9+.-]*$/.test(schema)) halt(`teilen.schema ist kein gültiges Schema: ${schema}`);   /* vor jeder Änderung prüfen */
const einmal = (text, muster, neu, was) => { const n = (text.match(new RegExp(muster.source, muster.flags + 'g')) || []).length; if (n !== 1) halt(`${was}: die Stelle trifft ${n}-mal statt einmal. Die Vorlage von Capacitor hat sich geändert – nachbessern.mjs anpassen.`); return text.replace(muster, neu); };
let g = readFileSync(gradle, 'utf8'), m = readFileSync(manifest, 'utf8');
if ((g.match(/applicationId "([^"]+)"/) || [])[1] !== cap.appId) halt(`App-Kennung im Projekt (${(g.match(/applicationId "([^"]+)"/) || [])[1]}) ist nicht die aus capacitor.config.json (${cap.appId})`);
g = einmal(g, /^([ \t]*)versionCode \d+[ \t]*$/m, `$1versionCode ${nummer}`, 'versionCode');
g = einmal(g, /^([ \t]*)versionName "[^"]*"[ \t]*$/m, `$1versionName "${fassung}"`, 'versionName');
m = einmal(m, /android:allowBackup="(true|false)"/, `android:allowBackup="${sicherung === 'an' ? 'true' : 'false'}"`, 'allowBackup');
if (!m.includes('android.permission.RECORD_AUDIO')) m = einmal(m, /^([ \t]*)<uses-permission android:name="android\.permission\.INTERNET" \/>[ \t]*$/m,
  '$&\n$1<uses-permission android:name="android.permission.RECORD_AUDIO" />\n$1<uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />', 'Mikrofon-Erlaubnis');
const javaOrdner = join(ordner, 'android', 'app', 'src', 'main', 'java', ...cap.appId.split('.')), aktivitaet = join(javaOrdner, 'MainActivity.java');
if (!existsSync(aktivitaet)) halt(`fehlt: ${aktivitaet}`);
const leer = `package ${cap.appId};\n\nimport com.getcapacitor.BridgeActivity;\n\npublic class MainActivity extends BridgeActivity {}\n`;
if (readFileSync(aktivitaet, 'utf8').replace(/\r\n/g, '\n') !== leer) halt('MainActivity.java ist nicht die leere Vorlage von Capacitor – nachbessern.mjs anpassen.');
const HIER = dirname(fileURLToPath(import.meta.url)), ziel = JSON.parse(readFileSync(join(HIER, 'update-ziel.json'), 'utf8'));
if (!/^https:\/\/family-projekt\.de\/updates\/[a-z0-9-]{1,40}\/$/.test(ziel.basis || '') || !/^[a-z0-9-]{1,40}$/.test(ziel.app || '') || !/^[A-Za-z0-9-]{1,60}$/.test(ziel.datei || '') || !/^[A-Za-z0-9+/=]*$/.test(ziel.schluessel ?? '-')) halt('paket/android/update-ziel.json ist nicht brauchbar');
/* Kamera: QR-Code des anderen Geräts scannen (neu/verbinden-qr.mjs). Gefragt wird erst, wenn man scannt; ein Gerät ohne Kamera darf die App trotzdem haben. */
if (!m.includes('android.permission.CAMERA')) m = einmal(m, /^([ \t]*)<uses-permission android:name="android\.permission\.INTERNET" \/>[ \t]*$/m, '$&\n$1<uses-permission android:name="android.permission.CAMERA" />\n$1<uses-feature android:name="android.hardware.camera" android:required="false" />', 'Kamera-Erlaubnis');
if (!m.includes('android.permission.REQUEST_INSTALL_PACKAGES')) m = einmal(m, /^([ \t]*)<uses-permission android:name="android\.permission\.INTERNET" \/>[ \t]*$/m, '$&\n$1<uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />', 'Update-Erlaubnis');
if (!m.includes('de.familyprojekt.update.basis')) m = einmal(m, /([ \t]*)<\/application>/, ['basis', 'schluessel', 'app', 'datei'].map((k) => `$1    <meta-data android:name="de.familyprojekt.update.${k}" android:value="${ziel[k]}" />`).join('\n') + '\n$&', 'Update-Ziel');
if (!g.includes('net.i2p.crypto:eddsa')) g = einmal(g, /^dependencies \{[ \t]*$/m, '$&\n    implementation "net.i2p.crypto:eddsa:0.3.0"', 'Ed25519');
const pfade = join(ordner, 'android', 'app', 'src', 'main', 'res', 'xml', 'file_paths.xml');
if (!existsSync(pfade)) halt(`fehlt: ${pfade}`);
const pf = readFileSync(pfade, 'utf8'); if (!pf.includes('path="update/"')) writeFileSync(pfade, einmal(pf, /<\/paths>/, '    <cache-path name="update" path="update/" />\n</paths>', 'FileProvider update/'));
const pf2 = readFileSync(pfade, 'utf8'); if (!pf2.includes('path="teilen/"')) writeFileSync(pfade, einmal(pf2, /<\/paths>/, '    <cache-path name="teilen" path="teilen/" />\n</paths>', 'FileProvider teilen/'));
const updOrdner = join(ordner, 'android', 'app', 'src', 'main', 'java', 'de', 'familyprojekt', 'dateiorganizer'); mkdirSync(updOrdner, { recursive: true });
for (const d of Object.keys(JSON.parse(readFileSync(join(HIER, 'update', 'HERKUNFT.json'), 'utf8')).dateien)) copyFileSync(join(HIER, 'update', d), join(updOrdner, d));
if (!g.includes('androidx.webkit:webkit')) g = einmal(g, /^dependencies \{[ \t]*$/m, `$&\n    implementation "androidx.webkit:webkit:\${rootProject.ext.has('androidxWebkitVersion') ? rootProject.ext.androidxWebkitVersion : '1.12.1'}"`, 'androidx.webkit');
if (schema && !m.includes(`android:scheme="${schema}"`)) m = einmal(m, /^([ \t]*)<\/intent-filter>[ \t]*$/m, `$&\n\n$1<intent-filter>\n$1    <action android:name="android.intent.action.VIEW" />\n$1    <category android:name="android.intent.category.DEFAULT" />\n$1    <category android:name="android.intent.category.BROWSABLE" />\n$1    <data android:scheme="${schema}" android:host="teilen" />\n$1</intent-filter>`, 'Schema für geteilte Rezepte');
if (!m.includes('android.intent.action.SEND')) m = einmal(m, /^([ \t]*)<\/activity>[ \t]*$/m, ['VIEW', 'SEND'].map((a) => `$1    <intent-filter>\n$1        <action android:name="android.intent.action.${a}" />\n$1        <category android:name="android.intent.category.DEFAULT" />\n$1        <data android:mimeType="application/json" />\n$1    </intent-filter>\n`).join('') + '$&', 'Öffnen mit / Teilen (application/json)');
/* Bons (Klaus 07.12.2026, „Quanto costa?“): PDF und Text vom Scanner über „Öffnen mit“ und „Teilen“ (eigene Prüfung, damit ein schon
   nachgebessertes Projekt die neuen Filter auch bekommt). */
if (!m.includes('android:mimeType="application/pdf"')) m = einmal(m, /^([ \t]*)<\/activity>[ \t]*$/m, ['VIEW', 'SEND'].map((a) => `$1    <intent-filter>\n$1        <action android:name="android.intent.action.${a}" />\n$1        <category android:name="android.intent.category.DEFAULT" />\n$1        <data android:mimeType="application/pdf" />\n$1        <data android:mimeType="text/plain" />\n$1    </intent-filter>\n`).join('') + '$&', 'Öffnen mit / Teilen (Bons: application/pdf, text/plain)');
if (!m.includes('android.speech.RecognitionService')) m = einmal(m, /^([ \t]*)<\/manifest>[ \t]*$/m, '    <queries>\n        <intent>\n            <action android:name="android.speech.RecognitionService" />\n        </intent>\n    </queries>\n$&', 'Spracheingabe (queries RecognitionService)');
for (const app of ['de.familyprojekt.privateakte', 'de.familyprojekt.familienakte']) if (!m.includes(`android:name="${app}"`)) m = einmal(m, /^([ \t]*)<\/manifest>[ \t]*$/m, `    <queries>\n        <package android:name="${app}" />\n    </queries>\n$&`, 'Portemonnaie (queries ' + app + ')');
if (!m.includes('android.intent.category.LAUNCHER" /></intent>')) m = einmal(m, /^([ \t]*)<\/manifest>[ \t]*$/m, '    <queries>\n        <intent><action android:name="android.intent.action.MAIN" /><category android:name="android.intent.category.LAUNCHER" /></intent>\n    </queries>\n$&', 'Laden-App (queries startbare Apps)');
if (!m.includes('android.permission.SYSTEM_ALERT_WINDOW')) m = einmal(m, /^([ \t]*)<uses-permission android:name="android\.permission\.INTERNET" \/>[ \t]*$/m, '$&' + ['SYSTEM_ALERT_WINDOW', 'FOREGROUND_SERVICE', 'FOREGROUND_SERVICE_MICROPHONE'].map((r) => `\n$1<uses-permission android:name="android.permission.${r}" />`).join(''), 'Laden-App-Erlaubnisse');
if (!m.includes('LadenAppPlugin$Dienst')) m = einmal(m, /^([ \t]*)<\/application>[ \t]*$/m, (_, e) => `${e}    <service android:name=".LadenAppPlugin$Dienst" android:exported="false" android:foregroundServiceType="microphone" />\n${_}`, 'Laden-App-Dienst');
if (!m.includes('".HandyFach"')) m = einmal(m, /^([ \t]*)<\/application>[ \t]*$/m, (_, e) => `${e}    <provider android:name=".HandyFach" android:authorities="${cap.appId}.handyfach" android:exported="true" />\n${_}`, 'Handy-Briefkasten');
if (!m.includes('android.permission.POST_NOTIFICATIONS')) m = einmal(m, /^([ \t]*)<uses-permission android:name="android\.permission\.INTERNET" \/>[ \t]*$/m, '$&\n$1<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />\n$1<uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />', 'Kochuhr-Erlaubnisse');
if (!m.includes('android.permission.USE_FULL_SCREEN_INTENT')) m = einmal(m, /^([ \t]*)<uses-permission android:name="android\.permission\.SCHEDULE_EXACT_ALARM" \/>[ \t]*$/m, '$&\n$1<uses-permission android:name="android.permission.USE_FULL_SCREEN_INTENT" />', 'Kochuhr über dem Sperrbildschirm');
if (!m.includes('KochuhrPlugin$Wecker')) m = einmal(m, /^([ \t]*)<\/application>[ \t]*$/m, (_, e) => `${e}    <receiver android:name=".KochuhrPlugin$Wecker" android:exported="false" />\n${_}`, 'Kochuhr-Empfänger');
writeFileSync(gradle, g); writeFileSync(manifest, m);
writeFileSync(join(javaOrdner, 'AppDateiPlugin.java'), readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'AppDateiPlugin.java.vorlage'), 'utf8').replaceAll('{appId}', cap.appId));
writeFileSync(join(javaOrdner, 'DruckenPlugin.java'), readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'DruckenPlugin.java.vorlage'), 'utf8').replaceAll('{appId}', cap.appId));
writeFileSync(join(javaOrdner, 'TresorOrdnerPlugin.java'), readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'TresorOrdnerPlugin.java.vorlage'), 'utf8').replaceAll('{appId}', cap.appId));
writeFileSync(join(javaOrdner, 'KochuhrPlugin.java'), readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'KochuhrPlugin.java.vorlage'), 'utf8').replaceAll('{appId}', cap.appId));
writeFileSync(join(javaOrdner, 'SprachePlugin.java'), readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'SprachePlugin.java.vorlage'), 'utf8').replaceAll('{appId}', cap.appId));
writeFileSync(join(javaOrdner, 'PortemonnaiePlugin.java'), readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'PortemonnaiePlugin.java.vorlage'), 'utf8').replaceAll('{appId}', cap.appId));
for (const d of ['HandyLager', 'HandyFach']) writeFileSync(join(javaOrdner, d + '.java'), readFileSync(join(dirname(fileURLToPath(import.meta.url)), d + '.java.vorlage'), 'utf8').replaceAll('{appId}', cap.appId));
writeFileSync(join(javaOrdner, 'ProspektPlugin.java'), readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'ProspektPlugin.java.vorlage'), 'utf8').replaceAll('{appId}', cap.appId));
writeFileSync(join(javaOrdner, 'LadenAppPlugin.java'), readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'LadenAppPlugin.java.vorlage'), 'utf8').replaceAll('{appId}', cap.appId));
writeFileSync(join(javaOrdner, 'ModellAblagePlugin.java'), readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'ModellAblagePlugin.java.vorlage'), 'utf8').replaceAll('{appId}', cap.appId));
writeFileSync(join(javaOrdner, 'KameraReste.java'), readFileSync(join(HIER, 'KameraReste.java.vorlage'), 'utf8').replaceAll('{appId}', cap.appId));
writeFileSync(aktivitaet, `package ${cap.appId};

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(VollbildPlugin.class);
        registerPlugin(ModellAblagePlugin.class);
        registerPlugin(AppDateiPlugin.class);
        registerPlugin(TresorOrdnerPlugin.class);
        registerPlugin(DruckenPlugin.class);
        registerPlugin(SprachePlugin.class);
        registerPlugin(KochuhrPlugin.class);
        registerPlugin(PortemonnaiePlugin.class);
        registerPlugin(ProspektPlugin.class);
        registerPlugin(LadenAppPlugin.class);
        registerPlugin(de.familyprojekt.dateiorganizer.DoUpdatesPlugin.class);
        super.onCreate(savedInstanceState);
        KameraReste.raeumen(getApplicationContext());
    }
}
`);
writeFileSync(join(javaOrdner, 'VollbildPlugin.java'), `package ${cap.appId};

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

// Echtes Vollbild: blendet die Leisten des Systems aus (Wischen vom Rand holt sie kurz zurück) und wieder ein.
@CapacitorPlugin(name = "AppVollbild")
public class VollbildPlugin extends Plugin {
    private boolean an = false;

    @PluginMethod
    public void setzen(PluginCall call) {
        boolean wunsch = Boolean.TRUE.equals(call.getBoolean("an", false));
        getActivity().runOnUiThread(() -> { an = wunsch; anwenden(); call.resolve(); });
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        if (an) getActivity().runOnUiThread(this::anwenden);
    }

    private void anwenden() {
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getActivity().getWindow(), getActivity().getWindow().getDecorView());
        if (an) {
            c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            c.hide(WindowInsetsCompat.Type.systemBars());
        } else {
            c.show(WindowInsetsCompat.Type.systemBars());
        }
    }
}
`);
console.log(`✓ nachgebessert: ${cap.appId} · versionName ${fassung} · versionCode ${nummer} · Sicherung durch Android ${sicherung} · Vollbild-Plugin · Mikrofon-Erlaubnis · Modell-Ablage · Dateien (AppDatei) · Tresor-Ordner · Drucken · Spracheingabe · Kochuhr · Portemonnaie · Prospekt · Laden-App · Update ${ziel.app}${schema ? ` · Schema ${schema}://teilen` : ''}${ziel.schluessel ? '' : ' (ohne Schlüssel: nicht eingerichtet)'}`);
