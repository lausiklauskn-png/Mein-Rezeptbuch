**🔬 Regel: Forschung nur in Kimhub (Klaus 2026-10-31: „einheitlich alles in Kimhub … in den einzelnen Repos soll keine Forschungseinträge sein“):** jeder Forschungseintrag (Sitzungs-Befunde, Messungen, Stunden-Auswertungen, Forschungsnotizen) kommt nach **Kimhub `forschung/messungen/`**; in diesem Repo werden keine Forschungseinträge geführt und keine Forschungsdateien angelegt. Öffentliche Forschungs**aufgaben** stehen in Sage-Protokol.

**📬 Regel: Briefkasten vor jedem Bauschritt (Klaus 2026-11-23: „Brief lesen, bevor gebaut wird. Und dann Brief ergänzen, sobald etwas geändert wurde.“):** vor jedem Bauschritt an `neu/` oder `kern/` im Repo Mein-Mixarium auf `main` `docs/ABGLEICH_REZEPTBUCH.md` lesen und Neues prüfen (nicht blind übernehmen); nach jeder Änderung, die das Mixarium betrifft, `docs/BRIEFKASTEN_MIXARIUM.md` ergänzen. Im Kasten stehen höchstens zwei Runden. Codex-Kommentare werden nicht geprüft.

# Projektregeln für Claude – Muttis Rezeptbuch

---

## 🚨 REGEL: IMMER gegen `main` prüfen — der GitHub-Default-Branch ist ein toter Decoy

**Verbindlich (Klaus 2026-07-02, nach wiederholtem Fehl-Befund).** Der auf GitHub
eingestellte **Default-Branch dieses Repos ist NICHT `main`**, sondern ein alter
**Vor-SBKIM-Branch** (`claude/recipe-book-app-update-fGP7B`, Stand aus der „Muttis"-Zeit,
ohne `sbkim/`-Verzeichnis). Automatisch angelegte Session-Branches zweigen von diesem
Default ab und tragen deshalb **kein SBKIM** — jede Sitzung, die „den ausgecheckten Stand"
oder „den Default-Branch" liest, kommt fälschlich zum Schluss „Rezeptbuch hat kein SBKIM".
**Das ist der wiederkehrende Fehler. Er ist immer derselbe.**

**Wahrheit:** `main` (`git show origin/main:…`) ist die **einzige** Quelle der Wahrheit und
die **GitHub-Pages-Deploy-Quelle**. `main` trägt die **volle SBKIM-Integration** (Module
00–08, 15, 16, 17, 18, 23, Briefkästen, Spore, `status.json`) — die Modul-09-Einbau-PWA-
Migration **hat längst stattgefunden**.

**Pflicht bei JEDER Aussage über den Rezeptbuch-Stand:**
1. **Zuerst** `git fetch origin main` und **gegen `origin/main` prüfen**, nie gegen den
   ausgecheckten Session-Branch oder den Default-Branch:
   ```bash
   git fetch origin main --quiet
   git ls-tree origin/main --name-only sbkim/ | head    # SBKIM ist da
   git show origin/main:index.html | grep 'sbkim/'       # Module sind eingebunden
   ```
2. **Session-Branch von `main` neu aufsetzen**, bevor gebaut wird (der Auto-Default ist
   wertlos): `git checkout -B <branch> origin/main`.
3. **Niemals** „Rezeptbuch hat kein SBKIM" schreiben, ohne Schritt 1 ausgeführt zu haben.

---

## ⚠️ REGEL: Vollbremsung vor der Fehlersuche

Bevor mit der Diagnose begonnen wird, ist genau **eine** Frage zu stellen:

> *Wann hat es zuletzt funktioniert – und was hat sich seitdem geändert?*

Erst wenn diese Frage beantwortet ist, wird mit der Suche begonnen. Nicht früher.

**Konkret bei Code:**
1. `git log` – Zeitachse der Änderungen ansehen
2. Den letzten Commit vor dem Problem identifizieren
3. `git diff <commit>^ <commit>` – was genau hat sich geändert
4. **Dann** erst debuggen

Diese Regel gilt auch wenn das Problem komplex wirkt, der Zeitdruck hoch ist, oder bereits eine plausible Hypothese vorhanden ist. **Gerade dann.**

---

## ⚠️ REGEL: Branch-Zustand prüfen bevor in lokalen Dateien gesucht wird

Wenn ein Feature oder Button im lokalen Code **nicht gefunden** wird, ist der erste Schritt **nicht** weiterzusuchen – sondern den Branch-Zustand zu prüfen:

```bash
git fetch origin main
git log HEAD..origin/main --oneline   # Wie weit liegt main voraus?
```

Wenn main voraus liegt: **Die relevante Datei direkt von main holen** – nicht blind mergen:

```bash
git checkout origin/main -- <dateiname>   # Nur die eine Datei
# Änderung machen
python3 build.py
git add + git commit + git push
```

**Niemals** `git merge origin/main` reflexartig ausführen wenn der Branch weit hinter main liegt – das produziert unnötige Konflikte. Stattdessen nur die benötigte Datei gezielt holen.

**Warum diese Regel:** Lokale Dateien können veraltet sein. Ein Feature das "nicht im Code steht" ist oft in einer neueren Datei auf main – nicht in der lokalen Version.

---

## ⚠️ PFLICHT-CHECKLISTE NACH JEDER ÄNDERUNG

Claude muss nach **jeder** Änderung an der QC-Datei folgende Punkte ausgeben und den Benutzer explizit darauf hinweisen:

```
✅ 1. QC-Datei geändert:   QC_MeinRezb_*.html       ← erledigt
✅ 2. index.html:          Neu gebaut via build.py ← erledigt (Claude darf bauen)
```

**Claude darf eine Aufgabe NICHT als erledigt melden, ohne diese Checkliste anzuzeigen.**

---

## Projektübersicht

### Dieses Repo: `lausiklauskn-png/Mein-Rezeptbuch`
- **App-Name:** Mein Rezeptbuch (der öffentliche Klon)
- **Lokaler Pfad:** `/home/user/Mein-Rezeptbuch/`
- **Quelldatei:** `QC_MeinRezb_24_04_26.html` → `python3 build.py` → `index.html`

### Schwesterprojekt: `lausiklauskn-png/Muttis-Rezeptbuch`
- **App-Name:** Muttis Rezeptbuch (das Original), Quelldatei `QC_MR_*.html`
- Die beiden Apps sind funktional identisch
- Änderungen werden in der Regel **zuerst dort** (Muttis Rezeptbuch) entwickelt und
  dann **hierher** übertragen — nicht umgekehrt

> **Bis 2026-08-22 stand hier das Gegenteil.** Dieser Abschnitt war aus dem
> Schwester-Repo kopiert und behauptete, dies sei Muttis-Rezeptbuch, mit dem Pfad
> `/home/user/Muttis-Rezeptbuch/`. Ausgerechnet in der Datei, die mit „IMMER gegen
> main prüfen" beginnt, las eine Sitzung damit ihre eigene Identität falsch.

---

## Dateistruktur

| Datei | Bedeutung |
|---|---|
| `index.html` | **Produktionsdatei** – enthält `_CR`-Wasserzeichen – NICHT direkt bearbeiten |
| `QC_MeinRezb_24_04_26.html` | **Quelldatei (v9.2)** – saubere, lesbare Version ohne Sicherheitsblock – hier werden Änderungen gemacht |
| `build.py` | **Build-Skript** – baut `index.html` aus QC-Datei + `_cr_block.txt` |
| `_cr_block.txt` | Gespeicherter _CR-Schutzblock (~111 KB, Einzeiler) |
| `extract_cr.py` | Einmalig: extrahiert _CR-Block aus bestehender `index.html` |
| `sw.js` / `app-sw.js` | Service Worker |
| `manifest.json` / `app-manifest.json` | PWA-Manifeste |

### Build-Workflow (index.html neu bauen)
Nach Änderungen an der QC-Datei einfach ausführen:
```bash
python3 build.py
```
Das Skript findet automatisch die neueste `QC_MeinRezb_*.html` und kombiniert sie mit `_cr_block.txt` → erzeugt `index.html`.

### QC-Datei aus index.html extrahieren (falls nötig)
Der `_CR`-Block ist **eine einzige Zeile** (~113.000 Zeichen), die mit `const _CR=Object.freeze` beginnt.
```python
python3 -c "
with open('index.html', 'r', encoding='utf-8') as f:
    lines = f.readlines()
header_end = 0
for i, l in enumerate(lines):
    if '-->' in l and i < 20:
        header_end = i + 1
        break
cr_line = None
for i, l in enumerate(lines):
    if l.strip().startswith('const _CR=Object.freeze'):
        cr_line = i
        break
import datetime
d = datetime.date.today().strftime('%d_%m_%y')
output = lines[header_end:cr_line] + lines[cr_line+1:]
filename = f'QC_MeinRezb_{d}.html'
open(filename, 'w', encoding='utf-8').writelines(output)
print(f'Gespeichert: {filename}, {len(output)} Zeilen')
"
```

---

## Übersetzungssystem
- `LANGS`-Objekt im JS (ab ca. Zeile 2324 in index.html)
- Funktion `T(k)` für alle UI-Texte
- 8 Sprachen: de, en, ru, zh, es, fr, it, pt
- Variable `CL` = aktuelle Sprache (aus localStorage `mlang9`)

---

## Workflow-Regeln

### Entwicklung
1. Änderungen **immer** in der QC-Datei (`QC_MeinRezb_*.html`) vornehmen
2. Nach Änderungen: `python3 build.py` ausführen → erzeugt neue `index.html`
3. Commit-Nachrichten auf **Deutsch**

### Selbst-Merge-Freibrief

Die Sitzung merget ihre **eigenen** PRs selbstständig nach `main`, sobald sie
getestet (Build/Smoke grün), abgegrenzt und nicht architektonisch zweifelhaft
sind — **ohne** auf ein „X mergen" zu warten. **Nicht** bei echtem Zweifel oder
wenn Klaus vorher draufschauen will. Klaus' Browser-Sichttest läuft **nach**
dem Merge auf der Live-Seite. Volltext: [NETZWEIT § 1](https://github.com/lausiklauskn-png/Sage-Protokol/blob/main/docs/NETZWEIT.md).

### "Hochladen"-Befehl
Wenn der Benutzer **"Hochladen"** schreibt:
1. Alle lokalen Änderungen committen
2. Auf aktuellen Feature-Branch pushen: `git push -u origin <branch>`
3. PR erstellen via `mcp__github__create_pull_request` → nach `main`
4. PR-URL mitteilen — **und nach dem Selbst-Merge-Freibrief direkt mergen, wenn sinnvoll**

### Pflicht-Prüfung bei "Hochladen" oder "Mergen"
**Immer** alle offenen Branches und PRs prüfen – nicht nur den aktuellen Branch:

| Schritt | Primär (MCP) | Fallback (git) |
|---|---|---|
| Offene PRs prüfen | `mcp__github__list_pull_requests` (state: open) | entfällt |
| Alle Branches prüfen | `mcp__github__list_branches` | `git fetch --all` |
| Branches ahead of main | — | `git log origin/main..origin/<branch> --oneline` für jeden Branch |

**Wenn MCP-Tools nicht verfügbar:**
- Explizit melden: *"GitHub-PRs können gerade nicht geprüft werden (MCP nicht verfügbar)"*
- git-Fallback verwenden: alle Remote-Branches auf ungemergede Commits prüfen
- NIEMALS "nichts offen" sagen ohne zu prüfen, was tatsächlich geprüft wurde

### Branch-Konvention
- Feature-Branches werden automatisch angelegt (Format: `claude/<beschreibung>-<id>`)
- Immer auf dem zugewiesenen Branch arbeiten (steht oben in der Session-Konfiguration)

### GitHub-Repo ist auf Privat gestellt
**Keine Review-Kommentare oder CI-Checks prüfen.** Das Repo ist privat – es gibt keine externen Reviewer und kein CI-System. Nach einem Push/Merge müssen weder `get_review_comments` noch `get_check_runs` aufgerufen werden.

---

## Icon-Aktualisierungen: Pflicht-Verifikation

Nach **jeder** Icon-Änderung vor dem Commit **datenbasiert** prüfen – nicht nur die `<link>`-Tags:

```python
# Alle alten Base64-PNGs aus der Referenzdatei extrahieren
import re
with open('alte_referenz.html', 'r') as f:
    alte_b64s = set(re.findall(r'data:image/png;base64,([A-Za-z0-9+/]+=*)', f.read()))

# Prüfen: Kein einziger alter PNG-Block darf noch in der neuen Datei vorkommen
with open('QC_MeinRezb_*.html', 'r') as f:
    neue_datei = f.read()

verbleibend = [b for b in alte_b64s if b in neue_datei]
assert not verbleibend, f"Noch {len(verbleibend)} alte Icons!"
print("✅ Alle Icons vollständig ersetzt")
```

**Alle 4 Orte** wo Icons stecken können:
1. `<link rel="icon">` – Tab-Favicon
2. `<link rel="apple-touch-icon">` – iOS-Icon
3. `var mj={...icons:[...]}` – **PWA-Install-Dialog** ← wird oft vergessen!
4. `shortcuts[].icons` im Manifest + `<img src="data:...">` im Seiteninhalt

**Regel:** Erst alle Base64-Blobs inventarisieren, dann ersetzen, dann verifizieren.

---

## ⚠️ REGEL GEÄNDERT 2026-08-08: Icons als DATEI mit Versionsnummer

**Bis dahin galt** (wie in Muttis-Rezeptbuch): alle Icons als Base64 in die
HTML einbetten, weil Browser externe Favicon-Adressen aggressiv cachen.

**Das Problem war echt, der Preis war zu hoch.** Gemessen am 2026-08-08: die
eingebetteten Symbole machten **439 KB** der Quelldatei aus und lagen bei
**jedem** Seitenaufruf auf dem kritischen Pfad — obwohl sie während des Ladens
**niemand sieht**.

| | vorher | nachher |
|---|---|---|
| Quelldatei | 1.512 K | **1.073 K** |
| erster Anstrich | 4,3 s | **2,6 s** |
| übertragen | 1.061 KiB | **655 KiB** |

**Neue Regel:** Icons als Datei verlinken, mit **Versionsnummer in der Adresse**:

```html
<link rel="icon" type="image/png" sizes="192x192" href="icons/icon-book-192.png?v=1">
```

Eine geänderte Adresse ist für den Cache ein **anderes** Bild — dasselbe
Ergebnis wie die Einbettung, nur ohne Bytes im Dokument.

**Nach jeder Icon-Änderung `?v=` um eins hochzählen** — in der QC-Datei **und**
in `app-sw.js`. Beide müssen dieselbe Adresse nennen, sonst holt der
Offline-Vorrat ein anderes Bild als die Seite.

**Pflicht dabei:** jedes verlinkte Icon gehört in den `SHELL`-Vorrat von
`app-sw.js` — sonst fehlen die Symbole offline. Solange sie im Dokument lagen,
stellte sich die Frage nicht.

**Ausnahme, die bleibt:** die eigenständigen Seiten (`MeinRezeptbuch-gift.html`,
`-gift2.html`, `-invite-v5.html`, USP-Seiten) behalten ihre **inline** Icons.
Dort ging es nie ums Caching, sondern darum, dass eine verschobene Datei das
Icon lautlos bricht — und diese Seiten sind klein.

---

## ⚠️ PFLICHT-REGEL: Dateien umbenennen (atomisch)

**Wenn eine Datei umbenannt wird, MÜSSEN alle Querverweise in EINEM einzigen Commit aktualisiert werden.**

### Warum diese Regel existiert
Zwischen zwei Commits deployt GitHub Pages die Zwischenzustände. Wenn Datei A auf `mr-invite-v5.html` verlinkt und diese Datei dann in einem separaten Commit zu `MeinRezeptbuch-invite-v5.html` umbenannt wird, entsteht ein Deployment-Fenster mit 404-Fehlern – selbst wenn beide Commits nur Minuten auseinanderliegen.

### Pflicht-Checkliste bei jeder Umbenennung

**Vor dem Umbenennen** – alle Stellen finden, die auf die Datei verweisen:
```bash
grep -rn "alter-dateiname" --include="*.html" --include="*.js" --include="*.json" .
```

**In EINEM einzigen Commit** alles zusammen ändern:
1. Datei umbenennen (`git mv alter-name.html neuer-name.html`)
2. Alle `href="alter-name.html"` → `href="neuer-name.html"`
3. Alle `src="alter-name.html"` → `src="neuer-name.html"`
4. Alle `location.replace('...alter-name.html'...)` → neuer Name
5. Alle `window.open('...alter-name.html'...)` → neuer Name
6. Alle absoluten GitHub-Pages-URLs mit altem Namen → neue URLs
7. Alle Referenzen in `app-manifest.json`, `sw.js`, `app-sw.js`

**Verifizieren vor dem Commit:**
```bash
grep -rn "alter-dateiname" --include="*.html" --include="*.js" --include="*.json" .
# Ergebnis muss leer sein!
```

**Regel:** Niemals eine Datei umbenennen und die Referenzaktualisierung auf einen späteren Commit verschieben.

---

## ⚠️ REGEL: Übernahme vom Schwesterprojekt – Pflicht-URL-Prüfung

Wenn Code von **Muttis-Rezeptbuch** nach **Mein-Rezeptbuch** übertragen wird, enthalten alle Dateien Muttis-spezifische Namen und URLs. Diese müssen **vollständig** ersetzt werden – sonst entstehen unsichtbare Zeitbomben die erst später als 404 auffallen.

**Nach jeder Übernahme diesen grep ausführen:**
```bash
grep -rn "mr-gift\|mr-invite\|muttis\|Muttis-Rezeptbuch\|MuttisRezeptbuch\|muttisrezeptbuch" \
  --include="*.html" --include="*.js" --include="*.json" .
# Ergebnis muss leer sein!
```

**Typische Stellen mit alten Namen:**
- `window.open('...mr-invite-v4.html'...)` im Einstellungs-Dialog der Haupt-App
- `location.replace('...mr-gift.html'...)` in den Gift-Seiten
- `dlBlob(..., 'muttis-rezeptbuch.html')` bei Download-Funktionen
- Absolute GitHub-Pages-URLs in `href`, `src`, `content`

**Regel:** Nie annehmen, dass "der Code schon passt" – immer mit grep verifizieren.

---

## ⚠️ REGEL: Eigenständige Seiten werden DIREKT bearbeitet

Die folgenden Dateien sind **eigenständige HTML-Seiten** – sie laufen NICHT durch `build.py`:

| Datei | Typ |
|-------|-----|
| `MeinRezeptbuch-gift.html` | direkt bearbeiten + committen |
| `MeinRezeptbuch-gift2.html` | direkt bearbeiten + committen |
| `MeinRezeptbuch-invite-v5.html` | direkt bearbeiten + committen |
| `USP_MeinRezeptbuch.html` | direkt bearbeiten + committen |
| `USP_Erklaerung zu MeinRezb.html` | direkt bearbeiten + committen |
| `impressum.html` | direkt bearbeiten + committen |

`build.py` ist **ausschließlich** für `index.html` zuständig.

**Pflicht-Checkliste nach Änderungen an eigenständigen Seiten:**
```
✅ Datei direkt geändert (NICHT via build.py)
✅ Alle internen Links auf Korrektheit geprüft (keine mr-* oder Muttis-URLs)
✅ Icons inline als Base64 (keine externen Dateireferenzen)
```

---

## ⚠️ REGEL: Icons in eigenständigen Seiten müssen inline sein

Externe Icon-Referenzen (`href="icons/icon-book-blue.svg"`) in eigenständigen HTML-Seiten sind **verboten**. Wenn die Icon-Datei umbenannt oder verschoben wird, bricht das Icon lautlos.

**Pflicht:** Alle Icons in gift.html, gift2.html, invite-v5.html und USP-Seiten müssen als **inline Base64 data-URI** eingebettet sein:

```html
<!-- FALSCH – externe Referenz: -->
<link rel="icon" href="icons/icon-book-blue.svg">

<!-- RICHTIG – inline Base64: -->
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,...">
```

**Verifizieren:**
```bash
grep -n 'rel="icon"' MeinRezeptbuch-gift.html MeinRezeptbuch-gift2.html MeinRezeptbuch-invite-v5.html
# Jede Zeile muss "data:" enthalten – kein "href="icons/" erlaubt
```

---

## ⚠️ REGEL: Icon-Änderungen erfordern einen einzigen vollständigen Durchgang

Fehler aus der Praxis: Icon in gift.html geändert → ein Commit → danach Nachbesserung nötig (`ac02360 Icon-Fix`), weil die anderen Seiten vergessen wurden.

**Vor dem ersten Icon-Commit** alle betroffenen Stellen inventarisieren:
```bash
grep -rn 'rel="icon"\|rel="apple-touch-icon"\|icons:\[' \
  MeinRezeptbuch-gift.html MeinRezeptbuch-gift2.html \
  MeinRezeptbuch-invite-v5.html app-manifest.json app-sw.js
```

**Alle diese Stellen in EINEM Commit** aktualisieren – kein "ich mache die anderen Seiten später".

---

## Häufige Aufgaben

### Neue Funktion hinzufügen
1. In `QC_MeinRezb_*.html` implementieren
2. `python3 build.py` ausführen
3. Hochladen

### ⚠️ REGEL: Elementhöhe niemals per CSS calc(vw) — immer JS

Hinweis: CSS `calc(vw)` wird in Chrome/Android ignoriert. Stattdessen `offsetWidth` messen + `style.setProperty` verwenden. Nur Getränke-Karten (`data-cat="drk"`) bekommen Hochformat 3:4, alle anderen bleiben Querformat 160px.

### Swipe / Touch / Drag & Drop
- Swipe-Handler: IIFE ab `// ── SWIPE-NAVIGATION ──` (kurz vor `boot()`)
- Touch-Drag: `setupTouchDrag()` und `setupWkTouchDrag()`
- Drag-Selektoren: `.drag-hdl`, `.ing-drag-hdl`, `.fld-drag-hdl`, `.wk-drag-hdl`

### Sprache hinzufügen
- Im `LANGS`-Objekt neuen Sprachblock ergänzen
- `CL`-Variable und `T(k)`-Funktion funktionieren automatisch

---

## Menüleiste (Bottom Nav) – Aktuelle Implementierung

### Schriftgrößen (Stand nach PR #3)
| Element | CSS-Klasse | Wert |
|---|---|---|
| Nav-Icon | `.bn-ico` | `font-size:1.15rem` |
| Nav-Label (Basis) | `.bn-lbl` | `font-size:.65rem` |
| Nav-Label (Typografie-Override) | `.bn-lbl` (Ende `<style>`) | `font-size:var(--text-sm)` = 13px |

### navTo() – Schritt-zurück-Verhalten
**Alle Nav-Buttons** rufen `navTo(n)` statt `showSc(n)` auf.

`navTo(n)` schließt zuerst offene fov-Overlays (Import, Export, API-Key, Sprache, Hilfe, Manual), **bevor** zum Ziel-Tab navigiert wird. Ist ein Overlay offen → wird nur geschlossen (ein Schritt zurück). Ist keins offen → normaler `showSc(n)`-Aufruf.

```javascript
// navTo() steht direkt nach showSc() in der QC-Datei
function navTo(n){ ... }
```

**Regel:** Neue Nav-Buttons immer mit `navTo()` statt `showSc()` anlegen.

---

## Mein-Menü-Overlay (`.mv-*`) – Design-Parität mit Import-Overlay (`.fov-*`)

Das `#mv`-Overlay (Mein Menü / Wochenplan) soll **optisch identisch** mit dem `#importOv`-Overlay sein.

### Aktuelle CSS-Werte (Stand nach PR #3)
| Element | `.mv-*` | entspricht `.fov-*` |
|---|---|---|
| Header | `.mv-hdr` | `.fov-hdr` – `cursor:pointer`, klickbar zum Schließen |
| Zurück-Pfeil | `.mv-back` | `color:rgba(255,255,255,.56)` |
| Titel | `.mv-title` | `font-size:.98rem; color:#fff` |
| Druck-Button | `.mv-print-btn` | Icon-Stil: `font-size:1.15rem; color:rgba(255,255,255,.72)` |
| Tab-Leiste | `.mv-tabs` | `.fov-tabs` |
| Tab-Schrift | `.mvtab` | `font-size:.72rem; padding:9px 4px; color:rgba(255,255,255,.80)` |
| Tab aktiv | `.mvtab.on` | `color:#fff; border-bottom-color:var(--gold)` |

### Spektral-Theme
`.mv-hdr` und `.mv-tabs` haben denselben Regenbogen-Verlauf wie `.fov-hdr`/`.fov-tabs`.

**Regel:** Bei Änderungen an `.fov-hdr`/`.fovtab` immer prüfen ob `.mv-hdr`/`.mvtab` ebenfalls angepasst werden müssen.

---

## 🏷️ Gerätename

Gehört ins Verbinden-Panel, gehängt vom app-eigenen Glue
(`rendezvous-init.js` bzw. `sbkim-init.js`) — **nie** in eine byte-kopierte
Panel-Datei. Jedes Feld trägt `data-sbkim-geraetename`; der Name geht **nur** an
Anzeige und Anmeldung, **nie** an `generateOwnSpore`.
Regel und Begründung: [NETZWEIT § 2](https://github.com/lausiklauskn-png/Sage-Protokol/blob/main/docs/NETZWEIT.md), Rezept: Skill `geraetename`.

---

## 🏷️ KATEGORIEN SIND UMBENENNBAR — mit eigenem Symbol (Klaus 2026-09-15)

Übertragen aus **Mein Mixarium**. Klaus: *„diese Möglichkeit des Umbenennens
der Kategorien bitte in mein Rezeptbuch und Muttis Rezeptbuch übertragen."*

Der Weg: 📂 **Ordner** → in der Knopfzeile **✎ Kategorien umbenennen**. Je Zeile
ein Symbol und ein Name; ein Tipp aufs Symbol öffnet ein Raster mit 107
Emojis. Leer lassen heisst Vorgabe, ↺ setzt eine Zeile zurück.

### Drei Sachen, die man wissen muss, bevor man daran baut

- ⚠ **Gespeichert wird NUR die Beschriftung, nie die Kennung.** `c.id` bleibt
  `fleisch`, auch wenn dort „Hauptgerichte" steht. Jedes Rezept zeigt über
  `r.cat` auf diese Kennung — wer sie umbenennt, nimmt allen Rezepten ihr
  Zuhause.
- ⚠ **Der Speicher-Schlüssel ist app-eigen.** Beide Rezeptbücher liegen auf
  derselben `github.io`-Adresse und teilen sich den localStorage. Mein
  Rezeptbuch schreibt `mrz9m`, Muttis `mrz9` — der neue Schlüssel folgt genau
  dieser Trennung (`mrzcats9m` bzw. `mrzcats9`). Eine Probe besteht darauf,
  dass der Schlüssel des ANDEREN Buches leer bleibt.
- ⚠ **Ein eigener Name gilt in allen 8 Sprachen.** Er ist selbst geschrieben;
  ihn zu übersetzen hiesse raten. Das steht im Dialog, sonst wäre es eine
  stille Entscheidung.

### Fremde Kategorien verschwinden nicht mehr still

`catsFremd()` sammelt Kennungen, die in `R` vorkommen und die `CATS` nicht
kennt — etwa aus einem Import der Schwester-App. Solche Rezepte lagen bisher
in `R`, wurden gespeichert und mitexportiert und **nie gezeichnet**, auch nicht
unter „Alle": die Alle-Ansicht lief über `CATS`. Zu finden waren sie nur über
die Suche. Sie bekommen jetzt einen eigenen Reiter, tragen im Dialog die Marke
„mitgebracht" und sind umbenennbar wie jede andere.

### ⚠ Die Namen sind mit Bedacht anders als `catName`/`catIco`

`katBeschriftung(c)` und `katSymbol(c)` nehmen das **Objekt**, die alten
`catName(id)`/`catIco(id)` eine **Kennung**. In Mixarium hiess `katSymbol`
zuerst `catIco` — Funktions-Deklarationen werden hochgezogen, die spätere
gewinnt, und jeder Aufruf landete in der falschen. **Vor dem Ergänzen
nachsehen, ob es den Namen schon gibt.**

### ⚠ Und die Emoji-Auswahl machte sich zuerst selbst wieder zu

`scrollIntoView` beim Öffnen verschob die Liste unter dem Finger; zwischen
`focus` und `click` wanderte das Feld weg, der Klick landete woanders, und der
„Tipp daneben"-Riegel schloss sofort. **Gemessen: drei Läufe derselben Datei,
zweimal offen, einmal zu.** Kein Proben-Artefakt — am Tablet schnappt dasselbe
zu. Das Scrollen ist raus, und ein Wächter auf die **Ursache** steht daneben:
ein Verhaltens-Wächter allein war in zwei von drei Läufen grün.


### ⚠ Die Auswahl war „nicht vollkommen aufgeklappt" — 12 px statt 529 (Klaus 2026-09-15)

Klaus hat es an allen drei Apps gesehen: unter der angetippten Zeile stand nur
ein flacher Streifen. **Gemessen im Browser: 12 px hoch, bei 598 px Inhalt und
107 Knöpfen — nicht eine einzige Reihe.**

**Die Ursache ist eine Zeile CSS, und sie hat nichts mit dem Raster zu tun.**
`.kat-list` ist ein Flex-Container. Ein Flex-Kind mit `overflow-y:auto`
bekommt `min-height:auto` = **0** — es wird plattgedrückt, sobald die Liste
überläuft (gemessen: 773 px Inhalt in 529 px Fenster). Die Zeilen darüber
halten stand, weil ihre Eingabefelder eine Mindesthöhe haben; das Raster nicht.

⚠ **UND DER ALTE WÄCHTER WAR DABEI GRÜN.** Er hieß „steht DIREKT unter der
bearbeiteten Zeile" und fragte, **WO** das Raster hängt — nie, **WIE HOCH** es
ist. *Ein Wächter auf die Lage misst nicht die Sichtbarkeit.* Die Zusicherung
ist ersetzt, nicht stillschweigend getauscht (Tafel-Evolutions-Klausel).

### Was jetzt gilt

Das Raster steht **außerhalb** der scrollenden Liste und legt sich als
Überlagerung **genau über sie** — gemessen gegen die echte Lage der Liste,
nicht gegen einen geratenen Abstand. Die bearbeitete Zeile wird markiert, die
Kopfzeile nennt sie beim Namen, ein × schließt ohne Wahl.

| | vorher | nachher |
|---|---|---|
| Höhe des Rasters | **12 px** | **529 px** (Tablet hoch) · 368 · 421 |
| sichtbare Reihen | 0,3 | **13,2** · 9,2 · 10,5 |
| Liste beim Öffnen | — | **bewegt sich nicht** (529 → 529) |

### ⚠ Drei Anläufe, und die ersten zwei bewegten das Layout

Jeder wurde von einer Probe gefangen, keiner vom Nachdenken:

1. **Die Liste schrumpfen lassen** (46vh → 22vh), damit der Dialog nicht über
   den Schirm wächst. Dabei wandert die angetippte Zeile unter dem Finger weg,
   der folgende `click` landet auf einer **anderen** Zeile — **vier Wächter
   fielen um.** Das ist wortgleich derselbe Fehler wie `scrollIntoView` am
   selben Tag, nur mit einer anderen Ursache für dieselbe Bewegung.
   **Ein Auswahl-Feld darf das Layout nicht bewegen.**
2. **Die Überlagerung über den ganzen Dialog** — sie deckte „Speichern" mit ab.
   Ein Tipp dort war wirkungslos: ein toter Knopf, den man sieht. Sie deckt
   jetzt genau die Liste ab.
3. **`onfocus` öffnete mit.** `focus` feuert beim **Mausdruck**, das Raster
   erscheint also noch **während** des Fingertipps unter dem Finger — und das
   Loslassen landet auf einem Emoji-Knopf darin. Gemessen: der erste Tipp
   suchte ein zufälliges Symbol aus. Es hängt jetzt **nur am Klick**, und der
   feuert erst nach dem Loslassen.

⚠ **DER WÄCHTER MISST SEITDEM DIE BEWEGUNG, NICHT DIE FOLGE:** die angetippte
Zeile muss vor und nach dem Öffnen an derselben Stelle stehen. Ein
Verhaltens-Wächter allein war beim ersten Mal in zwei von drei Läufen grün.

⚠ **UND EIN NEUER WÄCHTER WAR SELBST BLIND.** „Mehrere ganze Reihen hoch"
maß `hoehe >= 3 * knopfhoehe` — legt man das Gitter auf `display:none`, ist
die **Knopfhöhe 0**, und `hoehe >= 0` ist immer wahr. *Ein Maßstab, der selbst
verschwinden kann, misst nichts.* Gefangen hat es die Gegenprobe.
### ⚠ Und die Gegenprobe lief zweier Läufe wegen ins Leere

Zwei Läufe **nebeneinander** teilten sich feste Ablagen unter `/tmp` — sie
haben einander die Quelldatei überschrieben. Gemessen: **15 Fälle „rot aus
falschem Grund"**, und es sah aus wie ein Fehler im Code. Die Ablagen liegen
jetzt **in der Wegwerf-Kopie**.

⚠ **Und ich habe den Rückgabewert einmal von `tail` abgelesen.** Der Aufruf
war `bash tests/gegenprobe_*.sh | tail -28`; gemeldet wurde `exit 0`, während
die Gegenprobe selbst `1` zurückgab. **`| tail` ist zum Lesen da, nicht zum
Urteilen** — dieselbe Falle wie netzweit aufgeschrieben, nur in noch einem
Kostüm. Die Zahl steht in der Schlusszeile, nicht im Rückgabewert der Pipe.

### ⚠ EINE KENNUNG IST KEIN NAME — und ein Rezept ohne Kategorie hatte kein Zuhause (Klaus 2026-09-16)

Zwei Befunde aus einem Durchgang, beide von derselben Sorte: **die Auskunft war
da, nur nicht dort, wo jemand hinsieht.**

**1 · `AFCKT, was ist das?`** Aus einem Import der Schwester-App kamen Kennungen
wie `afckt`, `mock`, `bowle`, `smooth` — und die Ordner-Liste zeigte sie **roh**
an. Der Reiter war da (das war die Reparatur vom Vortag), aber niemand weiß, was
`afckt` sein soll.

⚠ **UND DIE NAMEN LAGEN SCHON IN DER APP.** Die Spore kündigt seit jeher
*„Alkfr. Cocktails, Mocktails, Bowlen, Smoothies & Shakes"* als Gast-Kategorien
an (`guestCategories` in `sbkim/sbkim-init.js`) — eine Liste von **Namen ohne
Kennungen**. Sie half der Oberfläche deshalb nichts. *Zwei Listen derselben
Sache, und die eine kennt die andere nicht.*

**`KAT_FAMILIE`** ist jetzt das Wörterbuch: Kennung → Symbol + Name in 8
Sprachen, **aus den CATS-Blöcken der drei Apps abgeleitet, nicht abgetippt**.
18 Kennungen. Ein eigener Name (`CATS_EIGEN`) gewinnt weiterhin über alles.

⚠ **Eine unbekannte Kennung wird NICHT erfunden.** Steht sie nicht im
Wörterbuch, bleibt sie sichtbar wie sie ist und trägt die Marke `unbekannt`.
*Einen Namen zu raten wäre schlimmer als eine Kennung zu zeigen.*

**2 · Die Sushi, die nur die Suche fand.** Klaus: *„gebe ich oben im Suchfeld
Sushi ein, taucht plötzlich Sushi auf … Sushi taucht immer nicht auf."* Gemessen
im Code, nicht geraten:

| | Befund |
|---|---|
| `catsFremd()` | stieg bei **leerer** Kennung mit `continue` aus |
| die „Alle"-Ansicht | läuft über `catsAlle()` — zeichnete sie also auch nicht |
| der Reiter „Alle" | zählte `R.filter(r=>r.name&&!r.blank)`, also **alle** |

**Die Zahl versprach 52, gezeichnet wurden weniger.** Nicht der Import war
schuld — die Rezepte waren da, gespeichert und exportiert, nur ohne Zuhause.

⚠ **UND EIN ORDNER, DEN ES NICHT MEHR GIBT, IST AUCH KEIN ZUHAUSE.** Eine
Kennung `fld_…` wird übersprungen, weil Ordner ihren eigenen Weg haben — steht
der Ordner aber nicht mehr in `FD`, fällt das Rezept durch dieselbe Lücke.

Sie werden jetzt als **eigene Kategorie** geführt (`KAT_OHNE`, „Ohne
Kategorie"), nicht repariert: **welche Kategorie sie bekommen sollen,
entscheidet Klaus, nicht die App.** Der Reiter erscheint nur, wenn es ihn
braucht — ein Sammel-Reiter, der immer leer dasteht, wäre ein toter Knopf mit
Beschriftung.

### ⚠ Und die drei Apps standen dabei NICHT gleich da

Gemessen am 2026-09-16: **Mein Rezeptbuch trägt alle 18 Familien-Kennungen
selbst** (Essen *und* Getränke), Muttis Rezeptbuch nur die sieben
Essens-Kategorien. Klaus' `afckt`-Befund ist deshalb ein **Muttis**-Befund; in
Mein Rezeptbuch kommt aus dem Mixarium gar nichts als „fremd" an.

**Die Wächter sagen in jeder App, was DORT gilt** — in Mein Rezeptbuch steht als
benannte Grenze, dass das Wörterbuch hier nie feuert, und gemessen wird
stattdessen, dass die eigenen Kategorien die Familie abdecken. *Drei Apps
dieselbe Zusicherung behaupten zu lassen wäre in einer davon eine Lüge.*

### ⚠ ZWEI STELLEN ZÄHLTEN DIESELBE SACHE VERSCHIEDEN (Klaus 2026-09-16)

Klaus mit Bild: *„Sushi steht in den Ordnern mit null Rezepten, obwohl
mindestens sechs drin sind. Oben in der Kategorie-Leiste in dem oberen Bereich
bei Rezepte steht Sushi mit sechs."*

**Beide Zahlen waren richtig gerechnet — sie rechneten nur aus verschiedenen
Quellen:**

| | fragte | Sushi |
|---|---|---|
| Kategorie-Leiste (`renderCatNav`) | `katVonRezept(r)` | **6** |
| Ordner-Baum (`renderFolders`) | das **rohe** Feld `r.cat` | **0** |

⚠ **DAS IST DER PREIS EINER HALBEN UMSTELLUNG.** Am Vortag ist `katVonRezept`
an **drei** Anzeige-Stellen eingesetzt worden (Reiter-Zahl, „Alle", Einzel-
Kategorie) — der Ordner-Baum blieb absichtlich unangetastet, weil er „nur
anzeigt". *Eine Kennung, die an einer Stelle gedeutet und an der anderen roh
gelesen wird, ist zwei verschiedene Kennungen.* Dieselbe Lücke traf auch
**„Ohne Kategorie"**: der Reiter zählte zwei, der Ordner-Eintrag null.

⚠ **UND EINE ZEILE TIEFER DASSELBE NOCH EINMAL.** Die Ordner-Gruppe zählte
`r.folder===…`, die Ordner-Pille `r.folder ODER r.cat==='fld_…'`. Ein Rezept,
das nur über `r.cat` in einem Ordner liegt, fiel im Baum heraus. Zwei Zeilen
untereinander, zwei Wahrheiten.

**Umgestellt sind jetzt alle Zähl- und Zeichen-Stellen**, die eine Kategorie
meinen — Ordner-Baum, Ordner-Zähler im Reiter-Abzeichen, und in Mein Rezeptbuch
zusätzlich die Gruppen des KI-Buchs und die Lieblingsrezept-Auswahl.

⚠ **DER WÄCHTER MISST DIE ÜBEREINSTIMMUNG, NICHT EINE ZAHL.** „Der Ordner zeigt
6" wäre blind, sobald sich die Leiste bewegt. Gemessen wird Gruppe für Gruppe,
dass **beide Ansichten dieselbe Zahl nennen** — plus die Gegenrichtung, dass
überhaupt eine mitgebrachte Kategorie mit Inhalt dabei ist (sonst wären alle
Zahlen 0 und stimmten trivial überein).

### ⚠ EIN ORDNER FRASS DIE KATEGORIE AUF (Klaus 2026-09-16)

Klaus, drei Befunde aus einem Bild: *„das Sushi taucht zweimal auf"* · *„wenn ich
es aufklappe, hat das Sushi Ordner als Emojis"* · *„wenn ich jetzt das Hauptemoji
für die Kategorie ändere, ändern sich die unteren Emojis für die einzelnen
Gerichte nicht."*

**Eine Ursache für alle drei.** Ein Ordner-Umzug schrieb `r.cat='fld_<id>'` —
an **drei** Stellen (Maus-Ablage, Finger auf eine Zeile, Finger auf eine Gruppe).
Das Feld, in dem die Kategorie steht, trug danach eine Ordner-Kennung: das
Gericht hatte **keine Kategorie mehr**, stand im Baum unter Kategorie *und*
Ordner, und kein Kategorie-Symbol konnte es je wieder erreichen.

**Gemessen, nicht geschlossen** (2026-09-16, echter Browser, 3 `r.cat`-Werte ×
2 `r.folder`-Werte × 2 `FD`-Zustände):

| | Befund |
|---|---|
| ein 📁 in einer Rezeptzeile | tritt **ausschließlich** dort auf, wo `r.cat` eine Ordner-Kennung trägt |
| `cat='sushi'` + `folder` gesetzt | Zeile trägt 🍣, Symbolwechsel kommt an |
| `cat='fld_…'` | Zeile trägt 📁, Symbolwechsel kommt **nicht** an |

**Was jetzt gilt: ein Ordner setzt nur noch `r.folder`.** Die Kategorie bleibt
stehen. Dazu drei Folgen, jede mit eigenem Wächter:

- **Wer in einem Ordner liegt, steht im Baum nur dort.** Sonst stünde dasselbe
  Gericht zweimal da — Klaus' erster Befund, nur andersherum.
- **Ein gelöschter Ordner erfindet keine Kategorie.** `deleteFolder` setzte
  `r.cat='fleisch'` für **jedes** Rezept des Ordners, auch für die mit eigener
  Kategorie. Aufgelöst wird jetzt nur der Ordner.
- **Die Anlage-Maske hat zwei Felder, und der Ordner überstimmt das
  Kategorie-Feld nicht mehr.** Wer einen Ordner wählte, bekam ein Rezept ohne
  Kategorie, ohne dass es irgendwo stand.

⚠ **ALTBESTAND WIRD NICHT GERATEN.** Ein `fld_…` in `r.cat` ist der Rest des
alten Weges, keine Kategorie. Beim Umzug wird es geleert und landet sichtbar
unter **„Ohne Kategorie"** — welche es sein soll, entscheidet der Nutzer.
**Klaus' sechs Sushi-Gerichte heilt das nicht von allein**; ihre Kategorie ist
schon weg. Der Weg von Hand: im Ordner-Baum auf eine **Kategorie**-Gruppe ziehen
(setzt die Kategorie, holt es aus dem Ordner), dann zurück auf den **Ordner**
ziehen — der lässt die Kategorie jetzt stehen.

⚠ **TAFEL-EVOLUTIONS-KLAUSEL, AUSDRÜCKLICH BENANNT.** Wächter 13 hieß seit dem
Vortag *„jede Gruppe zeigt in BEIDEN Ansichten dieselbe Zahl"*. Das war richtig,
solange ein Ordner die Kategorie auffraß — dann hatte ein Rezept entweder das
eine oder das andere. Jetzt hat es **beides**, und die zwei Ansichten beantworten
zwei Fragen:

| | fragt |
|---|---|
| Kategorie-Leiste | „wie viele Rezepte **haben** diese Kategorie?" — die in Ordnern zählen mit |
| Ordner-Baum | „was liegt **hier**?" — jedes Rezept steht genau einmal |

Gemessen wird deshalb **`Leiste = Baum + die, die in einem Ordner liegen`** —
der Unterschied wird ausgerechnet, nicht weggelassen.

⚠ **UND EIN NEUER WÄCHTER WAR BEIM ERSTEN LAUF SELBST BLIND.** „Das Abzeichen
zählt genau die Gruppen mit Inhalt" schob **ein** Rezept in einen Ordner — die
Kategorie hatte aber noch ein zweites draußen und zählte deshalb so oder so mit.
Gefangen hat es die Gegenprobe, nicht das Nachdenken. *Ein Fall, in dem beide
Fassungen dieselbe Zahl ergeben, misst nichts.*

⚠ **Ein zweiter hing an einem festgenagelten Zeichen:** „die Zeile trägt 🍣" war
rot, **ohne dass eine Zusicherung gefallen wäre** — ein früherer Abschnitt der
Probe hatte der Kategorie längst ein eigenes Symbol gegeben. Verglichen wird
jetzt gegen das Symbol, das die Kategorie **wirklich** trägt.

### ⚠ UND DIE WURZEL LAG IM IMPORT, NICHT IM VERSCHIEBEN (Klaus 2026-09-16)

Klaus, nach dem Sichttest: *„oben in der Navi-Leiste steht Sushi mit 7, im
Ordner aber nur mit 1"* · *„da steht auch Sushi zweimal drin"* · *„wenn keine
[Kategorie] da ist, soll eine erstellt werden — aber das sollte es schon
geben."*

**Der Verdacht vom selben Tag war zu eng.** Die Trennung von Ordner und
Kategorie hat das Verschieben von Hand repariert; entstanden sind Klaus' sechs
Gerichte ohne Kategorie aber woanders. **Gemessen im Code:**

| Stelle | was sie tat |
|---|---|
| `_showCatMapDialog` | schlug für **jede** unbekannte Kategorie „📁 als eigener Ordner" vor — **vorausgewählt** |
| `_applyCatMapping` | schrieb daraufhin `r.cat = 'fld_<id>'` — die Kategorie war weg |
| `_normalizeRecs` | machte aus **jeder** unbekannten Kennung `'fleisch'` |

**Daraus folgte alles Übrige:** das Gericht trug im Ordner 📁 statt seines
Kategorie-Symbols · ein Symbolwechsel erreichte es nicht mehr · und in der
Leiste standen **die alte Kategorie und der neue Ordner nebeneinander**, zweimal
derselbe Name.

**Klaus' eigener Satz weist darauf:** *„Avocado-Rolls habe ich ständig
verschoben und das hat ein funktionierendes Emoji-Tauschen."* Das von Hand
verschobene Rezept ist heil, die sechs unangetasteten sind es nicht — sie kamen
aus einer Datei.

⚠ **`_normalizeRecs` war die Abhilfe aus der Zeit VOR dem Fremd-Reiter.** Seit
dem 2026-09-15 bekommt jede unbekannte Kennung über `catsFremd()` einen eigenen
Reiter — die Kategorie **entsteht also von selbst**, und diese Zeile hat sie
jedes Mal vorher weggeworfen. Ersetzt, nicht stillschweigend gestrichen.

### Was jetzt gilt

| | vorher | nachher |
|---|---|---|
| unbekannte Kategorie beim Import | Vorgabe **„als eigener Ordner"** | Vorgabe **„als eigene Kategorie behalten"** |
| „in einen Ordner" gewählt | `r.cat` → `fld_…`, Kategorie weg | `r.folder` gesetzt, **Kategorie bleibt** |
| unbekannte Kennung | wurde zu `fleisch` | **bleibt** und bekommt ihren Reiter |
| Ordner-Bildschirm | „Sushi · 1 Rezept" | „Sushi · 1 Rezept **· +6 in Ordnern**" |

Die letzte Zeile ist die Antwort auf „7 gegen 1": **beide Zahlen waren richtig
gerechnet**, der Unterschied stand nur nirgends. Er wird jetzt danebengeschrieben,
statt die Doppelung im Baum zurückzuholen.

⚠ **UND DIE GEGENPROBE KONNTE EINEN TOTEN ANKER NICHT MELDEN.** Ihre
Anker-Prüfung schrieb `io.open('"$ANKERFEHL"', ...)` — in einem **zitierten**
Heredoc (`<<'PY'`) wird nichts ersetzt, also entstand eine Datei, die
**wörtlich so hieß**, und `[ -f "$ANKERFEHL" ]` traf nie zu. Folge: ein toter
Anker meldete sich als **„NICHT GEFANGEN"**, also als blinder Wächter.

**Gemessen am 2026-09-16 an zwei Fällen, deren Zeile ich selbst verschoben
hatte** — gemeldet wurden 3 durchgerutschte, davon waren **zwei tote Anker**.
Genau die Verwechslung, vor der Sages Tafel warnt: *eine grün gebliebene
Gegenprobe hat zwei mögliche Ursachen, die das Gegenteil voneinander verlangen*
(„bau einen Wächter" gegen „zieh den Fall nach"). Der Pfad kommt jetzt aus der
Umgebung.

⚠ **Und der dritte war wirklich blind — eine Sabotage, die nichts ändert, was
der Wächter SIEHT.** Sie entfernte `selected` von der ersten Option; ein
`<select>` **ohne** `selected` wählt aber ohnehin den ersten Eintrag. Getauscht
wird jetzt die Reihenfolge.

### Geprüft

```bash
node tests/smoke_kategorien.mjs        # echter Browser, an der GEBAUTEN index.html
bash tests/gegenprobe_kategorien.sh    # Wegwerf-Kopie, MIT Bau-Schritt
```

### ⚠ `T(k)` FÄLLT NICHT ZURÜCK — ES GIBT DEN SCHLÜSSEL HERAUS (Klaus 2026-09-16)

Klaus im Bild: auf dem Ordner-Bildschirm stand **„1 Rezepte · +6
fldInOrdnern"** — der Schlüsselname statt des Wortes.

```js
function T(k){ return (LANGS[CL]||LANGS.de)[k] || k; }
```

Bei einem **fehlenden** Schlüssel gibt `T(k)` den **Schlüssel zurück**, also
immer etwas Wahres. Ein `T('x') || 'Rückfall'` dahinter kann deshalb **nie**
greifen — der Rückfall sah aus wie eine Absicherung und war keine.

**Dieselbe Familie wie `a ?? b` bei `null` und `${X:-vorgabe}` bei leerem X:**
ein Ausdruck, den die Schnittstelle anders deutet als der Schreibende. *Der
Prüfstein bleibt: schreib hin, was du meinst.*

⚠ **DER WÄCHTER MISST DIE FAMILIE, NICHT DEN EINZELFALL.** Er sammelt jeden
`T('…')` aus dem Quelltext und besteht darauf, dass der Schlüssel in `LANGS.de`
steht. **Beim ersten Lauf hat er sofort fünf weitere gefunden** —
`catmapAsFolder`, `catmapTitle`, `catmapSub`, `catmapOk`, `catmapSkip`,
allesamt im Zuordnungs-Dialog beim Import, der deshalb seit längerem
Schlüsselnamen anzeigte. Alle in acht Sprachen nachgetragen, dazu `catmapKeep`.
Gemessen: **207 benutzte Schlüssel, alle vorhanden.**

⚠ **Und der Wächter auf die Ordner-Zeile fragte nur nach der ZAHL** („+2") und
war für das Wort daneben blind. **Gefunden hat es Klaus' Bild, keine Probe.**

⚠ **ZWEI TOTE ANKER IM SELBEN LAUF — und diesmal hat die Gegenprobe es gesagt.**
Beide zeigten auf Zeilen, die ich eine Stunde vorher selbst geändert hatte. Die
am selben Tag reparierte Anker-Prüfung meldete sie **als tot** statt als blinde
Wächter; vorher hätte dieselbe Lage „NICHT GEFANGEN" gemeldet und in die
falsche Richtung gewiesen.

⚠ **BENANNTE GRENZE:** für „der Schlüssel-Sammler findet überhaupt etwas" steht
**kein** Gegenprobe-Fall. Um ihn leerlaufen zu lassen, müsste eine Sabotage
**alle** `T('…')`-Aufrufe auf doppelte Anführungszeichen umstellen — `fall`
ersetzt aber nur die erste Fundstelle. Mein erster Anlauf tauschte die
**Definition** von `T()` aus; der Sammler liest die **Aufrufe**, und die blieben
unverändert, also rutschte der Fall zu Recht durch. Gedeckt ist die Zusicherung
trotzdem: der Haupt-Wächter verlangt ausdrücklich `gesamt > 20` und fällt damit
mit aus. *Ein Fall, der nichts messen kann, sähe wie Deckung aus.*

Zuletzt gemessen (2026-09-16, nach der Schlüssel-Reparatur): **67 grün · 0 ROT**
(207 Schlüssel geprüft) · Gegenprobe **44 gefangen · 0 durchgerutscht · 0 aus
falschem Grund · 0 tote Anker**.

⚠ **DIE ZAHL DAVOR BLEIBT DANEBEN STEHEN, weil sie den Fund gemacht hat:**
derselbe Lauf meldete zuerst **39 gefangen · 3 durchgerutscht**. Zwei der drei
waren tote Anker (Zeilen, die ich selbst verschoben hatte), einer ein wirklich
blinder Wächter. Nur die zweite Zahl zu nennen hiesse, den Befund durch seine
Reparatur zu ersetzen.

⚠ **Die Gegenprobe baut zwischen Sabotage und Messung neu.** Ohne
`python3 build.py` misst sie die alte `index.html`, und jeder Fall wäre „nicht
gefangen".

### ⚠ EINE KENNUNG MUSS GENAU EINMAL VORKOMMEN — zwei „Sushi" waren zwei Reiter (Klaus 2026-09-16)

Klaus mit Bild: *„oben sind zwei Kategorien Sushi selektiert. Also bei der
Arbeit, die du jetzt gemacht hast, passiert genau das. Oben zwei selektiert,
obwohl ich nur eine angeklickt habe."*

**Das war keine Anzeigefrage, sondern eine Rechenfrage.** Eine Pille trägt
`on` genau dann, wenn `CAT===c.id`. Standen **zwei** Einträge mit derselben
Kennung in der Liste, markierte ein Tipp folgerichtig **beide** — sie sind
für die App dieselbe Kategorie. `catsAlle()` hängte `CATS`, `CATS_NEU` und
`catsFremd()` aneinander, **ohne zu prüfen, ob eine Kennung schon dabei war.**

**Was jetzt gilt: `catsAlle()` gibt jede Kennung genau einmal heraus**, die
erste gewinnt. Das ist kein Filter auf der Anzeige, sondern eine Zusicherung
an der Quelle — jede Zähl- und Zeichen-Stelle liest dieselbe Liste.

⚠ **UND DIE KENNUNG IST JETZT ZU SEHEN.** Zwei Kategorien dürfen denselben
**Namen** tragen; sie zu unterscheiden war bisher unmöglich. Der
Umbenennen-Dialog zeigt neben jedem Namen die Kennung **mit ihrer
Zeichenzahl** (`"sushi" ·5`) — ohne die Zahl sehen `"sushi"` und `"sushi "`
gleich aus, und genau so entstehen zwei Einträge, die keiner auseinanderhält.

### Kategorien löschen, zusammenlegen, neu anlegen (Klaus 2026-09-16)

*„Kategorie löschen und zusammenlegen bauen."* Der Weg: 📂 **Ordner** →
**✎ Kategorien umbenennen** → 🗑 an einer Zeile bzw. **＋ Neue Kategorie**.

Löschen fragt **immer** nach dem Ziel, denn eine Kategorie zu entfernen heißt,
ihre Rezepte umzuhängen. Drei Antworten, und sie sind **drei**, nicht zwei:

| Wahl | was mit `r.cat` geschieht |
|---|---|
| eine andere Kategorie | trägt deren Kennung |
| **ausdrücklich ohne** (`''`) | leer — landet sichtbar unter „Ohne Kategorie" |
| **es war nichts zu verschieben** (`null`) | gar nichts, die Kategorie war leer |

⚠ **`null` und `''` AUSEINANDERZUHALTEN IST DER GANZE PUNKT.** Wer beides als
„leer" liest, meldet dem Nutzer ein Umhängen, das nie stattfand — dieselbe
Familie wie `${X:-vorgabe}` bei leerem X. *Schreib hin, was du meinst.*

**Eine feste Kategorie verschwindet über `CATS_AUS` (`mrzcatsaus9m`), und
nur solange sie leer ist.** `katAnzahl(id)===0` wird bei jedem `catsAlle()`
neu gerechnet: kommt wieder ein Rezept hinein, ist der Reiter von selbst
zurück. Ein Riegel, der eine Kategorie mit Inhalt verschwinden ließe, wäre
ein stiller Datenverlust.

⚠ **UND EIN WÄCHTER DAZU WAR BLIND — er löschte eine FREMDE Kategorie.** Die
verschwindet ohnehin, sobald kein Rezept mehr auf sie zeigt; der `CATS_AUS`-
Riegel wurde dabei **nie gemessen**. Gemessen wird jetzt an einer **festen**
Kategorie, die nur dieser Riegel wegnehmen kann.

⚠ **UND `＋ Neue Kategorie` SETZTE DEN FINGER IN EINE FREMDE ZEILE.** Es
fokussierte „die letzte" — `catsAlle()` hängt die mitgebrachten aber **hinter**
die eigenen, also stand der Cursor im Namensfeld einer fremden Kategorie.
Gesucht wird jetzt **nach der Kennung** der neu angelegten Zeile. Gefunden hat
es ein Wächter, nicht das Nachdenken.

### ⚠ EINE PROBE, DIE WIRFT, IST ROT — NICHT EIN TOTER LAUF

`page.click` auf ein `[data-kid="sushi"]`, das nicht da ist, wartete 30 s und
warf. Die Probe starb **ohne ihre Schlusszeile**, und die Gegenprobe urteilt an
den roten Zeilen — ein Absturz sah damit aus wie ein blinder Wächter, und man
suchte am falschen Ende. Kimhubs Lehre vom 2026-08-24, an einer anderen Tür.

Ein Absturz-Fänger (`unhandledRejection`/`uncaughtException`) zählt jetzt ein
ROT, schließt Browser und Server und **druckt die Schlusszeile**.
`process.exit()` ist dabei tabu: es wirft den stdout-Puffer weg.

⚠ **UND EINE SABOTAGE DARF DIE VORBEDINGUNG NICHT TREFFEN.** Der Fall
„catsFremd findet nichts mehr" ersetzte den **Rückgabewert** der Funktion
durch eine leere Liste — das nimmt den Sammel-Reiter „Ohne Kategorie" mit,
`renderCatNav` zeichnet gar keine Pille, und die Probe stirbt an ihrem
**Wartepunkt**, bevor ein Wächter seine rote Zeile drucken konnte. Rot war es
beides Mal; nur trug die rote Zeile den falschen Namen. Übersprungen wird
jetzt genau das Mitgebrachte. *Eine Sabotage muss treffen, was der Wächter
misst — und die rote Zeile muss den Namen der Zusicherung tragen.*

### Geprüft

Zuletzt gemessen (2026-09-16, nach dem Löschen/Zusammenlegen): **87 grün ·
0 ROT** · Gegenprobe **55 gefangen · 0 durchgerutscht · 0 aus falschem Grund ·
0 tote Anker**. Beide Rückgabewerte **direkt** gelesen, nicht hinter einer Pipe.

⚠ **Die Zahl davor bleibt daneben stehen, weil sie den Fund gemacht hat:**
derselbe Lauf meldete zuerst **54 gefangen · 1 aus falschem Grund**. Der eine
war kein Fehler im Code, sondern eine Sabotage, die die Vorbedingung traf —
siehe oben.

### 🏷️ KATEGORIE ZUORDNEN AUS DER REZEPTZEILE (Klaus 2026-09-16)

Klaus: *„links neben dem Papierkorb da noch einen reinmachen, zu einer
anderen Kategorie zuordnen … dann geht eine Leiste auf und ich kann wählen"*
· *„ich kann eine neue Kategorie anlegen, direkt aus dem Rezeptbuch. Und es
wandelt dahin."*

Das **🏷️** steht links neben dem Papierkorb. Die Auswahl trägt alle
Kategorien (die aktuelle mit ✓), darunter abgesetzt **„ohne Kategorie"** als
Weg zurück und **＋ Neue Kategorie**: Namen tippen, fertig — die Kategorie
entsteht **und** das Rezept ist im selben Griff dort.

**Gesetzt wird NUR `r.cat`.** Der Ordner bleibt, wo er ist — die Trennung vom
selben Tag. Ein `fld_…`-Altbestand in `r.cat` wird dabei **ersetzt**, nicht
danebengelegt.

⚠ **DER TRICK FUNKTIONIERT, UND ZWAR OHNE ZUTUN.** Klaus: *„dann müsste auch
der Ordner-Button sich in Fisch umwandeln, so wie es bei den anderen auch
passiert."* Leiste, Ordner-Baum und Zeilen-Symbol lesen **alle**
`katVonRezept(r)` — dieselbe Quelle. Wer umhängt, sieht es überall sofort,
und der Weg zurück ebenso.

⚠ **„KOMPLETT" GEHT SCHON — an einer anderen Stelle.** Eine **ganze**
Kategorie hängt 📂 Ordner → ✎ Kategorien umbenennen → 🗑 → Ziel wählen um.
Der neue Knopf ist für **einzelne** Rezepte. Beides zu haben ist kein
Widerspruch: das eine ist ein Handgriff, das andere eine Entscheidung über
alle.

⚠ **EINE QUELLE FÜR ZWEI WEGE.** Eine Kategorie entsteht jetzt an **zwei**
Stellen. Das Anlegen liegt deshalb in `katAnlegen(name)`, und der
Umbenennen-Dialog ruft es auf. Zwei Fassungen ergäben zwei Kennungs-Formate
— und der „eine Kennung kommt genau einmal vor"-Riegel hätte zwei Sorten zu
prüfen.

### ⚠ Sechs eigene Fehler, alle im PRÜFWERKZEUG — keiner im Code

Das ist der Befund dieses Durchgangs, und er gehört so aufgeschrieben: **der
Code stand nach dem ersten Bau; sechsmal falsch war die Messung.**

| Was | warum es nichts (oder das Falsche) mass |
|---|---|
| **eine genagelte Zahl** — „die Leiste zeigt 2" | ich hatte falsch gezählt. Gemessen wird jetzt die **Übereinstimmung** zwischen Leiste und Bestand. *Eine Zahl in einer Prüfung ist kein Vertrag.* |
| **ein toter Selektor** — `.cpill[data-cid="fleisch"]` | die Pille trägt **kein** `data-cid`, sie hängt an ihrem `setCAT('…')`. Der Wächter meldete −1, also „zieht nicht nach", während sie nachzog — **rot aus dem falschen Grund, im Wächter** |
| **die Reihenfolge im DOM statt der sichtbaren Lage** | `.rcard-acts` ist ein Flex-Container: ein `order:9` schöbe den Knopf ans Ende, und zwei Indizes blieben grün. Gemessen wird jetzt, **was man sieht** |
| **zwei Fälle brachten die Probe zum STOLPERN** | ohne den „ohne Namen"-Riegel schliesst sich das Popup, der nächste Zugriff aufs Feld warf. Beide Fälle schlugen sauber zu und meldeten sich als **„rot aus falschem Grund"** — die rote Zeile trug den Absturz statt den Namen ihrer Zusicherung |
| **zwei Riegel deckten einander** | die Auswahl schiebt die Karte nur, wenn sie **in** ihr hängt **und** im Fluss steht. `position:fixed` allein hält sie draussen, `document.body` allein auch. Die Sabotage nimmt jetzt beide — dieselbe Lehre wie `umask`+`chmod` |
| **der Bewegungs-Wächter mass die ERSTE Karte** | die bewegt sich nie: hängt die Auswahl in ihrer Knopfzeile, wächst die Karte nach **unten**, ihr `top` bleibt stehen. Gemessen werden jetzt der **angetippte Knopf** und die Karte **darunter** — was der Finger erlebt |

⚠ **UND EIN ANKER, DER ZWEIMAL TRIFFT, IST KEIN ANKER.**
`document.body.appendChild(pop)` steht auch im Bild-Popup.

### ✅ `NUR_ANKER=1` — tote Anker in Sekunden statt nach neun Minuten

```bash
NUR_ANKER=1 bash tests/gegenprobe_kategorien.sh
```

Fährt **keine** Probe, sondern prüft nur, ob jeder Anker **genau einmal**
trifft. Ein toter Anker fiel bisher erst nach einem vollen Lauf auf — die
Regel *„wer eine Zeile ändert, auf die ein Fall zeigt, zieht den Fall mit"*
steht in dieser Datei und wurde am selben Tag zweimal verletzt. **Eine Regel,
an die man sich erinnern muss, ist keine.** (Kimhub hat denselben Gang; hier
fehlte er.) In dieser einen Sitzung hat er **dreimal** zugeschlagen.

### ⚠ UND DAS AUSWAHL-FENSTER MACHTE SICH SELBST WIEDER ZU (Klaus 2026-09-16)

Klaus am Tablet: *„wenn ich anklicke plus Kategorie, geht kein Feld auf, wie
ich das benennen kann."*

**＋ Neue Kategorie tauscht den Inhalt des Fensters** gegen das Namensfeld.
Danach feuert der „Tipp daneben"-Riegel, sucht den geklickten Knopf **darin**
— und findet ihn nicht mehr, weil er gerade ersetzt wurde. Er hielt das für
einen Tipp nach draußen und schloss. Für Klaus sah es aus, als täte der Knopf
nichts.

⚠ **WORTGLEICH DIESELBE FALLE WIE DIE EMOJI-AUSWAHL AM 2026-09-15**, nur mit
einem anderen Auslöser: dort verschob `scrollIntoView` das Feld unter dem
Finger, hier verschwindet das Ziel aus dem Dokument. *Ein Auswahl-Feld, das
sich selbst wieder zumacht* — zum zweiten Mal in zwei Tagen.

**Repariert wird die URSACHE, nicht der eine Knopf:**

```js
if(!document.contains(e.target))return;   // gerade ersetzt ≠ Tipp nach draußen
```

Jeder künftige Knopf, der den Inhalt ersetzt, ist damit mitgedeckt. *Ein
Riegel am Einzelfall ist morgen am Nachbarn blind.*

### ⚠ UND DIE PROBE WAR DAFÜR BLIND, WEIL SIE SYNCHRON KLICKT

Das ist der Befund, der über diesen Fall hinausreicht. Der Riegel hängt an
einem **`setTimeout(…,0)`**. Klickt eine Probe alles in **einem** Durchgang,
läuft dazwischen kein Timer — der Riegel ist nie registriert, und die Probe
misst eine App, die es so nicht gibt.

| | gemessen am 2026-09-16, **unveränderter Code** |
|---|---|
| Probe klickt synchron | **grün** |
| Probe mit `await tick()` zwischen den Klicks | **ROT** — Klaus' Befund |

**Ein Finger ist langsamer als ein Skript.** Wer eine Bedienung prüft, deren
Code mit `setTimeout`, `requestIdleCallback` oder `requestAnimationFrame`
arbeitet, lässt zwischen den Griffen einen Tick verstreichen — sonst prüft er
den halb aufgebauten Zustand. Erst rot bekommen, dann reparieren.

⚠ **Und fehlt das Feld, wird GEMELDET statt geworfen.** Vorher starb die Probe
am Zugriff auf `null`, und der Fall meldete sich als „rot aus falschem Grund".
Jetzt fallen **sechs** Wächter einzeln, jeder mit seinem Namen in der roten
Zeile.

### Geprüft

Zuletzt gemessen (2026-09-16, nach dem Zuordnen-Knopf): **109 grün · 0 ROT**
· Gegenprobe **66 gefangen · 0 durchgerutscht · 0 aus falschem Grund · 0 tote
Anker**. Beide Rückgabewerte **direkt** gelesen, nicht hinter einer Pipe;
der Baum war vor und nach dem Lauf sauber.

⚠ **Die Zahlen davor bleiben daneben stehen, weil sie die Funde gemacht
haben:** derselbe Durchgang meldete nacheinander **61/1/2**, dann **64/1**.
Nur die letzte zu nennen hiesse, die Befunde durch ihre Reparatur zu
ersetzen.

### ⚠ EIN ORDNER, DEN ES NICHT GIBT, IST KEIN ORDNER (Klaus 2026-09-16)

Klaus am Tablet: *„sie werden immer nur innerhalb eines Ordners verschoben …
als wenn sie in einem eigenen Ordner wären. Und dieser Ordner lässt sich nicht
umbenennen, also lässt sich auch nicht zuordnen, sondern bleibt ein
**unsichtbarer Ordner**."*

**Sein Wort war genau richtig.** Seine sechs KI-erfassten Sushi-Rollen tragen
in `r.folder` eine Kennung, die in `FD` **nicht steht**. Daraus folgt beides,
was er sieht:

| | |
|---|---|
| die Kategorie-Gruppe im Baum | fragt `!r.folder` — sie **fallen heraus** |
| ein Ordner-Eintrag | **gibt es nicht**, der Ordner steht ja nicht in `FD` |
| übrig bleibt | nur die Zahl **„+6 in Ordnern"** |

Ein Ordner, den man nicht öffnen, nicht umbenennen und nicht auflösen kann.

⚠ **DIESELBE LÜCKE WIE AM VORTAG, NUR AM ANDEREN FELD.** Für `r.cat='fld_…'`
ist sie mit `katVonRezept` geschlossen worden; **`r.folder` blieb roh.** *Ein
rohes Feld zu lesen, wo eine Deutung gemeint ist, macht aus einer Kennung zwei
verschiedene* — die Lehre stand seit einem Tag in dieser Datei und traf am
nächsten das Nachbarfeld.

`ordnerVonRezept(r)` ist das Gegenstück: es gibt den Ordner **nur** zurück,
wenn es ihn in `FD` wirklich gibt. Eingesetzt an den **vier** Anzeige-Stellen,
die „liegt es in einem Ordner?" fragen.

⚠ **UND EIN ZWEITER FEHLER KAM DABEI HERAUS.** `katZuSetzen` zeichnete die
Rezeptliste neu, aber **nicht den Ordner-Baum** — wer von dort kam, sah seine
Änderung nicht. Gefunden hat es ein Wächter, nicht das Nachdenken.

**Erst die Probe rot bekommen (drei Wächter), dann repariert.**

⚠ **ZUM ZWEITEN MAL AN EINEM TAG EIN TOTER SELEKTOR IM WÄCHTER.** Die Zeile im
Baum heißt `.fld-rrow`, nicht `.fld-rec`; der Wächter meldete „steht nicht im
Baum", während es dastand. Beim ersten Mal war es `.cpill[data-cid]`.
*Ein Selektor, der ins Leere greift, misst nicht, was er zu messen glaubt* —
und er meldet in die **falsche** Richtung.

⚠ **UND DREI ÄLTERE FÄLLE ZEIGTEN AUF ZEILEN, DIE DIESE ÄNDERUNG BEWEGT HAT.**
Der `NUR_ANKER`-Gang hat sie in **Sekunden** gemeldet — zum vierten Mal an
diesem Tag. Ohne ihn wären es drei „NICHT GEFANGEN" nach neun Minuten gewesen,
und die weisen in die entgegengesetzte Richtung („bau einen Wächter" statt
„zieh den Fall nach").

### Was Klaus dabei gefragt hat — und die Antwort

*„Wenn ich ein Rezept einer anderen Kategorie zuordne, muss die Kennung
angepasst werden? … sonst weist die Kennung auf seinen Ursprung, aber nicht
auf das, was er jetzt ist."*

**Drei Dinge, die man auseinanderhalten muss:**

| | ändert sich beim Zuordnen? |
|---|---|
| **`r.id`** — die Kennung des Rezepts | **nein**, sie gehört dem Rezept |
| **`r.cat`** — auf welche Kategorie es zeigt | **ja, sie wird überschrieben** |
| **`c.id`** — die Kennung der Kategorie | **nein**, sie gehört der Kategorie |

Seine Sorge trifft also nicht zu: `r.cat` wird wirklich ersetzt, nichts weist
danach auf den Ursprung. Ein Rezept lässt sich beliebig oft umhängen.

### Geprüft

Zuletzt gemessen (2026-09-16, nach `ordnerVonRezept`): **113 grün · 0 ROT** ·
Gegenprobe **70 gefangen · 0 durchgerutscht · 0 aus falschem Grund · 0 tote
Anker**. Beide Rückgabewerte **direkt** gelesen; der Baum war vor und nach dem
Lauf sauber.

---

## 🔀 GANZE KATEGORIEN VERSCHIEBEN — Leiste und Ordner-Baum (Klaus 2026-09-16)

Klaus mit Bild: *„Die Kategorien müssen sich per Drag and Drop verschieben
lassen, sowohl in Rezepte als auch in den Ordnern. Also sind sie zugeklappt,
müssen sich ganze Kategorien verschieben lassen."* Der Grund stand daneben:
*„dass Sushi plötzlich zwischen den Getränken aufgetaucht ist. Also zwischen
den Cocktails und den Mocktails."*

**Der Weg:** eine Pille in der Reiter-Leiste oder der Anfasser links in der
Gruppen-Kopfzeile des Ordner-Baums — **Maus ziehen, Finger lang drücken und
ziehen**. Ein Strich zeigt, wohin es fällt; links/oben heißt davor,
rechts/unten dahinter. Die Folge steht in `mrzcatord9m` und überlebt das Neuladen.

⚠ **Der Speicher-Schlüssel ist app-eigen** — Muttis Rezeptbuch (`mrzcatord9`) bleibt leer. Alle drei
Apps liegen auf derselben `github.io`-Adresse; eine Probe besteht darauf.

⚠ **Ein Ordner geht diesen Weg NICHT.** Ordner stehen in `FD` und haben ihre
eigene Reihenfolge; beide in eine Liste zu schreiben hieße, zwei Ordnungen
übereinanderzulegen. „Alle" ebenso wenig — das ist eine **Ansicht**, kein Thema.

⚠ **Die Liste wird vollständig neu geschrieben, nicht ergänzt.** Eine Teil-Liste
hätte Lücken: alle Nicht-Genannten sprängen ans Ende, und ein Zug hätte die
ganze Ordnung umgeworfen. Eine Kategorie, die (noch) nicht darin steht, behält
ihren Platz — gemessen, nicht behauptet.

### ⚠ Vier echte Fehler, und KEINEN hat das Nachdenken gefunden

| Was | Wie es sich zeigte |
|---|---|
| **`renderCatNav` verliert die Finger-Griffe** | `el.innerHTML` wirft die Pillen weg, samt ihrer `touchstart`-Anmeldung. `renderCatNav()` wird an einem Dutzend Stellen **allein** gerufen — auch von `katUmsortieren` selbst: **nach dem ersten Verschieben mit dem Finger ließ sich nichts mehr verschieben.** Der Maus-Weg blieb dabei grün, weil `draggable` im Markup steht |
| **`.fld-grp-hd` gibt es nicht** — die Kopfzeile heißt `.fld-hdr` | der Rückfall `\|\|el` machte das Schattenbild zum **22 px breiten Anfasser**: man zog, ohne zu sehen WAS. Mein eigener Kommentar daneben hatte genau davor gewarnt |
| **`katZiehEnde()` löscht `_katWohin`, bevor es gelesen wird** | in `pillDrop` **und** `fldGrpDrop`. „nach" fiel damit immer auf „vor" zurück — **die Richtung gab es gar nicht** |
| **eine überflüssige Zeile, die wie ein Riegel aussah** | `katZiehMarkenWeg()` in `_tddEnd`: `_tddMove` räumt die Marken bei jeder Bewegung schon weg, und ein Treffer zeichnet ohnehin neu. *Ein Riegel, den keine Probe von seinem Fehlen unterscheiden kann, ist eine Behauptung* — er ist raus |

### ⚠ Und FÜNF eigene Wächter waren dabei blind — alle von der Gegenprobe entlarvt

Das ist der Befund dieses Durchgangs: **der Code stand nach wenigen Anläufen;
fünfmal falsch war die Messung.** Gefunden hat sie kein Nachdenken, sondern der
volle Lauf und das Nachstellen von Hand.

| Wächter | warum er nichts maß |
|---|---|
| „ein ORDNER bekommt keinen Anfasser" | **es gab gar keinen Ordner.** `.some(…)` über eine leere Liste ist immer falsch. Jetzt wird der Ordner gestellt — und dass es ihn gibt, eigens gemessen |
| „die Leiste verliert beim Neuzeichnen ihre Griffe" | vor der Messung lief `showSc`, und das meldet über `render()` die Griffe wieder an. Zuletzt wird jetzt `renderCatNav()` **allein** gerufen — genau so, wie `katUmsortieren` es tut |
| „ein Strich zeigt im Baum, wohin es fällt" | `.fld-grp` trägt **schon** einen Schatten; „nicht `none`" ist dort immer wahr. Gemessen wird jetzt der **Unterschied** zur ungezogenen Gruppe |
| „kein Strich bleibt stehen" | bei einem Treffer zeichnet `katUmsortieren` ohnehin neu. Gemessen wird jetzt das **Weiterziehen**, wo nur das Aufräumen in `_tddMove` greift |
| „„Alle" ist nicht ziehbar" | hing an **einer Zahl** („genau eine Pille ohne Kennung"). Sobald ein Ordner dazukam, war sie zwei — rot, ohne dass eine Zusicherung gefallen wäre. *Eine Zahl in einer Prüfung ist kein Vertrag* |

⚠ **Zwei der Gegenprobe-FÄLLE waren selbst falsch**, und beide sind bekannte
Sorten: einer wies `out` neu zu — **`out` ist `const`**, also meldete er einen
Absturz statt der Zusicherung; einer suchte „fa**e**llt", während die rote Zeile
„fällt" trägt. *Eine Sabotage muss treffen, was der Wächter misst — und die rote
Zeile muss den Namen der Zusicherung tragen.*

### ⚠ Und der Finger-Wächter griff zuerst neben den Schirm

Beim ersten Lauf stand die Leiste bei **`top −541`** (ein früherer Abschnitt
hatte die Seite heruntergescrollt) und die letzte Pille bei **`left 1464`** von
1280 — `elementFromPoint` gab dort `null` zurück, und der Wächter meldete „kein
Strich", als wäre der Code kaputt. Die Ausgangslage wird jetzt **gesetzt statt
vorgefunden**, die Griffe kommen aus den wirklich sichtbaren Pillen, und ein
**Selbst-Riegel** daneben besteht darauf: liegen sie nicht auf dem Schirm, hat
der ganze Abschnitt nichts gemessen. *Ein Fall, der nichts messen kann, sähe
sonst wie eine bestandene Prüfung aus.*

⚠ **BENANNTE GRENZE:** für „ein kurzer Tipp zieht NICHT" steht **kein**
Gegenprobe-Fall. Der Riegel ist die Uhr selbst — ohne abgelaufenen Langdruck
gibt es kein Schattenbild, und keine Sabotage an einer einzelnen Zeile kann
eines im selben Tick erzeugen.

## 🪣 DER SAMMEL-EIMER TRÄGT SEINEN EIGENEN NAMEN — auch beim Zuordnen (Klaus 2026-09-16)

Klaus: *„und bei Kategorie zuordnen aus den Rezepten erscheint die Kategorie
Sushi nicht."*

**Sie erschien sehr wohl — nur unter zwei verschiedenen Namen.** Die Zeile im
Zuordnen-Fenster nahm den fest verdrahteten Text `T('katZuOhne')` („ohne
Kategorie"), während Leiste und Ordner-Baum `katBeschriftung(c)` lesen. Klaus
hatte den Sammel-Eimer `__ohne` auf **„Sushi"** umbenannt — seine eigene
Aufnahme des Umbenennen-Dialogs zeigt „Sushi" mit der Kennung `"__ohne"`.

*Dieselbe Sorte wie „zwei Stellen zählten dieselbe Sache verschieden", nur am
**Namen** statt an der Zahl.*

⚠ **UND DER ZUSTAND BLEIBT DANEBEN STEHEN.** `__ohne` ist ein **Zustand**, kein
Thema: wer ihn umbenennt, gibt **jedem** künftigen Rezept ohne Kategorie diesen
Namen. Das steht jetzt als kleiner Hinweis (`.kzp-ohne-hin`) neben dem eigenen
Namen — und **nur dann**, sonst wäre es Zierde statt Auskunft. Beide Richtungen
sind bewacht.

### ⚠ Zwei benannte Abweichungen zu den Schwestern

Diese App blendet in der Reiter-Leiste **Kategorien ohne Inhalt aus**
(`if(cnt===0&&c.id!=='all')return '';`), der Ordner-Baum zeigt dagegen alle.
Daraus folgt zweierlei für die Wächter, und beides steht im Code:

| Wächter | was er hier anders macht |
|---|---|
| „der Ordner-Baum zeigt dieselbe Folge wie die Leiste" | vergleicht die **Schnittmenge** in beide Richtungen. Ein Vergleich der ganzen Listen wäre hier **immer** rot, ohne dass eine Zusicherung gefallen wäre |
| „eine Kategorie ohne Eintrag in der Folge geht nicht verloren" | legt der neuen Kategorie ein Rezept dazu. Ohne eines stünde sie so oder so nicht in der Leiste, und der Wächter hätte **nichts** gemessen |

*Drei Apps dieselbe Zusicherung behaupten zu lassen wäre in einer davon eine
Lüge* — die Regel gilt hier wörtlich.

### Geprüft

```bash
node tests/smoke_kategorien.mjs           # echter Browser
NUR_ANKER=1 bash tests/gegenprobe_kategorien.sh   # tote Anker in Sekunden
bash tests/gegenprobe_kategorien.sh       # Wegwerf-Kopie (`python3 build.py`)
```

Zuletzt gemessen (2026-09-16, nach dem Umsortieren): **145 grün · 0 ROT** ·
Gegenprobe **91 gefangen · 0 durchgerutscht · 0 aus falschem Grund · 0 tote
Anker**. Beide Rückgabewerte **direkt** gelesen, nicht hinter einer Pipe; die
Prüfsummen des Baums waren vor und nach dem Lauf gleich.

⚠ **Die fünf blinden Wächter und die zwei falschen Fälle sind in Muttis
Rezeptbuch gefunden worden** — hier steht die Fassung, die danach entstand.
Der Lauf, der sie fand, meldete dort **73 gefangen · 4 durchgerutscht · 3 aus
falschem Grund**. Nur die letzte Zahl zu nennen hieße, die Befunde durch ihre
Reparatur zu ersetzen.

---


---

## 🧬 HERKUNFT AM REZEPT UND EINE KENNUNG, DIE UMBENENNEN ÜBERSTEHT (Klaus 2026-09-16)

Klaus: *„das Rezept Export, dass es die Spore trägt. Wenn ich es wieder einfüge,
soll die Spur mit drin bleiben."* — und sein eigener Einwand gleich danach:
*„dann haben wir zwei Spuren drin, das könnte einen Konflikt geben."*

### Der Konflikt löst sich auf, wenn man zwei Dinge trennt

| | was es ist | wie viele |
|---|---|---|
| **die Spore** | *wer bin ich* — die Identität der App in diesem Browser | **genau eine** je App, kommt **nie** aus einer Datei |
| **die Herkunft** | *woher kommt dieses Rezept* | eine je Rezept, wird nur **angehängt** |

Ein Rezept trägt deshalb **keine Spore**, sondern einen Vermerk (`r.herkunft`).
Hundert Rezepte dürfen hundert Herkünfte tragen — das ist Auskunft, keine
Kollision. Eine Import-Datei ist `untrusted external data`; sie darf nie ändern,
**wer diese App ist**.

### ⚠ Die Kennung war das Stück, auf das es ankam

Bis zum 2026-09-16 stand im Hinzufügen-Weg:

```js
newRecs.forEach((r,i)=>{r.id=maxId+i+1;});   // die mitgebrachte Nummer flog weg
```

Es gab damit **keine Identität, die über zwei Geräte hinweg gilt** — „ist das
dasselbe Rezept?" musste am **Namen** entschieden werden. Daraus folgte beides,
was Klaus erlebt hat:

| | vorher | jetzt |
|---|---|---|
| ein Rezept **umbenannt**, alte Datei importiert | kam als **zweites** dazu | wird an `r.uid` erkannt — **kein Doppel** |
| zwei **verschiedene** Rezepte, gleicher Name | das zweite verschwand **still** | beide landen, jedes mit eigener Kennung |
| eine Datei **ohne** `uid` (alles vor v10) | — | geht weiter den alten Namens-Weg |

`r.id` bleibt die **lokale** Nummer (der Platz in dieser App), `r.uid` ist die
**Identität** des Rezepts. Zwei Dinge, zwei Felder.

### Die Kette (Weg 3, Klaus' Wahl)

`r.herkunft` ist eine Liste von Stationen `{k, d}` — Kennung und Datum.

- **Gedeckelt auf 5** (`HERK_MAX`). Wird gekürzt, steht `herkGekuerzt: true` dabei
  — *wo gekürzt wurde, steht dass gekürzt wurde.*
- **Keine Wiederholung** direkt hintereinander: zweimal exportieren hängt nichts an.
- ⚠ **NUR DIE KENNUNG, NIE EIN GERÄTENAME.** „Klaus-Handy" wäre ein Hinweis auf
  eine **Person** und wandert mit jedem Rezept zu Fremden. Die Kennung tut das nicht.
- Kommt dasselbe Rezept auf zwei Wegen zurück, **gewinnt die längere Kette** — sie
  weiß mehr. Das ist die einzige Stelle, an der zwei Herkünfte aufeinandertreffen.
- ⚠ **`lokal-…` ist kein Beweis**, nur eine stabile Marke dieses Browsers. Wer nie
  ans Netz angedockt hat, hat keine signierte Kennung; eine ehrliche lokale Marke
  ist besser als gar keine Herkunft, und sie **sagt es im Namen**.

### ⚠ Und ein vierter Befund fiel beim Lesen heraus: der Merge-Weg brachte die Ordner nicht mit

`onMerge` fasste `FD` **nicht** an. Ein Rezept, das in der Datei in einem Ordner
lag, zeigte danach auf einen Ordner, den es hier nicht gibt — **Klaus'
„unsichtbarer Ordner"**, an seiner Quelle statt an der Anzeige. Fehlende Ordner
kommen jetzt mit; **vorhandene werden nicht überschrieben**.

Nebenwirkung, und eine gute: seitdem gilt für „was kommt unsichtbar mit?" **eine**
Zahl für beide Weisen. Vorher wären es zwei verschiedene gewesen.

### Der Import sagt jetzt, was man nicht sehen wird

> ℹ️ **2** ohne Kategorie — sie erscheinen unter „Ohne Kategorie"

Klaus' sechs Sushi lagen in der Datei und waren in der App nirgends gezeichnet.
*Die Auskunft war da, nur nicht dort, wo jemand hinsieht.*

### ⚠ Drei blinde Stellen, alle von der Gegenprobe entlarvt — keine im Code

| Was | warum es nichts maß |
|---|---|
| „der eigene Ordner wurde nicht überschrieben" | las `find(id).name` — und `concat` legt den fremden **daneben**, `find` trifft den ersten. Gemessen wird jetzt **zusätzlich**, dass keine Kennung doppelt vorkommt |
| „die mitgebrachte Kennung bleibt" | **gab es gar nicht.** Der Fall rutschte durch, weil die Zusicherung fehlte — ohne sie wäre der ganze Weg umsonst |
| zwei Sabotagen trafen den **Nachbarn** | ein Gerätename in einem dritten Feld wirft „genau zwei Felder" um, an `k` geklebt „die Station ist dieser Knoten". Sabotiert wird jetzt `_knotenKennung()` selbst — dann bleibt der Identitäts-Wächter grün und **nur** der Namens-Wächter kann fallen |


### ⚠ UND ES GAB ZWEI IMPORT-WEGE — beim ersten Bau fand ich nur einen

Die Datei kommt über `importData(e)` herein und nennt ihre Liste `imported`;
der **Tresor** kommt über `importJsonFromVault(input)` und nennt sie `recs`.
Meine Bestandsaufnahme suchte nach der ersten Form. **Gemergt war damit eine
halbe Reparatur** — der Tresor-Weg hätte weiter am Namen verglichen, und genau
dort liegen Klaus' Sicherungen.

Aufgefallen ist es beim Nachziehen nach Muttis Rezeptbuch: dort stand
`existingNames` **zweimal**. *„0 Treffer" ist erst dann eine Aussage, wenn man
belegt hat, dass man überall hineingesehen hat.*

**Repariert wird die Ursache, nicht der zweite Fall:** das Zusammenführen steht
jetzt an **einer** Stelle (`_zusammenfuehren`), beide Wege gehen hindurch. Ein
dritter Weg, der morgen dazukommt, ist damit von selbst richtig — und ein
Wächter besteht darauf, dass der Dubletten-Riegel **genau einmal** im Code steht.

⚠ **Und vier Gegenprobe-Fälle wurden dabei zu toten Ankern**, weil der Code in
die gemeinsame Funktion wanderte. Die Anker-Prüfung hat sie als **tot** gemeldet,
nicht als „nicht gefangen" — das ist der Unterschied zwischen „zieh den Fall
nach" und „bau einen Wächter", und er weist in entgegengesetzte Richtungen.

### Geprüft

```bash
node tests/smoke_herkunft.mjs        # echter Browser, an der GEBAUTEN index.html
bash tests/gegenprobe_herkunft.sh    # Wegwerf-Kopie, MIT Bau-Schritt
```

Zuletzt gemessen (2026-09-16, nach dem Tresor-Weg): **37 grün · 0 ROT** ·
Gegenprobe **12 gefangen · 0 durchgerutscht · 0 aus falschem Grund · 0 tote Anker** · `smoke_kategorien`
unverändert **145 grün · 0 ROT**. Beide Rückgabewerte **direkt** gelesen.

⚠ **Der Export ist auf `version: 10` gehoben** und trägt zusätzlich `knoten`.
Ältere Fassungen lesen die Datei weiter (die neuen Felder stören sie nicht) —
aber sie **nutzen** sie nicht. *„Von dir zu Mutti und zurück" trägt erst, wenn
beide Bücher es können.*

## 🌐 DER EINSTELLUNGS-BILDSCHIRM SPRACH STELLENWEISE NUR DEUTSCH (Klaus 2026-09-16)

Klaus, mit Bild aus der **englischen** Oberfläche: *„Mit dem Netzwerk verbinden
in Einstellungen ist nicht übersetzt worden und genauso Mistral-Schlüssel"* —
und gleich danach: *„Und Werkzeuge und Pinnwand. Die beschreibenden Texte sind
auch nicht übersetzt."*

### Der Mechanismus — und wo er still durchfällt

Eine Beschriftung wird übersetzt, wenn **beides** stimmt: sie trägt eine `id`,
**und** diese id steht in der Namensliste des Setzers in `applyLang`. Fehlt
eines von beidem, bleibt sie **still deutsch** — kein Fehler, keine rote Zeile,
nur ein deutscher Satz in einer englischen Oberfläche.

**Gemessen am 2026-09-16:** 13 Beschriftungen des Einstellungs-Bildschirms
hatten keine `id`. Nachgetragen sind **elf** Schlüssel in **acht** Sprachen:

| | |
|---|---|
| `sMistralLbl` · `sMistralSub` | der Mistral-Schlüssel (EU) und seine Erklärung |
| `sNetzHead` · `sNetzLbl` · `sNetzSub` | 🌐 NETZWERK (SBKIM) — „Mit dem Netz verbinden" |
| `sToolsHead` · `sToolsSuchLbl` · `sToolsSuchSub` | 🧩 WERKZEUGE — Such-Werkzeug |
| `sToolsPinLbl` · `sToolsPinSub` | Pinnwand |
| `sOfflineCap` | „Offline-fähig" in der Versionszeile |

⚠ **DIE VERSIONSNUMMER BLEIBT AN EINER STELLE.** Die Zeile heisst jetzt
`Version 10.0 · <span id="sOfflineCap">Offline-fähig</span>` — nur das **Wort**
wird übersetzt. Die ganze Zeile in acht Sprachen zu führen hiesse, dieselbe
Nummer achtmal zu pflegen, und die siebte wäre beim nächsten Versionssprung
falsch.

### ⚠ Und der Wächter fragte zuerst nach dem NAMEN statt nach der WIRKUNG

Mein erster Anlauf verlangte: *„trägt die Zeile eine id, die ein LANGS-Schlüssel
ist?"* — und meldete prompt **drei Zeilen als stumm, die sehr wohl übersetzt
werden**: sie hängen an einem Schlüssel mit **anderem Namen**
(`sApiKeyLbl` ← `T('apiKeyLbl')`, `sA11yHead` ← `T('a11yHead')`). *Ein Wächter
auf den Namen misst nicht, was ein Nutzer erlebt — und er meldet in die
FALSCHE Richtung.*

**Was jetzt gemessen wird:** derselbe Bildschirm auf Deutsch und auf Englisch,
über den echten Weg (Navi-Knopf, dann die Sprach-Auswahl). **Jede Beschriftung,
die dabei stehen bleibt, braucht einen Grund** — entweder steht ihr Satz im
Wörterbuch und ist dort in beiden Sprachen derselbe, oder sie steht namentlich
als Ausnahme da (Eigenname der App, ©-Zeile, E-Mail, Versionsnummer, der
Zähler). Alles andere ist rot, **mit dem stehengebliebenen Satz in der roten
Zeile**.

### ⚠ Der Fund, den erst diese Messung gemacht hat

`updateStatus` trug den Satz *„Updates werden automatisch im Hintergrund
bereitgestellt."* fest im Markup. Er wird nur ersetzt, wenn jemand auf „Auf
Updates prüfen" tippt — auf Englisch stand er also dauerhaft auf Deutsch. Meine
Quelltext-Inventur hat ihn **nicht** gesehen (er hat ja eine `id`); gefunden hat
ihn der Lauf im Browser.

⚠ **BENANNTE GRENZE:** er steht jetzt in der Namensliste, also setzt ein
Sprachwechsel die Zeile auf ihren Ruhesatz zurück — eine gerade angezeigte
Update-Meldung ginge dabei verloren. Der Update-Hinweis selbst hängt an einem
eigenen Banner (`#updBanner`) und bleibt davon unberührt.

### ⚠ Zwei Fallen beim Bau der Probe, beide netzweit schon aufgeschrieben

- **`window.LANGS` gibt es nicht.** `const LANGS={…}` auf oberster Ebene hängt
  **nicht** am window-Objekt — dieselbe Falle, die in Muttis Rezeptbuch die
  Inhalts-Stufe still tot gelegt hat (`window.R`). Die Probe greift auf den
  globalen Lexikal-Bereich zu (`typeof LANGS!=="undefined"`), nicht aufs Fenster.
- **Warten auf die Bedingung, nicht auf die Uhr.** Mein Mixarium legt beim Start
  eine Animation über den Schirm und klappt danach seine Navi-Leiste zusammen;
  der Knopf ist da, hat Grösse und ist trotzdem nicht zu treffen. Die Probe
  wartet darauf, dass er **wirklich obenauf liegt** (`elementFromPoint`), und
  fährt die Leiste über denselben Weg heraus wie eine Maus. Hier trifft beides
  sofort zu — die Zeile steht trotzdem in allen drei Apps gleich, damit nicht
  zwei Fassungen entstehen.

### Geprüft

```bash
node tests/smoke_einstellungen_sprache.mjs        # echter Browser, DE → EN → DE
bash tests/gegenprobe_einstellungen_sprache.sh    # Wegwerf-Kopie, MIT Bau-Schritt
```

Zuletzt gemessen (2026-09-16): **41 grün · 0 ROT** · Gegenprobe **7 gefangen ·
0 durchgerutscht · 0 aus falschem Grund · 0 tote Anker** · `smoke_kategorien`
unverändert **145 grün**, `smoke_herkunft` **37 grün**. Beide Rückgabewerte
**direkt** gelesen, nicht hinter einer Pipe.

⚠ **Die Zahlen davor bleiben daneben stehen, weil sie die Funde gemacht haben:**
derselbe Durchgang meldete zuerst **29 grün · 2 ROT** (vier Zeilen als „stumm",
davon drei zu Unrecht — siehe oben) und die Gegenprobe **6 gefangen · 1 aus
falschem Grund** (eine Sabotage, die eine fremde Zusicherung umwarf).

⚠ **Und derselbe Ausgangslagen-Riegel wie in der Nachbar-Gegenprobe:**
`grep -q "0 ROT"` liest „10 ROT" als Erfolg. In `gegenprobe_herkunft.sh` stand
er noch so und ist mit nachgezogen — gemessen wird die ganze Schlusszeile.

---


---

## 📷 EIN KAMERAFOTO WURDE NICHT HERUNTERGERECHNET, SONDERN ABGEWIESEN (Klaus 2026-09-18)

Klaus: *„Das Problem zur Zeit, es ist glaube ich schon behoben innerhalb des
Codes, und zwar, dass das Kamerabild automatisch beim Fotografieren
heruntergerechnet wird … gerade eben habe ich getestet, und die Kamera hat
höhere Auflösung gefahren."*

**Der Befund stimmt, und „schon behoben" war er nicht.** Gemessen im Code auf
`origin/main`, nicht vermutet:

```js
if(file.size>5*1024*1024){toast('⚠️ Bild zu groß (max. 5 MB). Bitte ein kleineres Foto wählen.');return;}
const fr=new FileReader();
fr.onload=async ev=>{ … resizeImage(orig,1200,0.90) … };
```

⚠ **DER RIEGEL STAND VOR DEM WERKZEUG, DAS IHN UNNÖTIG MACHT.** `resizeImage`
lief erst **nach** der Prüfung — bei einem Foto über 5 MB kam es also **nie
dran**. Verkleinert wurde nur, was ohnehin klein genug war. Über die ganze
Git-Historie zurückverfolgt: die Zeile steht seit der ersten Fassung dieser
Datei, **kein Commit hat sie je durch ein Verkleinern ersetzt.**

⚠ **UND „BITTE EIN KLEINERES FOTO WÄHLEN" IST AM TABLET EIN TOTER RAT.** Die
Auflösung entscheidet die **Kamera-App**; ein `<input type="file"
capture="environment">` kann sie nicht vorgeben — `capture` sagt nur, *welche
Quelle sich öffnet*, nicht *wie groß das Ergebnis wird*. Es gibt keinen Weg,
das Foto klein aufzunehmen. *Wer eine Grenze nennt, die der Nutzer nicht
einhalten KANN, hat einen toten Knopf mit Beschriftung gebaut.*

### ⚠ Und die 5 MB waren nie die Grenze dieser Schnittstelle

Gemessen an der Doku (`platform.claude.com/docs/en/build-with-claude/vision`,
geprüft 2026-09-18), nicht aus dem Gedächtnis:

| | |
|---|---|
| Claude-API, je Bild | **10 MB base64** — und ein zu großes Bild rechnet die API **selbst** herunter |
| 5 MB | gilt auf **Amazon Bedrock und Google Cloud** — Wege, die diese App nicht geht |
| Größte Kanten | 8000×8000 px |

⚠ **UND GEPRÜFT WURDE DIE FALSCHE ZAHL.** Der Riegel las `file.size`, die
Schnittstelle sieht den **base64-String** — und der ist um ein Drittel größer.
Eine 4-MB-Datei ergibt 5,3 MB Nutzlast. *Zwei Zahlen, die niemand
auseinanderhielt.*

### Was jetzt gilt

| | vorher | nachher |
|---|---|---|
| Foto über 5 MB | **abgewiesen**, Toast | **heruntergerechnet und verarbeitet** |
| gemessen wird | `file.size` der Eingabe | der **base64-String der Ausgabe** |
| Deckel | 5 MB (Eingabe) | **4 MB base64** (Ausgabe), mit Nachrechnung |
| Speicher-Riegel | — | **40 MB** Rohdatei, mit der Zahl in der Meldung |
| Weg hinein | `FileReader` → 33-MB-Text → verkleinern | **`createImageBitmap(datei)`** → verkleinern |

**Alles geht durch eine Tür:** `bildFuersNetz()` bzw. `scanBildAufbereiten()`.
Der Deckel gilt für das **Ergebnis**, also wird nachgerechnet statt gehofft —
passt die erste Stufe nicht, geht es über `BILD_NETZ_STUFEN` nach unten
(kleinere Kante **und** härtere Kompression), fail-soft bis zur kleinsten.

⚠ **DER DECKEL IST EIN ARGUMENT, NICHT NUR EINE KONSTANTE.** Bei 1200 px wiegt
die Nutzlast ein Zehntel des Deckels — die Nachrechnung springt im Normalfall
**nie** an, und keine Probe könnte sie von ihrem Fehlen unterscheiden. Mit
einem übergebenen Deckel lässt sie sich einzeln fragen und einzeln
gegenprüfen. *Eine Rechnung, die man nicht einzeln fragen kann, kann man auch
nicht einzeln gegenprüfen.*

### ⚠ Ein zweiter Fund nebenbei: `resizeImage` deckelte nur die BREITE

`Math.min(1,maxW/img.width)` — ein Hochformat-Kamerafoto mit 3000×4000 wurde zu
**1200×1600**: die lange Kante stand bei **1600**, nicht bei 1200. Bei
1000×5000 griff die Rechnung **gar nicht**. Der Nachbar `_compressImgStage1`
hat immer schon `Math.max` genommen — *zwei Funktionen nebeneinander, zwei
Regeln für dieselbe Sache.* Gedeckelt wird jetzt die lange Kante; kleiner wird
ein Bild dadurch nie falsch, nur wirklich so klein wie angegeben.
**Tafel-Evolutions-Klausel: benannt, nicht stillschweigend getauscht.**

### ⚠ Und ein dritter: der Stapel-Weg schickte das ORIGINAL an Mistral

Der **Einzel**-Weg (`triggerScan`) gab die verkleinerte Fassung an die OCR, der
**Stapel**-Weg (`runBatchScan`) das unveränderte `origData`. *Zwei Wege, ein
Dienst, zwei Nutzlasten* — und nirgends stand, warum. Angeglichen an den
Einzel-Weg, dessen Größe sich im Betrieb bewährt hat; ein PDF bleibt
unberührt, dort gibt es keine Kante zu deckeln. Der Wächter **zählt** seitdem
beide Aufruf-Stellen: ein bloßes „enthält `bildFuersNetz`" wäre noch grün,
wenn einer der zwei Anbieter wieder am Verkleinern vorbeigeht.

### ⚠ Vier eigene Fehler, alle in der MESSUNG — keiner im Code

Das ist der Befund dieses Durchgangs, und er gehört so aufgeschrieben: **der
Code stand nach dem ersten Bau; viermal falsch war die Probe.**

| Was | warum es nichts (oder das Falsche) maß |
|---|---|
| „kein Aufruf geht nach draußen" | **verbot das Richtige.** Die App liest bei Sitzungsstart den SBKIM-Briefkasten (`Sage-Protokol/…/SIGNAL.json`) — das ist ihre Aufgabe, kein Befund. Gemessen wird jetzt, dass **kein Bild** an eine KI geht |
| `window.scanData` | **gibt es nicht.** `scanData` ist ein top-level `let` und hängt **nicht** am window-Objekt; die Probe setzte und las eine ANDERE Variable und meldete „verarbeitet ein Foto über 5 MB nicht", während der Code tadellos war. Wortgleich dieselbe Falle wie `window.R` und `window.LANGS` |
| ein Deckel von **60 000 Bytes**, fest hingeschrieben | das gestellte Foto ist reines **Rauschen** — der schlimmste Fall für JPEG — und kommt selbst auf der kleinsten Stufe nicht darunter. Die Probe war ROT, obwohl die Nachrechnung lief. *Eine Zahl in einer Prüfung ist kein Vertrag*; der Deckel wird jetzt aus der Messung **abgeleitet** |
| `new Image().src=''` | **feuert kein `onload`.** Der Gegenprobe-Fall „das Rezeptbild fällt weg" ließ die Probe **hängen**, statt sie rot zu machen: sie starb an „promise was garbage collected", und die rote Zeile trug den Namen des Absturzes statt den der Zusicherung. Jetzt mit `onerror` **und** Frist |

⚠ **UND EINE ZUSICHERUNG WAR BEI NULL TRIVIAL WAHR:** „das Rezeptbild ist
kleiner als die Netz-Fassung" stimmt auch dann, wenn es **gar nicht da** ist.
Ein fehlendes Bild wäre die beste Note gewesen. Verlangt wird jetzt beides.

### ⚠ Das Rauschen im gestellten Foto ist Pflicht

Eine einfarbige Fläche komprimiert auf wenige KB — die Probe hätte den Fall
„über 5 MB" **nie erreicht** und wäre still grün geblieben, ohne etwas gemessen
zu haben. Zwei **Selbst-Riegel** bestehen deshalb darauf, dass das gestellte
Foto wirklich über 5 MB groß und wirklich Hochformat ist. *Ein Fall, der nichts
messen kann, sähe sonst wie eine bestandene Prüfung aus.*

### Benannte Grenzen

- ✅ **Der Sicht-Test IST gefahren — Klaus am 2026-09-18: „Hat
  funktioniert."** Hier stand: *„Der Sicht-Test bleibt bei Klaus. Gemessen
  ist, dass die Nutzlast klein ist und der Weg durchläuft — nicht, wie die
  Erkennung sich an seinem Tablet anfühlt."* Der Satz war richtig, **solange
  ihn niemand gefahren hatte**; das Kamerafoto geht jetzt an seinem Gerät
  durch, mit seiner Kamera.
  ⚠ **Was sein Wort NICHT belegt, bleibt daneben stehen:** wie **gut** die
  Erkennung ausfällt · ob ein Querformat-Foto anders läuft als ein Hochformat ·
  und der **Stapel**-Weg (`runBatchScan`), der an diesem Tag mit angeglichen
  wurde. Er hat gemeldet, was er gemeldet hat — *eine Bestätigung auf mehr
  auszudehnen, als sie trägt, ist dieselbe Sorte Fehler wie eine geratene
  Zahl.*
- **Ein zu großes Bild für die Leinwand des Browsers ist nicht gemessen.**
  Manche Geräte (iOS deckelt bei ~16,7 Megapixeln) geben eine überdimensionierte
  Leinwand **leer** zurück statt mit einem Fehler. Dagegen steht der Weg über
  `createImageBitmap` (die Ziel-Leinwand bleibt klein) — ein Wächter auf den
  leeren Fall steht **nicht** da, weil ein weißes Rezeptblatt von einer leeren
  Leinwand nicht sicher zu unterscheiden ist und ein geratener Schwellwert
  schlimmer wäre als keiner.
- **Für den Anthropic-Aufruf im Stapel steht kein eigener Gegenprobe-Fall** —
  sein Anker lautet je App anders, und ein Fall, der je App anders lautet, ist
  eine zweite Fassung. Gedeckt ist er durch die **Zählung** der zwei
  Aufruf-Stellen.

### ⚠ Woher die Erinnerung „ist schon behoben" kommt — es gibt ZWEI Bild-Wege

Diese App hat **zwei** Wege, über die Bilder hereinkommen, und nur einer war
kaputt:

| Weg | Grenze | verkleinert? |
|---|---|---|
| 📷 **KI-Scan** („Foto aufnehmen", der Kamera-Knopf) | 5 MB | **nein** — wies ab |
| 📎 **KI-Buch** (`kbk*`, „Bilder hinzufügen") | 15 MB | **ja**, seit jeher (`kbkResize`, lange Kante) |

**Klaus' Erinnerung war also nicht falsch, nur am anderen Weg.** Der KI-Buch-Weg
rechnet wirklich herunter und hat es immer getan; der Kamera-Knopf hängt am
KI-Scan. *Zwei Funktionen für dieselbe Sache, zwei Grenzen, zwei Verhalten —
und keine Stelle, an der beides nebeneinander stand.* Muttis Rezeptbuch und
Mein Mixarium haben den KI-Buch-Weg gar nicht (gemessen: null Treffer für
`kbkResize`), dort gab es nur den kaputten.

⚠ **Der KI-Buch-Weg ist NICHT angefasst.** Er deckelt bei 1600 px und 15 MB,
zählt bis 30 Bilder und hat seine eigene gewachsene Begründung. Ihn auf
denselben Deckel zu ziehen wäre eine Änderung ohne Befund — eingereiht, nicht
nebenbei gemacht.

### Geprüft

```bash
node tests/smoke_kamera_bild.mjs                     # echter Browser, echtes Foto
NUR_ANKER=1 bash tests/gegenprobe_kamera_bild.sh     # tote Anker in Sekunden
bash tests/gegenprobe_kamera_bild.sh                 # Wegwerf-Kopie
```

## 🧽 REINIGUNG VOR DER KI · 🛡 PRÜFUNG AUF KNOPFDRUCK · BILDAUFTRAG (Klaus 2026-10-14)

Vorbild ist Workflow PDF #112/#113 („Erst wenn etwas an eine KI geht, wird gereinigt: Bild-Metadaten und versteckter
Text"). Klaus' drei Antworten für die Rezeptbücher: **„Seiten als Bild"** · **„Prüfen auf Knopfdruck"** ·
**„Bildauftrag einmal anhalten"**. Beide Rezeptbücher und Mein Mixarium tragen dieselbe Fassung.

⚠ **BIS HIERHER GING EIN PDF ROH AN DIE KI** — als `document` an Claude (AI-Scan einzeln und im Stapel, „PDF-Text
auslesen") und als ganze Datei an Mistral OCR — im Text-Import über Mistral OCR (`handleOcrTxtFile`) sogar
PDF **und** Foto als Originaldatei. Samt Text, den man auf der Seite nicht sieht.

- **Seiten als Bild:** `pdfFuersNetz` zeichnet die Seiten mit pdf.js (1400 px breit, höchstens `KI_PDF_SEITEN_MAX` = 10;
  mehr wird beim Senden gesagt), deckt versteckten Text in der Kopie zu (`WFP.Reinigung.versteckt`/`zudecken`: weiß auf weiß,
  unsichtbar gesetzt, blass, winzig, außerhalb der Seite) und nimmt Bild-Metadaten heraus. Claude bekommt Bild-Blöcke,
  Mistral OCR je Seite ein Bild. `pdfSicherSenden` ist die eine Tür für alle drei Wege.
- **Einmal anhalten** (`kiReiniger`, `[data-ki-halt]`): „Ohne ihn senden" / „Abbrechen" — einmal je Sendevorgang, beim
  Stapel einmal für den ganzen Stapel; nach „Abbrechen" geht NICHTS mehr hinaus und nichts wird vermerkt.
- **Der Vermerk** `kiEntfernt` steht am Rezept (AI-Scan einzeln über `acceptScan`, Stapel direkt) und auf der Rezeptkarte
  („🧽 Vor dem Senden an eine KI entfernt", aufklappbar, `[data-ki-entfernt]`).
- **Fotos gehen nie als Original hinaus:** `bildFuersNetz` gab bei einem Dekodier-Fehler die ORIGINALE data-URL zurück
  (samt EXIF/Ort). Jetzt `''`, und jeder Aufrufer bricht ab und sagt es.
- **🛡 Datei prüfen** (Knopf `#scanPruefBtn` im Scan-Bereich, erscheint nach dem Wählen einer Datei): prüft die
  ORIGINALDATEI mit dem Prüfkern des Auslieferungsprüfers (`assets/eingang.js`, `pruefer-anhang.js`, `pruefer-mail.js`,
  `pruefer-formate.js` — byte-1:1 aus Workflow PDF), auf dem Gerät, ohne Netz. Markiert, entfernt nichts; mit „Was jetzt tun"
  und „keine Virenprüfung". Läuft NUR auf Knopfdruck.
- **Bildauftrag:** `_bildHolen` fragt vorher `bildAuftragFreigabe` — steht im Auftrag (aus Rezeptname, Zutaten, Schritten)
  eine Anweisung an eine KI (`PrueferMail`, Kennung `KI-ANWEISUNG`), hält es einmal an („Trotzdem senden" / „Abbrechen").
- **pdf.js und die Texterkennung kommen von `/Workflow-PDF/vendor/`** (dieselbe Adresse, wie bei den WorkFlohs) — nicht vom
  CDN: pdf.js startet seinen Worker sonst von einer fremden Herkunft (gemessen: genau daran scheiterte die Probe zuerst).
- ⚠ **Benannte Grenzen:** nur die ersten 10 Seiten gehen an die KI · Text über einem Foto / über sichtbarer Schrift bleibt ·
  schräger Text wird nicht beurteilt · „PDF-Text auslesen" zeigt die Stellen nur im Halt (der Text landet im Eingabefeld,
  an keinem Rezept) · Texte nur Deutsch und Englisch (die übrigen sechs Sprachen zeigen Englisch) · ohne Netz zu
  `/Workflow-PDF/vendor/` geht kein PDF hinaus und die Prüfung meldet „ungeprüft" · lädt `pruefer-mail.js` nicht, hält der
  Bildauftrag nicht an (fail-soft) · der Stapel-Scan hat keinen Prüf-Knopf je Datei.
- Proben `tests/smoke_reinigung.mjs` (identisch in beiden Rezeptbüchern; erfundene PDFs, KI gestellt; braucht den
  Workflow-PDF-Klon, `WFPDF_KLON=…`) · `tests/gegenprobe_reinigung.mjs` (13 Fälle gegen die gebaute `index.html`,
  `NUR_ANKER=1`, `NUR_FALL=…`).
- ⚠ Nicht gemessen: am Tablet, mit echten Rezept-PDFs, mit echter KI.
- **Der vierte Weg — Text-Import über Mistral OCR** (`handleOcrTxtFile`): ein PDF geht als gereinigte Seitenbilder, ein Foto
  über `bildFuersNetz`. Er war beim ersten Umbau übersehen worden; gefunden beim Übertragen nach Mixarium.
- **Das Kreativbuch schickt nur Rezepttext an die KI** (`_kbRun`); seine eingelesenen Bilder und PDFs (`kbkFileIn`,
  `kbkProjIn`) bleiben auf dem Gerät. Dort ist nichts zu reinigen; einen Prüf-Knopf gibt es dort nicht (benannte Grenze).
- ⚠ In der Probe muss die Schlüssel-Einführung (`obMaybeInterceptScan`) abgeschaltet werden — sie fängt den ersten Scan ab,
  solange im Speicher kein Schlüssel liegt (sie fragt den Speicher, nicht `getSavedKey`).
- Gemessen 2026-10-14: `smoke_reinigung` **35 grün · 0 ROT** · Gegenprobe **14 gefangen · 0 durchgerutscht · 0 gestolpert · 0 tote Anker**.
  Bestand grün (a5 8, b3 11, bildausschnitt 37, doppelte_namen 3, einstellungen_sprache 41, foodzine_bild 18, herkunft 37,
  kamera_bild 29, kategorien 145, ki_bild 20, rollout 13, schluessel_loeschen 27, web_import 31, windowr 13, zugangscode 39,
  `npm test` 7 · 0). ⚠ `smoke_wortkarte` stürzt ab — auch auf dem Stand VOR dieser Änderung (gemessen).
  ⚠ Eine erste Gegenprobe ist verworfen: ich hatte die Probe geändert, während sie lief (sie kopiert den Baum je Fall). Cache meinrezeptbuch-v98.

## Netzweit — gilt in jedem Repo, steht in Sage

Freibrief · Gerätename · frisch von `origin/main` · Ton · kein PII · Ehrlichkeit:
**[`Sage-Protokol/docs/NETZWEIT.md`](https://github.com/lausiklauskn-png/Sage-Protokol/blob/main/docs/NETZWEIT.md)**. Verträge:
**[`INTERFACES.md`](https://github.com/lausiklauskn-png/Sage-Protokol/blob/main/docs/INTERFACES.md)**. Die Fallen beim Abzweigen und
Veröffentlichen: **[`LEHREN.md`](https://github.com/lausiklauskn-png/Sage-Protokol/blob/main/docs/LEHREN.md)**.

> Die alte Fassung dieser Datei steht vollständig in
> [`docs/archiv/CLAUDE-2026-08-22.md`](docs/archiv/CLAUDE-2026-08-22.md).

## 🛡 Prüfliste vor dem KI-Richter (Sage Bau 04.J, 2026-10-14)

`sbkim/04_match.js` ist neu aus dem Kanon kopiert (Sage #1082). Der KI-Richter prüft vor dem Senden die Suchfrage und jede fremde Antwort mit der Prüfliste (`assets/pruefer-mail.js`). Fehlt die Liste, läuft er nicht. Eine Antwort, in der eine Anweisung an eine KI steht, geht nicht an die KI; sie bekommt das Urteil „gefahr“ und das Feld `ausgeschlossen: "ki-anweisung"`. Damit die Liste zu jedem Zeitpunkt da ist, steht sie in der SBKIM-Kette direkt nach 04, unter derselben Adresse `?v=2` wie beim Bildauftrag. Gemessen im Browser: nach dem Laden steht `SbkimMatch._meta.prueflisteGeladen === true`. In einer Kopie ohne diese Zeile steht dort `false`. Das Tablet ist nicht gemessen.

### 📐 Seitenbilder mit 300 dpi (Klaus 2026-10-14: „Die Qualität muss 100 % stimmen")

`pdfFuersNetz` zeichnet jede Seite jetzt mit **300 dpi**, berechnet aus der echten Seitengröße (A4 → 2480 × 3508); die lange Kante ist auf 5000 px gedeckelt. Gespeichert wird als JPEG mit 92 %.
Bisher waren es 1400 px Breite bei 85 %. Gemessen in Sage mit Tesseract an 20 kleinen, blassen Zeilen: **9 falsch → 0**.
Liegt ein Seitenbild über 4 MB base64, wird es zuerst härter gepackt und erst danach kleiner gezeichnet (`_kiSeiteJpeg`).
Jedes `getDocument` läuft mit `isEvalSupported:false` (CVE-2024-4367).

⚠ Die Claude-Schnittstelle verkleinert große Bilder selbst (ab etwa 1568 px lange Kante); den vollen Gewinn hat Mistral OCR.

Proben:
- `smoke_reinigung`: 300 dpi gemessen, kein eval.
- Gegenprobe `NUR_FALL="QUALITÄT"`: 2 gefangen.

Am Tablet nicht gemessen.

## 🪪 Manifest-id: eine EIGENE Kennung, nicht die Hauptadresse (Klaus 2026-10-18)

Gemessen an `chrome://webapks` am Tablet: `"id": "./index.html"` ergab für Mein Rezeptbuch
**und** Muttis Rezeptbuch dieselbe Kennung `https://lausiklauskn-png.github.io/index.html` —
Chrome rechnet `id` vom **Ursprung** aus, nicht vom Ordner der App. Chrome hielt beide für
**eine** App: das Menü sagte „Diese App wurde bereits installiert", das Öffnen scheiterte
(„App konnte nicht geöffnet werden"). Derselbe Fehler ist am selben Tag in Mein-Mixarium behoben (#264).

- `app-manifest.json`: `"id": "/Mein-Rezeptbuch/index.html"` — die Startadresse ohne Anhängsel, also genau
  die Kennung, die Chrome ohne `id` genommen hätte. Cache `meinrezeptbuch-v110 → meinrezeptbuch-v111`.
- Probe: `node tests/smoke_manifest_id.mjs`, läuft in `npm test` mit (`test/manifest_id.test.js`) (rechnet wie Chrome, fragt die Rechnung an
  gestellten Lagen; mit dem alten Wert von Hand nachgestellt: 2 ROT).
- ⚠ Eine schon installierte Kopie behält die alte Kennung: **einmal deinstallieren und neu
  installieren.** Die Rezepte hängen an der Adresse, nicht an der App — vorher trotzdem ein Export.

## ⬇ Installieren auch oben in der Kopfleiste (Klaus 2026-10-18)

Klaus: *„da, wo der Installationsbutton in den Einstellungen zu finden ist, vermutet keiner, dass er die App
installieren kann … setze den Installationsbutton oben in die Navi-Leiste zusätzlich."* `#pwaKopfBtn` steht als erster
Knopf in `.hbtns` (bis 479 px nur ⬇, darüber „⬇ Installieren"; Name aus `T('pwaBtn')`, alle 8 Sprachen). Er steht
**immer** da, solange die App nicht installiert läuft — nicht erst nach `beforeinstallprompt`. Weg als App (CSS über
`display-mode`, damit nichts springt, dazu `pwaKopfRefresh()` in `pwaRefresh`) und nach `appinstalled` (`_pwaInstalliert`).
Ein Tipp nimmt dieselbe Logik wie die Leiste (`triggerPWA`); ohne Angebot des Browsers steht die Anleitung
(`pwaHow`/`pwaHowIos`) als `#pwaKopfHilfe` dunkel auf weiß unter der Kopfleiste (gemessen Kontrast 17,4).
Bis 359 px weicht die Versions-Pille (steht in den Einstellungen), nur im Browser. Cache v112.
Gemessen (Playwright, `/Mein-Rezeptbuch/`): sichtbar bei 320 · 360 · 412 · 1280 px ohne Angebot · kein Querlaufen,
Kopfhöhe unverändert 30 px · standalone: Kopf- und Einstellungs-Knopf weg · nach `appinstalled` weg · mit gestelltem
Angebot ruft er `prompt()` · keine Installierbarkeits-Fehler. ⚠ Am Tablet nicht gemessen.

## 📐 Gerade ziehen & verbessern (Klaus 2026-11-28)

Klaus: *„nur ein kleines Modell … die Fixierung der Seiten … das automatische Ausrichten und Erkennen … die Perspektive angepasst …
für schlechte Fotos … Schärfe … Kontrast … die Farbe, aber nicht viel.“* „Bild anpassen“ → **Gerade ziehen & verbessern**
(`blatt-gerade`), auch direkt aus der Meldung nach „Bild eingefügt“. Reiter **Ecken** (vier Punkte, von selbst auf das Blatt gesetzt,
ziehen, „Ecken finden“, „Ganzes Bild“, „Drehen“) und **Ergebnis** (gerade gezogen; Helligkeit, Kontrast, Farbe ±40, Schärfe).
- Rechnung `kern/oberflaeche/blatt.mjs` (ohne DOM, nach Workflow PDF `blatt.js`/`scan-bild.js`, kein Modell, kein Netz), Fenster
  `kern/oberflaeche/blatt-fenster.mjs` (gemeinsam mit dem Mixarium). Kern **0.34.0**, PWA **0.20.0**.
- Unsicher erkannt → die Punkte liegen auf dem ganzen Bild, und das steht da. Nichts geändert → das Bild bleibt Byte für Byte.
- ⚠ Der Name `blatt` war in `A` schon vergeben (Blättern); die spätere Fassung gewann, der Knopf tat nichts. `test/neu-aktionen.test.js`
  verbietet doppelte Aktionsnamen.
- Proben: `test/kern-blatt.test.js` (8) · `tests/smoke_neu_blatt.mjs` (24 grün; von Hand gegengeprüft: 8 Sabotagen, jede rot mit ihrem Namen).
  `smoke_neu_bedienung` zählt das neue Werkzeug mit. ⚠ Nur an einem gestellten Foto gemessen; am Tablet und an echten Kochbuchseiten nicht.
- **Nach dem Foto-Scan gleich ein KI-Bild (Klaus 28.11., 0.20.1):** wird ein gescanntes Rezept gespeichert (`s.form.ausScan`), bietet die Meldung
  „KI-Bild erzeugen“ an; ohne OpenAI-Schlüssel „Schlüssel eintragen“ → Schlüsselfenster → danach gleich die Rückfrage zum KI-Bild.
  `smoke_neu_scan` prüft beides (ohne die Markierung 3 ROT). ⚠ `smoke_neu_scan` bricht in diesem Behälter im PDF-Teil ab, auf main genauso.


## 🎙 Spracherkennung auf dem Gerät (Whisper) neben Google (Klaus 30.11.2026)

Einstellungen → **Spracherkennung**: Wahl Google oder „Auf dem Gerät“ (erst wählbar, wenn eine Stufe geladen ist), Stufen Klein/Mittel/Groß
(Whisper base/small/large-v3-turbo, int8, 77/249/1085 MB), Erklärung hinter dem „i“, **Testfeld** (Sprache wählbar, Probesatz,
„Anderer Satz“, „Eigener Satz“; einmal sprechen, Google und jede geladene Stufe nebeneinander; **nur gemessene Werte**).
- Kern `oberflaeche/spracherkennung.mjs` (0.35.0), App `neu/spracherkennung.mjs` (0.21.0), eingesteckt in `diktat.mjs` als `Erkennung`.
  **Nicht Modul 21:** das Mikrofon der neuen App kommt aus dem Kern, Modul 21 dient nur der alten App.
- **Pin:** feste Fassung je Stufe in der Adresse (`remotePathTemplate`), SHA-256 der beiden großen Dateien nach dem Laden; stimmt eine
  nicht, wird die Stufe gelöscht. transformers.js 4.3.2 (gebündelt, `transformers.min.js`) von jsDelivr, Modelle von Hugging Face.
- ⚠ **Stille geht nie ans Modell:** gemessen erfindet Whisper auf 3 s Stille „und das ist ein sehr guter Punkt.“
- ⚠ **Die Sprache entscheidet:** Whisper bekommt die Sprache der Oberfläche. Russisch gesprochen bei deutscher Oberfläche wird
  **ins Deutsche übersetzt** (gemessen), nicht als Fehler gemeldet. Paschtu bleibt von Haus aus bei Google (je Sprache umschaltbar).
- ⚠ „Laden“, „Weg“, „Treffer“ sind in `neu/sprachen/*` schon anders belegt; deshalb „Herunterladen“, „Erkennung“, „Trefferquote“.
- Android: `paket/android/nachbessern.mjs` setzt RECORD_AUDIO (Probe `test/paket-android-mikrofon.test.js`, Gegenprobe rot).
- Gemessen (Testbrowser der Sitzung, wasm, ein Strang; russischer Satz, ~10 s): Klein 55 %/6,1 s, Mittel 85 %/16,3 s Rechenzeit.
  ⚠ **Am Tablet nicht gemessen.** Benannte Grenzen: kein WebGPU, kein Mehrstrang (GitHub Pages ohne crossOriginIsolated), während
  Whisper rechnet hört niemand zu, Geräusche sind keine Stille.
- Proben: `test/kern-spracherkennung.test.js` (8; Gegenprobe 4 Sabotagen, alle gefangen) · `tests/smoke_spracherkennung.mjs` und
  `tests/smoke_neu_spracherkennung.mjs` (echtes Whisper; brauchen `TRANSFORMERS_NPM`, `WHISPER_ABLAGE`, `AUFNAHME`, siehe Dateikopf).

## 🗂 Whisper und gemeinsame Ablage (Nachtsitzung 01.12.2026, PWA 0.22.0, Kern 0.36.0)

Gegenstück zu Mein Mixarium vor59 (am Tab S6 bestätigt). Bauregel: Sage `docs/BAUREGEL_WHISPER_ABLAGE.md`.
- `neu/spracherkennung.mjs` nach Mixariums Fassung, angepasst (Zeilen `zeile`, Knöpfe `knopf klein`/`akz`, `L` durchgereicht, `art: 'kueche'`):
  Testfeld mit zwei Knöpfen **Google** und **Whisper**, jeder hört bis „Fertig“; Google über `diktiere` wie das Diktat; Ergebnis-Karten mit Dauer,
  Trefferquote, Kernen, Platz. **Ablage** (nur APK, Plugin „ModellAblage“): vorher der Satz „Lege einen Ordner „KI-Modelle“ an und wähle ihn. Alle
  Apps wählen denselben.“, danach Umzug aus dem App-Speicher, Hinweis zum Deinstallieren, Mülleimer fragt bei anderen Apps.
- `denkt(anker, text)` in `neu/app.mjs` (CSS `.denkt`): drehende Punkte mit Sekunden am Suchfeld (Diktat, Sinn-Suche) und im Testfeld.
- Mikrofon-Erlaubnis vorab (`SR.mikro`, Schlüssel `mrzsrweiter9m`), nach einem Neustart steht das Testfeld wieder offen.
- Sinn-Suche: mit Ablage liest Modul 03 das Bedeutungsmodell aus `KI-Modelle/Bedeutungsmodelle/` (`SR.bedeutungBereit`, `SBKIM_MODEL_ROOT`).
- Android: `paket/android/ModellAblagePlugin.java.vorlage` wortgleich aus Mixarium @ `76326c5`, `nachbessern.mjs` byte-gleich mit Mixarium
  (androidx.webkit, `registerPlugin(ModellAblagePlugin.class)`).
- ⚠ **Benannte Grenze Windows:** keine Ordnerwahl; Whisper liegt im Speicher der WebView wie in der PWA, die Gruppe zeigt kein „Ablage wählen“.
- Proben: `tests/smoke_neu_modellablage.mjs` **53 grün** (echtes Whisper Klein aus gestelltem Ordner; `TRANSFORMERS_NPM`, `WHISPER_KLEIN`),
  Gegenprobe von Hand: Satz weg 1 ROT · `SR.weiter` weg 2 ROT · `denkt` im Diktat weg 2 ROT; `test/paket-android-mikrofon.test.js` (ohne
  `registerPlugin` 1 ROT); `npm test` 458 grün; `smoke_neu_spracherkennung` 15 grün. ⚠ `smoke_neu` wackelt (auf main auch, 1–2 ROT),
  `smoke_neu_sprache` bricht auf main genauso ab. ⚠ Am Tablet nicht gemessen.

## 🚩 Update-Fähnchen in der Android-App (Klaus 01.12.2026, PWA 0.22.1, Kern 0.37.0; Brief Sage BRIEF_SITZUNG_2026-12-02_UPDATE-FAEHNCHEN-ALLE-PRO-APPS)

Muster Private Akte. Kern `oberflaeche/update-fahne.mjs` (still prüfen beim Start, beim Zurückholen, alle 15 min; rotes Fähnchen „Update X.Y.Z“ unter
der Fassung, Tipp lädt; Tipp auf die Fassung prüft laut). Android: `paket/android/update/` = DoUpdatesPlugin, UpdateFeed, Json, PluginWorker, NativeUtil
**byte-gleich aus dem Datei-Organizer** (Pin `HERKUNFT.json`, nur `node paket/android/update-nachziehen.mjs --quelle ../Datei-Organizer`), `nachbessern.mjs`
Schritt 7 (Meta-Daten aus `paket/android/update-ziel.json`, REQUEST_INSTALL_PACKAGES, eddsa, `update/` im FileProvider). Feed `paket/android/update-feed.mjs`,
Job `update-server` in `veroeffentlichen.yml` (nur mit „ja“; ohne Schlüssel übersprungen). **Wartet auf Klaus:** öffentlicher Schlüssel in `update-ziel.json`,
Server-Ordner `rezeptbuch`, Geheimnisse `UPDATE_SIGNING_KEY`/`UPDATE_UPLOAD_KEY` (Umgebung `android-production`). Bis dahin kein Fähnchen.
Proben `test/kern-update-fahne.test.js`, `test/paket-android-mikrofon.test.js` (Gegenprobe ohne Anmeldung rot), Browser mit gestellter Brücke. ⚠ Gradle nicht gelaufen, am Gerät ungeprüft.

## 📷 Rezept per QR-Code teilen und empfangen (Klaus 07.12.2026, PWA 0.23.0, Kern 0.38.0)

Klaus' Test mit der APK: Das andere Handy öffnete den Link, ein Fenster ging kurz auf und zu, und nichts passierte.
**Ursache:** Im Code stand `https://localhost/…`, die Adresse der APK selbst (Capacitor `androidScheme https`, `hostname localhost`).
- `teilBasis` (Kern `teilen/qr.mjs`): im Paket die öffentliche Adresse aus `ausgabe.teilen.webAdresse`, im Browser die eigene Seite.
  Fehlt die Adresse, sagt das Fenster es, statt einen toten Code zu zeigen.
- **Empfangsfenster** (`empfangen`, `#empfang`): Name, Zutaten und Schritte; „Ins Buch übernehmen“ / „Erst ansehen“ / „Nein, danke“.
  Ein Tipp daneben schließt nicht. **Ein leeres Gerät beginnt nur mit dem geteilten Rezept** (Klaus); „Nein, danke“ gibt den gewöhnlichen Start.
- Ein Teil-Link im geteilten Text (share_target `?text=`) ist ein Rezept, keine Webseite (`teilLinkIn`).
- Android: Im Browser steht „In meiner App öffnen“ (`intent://teilen?share=…;scheme=<ausgabe.teilen.schema>`, ohne package). Fehlt die App,
  kommt Chrome mit `?keine-app` zurück und zeigt einen Hinweis. Die APK trägt dafür einen intent-filter (`nachbessern.mjs` Schritt 8) und liest
  `getLaunchUrl`/`appUrlOpen`.
- Proben:
  - `tests/smoke_neu_teilen.mjs`: 18 grün. Gegenprobe von Hand: localhost 1 ROT, Tipp daneben 2 ROT, Startrezepte 2 ROT, Teilen-Text 1 ROT.
  - `test/kern-qr.test.js`, `test/paket-android-teilen.test.js` (ohne Schritt 8: 2 ROT).
  - `npm test` 470 grün, `smoke_neu_menue` 27 grün.
  - ⚠ `smoke_neu_bedienung` hat 3 ROT, auf main genauso (Knopf im Rezeptbild, Kopfbild-Form).
- ⚠ **Benannte Grenzen:**
  - Am Gerät nicht gemessen, Gradle nicht gelaufen.
  - Eine schon installierte APK kennt das Schema erst nach dem Neubau.
  - Fehlt die App, gibt es keine stabile Adresse „App holen“.
  - Ein Code trägt nur ein Rezept; ein Paket per Code (`#paket=`) kommt später.

## 💾 Dateien in der APK: speichern, teilen, „Öffnen mit“ (Klaus 07.12.2026, Schritt 3.2, PWA 0.24.0, Kern 0.39.0)

In der APK meldete „Sicherung gespeichert“, obwohl nichts gespeichert war: die WebView kennt keinen Download über `<a download>`, und
`navigator.share` gibt es dort nicht. Eine .json aus WhatsApp war in der Dateiwahl grau (Filter `accept=".json,application/json"`).
- Kern `oberflaeche/dateiausgabe.mjs`: im Browser Download/Web-Teilen wie bisher, in der APK das Plugin **AppDatei**
  (`paket/android/AppDateiPlugin.java.vorlage`, eingesetzt von `nachbessern.mjs` Schritt 9): Androids Speichern-Dialog, Teilen-Menü über den
  FileProvider (`cache/teilen/`), Datei aus „Öffnen mit“/„Teilen“ (intent-filter VIEW und SEND für application/json, Fenster-Ereignis `appdateieingang`).
- App: `dateiGeben`/`dateiTeilenGeben` in `neu/app.mjs`, alle Downloads laufen darüber. „gespeichert“ steht nur da, wenn eine Datei liegt (mit
  ihrem Namen); ohne Wahl „Nicht gespeichert“. Die Dateiwahl filtert nicht mehr nach Typ; geprüft wird der Inhalt.
- Proben: `test/kern-dateiausgabe.test.js`, `test/paket-android-teilen.test.js` (Schritt 9), `tests/smoke_neu_datei.mjs` 16 grün (APK nachgestellt).
  Gegenprobe von Hand: 5 Sabotagen (alte Meldung, Teilen nur mit Web-Teilen, kein Öffnen mit, Filter zurück, Sichern als Download), alle rot.
- ⚠ **Benannte Grenzen:** am Gerät nicht gemessen, Gradle nicht gelaufen · eine ältere APK ohne Plugin meldet „Speichern ging nicht“ · eine Datei,
  die Android als `application/octet-stream` anbietet, bietet die App unter „Öffnen mit“ nicht an (dann „Sicherung einlesen“) · Drucken als PDF war
  in der APK nicht angefasst (seit Paket A, 08.12.2026: Plugin „Drucken“, siehe unten) · höchstens 50 MB über „Öffnen mit“.

## 🪟 Dateien in der Windows-Fassung: „Speichern unter“ mit ehrlicher Meldung, „Öffnen mit“ (Klaus 07.12.2026, PWA 0.24.1, Kern 0.40.0)

Klaus: *„machst du bitte die Windows-Version noch.“* In der Hülle öffnete ein Download „Speichern unter“, die App meldete aber sofort
„gespeichert“ – auch nach „Abbrechen“. Eine .json ließ sich nicht mit der App öffnen.
- `paket/windows/haupt.cjs`: `will-download` (Dialog beginnt im Dokumente-Ordner; nach dem Ende das Ereignis `appdateigespeichert` mit
  gespeichert/Pfad, abgebrochen oder Fehler) · „Öffnen mit“ über die Befehlszeile, auch an ein offenes Fenster (`second-instance`):
  die Datei liegt einmal unter `app://paket/_eingang`, Ereignis `appdateieingang` · `app://paket/_huelle` sagt, dass die Hülle das kann.
  **Weiterhin keine Brücke** (kein preload, kein ipc). Reine Helfer `dateiAusArgv`, `eingangLesen` (≤ 50 MB) in `pfad.cjs`.
- `builder.vorlage.json`: `fileAssociations` für .json. Kern `dateiausgabe.mjs`: Hüllen-Weg (`istHuelle`, `huelleKann`); eine ältere
  Hülle ohne `/_huelle` geht den Browser-Weg. Teilen gibt es in Electron nicht; „Sicherung teilen“ bleibt dort verborgen.
- Proben: `test/kern-dateiausgabe.test.js` (8), `test/paket-windows-dateien.test.js` (4), `tests/smoke_windows_datei.mjs` (echte Hülle,
  Electron 45 unter Linux, `ELECTRON=<pfad> xvfb-run -a node …`, 12 grün; der Dialog ist dort durch einen eigenen will-download-Hörer ersetzt). Gegenprobe von Hand in einer Wegwerf-Kopie: 5 Sabotagen (Ergebnis nicht gemeldet, ältere Hülle ohne `/_huelle`, Start-Datei, zweite Datei, Kern wartet nicht), alle rot.
- ⚠ **Benannte Grenzen:** unter Windows nicht gemessen · erst ein neu gebauter Installer kennt die Dateizuordnung · kein Teilen unter Windows.

## 🪧 Erste Schritte und „🎁 Rezepte holen“ (Klaus 07.12.2026, Schritt 3.3, PWA 0.25.0)

Klaus: *„Wenn die App installiert wurde, egal wie, soll oben erst einmal eine Leiste entstehen. Wie möchtest du Rezepte haben? … vorgekaut mit
Button … wegklicken … aus den Einstellungen … für Spätentschlossene.“*
- Leiste `#erste` (`ersteHtml` in `neu/app.mjs`) oben auf dem Start, unter der Suche. Mit Beispielen: Geschenk behalten · Mehr Rezepte holen ·
  Sicherung einlesen · Leer anfangen. Ohne Beispiele: Geschenkbuch · Mehr Rezepte holen · Sicherung einlesen · Selbst anfangen.
- `E.erste`: leer = steht, solange es keine eigenen Rezepte gibt · `'weg'` (×) · `'fertig'` (leer angefangen) · `'zeigen'` (zurückgeholt über
  Einstellungen → **Rezepte holen** → „Erste Schritte zeigen“; die Gruppe hieß vorher „Beispiele“).
- „🎁 Rezepte holen“ (`paketeFenster`, `paketLaden` mit Prüfsumme): alle Pakete des Katalogs für diese Ausgabe (`fuer` oder `beispiele`).
- In APK und Windows kommt `KATALOG.json` zuerst von der öffentlichen Adresse (`teilen.webAdresse` → `../beispiele/`), ohne Netz aus dem Paket:
  ein neues Paket erscheint ohne neue App. Food-Zine lädt von derselben Quelle (`app.katalog().basis`).
- Proben: `tests/smoke_neu_erste.mjs` (20 grün). Gegenprobe von Hand: Leiste weg, nur Paket-Katalog, Leer anfangen ohne Merker, keine
  Prüfsumme – alle rot. ⚠ Benannte Grenze: „× speichert nicht selbst“ bleibt grün (die App speichert beim Start ohnehin bald).
- ⚠ Am Gerät nicht gemessen. Die Sprachtabellen der sechs übrigen Sprachen sind maschinell übersetzt.

## 📦 Mehrere Rezepte in einem QR-Code (07.12.2026, PWA 0.26.0, Kern 0.41.0)

Auftrag aus der Vorsitzung: ein ganzes Paket per QR-Code, neben dem Einzelrezept. Einstellungen → Sichern → **Mehrere Rezepte per QR-Code**
(`paketQrFenster`): ankreuzen (vorgewählt die gezeigte Kategorie), laufend „n Rezepte · x % eines QR-Codes“. Kern `teilen/qr.mjs`: `paketLink`
(`#paket=z…`, dieselbe Bauart wie `#share=`), `paketPruefen` (Grenze 2953 Bytes, Stufe L), `ausPaketLink`, `istPaketLink`; `teilLinkIn` und `appLink`
kennen `paket`. Empfang über `empfangenPaket` (Namen, „Alle ins Buch übernehmen“, „Nein, danke“; leeres Gerät beginnt nur mit dem Paket).
- **Passt es nicht, gibt es keinen Code**, nur den Satz „passen nicht … (y % zu viel)“; der Knopf bleibt aus, ein erzwungener Tipp meldet es.
- Gemessen an den 42 Startrezepten: **4 bis 8 je Code.** Mehr geht als Sicherung.
- Proben: `test/kern-qr.test.js` (30), `tests/smoke_neu_paket_qr.mjs` 21 grün. Gegenprobe in einer Wegwerf-Kopie: 8 Sabotagen, 8 gefangen.
- ⚠ Benannte Grenzen: am Gerät nicht gemessen · ein Code nahe Version 40 ist am Bildschirm eng · ohne Bilder · Mixarium nicht nachgezogen
  (Zugriff in dieser Sitzung nicht freigegeben; steht im Briefkasten, Runde W).

## 🩹 Sicherung in der APK kam mit 0 KB an (Klaus 07.12.2026, PWA 0.26.1)

Klaus: „der JSON-Export hat keine Datei gespeichert, sondern 0 Kilobyte“. Im Browser ist die Sicherung voll (gemessen 3,9 MB). In der APK trug `AppDatei.speichern` die ganze Sicherung als `b64` im offenen Aufruf über Androids Speichern-Dialog; Capacitor legt ihn dabei im Sicherungs-Bundle der Activity ab (~1 MB). Eine Sicherung mit Bildern ist größer, die Daten gingen verloren, die vom Dialog angelegte Datei blieb leer. Jetzt: Bytes vorher in `cache/speichern/`, `b64` wird aus dem Aufruf genommen, danach Kopie in die gewählte Datei; schlägt das fehl, wird die leere Datei gelöscht. Probe `test/paket-android-teilen.test.js` (mit altem Plugin rot). ⚠ Die Ursache ist aus dem Code geschlossen, nicht am Gerät gemessen; Gradle über `paket-bauen.yml`.

## 📱 App-Zeichen neu: Strichzeichnung auf eigenem Hintergrund (Klaus 07.12.2026, PWA 0.26.2)

Klaus: „Siehst du den weißen Rand im ersten Icon? … nicht ganz so groß … gefährlich nah am Rand … notfalls das Strich-Icon aus der PWA-App und einen neuen Hintergrund.“ `paket/zeichen/rezeptbuch/` neu aus `tools/zeichen-bauen.py`: Hintergrund als warme Wasserfarbe ohne inneres Feld (vorher Kachel mit weißen Ecken), Vordergrund = `icons/rezeptbuch-neu-512.png`, Umkreis 300 px von 341 (88 % der runden Maske, vorher 339), Einzelbild (Windows, ältere Starter) abgerundet ohne Rand, Zeichnung 76 % der Kante. Mixarium dasselbe (Bauer byte-gleich). ⚠ Am Gerät nicht gesehen; wirkt erst mit der neuen APK bzw. dem neuen Installer. Favicons der PWA unverändert (Strichzeichnung füllt 92 % der Breite).

## 📱 App-Zeichen größer: nach dem Rahmen gesetzt, 56 % der Kante (Klaus 08.12.2026)

Klaus mit Foto vom Tab S6 (APK 0.28.2): neuer Hintergrund gut, die Zeichnung aber winzig neben anderen Apps. Gemessen: 484×417 px von 1024
(47 % der Kante). Ursache: `tools/zeichen-bauen.py` setzte nach dem **Umkreis** (Radius 300); eine breite, flache Zeichnung bleibt dabei klein.
Jetzt nach dem **Rahmen**: die längere Seite füllt `ANTEIL` = 56 % (573 px). Klaus hat aus einer Vorschau gewählt (A alt · **B 56 %** · C 63 %,
jeweils unter Kreis-, Squircle- und abgerundeter Maske). C lief in Samsungs Squircle an den Rand, im Kreis wurden die Buchecken abgeschnitten.
Bei B streifen im Kreis (Pixel) nur die Buchecken (Umkreis 355 von 341); das Mixarium bleibt drin (340).
- Nur `icon-foreground.png` neu, Hintergrund und Einzelbild (Windows, 76 %) bytegleich. Striche nicht verdickt: es sind schattierte Röhren, eine
  Dilatation würde die Schattierung zerstören; mit der Vergrößerung werden sie anteilig dicker. Bauer bytegleich mit dem Mixarium
  (`ZEICHEN_ANTEIL=0.63 python3 tools/zeichen-bauen.py …` nur zum Vergleichen).
- Probe `test/paket-zeichen-mass.test.js` (PNG in Node gelesen, 56 % ± 1,5 %, mittig). Gegenprobe von Hand: altes Bild (47,3 %) rot, 63 % rot.
- ⚠ Am Gerät nicht gesehen; wirkt erst mit der neuen APK bzw. dem neuen Installer.

## 🗄 Gemeinsamer Tresor-Ordner (Klaus 07.12.2026, PWA 0.27.0, Kern 0.42.0)

Klaus: *„Die Sicherungen können als JSON gemacht werden, aber das Backup der App, und das soll alles im Prinzip alles an einem Ort sein.
Auch von meinem Mixarium.“* Vorher landete jede Sicherung im Download-Ordner (Browser), in der APK fragte Android jedes Mal, unter Windows „Speichern unter“.
- Einstellungen → Sichern → **Tresor-Ordner wählen**, davor der Satz „Lege einen Ordner „Tresor“ an und wähle ihn. Alle Apps wählen denselben.“
  (Muster: Ablage „KI-Modelle“). Darin `Mein Rezeptbuch/Sicherungen/` und `Mein Rezeptbuch/Rezepte/`; Muttis legt `Muttis Rezeptbuch/…` an, das Mixarium
  später `Mein Mixarium/…`. Der In-App-Tresor (`kern/speicher/tresor.mjs`) bleibt unverändert.
- **Komplett-Sicherung** (Format `schreibe()`, ohne KI-Schlüssel): „Sicherung in den Tresor-Ordner“ (ersetzt den Download, sobald ein Ordner gewählt ist)
  und automatisch **höchstens einmal am Tag, nur nach einer Änderung**, im Leerlauf ≥ 8 s nach dem Start und beim Verlassen der App; die letzten **10**
  automatischen („… (auto).json“) bleiben, von Hand gespeicherte werden nie gelöscht. Merker `E.tresorOrdnerAuto = { tag, pruef }`.
- **Einzelne Rezepte**: ankreuzen → je Rezept eine Datei unter seinem Namen (bereinigt, Doppelte „ (2)“), Format `schreibeEinzeln` (Kern `sicherung`):
  ein Rezept, seine Kategorie und sein Ordner, **ohne** Schlüssel `notizen` (sonst löschte „Ersetzen“ alle Notizen). Teilen und QR bleiben daneben.
- **Sicherung einlesen** zeigt mit Ordner die Dateien (neueste zuerst, Sicherungen und Rezepte getrennt) → Hinzufügen/Ersetzen; der Dateiwähler bleibt.
  „Erste Schritte“: **Tresor-Ordner wählen und wiederherstellen** (neueste nicht-leere Komplett-Sicherung).
- Kern `oberflaeche/tresorordner.mjs` (app-neutral: `titel`, `rezepte`), Türen: Android-Plugin **TresorOrdner** (`paket/android/TresorOrdnerPlugin.java.vorlage`,
  `nachbessern.mjs` Schritt 10, ACTION_OPEN_DOCUMENT_TREE + takePersistableUriPermission, SD-Karte erlaubt) · Windows-Hülle `app://paket/_tresor/…`
  (`haupt.cjs`, `pfad.cjs tresorPfad`: kein „..“, keine Verknüpfung nach draußen, nur .json; Vorgabe Dokumente\Tresor; **ohne Brücke**) · Browser am
  Computer `showDirectoryPicker` (Ordner in IndexedDB `KuechenKern-tresorordner`, je Ausgabe; nach einem Browser-Neustart einmal „Zugriff bestätigen“) ·
  Handy-Browser: keine Tür, die Einstellungen sagen ehrlich, dass es beim Download bleibt.
- ⚠ **Der Baustein wird nur geladen, wenn er gebraucht wird** (Einstellungen, ein Tipp, oder ein Ordner ist schon gewählt). Lighthouse (lokal, Handy-Profil,
  je 5 Läufe, Median, über python http.server ohne Kompression – nur der Vergleich zählt): vorher 70 · LCP 9,46 s · TBT 44 ms · FCP 3,00 s →
  nachher 69 · LCP 9,51 s · TBT 40 ms · FCP 3,05 s. Innerhalb der Streuung (LCP vorher 9,32–9,55 s); app.mjs ist um den Tresor-Teil länger.
- ⚠ Ein eigener Wächter war zuerst blind: `waitForFunction` mit einer **async**-Prüfung ist sofort „wahr“ (eine Zusage ist ein Objekt). Gewartet wird jetzt in Node.
- Proben: `test/kern-tresorordner.test.js` (13), `test/paket-android-teilen.test.js` (+1), `test/paket-windows-dateien.test.js` (+1),
  `tests/smoke_neu_tresorordner.mjs` (Browser mit echtem OPFS-Ordner, frisches Gerät, Handy-Browser, APK gestellt; 40 grün),
  `tests/smoke_windows_tresor.mjs` (echte Hülle, `ELECTRON=… xvfb-run -a node …`; 18 grün), Gegenprobe `tests/gegenprobe_tresorordner.mjs` (16 Fälle,
  `NUR_ANKER=1`, `NUR_FALL=…`): **16 gefangen · 0 · 0 · 0**. ⚠ Der erste volle Lauf meldete **13 gefangen · 2 durchgerutscht · 1 aus falschem Grund** –
  alle drei im Prüfwerkzeug: die Handsicherung war jünger als die Autos (Sabotage traf den Nachbarn), „zweimal am Tag“ übersah „(auto) (2).json“, und
  `tresorPfad` hat drei Riegel, die einander decken (einzeln nicht gegenprüfbar, benannte Grenze; sabotiert wird die ganze Prüfung). `smoke_neu_erste` erwartet jetzt fünf Wege (benannt ersetzt).
- ⚠ **Benannte Grenzen:** am Gerät und unter Windows nicht gemessen, Gradle nicht gelaufen · eine ältere APK ohne Plugin sagt „Diese Fassung … kennt den
  Tresor-Ordner noch nicht“ · im Browser entsteht eine Datei beim Schreiben erst leer (Abbruch mitten im Schreiben → leere Datei; das Wiederherstellen
  überspringt sie) · sehr große Sicherungen gehen in der APK als ein Text über die Brücke (≤ 200 MB) · die Modell-Ablage gibt bei einem Wechsel ihre
  Erlaubnis ab, auch wenn der Tresor zufällig denselben Ordner nutzt (ihr Plugin ist byte-gleich mit dem Mixarium und bleibt unangetastet).

## 🧮 „Quanto costa?“ – Kosten je Rezept, Bons vom Scanner (Klaus 01.12. und 07.12.2026, PWA 0.28.0, Kern 0.43.0)

Plan und Klaus' Entscheidungen: `docs/PLAN_2026-12-01_QUANTO-COSTA.md` (jetzt „gebaut“).
- **Knopf** am Rezept (`.rz-aktion [data-a=kosten]`): viereckig, nur das Symbol `rechner` (＋ − × ÷, eigene Zeichnung im Kern), „Quanto costa?“ nur als
  `title`/`aria-label`. Tipp → **eigenes Fenster je Rezept** (`neu/kosten.mjs`, erst beim Tipp geladen): Zutaten mit Mengen für die Portionen
  (Portionen im Fenster = Portionen am Rezept), je Zutat Packung („500 g“) und Preis; Zutat ohne Menge (Salz) → geschätzter Anteil („ca.“).
  Fehlt die Packung: „Packung?“ – gefragt, nicht geraten.
- **Rechnung** im Kern (`kern/modell/kosten.mjs`): nur der verbrauchte Anteil, Kosten linear in den Portionen. `r.kosten = { preise, verlauf, druck, plan }`
  (in Sicherung und Tresor, **nicht** im QR-Code). Fenster zu → Eintrag mit Datum in den Verlauf (je Tag einer). Am Rezept nur der Wert
  `.kosten-zeile`: „Kosten 7,76 € · 8 Portionen · 0,97 € pro Portion · vorher 0,25 € (März) · +20 % · 3 Zutaten ohne Preis“ – er folgt den Portionen.
  Im Fenster: frühere Berechnungen und Preise je Einkauf („1,00 € → 1,20 €“), Vorschlag „zuletzt … für …“ aus anderen Rezepten.
- **Druck und Wochenplan** (Schalter im Fenster, gemerkt): Druck über `druckRezept(…, { kosten })`, Wochenplan je Gericht für die geplanten Portionen
  plus „Kosten der Woche: … · für n von m Gerichten berechnet“.
- **Einkauf per Sprache oder Tippen** (Hauptweg; Mikrofon der App = Google oder Whisper): `leseEinkauf` versteht „1,99 €“, „1 Euro 99“, „89 Cent“,
  „1 Komma 19“. Zuordnung: gleiches Wort / Teilwort / Abkürzung = **sicher, vorgewählt**; Marke oder Sorte („Birkel Nudeln“) = **Vorschlag zum Antippen,
  nie still**; eine Zutat bekommt nur einen sicheren Posten.
- **Bons** (Klaus 07.12.: kein Handyfoto): Epson-Scanner mit eigener Texterkennung → durchsuchbares PDF oder .txt in **`<Tresor>/Bons/`** (direkt im
  Tresor, für alle Apps derselbe Ordner) oder „Teilen“/„Öffnen mit“ (APK). PDF nur über die **Textebene** (pdf.js, `isEvalSupported:false`); ohne
  Textebene: klarer Satz, nichts gelesen, nichts an eine KI. `leseBon` ohne KI („2 x“, Gewicht, Rabatt, Pfand/Tüte „gehört zu keiner Zutat“, Summe).
  „1 neuer Bon“ im Leerlauf nach dem Start und beim Zurückkommen (`E.bonsGesehen`). Bon → Rezept wählen (passende oben) → Rechner; zugeordnet →
  **`Bons/erledigt/`** (Doppelte „ (2)“). Türen: Android `liesDaten`/`verschiebe`/`liste endungen` (nur json/pdf/txt), Windows `liste ?endungen=`,
  `datei` liest .pdf/.txt (schreiben weiter nur .json), `POST verschiebe`; Browser kopiert und löscht. AppDatei: PDF als `b64`, intent-filter pdf+text.
- **KI** nur auf Knopfdruck „KI fragen (nur Text)“, eigener Anthropic-Schlüssel, nur Text (`kiAuftrag`); vorher Prüfliste (`kiAnweisungen`) → bei einer
  Anweisung an eine KI einmal anhalten. Antworten sind Vorschläge („KI: …“), **nicht vorgewählt**. Ohne Schlüssel: ein Satz, der Rechner geht weiter von Hand.
- Proben: `test/kern-kosten.test.js` (10), `npm test` 520 · 0, `smoke_neu_kosten` 65 grün, Gegenprobe 20 gefangen · 0 · 0 · 0 (Nachbarn grün: tresorordner 40, datei 16, menue 27, erste 20, paket_qr 21, teilen 18; `smoke_neu_bedienung` 3 ROT und `smoke_neu_sprache` Abbruch genauso auf main), `test/kern-bon.test.js` (4), Ergänzungen in `kern-tresorordner`, `paket-android-teilen` (Filterzahl benannt
  von 4/3 auf 6/5), `paket-windows-dateien`; `WFPDF_KLON=… node tests/smoke_neu_kosten.mjs` (echte PDF mit Textebene aus pdf-lib, PDF nur mit Bild,
  .txt, gestellter OPFS-Tresor, gestellte KI, gestellte APK-Brücke); Gegenprobe `tests/gegenprobe_kosten.mjs` (`NUR_ANKER=1`, `NUR_FALL=…`).
- **Lighthouse** (lokal, python http.server, je 5 Läufe, Median, zwei Runden vorher/nachher abwechselnd): Handy 69/68 und 69/69, LCP 9,46/9,61 s und
  9,61/9,54 s (Spannen überlappen), TBT 34/40 und 55/36 ms; Computer 92/92 beide Male, LCP 1,82/1,81 und 1,82/1,85 s. ⚠ FCP am Handy beide Male
  höher: 3,00→3,28 s und 3,00→3,15 s. Auf dem Startweg liegen nur Knopf, Wert-Zeile, Symbol und CSS (+3,2 KB gepackt); Rechner, Kern-Rechnung
  und Bon-Leser laden erst beim Tipp bzw. wenn ein Rezept Kosten trägt (Probe A).
- ⚠ **Benannte Grenzen:** am Gerät, unter Windows und mit echten Epson-Bons nicht gemessen, Gradle nicht gelaufen · Windows ohne Dateizuordnung für
  .pdf/.txt (Bons dort über den Ordner) · ein Bon im Handy-Browser nur über Einfügen ins Einkaufsfeld · Einheiten-Schätzungen (EL, Stückgewichte,
  Dichte 1) sind Näherungen und als „ca.“ markiert · Wörterliste der Sorten/Marken klein und küchenlastig · nur Euro.

## 🗂 Einzeldatei mit „Ersetzen“ löscht nichts mehr (Hinweis aus dem Mixarium, 07.12.2026, PWA 0.28.1, Kern 0.43.1)

`schreibeEinzeln` schreibt jetzt `einzeln: true` und **keine** Schlüssel `menu`, `einkauf`, `plan`, `planPortionen`, `notizen`. `lies()` setzt
`einzeln` (`istEinzeln`: Marke, oder die Form der Dateien aus 0.27/0.28: genau ein Rezept, `menu` leer, `einkauf`/`plan` null, kein `notizen`).
`fuehreZusammen(…, 'ersetzen')` mit einer Einzeldatei ersetzt nur die Rezepte; Wochenplan, Portionen im Plan, alte Menüs, Einkauf, Notizen, eigene
Ordner und Kategorien bleiben, Ordner und Kategorie des Rezepts kommen dazu. Bisher überschrieb hier `menu: []` die alten Menüs und Ordner/Kategorien
wurden durch die der Datei ersetzt (Plan und Einkauf blieben schon, weil sie `null` waren). Eine Komplett-Sicherung ersetzt weiter alles.
Proben: `test/kern-tresorordner.test.js` (15), Gegenprobe `tests/gegenprobe_einzeln.mjs` 4 gefangen · 0 · 0 · 0. ⚠ Am Gerät nicht gemessen.

## 🧹 Wochenplan ohne verwaiste Kennungen (Klaus 08.12.2026, PWA 0.28.2, Kern 0.43.2)

Klaus: *„… dass wir das gar nicht erst von vornherein Konflikte erzeugen, wenn wir sie jetzt schon wegräumen können.“* Ein gelöschtes Rezept blieb als
unsichtbare Kennung in Wochenplan, Portionen und Einkaufsliste. Kern `planAufraeumen` (`modell/plan.mjs`), App `verwaisteWeg()`: beim Start (gleich
gespeichert) und bei jedem Löschen; „Rückgängig“ bringt Plan, Portionen und Einkauf mit zurück; beim Zusammenführen von Doppeln wandert der Plan-Platz auf
das bleibende Rezept. Der übrige Plan bleibt immer stehen. Proben `test/kern-plan-aufraeumen.test.js` (4), `tests/smoke_neu_plan_aufraeumen.mjs` (14 grün;
Gegenprobe von Hand: Löschen ohne Aufräumen, Rückgängig nur Rezepte, Start ohne Speichern, Aufräumen tut nichts – alle rot). `npm test` 525 grün; Nachbarn
grün (event 49, doppel 41, baum 56, kosten 65, menue 27, erste 20, tresorordner 40). ⚠ Am Gerät nicht gemessen; Mixarium folgt.

## 🖨 Drucken in der Android-App, Buch in Teilen (Klaus 08.12.2026, Paket A, PWA 0.29.0, Kern 0.44.0)

Klaus mit APK 0.28.2: „Buch als PDF“ mit 42 Rezepten zeigte über 300 s „Buch wird gesetzt …“, dann Abbruch, kein Druckfenster; Drucken aus dem
Rezept ging auch nicht. **Ursache:** alle Druckwege laufen über `drucke()` (`kern/ausgabe/druck.mjs`): unsichtbarer Rahmen, `print()`, Warten auf
`afterprint` (Frist 10 min). In der Android-WebView ist `window.print()` stumm – kein Dialog, kein `afterprint`. Bis hier stand unter „Dateien in der
APK“: „Drucken als PDF ist in der APK nicht angefasst“.
- **APK:** Plugin **Drucken** (`paket/android/DruckenPlugin.java.vorlage`, `nachbessern.mjs` Schritt 11): `beginne` → `teil {id, text}` (Stücke zu
  `DRUCK_STUECK` = 1 M Zeichen in eine Zwischendatei `cache/drucken/`, nie ein riesiger Aufruf – Lehre aus 0.26.1) → `drucke {id, name}`: unsichtbare
  WebView ohne Skript und Netz lädt die Datei, nach `onPageFinished` `PrintManager.print` (A4, „Als PDF speichern“). Die WebView lebt bis `onFinish`
  des Druckauftrags, dann ist auch die Datei weg. Kern erkennt die APK wie `dateiausgabe` (`druckBruecke`); **ohne Plugin (ältere APK) sofort** „Diese
  Fassung der App kann noch nicht drucken. Bitte die App aktualisieren.“
- **Browser:** `drucke()` erfüllt sich, **sobald `print()` zurückkehrt**; nur das Aufräumen des Rahmens wartet auf `afterprint`/Frist. Die Warteanzeige
  hängt nicht mehr an der Frist. (Zwei Zusicherungen in `test/kern-druck.test.js` benannt angepasst: der Rahmen ist erst einen Tick später weg.)
- **Buch in Teilen** wie in der alten App: `buchTeile()` (`kern/ausgabe/buch.mjs`, `BUCH_TEIL_JE` = 25, über `BUCH_TEIL_GRENZE` = 25 MB wird halbiert),
  je Teil ein Druckauftrag „Titel – Teil n/m“, Deckblatt mit „Rezepte von–bis“ (`bereichText` für das Mixarium), Nummern laufen weiter. Der Kommentar
  „ein Dokument, keine Teile zu je 25“ ist benannt ersetzt. App: ein Teil → Meldung mit Größe, dann der Dialog; mehrere → Fenster mit je Teil
  „Teil 1/2 · Rezepte 1–25 · 3,1 MB“ und Knopf, gedruckte bekommen ✓.
- **Windows:** gemessen in der echten Hülle (Electron 45.6, xvfb): `print()` im Sandbox-Rahmen öffnet den Druckdialog des Systems (GTK, „Print to File“)
  und hält die Seite modal an → **kein eigener `_drucken`-Weg nötig**. Probe `tests/smoke_windows_drucken.mjs` (2 grün; ohne `print()` 1 ROT).
- Proben: `test/kern-drucken-apk.test.js` (7; auf main hängt die Datei bis zur Zeitüberschreitung), `test/paket-android-drucken.test.js` (ohne Schritt 11
  rot), `tests/smoke_neu_drucken.mjs` (17 grün; auf main 0 grün · 4 ROT, die Warteanzeige stand nach 11,8 s noch), Gegenprobe
  `tests/gegenprobe_drucken.mjs` (9 gefangen · 0 durchgerutscht · 0 aus falschem Grund · 0 tote Anker, Rückgabewert direkt gelesen; `NUR_ANKER=1`, `NUR_FALL=…`). `npm test` 533 grün · 0 rot. Nachbarn grün: smoke_kern_buch 68, smoke_neu_menue 27, smoke_neu_datei 16, smoke_neu_event 49; smoke_neu_kreativbuch 99 · 2 ROT wie auf main (pdf.js-Klon, Konsolenwarnung). Der Startweg wächst gepackt um 3,0 KB (druck.mjs +1,2, buch.mjs +1,1, zusatz.mjs +0,7). Lighthouse (nachgemessen, lokal, python http.server, je 5 Läufe abwechselnd, Median; vorher `72fe514`, nachher `6f83152`): Handy 68/68, LCP 9,59/9,69 s (Spannen 9,51–9,72 und 9,59–9,84 überlappen), TBT 134/126 ms, FCP 3,08/3,05 s; Computer 92/92, LCP 1,86/1,84 s, TBT 0/0, FCP 0,74/0,72 s. Gleichauf innerhalb der Streuung.
- ⚠ **Benannte Grenzen:** am Gerät nicht gemessen, Gradle nicht gelaufen (erst im Release) · unter Windows nicht gemessen (dort der Windows-Dialog mit
  „Microsoft Print to PDF“, nicht gesehen) · mehrere Teile druckt man nacheinander von Hand · Seitenzahlen gibt es weiter nicht (laufende Nummern) ·
  Android rendert das Dokument in einer eigenen WebView; ob die Bilder dort genauso aussehen wie im Browser-Druck, ist nicht gesehen.

## 🎨 Optik nach Klaus' Tablet-Befund: Logo, „＋ Rezept“, Merkmal-Knöpfe, Navi-Zahlen, × im Notizbuch (08.12.2026, Paket E, PWA 0.29.1)

- **Logo im Kopf** 30 → **42 px**, ohne Innenabstand, Bild `icons/rezeptbuch-neu-128.webp` (Muttis `icon-book-128.webp`; preload und `sw.js` mit).
  Die Kopfhöhe hält `.kopf{height:52px}` (≤ 999 px, schon vorher), gemessen 52 px bei 320/412. ⚠ In der breiten Seitenleiste bleibt vom Namen
  dadurch weniger stehen („M.“ statt „Me…“, abgeschnitten war er schon vorher).
- **Seitenleiste:** der Knopf heißt sichtbar „＋ Rezept“ (Schlüssel `Rezept`, gab es in allen 8 Sprachen schon), vorgelesen weiter „Neues Rezept“.
- **vegan/laktosefrei/glutenfrei:** aus = durchsichtig, gestrichelt, Symbol grau und blass (`grayscale(1)`, .45), Schrift blasser (Kontrast ≥ 3:1
  hell und dunkel gemessen); an = gefüllt, Symbol farbig, „✓“ vor dem Wort. ⚠ Beim ersten Bau überstimmte `background:transparent` auf `.chip.merk`
  auch die Füllung von „an“ (gleiche Spezifität, spätere Regel) – gefunden von der Probe.
- **Zahlen in der Navi wie im alten Rezeptbuch**, in Seitenleiste und unterer Leiste: **Rezepte** = `rezeptZahl()` (dieselbe Zählung wie „Alle“),
  **Ordner** = Anzahl der Event-Ordner selbst (`Z.ordner`, nicht die Rezepte darin, nicht die Kategorien), **Notizbuch** = alle Notizen (auch
  erledigte). 0 → keine Pille. ⚠ **Ersetzt:** die Notizbuch-Zahl zählte bis 0.29.0 nur die heute fälligen; was fällig ist, sagt weiter die Meldung beim
  Öffnen (`smoke_neu_notiz` benannt nachgezogen). Eingeklappte Leiste: die Zahl sitzt in der Ecke des Symbols (sonst 6 px quer, gefunden von
  `smoke_neu_bedienung`).
- **Notizbuch:** × oben rechts (`.nz-zu`, 36 px, „Schließen“); ein Tipp daneben schließt weiter. Andere Fenster nicht umgebaut: grob gezählt
  haben rund 35 Fenster kein × oben rechts (meist „Abbrechen“/„Fertig“ unten; ein Tipp daneben schließt sie).
- Proben: `tests/smoke_neu_optik.mjs` **61 grün** (auf main 12 grün · 15 ROT), Gegenprobe `tests/gegenprobe_optik.mjs` (`NUR_ANKER=1`, `NUR_FALL=…`,
  `PARALLEL=…`) **24 gefangen · 0 · 0 · 0**. ⚠ Ein erster Lauf hatte einen blinden Fall: ein `margin:-4px` am Logo „für die Kopfhöhe“ war von seinem
  Fehlen nicht zu unterscheiden (die Höhe ist fest) – der Riegel ist raus, „Kopfhöhe bleibt“ hat keinen Gegenprobe-Fall (benannte Grenze).
  `npm test` 535 · 0; Nachbarn grün (notiz 71, doppel 41, erste 20, menue 27, smoke_neu 188); `smoke_neu_bedienung` 3 ROT wie auf main.
  Lighthouse Handy (5 Läufe abwechselnd, Median): vorher 69 · FCP 3,15 s · LCP 9,61 s · TBT 29 ms, nachher 69 · 3,15 s · 9,61 s · 29 ms.
- ⚠ Am Gerät nicht gemessen. Mixarium: nichts nachzuziehen (eigene Zahlen `navZahl`; kein Ordner, Notizbuch, Merkmal-Knopf, Text-Knopf).
## 🖼 Viele Fotos ins Kreativbuch ohne Absturz (Klaus 08.12.2026, PWA 0.29.2, Kern 0.44.1)

Klaus (APK 0.28.2, Tab S6): über 30 Fotos (je ~2 MB) in „Aus Bildern“ → App abgestürzt; in der alten App (Chrome) ging es.
- Kern `bildGroessen` (`oberflaeche/bild.mjs`): größte Kante zuerst, danach ist das dekodierte Foto sofort zu, kleinere Kanten entstehen aus der
  Leinwand davor, jede Leinwand wird 0 × 0 gesetzt (auch bei einem Fehler). `bildAusDatei` gibt seine Leinwand frei (Platz sparen läuft über alle Bilder).
  `atempause()` zwischen den Bildern (Kreativbuch, Food-Zine-Sammlung). PDF-Seiten: Leinwand nach jeder Seite frei, `seite.cleanup()`.
- ⚠ **Beim Dekodieren gleich verkleinern hilft in Chromium nicht** (gemessen, 30 Fotos 4000 × 3000): `createImageBitmap(…, { resizeWidth, resizeHeight })`
  73 MB Zuwachs gegen 70 MB ohne, und langsamer; die Seitenmaße vorher über ein `<img>` lesen kostete +200 MB. Beides ist nicht drin.
- Mehr gewählt, als Platz ist: „25 gewählt – nur die ersten 20 werden genommen (höchstens 30)“ steht, **bevor** ein Foto dekodiert wird; volles Buch: „Das Buch ist voll“.
- Merker `mrzbildlauf<endung>` (Muttis: `…9`): steht beim Öffnen der Dateiwahl („wahl“) und während des Verkleinerns („verkleinern“). Startet die App
  in der Zeit neu (Android beendet sie hinter der Dateiwahl, oder der Speicher reicht nicht), sagt sie es beim nächsten Start (`KB.beimStart`, höchstens
  30 Minuten alt). Abbrechen der Dateiwahl (`cancel`) und die Rückkehr ohne Wahl (`focus`) räumen ihn.
- Gemessen (Summe RSS des Browsers, 30 Fotos 4000 × 3000, je zwei Läufe): Zuwachs **253/254 MB → 111/112 MB**. Start (Playwright statt Lighthouse,
  das hier nicht installiert ist; CPU ×4, 4 Runden, abwechselnd): FCP und LCP innerhalb der Streuung, die Mediane kippen hin und her.
- Proben: `test/kern-bild-groessen.test.js` (8; auf main 3 ROT), `tests/smoke_neu_bilder_viele.mjs` (24 grün; auf main 13 grün · 11 ROT; 36 gestellte
  Fotos mit Rauschen, Selbst-Riegel > 1,5 MB und 4000 × 3000), Gegenprobe `tests/gegenprobe_bilder_viele.mjs` (`NUR_ANKER=1`, `NUR_FALL=…`):
  **16 gefangen · 0 · 0 · 0**. Nachbarn: `smoke_neu_kreativbuch` 101 grün · 1 ROT (Permissions-Meldung „focus-without-user-activation“, auf main genauso;
  PDF-Teil mit `WFPDF_KLON` grün), `smoke_neu_zinebsp` 22 grün, `npm test` grün.
- ⚠ **Benannte Grenzen:** am Tablet nicht gemessen; ob der Absturz am Speicher oder an der Dateiwahl lag, ist nicht belegt – der Merker sagt es beim
  nächsten Mal. Ein dekodiertes Foto braucht kurz weiterhin seine volle Größe (12 MP ≈ 48 MB). Ohne Gegenprobe-Fall: die freigegebene PDF-Leinwand und
  die Atempause der Food-Zine-Sammlung. Die gewählten Bilder überleben einen Neustart nicht (sie liegen bis zum Projekt nur im Speicher der Seite).

## 🥫 „Quanto costa?“: Dose = Packung, Früchte nach Kilopreis, nicht mitrechnen (Klaus 08.12.2026, PWA 0.30.0, Kern 0.45.0)

Klaus nach dem Test am Tab S6: *„bei Dosen die Füllmenge oder das Abtropfgewicht und bei Früchten den Kilopreis und dann teilen durch die Menge …
Geschätzte Werte. Man kann es auch genau eingeben … Minze kann man weglassen für den Preis (Garten, Tee).“* Gemessen vorher: „1 Dose Mango“ gegen
„425 g“ ergab `fehlt:'umrechnung'` (Dose = Stück, Mango nicht in `STUECK_G`) – keine Kosten, nur „Packung in Stück angeben“.
- **Kern `modell/kosten.mjs`:** Packungswort im Rezept (`istPackungswort`: Dose, Glas, Becher, Packung, Flasche, Tüte, Beutel …) gegen eine Packung
  in g/ml = die ganze Packung, **genau** (kein „ca.“). Füllmenge oder Abtropfgewicht trägt man als Packung ein; gerechnet wird mit dem, was dasteht.
  `STUECK_G` + Mango 200, Ananas 600, Maracuja 20, Papaya 300, Kiwi 80, Pfirsich 150 g (verwertbares Gewicht, immer „ca.“). Kräuter: Bund ≈ 25 g,
  Blatt ≈ 0,5 g – „6 Blatt Minze“ aus „1 Bund“ wird über Gramm gerechnet (vorher 1 Blatt = 1 Bund). Eigenes Gewicht je Stück `r.kosten.stueck`
  (`stueckSetzen`) schlägt die Liste. `r.kosten.ohne` (`ohneSetzen`): „nicht mitrechnen“ = 0 €, `vorrat: true`, **nicht** in `fehlen`.
  Beides liegt in `r.kosten`: in Sicherung und Tresor, nicht im QR-Code.
- **Fenster `neu/kosten.mjs`:** fehlt die Umrechnung, steht an der Zutat „1 Stück ≈ ___ g“ (statt der Sackgasse); je Zutat „nicht mitrechnen“ („aus
  dem Vorrat“, Summe „· 1 aus dem Vorrat“); bei Dose/Glas/Becher ein kurzer Hinweis zur Füllmenge. Wert am Rezept, Druck und Wochenplan lesen den
  Verlauf – eine Änderung an `ohne`/`stueck` zählt beim Schließen als neue Berechnung (sonst bliebe „1 Zutat ohne Preis“ stehen; eigener Gegenprobe-Fall).
- ⚠ **Hier stand gar kein QR-Wächter für die Kosten** (das Mixarium meinte, er lese `ausTeilLink`). Er steht jetzt in `test/kern-kosten.test.js` und
  entpackt den Link selbst. Die Sicherung als `.txt`/`text/plain` (WhatsApp) ist jetzt geprobt (`smoke_neu_kosten` L) – sie bleibt eine Sicherung.
- ⚠ Zwei eigene Fehler in der ersten Fassung der Kern-Probe, keiner im Code: „Granatäpfel“ faltet zu `granataepfel` (anderer Schlüssel als
  „Granatapfel“), und `schluessel('Minze')` ist `minz`. Und die Browser-Probe stürzte auf main am fehlenden Feld ab, statt rot mit Namen zu melden –
  jetzt wird jedes neue Feld vor dem Zugriff gezählt.
- Proben: `test/kern-kosten.test.js` **16** (vorher 10; auf main rot: die neuen Exporte fehlen) · `smoke_neu_kosten` **83 grün · 0 ROT** (vorher 65;
  K und L neu, auf main 5 ROT und ein Absturz am fehlenden Feld) · Gegenprobe `tests/gegenprobe_kosten.mjs` **31 gefangen · 0 durchgerutscht · 0 aus
  falschem Grund · 0 tote Anker** (11 Fälle neu: Packungs-Regel, Mango, Bund = Blatt, Liste schlägt eigenes Gewicht, Schalter zählt als ohne Preis,
  Kosten im QR, Hinweis, Gewichtsfeld, Schalter ohne Wirkung, Schalter ohne neue Berechnung, Sicherung als .txt wird Bon) · `npm test` **549 · 0**.
  Sprachtabellen: 10 neue Schlüssel in sechs Sprachen (maschinell übersetzt), „Packung in Stück angeben“ entfällt.
- ⚠ **Lighthouse nicht gemessen:** der Lauf wurde in dieser Sitzung von der Berechtigungsprüfung abgelehnt. Auf dem Startweg liegen nur 6 Zeilen CSS
  (`.ko-extra`, `.ko-stueck`, `.ko-vorrat-t`, `.ko-hin`); Fenster und Kern-Rechnung laden weiter erst beim Tipp (Probe A).
- ⚠ **Benannte Grenzen:** am Gerät nicht gemessen · die Gewichte sind Schätzungen (Frucht ohne Schale/Kern), Kräuter nur für die Liste in `KRAUT`
  · ein eigenes Stückgewicht gilt als genau (vom Nutzer eingegeben), die Liste als „ca.“ · Zehe gegen Knolle und andere Stück-Wörter außer Bund/Blatt
  werden weiter 1 : 1 gerechnet · „Becher“ als Maß (2 Becher Mehl) gilt jetzt gegen eine Packung in g/ml als ganze Packung.

## 📚 Bibliothek: Rezeptbücher fest im Tresor-Ordner, aufklappbar in der Navi (Klaus 08.12.2026, Paket C, PWA 0.31.0, Kern 0.46.0)

Klaus: *„aha, das sind meine Rezepte, ich muss nicht lange suchen“* – die Bücher liegen als JSON immer an derselben Stelle, und wird das offene Buch
geändert, wird **die alte Datei überschrieben, keine neue angelegt** (sein Dateimanager legte über Androids „Speichern unter“ „Name (1).json“ an).
- Ablage `<Tresor>/Mein Rezeptbuch/Bibliothek/<Buch>.json` (Komplett-Sicherung, ohne KI-Schlüssel). Kern `oberflaeche/tresorordner.mjs`: `bibliothekListe`,
  `buchLies`, `buchNeu` (Name schon da → `{ art: 'da' }`, nichts geschrieben, die App fragt), `buchSpeichern` (immer dieselbe Datei, **kein `eindeutig()`**),
  `buchWechseln` (erst speichern, dann lesen), `folgeOrdnen`/`folgeVerschieben`, `inhaltPruef` (Prüfwert ohne `exported`, sonst wäre jedes Speichern eine Änderung).
- **Sicherheitskopie** `<Buch> (kopie) <Datum Uhrzeit>.json` in `Sicherungen/`: vor der ersten Änderung nach dem Öffnen, dann höchstens alle 30 min
  (`KOPIE_ABSTAND`); `KOPIEN_BEHALTEN = 5` **über alle Bücher zusammen**; von Hand gespeicherte und automatische bleiben unberührt.
  **`AUTO_BEHALTEN` 10 → 5** (eine Sicherung ist mit Bildern ~50 MB); Proben `kern-tresorordner`, `smoke_neu_tresorordner` und der Gegenprobe-Fall benannt umgestellt.
- App `neu/bibliothek.mjs` (lädt erst beim Aufklappen oder wenn ein Buch offen ist; `E.buch` = Merker des offenen Buchs, `E.bibFolge` = gezogene Folge,
  beide im Speicher dieser App). „Bibliothek“ in Seitenleiste (`bibNavi('rail')`) und fliegender Leiste (`bibNavi('fl')`), Symbol `bibliothek` im Kern.
  Ein Tipp auf ein Buch fragt **jedes Mal**: Wechseln (ohne offenes Buch: Öffnen, vorher ein Stand in den Tresor der App) · Dazunehmen (`einfuegen`,
  Doppel nur einmal, mit „Rückgängig“) · Abbrechen. Wechseln ersetzt **ohne** „Rückgängig“ (`ersetzeBuch`): ein Zurück schriebe den alten Inhalt in die
  Datei des neuen Buchs. Gespeichert wird gebündelt (`sichern()` → `bibPlanen`, 10 s Ruhe, dann Leerlauf) und beim Verlassen (visibilitychange/pagehide).
  „＋ Neues Buch“: Vorgabe aus dem jetzigen Stand, wählbar leer. Ziehen am Griff (Maus, Finger) oder Langdruck an der Zeile; die Seitenleiste zieht
  dabei nicht mit (`.bib-inhalt` ausgenommen). Ohne Ordner: Satz und „Tresor-Ordner wählen“; Handy-Browser: ehrlicher Satz. Erste Schritte →
  „Tresor-Ordner wählen und wiederherstellen“ bietet ein vorhandenes Buch an, sonst wie bisher die neueste Sicherung.
- Proben: `test/kern-bibliothek.test.js` (8; auf main rot), `tests/smoke_neu_bibliothek.mjs` (**40 grün**, OPFS-Ordner, frisches Gerät, Handy-Browser,
  Seitenleiste, APK gestellt; auf main rot), `tests/smoke_windows_tresor.mjs` Teil 3b (echte Hülle, Electron 38 unter xvfb, **22 grün**), Gegenprobe
  `tests/gegenprobe_bibliothek.mjs` (Wegwerf-Kopie, `NUR_ANKER=1`, `NUR_FALL=…`, mit `ELECTRON` auch die Hülle): **22 gefangen · 0 durchgerutscht · 0 aus
  falschem Grund · 0 tote Anker** (eindeutig() im Buch-Weg ×3, Kopie weg, Kopie bei jedem Speichern, Rotation auf 10, Wechseln ohne Speichern, Folge nicht
  gespeichert, Dazunehmen ersetzt, Tipp ohne Frage …). `npm test` 557 grün · 0 rot.
  Nachbarn grün: tresorordner 40, erste 20, menue 27, event 49. ⚠ `smoke_neu_kosten` ohne `WFPDF_KLON` nicht gelaufen (bricht beim Laden von pdf-lib ab).
- **Lighthouse** (lokal, python http.server, Handy-Profil, je 5 Läufe abwechselnd, Median): vorher 68 · LCP 9,71 s · TBT 114 ms · FCP 3,07 s →
  nachher 68 · LCP 9,67 s · TBT 101 ms · FCP 3,15 s. Gleichauf (LCP-Spannen 9,59–9,77 / 9,58–9,83 s); ⚠ FCP +0,08 s. Auf dem Startweg liegen nur
  `bibNavi`, `bibPlanen`, `ersetzeBuch`, CSS und das Symbol; Fenster und Kern laden erst bei Bedarf (Probe A, Gegenprobe „Start lädt den Baustein immer“).
- ⚠ **Benannte Grenzen:** am Gerät und unter Windows nicht gemessen, Gradle nicht gelaufen · die Dateien sind groß, solange die Bilder in der JSON
  stecken (Auslagern ist vorgemerkt, nicht gebaut) · die 5 Kopien gelten für alle Bücher zusammen (wer oft wechselt, behält von jedem weniger) ·
  „Dazunehmen“ in ein offenes Buch schreibt die Rezepte erst beim nächsten Speichern in seine Datei · „Ordner ändern“ zieht vorhandene Bücher nicht mit
  um, das offene Buch wird beim nächsten Speichern im neuen Ordner angelegt · im Browser nach einem Neustart wird erst nach „Zugriff bestätigen“ gespeichert ·
  ein leeres neues Buch behält Einkaufsliste und Wochenplan der App (wie „Ersetzen“ mit einer Datei ohne beides).

## 📄 Seitenaufteilung beim Drucken (Klaus 08.12.2026, Paket F, PWA 0.32.0, Kern 0.47.0)

Klaus am Tab S6 (APK 0.31.0, „Als PDF speichern“): Einzelrezept „Hühnerfrikassee mit Käse überbacken“ = Seite 1 Titel, Bild, Zutaten und nur Schritt 1,
Seite 2 der Rest und viel Leere; Buch-PDF mit Restseiten aus 1–4 Schritten, „Zubereitung“ abgetrennt oben auf einer Folgeseite. Seine Regel: **passt ein
Rezept auf eine Seite, steht es auf einer – notfalls etwas kleiner. Braucht es zwei, Bild und Zutaten auf Seite 1, die Zubereitung geschlossen auf Seite 2.**
- Kern `ausgabe/druck.mjs`: Rezeptblatt in `<article class="rezept">` (Marke `REZEPT_MARKE`), Zubereitung in `<div class="zubereitung">` mit
  `break-inside:avoid`; Name, Kopfzeile, Bild `break-after:avoid`; die Zutatentabelle hält nur Zeile für Zeile. ⚠ **Ersetzt:** im Buch stand
  `table,tr,.bild{break-inside:avoid}` – bei einer langen Zutatenliste stand der Name allein auf einer Seite (gemessen: „Muttis Gulasch“).
- `druckSetzen(html)` misst **vor** dem Druck in einem unsichtbaren Rahmen (17 cm, A4-Fläche 255 mm × 0,97) und setzt `eng1`–`eng3` (`zoom` .94/.88/.82,
  `DRUCK_ENGER`), wenn es erst etwas kleiner auf eine Seite passt; bei zwei Seiten ebenso, wenn erst dann Seite 1 (bis zur Zubereitung) bzw. Seite 2
  passt; `lang`, wenn die Zubereitung selbst länger als eine Seite ist (dann läuft sie weiter, kein Schritt reißt). Im Druck-Dokument läuft kein Skript
  (Richtlinie, Rahmen ohne `allow-scripts`, Android-WebView ohne JS) – darum entscheidet die App vorher. `drucke()` ruft es selbst, auch vor dem Plugin.
- Gemessen (Chromium, page.pdf): Frikassee 2 → **1 Seite** (Stufe 2); 42 Rezepte einzeln: 31 auf einer Seite (24 etwas kleiner), 11 auf zwei, alle
  nach der Regel; Buch 74 → **55 Seiten**, jedes Rezept oben auf einer neuen Seite, keine Seite unter 4 Zeilen; `druckSetzen` für beide Teile ~0,3 s.
- Proben: `tests/smoke_druck_seiten.mjs` **17 grün** (auf main 9 grün · 8 ROT), Gegenprobe `tests/gegenprobe_druck_seiten.mjs` (`NUR_ANKER=1`, `NUR_FALL=…`)
  **8 gefangen · 0 · 0 · 0**; `test/kern-druck.test.js` +1, benannt nachgezogen: `article` in der Element-Liste, `kern-buch` (Tabellen-Regel),
  `smoke_neu_drucken` und `smoke_kern_buch` (gesetztes Dokument trägt die Klassen).
- ⚠ Eine Regel ist wieder raus: `.fuss{break-before:avoid}` war von ihrem Fehlen nicht zu unterscheiden (Gegenprobe „nicht gefangen“).
  ⚠ Ein eigener Fehler in der Probe: zwei Namen mit gleichem Anfang („Würziger Pfirsich-Punsch …“) – die Erkennung sucht jetzt 30 Zeichen weit, nach dem vorigen.
- ⚠ **Benannte Grenzen:** am Gerät nicht gemessen; die Android-WebView druckt in eigener WebView mit eigenem Rand – passt ein „eine Seite“-Rezept dort
  doch nicht, greift die Zwei-Seiten-Regel (Zubereitung auf Seite 2), nicht ein Rest-Schritt · kleiner als 82 % wird nie gesetzt · ohne Browser (Node)
  bleibt das Dokument ungesetzt · die App zeigt beim Messen keine eigene Warteanzeige (gemessen ~0,3 s für 42 Rezepte am Rechner, am Tablet länger).

## 🧭 Navi: „Drucken“, Seitenleiste ziehbar, Erste Schritte ohne Überlauf (Klaus 08.12.2026, Paket G, PWA 0.33.0, Kern unverändert)

Klaus am Tab S6 quer (APK 0.31.0): *„Ein Klick drucken im Menü … direkt auf der ersten Seite“* · die Seitenleiste *„rechts und links ziehen, ziemlich weit,
so weit wie man möchte“* (wie E-Mail / Private Brain) · der Name stand oben nur als „Mei…“ · in Erste Schritte lief „Tresor-Ordner wählen und
wiederherstellen / die neueste Sicherung einlesen“ über den Kachelrand.
- **Drucken** (`druckNavi('rail'|'fl')`, aufgebaut wie „Bibliothek“, eigene Klassen `.druck`/`.dr-kopf`/`.dr-inhalt`/`.dr-k` – mit `bib-kopf` fand die
  Bibliotheks-Probe zwei Knöpfe): je ein Klick auf die **vorhandenen** Druckwege (`data-a` wie dort): „Dieses Rezept“ (`drucken`; nur wenn eines zu sehen
  ist – am breiten Schirm auch auf dem Start und im Baum, wo es rechts steht) · „Buch als PDF“ (`buch`, `data-art=pdf`) · „Einkaufsliste“ (`ek-drucken`) ·
  „Wochenplan“ (`plan-drucken`) · „Menükarte · <Ordner>“ (`ev-karte`, je Event-Ordner mit Rezepten, der offene zuerst) · „Kreativbuch & Food-Zine“ (führt hin).
  Aufklappen öffnet eine eingeklappte Leiste. Gilt auch für Muttis Ausgabe (`neu/muttis.html`).
- **Breite ziehen** (`.rail-breite`, `role=separator`): Griff am inneren Rand (rechts liegende Leiste: links), Maus und Finger, gemerkt in `E.railBreite`
  (Einstellungen dieser App). Grenzen `RAIL_MIN` 150 px bis die Hälfte des Fensters (JS **und** CSS `min(var(--rail-b),50vw)`, sonst bleibt eine breite
  Leiste stehen, wenn das Fenster schmaler wird); unter `RAIL_ZU` 120 px klappt sie ein, die gemerkte Breite bleibt. Doppeltipp/Doppelklick = 204 px;
  Pfeiltasten ±16 px. ⚠ `stopPropagation` im Fang ist ein gemessener Riegel: ohne ihn startete ruhiges Halten am Griff (> 450 ms) den Langdruck, der die
  Leiste auf die andere Seite schiebt. Der Name steht ausgeklappt in einer **eigenen Zeile** unter Logo und Knöpfen (vorher „Mei…“), eingeklappt wie bisher.
- **Erste Schritte:** Kachel heißt jetzt **„Aus dem Tresor holen“ / „Tresor-Ordner wählen“**, die lange Erklärung steht als `title`. Kacheltext bricht um
  (`overflow-wrap:anywhere`, `hyphens:auto`, `min-width:0`). ⚠ **Im Desktop-Browser lief nichts über (gemessen auf main: grün).** Klaus sah es, weil
  Android in der WebView die Schrift nach der System-Schriftgröße vergrößert (textZoom), die Kacheln nicht. Die Probe stellt das nach (100/130/150 %);
  auf main bei 130 % ROT („wiederherstellen“ ragt 19 px hinaus).
- Proben: `tests/smoke_neu_navi.mjs` **56 grün** (auf main ROT: kurzer Titel, Überlauf bei 130 %, kein Griff, kein „Drucken“), Gegenprobe
  `tests/gegenprobe_navi.mjs` (`NUR_ANKER=1`, `NUR_FALL=…`) **22 gefangen · 0 durchgerutscht · 0 aus falschem Grund · 0 tote Anker**.
  `smoke_neu` benannt nachgezogen (`.rail-n` 8 → 10: die Zusicherung war seit der Bibliothek auf main schon ROT, jetzt mit „Drucken“ 10). Nachbarn grün: bibliothek 40, optik 61, erste 20, menue 27, drucken 17, `npm test` 557.
  Wie auf main: `smoke_neu_bedienung` 3 ROT.
- ⚠ Zwei Riegel decken einander und haben nur einen gemeinsamen Fall: Umbruch-CSS und kurzer Titel (mit kurzem Titel läuft auch ohne CSS nichts über);
  Obergrenze in JS und CSS (einzeln gemessen: „schmaleres Fenster“ fängt nur das CSS).
- ⚠ **Benannte Grenzen:** am Gerät nicht gemessen; Androids Schriftgröße ist nachgestellt (Schrift im Abschnitt vergrößert), nicht die echte WebView ·
  „Kreativbuch & Food-Zine“ führt nur hin (dort entsteht das Buch erst) · Drucken in der Navi hat keine eigene Druckfunktion; was ein Druckweg meldet
  („nichts Offenes“, „nichts geplant“), meldet er auch hier · die Leiste ist höchstens halb so breit wie das Fenster.

## ✎ Buch umbenennen · 📤 Teilen in der APK über Androids Teilen-Menü (Klaus 08.12.2026, Paket H, PWA 0.34.0, Kern 0.48.0)

Klaus nach dem Test mit APK 0.31.0 am Tab S6: das Buch „Mix Rezepte mit Getränken“ ließ sich nicht umbenennen – *„es sollte per Rechtsklick, wie auch
immer, oder wenigstens per Klick der Name geändert werden können“* – und *„Teilen wird nur in die Zwischenablage kopiert.“*
- **Umbenennen:** ein Tipp auf ein Buch → im Fenster „✎ Umbenennen“ (auch beim offenen Buch, das vorher nur „schon offen“ meldete); mit der Maus auch
  Rechtsklick. ⚠ Der Langdruck mit dem Finger bleibt das Ziehen (ein Rechtsklick-Ersatz dort hätte das Umsortieren gebrochen). Kern
  `buchUmbenennen(alt, neu)` (`oberflaeche/tresorordner.mjs`): die Datei wird **verschoben**, nicht neu geschrieben (Inhalt Byte für Byte gleich), Name
  bereinigt wie `buchNeu`; ein vergebener Name (Groß/Klein egal) → `{ art: 'da' }`, **nichts geändert**; nur Groß/Klein → über einen Zwischennamen
  (Windows/Android halten sonst das Ziel für „schon da“); Tür ohne `verschiebe` → `kann-nicht`. `folgeUmbenennen` hält den Platz in der Folge, die App
  zieht `E.bibFolge` und den Merker des offenen Buchs mit. Sicherheitskopien unter dem alten Namen bleiben.
  Türen: Android `TresorOrdner.verschiebe` (gibt es seit den Bons; jetzt im selben Ordner erst `renameDocument`, Kopieren nur als Rückfall), Windows
  `POST _tresor/verschiebe`, Browser kopieren + löschen (überschreibt – darum prüft der Kern vorher).
- **Teilen:** Kern `teileText(text, titel)` (`oberflaeche/dateiausgabe.mjs`): APK → Plugin AppDatei **`teileText`** (ACTION_SEND `text/plain`,
  EXTRA_TEXT, Auswahl ohne die App selbst), Browser → `navigator.share` (ein reiner Link als `url`), sonst Zwischenablage **mit ehrlicher Meldung**
  („Teilen geht hier nicht – in die Zwischenablage kopiert.“; eine ältere APK ohne `teileText`: „… Bitte die App aktualisieren.“). `kannTextTeilen()`
  zeigt „Link teilen“ im QR-Fenster jetzt auch in der APK (bis hier nur mit `navigator.share`, also nie in der APK). In dieser App teilen nur die zwei
  QR-Fenster Text; „Rezept teilen“ als Text gibt es hier nicht (im Mixarium: Getränk und Einkaufsliste, dort mit umgestellt).
- Proben: `test/kern-bibliothek.test.js` (+5), `test/kern-dateiausgabe.test.js` (+5), `test/paket-android-teilen.test.js` (+2) – auf main 8 rot ·
  `tests/smoke_neu_bibliothek.mjs` **62 grün** (F neu: OPFS-Ordner, Folge, offenes Buch, Neuladen, Rechtsklick, Doppelname; E: APK über `verschiebe`;
  auf main 16 ROT) · `tests/smoke_neu_text_teilen.mjs` **13 grün** (APK gestellt, ältere APK, Browser mit share, ohne share; auf main 6 ROT) ·
  Gegenprobe `tests/gegenprobe_paket_h.mjs` (`NUR_ANKER=1`, `NUR_FALL=…`): **20 gefangen · 0 durchgerutscht · 0 aus falschem Grund · 0 tote Anker** (der erste Lauf meldete 19 · 1 durchgerutscht: der Wächter auf `renameDocument` fand das Wort im Kommentar; er prüft jetzt den Aufruf, der Fall mit `NUR_FALL` nachgefahren) · `npm test` **570 · 0**. Nachbarn grün: teilen 18, datei 16, tresorordner 40, paket_qr 21, menue 27.
- ⚠ **Benannte Grenzen:** am Gerät nicht gemessen; **Gradle läuft erst im Release** – `teileText` und `renameDocument` sind nicht kompiliert · eine
  ältere APK teilt weiter über die Zwischenablage (sagt es jetzt) · Windows (Electron) kennt kein Teilen: dort nur „Link kopieren“ · mit dem Finger
  kein Langdruck-Menü (Langdruck = Ziehen), Umbenennen über den Tipp · das Mixarium ist mit umgestellt (eigener PR).

## 🎙 Spracheingabe des Geräts in der Android-App (Klaus 21.12.2026, Paket L, PWA 0.35.0, Kern 0.49.0)

Klaus: *„Es gibt die Standard-Handy-Einstellungen für die Spracheingabe. Die sind meistens schon sehr gut. Nimm für Android. Bei Windows bitte Google
oder Whisper. Das kann man dann laden, weil Windows ist sehr schlecht zurzeit.“*
- **Befund vorher:** Die Android-WebView hat keinen Erkennungsdienst (Chromium bringt ihn nur im Browser mit, siehe `docs/BAU_APK_WINDOWS.md`). „Google“ in
  der APK hieß: gibt es `webkitSpeechRecognition` in der WebView, erscheint der Knopf, und der Start endet mit einem Fehler oder ohne Text; sonst kein Knopf.
  ⚠ Aus dem Quelltext geschlossen, **am Gerät nicht gemessen**. Electron hat ebenso keinen Dienst (Chromium ohne Googles Schlüssel; nicht gemessen).
- **Android:** Plugin **Sprache** (`paket/android/SprachePlugin.java.vorlage`, `nachbessern.mjs` Schritt 12): Androids `SpeechRecognizer` = die am Gerät
  eingestellte Spracheingabe. `verfuegbar` {da, offline} · `hoeren` {sprache, zwischen, offline} → {text}, Zwischenergebnisse als Ereignis `zwischen` ·
  `halt` · `abbrechen`. EXTRA_PREFER_OFFLINE; lehnt der Erkenner die Sprache offline ab, einmal ohne. Fehler als Code der Browser-Erkennung, ohne Erkenner
  `kein-erkenner`. Mikrofon frei bei `handleOnPause`. Im Manifest `<queries>` mit `android.speech.RecognitionService` (Paket-Sichtbarkeit ab Android 11).
- **Kern `diktat.mjs`:** `spracheBruecke`, `geraetSprache(P)` (Schnittstelle der Browser-Erkennung, ein Lauf = ein Satz; das Dauer-Diktat trägt der
  Wiederanlauf wie in Chrome auf Android), `geraetVerfuegbar`, `browserErkennung`. **Die Vorgabe-Erkennung ist in der APK mit Plugin das Gerät** – alle
  Mikrofon-Knöpfe ziehen ohne Änderung mit. Neuer Fehler `kein-erkenner` → eigener Satz mit dem Weg zu Whisper.
- **Einstellungen › Spracherkennung (`neu/spracherkennung.mjs`):** Wege `'system'` (nur APK mit Plugin, dort Vorgabe: „Spracheingabe des Geräts
  (empfohlen)“), `'geraet'` („Auf dem Gerät (Whisper)“), `'google'` **nur im Browser** (`googleDa()`: nicht in der APK, nicht in der Hülle).
  `wegGewaehlt()`: eine gespeicherte, hier nicht vorhandene Wahl fällt auf Gerät › Google › Whisper › keiner (ein altes „Google“ wird in der APK nicht
  stumm). Ohne Erkenner am Gerät: Hinweis in den Einstellungen, und Whisper hört zu, wenn eine Stufe geladen ist (einmal gesagt). Testfeld: Knopf „Gerät“
  (APK), misst über dasselbe Diktat wie Google. Windows-Hülle: „Google gibt es in der Windows-App nicht. Lade eine Whisper-Stufe …“.
- Proben: `test/paket-android-sprache.test.js` (8, auf main rot), `test/kern-diktat-geraet.test.js` (9, auf main rot), `tests/smoke_neu_sprache_geraet.mjs`
  **28 grün** (APK gestellt, Browser, alte Wahl, ohne Erkenner, ältere APK; auf main 2 grün · 9 ROT), Gegenprobe `tests/gegenprobe_sprache_geraet.mjs`
  (`NUR_ANKER=1`, `NUR_FALL=…`) **19 gefangen · 0 · 0 · 0**. ⚠ Der erste volle Lauf meldete **18 gefangen · 1 durchgerutscht**: „abort meldet keinen
  Fehler“ ist über `diktiere()` unsichtbar (es hört nach dem Abbrechen nichts mehr); geprüft wird jetzt die Klasse direkt.
  ⚠ Benannte Grenzen der Gegenprobe (zwei Riegel decken einander): Vorgabe `'system'` in `Ez()` neben dem Rückfall in `wegGewaehlt()`; `diktatWahl()`
  neben der Vorgabe-Erkennung des Kerns – je Partner ein eigener Fall. In der Probe muss Chromiums `SpeechRecognition` (ohne Präfix) mit nachgestellt werden.
  `npm test` 587 · 0; Nachbarn grün: smoke_neu 188, smoke_neu_spracherkennung 15, notiz 71, menue 27, erste 20.
- **Lighthouse** (lokal, python http.server ohne Kompression, Handy-Profil, Median): Runde 1+2 je 10 Läufe abwechselnd: main 69 · FCP 3,07 s · LCP 9,75 s,
  Branch 69 · FCP 3,10 s · LCP 9,91 s. ⚠ Darum eine Kontrolle mit **main auf einem zweiten Port** (je 4): main 9,84 s / main 9,71 s / Branch 9,79 s –
  der Unterschied liegt in der Streuung zwischen zwei Servern derselben Fassung. Auf dem Startweg +3,1 KB gepackt (diktat.mjs +1,4, spracherkennung.mjs +1,7).
- ⚠ **Benannte Grenzen:** am Gerät und unter Windows nicht gemessen, Gradle nicht gelaufen · der Rückfall auf Whisper ohne Erkenner ist nicht im Browser
  geprobt (braucht eine geladene Stufe) · die Hülle ist nicht geprobt (Protokoll `app:` im Browser nicht nachstellbar) · ob Samsungs Erkenner
  EXTRA_PREFER_OFFLINE beachtet, entscheidet das Gerät · eine ältere APK ohne Plugin hat weder Gerät noch Google, nur Whisper.
## 📚 Bibliothek nachgeschärft: Kopien je Buch, Einlese-Fenster (Klaus 21.12.2026, Paket J, PWA 0.36.0, Kern 0.50.0)

- **5 Sicherheitskopien JE BUCH** (Kern `kopienWeg` gruppiert über `kopieBuch(name)`, Groß/Klein egal). ⚠ **Ersetzt:** bis Kern 0.48 galten die 5 über
  alle Bücher zusammen – wer oft wechselte, verlor die Kopien des anderen Buchs. Hilfetext „Sichern“ in 8 Sprachen nachgezogen.
- **Kein leeres Buch von selbst – geprüft, nichts umgebaut:** `E.buch` und die Rezepte liegen im Speicher der App; der Start liest keine Buch-Datei und legt
  keine an. Probe: Neustart → dasselbe Buch markiert, dieselben Rezepte, keine neue Datei in `Bibliothek/`. „＋ Neues Buch“ bleibt eine Kopie der offenen Rezepte.
- **Einlese-Fenster** (`einleseFenster` in `neu/app.mjs`): kommt eine Komplett-Sicherung über die Dateiwahl, „Öffnen mit“/Teilen oder die Tresor-Liste und
  ein Tresor-Ordner ist gewählt: „„Kuchen“ einlesen – 24 Rezepte“ · **In die Bibliothek übernehmen** (klein: „Wird ein eigenes Buch „Kuchen“. „Torten“ bleibt,
  wie es ist.“) · **Zu „Torten“ dazunehmen** (ohne offenes Buch „Zu meinen Rezepten dazunehmen“) · Abbrechen · ganz unten nur der Textlink **„Stattdessen
  ersetzen …“** → Rückfrage „Wirklich ersetzen?“ (mit Zahl und Buchname) → bisheriges `ersetze` mit „Rückgängig“. Buchname aus dem Dateinamen
  (`buchNameAusDatei`: ohne .json, „(auto)“, „(kopie)“, Datum mit Uhrzeit, „ (2)“); vergeben → `freierBuchName` schlägt „Kuchen (2)“ vor und sagt es, nichts
  wird überschrieben. Das neue Buch entsteht aus der Datei (`fuehreZusammen` auf einen leeren Zustand) und liegt nur in `Bibliothek/`; die offenen Rezepte
  und das offene Buch bleiben. Einzelrezept-Dateien (`einzeln`), eine Datei ohne Rezepte und Geräte ohne Tresor-Ordner (Handy-Browser) gehen den bisherigen
  Weg; ebenso „Erste Schritte → Aus dem Tresor holen“ (dort ist Wiederherstellen ausdrücklich gewollt). Der Ordner-Baustein lädt erst beim Einlesen, nie auf dem Startweg (kein Lighthouse-Lauf nötig; der Startweg ist unverändert).
- Proben: `test/kern-bibliothek.test.js` (+1 „Je Buch 5 Kopien“; mit der alten Gruppierung rot) · `tests/smoke_neu_einlesen.mjs` (OPFS-Ordner, kein Buch offen
  bei 360 px, Handy-Browser, APK gestellt mit „Öffnen mit“; `BILDER=docs/bilder` legt Bilder ab) · Gegenprobe `tests/gegenprobe_einlesen.mjs`
  (`NUR_ANKER=1`, `NUR_FALL=…`). Gemessen 21.12.2026: `smoke_neu_einlesen` **37 grün · 0 ROT** (auf main 1 grün · 7 ROT, dann Absturz am fehlenden
  Fenster) · Kern-Test mit alter Gruppierung rot · Gegenprobe **15 gefangen · 0 durchgerutscht · 0 aus falschem Grund · 0 tote Anker**. ⚠ Der erste Lauf
  meldete **14 · 1 durchgerutscht**: im Handy-Browser deckt `tresorMoeglich()` den inneren Riegel „Ordner gewählt“; gemessen wird er jetzt am
  Computer-Browser, bevor ein Ordner gewählt ist. Nachbarn grün: bibliothek 62, tresorordner 40 (erst nach dem Ausnehmen von „Aus dem Tresor holen“;
  vorher 2 ROT), datei 16, erste 20.
- ⚠ **Benannte Grenzen:** am Gerät nicht gemessen · die Sitzung hatte keinen Zugriff aufs Mixarium (dort nicht nachgezogen, steht im Briefkasten, Runde AL) ·
  im Browser nach einem Neustart fragt „In die Bibliothek übernehmen“ erst nach „Zugriff bestätigen“ · ein Buch aus einer Datei bekommt Einkaufsliste und
  Wochenplan nur, wenn die Datei welche trägt · die sechs übrigen Sprachen sind maschinell übersetzt.

### Nachtrag: nur Bücher, kein „json“, gestraffte Fenster, Navi-Zahl neben dem Symbol (Klaus 21.12.2026, PWA 0.37.0, Kern 0.51.0)

- **Nur Bücher in der Bibliothek:** `bibliothekListe` lässt Sicherheitskopien und automatische Sicherungen weg, auch wenn eine in `Bibliothek/` liegt.
- **Nirgends „json“:** Der Kopf des Einlese-Fensters nennt nur den Buchnamen; der Dateiname als zweite Zeile ist weg.
- **Fenster der Bibliothek gestrafft:**
  - Der Kopf steht in einer Zeile („Bibliothek · Neues Buch“, „Bibliothek · „X“ umbenennen“, „Bibliothek · „Kuchen“ einlesen – 24 Rezepte“); bis 479 px fällt „Bibliothek ·“ weg.
  - Das Namensfeld hat keine Beschriftung „Name“ mehr (`aria-label` „Name des Buches“). Es hat einen Rahmen, Innenabstand, volle Breite und das Mikrofon rechts (`mik()`: in der APK die Spracheingabe des Geräts).
- **Navi-Zahl:** In der eingeklappten Seitenleiste steht die Zahl rechts neben dem Symbol, nicht mehr darauf. Sie ist absolut gesetzt, die Leiste bleibt 62 px breit; auch eine dreistellige Zahl bleibt in der Leiste.
  - In der breiten Leiste und in der fliegenden Leiste stand die Zahl schon rechts: gemessen bei 360, 800 und 1280 px, dort lag sie nie auf dem Symbol.
- **Proben:**
  - `kern-bibliothek` +1 „NUR Bücher“; ohne Filter rot.
  - `smoke_neu_einlesen` **78 grün · 0 ROT** (Teil F: Navi bei 360/800/1280, eingeklappt, zwei- und dreistellig).
  - Bilder `docs/bilder/neues-buch-360.png`, `-1280.png`, `navi-zahl-1280-zu.png`.
  - Nachbarn grün: optik 61, bibliothek 62, smoke_neu 188, navi 59; `npm test` 589.
  - Gegenprobe `gegenprobe_einlesen` (jetzt 24 Fälle, 9 neu): **24 gefangen · 0 durchgerutscht · 0 aus falschem Grund · 0 tote Anker**.
- ⚠ **Benannte Grenze:** Eine vierstellige Zahl ragt über die eingeklappte Leiste hinaus. Am Gerät nicht gemessen.

## 🛒 Einkaufsliste: Läden als eigene Listen, Ziehen über Läden und Gruppen, Mitscrollen (Klaus 21.12.2026, Paket K, PWA 0.38.0, Kern 0.52.0)

Klaus: *„Fischgerichte … gerne im Fischladen kaufen … einzelne Zutaten per Drag and Drop herauslösen … in den neuen Laden einfügen … auch die
Reihenfolge … containerübergreifend.“* Und der Fehler: beim Ziehen scrollte die Liste nicht mit, bei langer Liste ließ sich nichts nach oben setzen.
- **Vorher** war ein Laden nur eine Reihenfolge der Warengruppen: jeder Laden zeigte dieselben Zutaten, sichtbar immer nur einer (Chips oben).
  **Jetzt** gehört jede Zutat einem Laden (Vorgabe: der erste). Breit (≥ 700 px) stehen die Läden als Spalten nebeneinander (je ≥ 290 px, mehr →
  waagrecht scrollen im Kasten, nie quetschen; Spalten gehen über die volle Höhe, damit man auch von weit unten seitlich in eine kurze Spalte zieht),
  schmal untereinander. „＋ Laden“ legt eine Spalte an (Gruppenfolge des ersten Ladens), ✎ am Laden: umbenennen oder löschen (Rückfrage, seine
  Zutaten gehen in den ersten Laden, „Rückgängig“).
- **Kern** `modell/laeden.mjs` (für das Mixarium über `ladenMit({ gruppen })`): `aufteilen`, `zeileVerschieben`, `zeilenInLaden`, `ladenNeu`,
  `ladenUmbenennen`, `ladenLoeschen`, `ladenVon`, `gruppeVon`; in `modell/einkauf.mjs` nur, was der Start braucht: `ladenListe`,
  `zuordnungAufraeumen`. Daten neben der Liste der App:
  `zuLaden { schluessel: Laden }`, `zuGruppe { schluessel: Gruppe }` (nur Abweichungen), `reihen { Laden: [schluessel] }`. Was nicht mehr auf der
  Liste steht, verliert seine Zuordnung. Alte Daten (nur `laeden` + `laden`) bleiben gültig: alles im ersten Laden, jede Gruppenfolge bleibt.
  Eine unbekannte Warengruppe fällt unter „sonstiges“ statt zu verschwinden. `druckListe` kennt `abschnitt` (Laden als Überschrift über den Gruppen).
- **Laden bei Bedarf:** Liste, Ziehen, Mitscrollen, Laden-Fenster, Notieren und Druckzeilen stehen in `neu/einkauf-ziehen.mjs`, das CSS in
  `neu/einkauf.css`, die Laden-Rechnung in `kern/modell/laeden.mjs` – alles lädt erst mit der Einkaufsliste (oder beim ersten Gruppen-Ziehen);
  vorher steht nur die Überschrift da. Lighthouse (Handy, je 5 Läufe abwechselnd, Median, python http.server): alles in `app.mjs`/`app.css`/
  `einkauf.mjs` → FCP 3,05 → 3,20 s; nur das Ziehen draußen → 3,06 → 3,15 s; auch die Liste draußen → 3,06 → 3,15 s (das CSS blockiert);
  so wie jetzt **3,13 → 3,15 s, LCP 9,77 → 9,84 s** (Spannen 3,00–3,15 / 3,04–3,38 s und 9,69–9,92 / 9,72–9,87 s), gleichauf.
- **Ziehen** (`ez` in `neu/einkauf-ziehen.mjs`): Maus sofort (ab 6 px), Finger nach 350 ms Langdruck (vorher rollt die Seite, ein kurzer Tipp hakt ab; der
  Klick nach dem Loslassen wird verschluckt). Ziel: eine Zeile (Strich davor/dahinter), eine Gruppe (ans Ende; dort gilt für die Zutat die neue
  Gruppe), ein Laden (Rahmen; ihre Gruppe, ans Ende). Ein Gericht oben (`quelle-chip`) auf einen Laden: alle seine Zutaten dorthin.
- **Mitscrollen** (`randScroll`, ebenda): 64-px-Streifen am oberen/unteren Rand dessen, was scrollt (ein Kasten um das gezogene Stück, sonst die Seite;
  unter einer klebenden Kopfleiste), je näher am Rand desto schneller (24 px je Bild, darüber hinaus bis doppelt), waagrecht ebenso. Gilt auch für das
  Gruppen-Ziehen `gz` (Warengruppen, Kategorien, Ordner); die gezogene Gruppe bleibt dabei unter dem Zeiger.
- **Notieren je Laden:** jede Spalte hat ihr Feld „Noch etwas …“ mit Mikrofon; der Posten landet in genau diesem Laden und ist ziehbar wie alle.
- Druck nach Läden gegliedert (mit nur einem Laden wie bisher). Sicherung/Tresor tragen `zuLaden`, `zuGruppe`, `reihen` (Teil von `einkauf`), der QR-Code nicht.
- Proben: `test/kern-einkauf-laeden.test.js` (10) · `tests/smoke_neu_einkauf_laeden.mjs` **45 grün · 0 ROT** (A 1280 px Maus, B Mitscrollen im kurzen
  Fenster, C 360 px Finger über CDP; `NUR=A,B,C`), auf main **2 grün · 7 ROT** (u. a. „am oberen Rand scrollt die Liste mit — 3720 → 3720“) · Gegenprobe
  `tests/gegenprobe_einkauf_laeden.mjs` (`NUR_ANKER=1`, `NUR_FALL=…`) **24 gefangen · 0 durchgerutscht · 0 aus falschem Grund · 0 tote Anker** (Rückgabewert direkt gelesen). `smoke_neu` Abschnitt 10 benannt nachgezogen („neuer Laden …
  ist gewählt“ → „steht als eigene Liste da“). `npm test` **599 · 0**. Nachbarn grün: smoke_neu 188 (ein Lauf 187 · 1 ROT „Vorschaubilder“ – auf main genauso, wackelt), navi 59, zusatz 107, bibliothek 62, event 49, plan_aufraeumen 14, menue 27, optik 61. Wie auf main: `smoke_neu_ziehen` 3 ROT, `smoke_neu_kosten` ohne `WFPDF_KLON` Abbruch.
- ⚠ Eigene Fehler unterwegs, alle von der Probe gefunden: der Randstreifen lag am Handy unter der (dann ausgeblendeten) Kopfleiste und der Finger
  stand außerhalb; im Mixarium scrollt ein innerer Kasten unter der Kopfleiste, und ein Zeiger über ihr wurde zuerst als „nicht über dem Kasten“
  übergangen; eine kurze Spalte endete oben (`align-items:flex-start`), man konnte von weit unten nicht seitlich hineinziehen; ein Klick direkt nach dem Ziehen wurde bis 400 ms verschluckt.
  Der erste volle Gegenprobe-Lauf meldete 21 gefangen · 2 durchgerutscht: die Lage der gezogenen Gruppe beim Mitscrollen (der Wächter misst sie jetzt)
  und die Fingerbewegung vor dem Langdruck (unten als Grenze benannt).
- ⚠ **Benannte Grenzen:** am Gerät nicht gemessen (Tab S6, Handy) · „eine Bewegung vor dem Langdruck bricht ab“ hat keinen Gegenprobe-Fall
  (Chromium beendet den Zug beim Rollen selbst mit `pointercancel`) · die Kopfleisten-Kante im Randstreifen (`obenVerdeckt`) ist ungegenprobt ·
  mit dem Finger kein Mitscrollen waagrecht gemessen · Zuordnung und Reihenfolge gelten je Schlüssel der Zutat (gleicher Name = gleiche Zeile) ·
  eine Zutat, die von der Liste fällt und wiederkommt, steht wieder im ersten Laden.

## ↕ Die Seitenleiste scrollt selbst (Klaus 22.12.2026, Tab S6 quer, APK 0.34.0, PWA 0.38.1)

Klaus mit Bild: *„wenn ich auf der linken Seite die Navi-Leiste scrollen will, … scrollt die rechte Seite … ich kann nicht unten die Bibliothek mit den Büchern sehen“* · *„auch in den anderen Ansichten … soll jeweils die Navi-Leiste intern scrollen.“*
- **Ursache:** Die breite Seitenleiste (`.kopf`, sticky, `height:100svh`) hatte keinen eigenen Scroll. Was unten überstand (Drucken, Bibliothek mit Büchern, Farbe), war abgeschnitten; Rad und Finger gingen an die Seite (gemessen auf main: das Dokument scrollte 293 px, die Leiste wanderte mit nach oben).
- **Jetzt:** Der Mittelteil steht in `.rail-mitte` (`overflow-y:auto`, `overscroll-behavior:contain`); Kopf (Logo, Knöpfe) und Breiten-Griff bleiben stehen. `margin:0 -10px;padding:… 10px` hält den Kasten so breit wie die Leiste, sonst schnitte er eingeklappt die Navi-Zahl ab. Gilt in jeder Ansicht.
- Probe `tests/smoke_neu_leiste_scroll.mjs` **21 grün · 0 ROT** (1280 × 560, Rad und Finger, Ende der Leiste, sechs Ansichten inkl. Einkauf mit 40 Posten; auf main 7 grün · 6 ROT). Gegenprobe von Hand in einer Wegwerf-Kopie: ohne `overflow-y` 7 ROT, ohne `overscroll-behavior` 3 ROT (am Ende lief das Rad 1654 px in die Einkaufsliste), ohne den Rand 1 ROT (Zahl abgeschnitten).
- ⚠ Am Gerät nicht gemessen. Mixarium: eigene Navi, gesondert prüfen.

## 🔢 Zahlen mittig · Rezeptkopf bei schmaler Spalte · Leiste auf vier Seiten (Klaus 22.12.2026, Tab S6 quer, PWA 0.39.0, Kern unverändert)

- **Zahlen mittig** (*„die Stückzahlen sollen in der Mitte sein“*): gemessen auf main 1–3 px aus der Mitte (Ziffer saß hier eher hoch, fliegende Leiste 4/6 px,
  Schrift ×1,3 bis 2,5/5,5). Die Pille hatte feste px-Höhe; jetzt `inline-block`, `line-height:1`, Abstände in em, `text-box:trim-both cap alphabetic`
  (ohne Unterstützung: inline-flex). ⚠ In einem Flex-Kasten greift text-box nicht (gemessen 4,5 zu 6,5 px). Eingeklappt rechts an der Leistenkante verankert.
- **Rezeptkopf** (Foto: Leiste bis zur Mitte, Name Wort für Wort über dem Bild): bei 1280 × 800 blieben dem Rezept 160 px, und der Name ragte um
  `clamp(36px,5vw,60px)` – am Fenster gerechnet – 60 px in ein 90 px hohes Bild. Jetzt Detail-Spalte mindestens 420 px (Liste gibt bis 240 nach), Leiste
  höchstens `min(50vw, 100vw − 680 px × Schriftzoom)` (JS `railMax` und CSS), `@container detail (max-width:559px)` → der Name ragt gar nicht ins Bild,
  `hyphenate-limit-chars:10 4 4`. Bei breiter Spalte beginnt der Name weiter im auslaufenden Bildrand (Klaus 26.11., von der Hauptsitzung bestätigt).
  ⚠ **Damit geht die Leiste nicht mehr bis zur halben Fensterbreite, wenn das Fenster schmal ist:** bei 1280 px höchstens 600 px, bei 1000 px 320 px,
  mit Schrift 140 % bei 1280 px 328 px. Wer breiter zieht, bleibt an dieser Grenze stehen.
  ⚠ Zwei Regeln sind wieder raus (Titelgröße und Hineinragen in `cqi`): keine Probe konnte sie von ihrem Fehlen unterscheiden.
- **Leiste links, rechts, oben, unten** (*„Navi-Leiste löst sich und ich kann sie nach unten, nach rechts oder nach oben hinlegen“*): `E.railSeite`
  'l'|'r'|'o'|'u'. Langdruck auf die Leiste oder Maus am ✥ → die Leiste löst sich, vier Ablageziele, loslassen rastet ein. Beharrt wird nur auf der
  Ausgangsseite, sonst gilt der nächste Rand. Ein Tipp auf ✥ öffnet die Auswahl der vier Lagen (ersetzt „ein Tipp wechselt die Seite“). Oben/unten eine
  Zeile mit eigenem waagrechtem Scroll; Drucken und Bibliothek als Menü am Knopf (fest im Fenster, Tipp daneben schließt); keine Breiten-Kante; der Inhalt
  bekommt `--rail-h`. Der Kommentar vom 25.11. („Oben und unten gibt es nicht“) ist benannt ersetzt. Unter 1000 px (Handy, Tablet-Teilansicht 600–900 px)
  bleibt die fliegende Leiste, auch mit gemerkter Lage „oben“.
- **Drüberstreichen öffnet** (Nachtrag Klaus 22.12.2026, Handy und Tablet-Teilansicht): ~~ein Streichen mit dem Finger über den Griff öffnet die fliegende
  Leiste~~ – **ersetzt in 0.39.1** durch den Griff nach Meine Familienakte (Abschnitt unten; „drüberstreichen“ meinte das Vorbild). Ein Wisch vom Rand herein
  öffnet sie weiter: Streifen `RAND_STREIFEN` = 16 px am Rand der Leistenseite, nur bis `RAND_NAEHE` = 120 px vom Griff, ≥ 24 px nach innen und deutlich mehr hinein
  als quer (Touch-Ereignisse, die laufen auch beim Scrollen weiter). Der Wisch zwischen den Bildschirmen beginnt nicht in diesem Streifen.
- Proben: `tests/smoke_neu_leiste_vier.mjs` (`NUR=1,2,3,4`) **360 grün · 0 ROT** (Teile 1–3 auf main 117 grün · 42 ROT, Teil 4 auf main 25 grün · 10 ROT),
  Gegenprobe `tests/gegenprobe_leiste_vier.mjs` (`NUR_ANKER=1`, `NUR_FALL=…`) **27 gefangen · 0 durchgerutscht · 0 aus falschem Grund · 0 tote Anker**
  (Teile 1–3 im vollen Lauf 23, die vier Fälle von Teil 4 einzeln nachgefahren) (der erste Lauf meldete 22 · 0 · 1: die rote Zeile eines
  Falls trug „Leiste“ statt „Knopf“ – im Prüfwerkzeug, nachgefahren). Rückgabewerte direkt gelesen. `npm test` 599 · 0; Nachbarn grün: leiste_scroll 21,
  bibliothek 62, optik 61, navi (Teil 2) 27; wie auf main: `smoke_neu_bedienung` 3 ROT, `smoke_neu` „Vorschaubilder“ wackelt.
- Lighthouse (lokal, python http.server, Handy-Profil, je 5 Läufe abwechselnd, Median): main 68 · FCP 3,20 s · LCP 9,84 s · TBT 87 ms → 68 · 3,20 s ·
  9,94 s · 78 ms (LCP-Spannen 9,76–10,07 / 9,66–10,00 s überlappen). Auf dem Startweg +4,3 KB gepackt (app.mjs +2,2, app.css +2,1): die Zeile oben/unten
  muss beim Start stehen können, darum nicht nachgeladen. Nach dem Nachtrag „Drüberstreichen“ (+0,6 KB) nicht neu gemessen.
  Benannt nachgezogen: `smoke_neu_navi` (Grenze 640 → 600 bei 1280 px), `smoke_neu_bedienung` und `smoke_neu_optik` (Tipp auf ✥ öffnet die Auswahl),
  `gegenprobe_navi` (Anker).
- ⚠ **Benannte Grenzen:** am Gerät nicht gemessen · Androids Schriftgröße nachgestellt (Schrift der Pille ×1,3), nicht die echte WebView · gemessen mit der
  Schrift dieses Behälters, nicht mit Samsungs · ohne text-box (ältere WebView) sitzt die Ziffer wie bisher bis ~2 px aus der Mitte · „das Ziehen der Leiste
  bewegt die Seite nicht“ (touchmove-Riegel) und die Nähe zum Griff (`RAND_NAEHE`) haben keinen Gegenprobe-Fall · ein Tipp kurz (300 ms) nach einem
  Strich kam in der Probe ohne click an, mit 700 ms Abstand in jedem Lauf – am Gerät nicht geprüft, ob ein Finger das trifft · die toten Anker in `gegenprobe_bibliothek` (2) und `gegenprobe_tresorordner` (1)
  gibt es auf main genauso.

## ✋ Griff der fliegenden Leiste nach Meine Familienakte (Klaus 22.12.2026, Handy, PWA 0.39.1, Kern unverändert)

Klaus mit Foto (0.39.0, Handy): *„Die Leiste lässt sich nicht nach oben ziehen, aber es gibt dafür schon ein Vorbild, und zwar in Familienakte. Der Button,
die Navi-Leiste, die in der Seitenansicht oder im eingezogenen Modus größer wird, wenn man mit der Maus oder mit dem Finger drauf geht.“* Vorbild
`Meine-Familienakte` @ `ca42808`: `app/fliegend.tsx` (`useVerschiebbar`, `useNahGross`, `useFangzone`), `globals.css` („griffe-131“), dortige CLAUDE.md
„Griffe greifbar, ohne zu verdecken“. Gebaut in `neu/app.mjs` (Block „Griff der fliegenden Leiste“) und am Ende von `neu/app.css`.
- **Tipp öffnet.** **Ziehen ab `FL_SCHWELLE` = 6 px** (Finger oder Maus) schiebt den Griff **sofort** am Rand entlang (unten: waagrecht), die Lage steht in
  `E.leiste.pos`. Zurück in **`FL_ANDOCKEN` = 24 px** Nähe des Werksplatzes (`FL_WERK` = rechts, 64 %) = angedockt. **Lange halten (450 ms) ohne Bewegung und
  dann ziehen** legt die Leiste wie bisher an eine andere Seite; ebenso „Leiste verschieben“ im Menü. ⚠ **Ersetzt** den Nachtrag „ein Strich über den Griff
  öffnet“ (0.39.0) – er hatte Klaus' „drüberstreichen“ falsch verstanden.
- **Größer:** Maus/Stift in **`FL_NAH` = 40 px** Nähe → `data-nah`, Finger darauf → `data-fasst`; der Griff wächst über Breite und Höhe 12 × 64 → **18 × 96**
  (unten gedreht), `transition .12s`, nach dem Loslassen zurück. Am breiten Schirm **eingeklappt**: ~~Ring nur um ✥~~ – seit 0.39.2 wachsen alle Symbole
  der schmalen Leiste (Abschnitt unten).
- **Fangzone** mindestens **`FL_FANG` = 44 px** (wächst mit der Schrift) um den Griff, nur wo darunter **nichts Bedienbares** liegt (Selektor wortgleich aus
  dem Vorbild): dort beginnt ein Zug am Griff, der Finger scrollt die Seite nicht (`touchstart` nicht passiv), ein Tipp ohne Bewegung öffnet. Ein Knopf neben
  dem Griff bleibt tippbar. Der Wisch vom Rand herein bleibt, aber nicht in der Fangzone; der Wisch zwischen den Bildschirmen beginnt dort auch nicht.
- Proben: `tests/smoke_neu_griff.mjs` (`NUR=1…6`, CDP-Touch und Maus, 412/800/1280 px) **40 grün · 0 ROT** (auf main 13 grün · 12 ROT; dort öffnet der erste Strich die Leiste, Teile 1 und 4 brechen nach ihrer ersten roten Zeile ab und melden das als ROT), Gegenprobe `tests/gegenprobe_griff.mjs` **16 gefangen · 0 durchgerutscht · 0 aus falschem Grund · 0 tote Anker** (der erste Lauf meldete 12 · 2 · 2 – alle vier im Prüfwerkzeug, siehe unten; nach den Reparaturen einzeln nachgefahren und ein voller Lauf unter Last). `gegenprobe_leiste_vier` 26 · 0 · 0 · 0. `npm test` 599 · 0; Nachbarn grün: leiste_vier 360, smoke_neu 188 (ein Lauf 187 · 1 „Vorschaubilder“, wackelt wie auf main), leiste_scroll 21, optik 61, navi 59; `smoke_neu_bedienung` 3 ROT wie auf main.
- Lighthouse (lokal, Handy-Profil, je 5 Läufe abwechselnd, Median): main 68 · FCP 3,30 s · LCP 10,00 s · TBT 92 ms → 68 · 3,30 s · 9,99 s · 71 ms. Startweg +2,1 KB gepackt (app.mjs +1,8, app.css +0,4); der Griff steht beim Start, darum nicht nachgeladen.
  Benannt nachgezogen: `smoke_neu_leiste_vier` Teil 4 A (der Strich über den Griff öffnet NICHT mehr), `gegenprobe_leiste_vier` (Fall „Strich öffnet“ raus,
  Anker des Bildschirm-Wischs).
- ⚠ **Vier Fallen beim Bau der Probe, alle im Prüfwerkzeug:** (1) ein CDP-Strich dauert oft > 450 ms – dann fängt der Langdruck-Weg das Ziehen auf, und eine
  Sabotage am Gleiten blieb grün; gemessen wird jetzt nach drei Schritten (< 400 ms), dass der Griff schon wandert. (2) Die erste Berührung startet das
  Nachladen der Startbilder, und das speichert die Einstellungen mit: „gemerkt“ war ohne das eigene `sichern()` unter Last grün; die Probe löst es vorher aus.
  (3) Nach einem kurzen Zug wird der Griff neu gezeichnet – „Loslassen räumt `data-fasst` auf“ ist dort unsichtbar und wird am ✥ gemessen. (4) Über einer
  Rezeptkarte greift die Zone zu Recht nicht (Karte = Knopf); die Probe legt eine unbedienbare Fläche darunter und prüft das mit einem Selbst-Riegel.
- ⚠ **Benannte Grenzen:** am Gerät nicht gemessen · ohne Gegenprobe-Fall: die 400-ms-Sperre gegen das Schließen nach einem Fangzonen-Tipp (mit dem Finger
  entsteht dort kein Klick, nur mit der Maus) und „der Bildschirm-Wisch beginnt nicht in der Fangzone“ (die Probe zieht unten am Griff selbst) · im Hochformat
  am Handy liegt neben dem Griff oft eine Rezeptkarte – dort ist die Fangzone aus, und es bleibt der 12-px-Griff (wie im Vorbild: was bedienbar ist, gewinnt).

## 🔍 Eingeklappte Seitenleiste: alle Symbole 1,25× bei Nähe und Berührung (Hauptsitzung 22.12.2026, angeglichen ans Mixarium, PWA 0.39.2)

Klaus meinte *„die Navi-Leiste, die im eingezogenen Modus größer wird, wenn man mit der Maus oder dem Finger drauf geht“* – die ganze eingeklappte Leiste,
nicht nur ihren Griff. Am breiten Schirm, Leiste links oder rechts eingeklappt: Maus/Stift in 40 px Nähe (`data-nah` an `#kopf`) oder ein Druck in der Leiste
(`data-fasst`, bis zum Loslassen) → **alle Symbole `transform:scale(1.25)`**, `transition .12s`, bei weniger Bewegung ohne Übergang. Die Spalte bleibt 62 px, kein
Knopf rückt (transform statt Breite). Ausgeklappt und als Zeile oben/unten nicht. **Ersetzt** den Ring um ✥ aus 0.39.1.
- Probe `tests/smoke_neu_griff.mjs` Teil 5 (benannt ersetzt) – gesamt **44 grün · 0 ROT**; Teil 5 auf main 6 grün · 3 ROT. Gegenprobe `tests/gegenprobe_griff.mjs`
  **17 gefangen · 0 · 0 · 0** (vier Fälle neu: Symbole wachsen nicht, Leiste kein Nah-Ziel, Breite statt transform, kein Übergang). Nachbarn grün: leiste_scroll 21,
  optik 61, navi 59, leiste_vier Teil 1 36; `npm test` 599 · 0. Lighthouse nicht neu gemessen (Startweg +0,15 KB gepackt).
- ⚠ **Benannte Grenzen:** am Gerät nicht gemessen · „weniger Bewegung ohne Übergang“ ist auch ohne die eigene Regel wahr (die allgemeine Regel nimmt jeden
  Übergang), darum kein Gegenprobe-Fall · eine Maus, die in der Leiste ruht, hält die Symbole groß, bis sie sich wieder bewegt.

## 🔎 Bedeutungssuche mit Schwelle · Sinn-Suche nach Unterbrechung · Vollbild am Handy (Runde 4c, Klaus 22.12.2026, PWA 0.40.0, Kern 0.53.0)

**1 · Bedeutungssuche gab fast alles zurück.** Klaus: Mixarium „Irgendwas mit Kaffee“ 12 von 13 (Ebi Tempura und Gyoza vorn, Melya Platz 4), Rezeptbuch
„passendes Getränk zu Gulasch“ 12 bunt gemischt. `sucheBedeutung` gab immer die besten 12 zurück und warf den Wert weg; die Reihenfolge kam aus der
RRF-Fusion von Varianten und BM25, nicht aus dem Kosinus.
- **Gemessen mit dem echten Modell** (multilingual-e5-small quantisiert, `model_quantized.onnx` von Hugging Face, transformers.js 2.17.2 in Node, Modul 04
  byte-gleich aus `sbkim/`), an den 42 Startrezepten und den 13 Startgetränken des Mixariums. Die Kosinusse liegen eng: Treffer 0,82–0,87, der Rest
  0,77–0,82; sinnlose Fragen („Steuererklärung abgeben“, „Autoreifen wechseln“) liegen ganz unter 0,80. Drei Funde: die Synonym-Varianten hoben
  einzelne Treffer über die Frage („getränk → drink“: Tropical-Sunrise 0,8545 neben Szegediner 0,8576, ohne Variante 0,816 gegen 0,842); BM25 traf
  das Füllwort „mit“ (Dragon Roll, Gnocchi, Gyoza bei „Irgendwas mit Kaffee“); „ohne Fleisch“ fand Fleischwurst-Nudelsalat oben, bis der
  exclude-Filter von Modul 04 an war.
- **Jetzt** (`kern/suche/bedeutung.mjs`): gerechnet mit der Frage selbst (`queryLocal`, `hybrid`, `exclude`), Treffer nur mit Kosinus ≥ **`SINN_MIN` 0,815**
  und ≥ **bester − `SINN_ABSTAND` 0,012**, höchstens **`SINN_HOECHSTENS` 6** (`sinnAuswahl`). Kommt nichts darüber: „Auch nach Bedeutung nichts gefunden“.
  Fragen der Art „passt zu …“ (`istPasstFrage`) bekommen unter den Treffern den Hinweis, dass „KI prüft“ so etwas beurteilen kann; der Richter bleibt auf Knopfdruck.
- **Messwerte (Kosinus je Treffer, vorher → nachher):**

| Frage | Rezeptbuch (42) | Mixarium (13) |
|---|---|---|
| Irgendwas mit Kaffee | 37 → 2: Ingwer-Zitronen-Trunk 0,8452 · Melya 0,8445 (nächster: Frucht-Shake 0,8322) | 12 → 2: dieselben zwei |
| passendes Getränk zu Gulasch | 30 → 2: Szegediner 0,8420 · Muttis Gulasch 0,8308 (Frucht-Shake 0,8206) | 9 → 3: Frucht-Shake 0,8206 · Pfirsich-Punsch 0,8183 · Tropical-Sunrise 0,8160 |
| etwas Erfrischendes | 22 → 2: Tropical-Sunrise 0,8319 · Frucht-Shake 0,8247 | 10 → 2: dieselben |
| für den Winter | 32 → 2: Ingwer-Trunk 0,8384 · Tropical-Sunrise 0,8324 | 12 → 2: dieselben |
| Fisch | 7 → 0 (bester 0,8012; die Wortsuche findet die Fischgerichte) | 3 → 0 |
| ohne Fleisch | 25 → 6: Bandnudeln mit Lachs 0,8293 · Bärlauchsuppe 0,8269 · Sushi Platte 0,8258 · Rotbarsch 0,8252 · Sushi-Rolle 0,8247 · Erdbeer-Matcha 0,8224 | 9 → 5 Getränke (0,8224–0,8159) |
| Kuchen mit Obst | 40 → 6 schwache (Frucht-Shake 0,8217 … Hähnchen-Wraps 0,8152; Karottenkuchen 0,8150 knapp darunter) | 11 → 2 |
| Steuererklärung abgeben | 0 → 0 | 0 → 0 |

- ⚠ **Ehrlich: Melya steht bei „Kaffee“ nicht allein und nicht vorn** – das Modell hält den Ingwer-Trunk um 0,0007 für näher (Melya hat Espresso, nicht das
  Wort Kaffee). Ohne ein eigenes Wörterbuch (kaffee → espresso) geht das mit diesem Modell nicht; keines eingebaut. „Kuchen mit Obst“ bleibt schwach.
  Die vorhandenen `SYNONYME` kennen weder Kaffee noch Espresso; nichts ergänzt (Vorgabe der Hauptsitzung: kein neues Wörterbuch).
- **Oben und eingeklappt (Klaus 22.12.: „unter 84 oder 85 können auch manche Sachen rausfallen, die in etwa in Frage gekommen wären“).** Die Schwelle
  entscheidet **nur, was oben steht.** Die übrigen bis **`SINN_BIS` 12** stehen in Rangfolge darunter, eingeklappt unter **„Weniger passend · n“**
  (`<details class="mehr" id="sinn-weniger">`, gebaut wie „Passt weniger“ beim Richter). Die Rangfolge unten ist der **rohe Kosinus über alle Rezepte**
  (`match.match`, auch unter dem Boden 0,80 von Modul 04; der Ausschluss-Filter gilt mit) – sonst stünde bei einer fremden Frage unten nichts.
  Kern `sucheBedeutungStufen` → `{ oben, weniger }`; `sucheBedeutung` gibt weiter nur `oben` (für das Mixarium unverändert). Statuszeile:
  „Nach Wort nichts gefunden · 2 nach Bedeutung · 10 weniger passend“ bzw. „Auch nach Bedeutung nichts gefunden · 12 weniger passend“.
  Gemessen (echtes Modell): „Kuchen mit Obst“ → **Saftiger Karottenkuchen auf Platz 1 unten** (0,8150) · „passendes Getränk zu Gulasch“ → oben die zwei
  Gulasch-Gerichte, Frucht-Shake (0,8206) und Couscous-Salat (0,8134) unten · „Steuererklärung abgeben“ → oben nichts, unten 12 (0,7874 … 0,7698).
  ⚠ **Klaus' Prüffall „ein Fleischgericht ohne das Wort Gulasch“:** fragt man nur „Gulasch“, steht Würzfleisch nach DDR-Art auf **Platz 13** (0,7840; Bolognese Platz 33, Gemüsesuppe mit Fleisch Platz 39) –
  knapp außerhalb der 12. In der App kommt die Frage dort nicht an: „Gulasch“ findet schon die Wortsuche (beide Gulasch-Gerichte), und nach Bedeutung
  wird nur gesucht, wenn die Wortsuche nichts findet. Benannt, nicht umgebaut.
- **Schnipsel-Mittel gegengemessen** (Sage `docs/LEHRE-EMBEDDING-MATCH-KALIBRIERUNG.md`: dort trennte es 7 Knoten mit +0,0188 Lücke, nur ein „Lead“).
  **Befund vorher:** `korpus()` bettet je Rezept **einen** Text ein (Name, Geschmack, Zutaten, Kategorie, Merkmale) – es mittelt keine Schnipsel-Vektoren.
  Verglichen: Name, Kategorie, Zutaten, erster Schritt **einzeln** eingebettet, die vier Paar-Kosinusse mit der Frage gemittelt (`tools/sinn-messen.mjs`,
  Teil `vergleich`; „dazu“ nach Augenmaß, steht im Werkzeug). Lücke = min(dazu) − max(nicht dazu), Ränge der dazugehörigen:

| Frage (dazu) | heute: Lücke · Ränge | Schnipsel-Mittel: Lücke · Ränge |
|---|---|---|
| Irgendwas mit Kaffee (Melya) | −0,0007 · 2 | −0,0047 · 2 |
| Gulasch (2 Gulasch, Würzfleisch) | −0,0220 · 1, 2, 13 | −0,0153 · 1, 5, 18 |
| Fisch (Lachs-Nudeln, Rotbarsch) | −0,0080 · 8, 9 | **+0,0088 · 1, 2** |
| Kuchen mit Obst (Karotten-, Erdbeer-Torte) | −0,0154 · 7, 23 | −0,0050 · 2, 5 |
| etwas Erfrischendes (5 Getränke) | −0,0372 · 1, 2, 7, 19, 38 | −0,0228 · 8, 17, 23, 25, 36 |

  **Nicht klar besser:** besser bei Fisch und Kuchen, schlechter bei Gulasch (Muttis Gulasch Platz 2 → 5) und Erfrischendem (die zwei besten fallen auf
  8 und 17). Dazu kostet es vier Einbettungen je Rezept statt einer (am Tablet viermal so lange Vorbereitung). **Gelassen.**
- Proben dazu: Kern-Test +4 (Stufen, Karottenkuchen unten, Fremdes unten auch unter 0,80, Ausschluss unten), Browser-Probe Teil 1 +6 (Statuszeile nennt
  beides, eingeklappt, Rangfolge ohne die von oben, Frucht-Shake/Couscous nicht oben aber unten, Steuererklärung 0 · 12, Karottenkuchen im aufgeklappten
  Teil sichtbar); auf dem Stand davor Teil 1 **5 grün · 7 ROT**. Gestelltes Modul 04 rechnet jetzt auch `match()` aus den Messwerten (roher Kosinus
  jedes Rezepts in `tests/sinn_messwerte.json`). Gegenprobe +8 Fälle (u. a. „ohne den eingeklappten Teil“, „Rangfolge nur ab 0,80“, „unten nicht
  sortiert“, „oben und unten doppelt“). ⚠ Der erste Lauf meldete **24 · 1 durchgerutscht**: die Messwerte liegen schon sortiert vor, ein fehlendes
  Sortieren war im Kern-Test unsichtbar – der gestellte Korpus steht jetzt umgedreht.
- Proben: `test/kern-bedeutung-schwelle.test.js` (7, gemessene Kosinusse aus `tests/sinn_messwerte.json`), `tests/smoke_neu_sinn_vollbild.mjs` Teil 1
  (Modul 04 gestellt mit den gemessenen Werten). ⚠ Das echte Modell läuft in der Browser-Probe nicht (jsDelivr ist hier gesperrt), nur in der Node-Messung.

**2 · Sinn-Suche nach einer Unterbrechung tot bis zum Neustart.** Klaus (0.39.0, Handy): das Modell lud (129 MB, ~3 min), Handy kurz zu, danach „ließ sich
nicht laden“, ein neuer Tipp auf ✦ startete nichts. Modul 03 setzt seine Ladung nur bei einem Fehler zurück; ein hängender Abruf bleibt offen.
`sbkim/` bleibt unangetastet (Kanon-Kopie). **Kern:** `frischLaden(basis)` bindet Modul 03 neu ein (eigener Zustand, die alte Ladung wird nicht mehr
abgewartet), `mitWaechter(zusage, { frist })` beendet eine Ladung ohne Fortschritts-Ereignis (`art 'haengt'`) oder auf Zuruf (`'unterbrochen'`).
**App:** Wächter 90 s ohne Fortschritt; nach der Rückkehr in den Vordergrund 4 s ohne Fortschritt → verworfen; dann frisch laden und einmal von selbst neu,
sonst „Erneut versuchen“ in der Statuszeile bzw. in der Meldung beim Einschalten.

**3 · Vollbild am Handy ohne sichtbare Wirkung.** Unter 1000 px nimmt „nur das Rezept“ (⛶ im Bild) jetzt auch Kopfleiste und fliegende Leiste weg
(`body.nur-schmal`); das Bild steht oben, der Knopf bleibt erreichbar. Derselbe Knopf, Esc oder die Zurück-Geste holen alles zurück (eigener Schritt im
Verlauf, der Knopf nimmt ihn mit weg). Am breiten Schirm wie bisher (`body.nur`).

- Proben: `tests/smoke_neu_sinn_vollbild.mjs` **31 grün · 0 ROT** (vor dem Nachtrag 25; auf main 8 grün · 11 ROT), Gegenprobe `tests/gegenprobe_sinn_vollbild.mjs` (Teil `kern` fährt den Kern-Test) **25 gefangen · 0 durchgerutscht · 0 aus falschem Grund · 0 tote Anker** (vor dem Nachtrag 17) (der erste Lauf meldete 13 · 1 · 4 – alle im Prüfwerkzeug oder in einer überflüssigen Regel: der Ordner `test/` fehlte in der Wegwerf-Kopie, „das Bild beginnt oben“ hielt auch ohne die eigene Regel (raus), und der Knopf ⛶ hing am selben Zurück-Riegel wie die Geste – jetzt eigener Merker). `npm test` 610 · 0 (Kern-Test 11); Nachbarn grün: smoke_neu 188 (ein Lauf 187 · 1 „Vorschaubilder“, wackelt wie auf main), zusatz 107, griff 44, menue 27, navi 59, optik 61; `smoke_neu_bedienung` 3 ROT wie auf main.
- Messwerkzeug `tools/sinn-messen.mjs` (echtes Modell in Node, Aufruf im Dateikopf; gibt genau die Tabelle oben). Lighthouse (lokal, Handy-Profil, zwei Runden je 5 Läufe abwechselnd, Reihenfolge getauscht, Median): FCP 3,30 → 3,30 s, LCP Runde 1 9,92 → 10,06 s, Runde 2 10,08 → 10,06 s (über 10 Läufe 9,97 → 10,06 s, Spannen überlappen), TBT 74/42 → 62/48 ms, Punkte 68/68. Startweg +3,3 KB gepackt (bedeutung.mjs +1,7, app.mjs +1,2). Nachtrag „Weniger passend“ (+1,0 KB gepackt), 5 Läufe abwechselnd gegen den Stand davor: FCP 3,30/3,30 s, LCP 10,08/10,07 s, TBT 40/40 ms, 68/68.
- ⚠ **Benannte Grenzen:** am Gerät nicht gemessen · das echte Modell nur in Node gemessen, nicht im Browser und nicht am Tablet (dort rechnet der Worker
  von Modul 03 mit derselben Datei; gleiche Werte erwartet, nicht belegt) · die Schwelle ist an 55 Rezepten und 14 Fragen gemessen – andere Sammlungen
  können anders liegen · eine verworfene Ladung von Modul 03 (Worker) läuft im Hintergrund weiter, bis die Seite neu lädt · der Wächter kennt nur das
  Fortschritts-Ereignis von Modul 03; rechnet das Modell nach dem Laden länger als 90 s ohne Ereignis (sehr langsames Gerät), gilt es als hängend.

## ⏱ Kochuhr: Stoppuhr oder Wecker für Zubereitung und Kochen (Klaus 22.12.2026, Entwurf v4 „Perfekt, genau so“, PWA 0.41.0, Kern 0.54.0)

Vorbild ist Klaus' freigegebener Entwurf (Artefakt „Kochuhr Entwurf“), umgesetzt in der Bauart der App. Nur im Rezeptbuch (und damit in Muttis
Ausgabe, die denselben Code nutzt), nicht im Mixarium. Dazu von Klaus über die Hauptsitzung: *„auf die Größe des Handys angepasst“* und
*„nicht mehr als 2 Zeilen“* in der Knopfgruppe.
- **Neben den Personen** (Rezept und Kochansicht): steht die Uhr bei 0, nur das Strich-Uhr-Symbol (`ic('kochuhr')`, neu im Kern). Läuft sie oder ist Zeit
  gemessen, wird daraus **eine** Pille: links das Symbol (große Uhr auf/zu), rechts die Ziffern mit „Zubereitung“/„Kochen“ darunter (Tipp = Start/Stopp
  der aktiven Phase). Wird die Knopfgruppe sonst dreizeilig, wird die Pille **gemessen** enger (`zeilenPruefen`): erst `eng` (kleinere Ziffern, Kürzel
  „Zub.“), dann `enger` (nur Ziffern).
- **Große Uhr** (`#uhr-gross`, über allem, auch über der Kochansicht): Kopf mit Uhr-Symbol, „Kochuhr · Stoppuhr/Wecker“ und Rezeptname, Verkleinern
  (`ic('verkleinern')`, zwei Pfeile, die sich begegnen) links neben dem Zahnrad. Zwei Hälften (hoch untereinander, quer und ab 600 px nebeneinander);
  ein Tipp startet die eine und hält die andere an. Die Ziffern werden per JS so groß wie möglich eingepasst (`passen`, auch „12:34:56“ und mit Androids
  vergrößerter Schrift). Fuß: „Zusammen …“, ↺ (beide auf null, „Rückgängig“ in der Meldung), „Fertig · Zeit übernehmen“.
- **Zeit übernehmen** (Blatt von unten): Minutenfelder Zubereitung/Kochen, „Übernehmen“ / „Neu messen“ / „Nicht übernehmen“, „Bisher im Rezept: …“.
  Übernehmen schreibt **`r.zeiten = { zubereitung, kochen }`** (Minuten) und **`prepTime` = Summe**; danach steht die Uhr auf null und die große Uhr ist zu,
  „Rückgängig“ holt Rezeptzeit **und** Uhr zurück (Hauptsitzung bestätigt). Karte, Druck, Zine und QR lesen weiter nur `prepTime` (die Summe); im Rezept
  steht die Aufteilung als „25 Min Zubereitung · 1 Std 40 Kochen“ (`dauerText`). ⚠ **Wird die Zeit im Formular von Hand geändert, fällt `zeiten` weg**
  (bleibt sie gleich, bleibt die Aufteilung). Der QR-Code trägt nur die Summe. Sicherung und Tresor tragen `zeiten` mit (unbekannte Felder bleiben).
- **Zahnrad**: Stoppuhr oder Wecker · Weckzeiten (Zubereitung 5–30, Kochen 10–120 Min) · Aussehen „Anzeige (Farben der App)“, Klar, Nacht, Küche ·
  Klingelton Alarm (sehr laut), Glocke, Gong, Kuckuck, Sanftes Piepen, in der APK dazu „Weckton des Handys“ · **Lautstärke-Regler** (Vorgabe 50 %,
  Verstärkung (vol/100)² · 0,9 wie im Entwurf, wirkt sofort, auch während es klingelt) · „Klingel testen“ / „Stopp“ · ein ehrlicher Satz, was im
  Hintergrund geht (Browser: nicht zuverlässig). Alles in `E.kochuhr` gemerkt.
- **Wecker**: ist die Zeit um, geht die große Uhr auf, blinkt rot (Schrift weiß, beide Phasen ≥ 4,5:1), klingelt jede Sekunde, bis „Aus“.
- **Unterwegs** (`#uhr-flieg`): läuft eine Uhr und steht sie nicht in der Zeile, schwebt die Pille über jeder Ansicht – unten links über Toast und
  unterer Leiste, am breiten Schirm neben der Seitenleiste –, ziehbar (Platz in `E.kochuhr.pos` als Anteil des Fensters), „In den Hintergrund“ /
  „Nach vorn“ (halb durchsichtig, 85 %). Bei 0 schwebt nichts.
- **Zeit**: gemerkt wird der Startzeitpunkt (`ab`), nicht gezählte Ticks – sie läuft über Ansichtswechsel, Neuladen und eine zugeklappte App weiter. Der
  Takt (250 ms) läuft nur, solange eine Uhr läuft, klingelt oder groß offen ist. Beim Start lädt das Modul nur, wenn schon eine Uhr läuft.
- **Laden bei Bedarf:** `neu/kochuhr.mjs` und `neu/kochuhr.css` laden erst beim ersten Tipp aufs Symbol. Auf dem Startweg liegen nur das Symbol und
  ein paar Zeilen (`app.mjs` +1,1 KB, `app.css` +0,2 KB, `symbole.mjs` +0,2 KB gepackt).
- **APK** (`paket/android/KochuhrPlugin.java.vorlage`, `nachbessern.mjs` Schritt 13): `klingel` spielt in Schleife auf dem **Wecker-Kanal** (USAGE_ALARM):
  die eigenen Töne als WAV, die die Seite mit `OfflineAudioContext` rechnet (`tonWav`), „Weckton des Handys“ aus `RingtoneManager.TYPE_ALARM`;
  `lautstaerke` sofort; `wach` = FLAG_KEEP_SCREEN_ON, solange eine Uhr läuft; `planen`/`absagen`: geht die App in den Hintergrund, bekommt Android die
  Endzeit (AlarmManager, genau nur mit erlaubten genauen Weckern, sonst ungefähr), dann eine Meldung mit Weckton, der wiederholt, bis sie angetippt wird
  (FLAG_INSISTENT). Im Hintergrund klingelt nur die Meldung, vorn wieder die App. Manifest: POST_NOTIFICATIONS, SCHEDULE_EXACT_ALARM, Empfänger
  `KochuhrPlugin$Wecker` (nicht exportiert). Ab Android 13 fragt es beim ersten Planen nach der Erlaubnis für Meldungen.
- **Windows**: beim Klingeln `app://paket/_vorn` → Fenster nach vorn, blinkt in der Taskleiste; `backgroundThrottling: false`, damit der Wecker auch
  verkleinert zählt. Weiter keine Brücke. **Browser**: Wake Lock, im Hintergrund unzuverlässig (steht im Zahnrad).
- Der Schritt-Wecker der Kochansicht (`k-timer`, `wecker`) ist unverändert.
- Proben: `tests/smoke_neu_kochuhr.mjs` (6 Teile, `NUR=…`, `GROESSEN=360x740,…`; Ton, APK-Brücke gestellt; Handy hoch und quer, 300/568 px, Tablet,
  breit; Schrift ×1,3 nachgestellt) · `tests/gegenprobe_kochuhr.mjs` (Wegwerf-Kopie je Fall, `NUR_ANKER=1`, `NUR_FALL=…`, `PARALLEL=…`) ·
  `test/paket-android-kochuhr.test.js` (ohne Schritt 13 rot) · `test/paket-windows-dateien.test.js` (+1, `/_vorn`).
- Gemessen 22.12.2026: `smoke_neu_kochuhr` **301 grün · 0 ROT** (auf main 2 grün · 18 ROT, jeder Teil bricht ab: es gibt keine Uhr) · Gegenprobe
  **47 gefangen · 0 durchgerutscht · 0 aus falschem Grund · 0 tote Anker**, Rückgabewerte direkt gelesen · `npm test` 612 · 0 (zwei neu, auf main rot).
  ⚠ Der erste volle Gegenprobe-Lauf meldete **41 gefangen · 5 durchgerutscht · 1 aus falschem Grund** – alle im Prüfwerkzeug: „bei 0 schon die Pille“
  prüfte Teil 1 nur vor dem Laden des Moduls (jetzt Teil 2) · „quer nebeneinander“ war bei 740 px auch ohne die Regel wahr (jetzt 568×320) · die
  Kürzel-Stufe deckte die engste Stufe zu (jetzt: bei 300 px steht das Kürzel) · „im Hintergrund klingelt nur Android“ machte die Seite vor dem
  Klingeln wieder sichtbar · der Klingel-Kontrast lief nach der letzten (dunklen) Farbe der App · die Neuladen-Sabotage traf auch das laufende Messen.
  Nachbarn: optik 61, navi 59, leiste_scroll 21, menue 27, erste 20 grün; `smoke_neu` 187 · 1 („Vorschaubilder“, wackelt wie auf main), `smoke_neu_bedienung`
  134 · 3 (dieselben 3 wie auf main). Gemessen am Handy (360 px): Ziffern der großen Uhr ≥ 90 px hoch (Probe); die Knopfgruppe bleibt ohne Schrift-Zoom ab 280 px, mit ×1,3 ab 300 px zweizeilig.
- Lighthouse (lokal, python http.server, Handy-Profil, je 5 Läufe abwechselnd, Median): main 68 · FCP 3,30 s · LCP 10,06 s (9,91–10,06) · TBT 50 ms →
  68 · 3,30 s · 10,07 s (9,99–10,14) · 53 ms. Gleichauf innerhalb der Streuung.
- ⚠ **Benannte Grenzen:** am Gerät, unter Windows und mit echtem Ton nicht gemessen, **Gradle nicht gelaufen** (Plugin nicht kompiliert) · die eigenen
  Töne in der APK sind ein Takt WAV in Schleife, gerechnet in der WebView · im Browser klingelt es im Hintergrund nicht zuverlässig (steht im Zahnrad),
  nach einem Neuladen klingelt der Browser erst nach der ersten Berührung (Autoplay-Sperre; Blinken und Vibration kommen) · Androids Zurück-Taste schließt
  die große Uhr nicht (Esc am Rechner schon) · die Meldung im Hintergrund ist ungenau, wenn Android keine genauen Wecker erlaubt · Schriftgröße nur
  nachgestellt · unter 300 px (mit Schrift ×1,3) bzw. 280 px kann die Knopfgruppe dreizeilig werden · eine Uhr für alle Rezepte (sie gehört dem Rezept,
  an dem sie gestartet wurde) · „Zubereitung“ heißt in Chinesisch 做法 (wie im Rezept), das Kürzel „准备“ · Mixarium nicht nachgezogen (nicht gewünscht).

## ⏲ Schritt-Wecker der Kochansicht über die Kochuhr (Klaus 22.12.2026: „Ja, Schritt-Wecker umstellen.“, PWA 0.41.1, Kern unverändert)

Befund vorher (`neu/app.mjs`, `k-timer`/`wecker`): er zählte Ticks (`setInterval`, `K.rest--`) – in gedrosselten Tabs oder bei dunklem Bildschirm ging er
nach, ein Neuladen oder das Verlassen der Kochansicht verlor ihn; `piep()` legte je Aufruf einen neuen AudioContext an, schluckte Fehler und piepte einmal 0,6 s.
- **Endzeitpunkt** in `E.schrittUhr = { ende, min, uid, i, klingelt }` (Einstellungen dieses Geräts). Die Restzeit wird aus `ende − Date.now()` gerechnet;
  sie überlebt Neuladen und Schlaf, und `visibilitychange` meldet eine abgelaufene Zeit **sofort**. Nach einem Neuladen öffnet „Kochen“ beim Schritt des
  Weckers. Verlassen der Kochansicht, Schrittwechsel und ein zweiter Tipp halten ihn an wie bisher; ein Neuladen (Start ohne Kochansicht) nicht (`K.warKochen`).
- **Klingel der Kochuhr** (`neu/kochuhr.mjs`, Teil „Schritt-Wecker“, `schritt()`): dieselben Töne, derselbe Lautstärkeregler, Wiederholung bis „Aus“; in der
  APK das Plugin „Kochuhr“ (Wecker-Kanal, Bildschirm wach, Meldung im Hintergrund). `piep()` ist weg. „Aus“: der Knopf am Schritt (heißt beim Klingeln
  „Aus“, blinkt rot), der Toast, und außerhalb der Kochansicht ein bleibendes `#schritt-aus` unten. Die Klingel hört nur auf, wenn sonst nichts klingelt.
  Das Modul lädt beim ersten Tipp auf den Wecker oder beim Start, wenn einer läuft; der Startweg wächst gepackt um 0,3 KB (`app.mjs`).
- ⚠ **Android hat EINEN Platz für die Meldung** (Plugin unverändert): laufen Kochuhr-Wecker und Schritt-Wecker zugleich, bekommt Android die **frühere**
  Endzeit; die spätere meldet sich erst, wenn die App wieder vorn ist.
- Proben: `tests/smoke_neu_schritt_wecker.mjs` **33 grün · 0 ROT** (gestellte Uhr: `Date.now` um 5 min vor, übersteht das Neuladen; Ton und APK gestellt;
  auf main **10 grün · 20 ROT**: „9:59“ statt ~5:00, nichts gemerkt, 0 Oszillatoren, keine Plugin-Aufrufe) · Gegenprobe `tests/gegenprobe_schritt_wecker.mjs`
  (`NUR_ANKER=1`, `NUR_FALL=…`) **18 gefangen · 0 · 0 · 0** – der erste Lauf meldete **17 · 0 · 1**: „eigener Piep statt gemeinsamer Klingel“ deckt im
  Teil-1-Lauf der Rückkehr-Riegel der Kochuhr (`visibilitychange` → `klingel(true)`) im selben Ereignis; der Fall misst jetzt die Lautstärke des zweiten Laufs
  (benannte Grenze: die zwei Riegel decken einander). `smoke_neu_kochuhr` 301 grün (eine Zusicherung benannt nachgezogen: der Knopf trägt beim Klingeln
  `klingelt`), in `gegenprobe_kochuhr` vier Anker nachgezogen, danach **47 gefangen · 0 · 0 · 0** – ⚠ der erste Lauf meldete **46 · 1 durchgerutscht**
  („Windows: Fenster kommt nicht nach vorn“): meine zweite `/_vorn`-Zeile erfüllte die Quelltext-Zusicherung mit; sie ist jetzt anders geschrieben.
  `npm test` **613 · 0**. Lighthouse (Handy-Profil, je 5 Läufe abwechselnd, Median, python http.server): main 68 · FCP 3,30 s · LCP 10,07 s · TBT 43 ms →
  68 · 3,34 s · 10,07 s · 33 ms, gleichauf.
- ⚠ **Benannte Grenzen:** am Gerät nicht gemessen, Gradle nicht nötig (Plugin unverändert) · im Browser klingelt es im Hintergrund nicht zuverlässig (wie die
  Kochuhr) · ein Schritt-Wecker je Gerät (er gehört dem Rezept und Schritt, an dem er gestartet wurde).

## 📐 Kochuhr in jeder Fenstergröße · Rahmen wie die Personen · Doppeltipp (Gerätefunde Klaus 22.12.2026, Tab S6, 0.41.0; PWA 0.41.1)

Drei Fotos: geteilter Bildschirm → die schwebende Uhr als riesiges Oval (~360×470), „In den Hintergrund“ ebenso · Tablet quer nach Minimieren → große Pille
allein in Zeile 2 · Vollbild → richtig („03:38 Zub.“ neben „2 Pers.“, so hoch wie sie). Dazu: *„Vom Rahmen sieht sie größer aus als die anderen“* und
*„Doppelklick auf die Uhr, dann kann ich umstellen zwischen Kochen und Zubereitung.“*
- **Oval, Ursache gemessen:** nach dem Ziehen setzte `platzieren` `top` und ließ `bottom` aus dem CSS stehen (`style.bottom = ''`) – der Kasten wurde
  zwischen beiden gestreckt, die Grid-Kinder mit (gemessen bis 406 px hoch). Jetzt `bottom:auto`, Pille fest 52 px hoch, „In den Hintergrund“ fest 32 px,
  Kasten höchstens 300 px breit. Nach jedem Größenwechsel, nach der Rückkehr und wenn der Kopf/die Seitenleiste die Größe ändert (ResizeObserver auf `#kopf`)
  wird neu ins Fenster geklemmt. Ohne vorheriges Ziehen war die schwebende Uhr in der ganzen Matrix schon auf main heil.
- **Pille im Rezept:** immer kompakt (`eng`, „Zub.“); `enger` (nur Ziffern), wenn sie sonst nicht in der Zeile der Personen steht oder es eine dritte Zeile
  würde. ⚠ **Ersetzt:** bis 0.41.0 griff `eng` erst ab drei Zeilen – eine Pille allein in Zeile 2 blieb groß. Passt sie wirklich nicht daneben (gemessen bei
  1000 px mit Seitenleiste und 412 px: 6 bzw. 16 px frei, die Pille braucht 90), bricht sie um, dann so hoch wie der Personen-Knopf. Eingepasst wird bei
  jedem Zeichnen, per ResizeObserver auf die Gruppe, nach `document.fonts.ready` und nach `visibilitychange`.
- **Rahmen und Ecken wie `.portion`** (1px `var(--line)`, 12px), laufend und ruhend; ob sie läuft, zeigen die Ziffernfarbe und ein Punkt am Symbol, nicht der
  Rahmen (vorher 2px grün, `999px`). Klingeln bleibt rot gerahmt.
- **Doppeltipp** aufs Uhr-Symbol der Pille (`.uhr-p-sym`, auch schwebend): Zubereitung ↔ Kochen; läuft eine Phase, hält sie an und die andere läuft; ruhend
  wird nur umgestellt. Ein Einzeltipp öffnet die große Uhr nach `DOPPEL` = 280 ms. Eigene Zeitmessung statt `dblclick`, `touch-action:manipulation` am
  Symbol. Kein sichtbarer Erklärtext (Handbuch), nur `title`/`aria-label` „Tipp: groß · Doppeltipp: Zubereitung/Kochen wechseln“.
- Probe `tests/smoke_neu_kochuhr_groessen.mjs` (Teil 1: 2000/1280/1000/510/412 px laufend und ruhend, Wechsel 2000 → 1000 → 2000, hidden/visible; Teil 2:
  Matrix 360…2000 × 600/900/1200 in Einkauf, Planer, Einstellungen, Ziehen und Klemmen, Leiste oben/unten, Hintergrund, Symbol und Ziffern; Teil 3: Doppeltipp
  mit Maus und CDP-Touch, im Rezept und schwebend; Teil 4 Standby) **409 grün · 0 ROT**, auf main **331 grün · 48 ROT** (Teil 2 dort abgebrochen: nach
  dem Ziehen lag der Knopf außerhalb des Fensters). Gegenprobe `tests/gegenprobe_kochuhr_groessen.mjs` (`NUR_ANKER=1`, `NUR_FALL=…`, Fälle dürfen `weitere`
  Anker tragen) **21 gefangen · 0 · 0 · 0**. ⚠ Die Läufe davor meldeten **10 · 4 durchgerutscht**, dann **18 · 3** – alle im Prüfwerkzeug: die Probe fragte
  nicht, ob die Pille kompakt ist; „höher als die Nachbarn“ maß gegen Nachbarn, die per `stretch` mitwachsen (jetzt gegen die Personen ohne Pille), und
  die Sabotage wurde von `.uhr-pille.eng` überstimmt; die Gruppe war mit 340 px noch breit genug (gemessen: erst 230 px bricht um); resize-Hörer und
  ResizeObserver auf `#kopf` decken einander beim Klemmen (beide zusammen sabotiert, benannte Grenze).
- ⚠ **Benannte Grenzen:** am Gerät nicht gemessen · ein Einzeltipp aufs Symbol öffnet die große Uhr 280 ms später als bisher · unter Last (parallele Gegenprobe) kam ein Playwright-`dblclick` einmal mit über 280 ms Abstand an und zählte als zwei Einzeltipps; allein grün · die Matrix misst das Ablageziel
  ohne den Rand des Android-Fensters selbst.

## 🌙 Kochuhr im Standby (Klaus 22.12.2026: „die Uhr soll laufen, auch wenn das Tablet oder Handy in Standby geht … Irgendwie muss es da eine Einstellung geben“, PWA 0.41.1)

- **Die Zeit lief schon in #602 im Standby weiter** (Rechnung aus dem Startzeitpunkt); eine eigene Probe dafür fehlte – jetzt: gestellte Uhr +10 min bei
  verborgener Seite → 10 min weniger Restzeit (auf main schon grün, wie erwartet).
- **APK** (`paket/android/KochuhrPlugin.java.vorlage`): genau geplant wird jetzt mit **`setAlarmClock`** (klingelt auch im Doze, Wecker-Symbol in der
  Statusleiste; ersetzt `setExactAndAllowWhileIdle`, `test/paket-android-kochuhr.test.js` benannt nachgezogen). Ohne Erlaubnis für genaue Wecker weiter
  `setAndAllowWhileIdle`. Neu: `rechte` → `{ genau, meldung, akku, vollbild }`, `genauErlauben` (`ACTION_REQUEST_SCHEDULE_EXACT_ALARM` für diese App),
  `akkuErlauben` (`ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS` – die Liste, **ohne** `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`, die Google Play nur Ausnahme-Apps
  gibt). Die Meldung kommt über dem Sperrbildschirm (`setFullScreenIntent`), wenn Android es erlaubt (ab 14 eigene Erlaubnis, `canUseFullScreenIntent`); sonst
  eine gewöhnliche Meldung mit Ton. Manifest: `USE_FULL_SCREEN_INTENT` (nachbessern.mjs Schritt 13). `USE_EXACT_ALARM` bewusst **nicht** (Play erlaubt es nur
  Wecker- und Kalender-Apps).
- **Zahnrad → „Standby“**: Schalter „Bildschirm anlassen, solange die Uhr läuft“ (`E.kochuhr.wachAn`, Vorgabe an; aus = das Gerät darf in den Standby, die Uhr
  läuft und weckt); in der APK der Zustand der Rechte (✓ / ✗ mit Knopf „Genaue Wecker erlauben“ bzw. „Im Hintergrund weiterlaufen lassen“, Meldungen), neu
  gefragt beim Öffnen und nach der Rückkehr aus den Systemeinstellungen; im Browser ehrlich: „Im Browser kann das Gerät im Standby den Ton verhindern; dafür
  die App installieren.“
- **Windows** (`paket/windows/haupt.cjs`): `app://paket/_wach?art=bildschirm|app|aus` mit `powerSaveBlocker` – solange eine Uhr läuft, kein Standby des PCs;
  mit dem Schalter bleibt auch der Bildschirm an (`prevent-display-sleep`), ohne nur der PC (`prevent-app-suspension`). Weiter keine Brücke.
- Proben: `test/paket-android-kochuhr.test.js` (+1, auf main 2 rot), `test/paket-windows-dateien.test.js` (+`/_wach`), `smoke_neu_kochuhr_groessen` Teil 4
  (11 grün; auf main 1 grün · 3 ROT).
- ⚠ **Benannte Grenzen:** am Gerät und unter Windows nicht gemessen, **Gradle nicht gelaufen** (Plugin geändert: `setAlarmClock`, `canUseFullScreenIntent`
  ab API 34) · ob Samsungs Akku-Verwaltung („Apps in den Ruhezustand“) die App trotz Ausnahme beendet, entscheidet das Gerät · ohne Erlaubnis für genaue
  Wecker kann Android den Wecker im Standby um Minuten verschieben (steht im Zahnrad) · im Browser kein verlässlicher Ton im Standby.

## 📖 Handbuch in Stichpunkten mit Einleitung und Suchfeld (Klaus 22.12.2026, PWA 0.42.0, Kern 0.55.0)

Klaus: *„in den Einstellungen Handbuch … ausreichend umfangreich, aber mit so wenig Text wie möglich. Nur stichpunktartige Texte, damit man weiß:
wenn man da draufklickt, passiert das. Und vorher eine Zusammenfassung in der Einleitung, was das Rezeptbuch alles kann.“*
- Weg: Einstellungen → Hilfe → **Handbuch**. Ganz oben **„Was das Rezeptbuch kann“** (11 Stichpunkte), darunter **21 Themen** zum Aufklappen mit
  124 Punkten im Muster „Tipp auf X → Y“, „Ziehen → Y“ (höchstens ein Satz, höchstens 140 Zeichen; längster 94). Neu gegenüber den 13 alten Themen:
  Kochuhr, Kochen-Ansicht, Bild am Rezept, „Quanto costa?“, Planer, Bibliothek und Tresor-Ordner, Drucken, Kreativbuch und Food-Zine, Spracheingabe,
  Seitenleiste, Ohne Netz und als App; „Am Rezept“, „Suchen“, „Einkauf“ (Läden als Spalten, Ziehen, Mitscrollen) und „Erste Schritte“ neu geschrieben.
- **Suchfeld** oben (`#hb-suche`): zeigt nur Punkte, in denen alle Wörter stehen (das Thema zählt mit), klappt ihre Themen auf; Groß/Klein und Akzente
  egal; nichts → „Nichts gefunden.“; leer → alles wie vorher, eingeklappt.
- Bauart: `neu/handbuch.mjs` gibt `{ titel, einleitung, themen: [[symbol, titel, [{ t, a }]]] }`; **`a` sind die data-a-Namen** der beschriebenen Knöpfe.
  `neu/zusatz.mjs` lädt es erst beim Öffnen (`import('./handbuch.mjs')`, bisher statisch beim Start).
- Alles aus dem Code auf main abgeleitet. Nach dem Rebase auf 0.41.1 dazu: Doppeltipp aufs Uhr-Symbol, Zahnrad → Standby, Rechte der Android-App,
  Schritt-Wecker übersteht das Neuladen, „Aus“ beim Klingeln (`schritt-aus`). Jetzt 21 Themen mit **128 Punkten**.
- Sprachen: Deutsch und Englisch im Code; es, fr, it, pt, ru, zh **maschinell übersetzt** (148 neue Schlüssel, die 53 alten Handbuch-Absätze raus;
  pt formell, ru „вы“, zh „您“, wie die Tabellen es verlangen).
- Proben (Stand vor Vorschau/Zeigen, die neuen Zahlen stehen darunter): `test/neu-handbuch.test.js` (7: Einleitung 8–12, nur Stichpunkte, ≤ 140 Zeichen und ein Satz, Muster „→“, **jede genannte Aktion gibt es als
  Handler im Code**, Klaus' Pflichtliste, DE/EN gleich gebaut, lädt erst beim Öffnen; auf main 0 · 7) · `tests/smoke_neu_handbuch.mjs` **17 grün · 0 ROT**
  (auf main 2 grün · 6 ROT, dann Absturz am fehlenden Suchfeld) · Gegenprobe `tests/gegenprobe_handbuch.mjs` (`NUR_ANKER=1`, `NUR_FALL=…`)
  **18 gefangen · 0 durchgerutscht · 0 aus falschem Grund · 0 tote Anker**, Rückgabewert direkt gelesen.
  Benannt nachgezogen: `smoke_neu_zusatz` (Stichpunkte statt Absätze), `smoke_neu_kreativbuch` Teil 8 (Thema „Kreativbuch und Food-Zine“),
  `gegenprobe_neu_kreativbuch` (zwei Anker; beide Fälle einzeln gefangen). `npm test` 619 · 0; Nachbarn: smoke_neu_zusatz 107, menue 27, erste 20,
  `smoke_neu` 187 · 1 („Vorschaubilder“, wackelt wie auf main). Tote Anker in `gegenprobe_neu_zusatz` (5) und `gegenprobe_neu_kreativbuch` (2) gibt es auf main genauso.
- Lighthouse (lokal, python http.server, Handy-Profil, je 5 Läufe abwechselnd, Median): main 68 · FCP 3,38 s · LCP 9,72 s (9,58–9,76) · TBT 39 ms →
  68 · 3,35 s · 9,60 s (9,57–9,71) · 41 ms. Gleichauf; der Startweg ist um handbuch.mjs leichter (gepackt 8,6 KB, jetzt erst beim Öffnen).
- ⚠ Eine CSS-Regel ist wieder raus (`.handbuch [hidden]{display:none}`): ohne sie verbirgt der Browser genauso, keine Probe konnte sie unterscheiden.
- ⚠ **Benannte Grenzen:** am Gerät nicht gemessen · die Probe prüft, dass jede genannte Aktion einen Handler hat, nicht, dass der Satz die Wirkung richtig
  beschreibt (das ist Lesearbeit, gegen den Code auf main gemacht) · Punkte ohne eigenen Knopf (Ziehen, Zahlen, „Öffnen mit“) tragen keinen Aktionsnamen ·
  Fassung 0.42.0 nach dem Rebase auf 0.41.1 gesetzt (sw.js, index.html, muttis.html, `FASSUNG` in app.mjs) · Briefkasten: Runde AT (Kern fürs Mixarium).

### 🖼 Vorschau je Punkt mit rot eingekreister Stelle, „Zeigen“ auf der echten Seite (Klaus 22.12.2026, Kern 0.55.0)

Klaus: *„Was kann man wo einstellen? Wenn es geht, die entsprechende Seite mit aufrufen. Wenn ich mit der Maus auf den Punkt gehe, sehe ich als Vorschau
ein Bild davon, und die Stelle ist rot eingekreist … kleine Vorschaubilder, sodass ich nur mit der Maus raufgehen muss.“*
- **51 Punkte** tragen `.zeig(weg, wahl, bild)`: daneben 🖼 und „Zeigen“. **Vorschau** (320 px breit, 480 × 300 Bild) bei Maus-Hover, bei Fokus mit der
  Tastatur (nur `:focus-visible`: ein Fingertipp setzt auch den Fokus, der Klick danach hätte sie sofort wieder zugemacht – gemessen) und am Touch über
  einen Tipp aufs 🖼 (noch einer schließt). Sie hängt am `body` (ein `transform` im Fenster würde `position:fixed` verschieben) und wandert beim Rollen mit.
- **Zeigen**: Fenster zu, Weg gehen (`hbWeg` in `neu/zusatz.mjs`: start, rezept, werkzeuge, kochen, uhr, uhr-einst, neu, einkauf, plan, baum, kreativ,
  `werkstatt:<gruppe>`), auf **genau ein sichtbares, obenauf liegendes** Element warten (`warteAuf`), roter Ring (`zeigeRing`, pulsierend, ohne Puls bei
  weniger Bewegung, nach 4 s oder beim nächsten Tipp weg). Kochansicht: notfalls Schritt für Schritt weiter (der Schritt-Wecker hängt an einem Schritt).
  Handy/Teilansicht: nichts gefunden → fliegende Leiste auf, noch einmal suchen. Sonst „Diese Stelle ist hier gerade nicht zu sehen.“ (z. B. ohne Rezepte).
- **Bauart im Kern** `kern/oberflaeche/handbuch.mjs` (mit der Mixarium-Handbuch-Sitzung abgestimmt): `punkt`, `handbuchHtml(h, { sprache, ic, esc })`,
  `handbuchBinden`, `punktVon`, `sichtbar`, `warteAuf`, `zeigeRing`, `HANDBUCH_CSS`, `handbuchStil`. ⚠ `sprache` statt `L`: der Kern übersetzt über
  `text()` und seine Tabellen (6 Schlüssel in `kern/sprachen/*.mjs`). Die Handbuch-Regeln aus `app.css` sind in `HANDBUCH_CSS` umgezogen.
  ⚠ `.handbuch [hidden]{display:none}` ist jetzt nötig (gegengeprüft): `li[data-hb]` hat `display:flex`, und das schlägt das `hidden` des Browsers.
- **Bilder werden erzeugt, nicht gemalt:** `node tools/handbuch-bilder.mjs` startet die App mit den Startrezepten (1280 × 800), öffnet das echte Handbuch,
  klickt je Punkt „Zeigen“ und nimmt die Seite mit dem Ring auf; Ausschnitt mindestens 480 × 300 um den Ring (große Ziele größer, dann verkleinert), webp
  über Canvas, höchstens 25 KB → `neu/handbuch-bilder/<bild>.webp`. **51 Bilder, 569 KB zusammen.** Ändert sich die App: neu erzeugen.
  `--pruefen` ist die **Wache gegen veraltete Punkte** (Seite geht auf, Selektor trifft genau ein sichtbares Element, Ring liegt darum) und läuft in
  `smoke_neu_handbuch` Teil 7 mit. Nach dem Rebase neu erzeugt (die Uhr-Pille hat sich mit 0.41.1 geändert).
- **Gewicht:** Handbuch, Kern-Modul und Bilder laden erst beim Öffnen bzw. erst, wenn eine Vorschau aufgeht (gemessen: beim Öffnen kein Bild, beim Überfahren
  genau eins). Die Bilder stehen **nicht** im Vorrat des Service Workers – er legt nur Dateien seines Vorrats ab, also auch nach dem Ansehen nicht: ohne Netz
  bleibt die Vorschau leer, „Zeigen“ geht trotzdem.
- Proben: `test/neu-handbuch.test.js` **9** (neu: ≥ 25 Punkte mit Stelle, Weg bekannt, Bild da und ≤ 25 KB, kein Bild ohne Punkt, nicht im SW-Vorrat) ·
  `tests/smoke_neu_handbuch.mjs` **28 grün · 0 ROT** (Teile 5–7: Maus, Tastatur, Zeigen am Rechner, Finger und Zeigen am Handy, alle 50 Stellen) ·
  Gegenprobe `tests/gegenprobe_handbuch.mjs` (jetzt `PARALLEL=…`, Fälle dürfen `weitere` Anker tragen) **31 Fälle: 31 gefangen · 0 · 0 · 0** – der letzte
  volle Lauf meldete **30 · 2 durchgerutscht**: „Fokus nur mit `:focus-visible`“ und „ein Klick aufs 🖼 schließt erst eine Vorschau, die älter als 400 ms
  ist“ decken einander (benannte Grenze); beide sind jetzt EIN Fall, der beides sabotiert, einzeln nachgefahren: gefangen · `npm test` **622 · 0** · Kern-Sprachtabellen vollständig.
- Lighthouse (wie oben, je 5 Läufe abwechselnd, Median, gegen main mit 0.41.1): main 68 · FCP 3,37 s · LCP 9,59 s (9,58–9,75) · TBT 47 ms → 68 · 3,36 s ·
  9,57 s (9,48–9,60) · 36 ms.
- ⚠ **Die 400-ms-Sperre:** am Handy öffnete ein Tipp die Vorschau gelegentlich schon vor seinem Klick (Fokus/Zeiger), der Klick schaltete sie gleich wieder
  zu (gemessen in der Probe: „Tipp aufs 🖼 zeigt die Vorschau — offen:false“). Ein Klick schließt jetzt nur eine Vorschau, die älter als 400 ms ist; die Probe
  tippt deshalb zum Schließen nach 450 ms. Dieselbe Falle hatte die Mixarium-Sitzung gemeldet.
- ⚠ **Der Lauf davor meldete 31 gefangen · 1 durchgerutscht** („verborgenes bleibt sichtbar“): die Probe las `li.hidden` statt der Sichtbarkeit – und
  `getClientRects` meldet auch Punkte in zugeklappten `details`; gemessen wird jetzt mit `checkVisibility()`. Der Fall selbst ist danach **trotzdem** grün
  geblieben: `app.css` Zeile 16 (`[hidden]{display:none!important}`) deckt die Kern-Regel. Fall gestrichen, **benannte Grenze**; die Regel bleibt für das Mixarium.
- ⚠ Eine erste volle Gegenprobe ist **verworfen**: ich habe während des Laufs den Kern umgestellt (`sprache` statt `L`), und sie kopiert den Baum je Fall.
- ⚠ **Benannte Grenzen:** am Gerät nicht gemessen · die Bilder zeigen die Breitansicht (1280 px); am Handy sieht die Stelle anders aus, „Zeigen“ findet sie
  dort trotzdem · 74 Punkte ohne Stelle (Ziehen, Zahlen, Meldungen, Knöpfe, die erst in einem Zustand erscheinen wie die Ziffern der Uhr oder „Aus“) ·
  Punkte in Fenstern hinter einem Knopf (Mehr, Kochuhr-Zahnrad) zeigen den Knopf davor bzw. öffnen das Blatt · „Zeigen“ hängt von Startrezepten bzw. einem
  vorhandenen Rezept ab · die Wache prüft bei 1280 px, nicht am Handy.

## 🎙 Mikrofon bleibt nach „Stopp“ nicht an (Fund der Workflow-Hauptsitzung 22.12.2026, PWA 0.42.1, Kern 0.55.1)

Diktat „Auf dem Gerät“ (Whisper): wer „Stopp“ tippte, bevor `getUserMedia` fertig war (Erlaubnis-Abfrage von Android, Sprachwechsel), bekam das Mikrofon
danach trotzdem geöffnet, und es schloss nie; die Aufnahme-Zusage hing. **Ursache** in `aufnehmen` (`kern/oberflaeche/spracherkennung.mjs`): `ende()` prüfte
`onaudioprocess === null` – vor dem Start ist das immer null, also tat ein früher Stopp nichts. Vorbild der Behebung: Workflow-PDF-Pro `a026375`.
- Ein früher Stopp beendet sofort (`Promise.race` mit einem Abbruch) mit `{ abgebrochen: true, audio: leer }`; ein danach aufgehendes Mikrofon wird beim
  Eintreffen geschlossen (`getTracks().forEach(t => t.stop())`). Eigener Merker `beendet` statt `onaudioprocess`. **Nur eine Aufnahme zugleich:** ein neues
  `aufnehmen` stoppt das alte. Neu `beiOffen()`.
- `geraetErkennung`: Phase `'startet'` bis zum Mikrofon (App: „Mikrofon startet …“), dann `'hoert'`; nach einem frühen Stopp nur `onend`, kein Fehler, nichts
  an Whisper; ein zweiter `start()` stoppt die eigene alte Aufnahme. Testfeld: „Mikrofon startet …“ mit bedienbarem „Fertig“, ein abgebrochenes Ergebnis geht
  nicht an die Stufen. Google und die Spracheingabe des Geräts öffnen kein `getUserMedia` (geprüft: einzige Stelle ist `aufnehmen`).
- Proben: `tests/smoke_mikrofon_stopp.mjs` (gestelltes `getUserMedia`, 1,5 s; aufnehmen, geraetErkennung, diktat) **33 grün · 0 ROT**, auf main
  **14 grün · 19 ROT** · Gegenprobe `tests/gegenprobe_mikrofon_stopp.mjs` (`NUR_ANKER=1`, `NUR_FALL=…`) **9 gefangen · 0 · 0 · 0** – ⚠ der erste Lauf meldete
  6 · 0 · 1: der Wächter „beiOffen kommt erst mit dem Mikrofon“ las den letzten statt den ersten Aufruf (Prüfwerkzeug). `npm test` 622 · 0; Nachbarn grün:
  `smoke_neu_sprache_geraet` 28, `smoke_neu_spracherkennung` 15; `smoke_neu_modellablage` übersprungen (`TRANSFORMERS_NPM`, `WHISPER_KLEIN` fehlen).
- **Nachtrag (Fund von Private Brain über die Hauptsitzungen):** scheitert der Aufbau NACH dem Öffnen (AudioContext, Quelle, ScriptProcessor oder
  Verbinden wirft), schliesst `aufnehmen` das Mikrofon und meldet den Fehler; `geraetErkennung` meldet ihn und endet. Probe Teil 6 (11 grün, auf main
  4 ROT). Die zwei übrigen Funde (Stopp während `mikrofone()`, Stopp bei fest gewähltem Mikrofon per `deviceId`) gibt es hier nicht: diese App hat
  keine Mikrofonwahl (gesucht: `mikrofone`, `deviceId`, `enumerateDevices` – null Treffer in `kern/`, `neu/`, `paket/`).
- ⚠ **Benannte Grenzen:** am Gerät nicht gemessen · das Testfeld (UI) ist nicht geprobt (braucht eine geladene Whisper-Stufe) · die zwei Riegel gegen einen
  zweiten Strom (in `aufnehmen` und in `start()`) decken einander und haben einen gemeinsamen Gegenprobe-Fall · Mixarium nicht nachgezogen (Briefkasten Runde AU).

## 🔎 Bedeutungssuche auch neben Worttreffern (Auftrag R7, Klaus 25.12.2026, PWA 0.43.0, Kern 0.56.0)

Klaus (Fund der Workflow-Hauptsitzung): *„bricht ja die Bedeutungssuche ab, weil sie schon etwas gefunden hat. Also würde sie nie die Bedeutungssuche
anspringen.“* **Ersetzt** ist die Regel vom 24.11. („nach Bedeutung nur, wenn die Wortsuche nichts findet“): ein ungefährer Worttreffer verhinderte sie ganz.
- Worttreffer stehen sofort da (`#wort-treffer`). Danach läuft die Bedeutungssuche, aber nur wenn die Sinn-Suche an ist **und** das Modell schon geladen
  ist (`sem.korpus`). Mit Worttreffern und ohne Modell: kein Laden, kein „Modell lädt …“, keine Meldung (Riegel in `semPlanen` und `semLauf`). Ohne
  Worttreffer wie bisher, dort darf das Laden starten.
- Die Bedeutungstreffer stehen darunter unter **„Passt auch nach Bedeutung“**. Kern `sucheBedeutungStufen(…, { ohne })`: die Worttreffer fallen aus beiden
  Stufen heraus; die Schwelle misst weiter am besten Treffer **überhaupt**; „Weniger passend“ wird bis 12 aufgefüllt. `sinnTreffer` filtert zusätzlich.
- **Nichts springt:** mit Worttreffern wird nur `#sinn-teil` (Statuszeile und Bedeutung) neu gezeichnet; die Worttreffer bleiben dieselben Elemente.
- Statuszeile „3 nach Wort · 2 nach Bedeutung · 10 weniger passend“ bzw. „… · nach Bedeutung nichts dazu“; die vier neuen Texte in es, fr, it, pt, ru, zh
  **maschinell übersetzt**.
- Neu gemessen mit dem echten Modell (`tools/sinn-messen.mjs`, jetzt `FRAGEN=a,b`): „mango“ (dazu Bora Bora 0,8167, Tropical Creamwave 0,8152) und
  „fleisch“ (11 nach Wort; dazu Bärlauchsuppe 0,8216, Bandnudeln mit Lachs 0,8172). Von 34 gemessenen Fragen kam nur bei salat, fleisch und mango oben
  etwas zu den Worttreffern dazu; sonst lag alles über der Schwelle schon unter den Worttreffern.
- Proben: `test/kern-bedeutung-schwelle.test.js` (+2) · `tests/smoke_neu_sinn_wort.mjs` **22 grün · 0 ROT** (auf main 2 grün · 9 ROT, dann Absturz) ·
  Gegenprobe `tests/gegenprobe_sinn_wort.mjs` **10 gefangen · 0 · 0 · 0** (benannte Grenzen: Kern- und App-Filter oben decken einander, ebenso die Riegel in
  `semPlanen`/`semLauf`; je ein gemeinsamer Fall). `npm test` 624 · 0; `smoke_neu_sinn_vollbild` 31, `smoke_neu` 188; `gegenprobe_sinn_vollbild` 25 · 0 · 0 · 0
  (ein Anker nachgezogen). Lighthouse (Handy, je 5 abwechselnd, Median): main 68 · FCP 3,303 s · LCP 10,068 s · TBT 52 ms → 68 · 3,302 s · 10,059 s · 45 ms.
- ⚠ **Benannte Grenzen:** am Gerät nicht gemessen · das echte Modell lief nur in Node · Kern 0.56.0 (Option `ohne`) · mit geladenem Modell läuft jetzt bei jeder Wortsuche eine Bedeutungssuche mit (350 ms nach dem Tippen; am Tablet nicht gemessen).
- Veröffentlicht 26.12.2026 nach Klaus' Ja („Ja, du kannst beide herausgeben“); Mixarium zieht Kern 0.56.0 nach (10.0.88).

## 🔎 Sinn-Suche liest sichtbar und verlässlich (Auftrag R8, Klaus 26.12.2026, PWA 0.44.0, Kern 0.57.0)

Klaus (Rezeptbuch-APK 0.43.0): schaltet er die Sinn-Suche ein, sieht er im Mixarium und in der Rezeptbuch-PWA das Lesen („x von y“), in der
Rezeptbuch-APK nicht; neue Rezepte findet er dort nur nach Wort. Erwartung: ist die Sinn-Suche an, wird der Inhalt einmal gelesen, danach sind auch neue
Rezepte nach Sinn zu finden.
- **Befund:** `korpus()` (`kern/suche/bedeutung.mjs`) hatte beim Fehlschlag von `einbetten` ein `catch { continue; }` – das Rezept fiel still heraus,
  ohne Fortschritt (der kam nur bei Erfolg), und mit leerem Korpus stand trotzdem „Sinn-Suche bereit“ da. Auf main mit gestelltem Modul 03 nachgestellt:
  genau Klaus' Bild. ⚠ **Die Ursache in seiner APK ist nicht belegt** (Vermutung der Hauptsitzung: das Modell aus dem Ordner „KI-Modelle“ startet,
  aber das Einbetten wirft). Das hier ist die Absicherung, nicht der Nachweis.
- **Ersetzt:** das stille `continue` (jetzt gezählt: `fehler`, `fehlerText`, `gesamt` am Array, nicht aufzählbar; Fortschritt auch beim Scheitern,
  `fortschritt(i, n, { fehler })`); „Sinn-Suche bereit“ nach einem leeren Korpus; die Regel „gelesen wird nur beim Einschalten und bei einer Suche“;
  `SR.bedeutungBereit` und `init` bei JEDER Suche (jetzt einmal je Ladung, `isReady`; die Prüfsumme der 118-MB-Datei lief sonst jedes Mal).
- **Einige gescheitert:** „n von m Rezepten konnten nicht gelesen werden (Grund)“ mit „Erneut versuchen“, die übrigen sind suchbar; ohne Signatur,
  also versucht die nächste Suche die fehlenden noch einmal. **Alle gescheitert:** Fehler (`f.lesen`), kein „bereit“, Statuszeile und Meldung mit Zahl.
- **Selbstheilung:** kam das Modell aus dem Ordner (`SBKIM_MODEL_ROOT`, Modul 03 nicht schon selbst auf Hugging Face zurückgefallen), wird EINMAL ohne
  den Ordner frisch geladen (`frischLaden`, aus dem Netz wie in der PWA), die App sagt es, der Ordner wird nicht gelöscht (`sem.geheilt`,
  `sem.ohneOrdner`, je Sitzung). Beim Lesen nach dem Start geschieht das nie von selbst: dann „„Erneut versuchen“ lädt es neu aus dem Netz“.
- **Lesen beim Start:** Sinn-Suche an UND Modell sicher auf dem Gerät → 2,5 s nach dem Start im Leerlauf lesen, Ladebalken „Sinn-Suche liest: x von y
  Rezepten“, danach „Sinn-Suche bereit · n Rezepte gelesen“. „Auf dem Gerät“ = Ablage gewählt und das Modell liegt dort (Kern `liegtDa`: Namen und
  Größen, ohne Prüfsumme) ODER die vier Dateien liegen im Cache Storage „transformers-cache“ unter ihrer Adresse bei Hugging Face (Kern
  `modellImCache`, ohne Abruf, ohne einen leeren Cache anzulegen). Sonst liest die App beim Start nicht.
- **Bauart:** Lesen, Selbstheilung und Lesen beim Start stehen in `neu/sinn-lesen.mjs` und laden erst, wenn die Sinn-Suche gebraucht wird
  (Einschalten, Suche, Start mit eingeschalteter Sinn-Suche); `neu/app.mjs` ist dadurch kleiner als auf main. Im Vorrat des Service Workers.
- **Proben:** `tests/smoke_neu_sinn_lesen.mjs` (5 Teile, Modul 03/04 gestellt, `NUR=1…5`) **31 grün · 0 ROT**; auf main Teil 1 0 grün · 7 ROT (Absturz
  am fehlenden „Erneut versuchen“; die Meldung war „Sinn-Suche bereit“), Teil 2 0 · 7, Teil 3 2 · 3, Teil 5 3 · 1, Teil 4 grün (dort geschieht nichts).
  `test/kern-sinn-lesen.test.js` 6 · Gegenprobe `tests/gegenprobe_sinn_lesen.mjs` (`NUR_ANKER=1`, `NUR_FALL=…`) **22 gefangen · 0 durchgerutscht · 0 aus
  falschem Grund · 0 tote Anker**. ⚠ Der erste volle Lauf meldete **19 · 1 · 1**, beide im Prüfwerkzeug: die Statuszeile wurde gemessen, bevor die Suche
  neu gelesen hatte (der alte Text stand noch da), und „alle gescheitert: trotzdem bereit“ hält auch der Teil-Riegel („42 von 42“), die rote Zeile trug
  die Zahl. Eine Regel ist raus: `gemerkt.delete` beim Fehlschlag – ein geänderter Text wird ohnehin neu versucht. `npm test` 630 · 0; Nachbarn grün:
  `smoke_neu` 188, `smoke_neu_sinn_wort` 22, `smoke_neu_sinn_vollbild` 31.
- **Lighthouse** (lokal, python http.server, Handy-Profil, je 5 Läufe abwechselnd, Median, zwei Runden): FCP 3,35/3,35 s und 3,30/3,30 s, LCP
  9,96 → 10,07 s und 10,07 → 10,15 s. ⚠ LCP lag beide Male etwa 0,1 s höher; die Kontrolle **main gegen main** auf zwei Servern ergab 9,98 gegen 10,08 s –
  derselbe Abstand, also Streuung. Startweg roh +1,5 KB (bedeutung.mjs +1,8, modellablage.mjs +0,5, spracherkennung.mjs +0,4, app.mjs −1,1).
  Eine erste Fassung mit allem in `app.mjs` (roh +9,6 KB) lag bei FCP 3,31 → 3,45 s; darum das eigene Modul.
- ⚠ **Benannte Grenzen:** am Gerät nichts gemessen; die Ursache in Klaus' APK nicht belegt · die Bibliothek transformers.js (jsDelivr) liegt nicht im
  Vorrat des Service Workers; beim Lesen nach dem Start kann sie also aus dem Netz kommen (das Modell nicht) · `modellImCache` kennt nur die Adresse
  „main“ bei Hugging Face (wie Modul 03 lädt); liegt das Modell anders im Cache, liest die App beim Start nicht · die Selbstheilung gilt je Sitzung: nach
  einem Neustart wird der Ordner wieder versucht und scheitert wieder sichtbar · die Rezeptbuch-Probe stellt `SBKIM_MODEL_ROOT` vor dem Start, nicht über
  die echte Ablage (`SR.bedeutungBereit` braucht die APK).

### Nachtrag R8 (Klaus 26.12.2026, Fotos vom Tab S6): „nur an“, „sucht nach Bedeutung …“ bleibt stehen, „Weniger passend“ zu weit

- **Befund, auf main nachgestellt** (gestelltes Modul 03: Einbetten der Rezepte wirft, Einbetten der Frage antwortet nie):
  - Einschalten ergab „Sinn-Suche bereit“ ohne Ladebalken, weil das Scheitern schneller ist als dessen 250 ms.
  - Aus und An ohne Neuladen las nicht neu; wieder kam sofort „bereit“.
  - Bei einer Suche blieb „sucht nach Bedeutung …“ stehen. Ein leerer Index `[]` ist in JS wahr. Die Rangfolge holte danach einen Fragevektor, ohne Frist.
  - **Der Code ist in beiden Apps gleich; anders war der Zustand der laufenden App.** Warum das Einbetten im Rezeptbuch scheitert und im Mixarium nicht, ist nicht belegt.
- **Leerer Index nie „bereit“:** Statt nur zu prüfen, ob ein Index da ist, wird jetzt `sem.korpus?.length` geprüft, in `semPlanen`, `semLauf` und beim Lesen nach dem Start. Der Kern sucht bei leerem Korpus nicht und holt keinen Fragevektor.
- **Meldung immer mit Zahl:** „Sinn-Suche bereit · n Rezepte gelesen“, auch beim Einschalten. „Sinn-Suche bereit“ ohne Zahl gibt es nicht mehr. Der Fortschritt kommt auch für Rezepte, deren Vektor schon gemerkt ist.
- **Jede Suche endet:** `semMitFrist` gibt nach `SEM_SUCHFRIST` = 30 s die Meldung „Die Suche nach Bedeutung kam nicht zum Ende. Die Wortsuche läuft weiter.“ mit „Erneut versuchen“.
- **„passt zu …“:** Der Hinweis auf „KI prüft“ steht auch dann, wenn es keine Treffer nach Bedeutung gibt (`#sinn-passt` in `sinnTeil`).
- **„Weniger passend“ bei Worttreffern** (Klaus, Mixarium: „9 weitere Getränke, die nicht in den näheren Umkreis kommen“):
  - nur Einträge ab `SINN_BODEN` = 0,80, höchstens `SINN_WENIGER_WORT` = 5;
  - liegt keiner darüber, entfällt der eingeklappte Teil;
  - ohne Worttreffer bleibt es bei bis zu 12, auch unter 0,80 (Klaus 22.12.);
  - **Ersetzt** ist „bis 12 aufgefüllt“; `smoke_neu_sinn_wort` und der Kern-Test sind benannt nachgezogen.
- **Folge, gemessen** mit dem echten Modell an den 13 Getränken des Mixariums:
  - Oben und unten stand schon streng nach Kosinus.
  - Die Worttreffer stehen in der Folge des Bestands, etwa bei „ananas“: 0,8413 · 0,833 · 0,816 · 0,8376.
  - An der Folge der Worttreffer ist nichts geändert. Die Frage liegt bei der Hauptsitzung bzw. Klaus.
  - „Weniger passend“ bei Worttreffern, vorher → jetzt: mango 9 → 2, ananas 8 → 2, heiß 11 → 4, zitrone 8 → 0, minze 12 → 1.
- ⚠ **Nicht gebaut:** „Aus und An verwerfen den Index“. Die Probe konnte ihn von seinem Fehlen nicht unterscheiden; der erste Gegenprobe-Lauf meldete den Fall als durchgerutscht.
  - Ein gescheiterter Index bleibt ohnehin nie stehen: Er wird verworfen und Modul 03 frisch geladen.
  - Ein unvollständiger Index hat keine Signatur, ein geänderter Inhalt ändert die Signatur.
  - Teil 6 der Probe misst genau den Weg „erst gescheitert, dann Aus und An“.
- **Proben:**
  - `smoke_neu_sinn_lesen`: **43 grün · 0 ROT**. Die neuen Teile 6–8 sind auf main rot: 0 · 5, 1 · 2, 1 · 2.
  - Kern-Tests: `kern-sinn-lesen` 7, `kern-bedeutung-schwelle` 16.
  - Gegenproben, je voll gefahren:
    - `gegenprobe_sinn_lesen` **29 gefangen · 0 · 0 · 0**. Der Lauf davor meldete 29 · 1 durchgerutscht; das war der Aus/An-Riegel oben.
    - `gegenprobe_sinn_wort` **10 · 0 · 0 · 0**. Der Lauf davor meldete 8 · 1 · 1: zwei Fälle zeigten noch auf „füllt bis 12“, einer ist in den Kern-Test gewandert, weil `sinnTreffer` ihn im Browser deckt.
    - `gegenprobe_sinn_vollbild` **25 · 0 · 0 · 0**.
  - ⚠ Nach meinem ersten Commit hatte `gegenprobe_sinn_vollbild` **drei tote Anker**, weil Code in `neu/sinn-lesen.mjs` gewandert war. Gemeldet hatte ich sie nicht; jetzt sind sie nachgezogen.
  - `npm test` 634 · 0. Nachbarn: `smoke_neu_sinn_vollbild` 31, `smoke_neu_sinn_wort` 22, `smoke_neu` 187 · 1 („Vorschaubilder“, wackelt wie auf main).
- **Lighthouse** (5 Läufe abwechselnd, Median): FCP 3,35 / 3,35 s, LCP main 10,14 / Zweig 10,07 s. Der Startweg ist roh um 3,6 KB gewachsen.

### „Nach Passung“: Worttreffer nach Kosinus (Klaus 26.12.2026, über die Hauptsitzung)

- **Was gilt:** Ist die Sinn-Suche an und der Index gelesen, stehen die Worttreffer nach Kosinus absteigend. Ist die Sinn-Suche aus oder kein Index da, bleibt die eigene Reihenfolge.
  - Ein Worttreffer ohne Vektor (sein Einbetten scheiterte) kommt ans Ende, in eigener Reihenfolge.
  - Bei gleichem Wert bleibt die eigene Reihenfolge.
  - Umgesetzt in Kern `nachPassung(liste, kos)`. `sucheBedeutungStufen` gibt dazu `kos` mit, den Kosinus jedes Rezepts.
- ⚠ **Ausnahme vom „nichts springt“ aus R7, von Klaus so gewählt:** Ist die Bedeutungssuche fertig, stellt `wortUmsortieren()` die Worttreffer einmal um. Es sind dieselben Elemente, nur verschoben; die Scrollposition bleibt.
- **Gemessen** mit dem echten Modell, „ananas“ neu in `tests/sinn_messwerte.json`: Bora Bora 0,8413 · Tropical-Sunrise-Bowle 0,8376 · Tropical Creamwave 0,833 · Tropische Kokostraum-Bowle 0,816. Vorher stand Sunrise an vierter Stelle.
- **Proben:** `smoke_neu_sinn_wort` Teil 4 mit **10 grün**; auf main rot (2 ROT, Sunrise steht hinten).
  - In Teil 1 ist eine Zusicherung benannt ersetzt: Statt „das erste Element ist dasselbe“ gilt jetzt „dieselben Elemente“.
  - Kern-Tests +2. Gegenprobe `gegenprobe_sinn_wort` **14 gefangen · 0 · 0 · 0**.
  - ⚠ Zuerst rutschten zwei Fälle durch, weil die Probe zwei Wege nicht ging: neu Zeichnen bei derselben Frage und Ausschalten nach dem Sortieren.
  - ⚠ **Benannte Grenze:** `E.sinn` in `wortFolge` und das Zurücksetzen von `sem.fuer` beim Ausschalten decken einander; dafür gibt es einen gemeinsamen Fall.

## 💾 Vektoren der Sinn-Suche behalten, nur den Unterschied nachlesen · ⏳ Fristen in Wachzeit (26.12.2026, Bauregel jetzt in Sage)

**Bauregel: Sage [`docs/BAUREGEL_BEDEUTUNGSSUCHE.md` @ `77bce5d3`](https://github.com/lausiklauskn-png/Sage-Protokol/blob/77bce5d360a0dee95245acdb76709a285a3b55b3/docs/BAUREGEL_BEDEUTUNGSSUCHE.md)**
(einzige Quelle; `docs/BAUREGEL_VEKTOREN_NACHLESEN.md` ist nur noch ein Verweis). Messwerte: Kimhub `forschung/messungen/kuechenkern-bedeutungssuche-2026-12.md`.
- Hier: Kern `kern/suche/vektorspeicher.mjs` (IndexedDB `KuechenKern-vektoren-<ausgabe>`, Kennung `MODELL_KENNUNG`), App `neu/sinn-lesen.mjs`
  (Frist je Einbettung 20 s in Wachzeit, hängt es: vom Gerät neu, dann nur mit Ordner die Frage nach dem Netz). Sicherung und Tresor tragen keine Vektoren.
- Proben: `tests/smoke_neu_vektoren.mjs`, `smoke_neu_sinn_lesen` Teile 2/9/10, `test/kern-vektorspeicher.test.js`, `test/kern-sinn-lesen.test.js`,
  Gegenproben `gegenprobe_vektoren`, `gegenprobe_sinn_lesen`. ⚠ Am Gerät nicht gemessen.

## 🧩 Sage-Module nachgezogen: 03 eigener Vorrat · 04 Maske · 23 nur Eigenes (Auftrag R9, 28.12.2026, PWA 0.45.0, Kern bleibt 0.57.0)

Byte-gleich aus Sage `src/modules/` @ `77bce5d3`, sha256 geprüft: `03_embedding.js` `1293977f…2078` (f172cde5) · `04_match.js` `53086b41e9a3…`
(f2f465e0) · `23_rendezvous.js` `494e2542ab08…` (a759d243) · `23_rendezvous_ui.js` `4220e1650e1c…` (ad3b2f69). Nicht mitgenommen: Sage-Entwürfe #1222–#1224.
- **03, eigener Vorrat:** antwortet die Modell-Wurzel nicht, aber eine vollständige Kopie liegt im „transformers-cache“, wird sie genommen (kein Download, 118 MB);
  beim Rückfall wird nur die EIGENE Kopie gelöscht (Wurzel im Ordner der Seite), eine geteilte bleibt. In der APK liegt die Ablage nicht im Ordner von `neu/`
  und gilt damit als geteilt. Die Modellkennung im Vektorspeicher bleibt (gleiches Modell, transformers.js 2.17.2).
- **04, Maske:** ohne `window.SAGE_KI_MASKE_AUS = true` sperrt 04 seinen KI-Richter („keine Maske geladen“). Gesetzt in `neu/app.mjs` beim Start und im
  Kopf der alten App (vor der SBKIM-Kette). „KI prüft“ der neuen App läuft über `kern/suche/richter.mjs`, weiter nur auf Knopfdruck; die alte App ruft
  den Richter wie bisher nur mit eingeschaltetem Schalter in den Einstellungen.
- **23, nur Eigenes:** Kopf der alten App `window.SBKIM_VORRAT_PRAEFIX = "meinrezeptbuch-"`; `localStorage.clear()` in `helpAction('reset')` ersetzt durch
  die drei eigenen Schlüssel wie `clearAll()` (`mrz9m`, `mms9m`, `mfd9m`). ⚠ Ein Muster `/9m$/` trifft auch das Mixarium (`mxlang9m`, `mxtheme9m`).
  `app-sw.js` Cache v113 → v114.
- **Texte:** „Netz nur auf Knopfdruck“ stand im Kopfkommentar von `neu/app.mjs` und stimmte nicht (Update-Fähnchen, KATALOG.json beim Start) – berichtigt.
  ⚠ Benannt, nicht geändert: Modul 23 sagt „Verbunden wird erst auf deinen Knopfdruck“, während `sbkim/sbkim-init.js` in der alten App beim Öffnen am
  Relais lauscht (`listenNostr`). Beides ist Sage-Code; Meldung an die Hauptsitzung.
- Proben: `tests/smoke_r9_sage_module.mjs` **33 grün · 0 ROT** (auf main A 4 ROT, B 5 ROT, C 3 ROT, D 1 ROT), Gegenprobe `tests/gegenprobe_r9_sage_module.mjs`
  (`NUR_ANKER=1`, `NUR_FALL=…`) **10 gefangen · 0 · 0 · 0**, Rückgabewerte direkt gelesen. `npm test` 646 · 0. Nachbarn grün: zusatz 107, sinn_lesen 61,
  vektoren 46, sinn_wort 32, sinn_vollbild 31, a5_suchfeld 8, rollout_a1a4 13. ⚠ `smoke_schluessel_loeschen` hier nicht lauffähig (playwright-core fehlt, auf main genauso).
- Lighthouse (Handy, Median, vorher/nachher): neue App (5 Läufe abwechselnd) 68/68 · FCP 3,31/3,31 s · LCP 10,06/10,07 s · TBT 48/53 ms; alte App
  (10 Läufe, zwei Runden mit getauschter Reihenfolge) 55/55 · FCP 7,75/7,78 s · LCP 9,68/9,68 s · TBT 170/166 ms. Die Module sind zusammen +31 KB
  größer; sie laden in der alten App erst nach dem Laden der Seite (Kette mit requestIdleCallback).
- ⚠ **Benannte Grenzen:** am Gerät nicht gemessen · transformers.js ist in der Probe gestellt (jsDelivr gesperrt), das echte Laden aus dem Vorrat ist nicht
  gemessen · die neue App nutzt `reload()` und die eigenen Fristen von 03 noch nicht; der Kern fängt das Hängen weiter selbst ab (`frischLaden`, 20 s je Einbettung).

## 🔄 Abgleich zwischen Geräten · Einkaufsliste per Sprache · Neues in Rot (Klaus 29.12.2026, PWA 0.46.0, Kern 0.58.0)

Klaus: *„Mach mit den Rezepten und der Einkaufsliste weiter“* · *„Wenn jemand zu Hause noch etwas der Einkaufsliste hinzufügt, dann passiert das auch … auf seinem Handy. … Das, was dann noch zusätzlich
kommt, wird rot markiert“* · *„per Sprache … Füge 10 Eier hinzu … einem neuen Laden zu oder dem bestimmten Laden, den ich angeklickt habe“*. Gebaut von HS-GELD.
- **Ab Werk aus.** Einstellungen › Sichern › „Mit anderen Geräten abgleichen“ (auch „Abgleichen“ an der Einkaufsliste). Erstes Gerät mit dem Zugangscode der Datei-Post (derselbe wie fürs Portemonnaie), jedes
  weitere mit vier Ziffern und einer Prüfzahl auf beiden. **„Einkaufsliste und Rezepte“** oder **„Nur die Einkaufsliste“** (jemand zu Hause; bekommt den Schlüssel der Rezepte nie).
- **Kern `kern/abgleich/`:** `gleich.mjs` mischt Feld für Feld (Zeit und Gerät, das jüngere gewinnt), `kueche.mjs` übersetzt Zustand ↔ Heft, `briefkasten.mjs` redet mit dem Server und verschlüsselt (weiß
  nichts von Rezepten), `abgleich.mjs` ist der Ablauf. App: `neu/abgleich.mjs`, lädt nur, wenn eingeschaltet. Server: Repo Datei-Post; `tests/briefkasten/briefkasten.mjs` ist dessen Kopie.
- **⛔ Regeln:** (1) Was im Heft des anderen fehlt, löscht nie etwas; gelöscht ist nur, was hier zuletzt da war (`hier`) und jetzt fehlt. (2) **Zustand und Merker werden in EINEM Schreiben gespeichert**
  (`schreibeMit`) und tragen dasselbe Siegel (`ABG.siegel`). Passt es nicht (zweites Fenster, Absturz), gilt das Heft, und nichts zählt als gelöscht. **Wer den ganzen Stand austauscht, setzt das Siegel:**
  `''` = anderes Buch, `'ersetzt'` = erst fragen. (3) Fehlen auf einmal mehr als fünf und mehr als ein Drittel der Rezepte, fragt die App, bevor es woanders verschwindet. (4) Der Inhalt eines Rezepts (Name,
  Zutaten, Schritte, Portionen) wird nie gemischt: unabhängig geändert → beide Fassungen im Buch. (5) Abgeglichen wird EIN Buch der Bibliothek; ist ein anderes offen, ruhen die Rezepte, die Liste läuft weiter.
  Sie gehört dann zu keinem Buch und wechselt nicht mit. (6) **Der Server behält jeden Teil höchstens 15 Tage** (Klaus 29.12.2026 nur für dieses Buch, `teilTage` in `neu/abgleich.mjs`; Vorgabe des Servers und Mein Mixarium: sieben; die Zahl steht in `impressum.html` Abschnitt 3a, beides nur zusammen ändern). Von selbst neu hingelegt wird nur das kleine Verzeichnis
  (`kern`, darin `dir`: was je Teil zuletzt galt); wer etwas anderes hat, legt es hin. Bilder gehen nur noch einmal hinaus, wenn ein Gerät darum bittet (`g:<Gerät>.b`). (7) Nur 410 heißt „beendet“.
  (8) **Löschen trifft nur, was der Löschende gesehen hat:** jedes Anlegen trägt eine Nummer je Gerät (`_da`), `_weg` nennt die gemeinten. Nie auf Uhrzeiten zurückbauen: ein unterwegs neu daraufgesetztes Gericht verschwände.
  (9) **Wer einen alten Stand zurücksetzt („Rückgängig“), nimmt den Weg über `melde(…, L('Rückgängig', 'Undo'), …)`:** dort wird nachgetragen, was inzwischen von anderen kam. Ein Formular merkt sich, wovon es ausging
  (`s.form.von`, am Stift `s.abschnitt.von`); nur Angefasstes gilt. **Jede neue Stelle, die ein Rezept bearbeitet, braucht dasselbe**, sonst dreht sie die Änderung des anderen Geräts zurück.
  (10) **Ein Gericht auf der Liste heißt im Heft wie sein Rezept** (nur alte Nummern `alt-…` mit dem Namen dahinter) und trägt das Nötigste selbst; vor einem Wechsel des Buchs `listeMit()`, danach `listeBinden`, sonst verschwindet es überall.
  (11) Eine offene Frage hält den Abgleich der Rezepte an: sie kommt von selbst auf den Schirm, an der Liste steht „Frage offen“. (12) Wer nur die Liste hat, kann sie nicht für die anderen beenden.
  (13) Wer löscht, vermerkt, welche Fassungen er kannte (`_s`): „Rückgängig“ behält, was inzwischen ein anderes Gerät daran geändert hat. (14) Wer ein Buch öffnet, ruft danach `ABG.ui?.geoeffnet()`,
  sonst geht eine Bearbeitung vor der ersten Runde verloren. (15) Gekürztes trägt `_k`; nie nach der eigenen Uhr allein kürzen, sonst schreiben zwei Geräte endlos hin und her.
  (16) **Nach jedem Warten auf den Server gilt der Zustand als neu:** vor `lokal`/`anwenden` erst `bereit()`, dann `gewechselt()`. Sonst mischt ein Buchwechsel während einer Runde zwei Bücher auf allen Geräten.
  (17) Entferntes lebt wieder auf, wenn jemand ungesehen etwas dazugetan hat (`beleben` je Art). Eine Abschrift als neues Buch ist ein eigenes Buch, der Abgleich bleibt beim bisherigen.
- **Bilder** stehen im Heft nur als Fingerabdruck und reisen einzeln, nach den Texten, nicht über mobile Daten. Ist eines noch unterwegs, gilt es nie als gelöscht (`halb`).
- **Rot** (`E.ekNeu`, nur auf diesem Gerät): neue Zeilen, und Zeilen, von denen mehr gebraucht wird; war so eine schon abgehakt, ist sie wieder offen. Weg beim Abhaken oder über ×. Auch die Zahl in der Navi wird rot.
- **Sprache:** Knopf „Sprechen“ (ganze Liste) und das Mikrofon an jedem Laden (dieser Laden). Ohne KI: `kern/modell/einkauf-sprache.mjs` (dazu, neuer Laden, zuordnen, abhaken, herunternehmen; Deutsch und
  Englisch, in den übrigen Sprachen wird jeder Satz ein Posten). Immer mit „Rückgängig“. Getipptes bleibt wörtlich.
- Takt: Liste offen 15 s, sonst 1 min, dazu beim Öffnen, Zurückkehren, nach jeder Änderung und über ⟳. **Bei geschlossener App nicht.**
- Dreimal unabhängig geprüft 29.12.2026 (zuletzt am Mixarium): 14, 14 und 9 Funde, die mit Datenverlust alle behoben und als Probe festgehalten (`test/kern-abgleich.test.js` 49, `tests/smoke_neu_abgleich.mjs` 72).
  **Grenze:** nach „Ersetzen“ und einem Neustart, bevor die Frage beantwortet ist, zählen Bearbeitungen dazwischen zum ersetzten Buch.
- Proben: `test/kern-abgleich.test.js` 50 (zwei und drei gestellte Geräte über den echten Briefkasten, Abstürze, zwei Fenster, sieben Tage Ruhe, Zufallsläufe), `test/kern-einkauf-sprache.test.js` 9, `tests/smoke_neu_abgleich.mjs` (A Sprache, B Liste
  und Rot, C nur Liste, Löschen, Beenden, D nichts geht verloren) 61.
- ⚠ **Benannte Grenzen:** am Gerät und über den echten Server nicht gemessen · Kreativbuch und Food-Zine-Bilder, die Reihenfolge der Rezepte und Einstellungen gehen nicht mit · dasselbe Rezept mit zwei verschiedenen
  Kennungen steht danach doppelt da („Doppelte“ findet es) · Rezepte mit einer anderen Person teilen ist bei Klaus offen und nicht gebaut.

## 👛 Einkaufsliste ohne Ziffern ans Portemonnaie auf demselben Handy (Klaus 29.12.2026, PWA 0.48.0, Kern 0.60.0, Zweig `claude/portemonnaie-direkt`)

Klaus: *„Es geht Peer-to-Peer, da so und so alles auf dem Handy ist“* · *„Mach mit dem Verbinden ohne Ziffern weiter“*. Gebaut von HS-GELD.
- **Bedienung:** Einstellungen › Sichern › „Mit anderen Geräten abgleichen“ › „Portemonnaie auf diesem Handy“, in der Privaten Akte ein „Ja“. Den Knopf gibt es nur in der Android-App und nur, wenn die Private Akte (ab 0.9.78) da ist. Rechner und
  Tablet verbinden sich weiter mit vier Ziffern. Abgeglichen wird danach wie immer über den Server.
- **Kern:** `uebergeben()` gibt nur den Schlüssel der Liste heraus, `uebernehmen()` ist das Gegenstück (dieselbe Liste noch einmal ändert nichts). **⛔ Der Schlüssel der Rezepte geht diesen Weg nie.**
- **Android:** `paket/android/PortemonnaiePlugin.java.vorlage`. **⛔ Hinaus nur an die benannte Stelle der Privaten Akte, Paketname UND Signatur unmittelbar vorher geprüft;** kein Protokoll, keine Datei, der Schlüssel bleibt nicht im abgelegten
  Aufruf. Bekommt die Private Akte je eine neue Signatur, `ZEUGNIS` hier ändern, umgekehrt `ZEUGNIS` in deren `ListeAnnehmen.java`.
- Proben: `test/kern-abgleich.test.js` 51, `test/paket-android-portemonnaie.test.js`, `tests/smoke_neu_abgleich.mjs` Teil F. ⚠ Beide Apps zusammen auf einem echten Handy sind ungeprüft.

## QR-Code: „Weiter“ sagt, was fehlt (02.01.2027, PWA 0.62.1, Kern 0.69.0 unverändert, PR #632, **veröffentlicht 02.01.2027** Android, Windows, Web, Lauf 53331046065, ausgelöst von HS-WPP 2, nicht erneut ausgeben)

- Der Knopf war stumm gesperrt, bis die Zahl vier Stellen hatte und etwas gewählt war. Jetzt geht er immer und nennt, was fehlt („Die Zahl hat vier Stellen.“), in allen Sprachen; eine unvollständige Zahl kostet den einen Versuch nicht. Wie in der Privaten Akte ab 0.9.88. Probe `smoke_neu_qr_verbinden` 30. Kein Gerät.
- APK 58.264.463 Bytes, SHA-256 `881715234c57576404f4c8e6be52158d0c210406c33c924d80e4f34aba975bd2`, Windows 152.344.684 Bytes, `3fbdfee63b22e0308af90b72ae8310e87f9c2a2202b26a4ffdde7f10fedbe54a`, beide geladen und nachgerechnet.

## 📷 Verbinden mit QR-Code (Klaus 01.01.2027 über HS-NEU, PWA 0.62.0, Kern 0.69.0, PR #630, **veröffentlicht 01.01.2027** Android, Windows, Web, Lauf 53150815948, nicht erneut ausgeben)

Gebaut von HS-GELD, derselbe Weg wie in den beiden Akten.
- **Bedienung:** Einstellungen › Sichern › „Mit anderen Geräten abgleichen“ › „Mit QR-Code verbinden“ an beiden Geräten. Eines zeigt, das andere scannt, egal welches. Zahl abtippen, wählen, was das andere bekommt, dort bestätigen. Freunde: Bibliothek › „Vom Server“ › „QR-Code“. Ohne Kamera: Foto wählen oder die bisherigen Wege.
- **Teile:** Treffpunkt, Schlüssel und Prüfzahl `kern/abgleich/verbinden-qr.mjs`, Leser `kern/teilen/jsqr/` (beide mit Pin aus der Familienakte, **nur über `tools/verbinden-qr-nachziehen.mjs`**), Fenster `neu/verbinden-qr.mjs`, Anschluss in `neu/abgleich.mjs` (`abg-qr`) und `neu/regal.mjs` (`rg-qr`). Im Paket neu: Kamera-Erlaubnis, ein Gerät ohne Kamera darf die App trotzdem haben. Fotos aus „Foto machen“ (auch vom Rezept-Scan) räumt `KameraReste.java` beim Start nach einem Tag weg, vorher blieben sie für immer im Bilderordner der App.
- **⛔ Regeln:** Im Bild steht nur ein gewürfelter Schlüssel, nie ein Code. Übergeben wird erst nach der abgetippten Zahl (ein Versuch) und der Wahl am gebenden Gerät; vorgewählt ist nichts. **Zwei Sorten, streng getrennt:** `kueche` (eigene Geräte) und `buecher` (Freunde); ein Bild der einen öffnet nie die andere. Wer nur die Einkaufsliste hat, kann nie mehr weitergeben. Gleichen beide schon ab, aber nicht miteinander, wird nichts ersetzt. `besitz` geht nie an Freunde.
- Datenschutz, Abschnitt 3a: ein Absatz „Verbinden mit QR-Code“, von Klaus freigegeben 01.01.2027, in allen acht Sprachen. Serverdauer (13 Minuten) und Aufräumen der Fotos nie ohne diesen Text ändern.
- **Was der Service Worker nicht kennt, aber im Paket gebraucht wird (Leser `jsQR.js`), muss in `paket/ausgaben.json` unter „inhalt“.** Die Web-Fassung zeigt so einen Fehler nicht, darum vor jeder Ausgabe „Paket bauen (von Hand)“ für beide Ziele laufen lassen.
- APK SHA-256 `bbd32bd2a622a7d3b466b4ac7e2a696170662c7e47870b093c7478c87829f252`, Windows `7236cefc350197382ed4a90d69eaaaad6a4af41340b4dc50efcadc10a346c3a4`, beide nachgerechnet.
- Proben `tests/smoke_neu_qr_verbinden.mjs` 29 (mehrere Browser, echter Briefkasten; GEGEN=1…4 → rot), `test/verbinden-qr.test.js`. ⚠ Kamera gestellt, kein echtes Gerät, nicht der echte Server.

## 📖 „Für alle ändern“ gilt nur, solange das Rezept offen ist (Fund HS-NEU, 01.01.2027, PWA 0.61.1, PR #628, **veröffentlicht 01.01.2027** Android, Windows, Web, Lauf 53133988385, nicht erneut ausgeben)

- **Fehler in 0.61.0:** wer einmal „Für alle ändern“ getippt hatte, wurde bei diesem Rezept nie wieder gefragt, jede spätere Änderung ging still für alle hinaus. Jetzt vergisst `zeichne()` die Antwort, sobald das Rezept nicht mehr zu sehen ist.
- Probe `tests/smoke_neu_rezept_server.mjs` 26 (GEGEN=4 → rot). Kern unverändert 0.68.0, im Mixarium schon behoben.

## 📖 Ein Rezept mit einem Tipp in die gemeinsame Bibliothek, eigene Fassung (Klaus 01.01.2027 über HS-NEU, PWA 0.61.0, Kern 0.68.0, PR #626, **veröffentlicht 01.01.2027** Android, Windows, Web, Lauf 53128662932, nicht erneut ausgeben)

Klaus: *„ich kann ein Rezept in meine Bibliothek legen und es wird dann mit einem Klick auf den Server gelegt. Und da können dann andere das Rezeptbuch abholen oder können es bearbeiten als eigene Version“*. Gebaut von HS-GELD.
- **Hinauf:** am offenen Rezept das Zeichen „Bibliothek“ in der Werkzeugreihe (oder ⋯ › „In die gemeinsame Bibliothek“). Ein Buch dort: gleich hinauf; mehrere: kurz fragen; keines: es führt zum Einrichten. Meldung mit „Rückgängig“. Genau dieses Rezept geht, nichts Halbfertiges daneben (Kern `rezeptDazu`/`rezeptZurueck`, ohne das gemeinsame Buch zu öffnen). Steht es dort mit anderem Text, wird gefragt: zweite Fassung oder für alle ersetzen.
- **Ändern eines gemeinsamen Rezepts** (`geteiltesGeaendert` in `neu/app.mjs`): die Änderung steht sofort in einer eigenen Fassung (`rezept.eigen`), das gemeinsame bleibt, wie es war; das Fenster bietet „Für alle ändern“ an. Wer nichts sagt, behält die eigene Fassung. Sterne, Kategorie, Event-Ordner und Übersetzungen fragen nicht.
- **⛔ Regeln:** Ein gemeinsames Rezept ändert sich nie still für alle; **wer einen neuen Weg baut, der Text oder Bild eines Rezepts ändert, ruft danach `geteiltesGeaendert(alt)`** (`rezeptSetzen` tut es selbst). `eigen` geht nie hinaus und wird von dort nie weggenommen. „Für alle ändern“ gilt nur, solange dort noch der Text steht, den man geändert hat. Ein „Rückgängig“, das nur ein Rezept zurücknimmt, trägt `einzeln`, sonst gilt danach jeder Text als fremd und es entsteht eine zweite Fassung.
- **Grenze:** „Bilder platzsparend neu speichern“ und „alle Bilder löschen“ fragen nicht, das geht wie bisher erst mit „Aktualisieren“ hinaus. Der Event-Ordner geht nicht mit.
- Proben: `test/kern-regal.test.js` 38 (6 neu), `tests/smoke_neu_rezept_server.mjs` 24 (zwei Browser, echter Briefkasten; GEGEN=1…3 → rot). ⚠ Kein echtes Gerät, nicht der echte Server. Mein Mixarium zieht HS-NEU nach.
- Datenschutz, Abschnitt 3b: „oder ein einzelnes Rezept“, von Klaus freigegeben 01.01.2027, in allen acht Sprachen.

## 🔢 Vier Ziffern, dann ein Code (Klaus 30.12.2026, PWA 0.60.0, Kern 0.67.0, PR #625, **veröffentlicht 30.12.2026** Android, Windows, Web, Lauf 52850357839, nicht erneut ausgeben)

Klaus: *„länger drauf, dann kommt ein Code, ein 4-stelliger … und dann komme ich auf die vorausgefüllte Seite … mein Rezeptbuch, da soll das genauso funktionieren“* · *„Mach das Rezeptbuch mit den vier Ziffern auch fertig“*. Gebaut von HS-GELD, wie im Portemonnaie der beiden Akten.
- **Bedienung:** drei Sekunden auf die Überschrift des Fensters drücken (`neu/ziffern.mjs`, `[data-ziffern]`). **Eigene Geräte** (Einstellungen › Sichern › „Mit anderen Geräten abgleichen“): vier Ziffern, dann Gerätename und Code; leer = erstes Gerät, die App gibt den Code. „Weiteres Gerät“ zeigt ihn. **Freunde** (Bibliothek › „Vom Server“): vier Ziffern, dann der Code der gemeinsamen Bibliothek („Freund einladen“ › „Code statt Link“). Der Link gilt weiter.
- **Vergeben** werden die Ziffern genauso: am verbundenen Gerät drücken, zweimal eingeben. Das darf auf dem Server nur der älteste eingeladene Zugang.
- **⛔ Regeln:** Die Ziffern öffnen nie Rezepte, sie ersetzen nur Adresse und Einladung. Ohne langen Druck steht nirgends etwas davon, das Gerät merkt sie sich nicht. Zwei Sorten Code (`kern/abgleich/tuer.mjs`, `geraete` und `buecher`) mit eigenen Prüfzeichen: vertippt oder verwechselt fällt auf, ohne den Server zu fragen. **Der Code der eigenen Geräte öffnet Liste und Rezepte, also nie an Freunde.** Kein Code geht zum Server. Eine neue gemeinsame Bibliothek geht nur mit einer Einladung, weil ihre Bücher liegen bleiben.
- **⛔ Gäste vergeben keine Ziffern:** Wer nur die Einkaufsliste hat oder als Freund in der Bibliothek ist, hängt auf dem Server am Zugang des Besitzers. Der Server verlangt zum Festlegen das Geheimnis vom Anlegen (`besitz`); es liegt nur auf eigenen Geräten und hinter dem Geräte-Code, **nie in Link, Code oder Paket für Gäste**. Ein Abgleich von vor 0.60.0 hat keines (`zualt`): dann in der Datei-Post selbst (Knopf neben dem Namen) oder über die gemeinsame Bibliothek, auf dem Gerät, das sie angelegt hat.
- **Wenig Platz nach den Ziffern** (300 MB, der Server nennt es als `platz`): Bilder nehmen höchstens die Hälfte, der Rest wartet, bis ältere verfallen sind.
- Braucht Datei-Post ab `91096120` (`freischalten.mjs`; ein Schein gilt für beide Fächer, `besitz` auch ohne `bleibt`). Die alte Verbindung mit kurzer Zahl und Prüfzahl heißt jetzt „Geräte nebeneinander“ und gilt weiter, auch für „Nur die Einkaufsliste“.
- Proben: `test/kern-tuer.test.js` 9, `tests/smoke_neu_vierziffern.mjs` (vier Browser; GEGEN=1…3 → rot). ⚠ Kein echtes Gerät, nicht der echte Server. Mein Mixarium hat es noch nicht (Kern per Pin).
- Datenschutz, Abschnitt 3b: „den Einladungslink oder den Code der Bibliothek“, von Klaus freigegeben 30.12.2026, in allen acht Sprachen.

## 👥 Gemeinsame Bücher auf dem Server (Klaus 29.12.2026, PWA 0.47.0, Kern 0.59.0, Zweig `claude/gemeinsame-buecher`)

Klaus: *„feste Rezepte, die in der Bibliothek sind … über das Plus … aus sonst woher holen, von meinem Rechner oder vom Server … ein geteilter, jeder hat Zugang“*. Gebaut von HS-NEU.
- **Bedienung:** Bibliothek › „Vom Server“ oder ＋ › „Vom Server holen“ (`neu/regal.mjs`). Eine gemeinsame Bibliothek anlegen braucht einmal eine Einladung der Datei-Post; Freunde kommen über einen Link (`#buecher=…`, der Schlüssel steht hinter
  dem `#` und erreicht keinen Server). Hinaus geht nur auf „Aktualisieren“ (oben oder im Fenster des Buchs), beim Öffnen kommt nur Neues herein. Das Zeichen am Buch leuchtet, wenn dort Neues liegt.
- **Kern `kern/abgleich/regal.mjs`:** EIN Fach je Kreis (`bleibt`), jedes Buch darin mit eigenem Schlüssel. Etwas anderes als der Abgleich eigener Geräte (`abgleich.mjs`), beide vertragen sich am selben Buch.
- **Eine Bibliothek für beide Koch-Apps:** derselbe Link gilt im Rezeptbuch und im Mixarium. Der Kreis hat darum ein festes Kennwort (`KREIS`, nie ändern, unabhängig von `formatSetzen`); jedes Buch trägt im Verzeichnis die App (`f`, `app.sorte`, leer = Rezeptbuch), jede App sieht und nimmt nur ihre.
- **⛔ Regeln** (stehen auch im Kopf der Datei): die Marke steht IM Buch (`zustand.regal`), nie am Namen · erst das Fremde ins Heft, dann das Hiesige vergleichen · was fehlt oder leer ist, löscht für andere nie etwas · nie nach
  Uhrzeiten entscheiden, was alt ist · nach jedem Warten prüfen, ob noch dasselbe Buch offen ist. **Wer den ganzen Stand austauscht, setzt `Z.regal.s = ''`** (Ersetzen, „Rückgängig“); eine Abschrift verliert die Marke.
- Umbenannt oder abgeschrieben ist es ein eigenes Buch. Persönlich bleiben Sterne, Kosten, Wochenplan, Notizbuch und die Reihenfolge der Ordner und Kategorien.
- Unabhängig geprüft 29.12.2026: zwölf Funde, alle als Probe. `test/kern-regal.test.js` 32, `tests/smoke_neu_regal.mjs` 22 (0.47.1: ein Tipp auf „Aktualisieren“ gleich nach dem Öffnen geht nicht verloren), `tests/gegenprobe_regal.mjs` 14.
- ⚠ **Grenzen:** nicht am Gerät und nicht über den echten Server gemessen · ändern zwei zugleich das Bild desselben Rezepts, gilt das spätere · einen Freund ausschließen geht nur mit einer neuen Bibliothek (der Link lässt sich nicht einzeln
  entziehen) · wird der Zugang dessen entzogen, der die Bibliothek angelegt hat, verschwindet sie vom Server.
- **Datenschutz:** eigener Abschnitt 3b in `impressum.html` (acht Sprachen), von Klaus freigegeben 29.12.2026. Fristen darin nie ändern, ohne den Text zu ändern.

## 🛒 Einkaufsliste ändern, Abteilungen, Einklappen, Prospekt (Klaus 30.12.2026, PWA 0.49.0 bis 0.53.0, Kern 0.63.0)

Klaus: *„einmal draufdrücken und den Text in dem Textfeld ändern … die Zahl und die Zutat getrennt“* · *„sollen die Läden auch einklappbar sein“* · *„einzelne Abteilung … dann darunter die einzelnen Produkte“* ·
*„Spracheingabe … für das einzelne Abteilung“* · *„ein kleines Prospekt-Icon, Strich-Icon“*. Gebaut von HS-GELD.
- **Zahl und Zutat:** gespeichert bleibt EIN Text (`eigene[].text`, „10 Eier“); geteilt wird nur zum Zeigen und Ändern (`kern/modell/einkauf-teile.mjs`: `teilen`/`fuegen`/`zeigen`/`aendern`). Ältere Fassungen, Sprache, Druck und das Portemonnaie lesen ihn wie bisher.
  **Seit 0.52.0 hakt ein Tipp irgendwo auf die Zeile ab** (Klaus: „auf den Text oder auf das gesamte Feld … sodass ich nicht immer auf die linke Seite muss“); rechts öffnet der **Stift** zwei Felder in derselben Zeile (auch bei Rezept-Zutaten, dort nur die Zahl), daneben das Kreuz. **⛔ Langes Drücken gehört dem Verschieben**, nie dem Ändern (Klaus: „das passt nicht“). Unter den Feldern die Abteilung. Enter, ✓ oder ein Tipp daneben übernimmt, Esc verwirft. **Nur Angefasstes gilt** (`von`), sonst drehte es die Änderung eines anderen Geräts zurück.
- **Zutat aus einem Rezept:** die Menge lässt sich ändern (`einkauf.mengen {k: {m, v}}`, im Abgleich `m:<schluessel>`). **⛔ Sie gilt nur, solange die Rezepte dasselbe ergeben (`v`);** kommt ein Gericht dazu, zählt wieder die gerechnete. Leer = wieder rechnen lassen.
- **⛔ Abteilungen (Klaus: „keine vorgefertigten … die sollen immer erst entstehen, wenn ich ein Produkt habe“, „Ich kann sie auch Wurst nennen“):** zu sehen ist nur, worin etwas steht oder was jemand eröffnet hat; nie eine Leiste oder Auswahl leerer Abteilungen. Baustein `kern/modell/abteilungen.mjs`.
  Selbst Notiertes findet seine Abteilung über `warengruppe` (das hinterste Wort entscheidet, „Butterkekse“ sind Süßes; Wörter in `warengruppen.mjs`). „Abteilung Wurst“ gesprochen, „+ Abteilung“ am Laden oder ein freier Name beim Ändern eröffnet eine. **Angetippt** (`aktiv`, nur solange die App offen ist) landet das Nächste dort, getippt oder gesprochen; noch einmal angetippt: wieder nach dem Produkt.
  Was von Hand zugeordnet wurde, merkt sich die Liste je Produkt für alle Läden (`einkauf.abtMerk`, **Gelerntes: kein Leeren nimmt es weg**); Namen in `abtNamen`, eröffnete leere je Laden in `abtDa`. Im Abgleich `a:`, `n:`, `d:`. Beim Ziehen steht ein einziges Ziel mehr da, „+ Neue Abteilung“, danach kommt die Frage nach dem Namen.
  Mikrofon an jeder Abteilung; gesprochen gehen „Äpfel in die Obstabteilung“ und „Verschiebe Milch zu Getränke“. **Das Mikrofon steht im Griff der Abteilung: `pointerdown` dort nie als Ziehen nehmen** (die Maus blieb sonst festgehalten, der Klick kam nie an).
- **⛔ Eine Zeile je Produkt** (Klaus: „Ich will nur wissen, wie das Produkt heißt … solche Infos kannst du weglassen“): kein „selbst notiert“, keine Rezeptnamen darunter (die Gerichte stehen oben als Chips). Nur „neu dazugekommen“ und Verwandtes steht rot dahinter.
- **Einzelnes entfernen (0.51.0, Kern 0.63.0; Klaus: „einen falschen Eintrag beiseite schieben und löschen“):** Kreuz am Ende jeder Zeile oder die Zeile zur Seite wischen (ab einem Drittel, vorher schnappt sie zurück), immer mit „Rückgängig“; „Lösche Milch“ gesprochen gilt jetzt auch für Zutaten aus Rezepten.
  `postenWeg`/`ohneRaus` in `kern/modell/einkauf.mjs`: selbst Notiertes geht aus `eigene`, eine Rezept-Zutat steht in `einkauf.raus {k: gerechnete Menge}` (Abgleich `w:`) und **kommt wieder, sobald die Rezepte etwas anderes ergeben**. **Wer die gerechnete Liste zeigt oder zählt, nimmt sie durch `ohneRaus`.** Ältere Fassungen zeigen sie weiter.
  **⛔ Wischen auf einem Produkt bewegt nur das Produkt, überall sonst blättert es** (Klaus: „dass es nicht kollidiert mit dem großen Seitwisch“; Ausnahme im `touchstart` in `app.mjs`). Am Rand (Leiste) und in waagrecht rollenden Läden wischt die Zeile nicht, dort das Kreuz. Probe `smoke_neu_liste_aendern` `lauf6`, GEGEN=7…9.
- **Ganze Abteilung in einen anderen Laden** (Klaus: „eine ganze Abteilung auf dem Wochenmarkt einkaufen“): am Kopf fassen und auf den Laden ziehen (`gzZiel` in `app.mjs`, auch auf einen eingeklappten), „Verschiebe Gemüse zum Wochenmarkt“ oder im Stift-Fenster der Abteilung den Laden wählen. Kern `abteilungInLaden`, mit Rückgängig.
- **Einklappen:** Laden und Abteilung (`E.ekZu`, nur auf diesem Gerät), am Laden erledigt/alle und ein Balken.
- **Prospekt** (`kern/modell/prospekt.mjs`): Zeichen nur bei bekannten Läden, öffnet „Prospekt zum Blättern“ bei marktguru im Browser, der Standort wird dort gewählt. „Aldi“ allein: Nord oder Süd, gemerkt. **⛔ Nichts von dort laden, kopieren oder einbetten:** Prospekte gehören den Läden, die Seite verbietet das Einbetten
  (`x-frame-options: deny`); direkte Links wünscht sie sich (`llms.txt`). Jede Kennung war am 30.12.2026 erreichbar; ändert marktguru die Adressen, hier nachziehen.
- **Gesprochene Menge (0.53.0, Kern 0.64.0; Klaus: „einmal Kartoffeln, wird das einmal oder 1 nicht erkannt“):** `mengeVorn` in `einkauf-sprache.mjs` versteht „einmal“, „zwei mal“, „3x“, Zahlwörter bis 9999, „halbes“, „anderthalb“, „Dutzend“ und die Menge hinten („Kartoffeln zwei Kilo“; nur mit Maß oder „mal“, sonst gehört die Zahl zum Namen: „Vitamin B 12“). „eine Gurke“ ist 1 Gurke, „ein paar Bananen“ bleibt ohne Zahl. Steht „Butter“ schon da und jemand sagt „zweimal Butter“, bekommt die Zeile ihre Zahl. Deutsch und Englisch; in den anderen Sprachen zählen nur Ziffern.
- **Portemonnaie auf demselben Handy ohne Server und ohne Code (0.55.0; Klaus: „Ich sehe nur den Code für ein anderes Gerät … damit sich die Einkaufsliste abgleichen kann … innerhalb des Handys“):** „Portemonnaie auf diesem Handy“ steht gleich oben im Fenster „Abgleichen“. Ein Tipp hier, ein „Ja“ in der Privaten Akte.
  Statt des Servers liegt ein Briefkasten im eigenen Speicher dieser App (`HandyLager`, reines Java; Tür `HandyFach`, Android startet sie auch bei geschlossener App). Adresse `handy:<App>`, der Kern bleibt derselbe (`handySetzen`, `beginnenHier`), Verschlüsselung auch. **⛔ Hinein dürfen nur diese App und die in `PortemonnaiePlugin.APPS` genannten (Private Akte, Familienakte: Paketname von Android und Signatur).** Anlegen darf nur diese App. Sind beide da, hat jede ihre Zeile; die Familienakte nimmt es an, sobald sie `ListeAnnehmen` hat.
  Er antwortet wie der Briefkasten auf dem Server (Probe vergleicht beide); Zähler kommen aus der Uhr und wiederholen sich nie. Kommen andere Geräte dazu („Mit anderen Geräten abgleichen“), zieht die Liste auf den Server um, und das Portemonnaie wird noch einmal gefragt. Vorher holt sie noch, was dort gerade abgehakt wurde; nichts steht doppelt da, Gelöschtes kommt nicht wieder (Probe). Braucht die Private Akte ab 0.9.82; eine ältere lehnt ab, das steht dann da.
  Proben `test/kern-abgleich-handy.test.js` (echter Java-Teil, braucht `javac`), `smoke_neu_abgleich` Teil H. ⚠ Beide Apps zusammen auf einem echten Handy ungeprüft.
- **App des Ladens statt Prospekt (0.54.0; Klaus: „besser, wenn die Apps aufgerufen werden statt die Prospekte … alle Coupons aktivieren und auch dann weiter bezahlen“), nur Android-App:** dasselbe Zeichen am Laden öffnet die App des Ladens, die Sprechleiste bleibt darüber (`paket/android/LadenAppPlugin.java.vorlage`, Schritt 16; `appAuf`, `appWahl`, `leisteAn` in `neu/einkauf-ziehen.mjs`).
  Welche App es ist, sagt ihr Name (`ladenApps` in `kern/modell/prospekt.mjs`): genau eine passende geht gleich auf, sonst wählt man einmal (`E.ekApp`, nur auf diesem Gerät), ändern am Stift des Ladens. Keine da: Play Store oder der Prospekt wie bisher. Keine feste Liste von Paketnamen.
  **⛔ Aus der fremden App wird nichts gelesen, nichts in ihr getippt, kein Bild gemacht;** keine Bedienungshilfe, keine Bildschirmaufnahme, kein `QUERY_ALL_PACKAGES`. Die Liste der Apps bleibt auf dem Gerät.
  „Über anderen Apps einblenden“ schaltet der Mensch einmal selbst ein; bei selbst geladenen Apps kann Android den Schalter sperren (App-Infos › ⋮ › „Eingeschränkte Einstellungen zulassen“), das steht dann da. Der Dienst (Art Mikrofon) beginnt, solange die App noch vorn ist, sonst verweigert Android das Mikrofon. `SprachePlugin.weiter` hält das Zuhören nur, solange die Leiste steht.
  Seit 0.56.0 fliegender Knopf (Klaus: „als Flying Widget“): in Ruhe nur ein rundes Mikrofon, frei verschiebbar, Platz gemerkt; antippen hört zu und klappt die Leiste auf, nach Haken oder Ruhe (5 s am Anfang, 9 s nach einer Antwort) wird sie wieder zum Knopf, das Gesprochene bleibt. Lange drücken klappt auf, ohne zuzuhören.
  „–“ macht sie gleich zum Knopf, „✕“ führt zur Liste zurück, Zurückkommen und eine Stunde Ruhe räumen sie weg. Bezahlseiten dürfen sie ausblenden. Probe `lauf7` in `smoke_neu_liste_aendern` (GEGEN=11 → rot), `test/paket-android-prospekt.test.js`, im Emulator `tests/android/laden-app.*` (Lauf „Paket bauen“ mit probe = ja). ⚠ Keine echte Laden-App, kein echtes Handy.
- **Haken über dem Prospekt (0.53.0; Klaus: „es sollte auch ein Haken noch möglich sein … aus Versehen auf rückgängig … muss ich es nochmal einsprechen“):** nach jedem Satz steht unter dem Text links „Rückgängig“ und rechts der Haken, weit auseinander. Der Haken lässt alles, wie es ist, und macht die Leiste frei; das Mikrofon geht weiter auch ohne ihn. Nach „Rückgängig“ heißt derselbe Knopf „Doch behalten“ und holt es zurück (`prosp.doch`). `zurueckMit` in `app.mjs` ist der Schutz für „Rückgängig“ beim Abgleich, jetzt auch hier; wer „Rückgängig“ ohne `melde` baut, nimmt ihn.
- **Mikrofon über dem Prospekt (0.50.0; Klaus: „halbtransparent über der Prospektfläche … eine Spracheingabe“), nur Android-App:** die fremde Seite läuft in einer eigenen WebView über der App (`paket/android/ProspektPlugin.java.vorlage`, Schritt 15), unten halbdurchsichtig Zeile, „Rückgängig“ und Mikrofon. Zugehört und geschrieben wird in der App darunter (`prospektAuf`, `sagen`), immer in den Laden des Prospekts.
  **⛔ Die fremde Seite bekommt keine Brücke, kein Skript, keinen Standort; es wird nichts aus ihr gelesen.** Browser und Windows: der Link öffnet den Browser wie bisher, darüber lässt sich dort nichts legen.
- **Angebotspreis** (`kern/modell/angebot.mjs`; Klaus: „Preise nicht als Stückzahl benennen“): „Mandarinen für 3,99 €“ wird Mandarinen mit `preis` am Posten (`eigene[].preis`, im Abgleich `e:` Feld `p`), gesprochen und getippt, auch mehrere in einem Satz und „das Kilo“. Er steht grau hinter dem Namen, beim Ändern im eigenen Feld. Derselbe Posten noch einmal genannt: der neue Preis gilt.
- Rot vom anderen Gerät auch bei Geändertem: „mehr“, „weniger als vorher“, „geändert“; mehr oder etwas anderes macht Abgehaktes wieder offen.
- Proben: `test/kern-einkauf-teile.test.js`, `test/kern-prospekt.test.js`, `test/kern-einkauf-sprache.test.js` (Abteilungen), `test/kern-abteilungen.test.js`, `test/kern-angebot.test.js`, `test/paket-android-prospekt.test.js`, `tests/smoke_neu_liste_aendern.mjs` 147 (GEGEN=1…6 → rot; Handy mit Finger, Rechner mit Maus), `smoke_neu_abgleich` und `smoke_neu_einkauf_laeden` nachgezogen.
- ⚠ **Grenzen:** am Gerät nicht gemessen, Sprache und Prospektseite gestellt · unbekannte Produkte stehen unter Sonstiges, bis man sie einmal zuordnet · die Wörterliste ist deutsch · das Portemonnaie zeigt bis zu seinem Nachzug die gerechnete Menge · das Mixarium hat das alles noch nicht.
- **Tablet, große Schrift, Einheiten (0.57.0, Klaus 30.12.2026 mit vier Bildern vom Tablet: „sobald es eine Überschneidung geht, muss ein Container nach unten … dass das platzsparend positioniert wird“, „ob unterschieden wird zwischen Gramm und Stückzahl“, „die abgekürzten, anerkannten Einheiten“, „mit dem Klick auf die Einheit am einfachsten“):**
  Ab 700 px misst `stapeln` (`neu/einkauf-ziehen.mjs`), wie viele Läden nebeneinander passen, ohne dass ein Name in seine Menge ragt; der Rest steht unter der kürzesten Spalte. **Regel: messen, nicht aus der Breite schließen**, denn Android vergrößert die Schrift, nicht die Kästen (sein Tablet rund 145 %). Seitliches Rollen der Läden gibt es nicht mehr. Am Handy bleibt alles untereinander.
  Neben der Zahl steht die Einheit zum Wählen (zu, bis man sie antippt; ein Tipp auf die Menge in der Liste öffnet sie gleich, ein Tipp auf den Namen hakt weiter ab). Gespeichert bleibt das ganze Wort („2 Stück“), gezeigt wird die Kurzform (`kurz` im Kern: St., Pck., Ds., Gl., Fl., Btl., Bd.). Gramm und Stück werden nie zusammengezählt, „3“ und „2 Stück“ schon.
  Die Zeile „Schriftgröße“ in den Einstellungen zeigt die neue Zahl jetzt sofort (`schriftZeile`). Proben `tests/smoke_neu_liste_spalten.mjs` 67 (GEGEN=1…3 → rot; Schriftvergrößerung im Browser gestellt), `smoke_neu_liste_aendern` (GEGEN=12 → rot). Druck und Portemonnaie zeigen noch die langen Wörter. Nicht am Gerät.
- **Filiale oder App wechseln (0.58.0, Klaus 30.12.2026: „Bei langem Druck auf die Prospekteinstellung … nochmal die Einstellungen für die verschiedenen Filialen, zum Beispiel Aldi Süd, Aldi Nord“, „etwas besser positionieren“):** langer Druck auf das Prospekt-Zeichen (Rechner: rechte Maustaste) öffnet `filialeWahl`: passende Apps und alle Prospekte der Kette (`filialen` im Kern), das Jetzige markiert; gemerkt je Laden auf diesem Gerät (`ekApp`, `ekFiliale`), der kurze Tipp öffnet es danach.
  Den Markt am Ort stellt nur die App des Ladens oder die Prospekt-Seite selbst um. **Regel: nach einem langen Druck zählt das Loslassen nie als Tipp**, auch nicht auf das, was inzwischen unter dem Finger liegt (`schluck`; sonst wählte der Finger gleich einen Knopf im neuen Fenster). Auswahl als gleich breite Felder (`.ek-wahl`), Nebensachen klein darunter.
  Klaus am Gerät (30.12.2026, 0.56.0): „Das Mikrofon funktioniert hervorragend.“ Probe `smoke_neu_liste_aendern` (GEGEN=13 → rot).
- **Nur Apps zum Einkaufen (0.59.0, Klaus 30.12.2026 über HS-NEU: „nur Apps, die wirklich was mit Supermärkten zu tun haben. Oder mit Drogerien … keine Apps wie Google-Suche … oben eine Suchleiste“):** „Andere App wählen“ zeigt Supermärkte, Discounter, Drogerien, Prospekt-Apps und solche, die heißen wie der Laden (`istLadenApp`, `appAuswahl` in `kern/modell/prospekt.mjs`, nur am Namen, ganze Wörter; „ALDI TALK“, „Fotowelt“, „Karriere“ zählen nicht). Oben ein Suchfeld; wer ab zwei Zeichen tippt, findet dahinter auch jede andere App, sonst käme ein kleiner Laden mit ungewöhnlichem Namen nie an seine. Keine Logos. Der Druck der Liste zeigt Einheiten jetzt auch kurz („3 St.“). Fehlt eine Kette: Wort in `KETTEN` oder `WEITERE`. Probe `smoke_neu_liste_aendern` (GEGEN=14 → rot). Nicht am Gerät.
- **Abgehaktes rutscht nach unten (0.59.0, Klaus 30.12.2026 über HS-NEU: „abgehakt, eingekauft, im Wagen, die anderen rutschen nach oben“):** ans Ende seiner Abteilung, eine fertige Abteilung hinter die offenen (`ordnen` in `neu/einkauf-ziehen.mjs`). Nur Ansicht: gemerkt bleibt die eigene Reihenfolge, Haken zurück = alter Platz (`echteStelle` beim Ablegen). **⛔ Nie unter dem Finger:** erst 1,2 s nach der letzten Berührung (`RUTSCH_RUHE`), nicht beim Drücken, Ziehen, Ändern oder bei offenem Fenster, die Rollstelle bleibt. Probe `smoke_neu_liste_aendern` `lauf9` (GEGEN=15, 16 → rot). Nicht am Gerät.
