# Plan: „Quanto costa?“ – Kostenrechner je Rezept (Klaus 01.12.2026)

**GEBAUT am 07.12.2026** (PWA 0.28.0, Kern 0.43.0). Wo es steht und was gemessen ist: Abschnitt „Quanto costa?“ in `CLAUDE.md`.
Fenster `neu/kosten.mjs`, Rechnung `kern/modell/kosten.mjs`, Bons `kern/import/bon.mjs`, Bon-Ordner im Kern `oberflaeche/tresorordner.mjs`.
Briefkasten gelesen (Mixarium Runde 16) und ergänzt (Runde Y).

## Was Klaus will (seine Worte, verdichtet)

- An jedem Rezept ein **viereckiger Knopf, der wie ein Taschenrechner aussieht** (Symbol mit ＋ − × ÷). Name „Quanto costa?“.
- Tipp öffnet ein **eigenes Fenster nur für dieses Rezept**: die Zutatenliste mit Mengen. Ändert man die **Personen-/Portionenzahl**,
  ändern sich die Mengen im Rechner mit (dieselbe Umrechnung wie im Rezept).
- **Einkauf per Sprache eingeben** (oder tippen): „Spaghetti 500 Gramm 1,99 €, Schinkenwürfel 250 Gramm 1,99 €, Sauce Hollandaise
  200 Gramm …“ – Packungsgröße und Preis je Posten, so wie auf Quittung oder Rechnung.
- Die App **rechnet gegen die Zutatenliste**: Preis je Zutat = Packungspreis ÷ Packungsmenge × benötigte Menge; Summe = Kosten des
  Gerichts für die eingestellten Portionen, dazu **pro Portion**.
- Fenster wieder zu → am Rezept steht **nur der Wert**, kein Knopf: z. B. „Kosten 15,00 € · 5 Portionen · 3,00 € pro Portion“.
  Ändert man die Portionen, passt sich der Wert von selbst an.

## Vergleich über die Zeit (Klaus 01.12.: „wie viel hat es vorher gekostet, wie viel kostet es jetzt?“)

- Jede Berechnung wird **mit Datum gemerkt** (Verlauf am Rezept), egal ob vom Bon oder ungefähr geschätzt (Marke „ungefähr“).
- Am Rezept neben dem Wert die Veränderung: z. B. „3,00 € pro Portion · vorher 2,60 € (März) · +15 %“.
- Im Fenster eine kleine Liste der früheren Berechnungen; Preise der Zutaten je Einkauf vergleichbar („Schinkenwürfel 1,79 € → 1,99 €“).
- Vorgeschlagen wird beim nächsten Mal der letzte bekannte Preis; ein neuer Bon ersetzt ihn, der alte bleibt im Verlauf.

## Bausteine (Vorschlag für die Vorschau)

1. **Zuordnung Einkauf → Zutat:** Markennamen und Sorten zur Zutat finden („Birkel Nudeln“ → Spaghetti/Nudeln, „Prosciutto“ → Schinken);
   unsicher = Vorschlag mit Auswahl, nie still. Nicht Zugeordnetes bleibt sichtbar („gehört zu keiner Zutat“).
2. **Einheiten:** g/kg, ml/l, Stück, EL/TL/Prise (geschätzt, als „ungefähr“ markiert); fehlt die Packungsgröße, fragen statt raten.
3. **Spracheingabe** über den vorhandenen Weg (Google oder „Auf dem Gerät“, `SR`), Zahlen und „Euro/Cent/Komma“ deutsch gelesen.
4. **Gespeichert am Rezept** (Preise mit Datum); später optional eine kleine Preisliste, die beim nächsten Rezept vorschlägt.
5. **Mixarium:** derselbe Rechner für Getränke (Kern), wenn Klaus Ja sagt.

## Entschieden (Klaus 01.12.2026)

- **Knopf:** nur das Rechner-Symbol (＋ − × ÷), kein Text; der Name „Quanto costa?“ nur im Hinweis/Vorleser.
- **Druck und Wochenplan:** der Kostenwert erscheint dort auch, **abwählbar im Rechner-Fenster selbst** (Schalter „im Druck zeigen“,
  „im Wochenplan zeigen“, gemerkt).
- **Packungen:** es zählt nur der **verbrauchte Anteil** (Packungspreis ÷ Packungsmenge × benötigte Menge).
- **Bauort (Klaus 01.12.: „als Baustein im Kern“):** Baustein im gemeinsamen Küchen-Kern (`kern/`), sichtbar im Rezeptbuch, später im Mixarium (Kern per Pin), kein eigenes Programm.

## Erweiterung (Klaus 07.12.2026) – gebaut

- **Kein Handyfoto-Weg.** Bons kommen vom Epson-Dokumentenscanner mit dessen eigener Texterkennung: als durchsuchbares PDF oder .txt in
  `Tresor/Bons/` (für alle Apps derselbe Ordner, direkt im Tresor) oder über „Teilen“/„Öffnen mit“ aus der App des Scanners.
- Text aus dem PDF nur über die **Textebene** (pdf.js, `isEvalSupported:false`); ein PDF ohne Textebene wird nicht gelesen – nie ein Bild an eine KI.
- „1 neuer Bon“: die App meldet neue Dateien in `Tresor/Bons/`; zerlegt Posten, Menge, Preis zuerst selbst (Regeln, ohne KI).
- KI (Anthropic, eigener Schlüssel) nur auf Knopfdruck, nur Text, Halt bei einer Anweisung an eine KI (Prüfliste). Was sie sagt, ist ein Vorschlag.
- Bon einem Rezept zuordnen (Rezepte mit passenden Zutaten oben) oder im Rechner „Bon wählen“; danach liegt er in `Tresor/Bons/erledigt/`.
- Der Rechner funktioniert voll ohne Bon und ohne Schlüssel (von Hand, gesprochen oder getippt).
