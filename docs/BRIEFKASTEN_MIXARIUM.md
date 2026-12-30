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

## Runde AZ · 30.12.2026 · Kern 0.58.0 → 0.67.0, PWA 0.60.0 (noch nicht ausgegeben): verbinden mit vier Ziffern

- **Klaus 30.12.2026:** drei Sekunden auf „Mit anderen Geräten abgleichen“ drücken, vier Ziffern, dann ist alles vorausgefüllt; nur noch Gerätename und Code. Freunde bekommen dieselben Ziffern.
- **Kern, für euch:** `kern/abgleich/tuer.mjs` (eigener Code mit Prüfzeichen, zwei Sorten: `geraete` für die eigenen Geräte, `buecher` für die gemeinsame Bibliothek), dazu Wege in `briefkasten.mjs`, `abgleich.mjs`, `regal.mjs`.
- ⛔ Die Ziffern öffnen nie etwas Gespeichertes, das Gerät merkt sie nicht. Ohne langen Druck ist nichts davon zu sehen. Der Code geht nie zum Server, der Geräte-Code nie an Freunde. Gäste können die Ziffern nicht festlegen.
- **App-seitig hier:** `neu/ziffern.mjs`, Einbau in `neu/abgleich.mjs` und `neu/regal.mjs`, 43 neue Texte in sechs Sprachen.
- Server: Datei-Post ab `91096120`. `anlegen` nimmt ein `besitz` (64 hex): ohne es kann niemand die Ziffern festlegen, nie an Gäste geben. ⚠ Noch nicht ausgegeben, bitte erst danach übernehmen.

## Runde AY · 29.12.2026 · Kern 0.57.0 → 0.58.0, PWA 0.46.0: Abgleich zwischen Geräten, Einkaufsliste per Sprache

- **Klaus 29.12.2026:** „Mach mit den Rezepten und der Einkaufsliste weiter“ · „Wenn jemand zu Hause noch etwas der Einkaufsliste hinzufügt, dann passiert das auch … auf seinem Handy … Das,
  was dann noch zusätzlich kommt, wird rot markiert“ · „eine Sprachoption … Füge 10 Eier hinzu … einem neuen Laden zu oder dem bestimmten Laden, den ich angeklickt habe“.
- **Kern, für euch:** `kern/abgleich/` (`gleich.mjs` mischen, `kueche.mjs` Zustand ↔ Heft, `briefkasten.mjs` Netz und Verschlüsselung ohne App-Wissen, `abgleich.mjs` Ablauf),
  `kern/modell/einkauf-sprache.mjs`, `speicher.schreibeMit`, Symbole `geraete` und `abgleich`.
- ⚠ **`kueche.mjs` kennt die Datenform des Rezeptbuchs** (`Z.einkauf` mit `posten`, `eigene`, `haken`). Eure Liste (`A.einkauf` mit `{ id, name, unit, wert, fuer, ok }`) braucht einen eigenen
  Übersetzer; `abgleich({ arten })` nimmt ihn entgegen. Der Umbau bei euch kommt aus derselben Sitzung (HS-GELD), bitte nicht doppelt bauen.
- **App-seitig hier:** `neu/abgleich.mjs` (Fenster, Takt), Mikrofone in `neu/einkauf-ziehen.mjs` (oben für die Liste, je Laden für den Laden), rote Markierung `E.ekNeu`.
- ⚠ Zustand ändern heißt im Editor: merken, wovon er ausging (`von`), beim Speichern nur Angefasstes schreiben; nach dem Öffnen eines Buchs `geoeffnet()` rufen (Regeln 9 und 14 in unserer CLAUDE.md).
- Server: Datei-Post `briefkasten.mjs`, Kopie für die Proben in `tests/briefkasten/`. Ab Werk aus. ⚠ Am Gerät und über den echten Server nicht gemessen.
