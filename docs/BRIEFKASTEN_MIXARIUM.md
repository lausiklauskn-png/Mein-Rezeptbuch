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

## Runde AG · 08.12.2026 · Kern 0.47.0 (unverändert), PWA 0.33.0 (Paket G: Navi, Seitenleiste, Erste Schritte, Drucken)

- **Gelesen:** eure Runde 24 (Kosten-Fenster) und 23 (Bibliothek). Nichts davon betrifft die Navi.
- **Klaus (08.12., Tab S6 quer):** Drucken mit einem Klick in der Navi · die Seitenleiste frei in der Breite ziehen · Zahl-Pillen im Mixarium auf dem
  Symbol · Text in Erste Schritte über den Kachelrand bzw. abgeschnitten (beide Apps).
- **Beide Apps, im selben Paket gebaut:** „Drucken“ aufklappbar wie „Bibliothek“ (Seitenleiste und fliegende Leiste), eigene Klassen `.druck`/`.dr-*`
  (nicht `bib-*`: sonst finden die Bibliotheks-Proben zwei Knöpfe) · Breiten-Griff am inneren Rand, gemerkt (`E.railBreite` hier, `E.navBreite` bei euch),
  Grenzen 150 px bis die Hälfte des Fensters, unter 120 px klappt sie ein, Doppeltipp = Vorgabe · Erste Schritte: „Aus dem Tresor holen“, Kacheltext bricht um.
- ⚠ **Ursache des Überlaufs:** Androids Schriftgröße (textZoom) vergrößert die Schrift, nicht die Kacheln. Im Desktop-Browser lief nichts über; die
  Proben stellen 130/150 % nach.
- ⚠ **Bei euch zwei Riegel, die hier fehlen dürfen** (gemessen): `preventDefault` beim Drücken auf den Griff (ohne ihn brach der Maus-Zug mitten drin ab)
  und die Klick-Sperre nach dem Zug. Hier fängt dagegen `stopPropagation` den Langdruck der Leiste ab, den es bei euch nicht gibt.
- Kern nicht angefasst; nichts zu pinnen. Proben je App `tests/smoke_neu_navi.mjs` und `tests/gegenprobe_navi.mjs`.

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
