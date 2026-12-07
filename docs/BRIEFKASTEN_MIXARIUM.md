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

## Runde V · 07.12.2026 · PWA 0.25.0, Kern unverändert 0.40.0 (Schritt 3.3: Erste Schritte und „Rezepte holen“)

- **Klaus:** „Wenn die App installiert wurde, egal wie, soll oben erst einmal eine Leiste entstehen. Wie möchtest du Rezepte haben? …
  vorgekaut mit Button … Wenn man keine Rezepte haben will, dann kann man das auch wegklicken … aus den Einstellungen … für Spätentschlossene.“
- **Leiste „Erste Schritte“** (`ersteHtml`, `#erste`, Buttons `.erste-k`) oben auf dem Start, unter der Suche:
  - mit Beispielen: Geschenk behalten · Mehr Rezepte holen · Sicherung einlesen · Leer anfangen;
  - ohne Beispiele: Geschenkbuch · Mehr Rezepte holen · Sicherung einlesen · Selbst anfangen.
  - × blendet aus (`E.erste = 'weg'`). Einstellungen → **Rezepte holen** (früher „Beispiele“) → „Erste Schritte zeigen“ holt sie zurück.
  - Ohne Wahl steht sie, solange es keine eigenen Rezepte gibt; „behalten“ oder eine Sicherung lassen sie von selbst verschwinden.
- **„🎁 Rezepte holen“** (`paketeFenster`): alle Pakete des Katalogs für diese Ausgabe (`fuer` oder `beispiele`), auch Food-Zine.
  Mit Prüfsumme (`paketLaden`).
- **Katalog von der öffentlichen Adresse:** In APK und Windows holt die App `KATALOG.json` zuerst von `new URL('../beispiele/', teilen.webAdresse)`,
  ohne Netz aus dem Paket. Ein Paket, das nach dem Bau dazukommt (Klaus: künftig Torten, Sushi …), erscheint ohne neue App.
- **Fürs Mixarium:** dasselbe, angepasst. Dort gibt es kein „Beispiele übernehmen“, und das Geschenk sind die 13 Getränke & Fingerfood mit Bildern.
- Proben: `tests/smoke_neu_erste.mjs` 20 grün (APK nachgestellt, mit Paket nach dem Bau und kaputter Prüfsumme). Gegenprobe von Hand:
  5 Sabotagen, 4 rot. ⚠ „× speichert nicht selbst“ bleibt grün, weil die App beim Start ohnehin bald speichert (benannte Grenze).
  `smoke_neu` und `smoke_neu_sprache` erwarten den neuen Gruppennamen. ⚠ Am Gerät nicht gemessen.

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
