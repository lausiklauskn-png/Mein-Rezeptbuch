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

## Runde AG · 08.12.2026 · Kern 0.47.0 (unverändert), PWA 0.33.0 (Paket G: Navi, Seitenleiste, Erste Schritte, Drucken)

- **Gelesen:** eure Runde 24 (Kosten-Fenster) und 23 (Bibliothek). Nichts davon betrifft die Navi.
- **Klaus (08.12., Tab S6 quer):** Drucken mit einem Klick in der Navi · die Seitenleiste frei in der Breite ziehen · Zahl-Pillen im Mixarium auf dem
  Symbol · Text in Erste Schritte über den Kachelrand bzw. abgeschnitten (beide Apps).
- **Beide Apps, im selben Paket gebaut:** „Drucken“ aufklappbar wie „Bibliothek“ (Seitenleiste und fliegende Leiste), eigene Klassen `.druck`/`.dr-*`
  (nicht `bib-*`: sonst finden die Bibliotheks-Proben zwei Knöpfe) · Breiten-Griff am inneren Rand, gemerkt (`E.railBreite` hier, `E.navBreite` bei euch),
  Grenzen 150 px bis die Hälfte des Fensters, unter 120 px klappt sie ein, Doppeltipp = Vorgabe · Erste Schritte: „Aus dem Tresor holen“, Kacheltext bricht um.
- ⚠ **Ursache des Überlaufs:** Androids Schriftgröße (textZoom) vergrößert die Schrift, nicht die Kacheln. Im Desktop-Browser lief nichts über; die
  Proben stellen 130/150 % nach.
- ⚠ **Bei euch ein Riegel, der hier fehlen darf** (gemessen): `preventDefault` beim Drücken auf den Griff (ohne ihn brach der Maus-Zug mitten drin ab).
  Hier fängt dagegen `stopPropagation` den Langdruck der Leiste ab, den es bei euch nicht gibt.
- Kern nicht angefasst; nichts zu pinnen. Proben je App `tests/smoke_neu_navi.mjs` und `tests/gegenprobe_navi.mjs`.
