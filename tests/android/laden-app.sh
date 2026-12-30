#!/usr/bin/env bash
# Sprechleiste über einer fremden App, gemessen im Emulator (Klaus 30.12.2026). Aufruf aus paket-bauen.yml (probe = ja). Die „Laden-App“ ist die Uhr von Android, die „Bezahlseite“ sind die Einstellungen (sie verbieten fremde Leisten). Kein echtes Gerät, keine echte Laden-App.
set -uo pipefail
raus=probe-bilder; mkdir -p "$raus"; apk=$(ls paket/aus/*-android/android/app/build/outputs/apk/debug/*.apk | head -1)
for i in 1 2 3; do timeout 300 adb install -r -t -g "$apk" && break; sleep 10; done
app=$(sed -n 's/.*"appId": *"\([^"]*\)".*/\1/p' paket/aus/*-android/capacitor.config.json | head -1); echo "App: $app"
# „Pixel Launcher isn't responding“ lag am 30.12.2026 über allem und fing jeden Tipp ab: der Baurechner ist langsam, nicht die App. Fensterlos melden; ist die eigene App hängen geblieben, sagt es unten der Test.
adb shell settings put global hide_error_dialogs 1; adb shell settings put secure immersive_mode_confirmations confirmed; adb shell input keyevent 82
adb shell am start -W -n "$app/.MainActivity" | tail -2; sleep 20
pid=$(adb shell pidof "$app" | tr -d '\r'); adb forward tcp:9333 "localabstract:webview_devtools_remote_$pid"
adb logcat -c; APP="$app" node tests/android/laden-app.mjs; r=$?
# Bilder zusätzlich im Protokoll: das Artefakt ist nicht überall abrufbar
for b in 1-leiste 3-antwort 4-klein; do [ -f "$raus/$b.png" ] && base64 -w 3000 "$raus/$b.png" | sed "s/^/BILD $b /"; done
if adb logcat -d -v brief ActivityManager:E '*:S' | grep "ANR in $app"; then echo 'ROT  · die eigene App hat nicht geantwortet'; r=1; fi
[ $r = 0 ] || { adb logcat -d -v brief AndroidRuntime:E ActivityManager:W '*:S' | tail -40; }
exit $r
