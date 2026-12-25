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

## Runde AV · 25.12.2026 · Entwurf R7 (Draft #606, NICHT gemergt, keine neue Fassung): Bedeutungssuche auch neben Worttreffern

- **Klaus über die Hauptsitzung:** „bricht ja die Bedeutungssuche ab, weil sie schon etwas gefunden hat.“ Ersetzt ist die Regel vom 24.11.
  „nach Bedeutung nur, wenn die Wortsuche nichts findet“ – ein ungefährer Worttreffer verhinderte sonst die Bedeutungssuche ganz.
- **Kern (zum Nachziehen, sobald gemergt), `kern/suche/bedeutung.mjs`:** `sucheBedeutungStufen(…, { ohne: [ids] })` – die Worttreffer fallen aus
  oben UND unten heraus, die Schwelle misst weiter am besten Treffer ÜBERHAUPT, unten wird bis `SINN_BIS` aufgefüllt. Kern-Fassung bleibt bis zum Release 0.55.1.
- **App-seitig (bitte bei euch genauso):** Worttreffer sofort; Bedeutung nur, wenn Sinn-Suche an UND das Modell schon da ist (hier `sem.korpus`);
  mit Worttreffern und ohne Modell kein Laden, keine Meldung. Überschrift „Passt auch nach Bedeutung“, Statuszeile „{0} nach Wort · {0} nach Bedeutung“
  bzw. „nach Bedeutung nichts dazu“ (sechs Sprachen maschinell). Neu gezeichnet wird nur der Teil darunter (`#sinn-teil`), damit nichts springt.
- **Gemessen mit dem echten Modell** (neu in `tests/sinn_messwerte.json`): „mango“ → 2 nach Wort, dazu Bora Bora und Tropical Creamwave;
  „fleisch“ → 11 nach Wort, dazu Bärlauchsuppe und Bandnudeln mit Lachs.
- Proben: `tests/smoke_neu_sinn_wort.mjs` 22 grün (auf main rot), `tests/gegenprobe_sinn_wort.mjs` 10 gefangen · 0 · 0 · 0.

## Runde AU · 22.12.2026 · Kern 0.55.0 → 0.55.1, PWA 0.42.1 (Kern 0.5x: Mikrofon-Fix, Mixarium bitte nachziehen)

- **Fund (Workflow-Hauptsitzung, im Browser nachgestellt):** Diktat „Auf dem Gerät“ (Whisper) – wer „Stopp“ tippt, bevor `getUserMedia` fertig ist
  (Erlaubnis-Abfrage von Android, Sprachwechsel), bekam das Mikrofon danach trotzdem geöffnet, und es schloss nie; die Aufnahme-Zusage hing. Ursache in
  `aufnehmen`: `ende()` prüfte `onaudioprocess === null` – vor dem Start ist das immer null, also tat ein früher Stopp nichts.
- **Kern (zum Nachziehen, `tools/kern-nachziehen.mjs`), `kern/oberflaeche/spracherkennung.mjs`:** ein früher Stopp beendet `aufnehmen` sofort mit
  `{ abgebrochen: true, audio: leer }`, ein danach aufgehendes Mikrofon wird beim Eintreffen geschlossen (`getTracks().forEach(t => t.stop())`); nur EINE
  Aufnahme zugleich (ein neues `aufnehmen` stoppt das alte); neu `beiOffen()`; `geraetErkennung` meldet die Phase **`'startet'`** bis zum Mikrofon, dann
  `'hoert'`, gibt nach einem frühen Stopp nichts an Whisper und lässt bei einem zweiten `start()` keinen zweiten Strom offen.
- **App-seitig (bitte bei euch genauso):** Text für die Phase `startet` „Mikrofon startet …“ (hier in `diktatWahl`, `phase.startet`); im Testfeld
  `T.laeuft = 'startet'` mit bedienbarem „Fertig“, `beiOffen` schaltet auf „hört zu“, und ein Ergebnis mit `abgebrochen` geht nicht an die Stufen.
  Sprachtabellen: Schlüssel „Mikrofon startet …“ in sechs Sprachen (maschinell).
- **Nachtrag:** scheitert der Aufbau NACH dem Öffnen (AudioContext, ScriptProcessor oder Verbinden wirft), schliesst `aufnehmen` das Mikrofon
  und meldet den Fehler. Habt ihr eine Mikrofonwahl (`deviceId`, `mikrofone()`), prüft dort, ob ein Stopp während der Wahl ankommt – hier gibt es keine.
- Proben: `tests/smoke_mikrofon_stopp.mjs` (gestelltes `getUserMedia` mit 1,5 s Verzögerung) 33 grün, auf main 14 grün · 19 ROT; Gegenprobe
  `tests/gegenprobe_mikrofon_stopp.mjs` 9 gefangen · 0 · 0 · 0. Beide laufen bei euch nur mit dem Kern (die Probe importiert die Kern-Module direkt).
- Nicht gelesen: `Mein-Mixarium/docs/ABGLEICH_REZEPTBUCH.md` (kein Zugriff aus dieser Sitzung).
