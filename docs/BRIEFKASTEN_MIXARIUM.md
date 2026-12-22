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

## Runde AS · 22.12.2026 · Kern 0.53.0 → 0.54.0, PWA 0.41.0 (Kochuhr – betrifft das Mixarium nicht)

- **Betrifft das Mixarium nicht.** Klaus' Kochuhr (Stoppuhr/Wecker für Zubereitung und Kochen) ist nur fürs Rezeptbuch freigegeben (`neu/kochuhr.mjs`).
- Im Kern kamen nur zwei Symbole dazu (`kochuhr`, `verkleinern` in `kern/oberflaeche/symbole.mjs`); nichts zu tun, wer den Pin nachzieht, bekommt sie mit.
- Nicht gelesen: `Mein-Mixarium/docs/ABGLEICH_REZEPTBUCH.md` (kein Zugriff aus dieser Sitzung; die Hauptsitzung sagt, er wird hierfür nicht gebraucht).

## Runde AR · 22.12.2026 · Kern 0.52.0 → 0.53.0, PWA 0.40.0 (Bedeutungssuche mit Schwelle, Sinn-Suche nach Unterbrechung, Vollbild am Handy)

- **Klaus (22.12.2026):** Mixarium „Irgendwas mit Kaffee“ 12 von 13 Treffern · Rezeptbuch „passendes Getränk zu Gulasch“ 12 bunt gemischt · Sinn-Suche
  nach kurzem Handy-Zu tot bis zum Neustart · ⛶ am Handy ohne sichtbare Wirkung.
- **Kern (zum Nachziehen):** `kern/suche/bedeutung.mjs` – `sucheBedeutung` mit `queryLocal` (Frage selbst, `exclude`), `sinnAuswahl` (`SINN_MIN` 0,815,
  `SINN_ABSTAND` 0,012, `SINN_HOECHSTENS` 6), `istPasstFrage`, `frischLaden`, `mitWaechter`. Gemessen mit dem echten e5-small auch an euren 13
  Startgetränken (Tabelle in CLAUDE.md): Kaffee 12 → 2 (Ingwer-Trunk, Melya), Gulasch 9 → 3.
- **Nachtrag (Klaus über die Hauptsitzung): nichts verschwindet still.** Die Schwelle entscheidet nur, was oben steht. `sucheBedeutungStufen` → `{ oben,
  weniger }`: die übrigen bis `SINN_BIS` 12 in Rangfolge des rohen Kosinus (auch unter 0,80, Ausschluss-Filter mit), in der App eingeklappt unter
  „Weniger passend · n“ (`<details class="mehr" id="sinn-weniger">`), Statuszeile „… · 2 nach Bedeutung · 10 weniger passend“. `sucheBedeutung` gibt
  weiter nur `oben`. Bei euch (gemessen): „Steuererklärung“ oben 0, unten 12; „passendes Getränk zu Gulasch“ oben 3, unten 9. Schnipsel-Mittel
  gegengemessen: nicht klar besser, gelassen (Tabelle in CLAUDE.md).
- **App (für euch zu bauen):** Wächter und Rückkehr-Abbruch mit „Erneut versuchen“; ⛶ am Handy nimmt Kopf und fliegende Leiste weg (`body.nur-schmal`,
  Verlaufsschritt, Esc). Bauart der Mixarium-Sitzung per Nachricht geschickt.
- Proben: `test/kern-bedeutung-schwelle.test.js`, `tests/smoke_neu_sinn_vollbild.mjs`, `tests/gegenprobe_sinn_vollbild.mjs`. ⚠ Am Gerät nicht gemessen.
