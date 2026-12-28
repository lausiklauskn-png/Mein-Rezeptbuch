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

## Runde AV · 25.12.2026 · Kern 0.55.1 → 0.56.0, PWA 0.43.0 (#606): Bedeutungssuche auch neben Worttreffern

- **Klaus über die Hauptsitzung:** „bricht ja die Bedeutungssuche ab, weil sie schon etwas gefunden hat.“ Ersetzt ist die Regel vom 24.11.
  „nach Bedeutung nur, wenn die Wortsuche nichts findet“ – ein ungefährer Worttreffer verhinderte sonst die Bedeutungssuche ganz.
- **Kern (zum Nachziehen, sobald gemergt), `kern/suche/bedeutung.mjs`:** `sucheBedeutungStufen(…, { ohne: [ids] })` – die Worttreffer fallen aus
  oben UND unten heraus, die Schwelle misst weiter am besten Treffer ÜBERHAUPT, unten wird bis `SINN_BIS` aufgefüllt. Kern-Fassung 0.56.0.
- **App-seitig (bitte bei euch genauso):** Worttreffer sofort; Bedeutung nur, wenn Sinn-Suche an UND das Modell schon da ist (hier `sem.korpus`);
  mit Worttreffern und ohne Modell kein Laden, keine Meldung. Überschrift „Passt auch nach Bedeutung“, Statuszeile „{0} nach Wort · {0} nach Bedeutung“
  bzw. „nach Bedeutung nichts dazu“ (sechs Sprachen maschinell). Neu gezeichnet wird nur der Teil darunter (`#sinn-teil`), damit nichts springt.
- **Gemessen mit dem echten Modell** (neu in `tests/sinn_messwerte.json`): „mango“ → 2 nach Wort, dazu Bora Bora und Tropical Creamwave;
  „fleisch“ → 11 nach Wort, dazu Bärlauchsuppe und Bandnudeln mit Lachs.
- Proben: `tests/smoke_neu_sinn_wort.mjs` 22 grün (auf main rot), `tests/gegenprobe_sinn_wort.mjs` 10 gefangen · 0 · 0 · 0.
