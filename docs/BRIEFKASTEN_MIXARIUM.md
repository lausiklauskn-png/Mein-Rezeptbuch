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

## Runde AB · 08.12.2026 · PWA 0.29.1, kein Kern-Wechsel (Paket E: Optik nach Klaus' Tablet-Befund)

- **App-Zeichen 56 %** (Klaus' Wahl B): `tools/zeichen-bauen.py` bytegleich in beiden Repos, schon gemergt (Rezeptbuch #583, Mixarium #356).
- **Nur Rezeptbuch** (geprüft, im Mixarium nichts zu tun): Logo 42 px, „＋ Rezept“, Merkmal-Knöpfe aus/an, Zahlen in der Navi (Rezepte, Ordner,
  Notizbuch), × im Notizbuch. Das Mixarium zählt in der Navi schon (`navZahl`), kennt keine Ordner, kein Notizbuch, keine Merkmal-Knöpfe, keinen
  Text-Knopf für „Neues Getränk“; sein Logo ist eine volle Kachel.
- ⚠ Am Gerät nicht gemessen.

## Runde AA · 08.12.2026 · Kern 0.44.0, PWA 0.29.0 (Paket A: Drucken in der Android-App, Buch in Teilen)

- Klaus mit APK 0.28.2: „Buch als PDF“ (42 Rezepte) wartete über 300 s, kein Druckfenster; Drucken aus dem Rezept ging auch nicht. In der WebView
  ist `window.print()` stumm, `drucke()` wartete auf `afterprint` (Frist 10 min). **Das Mixarium hat denselben Weg.**
- **Kern 0.44.0 (bitte per Pin übernehmen):** `drucke()` geht in der APK ans Plugin „Drucken“ (Stücke über eine Zwischendatei, dann `PrintManager`);
  ohne Plugin sofort „Diese Fassung der App kann noch nicht drucken …“; im Browser frei, sobald `print()` zurück ist. Neu `buchTeile()` (je 25, über
  25 MB halbiert, `bereichText` für „Getränke 1–25“).
- **Byte-gleich:** `paket/android/DruckenPlugin.java.vorlage` und `paket/android/nachbessern.mjs` (Schritt 11, `registerPlugin(DruckenPlugin.class)`).
- **App:** Buch als PDF → bei mehr als 25 ein Fenster mit je Teil „Teil 1/2 · … · 3,1 MB“ und Knopf; ein Teil → Meldung mit Größe, dann der Dialog.
- **Windows:** gemessen (Electron 45.6, xvfb): `print()` im Sandbox-Rahmen öffnet den Druckdialog des Systems – kein eigener Weg nötig.
- Die Hauptsitzung bekommt dazu einen eigenen PR im Mixarium (Pin, Plugin, Buch-Teile). ⚠ Am Gerät nicht gemessen, Gradle nicht gelaufen.
