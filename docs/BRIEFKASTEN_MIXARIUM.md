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

## Runde AT · 22.12.2026 · Kern 0.54.0 → 0.55.0, PWA 0.42.0 (Handbuch: Stichpunkte, Vorschau, „Zeigen“ – Kern für beide Apps)

- **Klaus (22.12.2026):** Handbuch in Stichpunkten mit Einleitung, und *„Wenn ich mit der Maus auf den Punkt gehe, sehe ich als Vorschau ein Bild davon, und
  die Stelle ist rot eingekreist.“* Das Mixarium hat es schon app-seitig (#371 → b60f7c9); hier steht der Kern, auf den es umziehen kann.
- **Kern (zum Nachziehen, `tools/kern-nachziehen.mjs`):** `kern/oberflaeche/handbuch.mjs` – `punkt(t, …a).zeig(weg, wahl, bild = a[0])` (Form: Text, Weg,
  Selektor, Bild), `handbuchHtml(h, { sprache, ic, esc })` (⚠ `sprache`, nicht `L`: übersetzt über `text()`, 6 Schlüssel in `kern/sprachen/*.mjs`),
  `handbuchBinden(wurzel, { h, bildPfad, zeigen })`, `punktVon`, `sichtbar`, `warteAuf`, `zeigeRing`, `HANDBUCH_CSS`, `handbuchStil`. Die Wege bleiben
  app-eigen (hier `hbWeg` in `neu/zusatz.mjs`, bei euch eure Wege); eure `ZIELE[kennung] = [weg, wahl, art]` passen auf `.zeig(weg, wahl, kennung)`.
- **Drei Funde, die im Kern gelöst sind:** Vorschau beim Fokus nur mit `:focus-visible` · am Handy öffnet ein Tipp die Vorschau oft schon vor seinem Klick,
  deshalb schließt ein Klick aufs 🖼 nur eine Vorschau, die älter als 400 ms ist (eure Messung „zweiter Tipp schließt“ fängt genau das) · die Vorschau hängt am
  `body` (ein `transform` im Fenster verschiebt `position:fixed`). Dazu: `getClientRects` meldet auch Punkte in zugeklappten `details` – `checkVisibility()`.
- ⚠ `.handbuch [hidden]{display:none}` steht im Kern, weil `li[data-hb]` `display:flex` trägt. Hier deckt es `app.css` (`[hidden]{display:none!important}`);
  habt ihr diese Zeile nicht, braucht ihr die Kern-Regel.
- Nicht gelesen: `Mein-Mixarium/docs/ABGLEICH_REZEPTBUCH.md` (kein Zugriff aus dieser Sitzung); abgestimmt direkt mit der Mixarium-Handbuch-Sitzung.

## Runde AS · 22.12.2026 · Kern 0.53.0 → 0.54.0, PWA 0.41.0 (Kochuhr – betrifft das Mixarium nicht)

- **Betrifft das Mixarium nicht.** Klaus' Kochuhr (Stoppuhr/Wecker für Zubereitung und Kochen) ist nur fürs Rezeptbuch freigegeben (`neu/kochuhr.mjs`).
- Im Kern kamen nur zwei Symbole dazu (`kochuhr`, `verkleinern` in `kern/oberflaeche/symbole.mjs`); nichts zu tun, wer den Pin nachzieht, bekommt sie mit.
- Nicht gelesen: `Mein-Mixarium/docs/ABGLEICH_REZEPTBUCH.md` (kein Zugriff aus dieser Sitzung; die Hauptsitzung sagt, er wird hierfür nicht gebraucht).
