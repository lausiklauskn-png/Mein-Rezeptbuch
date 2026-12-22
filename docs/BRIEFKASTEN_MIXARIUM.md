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

## Runde AQ · 22.12.2026 · PWA 0.39.2, Kern unverändert (eingeklappte Seitenleiste: alle Symbole 1,25×, angeglichen ans Mixarium)

- **Angeglichen an euer vor83:** am breiten Schirm, Leiste eingeklappt, wachsen bei Maus-Nähe (40 px) oder Berührung alle Symbole auf 1,25× (`transform` an `.ic`,
  `data-nah`/`data-fasst` an `#kopf`), die Spalte bleibt gleich breit. Der Ring nur um ✥ aus Runde AP ist ersetzt. Sonst wie AP.
- Proben: `tests/smoke_neu_griff.mjs` Teil 5, `tests/gegenprobe_griff.mjs`. ⚠ Am Gerät nicht gemessen.

## Runde AP · 22.12.2026 · PWA 0.39.1, Kern unverändert (Griff der fliegenden Leiste nach Meine Familienakte)

- **Klaus (22.12.2026, Handy, Foto 0.39.0):** *„Die Leiste lässt sich nicht nach oben ziehen … Vorbild Familienakte … größer wird, wenn man mit der Maus oder
  mit dem Finger drauf geht.“* „Drüberstreichen“ meinte dieses Vorbild – der Nachtrag „Strich über den Griff öffnet“ aus Runde AO ist ersetzt.
- **Hier:** Ziehen ab 6 px verschiebt den Griff sofort am Rand, gemerkt, Andocken < 24 px am Werksplatz; Tipp öffnet; Langdruck legt an eine andere Seite;
  Nähe (40 px) / Berührung → 18 × 96 statt 12 × 64; Fangzone 44 px nur über Unbedienbarem; eingeklappte Seitenleiste breit: Ring um ✥. Werte und Fallen in
  CLAUDE.md, die Bauart ist der Mixarium-Sitzung per Nachricht geschickt.
- Proben: `tests/smoke_neu_griff.mjs`, `tests/gegenprobe_griff.mjs`. ⚠ Am Gerät nicht gemessen.
