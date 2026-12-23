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
