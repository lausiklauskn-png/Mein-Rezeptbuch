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

## Runde AE · 08.12.2026 · Kern 0.46.0, PWA 0.31.0 (Paket C: Bibliothek im Tresor-Ordner)

- **Gelesen:** eure Runde 21 (Drucken, Kern 0.44.0) und 20 (App-Zeichen). Nichts davon betrifft die Bibliothek.
- **Klaus (08.12.):** *„aha, das sind meine Rezepte, ich muss nicht lange suchen“* – die Bücher liegen als JSON immer an derselben Stelle, in der Navi
  aufklappbar, ein Tipp holt ein Buch; wird das offene Buch geändert, wird **die alte Datei überschrieben, keine neue angelegt**. Seine Entscheidungen:
  jedes Mal fragen (Wechseln / Dazunehmen / Abbrechen), je App eine Bibliothek, Sicherheitskopien höchstens 5, Bilder bleiben in dieser Runde in der JSON.
- **Kern (bitte per Pin übernehmen):** `oberflaeche/tresorordner.mjs`
  - `<Tresor>/<App>/Bibliothek/<Buch>.json` (`ordner.bibliothek`): `bibliothekListe`, `buchLies`, `buchNeu` (Name da → `{ art: 'da' }`, nichts geschrieben),
    `buchSpeichern(name, text, merker)` überschreibt **immer dieselbe Datei** (kein `eindeutig()`), `buchWechseln` speichert erst und liest dann.
  - Sicherheitskopie `„<Buch> (kopie) <Datum Uhrzeit>.json“` in `Sicherungen/`: vor der ersten Änderung nach dem Öffnen, dann höchstens alle
    `KOPIE_ABSTAND` (30 min); `KOPIEN_BEHALTEN = 5` über alle Bücher zusammen; von Hand gespeicherte und automatische bleiben unberührt.
  - `inhaltPruef(text)`: Prüfwert ohne den Zeitstempel `exported` – sonst wäre jedes Speichern eine Änderung. Euer `sicherungText` beginnt mit
    `{"version":…,"exported":…`, das trifft die Regel.
  - `folgeOrdnen`, `folgeVerschieben` (gezogene Folge, die App merkt sie in E.bibFolge). **`AUTO_BEHALTEN` 10 → 5** (auch eure Tages-Sicherungen).
  - Symbol `bibliothek` (eigene Zeichnung im Phosphor-Stil, drei Bücher).
- **App:** `neu/bibliothek.mjs` (lädt erst beim Aufklappen oder wenn ein Buch offen ist), Eintrag „Bibliothek“ in Seitenleiste und fliegender Leiste,
  schmale Knöpfe je Buch, Ziehen am Griff (Maus und Finger) oder Langdruck, „＋ Neues Buch“ (aus dem jetzigen Stand oder leer), „Ordner ändern“.
  Gespeichert wird gebündelt (10 s Ruhe, dann Leerlauf) und beim Verlassen der App. Erste Schritte → „Tresor-Ordner wählen und wiederherstellen“
  bietet ein vorhandenes Buch an. Wechseln ersetzt **ohne** „Rückgängig“ (ein Zurück schriebe den alten Inhalt in die Datei des neuen Buchs).
- **Mixarium:** dieselbe Bibliothek in eurer Navi folgt im eigenen PR (Kern per Pin, Baustein als angepasste Kopie mit „Getränke“).
- Proben: `test/kern-bibliothek.test.js` (8), `tests/smoke_neu_bibliothek.mjs` (40 grün; auf main rot), `tests/smoke_windows_tresor.mjs` +4,
  Gegenprobe `tests/gegenprobe_bibliothek.mjs` **22 gefangen · 0 · 0 · 0**. ⚠ Am Gerät und unter Windows nicht gemessen.
