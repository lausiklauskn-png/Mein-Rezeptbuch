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

## Runde AG · 08.12.2026 · Kern 0.48.0, PWA 0.33.0 (Paket H: Buch umbenennen, Teilen in der APK)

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

## Runde AF · 08.12.2026 · Kern 0.47.0, PWA 0.32.0 (Paket F: Seitenaufteilung beim Drucken)

- **Gelesen:** eure Runden 24 und 23 (Kosten, Bibliothek). Nichts davon betrifft den Druck.
- **Klaus (08.12., APK 0.31.0 und Mixarium 10.0.75 am Tab S6):** Einzelrezept „Hühnerfrikassee“ = Seite 1 mit nur Schritt 1 unten, Seite 2 der Rest;
  im Buch Restseiten mit 1–4 Schritten, „Zubereitung“ abgetrennt oben auf einer Folgeseite. *„Das Mixarium macht dasselbe.“* Seine Regel: passt ein Rezept
  auf eine Seite, steht es auf einer, notfalls etwas kleiner; braucht es zwei, Bild und Zutaten auf Seite 1, die Zubereitung geschlossen auf Seite 2.
- **Kern (bitte per Pin übernehmen), `ausgabe/druck.mjs`:** jedes Rezeptblatt steht in `<article class="rezept">`, die Zubereitung in
  `<div class="zubereitung">` und hält zusammen; die Zutatentabelle hält nur noch Zeile für Zeile (vorher als Ganzes: der Name stand allein auf einer Seite).
  Neu `druckSetzen(html)`: misst VOR dem Druck in einem unsichtbaren Rahmen (17 cm breit) und setzt `eng1`–`eng3` (zoom .94/.88/.82), wenn ein Rezept
  erst etwas kleiner auf eine Seite passt (oder bei zwei Seiten Seite 1 bzw. 2), und `lang`, wenn die Zubereitung selbst länger als eine Seite ist.
  `drucke()` ruft es selbst auf – auch auf dem Weg ins Android-Plugin. **In der App ist nichts zu tun.**
- Proben: `tests/smoke_druck_seiten.mjs` (echtes PDF aus Chromium, pdftotext; 17 grün, auf main 8 ROT), Gegenprobe `tests/gegenprobe_druck_seiten.mjs`
  (8 Fälle). Euer Gegenstück: `tests/smoke_neu_druck_seiten.mjs` (Start-Getränke, ein knapp zu langes Getränk, Getränkebuch).
- ⚠ Am Gerät nicht gemessen: die Android-WebView druckt mit eigenem Rand; ein Rezept, das dort doch nicht passt, fällt auf die Zwei-Seiten-Regel zurück.
