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

## Runde AM · 21.12.2026 · Kern 0.51.0 → 0.52.0, PWA 0.37.0 → 0.38.0 (Paket K: Einkaufsliste mit Läden als eigene Listen, Mitscrollen)

- **Gelesen:** euer `docs/ABGLEICH_REZEPTBUCH.md` (Runde 27/26, Paket H/G) – nichts davon widerspricht diesem Paket. Runde AL/AK (J, L) sind im Mixarium
  noch nicht nachgezogen; der Pin 0.52.0 bringt ihre Kern-Teile mit (geprüft: Mixarium `npm test`, Bibliothek, Tresor-Ordner, Datei, Text-Teilen grün).
- **Klaus (21.12.2026):** beim Ziehen scrollte die Liste nicht mit (bei langer Liste nichts nach oben zu setzen) · *„Fischgerichte … im Fischladen …
  einzelne Zutaten per Drag and Drop herauslösen … in den neuen Laden … auch die Reihenfolge … containerübergreifend.“*
- **Kern (per Pin):** neu `modell/laeden.mjs` (`aufteilen`, `zeileVerschieben`, `zeilenInLaden`, `ladenNeu`, `ladenUmbenennen`, `ladenLoeschen`, `ladenVon`,
  `gruppeVon`, `ladenMit({ gruppen })`); in `modell/einkauf.mjs` nur `ladenListe`, `zuordnungAufraeumen` (Startweg). Daten neben der Liste:
  `zuLaden`, `zuGruppe`, `reihen` – die Posten nennt der Kern nur beim Schlüssel (Mixarium: `String(p.id)`). `druckListe` kennt `abschnitt`.
- **App (beide, im selben Paket gebaut):** Läden als Spalten (breit) bzw. untereinander (schmal), Posten ziehen (Laden, Gruppe, Stelle; Maus sofort,
  Finger 350 ms), Notieren je Laden mit Mikrofon, ✎ Umbenennen/Löschen, Druck und Teilen nach Läden, Rand-Mitscrollen auch fürs Gruppen-Ziehen
  (Warengruppen, Kategorien, Ordner). Alles lädt erst mit der Liste (`neu/einkauf-ziehen.mjs`, `neu/einkauf.css`) – Lighthouse sonst schlechter.
- **Nur hier:** ein Gericht oben (`quelle-chip`) auf einen Laden ziehen → alle seine Zutaten dorthin. Das Mixarium hat keine Gericht-Kärtchen über der Liste.
- Proben: `test/kern-einkauf-laeden.test.js`, `tests/smoke_neu_einkauf_laeden.mjs`, `tests/gegenprobe_einkauf_laeden.mjs` (Zahlen in CLAUDE.md). ⚠ Am Gerät nicht gemessen.

## Runde AL · 21.12.2026 · Kern 0.50.0 → 0.51.0, PWA 0.36.0 → 0.37.0 (Paket J: Bibliothek nachschärfen, mit Nachtrag)

- **Gelesen:** euer `docs/ABGLEICH_REZEPTBUCH.md` konnte diese Sitzung NICHT lesen (Zugriff aufs Mixarium-Repo war nicht freigegeben). Bitte prüft
  diese Runde gegen eure letzte.
- **Klaus (21.12.2026):** 5 Sicherheitskopien **je Buch** statt 5 insgesamt · kein leeres Buch von selbst (Start öffnet das zuletzt bearbeitete) ·
  beim Einlesen einer Komplett-Sicherung mit Tresor-Ordner zuerst die Frage „In die Bibliothek übernehmen“ oder „Zu „<Buch>“ dazunehmen“.
- **Kern (bitte per Pin übernehmen):** `oberflaeche/tresorordner.mjs` `kopienWeg` gruppiert nach Buch (`kopieBuch(name)`, Groß/Klein egal), je Buch
  `KOPIEN_BEHALTEN` = 5 · `buchNameAusDatei(datei)` (ohne .json, „(auto)“, „(kopie)“, Datum mit Uhrzeit, „ (2)“) · `freierBuchName(name, buecher)`
  („Kuchen (2)“, nie überschreiben).
- **App (Rezeptbuch, `neu/app.mjs`):** `dateiFrage(eingang, herkunft, datei)` → mit Tresor-Ordner `einleseFenster`: Titel „„Kuchen“ einlesen – 24 Rezepte“,
  Knopf „In die Bibliothek übernehmen“ (klein: „Wird ein eigenes Buch „Kuchen“. „<offenes Buch>“ bleibt, wie es ist.“), Knopf „Zu „<offenes Buch>“
  dazunehmen“ (ohne Buch: „Zu meinen Rezepten dazunehmen“), Abbrechen, ganz unten Textlink „Stattdessen ersetzen …“ → Rückfrage „Wirklich ersetzen?“.
  Gilt für Dateiwahl, „Öffnen mit“ und Tresor-Liste. Einzeldateien (`einzeln`) und Geräte ohne Ordner gehen den alten Weg. Das neue Buch wird aus der
  Datei gebaut (`fuehreZusammen` auf einen leeren Zustand, `ersetzen`) und nur in `Bibliothek/` geschrieben – das offene Buch bleibt offen.
- **Mixarium:** dasselbe Fenster mit „Getränke“ statt „Rezepte“; der Start öffnete hier schon immer das zuletzt bearbeitete Buch (E.buch bleibt im
  Speicher der App) – bitte bei euch mit einer Probe sichern. Proben hier: `test/kern-bibliothek.test.js` (+1), `tests/smoke_neu_einlesen.mjs`,
  `tests/gegenprobe_einlesen.mjs`.

- **Nachtrag (Klaus 21.12.2026, PWA 0.37.0, Kern 0.51.0):** In der Bibliothek erscheinen NUR Bücher, und nirgends steht „json“. Die Fenster werden gestrafft.
  Die Navi-Zahl steht neben dem Symbol; das ist nur hier, bei euch ist es seit Paket G richtig.
- **Was das Mixarium nachziehen muss (Schritt für Schritt):**
  1. **Kern-Pin** `node tools/kern-nachziehen.mjs ../Mein-Rezeptbuch` (0.51.0). Darin: `kopienWeg` je Buch, `kopieBuch`, `buchNameAusDatei`, `freierBuchName`,
     `bibliothekListe` ohne Kopien und ohne „(auto)“.
  2. **Einlese-Fenster** in `neu/app.mjs` wie hier (`dateiFrage` → `einleseFenster` / `dateiFrageAlt`; Aktionen `ein-bib`, `ein-dazu`, `ein-ersetzen`):
     - Kopf in einer Zeile: `<h2 class="imp-kopf bib-fkopf" id="ein-titel">` + `<span class="bib-vor">Bibliothek · </span>„{0}“ einlesen – {1}`, **ohne Dateinamen**.
     - Texte mit „Getränke“ statt „Rezepte“: „{0} Getränke“, „Wird ein eigenes Buch „{0}“. Deine Getränke bleiben, wie sie sind.“,
       „Zu meinen Getränken dazunehmen“, „Die {0} Getränke kommen zu deinen dazu.“, „„{0}“ liegt jetzt in der Bibliothek · {1} Getränke“, Rückfrage
       „Die {0} Getränke in „{2}“ werden durch die {1} aus der Datei ersetzt. …“.
     - Aufrufer: Dateiwahl (`dateiFrage(eingang, '', d.name)`), „Öffnen mit“ (`e.name`), Tresor-Liste (`toLesen`). „Aus dem Tresor holen“ in den Ersten
       Schritten bleibt beim alten Fenster (`toLesen(…, true)`).
  3. **Fenster der Bibliothek straffen** (`neu/bibliothek.mjs`): Helfer `kopf(sym, text)` (eine Zeile, „Bibliothek · …“, am Handy nur „…“) und
     `namensFeld(id, wert, platzhalter)` (kein „Name“ davor, `aria-label` „Name des Buches“, volle Breite, `app.mik('#id')`; dafür `mik` an
     `bibliothek({…})` geben). Betrifft „Neues Buch“, „Umbenennen“ (Kopf „„{0}“ umbenennen“) und das Fenster nach einem Tipp aufs Buch.
     CSS: `.bib-fkopf`, `.bib-vor` (≤ 479 px aus), `.bib-feld`, `.mitmik:has(input) .mik` (senkrecht mittig).
  4. **Texte** in `neu/sprachen/*` (bei uns 17 neue Schlüssel; „Buch umbenennen“ und der alte Hilfetext „Sichern“ fallen weg).
  5. **Proben**: Kern-Tests kommen mit dem Pin. Browser-Probe nach `tests/smoke_neu_einlesen.mjs`, ohne Teil F (Navi):
     - kein „json“ im sichtbaren Text (Fenster, Navi-Liste, Meldung) · eine Kopie in `Bibliothek/` erscheint nicht als Buch;
     - Kopf einzeilig bei 1280, bei 360 nur „Neues Buch“ · Mikrofon im Feld · keine Beschriftung „Name“;
     - Neustart: dasselbe Buch offen, dieselben Getränke, kein leeres Buch von selbst.
     Gegenprobe nach `tests/gegenprobe_einlesen.mjs`.
