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
// Jede Stelle muss GENAU EINMAL treffen, sonst Abbruch ohne Änderung (die Vorlage von Capacitor hat sich dann geändert).
//
//   Für ein Release setzt --fassung X.Y.Z den versionName (aus paket/release-fassung.mjs; sonst gilt die Fassung der App).
//
//   node paket/android/nachbessern.mjs --ordner paket/aus/<ausgabe>-android [--nummer 1] [--fassung X.Y.Z] [--android-sicherung aus|an]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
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
if (!g.includes('androidx.webkit:webkit')) g = einmal(g, /^dependencies \{[ \t]*$/m, `$&\n    implementation "androidx.webkit:webkit:\${rootProject.ext.has('androidxWebkitVersion') ? rootProject.ext.androidxWebkitVersion : '1.12.1'}"`, 'androidx.webkit');
writeFileSync(gradle, g); writeFileSync(manifest, m);
writeFileSync(join(javaOrdner, 'ModellAblagePlugin.java'), readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'ModellAblagePlugin.java.vorlage'), 'utf8').replaceAll('{appId}', cap.appId));
writeFileSync(aktivitaet, `package ${cap.appId};

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(VollbildPlugin.class);
        registerPlugin(ModellAblagePlugin.class);
        super.onCreate(savedInstanceState);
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
console.log(`✓ nachgebessert: ${cap.appId} · versionName ${fassung} · versionCode ${nummer} · Sicherung durch Android ${sicherung} · Vollbild-Plugin · Mikrofon-Erlaubnis · Modell-Ablage`);
