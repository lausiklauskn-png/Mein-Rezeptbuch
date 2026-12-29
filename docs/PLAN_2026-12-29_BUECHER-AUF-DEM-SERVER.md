# Plan: Rezeptbücher auf dem Server, gemeinsam mit Freunden (Klaus 29.12.2026)

Stand: Plan, nichts gebaut. Kommt nach der Ausgabe von 0.46.0 (Abgleich eigener Geräte, #609). Gilt sinngemäß für Mein Mixarium.

## Was Klaus will (aus der Sprachnachricht)

- Zwei Dinge auseinanderhalten: der **Abgleich eigener Geräte** (Teile höchstens sieben Tage auf dem Server) und **feste Rezeptbücher auf dem Server**, die liegen bleiben.
- In der Bibliothek über das **＋** aussuchen, was auf dem Server liegt, und hereinholen.
- Mehrere arbeiten am selben Buch: ich füge ein Rezept hinzu, jemand anderes ein zweites, dann hat das Buch auf dem Server beide. Eine Änderung zählt wie ein neues Rezept und geht über einen Knopf „Aktualisieren“.
- Wer sein eigenes will, übernimmt ein Buch, benennt es um und hat ein neues. Das kann das alte nicht mehr überschreiben.
- Wird ein Buch von zehn auf ein Rezept gekürzt, darf das gemeinsame nicht auf eines schrumpfen.
- **Schlüssel:** das Rezeptbuch hat einen für mehrere Freunde; Portemonnaie und Akte hat jeder für sich (und seine Familie), selbst erstellt.
- **Dokumente** (Familienakte): einer arbeitet daran; beim Speichern wählt man „Altes ersetzen“ oder „Neu hinzufügen“; von jedem eigenen Gerät aus ist das Ergebnis zu sehen.

## Vorschlag

1. **Bücher auf dem Server** bleiben, bis jemand sie dort löscht. Jedes Buch hat eine eigene Kennung und einen eigenen Schlüssel; erkannt wird es daran, nie am Namen (zwei Bücher dürfen gleich heißen).
2. **Kreis:** ein Schlüssel für die Freunde. Er öffnet die Liste der Bücher und deren Schlüssel. Verbinden wie jetzt mit vier Ziffern (fünf Minuten) oder über einen Einladungslink.
3. **Hinaus nur auf Knopfdruck** („Aktualisieren“), damit Halbfertiges bei einem selbst bleibt. Hereingeholt wird beim Öffnen des Buchs; was neu ist, ist markiert. Eigene Geräte gleichen sich weiter von selbst ab.
4. **Zusammenführen** mit dem vorhandenen Kern (`kern/abgleich/`): Neues von beiden bleibt; haben zwei denselben Rezepttext geändert, bleiben beide Fassungen.
5. **Löschen wirkt nur bei einem selbst.** Für alle löscht nur, wer das eigens antippt; das Rezept liegt dann 30 Tage im Korb und lässt sich zurückholen.
6. **Als eigenes Buch behalten:** Abschrift mit neuem Namen, ohne Verbindung zum alten.
7. **Einen Freund ausschließen** heißt: neuer Schlüssel für alle anderen. Was er schon geholt hat, behält er.

## Dokumente

Eigener Schritt, mit HS-NEU und der Familienakte (heute geht nie eine Unterlage hinaus, das ist dort Regel). Vorschlag: beim Speichern „Ersetzen“ oder „Als neues Dokument“; beim Ersetzen bleibt die alte Fassung als frühere Fassung liegen;
hat inzwischen ein anderer gespeichert, fragt die App. Offen: wie lange Dokumente auf dem Server liegen.

## Vor dem Bau

- Server (Datei-Post): Fächer ohne Sieben-Tage-Frist, eigene Obergrenze je Kreis, Löschen eines Buchs. Einladungslink und „Person zulassen“ baut HS-NEU.
- Datenschutztext: eigener Satz für Bücher, die liegen bleiben; Klaus gibt ihn frei.
- Reihenfolge: 1. 0.46.0 und 10.0.91 ausgeben · 2. Server · 3. Rezeptbuch · 4. Mixarium · 5. Dokumente (eigener Plan).
