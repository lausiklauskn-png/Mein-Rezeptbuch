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

## Runde BB · 01.01.2027 · Kern 0.68.0 → 0.69.0, PWA 0.62.0 (ausgegeben 01.01.2027): verbinden mit QR-Code

- **Klaus 01.01.2027 (über HS-NEU):** der leichte Weg mit dem Scan, auch in Mein Rezeptbuch und Mixarium; egal, welches zeigt und welches scannt.
- **Kern, für euch:** `kern/abgleich/verbinden-qr.mjs` und `kern/teilen/jsqr/` (Pin aus der Familienakte), `treffpunktRuf` in `briefkasten.mjs`, `kennzeichen`, `zugangGeben(nur)`, `zugangNehmen(d, name)` in `abgleich.mjs`, `kennzeichen` in `regal.mjs`.
- ⛔ Zwei Sorten, `kueche` (eigene Geräte) und `buecher` (Freunde), nie gemischt. Nichts vorgewählt, ein Versuch für die Zahl, ein Gast mit „Nur die Einkaufsliste“ gibt nie mehr weiter.
- **App-seitig hier:** `neu/verbinden-qr.mjs`, Einbau in `neu/abgleich.mjs` und `neu/regal.mjs`, 61 neue Texte in sechs Sprachen, Kamera-Erlaubnis in `paket/android/nachbessern.mjs`, `KameraReste.java` (Fotos der Kamera nach einem Tag weg). ⚠ `kern/teilen/jsqr/jsQR.js` und `LICENSE` in `paket/ausgaben.json` unter „inhalt“ eintragen, sonst fehlt der Leser im Paket.

## Runde BA · 01.01.2027 · Kern 0.67.0 → 0.68.0, PWA 0.61.0 (ausgegeben 01.01.2027): ein Rezept mit einem Tipp in die gemeinsame Bibliothek

- **Klaus 01.01.2027:** „mit einem Klick auf den Server gelegt … oder können es bearbeiten als eigene Version“.
- **Kern, für euch (`kern/abgleich/regal.mjs`):** `rezeptDazu(id, rezept, wie?, war?)` → `{uid, name, buch, vorher, text}` oder `{gleich}` / `{da}` / `{streit}`; `rezeptZurueck(ergebnis)`; `geteilt(uid)`, `offen()`. `wie`: `'zweite'` oder `'ersetzen'`; `war`: nur ersetzen, wenn dort noch dieser Text steht. Ein Rezept mit `eigen: 1` bleibt im gemeinsamen Buch nur hier; beim `hinauf` eines ganzen Buchs fällt die Marke weg.
- **App-seitig hier:** `legen`, `fuerAlle`, `frageAlle` in `neu/regal.mjs`, `geteiltesGeaendert` und `alleAendern` in `neu/app.mjs`, 23 neue Texte in sechs Sprachen. ⛔ Jeder Weg, der Text oder Bild ändert, muss durch `geteiltesGeaendert`; ein „Rückgängig“ für nur ein Rezept trägt `einzeln`.
