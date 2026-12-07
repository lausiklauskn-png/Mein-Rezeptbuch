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
