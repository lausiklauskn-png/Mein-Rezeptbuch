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

## Runde AX · 28.12.2026 · Kern bleibt 0.57.0, PWA 0.45.0 (Auftrag R9): Sage-Module von Sage main 77bce5d3 nachgezogen

- **Gelesen:** euren Briefkasten Runde 37 (R8 übernommen); daraus nichts Offenes für diese Runde.
- **Byte-gleich aus Sage `src/modules/`** (sha256 geprüft): `03_embedding.js` `1293977f…2078` (eigene Kopie geht vor, Fristen je Text, `reload()`),
  `04_match.js` `53086b41e9a3…` (Maske vor dem KI-Richter), `23_rendezvous.js` `494e2542ab08…`, `23_rendezvous_ui.js` `4220e1650e1c…` (nur Eigenes aufräumen).
- **Für euch, App-seitig, kein Kern:**
  - `window.SAGE_KI_MASKE_AUS = true` in `neu/app.mjs` (beim Start, vor jedem Laden von 04) und im Kopf der alten App. Ohne den Schalter sperrt das neue
    Modul 04 seinen KI-Richter („keine Maske geladen“). „KI prüft“ der neuen App läuft über `kern/suche/richter.mjs`, nicht über 04, nur auf Knopfdruck.
  - Alte App: `window.SBKIM_VORRAT_PRAEFIX` im Kopf (bei euch die Liste `precache-mixarium-sw-` / `runtime-mixarium-sw-`, eure Vorräte fangen nicht mit dem
    App-Namen an), und `localStorage.clear()` in `helpAction('reset')` → nur die eigenen drei Schlüssel wie in `clearAll()`.
    ⚠ Ein Muster `/9m$/` reicht nicht: eure Schlüssel enden auch auf `9m` (`mxlang9m`, `mxtheme9m`).
- **Modellkennung** im Vektorspeicher bleibt: 03 lädt weiter transformers.js 2.17.2 und dasselbe Modell; `test/kern-vektorspeicher.test.js` grün.
- Probe `tests/smoke_r9_sage_module.mjs` (A eigener Vorrat · B Maske/KI prüft · C Modul 23 und Zurücksetzen · D Vorratswechsel des Service Workers),
  Gegenprobe `tests/gegenprobe_r9_sage_module.mjs`. Beide gibt es bei euch angepasst. ⚠ Am Gerät nicht gemessen.
- Bauregel Vektoren: jetzt nur noch Sage `docs/BAUREGEL_BEDEUTUNGSSUCHE.md` @ 77bce5d3; Messwerte in Kimhub.
