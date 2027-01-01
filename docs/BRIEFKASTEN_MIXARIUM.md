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

## Runde BA · 01.01.2027 · Kern 0.67.0 → 0.68.0, PWA 0.61.0 (noch nicht ausgegeben): ein Rezept mit einem Tipp in die gemeinsame Bibliothek

- **Klaus 01.01.2027:** „mit einem Klick auf den Server gelegt … oder können es bearbeiten als eigene Version“.
- **Kern, für euch (`kern/abgleich/regal.mjs`):** `rezeptDazu(id, rezept, wie?, war?)` → `{uid, name, buch, vorher, text}` oder `{gleich}` / `{da}` / `{streit}`; `rezeptZurueck(ergebnis)`; `geteilt(uid)`, `offen()`. `wie`: `'zweite'` oder `'ersetzen'`; `war`: nur ersetzen, wenn dort noch dieser Text steht. Ein Rezept mit `eigen: 1` bleibt im gemeinsamen Buch nur hier; beim `hinauf` eines ganzen Buchs fällt die Marke weg.
- **App-seitig hier:** `legen`, `fuerAlle`, `frageAlle` in `neu/regal.mjs`, `geteiltesGeaendert` und `alleAendern` in `neu/app.mjs`, 23 neue Texte in sechs Sprachen. ⛔ Jeder Weg, der Text oder Bild ändert, muss durch `geteiltesGeaendert`; ein „Rückgängig“ für nur ein Rezept trägt `einzeln`.

## Runde AZ · 30.12.2026 · Kern 0.58.0 → 0.67.0, PWA 0.60.0 (noch nicht ausgegeben): verbinden mit vier Ziffern

- **Klaus 30.12.2026:** drei Sekunden auf „Mit anderen Geräten abgleichen“ drücken, vier Ziffern, dann ist alles vorausgefüllt; nur noch Gerätename und Code. Freunde bekommen dieselben Ziffern.
- **Kern, für euch:** `kern/abgleich/tuer.mjs` (eigener Code mit Prüfzeichen, zwei Sorten: `geraete` für die eigenen Geräte, `buecher` für die gemeinsame Bibliothek), dazu Wege in `briefkasten.mjs`, `abgleich.mjs`, `regal.mjs`.
- ⛔ Die Ziffern öffnen nie etwas Gespeichertes, das Gerät merkt sie nicht. Ohne langen Druck ist nichts davon zu sehen. Der Code geht nie zum Server, der Geräte-Code nie an Freunde. Gäste können die Ziffern nicht festlegen.
- **App-seitig hier:** `neu/ziffern.mjs`, Einbau in `neu/abgleich.mjs` und `neu/regal.mjs`, 43 neue Texte in sechs Sprachen.
- Server: Datei-Post ab `91096120`. `anlegen` nimmt ein `besitz` (64 hex): ohne es kann niemand die Ziffern festlegen, nie an Gäste geben. ⚠ Noch nicht ausgegeben, bitte erst danach übernehmen.
