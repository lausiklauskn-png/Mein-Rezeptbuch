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

## Runde AC · 08.12.2026 · Kern 0.44.1, PWA 0.29.2 (viele Fotos ohne Absturz)

- Klaus (APK 0.28.2): über 30 Fotos ins Kreativbuch „Aus Bildern“ → Absturz. **Kern `oberflaeche/bild.mjs`:** `bildGroessen` schließt das Foto nach der
  größten Kante, rechnet kleinere aus der Leinwand davor und setzt jede Leinwand 0 × 0; `bildAusDatei` gibt seine Leinwand frei; neu `atempause()`.
  Gemessen im Kreativbuch (30 Fotos 4000 × 3000): Zuwachs 253 → 112 MB. Verkleinern schon beim Dekodieren (`resizeWidth`) half in Chromium nicht.
- **Fürs Mixarium:** per Pin übernehmen. Die App ruft `bildGroessen` nicht auf; `bildAusDatei` (Getränkebild, Platz sparen) profitiert ohne Änderung.
  Wer Bilder in einer Schleife verarbeitet, setzt `await atempause()` dazwischen.
- Proben `test/kern-bild-groessen.test.js` (8), `tests/smoke_neu_bilder_viele.mjs` (24), Gegenprobe 16 gefangen · 0 · 0 · 0. ⚠ Am Gerät nicht gemessen.

## Runde AB · 08.12.2026 · PWA 0.29.1, kein Kern-Wechsel (Paket E: Optik nach Klaus' Tablet-Befund)

- **App-Zeichen 56 %** (Klaus' Wahl B): `tools/zeichen-bauen.py` bytegleich in beiden Repos, schon gemergt (Rezeptbuch #583, Mixarium #356).
- **Nur Rezeptbuch** (geprüft, im Mixarium nichts zu tun): Logo 42 px, „＋ Rezept“, Merkmal-Knöpfe aus/an, Zahlen in der Navi (Rezepte, Ordner,
  Notizbuch), × im Notizbuch. Das Mixarium zählt in der Navi schon (`navZahl`), kennt keine Ordner, kein Notizbuch, keine Merkmal-Knöpfe, keinen
  Text-Knopf für „Neues Getränk“; sein Logo ist eine volle Kachel.
- ⚠ Am Gerät nicht gemessen.
