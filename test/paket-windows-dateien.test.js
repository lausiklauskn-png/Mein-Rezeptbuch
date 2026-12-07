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
