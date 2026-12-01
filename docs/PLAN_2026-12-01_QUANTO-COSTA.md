# Plan: „Quanto costa?“ – Kostenrechner je Rezept (Klaus 01.12.2026)

**Nichts gebaut.** Erst Vorschau (HTML) an Klaus, Ja je Punkt, dann bauen in `neu/` (+ Kern, wenn gemeinsam mit Mixarium).
Vor dem Bau Briefkasten-Regel: Mixarium `docs/ABGLEICH_REZEPTBUCH.md` lesen, danach `docs/BRIEFKASTEN_MIXARIUM.md` ergänzen.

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
