# Bauregel: Vektoren der Bedeutungssuche behalten und nur den Unterschied nachlesen

Für alle Apps mit Bedeutungssuche (Mein Rezeptbuch, Mein Mixarium, Privatakte, Familienakte, Datei-Organizer …).
Entstanden am 26.12.2026 aus Klaus' Befund in der Rezeptbuch-APK und seinem Auftrag: *„Es muss funktionieren.“*
Die Vektoren sollen den Neustart überleben, und nachgelesen wird nur der Unterschied, wie bei einer Synchronisation.

Vorbild im Code: `kern/suche/vektorspeicher.mjs` (Küchen-Kern). Benutzt wird er in `neu/sinn-lesen.mjs` von Mein Rezeptbuch und Mein Mixarium.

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
- die Art des Texts (`passage`).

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

## 10 · Grenzen, ehrlich

- Am Gerät ist nichts gemessen, nur im Browser des Testbehälters.
- Der Fingerabdruck deckt nur, was in den Suchtext eingeht. Ändert sich das Verfahren des Suchtexts (`passage()`), ändern sich alle Fingerabdrücke, und alles wird einmal neu gelesen. Das ist gewollt.
- Mehrere Fenster derselben App teilen sich den Speicher; das letzte Schreiben gewinnt. Ein Eintrag ist danach höchstens veraltet, nie falsch: Sein Fingerabdruck stimmt dann nicht, und er wird neu gelesen.
