# Brief: Spracherkennung auf dem Gerät, Teil 2 (Stand 30.11.2026 abends)

Klaus ist kein Programmierer: Deutsch, Schritt für Schritt, Knöpfe statt Befehle. Qualität vor Menge. Veröffentlichen (Merge nach
`main` = GitHub Pages) **nur auf Klaus' Wort**. Codex ist raus.

## Fertig in Mein Rezeptbuch (PR „Spracherkennung auf dem Gerät“, Kern 0.35.0, PWA 0.21.0)

- Kern `kern/oberflaeche/spracherkennung.mjs`, App `neu/spracherkennung.mjs`, Einhängen in `neu/app.mjs` (`SR`), Gestaltung in `neu/app.css`
  (`.sr-*`), Übersetzungen in `neu/sprachen/*` und `kern/sprachen/*`, Android-Erlaubnis in `paket/android/nachbessern.mjs`.
- Klaus' Entscheidungen umgesetzt: ab Werk Google · „Auf dem Gerät“ erst nach geladener Stufe · Testfeld mit festem Satz, „Anderer Satz“,
  „Eigener Satz“ und **Sprachwahl** (14 Sprachen) · Groß am Tablet als „knapp“ markiert (nach `navigator.deviceMemory`) · nur gemessene
  Werte · Design und Themen der App (Bilder je Farbe hell/dunkel geprüft) · Erklärung hinter „i“.
- Klaus 30.11. zu Sprachen: alle Sprachen offen, je Sprache umschaltbar, Paschtu von Haus aus Google; eingrenzen erst nach Messung.

## Gemessen (Testbrowser der Sitzung, nicht am Tablet)

| | Laden | Trefferquote (russischer Satz, ~10 s) | Rechenzeit |
|---|---|---|---|
| Klein (base) | 4,0 s (Platte) | 55 % | 6,1 s |
| Mittel (small) | 10,4 s (Platte) | 85 % | 16,3 s |

- Französisch: beide Stufen fehlerfrei. Englisch (JFK): beide richtig.
- Stille: Whisper erfindet Sätze → wird vorher abgefangen. Bellen: „Wach!“ → **nicht** abgefangen (benannte Grenze).
- Falsche Sprache eingestellt: Whisper **übersetzt** ins Eingestellte, statt zu scheitern.
- Groß (1085 MB) ist hier **nicht** geladen und nicht gemessen.

## Offen, in dieser Reihenfolge

1. **Klaus' Wort zum Veröffentlichen**, dann am Tablet (Galaxy Tab S6) messen: Testfeld mit Klein und Mittel, Deutsch und Russisch.
   Wenn Mittel dort zu langsam ist: WebGPU (`geraet: 'webgpu'`, dtype prüfen: q4/fp16 statt int8) und Mehrstrang
   (crossOriginIsolated, z. B. COOP/COEP über den Service Worker) prüfen und messen.
2. **Mein Mixarium nachziehen** (Briefkasten Runde Q): Kern per Pin, `neu/spracherkennung.mjs` mit `art: 'bar'`, Einhängen, Android-Zeile.
3. **Android-APK:** ob die WebView transformers.js/wasm und Cache Storage kann (sehr wahrscheinlich, gleiche Seite) und ob Capacitor nach
   der Mikrofon-Erlaubnis fragt. Googles Erkennung gibt es in der WebView vermutlich nicht (Familienakte 2.28.78) → dort ist „Auf dem Gerät“
   der Weg; der Mikrofon-Knopf erscheint, sobald eine Stufe gewählt ist (`SR.moeglich()`). SD-Karte als Ablage: noch nicht gebaut.
4. **Windows (Electron):** ob Cache Storage unter dem eigenen Protokoll geht (`paket/windows/pfad.cjs`) und ob Googles Erkennung dort Text liefert.
5. Nativ (whisper.cpp/sherpa-onnx) erst, wenn die Messung am Gerät zeigt, dass wasm/WebGPU nicht reicht.

## Schon vorher rot (auf `main` genauso gemessen, nicht von dieser Arbeit)

- `tests/smoke_neu_bedienung.mjs`: 3 ROT (Knopf im Rezeptbild, Form des Kopfbilds 1.778).
- `tests/smoke_neu_sprache.mjs`: bricht nach 12 Wächtern mit einem Zeitüberschreiten ab.

## Proben

`npm test` (446 grün) · `tests/smoke_neu_spracherkennung.mjs` 27 grün · `tests/smoke_spracherkennung.mjs` 14 grün je Stufe.
Für die beiden Browser-Proben mit echtem Whisper: `npm i @huggingface/transformers@4.3.2` in einem Arbeitsordner, Modelle einmal laden
(z. B. mit Node und `env.cacheDir`, Netz: huggingface.co und us.aws.cdn.hf.co; Node braucht `NODE_USE_ENV_PROXY=1`), Aufnahme
`russian-audio.wav` aus `Xenova/transformers.js-docs`.
