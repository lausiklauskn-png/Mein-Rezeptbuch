// Probe: Windows-Hülle, Dateien (Klaus 07.12.2026, Schritt 3.2 für Windows). „Öffnen mit“ gibt den Pfad über die Befehlszeile;
// gelesen wird nur eine vorhandene .json bis 50 MB. haupt.cjs muss Download-Ergebnis, /_eingang und /_huelle tragen, und der
// Installer meldet .json bei Windows an.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { dateiAusArgv, eingangLesen } = require('../paket/windows/pfad.cjs');
const lies = (d) => fs.readFileSync(new URL('../paket/windows/' + d, import.meta.url), 'utf8');

test('dateiAusArgv: die letzte vorhandene .json, keine Schalter, nicht die App selbst', () => {
  const da = new Set(['C:\\a.json', 'C:\\b.JSON']); const ist = (d) => da.has(d);
  assert.ok(dateiAusArgv(['app.exe', 'C:\\a.json'], ist).endsWith('a.json'));
  assert.equal(dateiAusArgv(['app.exe', '--allow-file-access-from-files', 'C:\\a.json', 'C:\\b.JSON'], ist).endsWith('b.JSON'), true);
  assert.equal(dateiAusArgv(['app.exe', 'C:\\fehlt.json'], ist), '');
  assert.equal(dateiAusArgv(['C:\\a.json'], ist), '', 'das erste Argument ist die App');
  assert.equal(dateiAusArgv(['app.exe', 'C:\\bild.png'], () => true), '');
  assert.equal(dateiAusArgv(['app.exe', '--x=C:\\a.json'], ist), '');
  assert.equal(dateiAusArgv(undefined), '');
});

test('eingangLesen: Name und Text; zu groß oder fehlend: null', () => {
  const o = fs.mkdtempSync(path.join(os.tmpdir(), 'ein-')); const d = path.join(o, 'Sicherung ä.json');
  fs.writeFileSync(d, '{"rezepte":[]}');
  assert.deepEqual(eingangLesen(d), { name: 'Sicherung ä.json', text: '{"rezepte":[]}' });
  assert.equal(eingangLesen(path.join(o, 'fehlt.json')), null);
  const g = path.join(o, 'gross.json'); fs.writeFileSync(g, ''); fs.truncateSync(g, 50 * 1024 * 1024 + 1);
  assert.equal(eingangLesen(g), null);
  assert.equal(dateiAusArgv(['app', d]), path.resolve(d), 'mit der echten Datei');
});

test('haupt.cjs: Ergebnis des Speicherns, Eingang, Fähigkeit – und weiterhin keine Brücke', () => {
  const h = lies('haupt.cjs');
  assert.match(h, /will-download/); assert.match(h, /setSaveDialogOptions/); assert.match(h, /appdateigespeichert/);
  assert.match(h, /'\/_eingang'/); assert.match(h, /'\/_huelle'/); assert.match(h, /appdateieingang/);
  assert.match(h, /second-instance', \(ev, argv\)/); assert.match(h, /nimmDatei\(process\.argv\)/);
  assert.doesNotMatch(h, /preload/); assert.doesNotMatch(h, /contextBridge|ipcMain/);
});

test('Installer: .json ist bei Windows angemeldet', () => {
  const b = JSON.parse(lies('builder.vorlage.json'));
  assert.ok((b.fileAssociations || []).some((a) => a.ext === 'json'));
});

// Tresor-Ordner (Klaus 07.12.2026): die Hülle liest und schreibt NUR im gewählten Ordner.
test('Tresor-Pfad: nur einfache Teile im gewählten Ordner, keine Verknüpfung nach draußen; Schreiben über eine Nebendatei', () => {
  const { tresorPfad, tresorListe, tresorSchreiben } = require('../paket/windows/pfad.cjs');
  const w = fs.mkdtempSync(path.join(os.tmpdir(), 'tresor-')), draussen = fs.mkdtempSync(path.join(os.tmpdir(), 'draussen-'));
  try {
    assert.equal(tresorPfad(w, 'Mein Rezeptbuch/Sicherungen/a b.json'), path.join(w, 'Mein Rezeptbuch', 'Sicherungen', 'a b.json'));
    for (const r of ['../x.json', 'a/../b.json', '/abs.json', 'a\\b.json', 'C:x.json', '.ver/x.json', 'a//b.json', '', 'a/b.json\0']) assert.equal(tresorPfad(w, r), '', JSON.stringify(r));
    fs.symlinkSync(draussen, path.join(w, 'weg'));
    assert.equal(tresorPfad(w, 'weg/x.json'), '', 'Verknüpfung nach draußen');
    const d = tresorPfad(w, 'Mein Rezeptbuch/Rezepte/Suppe.json'); tresorSchreiben(d, '{"a":1}');
    assert.equal(fs.readFileSync(d, 'utf8'), '{"a":1}');
    fs.writeFileSync(path.join(w, 'Mein Rezeptbuch', 'Rezepte', 'notiz.txt'), 'x');
    assert.deepEqual(tresorListe(path.join(w, 'Mein Rezeptbuch', 'Rezepte')).map((x) => x.name), ['Suppe.json'], 'nur .json, keine Nebendatei');
    assert.deepEqual(tresorListe(path.join(w, 'fehlt')), []);
  } finally { fs.rmSync(w, { recursive: true, force: true }); fs.rmSync(draussen, { recursive: true, force: true }); }
});

// Bons (Klaus 07.12.2026, „Quanto costa?“): Tresor/Bons als .pdf/.txt listen und lesen, nach Bons/erledigt verschieben.
test('Tresor-Bons: Liste nach Endungen, Verschieben nur innerhalb, gleiche Endung, kein Überschreiben', () => {
  const { tresorListe, tresorEndungen, tresorPfad, tresorVerschieben } = require('../paket/windows/pfad.cjs');
  const w = fs.mkdtempSync(path.join(os.tmpdir(), 'tresor-bons-'));
  try {
    fs.mkdirSync(path.join(w, 'Bons')); for (const n of ['a.pdf', 'b.txt', 'c.json', 'd.exe', '.x.pdf']) fs.writeFileSync(path.join(w, 'Bons', n), 'x');
    assert.deepEqual(tresorListe(path.join(w, 'Bons'), tresorEndungen('pdf,txt')).map((x) => x.name).sort(), ['a.pdf', 'b.txt']);
    assert.deepEqual(tresorListe(path.join(w, 'Bons')).map((x) => x.name), ['c.json'], 'Vorgabe weiter nur .json');
    assert.deepEqual(tresorEndungen('exe,pdf'), ['pdf']); assert.deepEqual(tresorEndungen(''), ['json']);
    const von = tresorPfad(w, 'Bons/a.pdf'), nach = tresorPfad(w, 'Bons/erledigt/a.pdf');
    assert.equal(tresorVerschieben(von, nach), ''); assert.ok(fs.existsSync(path.join(w, 'Bons', 'erledigt', 'a.pdf')) && !fs.existsSync(path.join(w, 'Bons', 'a.pdf')));
    assert.equal(tresorVerschieben(tresorPfad(w, 'Bons/b.txt'), tresorPfad(w, 'Bons/erledigt/b.pdf')), 'Endung abgelehnt');
    assert.equal(tresorVerschieben(tresorPfad(w, 'Bons/d.exe'), tresorPfad(w, 'Bons/erledigt/d.exe')), 'Endung abgelehnt');
    fs.writeFileSync(path.join(w, 'Bons', 'a.pdf'), 'y'); assert.equal(tresorVerschieben(tresorPfad(w, 'Bons/a.pdf'), tresorPfad(w, 'Bons/erledigt/a.pdf')), 'Ziel schon da');
    assert.equal(tresorPfad(w, 'Bons/../../x.pdf'), '', 'kein „..“');
    const h = lies('haupt.cjs');
    assert.match(h, /art === 'verschiebe' && m === 'POST'/); assert.match(h, /tresorPfad\(w, u\.searchParams\.get\('von'\)\), nach = tresorPfad\(w, u\.searchParams\.get\('nach'\)\)/, 'beide Pfade geprüft');
    assert.match(h, /m !== 'GET' && !\/\\\.json\$\/i\.test\(ziel\)/, 'schreiben und löschen weiter nur .json');
  } finally { fs.rmSync(w, { recursive: true, force: true }); }
});

test('haupt.cjs: Kochuhr – /_vorn holt das Fenster nach vorn, der Wecker zählt auch verkleinert (Klaus 22.12.2026)', () => {
  const h = lies('haupt.cjs');
  assert.match(h, /u\.pathname === '\/_vorn'\) \{ vorn\(\);/);
  assert.match(h, /function vorn\(\) \{[\s\S]{0,200}restore\(\)[\s\S]{0,120}focus\(\)[\s\S]{0,40}flashFrame\(true\)/);
  assert.match(h, /backgroundThrottling: false/);
  assert.match(h, /vorn: 1/);
  /* Standby (Klaus 22.12.2026): solange die Uhr läuft, geht der PC nicht in den Standby; der Schalter entscheidet, ob der Bildschirm an bleibt */
  assert.match(h, /u\.pathname === '\/_wach'\) return json\(\{ wach: wach\(u\.searchParams\.get\('art'\)\) \}\)/);
  assert.match(h, /powerSaveBlocker\.start\(art === 'bildschirm' \? 'prevent-display-sleep' : 'prevent-app-suspension'\)/);
  assert.match(h, /powerSaveBlocker\.stop\(wachSperre\)/); assert.match(h, /wach: 1/);
  assert.doesNotMatch(h, /preload/); assert.doesNotMatch(h, /contextBridge|ipcMain/);
});
