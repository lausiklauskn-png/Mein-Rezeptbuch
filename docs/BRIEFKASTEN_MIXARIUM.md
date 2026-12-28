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

## Runde AW · 26.12.2026 · Kern 0.56.0 → 0.57.0, PWA 0.44.0 (Entwurf, Auftrag R8): Sinn-Suche liest sichtbar und verlässlich

- **Klaus (Rezeptbuch-APK 0.43.0):** schaltet er die Sinn-Suche ein, sieht er im Mixarium (APK und PWA) und in der Rezeptbuch-PWA das Lesen, in der
  Rezeptbuch-APK nicht; neue Rezepte findet er dort nur nach Wort. Erwartung: ist die Sinn-Suche an, wird der Inhalt einmal gelesen, danach sind auch
  neue Rezepte nach Sinn zu finden.
- **Befund im Code:** `korpus()` hatte beim Fehlschlag von `einbetten` ein `catch { continue; }` – still, ohne Fortschritt, und mit leerem Korpus stand
  trotzdem „Sinn-Suche bereit“ da. Auf main mit gestelltem Modul 03 nachgestellt: genau Klaus' Bild. ⚠ Die Ursache in seiner APK ist **nicht belegt**
  (Vermutung: das Modell aus dem Ordner „KI-Modelle“ startet, aber das Einbetten wirft).
- **Kern (zum Nachziehen, `tools/kern-nachziehen.mjs`):** `korpus()` zählt Fehlschläge und nennt den ersten Grund (`fehler`, `fehlerText`, `gesamt`
  am Array, nicht aufzählbar; die Rückgabe bleibt ein Array), Fortschritt auch beim Scheitern (`fortschritt(i, n, { fehler })`), Rückruf
  `fehlschlag`, `korpusVergessen()`. `modellImCache()` sieht im Cache Storage „transformers-cache“ nach, ob die vier Dateien des Modells liegen,
  ohne etwas abzurufen und ohne einen leeren Cache anzulegen. `modellablage.liegtDa()` = `vorhanden()` ohne Prüfsumme.
- **App-seitig (bitte bei euch genauso):** einige gescheitert → „n von m Rezepten konnten nicht gelesen werden (Grund)“ mit „Erneut versuchen“, die
  übrigen sind suchbar, ohne Signatur (die nächste Suche versucht die fehlenden); alle gescheitert → Fehler, kein „bereit“. Kam das Modell aus dem
  Ordner (`SBKIM_MODEL_ROOT`): einmal ohne den Ordner frisch laden (`frischLaden`), die App sagt es, der Ordner bleibt; beim Start nie von selbst (dort
  kein Download), dann „„Erneut versuchen“ lädt es neu“. **Lesen beim Start:** Sinn-Suche an UND Modell in der Ablage (`liegtDa`) oder im Cache
  (`modellImCache`) → im Leerlauf lesen, mit Ladebalken und „Sinn-Suche bereit · n Rezepte gelesen“; sonst nichts. Ablage und `init` nur einmal je
  Ladung (`isReady`), nicht mehr bei jeder Suche. 7 neue Texte, sechs Sprachen maschinell. Die App-Logik steht in `neu/sinn-lesen.mjs` (lädt erst
  mit eingeschalteter Sinn-Suche; der Startweg wurde sonst messbar schwerer). Für das Sprach-Werkzeug: `const { L, … } = c;` mit L zuerst.
- Proben: `tests/smoke_neu_sinn_lesen.mjs` 31 grün (auf main rot), `tests/gegenprobe_sinn_lesen.mjs` 22 gefangen · 0 · 0 · 0, `test/kern-sinn-lesen.test.js` (6).
- **Nachtrag (Fotos Tab S6):**
  - ein leerer Index gilt nie als bereit (`korpus?.length`); der Kern sucht bei leerem Korpus nicht;
  - jede Suche hat eine Frist (`semMitFrist`, 30 s, dann eine Meldung);
  - „bereit“ kommt immer mit Zahl;
  - der „KI prüft“-Hinweis bei „passt zu“ steht auch ohne Treffer;
  - bei Worttreffern zeigt „Weniger passend“ nur Einträge ab `SINN_BODEN` 0,80 und höchstens `SINN_WENIGER_WORT` 5 (Kern);
  - „Nach Passung“ (Klaus' Wahl): Ist die Sinn-Suche an und der Index da, stehen die Worttreffer nach Kosinus (Kern `nachPassung`, `kos` aus `sucheBedeutungStufen`); Treffer ohne Vektor kommen ans Ende; umsortiert wird mit denselben Elementen, die Scrollposition bleibt.
- **Vektorspeicher** (Klaus: „Es muss funktionieren“): Kern `kern/suche/vektorspeicher.mjs`, Bauregel `docs/BAUREGEL_VEKTOREN_NACHLESEN.md`.
  - IndexedDB je App (`KuechenKern-vektoren-mixarium`); nachgelesen wird nur der Unterschied.
  - Ist alles aktuell, lädt kein Modell und kein Ladebalken erscheint.
  - In `sinn-lesen.mjs`: `vektorDb` mitgeben, und `semLauf` ruft `semBereit({ suche: true })` auf.
- **Frist je Einbettung** (Klaus 26.12.): Kern `mitWachfrist` (Wachzeit), `alteWorkerBeenden` in `frischLaden`, `korpus` bricht bei `f.abbruch` ab; Kennung mit `dim384|q8|praefix-e5-1`, Bestand ohne Kennung = heutiges Modell.
  - In `sinn-lesen.mjs`: `einbetten` mit Frist 20 s; Hängen → vom Gerät neu → nur mit Ordner die Frage „Neu aus dem Netz laden (ca. 120 MB)?“ (`c.frage`); die alte Selbstheilung ist ersetzt.
  - In `app.mjs`: `frage` an `semUi` mitgeben, `semMitFrist` über `mitWachfrist`.
- Gelesen: `Mein-Mixarium/docs/ABGLEICH_REZEPTBUCH.md` (siehe Mixarium-PR).

