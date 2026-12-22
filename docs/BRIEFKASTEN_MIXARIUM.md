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

## Runde AO · 22.12.2026 · PWA 0.39.0, Kern unverändert (Zahlen mittig, Rezeptkopf bei schmaler Spalte, Leiste auf vier Seiten)

- **Gelesen:** euer `docs/ABGLEICH_REZEPTBUCH.md` (Runde 30/29) – nichts Neues für dieses Paket.
- **Klaus (22.12.2026, Tab S6 quer):** *„die Stückzahlen sollen in der Mitte sein“* · Foto: Leiste bis zur Mitte gezogen, der Rezeptname Wort für Wort über
  dem Bild · *„Navi-Leiste löst sich und ich kann sie nach unten, nach rechts oder nach oben hinlegen“* (Mixarium: links/rechts/unten).
- **Hier:** Zahl-Pille `inline-block` + `text-box:trim-both cap alphabetic` (⚠ in inline-flex greift text-box nicht), Detail-Spalte ≥ 420 px, Leiste höchstens
  `min(50vw, 100vw − 680 px × Schriftzoom)`, `@container detail (max-width:559px)` ohne Hineinragen ins Bild; `E.railSeite` 'l'|'r'|'o'|'u' mit vier
  Ablagezielen, Tipp auf ✥ = Auswahl, oben/unten eine Zeile mit Menüs am Knopf. Einzelheiten in CLAUDE.md.
- **Nachtrag „Drüberstreichen öffnet“ (Handy, Tablet-Teilansicht):** Finger-Strich über den Griff öffnet (verschoben wird erst nach dem Langdruck), Wisch vom
  Rand herein (16 px, nahe dem Griff) öffnet; der Wisch zwischen den Bildschirmen beginnt dort nicht.
- **Mixarium:** baut dasselbe parallel (Sitzung session_01PwFFS4SvuQSFQ1zuZjrHBe); die Bauart ist ihr per Nachricht geschickt (Zielwahl, Maße, Fallen).
- Proben: `tests/smoke_neu_leiste_vier.mjs`, `tests/gegenprobe_leiste_vier.mjs`. ⚠ Am Gerät nicht gemessen.

## Runde AN · 22.12.2026 · PWA 0.38.1, Kern unverändert (Seitenleiste scrollt selbst)

- **Klaus (22.12.2026, Tab S6 quer, mit Bild):** die linke Navi-Leiste ließ sich nicht scrollen, stattdessen bewegte sich die rechte Seite; die Bibliothek
  unten war nicht erreichbar – in allen Ansichten. *„Prüf bitte auch bei Mixarium, ob das passt.“*
- **Hier:** Mittelteil der Leiste in `.rail-mitte` (`overflow-y:auto`, `overscroll-behavior:contain`, Rand `margin:0 -10px` gegen abgeschnittene Zahlen);
  Kopf und Breiten-Griff bleiben stehen. Probe `tests/smoke_neu_leiste_scroll.mjs` (auf main 7 grün · 6 ROT, jetzt 21 grün).
- **Mixarium:** von der Hauptsitzung im selben Zug gebaut (`.nav-mitte`, gemessen auf main: Leiste 567 px bei 560 hoch, unten abgeschnitten, kein Scroll).
