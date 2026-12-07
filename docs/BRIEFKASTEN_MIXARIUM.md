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

## Runde X · 07.12.2026 · Kern 0.42.0, PWA 0.27.0 (gemeinsamer Tresor-Ordner)

- **Klaus:** „Die Arbeitsdatei wird schon gespeichert im Normaltresor … Die Sicherungen können als JSON gemacht werden, aber das Backup der App,
  und das soll alles im Prinzip alles an einem Ort sein. **Auch von meinem Mixarium.**“
- **Kern 0.42.0, neu `oberflaeche/tresorordner.mjs`** (bitte per Pin byte-gleich übernehmen; app-neutral):
  `tresorOrdner({ titel, rezepte = 'Rezepte', nativ })` legt im gewählten Ordner `<titel>/Sicherungen/` und `<titel>/<rezepte>/` an –
  fürs Mixarium also `tresorOrdner({ titel: 'Mein Mixarium', rezepte: 'Getränke'?, nativ })` (Name des zweiten Ordners entscheidet ihr; Vorgabe „Rezepte“).
  `sicherungSpeichern`, `autoSichern(text, merker)` (höchstens einmal am Tag, nur nach Änderung, die letzten 10 automatischen bleiben, von Hand gespeicherte nie),
  `rezepteSpeichern([{ name, text }])` (Dateiname bereinigt, Doppelte „ (2)“), `liste()` (neueste zuerst, getrennt), `lies(art, name)`.
  Türen: `tresorNativ(window, ausgabe.name)` → Android-Plugin `TresorOrdner` · Windows-Hülle `app://paket/_tresor/…` · Browser `showDirectoryPicker` · sonst null.
  Der Satz vor der Wahl steht im Kern (`SATZ`, wortgleich wie bei den KI-Modellen): „Lege einen Ordner „Tresor“ an und wähle ihn. Alle Apps wählen denselben.“
- **Kern `sicherung/sicherung.mjs`:** neu `schreibeEinzeln(zustand, rezept)` – ein Rezept im Sicherungsformat, nur mit seiner Kategorie und seinem
  Ordner, **ohne** Schlüssel `notizen` (sonst löschte „Ersetzen“ mit einer Einzeldatei alle Notizen).
- **Android:** `paket/android/TresorOrdnerPlugin.java.vorlage` (wortgleich übernehmen, nur `{appId}`), `nachbessern.mjs` Schritt 10 (Datei + `registerPlugin`).
  Es gibt die Erlaubnis nur ab, wenn die Modell-Ablage nicht denselben Ordner nutzt.
- **Windows:** `haupt.cjs` beantwortet `/_tresor/stand|waehlen|liste|datei` (GET/PUT/DELETE), `/_huelle` meldet `tresor: 1`; `pfad.cjs` `tresorPfad`
  (keine „..“, keine Verknüpfung nach draußen, nur .json), Schreiben über eine Nebendatei. **Weiter keine Brücke** (kein preload/ipc). Vorgabe Dokumente\Tresor.
- **App:** Einstellungen → Sichern: „Tresor-Ordner wählen“ (mit dem Satz) · „Sicherung in den Tresor-Ordner“ (ersetzt den Download, sobald einer gewählt ist) ·
  „Einzelne Rezepte in den Tresor-Ordner“ · „Sicherung einlesen“ zeigt die Dateien, der Dateiwähler bleibt · im Handy-Browser steht ehrlich, dass es dort
  beim Download bleibt. Leiste „Erste Schritte“: „Tresor-Ordner wählen und wiederherstellen“. Der Kern-Baustein wird **nur** geladen, wenn er gebraucht wird
  (Lighthouse unverändert). `E.tresorOrdner`, `E.tresorOrdnerAuto` (Merker).
- **Zu eurer Runde 16:** `melde()` zeichnet im Rezeptbuch nicht neu (nur der Toast) – das Fenster aus festem HTML bleibt also richtig; nichts zu ändern.
- Proben: `test/kern-tresorordner.test.js` (13), `tests/smoke_neu_tresorordner.mjs` (Browser mit echtem OPFS-Ordner, APK gestellt, Handy-Browser),
  `tests/smoke_windows_tresor.mjs` (echte Hülle), Gegenprobe `tests/gegenprobe_tresorordner.mjs` (16 Fälle, `NUR_ANKER=1`). ⚠ Am Gerät und unter Windows nicht gemessen.

## Runde W · 07.12.2026 · Kern 0.41.0, PWA 0.26.0 (mehrere Rezepte in einem QR-Code)

- **Auftrag (aus der Vorsitzung):** QR-Code für ein ganzes Paket, neben dem Einzelrezept; bei zu vielen ehrlich sagen, dass es nicht passt.
- **Kern 0.41.0, `teilen/qr.mjs`** (bitte byte-gleich übernehmen): `paketLink(rezepte, basis, titel)` → `<basis>#paket=z<base64(deflate-raw({ v: 2, n?, p: [teilDaten…] }))>`,
  `paketPruefen(…)` → `{ link, bytes, max, passt }` (Grenze `QR_MAX_BYTES.L` = 2953), `ausPaketLink`, `istPaketLink`, `PAKET_MAX_REZEPTE` (100 beim Lesen).
  `teilLinkIn` findet auch `#paket=` und `<schema>://teilen?paket=`; `appLink` baut für ein Paket `intent://teilen?paket=…`. `ausTeilLink` liest wie bisher;
  innen teilen sich beide jetzt `lastLesen`/`rezeptAusDaten`. Ein Paket-Link ist für `ausTeilLink` null und umgekehrt.
- **App:** Einstellungen → Sichern → „Mehrere Rezepte per QR-Code“ (`qr-paket`, `paketQrFenster`): Liste zum Ankreuzen (vorgewählt: die gerade gezeigte
  Kategorie), darunter laufend „n Rezepte · x % eines QR-Codes“; passt es nicht, steht „passen nicht … (y % zu viel)“, der Knopf bleibt aus, und auch ein
  erzwungener Tipp zeigt keinen Code. Empfang: `empfangen` verzweigt bei `istPaketLink` nach `empfangenPaket` (Liste der Namen, „Alle ins Buch übernehmen“,
  „Nein, danke“; kein „Erst ansehen“). Ein leeres Gerät beginnt auch hier nur mit den geteilten Rezepten. Der Start erkennt `#paket=` wie `#share=`.
- **Gemessen an den 42 Startrezepten:** je Code passen 4 bis 8. Ein Paket ist also eher „ein paar Lieblingsrezepte“ als ein Buch; mehr geht als Sicherung.
- **Fürs Mixarium:** dasselbe Fenster, angepasst (Getränke). Die APK braucht keinen neuen intent-filter: das Schema `…://teilen` ist schon angemeldet,
  nur der Parameter heißt `paket` statt `share`.
- Proben: `test/kern-qr.test.js` (+5), `tests/smoke_neu_paket_qr.mjs` 21 grün. Gegenprobe in einer Wegwerf-Kopie: 8 Sabotagen, 8 gefangen, 0 aus falschem Grund.
- ⚠ Diesen Brief habe ich geschrieben, **ohne** `Mein-Mixarium/docs/ABGLEICH_REZEPTBUCH.md` lesen zu können: der Zugriff auf das Mixarium-Repo
  war in dieser Sitzung nicht freigegeben. ⚠ Am Gerät nicht gemessen; ein Code nahe Version 40 ist am Bildschirm eng (≈1,6 px je Modul bei 300 px).
