# Bauregel: Vektoren der Bedeutungssuche behalten und nur den Unterschied nachlesen

Für alle Apps mit Bedeutungssuche (Mein Rezeptbuch, Mein Mixarium, Privatakte, Familienakte, Datei-Organizer …).
Entstanden am 26.12.2026 aus Klaus' Befund in der Rezeptbuch-APK und seinem Auftrag: *„Es muss funktionieren.“*
Die Vektoren sollen den Neustart überleben, und nachgelesen wird nur der Unterschied, wie bei einer Synchronisation.

Vorbild im Code: `kern/suche/vektorspeicher.mjs` (Küchen-Kern). Benutzt wird er in `neu/sinn-lesen.mjs` von Mein Rezeptbuch und Mein Mixarium.

> **Einzige Quelle wird Sage `docs/BAUREGEL_BEDEUTUNGSSUCHE.md`.** Ist sie dort auf main, bleibt hier nur ein Verweis mit dem sha der Quelle.
> **Modul 03** ist in Sage repariert (#1226 @ b1aeb56a, Prüfung läuft). Die Apps ziehen den Kanon nach (`sbkim/03_embedding.js` byte-gleich),
> **sobald er auf Sage main ist**, nicht vorher. Bis dahin fängt die App-Seite (Abschnitt 10) das Hängen selbst ab.

## 1 · Warum

Ohne Speicher rechnet die App nach jedem Neustart **alle** Einträge neu: auf dem Tablet sind das Minuten.
Scheitert das Rechnen still, ist der Index leer, und die Suche findet nichts. Genau das sah Klaus.
Mit Speicher kostet ein Neustart nichts; gemessen sind **313 ms für den Abgleich von 2800 Einträgen**, im Browser des Testbehälters.
Gerechnet wird nur, was neu ist oder sich geändert hat.

## 2 · Ablage

- **IndexedDB, eigene Datenbank je App bzw. Ausgabe.** Der Name folgt den übrigen Speicher-Schlüsseln der App, im Rezeptbuch etwa `KuechenKern-vektoren-<ausgabe>`.
  - Apps auf demselben Ursprung (z. B. `…github.io`) dürfen sich die Datenbank **nie** teilen.
- **Je Eintrag eine Zeile, Schlüssel ist die Kennung des Eintrags (uid):**
  - `{ uid, fp, vec, m }`
  - `fp` ist der Fingerabdruck des Suchtexts, `vec` ein `Float32Array` mit der Länge der Modell-Dimension (e5-small: 384), `m` die Modellkennung.
- **Nie in Sicherung, Tresor-Export oder QR-Code.** Die Vektoren werden auf jedem Gerät selbst gerechnet: Sie sind groß, und sie hängen am Modell.
  Die Probe prüft, dass im Zustand der App kein Vektor liegt.
- Die Datenbank kann fremd angelegt sein, ohne Tabelle. Dann wird die Tabelle mit einer höheren Fassung **nachgerüstet**, statt dass die App „Speicher voll“ meldet. Dafür gibt es eine Probe.

## 3 · Fingerabdruck

- **Apps ohne Tresor** (Rezeptbuch, Mixarium): SHA-256 über genau den Text, der eingebettet wird, also `passage(eintrag)`.
  Ändert sich etwas, das in den Suchtext eingeht (Name, Zutat, Kategorie, Merkmal), ändert sich der Fingerabdruck.
- **Apps mit Tresor oder Akten** (Privatakte, Familienakte …): siehe § 8. Dort reicht ein bloßer SHA-256 nicht.

## 4 · Modellkennung

Die Kennung muss sich ändern, **sobald sich das Modell ändert**. Hinein gehören:

- der Modellname, etwa `Xenova/multilingual-e5-small`;
- der feste Stand (Revision) und der SHA-256 der Modelldatei, aus dem Pin der Modell-Ablage;
- die Fassung der Rechenbibliothek (transformers.js), denn sie bestimmt Zerlegung und Rechnung;
- die **Länge des Vektors** (`dim384`), die Quantisierung (`q8`) und die **Fassung des Präfixes** (`praefix-e5-1`: „passage: “ / „query: “);
- die Art des Texts (`passage`).

Küchen-Kern heute: `Xenova/multilingual-e5-small@761b726dd34f#f80102d3f2a1229f|dim384|q8|praefix-e5-1|transformers-2.17.2`.

**Regeln, unabhängig vom Modell** (abgestimmt mit der Workflow-Hauptsitzung; Vorbild Familienakte `app/private-meaning-index.ts`, `sameModel`):

- Die Kennung kommt aus der **geprüften Prüfsumme** der geladenen Datei, nicht nur aus dem Namen. Gefahr: eine neue Revision im selben Ordner.
  Gibt es keinen Pin, gehört der SHA-256 der Gewichtsdatei hinein.
- **Nie zwei Modelle mischen.** Stimmt Kennung oder Länge nicht, wird der Eintrag verworfen und neu gelesen. Eine andere Länge ist nie „dasselbe Modell“.
- **Bestand ohne Kennung** (alte Einträge) gilt als das heutige e5-small `761b726d`, Länge 384. Im Kern: `(e.m ?? MODELL_KENNUNG) !== kennung`.
- Beim Wechsel der Stufe (small → base → large) bleiben die alten Vektoren stehen, **bis die neuen fertig sind**.
- Gemeinsamer Ordner „KI-Modelle“: Ein anderes Modell dort darf nie still als dasselbe zählen. Darum Prüfsumme, nicht Ordnername.

**Modellliste (Stand 26.12.2026):**

| App | Modell | Revision | Datei, Größe, SHA-256 | Länge |
|---|---|---|---|---|
| Mein Rezeptbuch, Muttis, Mein Mixarium, Workflow PDF | Xenova/multilingual-e5-small | 761b726dd34fb83930e26aab4e9ac3899aa1fa78 | onnx/model_quantized.onnx, 118 308 185 B, f80102d3…c193 | 384 |
| Familienakte, Private Brain Pro (Stufe base) | e5-base | 1ec92430… | – | 768 |
| Familienakte, Private Brain Pro (Stufe large) | e5-large | 00fc3aeb… | – | 1024 |

Ordner: `KI-Modelle/Bedeutungsmodelle/Xenova/multilingual-e5-small/`.
⚠ **Rezeptbuch und Mixarium: mit Ablage (APK) genau diese Revision, per SHA-256 geprüft. Ohne Ablage lädt Modul 03 vom Stand „main“ bei
Hugging Face, ohne Revision.** Die Kennung nennt trotzdem 761b726d; ändert jemand „main“, merkt sie es nicht (Grenze unten).

**Andere Kennung:** Alles wird verworfen und einmal neu gelesen, mit der Meldung *„Neues Sprachmodell – alle Einträge werden einmal neu gelesen“*.

⚠ **Fehlerquelle:** Die Fassung der Bibliothek steht doppelt, in der Kennung und im Lader (Modul 03). Eine Probe muss darauf bestehen, dass beide gleich sind.
Sonst blieben nach einem Wechsel alte Vektoren stehen.

⚠ **Grenze:** Ohne Modell-Ablage lädt Modul 03 vom Stand „main“ bei Hugging Face. Ändert jemand dort die Datei, merkt die Kennung das nicht.
Mit Ablage wird die Datei per SHA-256 geprüft.

## 5 · Abgleich (beim Start, beim Einschalten, vor jeder Suche)

1. **Vorbereiten:** alle Einträge aus dem Speicher laden, dann für jeden aktuellen Eintrag den Fingerabdruck rechnen.
   - `zuLesen` = Einträge ohne gespeicherten Vektor oder mit anderem Fingerabdruck.
   - Dabei wird **nicht** gerechnet und **kein** Modell geladen.
2. **Ist `zuLesen` 0:** Den Index aus dem Speicher bauen, ohne Modell und ohne Ladebalken, dann nur der Abschluss *„Sinn-Suche bereit · 43 Rezepte“*.
   - Das Modell lädt erst, wenn jemand sucht, für den Fragevektor.
3. **Ist `zuLesen` > 0:** Das Modell laden, nur diese Einträge einbetten und den Fortschritt über genau diese zeigen: *„2 neue/geänderte Rezepte werden gelesen: 1“*.
4. **Gelöschte Einträge** werden aus dem Speicher entfernt.
5. **„Neu lesen“ beim Einschalten** heißt Abgleich: Fingerabdrücke vergleichen, nicht alles neu einbetten.
6. **Beim Start** liest die App nur, wenn kein Download nötig ist:
   - entweder ist alles im Speicher,
   - oder das Modell liegt schon auf dem Gerät (Ablage oder Cache).

## 6 · Schreiben und Fehlerfall

- **Gebündelt und blockweise:** eine Transaktion je 25 Einträge (`BLOCK`), nicht je Eintrag einzeln.
  - Wird das Lesen abgebrochen (App zu, Neuladen), beginnt es beim nächsten Mal **nicht von vorn**.
  - Gemessen: Abbruch nach 30 Einbettungen, im Speicher lagen 25, danach wurden nur die übrigen 17 gerechnet.
- **Ein Eintrag, dessen Einbetten scheitert, wird nicht gespeichert.** Er bleibt „fehlt“ und wird beim nächsten Mal wieder versucht.
- **Ein beschädigter oder fremder Eintrag wird verworfen, nie benutzt.** Das gilt für falsche Länge, NaN, einen Vektor, der kein `Float32Array` ist, und einen Fingerabdruck, der kein Hex ist.
- **Speicher voll oder gesperrt:** Die App läuft weiter wie ohne Speicher, nur im Arbeitsspeicher. Sie sagt es **einmal**: *„Der Speicher des Geräts nimmt die Sinn-Suche nicht auf …“*.
- **Kein stilles Scheitern:**
  - Scheitern einige Einträge, erscheint eine Meldung mit Zahl und „Erneut versuchen“.
  - Scheitern alle, ist das ein Fehler und kein „bereit“.
  - Ein leerer Index gilt **nie** als bereit (`index.length`, nicht `index`).
  - Jede Suche hat eine Frist.

## 7 · Proben, die jede App braucht

| Probe | erwartet |
|---|---|
| Start mit allen Vektoren im Speicher | 0 Einbettungen, kein Modell, kein Ladebalken, „bereit · n“ |
| ein Eintrag geändert / ein neuer / ein gelöschter | genau 1 / 1 / 0 Einbettungen; der gelöschte ist aus dem Speicher |
| andere Modellkennung | alle neu, mit Meldung |
| gescheiterter Eintrag | nicht gespeichert, beim nächsten Start erneut versucht |
| kaputter Speicher (Länge, NaN, Typ) | verworfen, neu gelesen |
| Speicher voll (Quota) | läuft im Arbeitsspeicher, sagt es einmal |
| Abbruch mitten im Lesen | danach nur der Rest |
| fremd angelegte Datenbank ohne Tabelle | wird nachgerüstet |
| Vektoren im Zustand, in der Sicherung, nach draußen | nirgends |
| 2800 gestellte Einträge | Abgleich beim Start unter 1 s, Zeit nennen |
| Gegenprobe je Riegel | jeder Fall rot mit dem Namen seiner Zusicherung |

Im Rezeptbuch: `tests/smoke_neu_vektoren.mjs`, `test/kern-vektorspeicher.test.js`, `tests/gegenprobe_vektoren.mjs`.

## 8 · Apps mit Tresor oder Akten (Privatakte, Familienakte …)

Dort gilt mehr, und es weicht vom Rezeptbuch ab:

- **Abschnitte, Vektoren und Fingerabdrücke liegen nie lesbar in IndexedDB**, sondern nur versiegelt mit dem Tresorschlüssel.
  Auch ein Vektor verrät Inhalt, denn aus Vektoren lassen sich Texte teilweise zurückgewinnen.
- **Der Fingerabdruck ist ein HMAC** mit einem Schlüssel aus dem Tresor, kein bloßer SHA-256.
  Ein SHA-256 verrät, ob ein bestimmter Text vorhanden ist: Wer einen Satz vermutet, rechnet seinen SHA-256 und vergleicht.
  Ein HMAC ohne Schlüssel kann das niemand.
- **Gesperrter Tresor = kein Abgleich.** Der Speicher wird erst nach dem Entsperren geöffnet, und mit dem Sperren wird der Index im Arbeitsspeicher verworfen.
- Rezeptbuch und Mixarium haben keinen Tresor für ihre Rezepte. Dort ist der SHA-256 in Ordnung, und die Vektoren liegen unversiegelt.
  Das ist ein bewusster Unterschied, kein Versehen.

## 9 · Vorbild für das Fortsetzen mittendrin

Der Workflow-PDF-Kern speichert schon blockweise, mit einer Signatur je Dokument (`assets/app.js`: `vektorenNachholen`, `vektorenAusSpeicher`).
Das blockweise Schreiben hier folgt demselben Gedanken. Den Code dort habe ich in dieser Sitzung **nicht** gelesen, weil das Repo nicht angehängt war; es ist nur als Verweis genannt.

## 10 · Fristen: ein Wächter gegen Hängen, keine Grenze für die Dauer

- **Jedes** `await embedPassage` / `embedQuery` hat eine Frist. Ein Worker kann **nach** dem Laden sterben oder hängen (gesehen: Rezeptbuch-APK).
- **Frist je Einbettung 20 s**, gezählt in **Wachzeit**: ist die Seite verborgen (Standby, andere App), ruht die Uhr (`mitWachfrist`, `visibilitychange`).
- Das Lesen des ganzen Bestands hat **nie** eine Gesamtfrist. Es dauert, so lange es dauert.
- Die **Suchfrist 30 s** gilt nur für eine Suche (Frage einbetten und vergleichen), nie für das Lesen davor.
- Gemessen (echtes Modell, Node 22, Xeon 2,1 GHz, 4 Kerne): eine Einbettung im Median **17,9 ms** (7,3–38,0, 50 Texte); ein Fragevektor 4,6 ms;
  eine Frage gegen **2800** Vektoren (Modul 04 `match`) **6,77 ms**, `queryLocal` hybrid 15,3 ms. Am Tablet langsamer, nicht gemessen.
  Die Frist liegt also um drei Größenordnungen über der Arbeit.

**Hängt es:**
1. den alten Worker beenden (`alteWorkerBeenden`), dann Modul 03 **vom Gerät** neu laden, gleiche Quelle, und weiterlesen. Die App sagt es.
2. Hängt es wieder **und** kam das Modell aus dem Ordner: fragen *„Das Modell auf dem Gerät antwortet nicht. Neu aus dem Netz laden (ca. 120 MB)?“*.
   Ohne Ordner kommt das Modell ohnehin aus dem Netz, dann gibt es nichts zu fragen.
3. **Nie ungefragt herunterladen**, nie beim Start, nie im Hintergrund. Nach „Abbrechen“ geht nichts hinaus; die Meldung bietet „Erneut versuchen“.

## 11 · Die sieben Funde aus Workflow PDF (Zweig claude/kern-1.2.20-suche-frist @ 3a176486)

| # | Fund | Küchen-Kern |
|---|---|---|
| 1 | kein ungefragtes Herunterladen: erst vom Gerät, dann fragen | gebaut (Abschnitt 10) |
| 2 | Fristen in Wachzeit | gebaut (`mitWachfrist`, auch die Suchfrist) |
| 3 | alten Worker beenden, bevor neu geladen wird | gebaut (`frischLaden` → `alteWorkerBeenden`) |
| 4 | gescheiterte Einträge zählen und zeigen | gebaut (`korpus` fehler/fehlerText, Meldung mit Zahl) |
| 5 | Bestand ohne Kennung = heutiges Modell | gebaut (`e.m ?? MODELL_KENNUNG`) |
| 6 | Schreibfehler bei vollem Speicher nie still verschlucken | gebaut (einmal gesagt, weiter im Arbeitsspeicher) |
| 7 | ein Weg „Im Netz antworten“, der Vektoren vergleicht, muss die Kennung prüfen | **nicht vorhanden**: der KI-Richter schickt Text an die KI, vergleicht keine fremden Vektoren |

## 12 · Grenzen, ehrlich

- Am Gerät ist nichts gemessen, nur im Browser des Testbehälters und in Node.
- Ob das Hängen in Klaus' APK von Modul 03 kommt, ist nicht belegt. Die Frist fängt es ab, egal woher.
- Ein beendeter Worker rechnet nicht weiter; ein hängender, den wir nicht kennen (nicht über `new Worker` mit Blob angelegt), bleibt bis zum Neuladen der Seite.
- Der Fingerabdruck deckt nur, was in den Suchtext eingeht. Ändert sich das Verfahren des Suchtexts (`passage()`), ändern sich alle Fingerabdrücke, und alles wird einmal neu gelesen. Das ist gewollt.
- Mehrere Fenster derselben App teilen sich den Speicher; das letzte Schreiben gewinnt. Ein Eintrag ist danach höchstens veraltet, nie falsch: Sein Fingerabdruck stimmt dann nicht, und er wird neu gelesen.
