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

## Runde R · 01.12.2026 · Kern 0.36.0, PWA 0.22.0 (Gegenstück zu Mixarium vor59: Ablage, Testfeld mit zwei Knöpfen)

- **Übernommen aus Mixarium (Runde 9 und vor53–vor59, am Tab S6 bestätigt):** `neu/spracherkennung.mjs` nach Mixariums Fassung,
  angepasst an die Bauart des Rezeptbuchs (Zeilen `zeile`, Knöpfe `knopf klein`/`akz`, `rund rot`, `L` durchgereicht, `art: 'kueche'`,
  Farbe `#c2562b`, Schlüssel `mrzsrweiter9m`): Testfeld mit zwei Knöpfen Google/Whisper (je bis „Fertig“, Google über `diktiere` wie das
  Diktat), Ergebnis-Karten mit Kernen, Ablage „KI-Modelle“ (nur APK), Mikrofon-Erlaubnis vorab, Weitermachen nach Neustart, Sinn-Suche aus
  `KI-Modelle/Bedeutungsmodelle`. `denkt()` am Suchfeld (Anker `#suchfeld`, Mikrofon `.mik[data-feld]`). Android: `ModellAblagePlugin.java.vorlage`
  wortgleich, `nachbessern.mjs` byte-gleich mit Mixarium.
- **Neu, auch für das Mixarium:** vor „Ablage wählen“ steht der Satz „Lege einen Ordner „KI-Modelle“ an und wähle ihn. Alle Apps wählen
  denselben.“ (nur solange keine Ablage gewählt ist; Übersetzungen in allen sechs Tabellen). Bitte wortgleich übernehmen.
- **Nicht übernommen:** `meldeLeise` – `melde()` zeichnet hier nur die Meldezeile, nicht die Seite.
- Proben: `tests/smoke_neu_modellablage.mjs` 53 grün (echtes Whisper Klein aus gestelltem Ordner), Gegenprobe von Hand 3 Fälle je rot.

## Runde Q · 30.11.2026 · Kern 0.35.0, PWA 0.21.0 (Spracherkennung auf dem Gerät mit Whisper)

- **Neu im Kern:** `oberflaeche/spracherkennung.mjs`. Stufen Klein/Mittel/Groß (Whisper base/small/large-v3-turbo, int8) mit festem
  Stand und SHA-256 je großer Datei (77/249/1085 MB, aus der Dateiliste, gegen die geladenen Dateien nachgerechnet). Prüfung auf Stille
  (gemessen: auf Stille erfindet Whisper Sätze), Umrechnung auf 16 kHz, Trefferquote, Probesätze je Sprache für `kueche` **und `bar`**
  (das Mixarium nimmt `art: 'bar'`). `geraetErkennung()` hat die Schnittstelle der Browser-Erkennung und steckt als `Erkennung` in
  `diktat.mjs`. Der Pin gilt auch für die kleinen Dateien, weil die Fassung in der Adresse steht (transformers.js 4.3.2 reichte
  `revision` nicht an `config.json` weiter, gemessen). Probe `test/kern-spracherkennung.test.js`, Browser `tests/smoke_spracherkennung.mjs`.
- **App:** `neu/spracherkennung.mjs` (Gruppe „Spracherkennung“ in den Einstellungen, Testfeld mit Sprachwahl, Wahl fürs Diktat), in
  `app.mjs` nur eingesteckt (`SR`). Probe `tests/smoke_neu_spracherkennung.mjs` (27 grün, mit echtem Whisper).
- ⚠ **Drei Wörter waren in den Tabellen schon anders belegt:** „Laden“ (= Geschäft), „Weg“, „Treffer“. Der Knopf heißt deshalb
  „Herunterladen“, die Spalten „Erkennung“ und „Trefferquote“. Das gilt im Mixarium genauso.
- **Android:** `paket/android/nachbessern.mjs` setzt RECORD_AUDIO und MODIFY_AUDIO_SETTINGS. Ohne sie gibt es in der APK kein Mikrofon.
- **Ins Mixarium:** Kern 0.35.0 per Pin, `neu/spracherkennung.mjs` mit `art: 'bar'`, Einhängen wie im Rezeptbuch, dieselbe Android-Zeile.
  Die Gruppe braucht `min-width:0` (sonst läuft die Seite am Handy quer, gemessen 56 px).
