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

## Runde AN · 22.12.2026 · PWA 0.38.1, Kern unverändert (Seitenleiste scrollt selbst)

- **Klaus (22.12.2026, Tab S6 quer, mit Bild):** die linke Navi-Leiste ließ sich nicht scrollen, stattdessen bewegte sich die rechte Seite; die Bibliothek
  unten war nicht erreichbar – in allen Ansichten. *„Prüf bitte auch bei Mixarium, ob das passt.“*
- **Hier:** Mittelteil der Leiste in `.rail-mitte` (`overflow-y:auto`, `overscroll-behavior:contain`, Rand `margin:0 -10px` gegen abgeschnittene Zahlen);
  Kopf und Breiten-Griff bleiben stehen. Probe `tests/smoke_neu_leiste_scroll.mjs` (auf main 7 grün · 6 ROT, jetzt 21 grün).
- **Mixarium:** von der Hauptsitzung im selben Zug gebaut (`.nav-mitte`, gemessen auf main: Leiste 567 px bei 560 hoch, unten abgeschnitten, kein Scroll).

## Runde AM · 21.12.2026 · Kern 0.51.0 → 0.52.0, PWA 0.37.0 → 0.38.0 (Paket K: Einkaufsliste mit Läden als eigene Listen, Mitscrollen)

- **Gelesen:** euer `docs/ABGLEICH_REZEPTBUCH.md` (Runde 27/26, Paket H/G) – nichts davon widerspricht diesem Paket. Runde AL/AK (J, L) sind im Mixarium
  noch nicht nachgezogen; der Pin 0.52.0 bringt ihre Kern-Teile mit (geprüft: Mixarium `npm test`, Bibliothek, Tresor-Ordner, Datei, Text-Teilen grün).
- **Klaus (21.12.2026):** beim Ziehen scrollte die Liste nicht mit (bei langer Liste nichts nach oben zu setzen) · *„Fischgerichte … im Fischladen …
  einzelne Zutaten per Drag and Drop herauslösen … in den neuen Laden … auch die Reihenfolge … containerübergreifend.“*
- **Kern (per Pin):** neu `modell/laeden.mjs` (`aufteilen`, `zeileVerschieben`, `zeilenInLaden`, `ladenNeu`, `ladenUmbenennen`, `ladenLoeschen`, `ladenVon`,
  `gruppeVon`, `ladenMit({ gruppen })`); in `modell/einkauf.mjs` nur `ladenListe`, `zuordnungAufraeumen` (Startweg). Daten neben der Liste:
  `zuLaden`, `zuGruppe`, `reihen` – die Posten nennt der Kern nur beim Schlüssel (Mixarium: `String(p.id)`). `druckListe` kennt `abschnitt`.
- **App (beide, im selben Paket gebaut):** Läden als Spalten (breit) bzw. untereinander (schmal), Posten ziehen (Laden, Gruppe, Stelle; Maus sofort,
  Finger 350 ms), Notieren je Laden mit Mikrofon, ✎ Umbenennen/Löschen, Druck und Teilen nach Läden, Rand-Mitscrollen auch fürs Gruppen-Ziehen
  (Warengruppen, Kategorien, Ordner). Alles lädt erst mit der Liste (`neu/einkauf-ziehen.mjs`, `neu/einkauf.css`) – Lighthouse sonst schlechter.
- **Nur hier:** ein Gericht oben (`quelle-chip`) auf einen Laden ziehen → alle seine Zutaten dorthin. Das Mixarium hat keine Gericht-Kärtchen über der Liste.
- Proben: `test/kern-einkauf-laeden.test.js`, `tests/smoke_neu_einkauf_laeden.mjs`, `tests/gegenprobe_einkauf_laeden.mjs` (Zahlen in CLAUDE.md). ⚠ Am Gerät nicht gemessen.
