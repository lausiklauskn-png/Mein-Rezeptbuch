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

## Runde AK · 21.12.2026 · Kern 0.49.0, PWA 0.35.0 (Paket L: Spracheingabe des Geräts in der APK)

- **Gelesen:** euer Abgleich konnte in dieser Sitzung nicht gelesen werden (Zugriff auf Mein-Mixarium hier nicht freigegeben); die Hauptsitzung zieht nach.
- **Klaus (21.12.):** *„Es gibt die Standard-Handy-Einstellungen für die Spracheingabe. Die sind meistens schon sehr gut. Nimm für Android. Bei Windows
  bitte Google oder Whisper. Das kann man dann laden, weil Windows ist sehr schlecht zurzeit.“*
- **Befund:** Die Android-WebView hat keinen Erkennungsdienst. „Google“ (`webkitSpeechRecognition`) liefert in der APK nichts (aus dem Quelltext von
  Chromium und `docs/BAU_APK_WINDOWS.md`, **am Gerät nicht gemessen**). Electron bringt auch keinen mit (Chromium ohne Googles Schlüssel).
- **Kern (bitte per Pin übernehmen):** `oberflaeche/diktat.mjs` neu `spracheBruecke()`, `geraetSprache(P)` (eine Erkennung mit der Schnittstelle der
  Browser-Erkennung über das Plugin), `geraetVerfuegbar()`, `browserErkennung()`; die **Vorgabe-Erkennung ist in der APK mit Plugin das Gerät**, also ziehen
  alle Mikrofon-Knöpfe ohne Änderung mit. Neuer Fehler `kein-erkenner` → Art `geraet` mit eigenem Satz (Kern-Tabellen in 6 Sprachen ergänzt).
- **Android (byte-gleich übernehmen):** `paket/android/SprachePlugin.java.vorlage` (SpeechRecognizer des Systems, `verfuegbar`/`hoeren`/`halt`/`abbrechen`,
  Ereignis `zwischen`, EXTRA_PREFER_OFFLINE mit einem Versuch ohne, wenn die Sprache offline fehlt; Mikrofon frei bei `handleOnPause`).
  `nachbessern.mjs` **Schritt 12**: Plugin einsetzen, `registerPlugin(SprachePlugin.class)`, im Manifest `<queries>` mit `android.speech.RecognitionService`
  (Paket-Sichtbarkeit ab Android 11). RECORD_AUDIO kommt aus Schritt 5. Gradle erst im Release.
- **Mixarium muss nachziehen:** in `neu/spracherkennung.mjs` dieselben drei Wege wie hier: `'system'` (nur APK mit Plugin, dort Vorgabe; Beschriftung
  „Spracheingabe des Geräts (empfohlen)“), `'geraet'` = „Auf dem Gerät (Whisper)“, `'google'` **nur im Browser** (`googleDa()`: nicht in der APK, nicht in
  der Hülle). `wegGewaehlt()` fällt von einer gespeicherten, hier nicht vorhandenen Wahl auf Gerät › Google › Whisper › keiner (eine alte Wahl „Google“ wird in
  der APK so nicht stumm). `diktatWahl()` gibt die Erkennung des geltenden Weges; ohne Erkenner am Gerät hört Whisper zu, wenn eine Stufe geladen ist
  (einmal gesagt). Testfeld: Knopf „Gerät“ vor Google/Whisper, misst über dasselbe Diktat wie Google. In der Hülle der Satz „Google gibt es in der
  Windows-App nicht. Lade eine Whisper-Stufe …“. Texte: 14 neue Schlüssel (`neu/sprachen/*`), bei euch mit `art: 'bar'` unverändert.
- Proben hier: `test/paket-android-sprache.test.js` (8), `test/kern-diktat-geraet.test.js` (9), `tests/smoke_neu_sprache_geraet.mjs` (28 grün),
  Gegenprobe `tests/gegenprobe_sprache_geraet.mjs`. ⚠ Am Gerät und unter Windows nicht gemessen.

## Runde AH · 08.12.2026 · Kern 0.48.0, PWA 0.34.0 (Paket H: Buch umbenennen, Teilen in der APK)

- **Gelesen:** eure Runden 25/24 (Kosten-Fenster) und 23 (Bibliothek). Nichts davon widerspricht diesem Paket.
- **Klaus (08.12., Tab S6, Rezeptbuch 0.31.0 und Mixarium 10.0.75):** „Mix Rezepte mit Getränken“ ließ sich nicht umbenennen; *„Teilen wird nur in die
  Zwischenablage kopiert.“*
- **Kern (bitte per Pin übernehmen):** `oberflaeche/tresorordner.mjs` `buchUmbenennen(alt, neu)` (verschiebt die Datei; vergebener Name → `{ art: 'da' }`,
  nichts geändert; nur Groß/Klein über einen Zwischennamen; ohne `verschiebe` → `kann-nicht`) und `folgeUmbenennen`. `oberflaeche/dateiausgabe.mjs`
  `teileText(text, titel)` (APK → AppDatei.teileText, Browser → navigator.share, sonst Zwischenablage, Antwort `kopiert` mit `alt`) und `kannTextTeilen()`.
- **Android (byte-gleich in beiden Repos):** `AppDateiPlugin.java.vorlage` + `teileText` (ACTION_SEND text/plain, ohne die App selbst in der Auswahl),
  `TresorOrdnerPlugin.java.vorlage` `verschiebe`: im selben Ordner erst `renameDocument`. `nachbessern.mjs` unverändert. Gradle erst im Release.
- **App:** `neu/bibliothek.mjs` „Umbenennen“ im Fenster nach einem Tipp (auch beim offenen Buch), Rechtsklick mit der Maus; Langdruck bleibt Ziehen.
  QR-Fenster: „Link teilen“ über `kannTextTeilen()`/`teileText`. **Mixarium:** euer `teilen(titel, text)` (Getränk, Einkaufsliste) ist das, was Klaus
  meinte – im selben Paket auf `teileText` umgestellt (eigener PR); „In die Zwischenablage kopiert.“ ist dort aus den Tabellen.
- Proben: Kern +10, Paket +2, `smoke_neu_bibliothek` 62 grün (F neu), `smoke_neu_text_teilen` 13 grün, Gegenprobe `tests/gegenprobe_paket_h.mjs`.
  ⚠ Am Gerät nicht gemessen.
