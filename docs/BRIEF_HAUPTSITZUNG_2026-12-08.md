# Brief an die nächste Hauptsitzung: Mein Rezeptbuch und Mein Mixarium (Stand 08.12.2026)

Die bisherige Hauptsitzung („Hauptsitzung Rezeptbuch – Import/Export workflow“, session_01PwFFRzphVXVPxE9DRMV8mH) hört
hier auf. Du übernimmst. **Du startest als Plansitzung:** zuerst sammelst du mit Klaus die Reparaturen und Verbesserungen,
die ihm aufgefallen sind, und schreibst daraus einen Plan. Gebaut wird erst, wenn Klaus den Plan freigibt.

## 0 · Dein Auftrag

1. **Fragen und sammeln.** Klaus hat die Apps gelöscht und neu installiert (unter anderem, um die neuen App-Zeichen zu prüfen).
   Frag ihn nach allem, was ihm dabei aufgefallen ist, ohne Lösungen vorwegzunehmen. Ordne es nach App (Rezeptbuch,
   Mixarium, beide) und Weg (PWA, APK, Windows).
2. **Prüfen statt raten.** Jeden Befund gegen `origin/main` nachsehen: Ist er schon behoben, gibt es eine Probe dafür, steht
   er in `CLAUDE.md` als benannte Grenze?
3. **Plan schreiben.** Je Befund: Ursache (gemessen oder als Vermutung benannt), Änderung, Probe, Gegenprobe, Aufwand.
   Reihenfolge: zuerst, was Daten verliert oder Klaus blockiert, dann Bedienung, dann Schönheit.
4. **Nach Freigabe** wie bisher: Nebensitzungen für abgegrenzte Pakete, die sich selbst mergen; du koordinierst und
   startest die Releases. Wird die Sitzung zu teuer, startest du eine Nachfolgerin mit Brief.

## 1 · Stand

| | PWA | Release (APK + Windows) | Kern |
|---|---|---|---|
| Mein Rezeptbuch | 0.28.2 · `lausiklauskn-png.github.io/Mein-Rezeptbuch/neu/` | [v0.28.2](https://github.com/lausiklauskn-png/Mein-Rezeptbuch/releases/tag/v0.28.2) | 0.43.2 |
| Mein Mixarium | 10.0.0-vor71 · `lausiklauskn-png.github.io/Mein-Mixarium/neu/` | [v10.0.71](https://github.com/lausiklauskn-png/Mein-Mixarium/releases/tag/v10.0.71) | 0.43.2 (Pin 3035339) |

Zuletzt gebaut (Einzelheiten je Abschnitt in `CLAUDE.md` beider Repos):
- Erste Schritte und „Rezepte/Getränke holen“
- QR-Code für ein und für mehrere Rezepte
- Dateien in APK und Windows: Speichern, Teilen, „Öffnen mit“
- 0-KB-Sicherung in der APK behoben
- neue App-Zeichen mit Abstand zum Rand
- gemeinsamer Tresor-Ordner
- „Quanto costa?“ mit Bons vom Epson-Scanner
- Einzeldatei mit „Ersetzen“ löscht nichts mehr
- Wochenplan ohne verwaiste Kennungen

⚠ **Nichts davon ist am Gerät gemessen.** Alles lief nur in Proben (Browser, gestellte APK-Brücke, Electron unter Linux).
Klaus' Rückmeldungen sind deshalb die ersten echten Messungen.

## 2 · Wie veröffentlicht wird

- Release starten: `gh api -X POST repos/lausiklauskn-png/<Repo>/actions/workflows/veroeffentlichen.yml/dispatches -f ref=main -f 'inputs[veroeffentlichen]=ja'`.
- Bei einem Netzfehler von Gradle/Maven (429, kotlin-stdlib) einmal `rerun-failed-jobs`.
- Das Release enthält APK, Windows-Setup und `SHA256SUMS`. Der Job `update-server` läuft mit.
- Downloads haben feste Links: `https://github.com/lausiklauskn-png/<Repo>/releases/download/<tag>/<Datei>`.
- Klaus bekommt nach jedem Release die drei Links (PWA, APK, Setup).

## 3 · Regeln, die immer wieder zugeschlagen haben

- **Rezeptbuch:** Der GitHub-Default-Branch ist ein toter Decoy. Immer `git checkout -B <branch> origin/main`.
- **Kern:** liegt im Rezeptbuch (`kern/`, Fassung in `kern/kern-stand.mjs`, danach `node kern/kern-stand.mjs`). Das Mixarium
  pinnt mit `node tools/kern-nachziehen.mjs ../Mein-Rezeptbuch`.
- **Briefkasten:** Rezeptbuch `docs/BRIEFKASTEN_MIXARIUM.md` und Mixarium `docs/ABGLEICH_REZEPTBUCH.md` haben höchstens zwei Runden.
  Vor jedem Bauschritt an `neu/` oder `kern/` lesen, nach jeder Änderung, die die andere App betrifft, ergänzen.
- **Mixarium:** Die alte App (`index.html` = `QC_Mixarium_20_04_26.html`) bleibt unangetastet, md5 beider gleich.
  `inForm()` läuft bei jedem Zeichnen, auch vor dem Laden; nichts Datenveränderndes hinein. Jede Meldung zeichnet die
  ganze Seite neu.
- **Lighthouse darf nicht schlechter werden** (Klaus). Neue Bausteine werden erst bei Bedarf geladen. Vorher und nachher je
  5 Läufe, Median, abwechselnd messen.
- **Proben:** zuerst rot bekommen, dann reparieren. Gegenprobe in einer Wegwerf-Kopie. Rückgabewerte direkt lesen, nicht
  hinter `| tail`. `smoke_neu_kosten` braucht `WFPDF_KLON=<Workflow-PDF-Klon>`.
- **Selbst-Merge-Freibrief** für eigene, geprüfte PRs. Klaus' Sichttest läuft nach dem Merge.
- **Forschungseinträge** gehören nach Kimhub, nicht in diese Repos.

## 4 · Offen, schon bekannt

- **Windows:** Signierung und eine Store-Fassung (MSIX) entscheidet Klaus.
- **Update-Fähnchen:** Es wartet auf Klaus (öffentlicher Schlüssel in `paket/android/update-ziel.json`, Server-Ordner,
  Geheimnisse `UPDATE_SIGNING_KEY`/`UPDATE_UPLOAD_KEY`). Vorher prüfen, ob das inzwischen erledigt ist.
- **Prüfungen, die noch fehlen (Rezeptbuch):**
  - Die Probe „Kosten gehen nicht in den QR-Code“ liest `ausTeilLink` und nicht den entpackten Link. Sie würde ein
    mitgeschicktes `k: r.kosten` nicht bemerken.
  - Eine Sicherung, die als `text/plain`/`.txt` ankommt (WhatsApp), ist nicht geprobt.
  - Das Mixarium hat beides schon richtig, also übertragen.
- **Kosten (Kern):** `STUECK_G` kennt Minze, Ananas, Maracuja nicht. „Blatt“ und „Bund“ zählen als dieselbe Einheit.
- **PR #570 im Rezeptbuch** (Kern 0.38.0, Bedeutungsmodelle in der gemeinsamen Ablage, Entwurf vom 02.12., aus einer
  anderen Sitzung) ist noch offen. Er liegt weit hinter `main` (Kern ist bei 0.43.2). Klären, ob er neu aufgesetzt oder
  geschlossen wird; nicht blind mergen.
- **Bekannte rote Proben, auf `main` genauso rot:**
  - Rezeptbuch: `smoke_neu_bedienung` (3 ROT), `smoke_neu_sprache` (bricht ab), `smoke_neu_scan` (PDF-Teil).
  - Mixarium: `smoke_neu_ansicht`, `smoke_neu_ordner`, `smoke_neu_scan`.

## 5 · Sitzungen

Alle Nebensitzungen dieser Runde sind fertig (Rezeptbuch: Quanto costa und Tresor; Mixarium: Tresor und Quanto costa).
Sie wurden angewiesen, nichts Neues anzufangen. Sitzungen mit „HS“ im Namen gehören zu einer anderen Hauptsitzung
(Familienakte), nicht zu diesen Apps. Vor jeder neuen Nebensitzung `list_sessions` prüfen, damit nicht zwei Sitzungen
dieselbe App bauen.
