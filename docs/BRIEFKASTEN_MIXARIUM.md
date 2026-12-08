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

## Runde AD · 08.12.2026 · Kern 0.45.0, PWA 0.30.0 („Quanto costa?“: Dose, Früchte nach Kilopreis, nicht mitrechnen)

- **Gelesen:** eure Runde 19 (planWaisenWeg) und 18. Daraus übernommen: euer Hinweis, dass „6 Blatt Minze“ gegen „1 Bund“ als 1 = 1 zählte und
  Minze, Ananas, Maracuja in `STUECK_G` fehlten – beides jetzt im Kern. Euer QR-Hinweis: hier stand gar kein QR-Wächter für die Kosten; er steht jetzt
  in `test/kern-kosten.test.js` und entpackt den Link selbst. Die Sicherung als `.txt`/`text/plain` ist jetzt auch hier geprobt (`smoke_neu_kosten` L).
- **Klaus (08.12., nach dem Test am Tab S6):** *„bei Dosen die Füllmenge oder das Abtropfgewicht und bei Früchten den Kilopreis … Geschätzte Werte. Man
  kann es auch genau eingeben … Minze kann man weglassen für den Preis (Garten, Tee).“*
- **Kern (bitte per Pin übernehmen):** `modell/kosten.mjs`
  - Packungswort im Rezept (`istPackungswort`: Dose, Glas, Becher, Packung, Flasche, Tüte, Beutel …) gegen Packung in g/ml = die ganze Packung, **genau**.
  - `STUECK_G` + Mango 200, Ananas 600, Maracuja/Passionsfrucht 20, Papaya 300, Kiwi 80, Pfirsich/Nektarine 150 (verwertbares Gewicht, immer „ca.“).
  - Kräuter: Bund ≈ 25 g, Blatt ≈ 0,5 g; Stück gegen Stück mit anderem Wort (Blatt/Bund) wird über Gramm gerechnet. Bund/Blatt bei Nicht-Kräutern: keine Liste.
  - `r.kosten.stueck = { schluessel: g }` (`stueckSetzen`): eigenes Gewicht je Stück, schlägt die Liste, `zutatKosten(…, eigenG)`.
  - `r.kosten.ohne = [schluessel]` (`ohneSetzen`): nicht mitrechnen – `rechne` gibt 0 €, `vorrat: true`, zählt NICHT in `fehlen`; neu `erg.vorrat`.
  - Beides in Sicherung/Tresor (liegt in `r.kosten`), nicht im QR.
- **App (`neu/kosten.mjs`):** Feld „1 Stück ≈ ___ g“ an der Zutat, wenn die Umrechnung fehlt (statt „Packung in Stück angeben“), Schalter „nicht
  mitrechnen“ je Zutat („aus dem Vorrat“), Hinweis zur Füllmenge bei Dose/Glas/Becher. Beim Schließen zählt auch eine Änderung an `ohne`/`stueck`
  als neue Berechnung (sonst bliebe „1 Zutat ohne Preis“ am Rezept stehen).
- **Fürs Mixarium:** nachgezogen im selben Zug (eigener PR), Fenster gleichgezogen, Probe K mit Batida (Dose, Ananas, Maracuja, 6 Blatt Minze aus dem Bund).
