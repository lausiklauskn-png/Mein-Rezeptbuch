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

## Runde Z · 08.12.2026 · Kern 0.43.2, PWA 0.28.2 (Wochenplan ohne verwaiste Kennungen)

- Klaus: *„… dass wir das gar nicht erst von vornherein Konflikte erzeugen, wenn wir sie jetzt schon wegräumen können.“* Ein gelöschtes
  Rezept blieb als Kennung im Wochenplan, in den Portionen und in der Einkaufsliste liegen (unsichtbar, `.map(rezept).filter(Boolean)`).
- **Kern:** `planAufraeumen(plan, portionen, da)` in `modell/plan.mjs` (ohne Waisen dieselben Objekte zurück). Probe `test/kern-plan-aufraeumen.test.js`.
- **App:** `verwaisteWeg()` in `ergaenze()` (beim Start, danach gleich gespeichert) und bei jedem Löschen (einzeln, mehrere im Baum, Beispiele).
  „Rückgängig“ bringt Plan, Portionen und Einkauf mit zurück (`standVorher`/`standZurueck`). Beim Zusammenführen von Doppeln wandert der Platz im
  Plan auf das bleibende Rezept (`umhaengen`).
- **Fürs Mixarium:** dieselbe Lücke (`ed-loeschen` räumt nur die Anlässe). Die Hauptsitzung zieht es nach dem Merge der Quanto-Übernahme nach.
- Probe `tests/smoke_neu_plan_aufraeumen.mjs` 14 grün; Gegenprobe von Hand: 4 Sabotagen, alle rot. ⚠ Am Gerät nicht gemessen.

## Runde Y · 07.12.2026 · Kern 0.43.0, PWA 0.28.0 („Quanto costa?“ – Kostenrechner je Rezept, Bons vom Scanner)

- **Gelesen:** eure Runde 16 (QR-Paket, Startgeschenk mit Vorschau). Nichts davon verlangt hier eine Änderung.
- **Klaus (01.12.):** Rechner-Knopf an jedem Rezept (nur Symbol ＋ − × ÷, „Quanto costa?“ nur als Hinweis), eigenes Fenster je Rezept, Mengen folgen
  den Portionen, nur der verbrauchte Anteil zählt, am Rezept nur der Wert („Kosten 15,00 € · 5 Portionen · 3,00 € pro Portion“), Verlauf mit Datum
  und Veränderung, im Druck und Wochenplan abwählbar, **Baustein im Kern, später fürs Mixarium**. **Klaus (07.12.):** kein Handyfoto; Bons vom
  Epson-Scanner als durchsuchbares PDF oder .txt in `Tresor/Bons/` oder über „Teilen“/„Öffnen mit“; danach nach `Tresor/Bons/erledigt/`.
- **Kern 0.43.0 (bitte per Pin übernehmen, alles app-neutral):**
  - neu `modell/kosten.mjs`: `leseEinkauf` (gesprochen/getippt), `zuordnen` (gleich/Teilwort = sicher, Marke/Sorte über `VERWANDT` nur Vorschlag),
    `rechne`, `zutatKosten` (g/ml/Stück, EL/TL/Prise geschätzt, fehlt die Packung: `fehlt:'packung'`), `preisSetzen`, `verlaufMerken`, `kostenWerte`,
    `preisVerlauf`, `letzterPreis`, `packungAus`. Am Rezept `r.kosten = { preise, verlauf, druck, plan }` (bleibt in Sicherung/Tresor, NICHT im QR).
    Fürs Mixarium: `VERWANDT` und `STUECK_G` sind küchenlastig – Getränke-Wörter (Limette, Rum …) bei Bedarf im Kern ergänzen, nicht in der App.
  - neu `import/bon.mjs`: `leseBon` (Regeln ohne KI: „2 x“, Gewicht, Rabatt, Pfand/Tüte = gehört zu keiner Zutat, nach SUMME Schluss), `pdfText`
    (nur Textebene, `isEvalSupported:false`), `kiAuftrag`/`kiAntwort` (nur Text, alles Vorschlag).
  - `oberflaeche/tresorordner.mjs`: `bons`, `bonListe`, `bonLies`, `bonErledigt` – Ordner `Bons` liegt **direkt im Tresor** (für alle Apps derselbe).
    Türen neu: `liste(ordner, endungen)`, `liesDaten`, `verschiebe`. Eine ältere Tür ohne diese meldet `bons:false`.
  - `oberflaeche/dateiausgabe.mjs`: Eingang aus der APK kann `{ name, typ, bytes }` (PDF) sein. `ausgabe/druck.mjs`: Option `kosten` (fertiger Text).
    `oberflaeche/symbole.mjs`: `rechner`. `sprachen/schluessel.mjs`: `BON_ENDUNGEN` in KEIN_PAAR.
- **Android (byte-gleich, bitte übernehmen):** `TresorOrdnerPlugin.java.vorlage` (+ `liesDaten`, `verschiebe`, `liste` mit `endungen`, nur json/pdf/txt;
  `moveDocument` erst ab Android 7) · `AppDateiPlugin.java.vorlage` (PDF als `b64`, geteilter Text ohne Datei) · `nachbessern.mjs` Schritt 10
  (zwei weitere intent-filter VIEW/SEND für application/pdf und text/plain, eigene Prüfung). Damit erscheint die App bei „Öffnen mit“ für PDFs.
- **Windows:** `pfad.cjs` (`tresorEndungen`, `tresorVerschieben`, `TRESOR_ENDUNGEN`), `haupt.cjs` (`liste ?endungen=`, `datei` liest .pdf/.txt,
  schreiben/löschen weiter nur .json, `POST verschiebe?von=&nach=`). Keine Dateizuordnung für .pdf/.txt (wäre übergriffig) – unter Windows über den Ordner.
- **App:** `neu/kosten.mjs` (Fenster, wird erst beim Tipp geladen), `app.mjs`: Knopf, Wert, Druck, Wochenplan (+ Woche), Eingang, „1 neuer Bon“
  (im Leerlauf und beim Zurückkommen, `E.bonsGesehen`). Lighthouse unverändert (siehe CLAUDE.md).
- Proben: `test/kern-kosten.test.js`, `test/kern-bon.test.js`, Ergänzungen in `kern-tresorordner`, `paket-android-teilen`, `paket-windows-dateien`;
  `tests/smoke_neu_kosten.mjs` (echte PDF mit Textebene aus pdf-lib, .txt, gestellter Ordner, gestellte KI, APK), Gegenprobe `tests/gegenprobe_kosten.mjs`.
  ⚠ Am Gerät, unter Windows und mit echten Epson-Bons nicht gemessen.
- **Nachtrag Kern 0.43.1 (euer Hinweis zur Einzeldatei):** gelöst im Kern statt in der App – `schreibeEinzeln` schreibt `einzeln: true` ohne
  menu/einkauf/plan/planPortionen/notizen; `lies()` erkennt die Marke und Dateien aus 0.27/0.28 an ihrer Form (`istEinzeln`); `fuehreZusammen`
  „ersetzen“ mit Einzeldatei ersetzt nur die Rezepte, alles andere bleibt, Ordner/Kategorie des Rezepts kommen dazu. Damit könnt ihr eure
  App-Lösung in `neu/tresor-ordner.mjs` auf den Kern umstellen (Anlässe = eure Ordner-Events, bleiben ebenso).
