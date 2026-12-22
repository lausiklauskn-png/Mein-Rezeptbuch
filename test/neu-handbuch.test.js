// Probe: das Handbuch (neu/handbuch.mjs, Klaus 22.12.2026) – „ausreichend umfangreich, aber mit so wenig Text wie möglich. Nur stichpunktartige
// Texte … Und vorher eine Zusammenfassung in der Einleitung, was das Rezeptbuch alles kann.“ Gemessen wird am Inhalt, wie die App ihn baut
// (handbuch(L) auf Deutsch und auf Englisch), und an den Aktionsnamen im Code. Kein Browser (der steht in tests/smoke_neu_handbuch.mjs).
// WURZEL=<Ordner> prüft eine Kopie (Gegenprobe).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WURZEL = process.env.WURZEL ? resolve(process.env.WURZEL) : resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { handbuch } = await import(pathToFileURL(join(WURZEL, 'neu/handbuch.mjs')).href);
const DE = handbuch((de) => de), EN = handbuch((de, en) => en);
const GRENZE = 140;
/* Alle Aktionen der App: Schlüssel im Objekt A (neu/app.mjs), A.x = / A['x'] = (Zusätze), Schlüssel der Modul-Objekte (H, KOS.ui.A …). */
const quelle = readdirSync(join(WURZEL, 'neu')).filter((f) => f.endsWith('.mjs')).map((f) => readFileSync(join(WURZEL, 'neu', f), 'utf8')).join('\n');
const gibt = (a) => {
  const n = a.replace(/[-]/g, '\\-');
  return new RegExp(`(^|[\\s{,])(${n}|'${n}')\\s*:\\s*(async\\s*)?(\\(|[a-zA-Z_]+\\s*=>)`, 'm').test(quelle) || new RegExp(`A(\\.${n}|\\['${n}'\\])\\s*=`).test(quelle);
};
const punkte = (h) => h.themen.flatMap(([, , ps]) => ps);
const SATZ = (t) => t.replace(/z\. B\./g, 'zB').replace(/e\.g\./g, 'eg').split(/[.!?](\s|$)/).filter((x) => x && x.trim()).length;

test('Einleitung „Was das Rezeptbuch kann“: 8 bis 12 Stichpunkte, je eine Zeile', () => {
  assert.equal(DE.titel, 'Was das Rezeptbuch kann');
  assert.ok(DE.einleitung.length >= 8 && DE.einleitung.length <= 12, `${DE.einleitung.length} Stichpunkte`);
  const lang = DE.einleitung.concat(EN.einleitung).filter((t) => t.length > 90 || /\n/.test(t));
  assert.deepEqual(lang, [], 'zu lang für eine Zeile');
});

test('jedes Thema: nur Stichpunkte, höchstens ein Satz je Punkt, keine Zeile über 140 Zeichen (Deutsch und Englisch)', () => {
  assert.ok(DE.themen.length >= 15, `${DE.themen.length} Themen`);
  for (const h of [DE, EN]) for (const [, titel, ps] of h.themen) {
    assert.ok(ps.length >= 2, `„${titel}“ hat ${ps.length} Punkte`);
    for (const x of ps) {
      assert.ok(x && typeof x === 'object' && typeof x.t === 'string' && Array.isArray(x.a), `„${titel}“: ein Punkt ist kein Stichpunkt { t, a }`);
      assert.ok(x.t.length <= GRENZE, `„${titel}“: ${x.t.length} Zeichen – ${x.t}`);
      assert.ok(!/\n/.test(x.t), `„${titel}“: Zeilenumbruch in ${x.t}`);
      assert.ok(SATZ(x.t) <= 1, `„${titel}“: mehr als ein Satz – ${x.t}`);
    }
  }
});

test('die Punkte folgen dem Muster „X → Y“ (fast alle)', () => {
  const ps = punkte(DE), mit = ps.filter((x) => x.t.includes('→'));
  assert.ok(mit.length / ps.length >= 0.9, `${mit.length} von ${ps.length} mit →`);
});

test('jede genannte Aktion gibt es im Code', () => {
  /* Selbst-Riegel: findet die Suche bekannte Aktionen nicht, wäre „fehlt nichts“ wertlos. */
  for (const a of ['geh', 'kochen', 'uhr-gross', 'handbuch', 'ek-drucken']) assert.ok(gibt(a), `bekannte Aktion „${a}“ nicht gefunden – die Suche ist blind`);
  assert.ok(!gibt('gibt-es-nicht-xyz'), 'die Suche findet auch, was es nicht gibt');
  const alle = [...new Set(punkte(DE).flatMap((x) => x.a))], fehlt = alle.filter((a) => !gibt(a));
  assert.ok(alle.length >= 80, `nur ${alle.length} Aktionen genannt`);
  assert.deepEqual(fehlt, [], 'im Handbuch genannt, im Code nicht da');
});

test('was Klaus ausdrücklich nennt, steht drin (je über seine Aktion)', () => {
  const da = new Set(punkte(DE).flatMap((x) => x.a));
  const muss = ['neu', 'scan-kamera', 'ki-bild', 'abschnitt', 'merkmal', 'sinn', 'richter', 'kochen', 'auf-liste', 'planen', 'kosten', 'portion', 'vollbild',
    'uhr-gross', 'uhr-zeit', 'uhr-einst', 'uhr-zu', 'uhr-fertig', 'uhr-hinten', 'wecker', 'rail-seite', 'leiste-auf', 'kat-zuordnen', 'ek-laden-neu', 'plan-waehlen',
    'notiz', 'bib-umbenennen', 'ein-bib', 'qr-paket', 'druck-auf', 'buch', 'kreativ', 'zine', 'sr-laden', 'farbe', 'ton', 'schrift', 'installieren', 'update-laden', 'erste-leer'];
  assert.deepEqual(muss.filter((a) => !da.has(a)), []);
  const titel = DE.themen.map(([, t]) => t).join(' | ');
  for (const t of ['Kochuhr', 'Seitenleiste', 'Einkauf', 'Bibliothek', 'Drucken', 'Spracheingabe', 'Erste Schritte']) assert.ok(titel.includes(t), `kein Thema „${t}“: ${titel}`);
});

test('Deutsch und Englisch haben dieselbe Gestalt', () => {
  assert.equal(EN.einleitung.length, DE.einleitung.length);
  assert.deepEqual(EN.themen.map(([i, , ps]) => [i, ps.length, ps.map((x) => x.a.join())]), DE.themen.map(([i, , ps]) => [i, ps.length, ps.map((x) => x.a.join())]));
  assert.ok(EN.themen.every(([, t], i) => t !== DE.themen[i][1] || /^[A-Z]/.test(t)), 'englische Titel fehlen');
});

test('das Handbuch lädt erst beim Öffnen (nicht auf dem Startweg)', () => {
  const zu = readFileSync(join(WURZEL, 'neu/zusatz.mjs'), 'utf8');
  assert.ok(!/^\s*import\b[^;]*['"]\.\/handbuch\.mjs['"]/m.test(zu), 'neu/zusatz.mjs bindet handbuch.mjs beim Start ein');
  assert.ok(/import\(\s*['"]\.\/handbuch\.mjs['"]\s*\)/.test(zu), 'kein import() beim Öffnen');
  assert.ok(!/['"]\.\/handbuch\.mjs['"]/.test(readFileSync(join(WURZEL, 'neu/app.mjs'), 'utf8')), 'app.mjs bindet handbuch.mjs ein');
});

/* Vorschau und „Zeigen“ (Klaus 22.12.2026): „Wenn ich mit der Maus auf den Punkt gehe, sehe ich als Vorschau ein Bild davon, und die Stelle ist rot
   eingekreist.“ Ob der Selektor auf der echten Seite genau ein Element trifft, misst tools/handbuch-bilder.mjs --pruefen (in smoke_neu_handbuch). */
const WEGE = /^(start|rezept|werkzeuge|kochen|uhr|uhr-einst|neu|einkauf|plan|baum|kreativ|werkstatt:[a-z]+)$/;
const MIT = punkte(DE).filter((x) => x.wahl);
test('Vorschau und Zeigen: mindestens 25 Punkte mit Stelle, jeder mit Weg und Bild (≤ 25 KB), Kennungen eindeutig, kein Bild ohne Punkt', () => {
  assert.ok(MIT.length >= 25, `nur ${MIT.length} Punkte mit Stelle`);
  assert.deepEqual(MIT.filter((x) => !WEGE.test(x.weg || '')).map((x) => `${x.bild}: ${x.weg}`), [], 'unbekannter Weg');
  assert.equal(new Set(MIT.map((x) => x.bild)).size, MIT.length, 'zwei Punkte teilen sich eine Bildkennung');
  const ordner = join(WURZEL, 'neu/handbuch-bilder'), da = new Set(readdirSync(ordner));
  const fehlt = MIT.filter((x) => !da.has(x.bild + '.webp')).map((x) => x.bild);
  assert.deepEqual(fehlt, [], 'Bild-Datei fehlt (node tools/handbuch-bilder.mjs)');
  const gross = [...da].filter((f) => readFileSync(join(ordner, f)).length > 25 * 1024);
  assert.deepEqual(gross, [], 'Bild über 25 KB');
  const waise = [...da].filter((f) => !MIT.some((x) => x.bild + '.webp' === f));
  assert.deepEqual(waise, [], 'Bild ohne Punkt');
  assert.ok([...da].every((f) => readFileSync(join(ordner, f)).subarray(8, 12).toString() === 'WEBP'), 'nicht alle Bilder sind webp');
});
test('die Bilder liegen nicht im Start-Vorrat des Service Workers', () => {
  assert.ok(!/handbuch-bilder/.test(readFileSync(join(WURZEL, 'neu/sw.js'), 'utf8')));
});
