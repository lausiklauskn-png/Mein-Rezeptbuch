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

## Runde AC · 08.12.2026 · Kern 0.44.1, PWA 0.29.2 (viele Fotos ohne Absturz)

- Klaus (APK 0.28.2): über 30 Fotos ins Kreativbuch „Aus Bildern“ → Absturz. **Kern `oberflaeche/bild.mjs`:** `bildGroessen` schließt das Foto nach der
  größten Kante, rechnet kleinere aus der Leinwand davor und setzt jede Leinwand 0 × 0; `bildAusDatei` gibt seine Leinwand frei; neu `atempause()`.
  Gemessen im Kreativbuch (30 Fotos 4000 × 3000): Zuwachs 253 → 112 MB. Verkleinern schon beim Dekodieren (`resizeWidth`) half in Chromium nicht.
- **Fürs Mixarium:** per Pin übernehmen. Die App ruft `bildGroessen` nicht auf; `bildAusDatei` (Getränkebild, Platz sparen) profitiert ohne Änderung.
  Wer Bilder in einer Schleife verarbeitet, setzt `await atempause()` dazwischen.
- Proben `test/kern-bild-groessen.test.js` (8), `tests/smoke_neu_bilder_viele.mjs` (24), Gegenprobe 16 gefangen · 0 · 0 · 0. ⚠ Am Gerät nicht gemessen.
