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

## Runde U · 07.12.2026 · Kern 0.40.0, PWA 0.24.1 (Dateien in der Windows-Fassung)

- **Klaus:** „machst du bitte die Windows-Version noch.“ Gemeint: dasselbe wie Runde T, für die Windows-Hülle.
- **Befund:** In der Hülle öffnete ein Download „Speichern unter“, die App meldete aber sofort „gespeichert“, auch nach „Abbrechen“.
  Eine .json ließ sich nicht mit der App öffnen. Teilen gibt es in Electron nicht (`navigator.share` fehlt); die Zeile bleibt dort verborgen.
- **`paket/windows/haupt.cjs` und `pfad.cjs`** (bitte beide byte-gleich übernehmen):
  - `will-download`: „Speichern unter“ beginnt im Dokumente-Ordner; nach dem Ende meldet die Hülle der Seite das Ergebnis
    (Ereignis `appdateigespeichert`: gespeichert mit Pfad, abgebrochen oder Fehler).
  - „Öffnen mit“: eine .json auf der Befehlszeile (beim Start und an ein schon offenes Fenster über `second-instance`) liegt einmal unter
    `app://paket/_eingang`; das Ereignis `appdateieingang` sagt es der Seite. `app://paket/_huelle` sagt, dass die Hülle das kann.
  - Die Seite bekommt weiterhin keine Brücke: kein preload, kein ipc.
- **`paket/windows/builder.vorlage.json`:** `fileAssociations` für .json (der Installer meldet die App bei Windows an). Bitte übernehmen.
- **Kern 0.40.0, `dateiausgabe.mjs`:** erkennt die Hülle (`app://paket/`), fragt `/_huelle` einmal, wartet beim Speichern auf die Meldung;
  `dateiEingangHoeren` holt auch in der Hülle. Eine ältere Hülle ohne `/_huelle` geht den Browser-Weg. In der App ist nichts zu ändern,
  wenn `dateiGeben` und `dateiEingangHoeren` schon eingebaut sind (Runde T).
- Proben: `test/kern-dateiausgabe.test.js` (8), `test/paket-windows-dateien.test.js` (4), `tests/smoke_windows_datei.mjs`
  (echte Hülle in Electron 45 unter Linux, 12 grün; braucht `ELECTRON=<pfad>`, unter `xvfb-run`).
  Gegenprobe (Wegwerf-Kopie, echte Hülle): 5 Sabotagen, alle rot (Ergebnis nicht gemeldet, ältere Hülle, Start-Datei, zweite Datei, Kern wartet nicht).
- ⚠ Unter Windows nicht gemessen. Der Dialog selbst ist in der Probe ersetzt. Erst ein neu gebauter Installer kennt die Dateizuordnung.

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
