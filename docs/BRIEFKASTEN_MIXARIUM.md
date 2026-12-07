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

## Runde V · 07.12.2026 · PWA 0.25.0, Kern unverändert 0.40.0 (Schritt 3.3: Erste Schritte und „Rezepte holen“)

- **Klaus:** „Wenn die App installiert wurde, egal wie, soll oben erst einmal eine Leiste entstehen. Wie möchtest du Rezepte haben? …
  vorgekaut mit Button … Wenn man keine Rezepte haben will, dann kann man das auch wegklicken … aus den Einstellungen … für Spätentschlossene.“
- **Leiste „Erste Schritte“** (`ersteHtml`, `#erste`, Buttons `.erste-k`) oben auf dem Start, unter der Suche:
  - mit Beispielen: Geschenk behalten · Mehr Rezepte holen · Sicherung einlesen · Leer anfangen;
  - ohne Beispiele: Geschenkbuch · Mehr Rezepte holen · Sicherung einlesen · Selbst anfangen.
  - × blendet aus (`E.erste = 'weg'`). Einstellungen → **Rezepte holen** (früher „Beispiele“) → „Erste Schritte zeigen“ holt sie zurück.
  - Ohne Wahl steht sie, solange es keine eigenen Rezepte gibt; „behalten“ oder eine Sicherung lassen sie von selbst verschwinden.
- **„🎁 Rezepte holen“** (`paketeFenster`): alle Pakete des Katalogs für diese Ausgabe (`fuer` oder `beispiele`), auch Food-Zine.
  Mit Prüfsumme (`paketLaden`).
- **Katalog von der öffentlichen Adresse:** In APK und Windows holt die App `KATALOG.json` zuerst von `new URL('../beispiele/', teilen.webAdresse)`,
  ohne Netz aus dem Paket. Ein Paket, das nach dem Bau dazukommt (Klaus: künftig Torten, Sushi …), erscheint ohne neue App.
- **Fürs Mixarium:** dasselbe, angepasst. Dort gibt es kein „Beispiele übernehmen“, und das Geschenk sind die 13 Getränke & Fingerfood mit Bildern.
- Proben: `tests/smoke_neu_erste.mjs` 20 grün (APK nachgestellt, mit Paket nach dem Bau und kaputter Prüfsumme). Gegenprobe von Hand:
  5 Sabotagen, 4 rot. ⚠ „× speichert nicht selbst“ bleibt grün, weil die App beim Start ohnehin bald speichert (benannte Grenze).
  `smoke_neu` und `smoke_neu_sprache` erwarten den neuen Gruppennamen. ⚠ Am Gerät nicht gemessen.
