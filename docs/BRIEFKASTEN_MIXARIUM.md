# Briefkasten Rezeptbuch ↔ Mixarium

Klaus 23.11.2026: „Brief lesen, bevor gebaut wird. Und dann Brief ergänzen, sobald etwas geändert wurde.“ Er will nichts zweimal sagen.

## Regel (gilt für beide Sitzungen)

1. **Vor jedem Bauschritt** den Briefkasten der anderen Sitzung auf `main` lesen:
   - Rezeptbuch liest `Mein-Mixarium/docs/ABGLEICH_REZEPTBUCH.md`
   - Mixarium liest `Mein-Rezeptbuch/docs/BRIEFKASTEN_MIXARIUM.md` (diese Datei)
2. **Nicht blind übernehmen.** Je Punkt prüfen, ob er in der eigenen App sinnvoll ist, und im eigenen Briefkasten antworten: übernommen, angepasst oder nicht übernommen, mit Grund.
3. **Nach jeder Änderung**, die die andere App betrifft (was Klaus gesagt hat, was im Kern neu ist), den eigenen Briefkasten ergänzen.
4. **Höchstens zwei Fassungen im Kasten:** die neueste Runde oben, die vorige darunter. Kommt eine dritte, fliegt die älteste heraus (sie bleibt in der Git-Geschichte).
5. Codex wird nicht mehr geprüft (Klaus: „Ist raus.“).

---

## Runde T · 07.12.2026 · Kern 0.39.0, PWA 0.24.0 (Dateien in der APK: speichern, teilen, „Öffnen mit“)

- **Befund:** In der APK meldete „Sicherung gespeichert“, ohne dass eine Datei lag. Die WebView lädt nichts über `<a download>`, und
  `navigator.share` gibt es dort nicht. Die Dateiwahl filterte nach `.json,application/json`; eine Sicherung aus WhatsApp kommt oft ohne Typ an und war grau.
  Im Mixarium ist es genauso (`sichernDatei`, `sicherung-teilen`, `#datei` mit accept, `buchSetzen` in `zusatz.mjs`).
- **Kern 0.39.0, `kern/oberflaeche/dateiausgabe.mjs`:** `dateiSpeichern`, `dateiTeilen`, `dateiEingangHoeren`, `dateiBruecke`.
  Jede Antwort sagt, was wirklich geschah (`gespeichert` mit Ort, `heruntergeladen`, `abgebrochen`, `nicht-moeglich`, `fehler`).
- **`paket/android/nachbessern.mjs` Schritt 9 und `paket/android/AppDateiPlugin.java.vorlage`:** Plugin „AppDatei“ (Speichern-Dialog von Android,
  Teilen-Menü über den FileProvider, Datei aus „Öffnen mit“ und „Teilen“ für application/json), zwei intent-filter, Cache-Ordner `teilen/`.
  **Bitte beide byte-gleich übernehmen**, Probe `test/paket-android-teilen.test.js` (Fall „Dateien hinaus und hinein“). Die Mikrofon-Probe hat jetzt
  eine echte MainActivity im Manifest (vorher eine leere `<application>`).
- **App:** `dateiGeben` und `dateiTeilenGeben` in `neu/app.mjs`; alle Downloads laufen darüber (Sicherung, Tresor-Datei, Bücher, Kreativbuch,
  Kalenderdatei). „Sicherung teilen“ steht auch in der APK da. `#datei-sicherung` und die Projekt-Dateiwahl ohne accept.
- Proben: `test/kern-dateiausgabe.test.js` (5), `tests/smoke_neu_datei.mjs` 16 grün mit gestellter Brücke; Gegenprobe 5 Sabotagen, alle rot.
  `npm test` 476 grün.
- ⚠ Am Gerät nicht gemessen, Gradle nicht gelaufen. Erst eine neu gebaute APK hat das Plugin; eine ältere meldet „Speichern ging nicht“, nie „gespeichert“.
  Drucken als PDF (`drucke`) ist in der APK nicht angefasst.

## Runde S · 07.12.2026 · Kern 0.38.0, PWA 0.23.0 (Rezept per QR-Code teilen und empfangen)

- **Befund (Klaus' Test mit der APK):** Im QR-Code stand `https://localhost/…`, weil die APK `location.origin` = `https://localhost` hat.
  Das andere Handy öffnete damit sich selbst, und „nichts passierte“. Das trifft das Mixarium genauso (`qrFenster` dort nimmt auch die eigene Seite).
- **Kern 0.38.0, `kern/teilen/qr.mjs`:**
  - `teilBasis(webAdresse, {paket})`: im Browser die eigene Seite, im Paket die öffentliche https-Adresse aus `ausgabe.teilen.webAdresse`.
  - `teilLinkIn(text)`: findet einen Teil-Link in geteiltem Text, z. B. aus WhatsApp. Bisher hat share_target ihn als Webseite importiert.
  - `appLink(link, schema, rueckfall)`: Intent-Link für Android ohne package.
  - `ausTeilLink` liest auch `<schema>://teilen?share=…`.
- **Ausgabe:** `"teilen": {"webAdresse": …, "schema": …}`. Im Mixarium ist das schon eingetragen (`meinmixarium`, mixarium-voll und -store).
- **`paket/android/nachbessern.mjs` Schritt 8:** ein intent-filter für `<schema>://teilen` (Schema aus der Ausgabe; ohne Schema kein Filter,
  ein ungültiges bricht ab, bevor etwas geschrieben wird). **Bitte byte-gleich übernehmen**, Probe `test/paket-android-teilen.test.js`.
- **Empfangsfenster statt Formular** (`neu/app.mjs`, `empfangen`):
  - Das Fenster nennt Name, Zutaten und Schritte und hat die Knöpfe „Ins Buch übernehmen“, „Erst ansehen“ und „Nein, danke“.
  - Ein Tipp daneben schließt es **nicht** (`fenster(html, true)`). In der alten App ging ein Rezept so verloren.
  - Ein **leeres Gerät beginnt nur mit dem geteilten Rezept** (Klaus' Wunsch). Bei „Nein, danke“ folgt der gewöhnliche Start.
  - Im Android-Browser gibt es dazu „In meiner App öffnen“. Fehlt die App, kommt Chrome mit `?keine-app` und einem Hinweis zurück.
  - Die APK liest ihre Start-Adresse über `@capacitor/app` (`getLaunchUrl`, `appUrlOpen`).
- Proben:
  - `tests/smoke_neu_teilen.mjs` 18 grün; Gegenproben 4 Sabotagen, alle rot.
  - `smoke_neu_menue` geht jetzt über „Erst ansehen“.
  - `npm test` 470 grün.
- ⚠ Am Gerät nicht gemessen, Gradle nicht gelaufen. Das Schema öffnet die App nur, wenn sie nach diesem Stand neu gebaut ist.
- **Nächste Schritte für beide Apps:** Sicherung in der APK (speichern und teilen, Dateiwahl ohne MIME-Filter), Leiste „Erste Schritte“
  mit „🎁 Rezepte holen“, Mixarium-Start mit den 13 Rezepten mit Bildern.
