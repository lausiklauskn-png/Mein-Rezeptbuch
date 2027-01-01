// Probe: Verbinden mit QR-Code. Der Baustein ist byte-gleich mit seinem Pin, und wer weitergeben darf, gibt nur, was er selbst hat.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

test('Baustein und Leser stimmen mit ihrem Pin überein', () => {
  const r = spawnSync(process.execPath, ['tools/verbinden-qr-nachziehen.mjs', '--pruefen'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});
test('beide Dateien und der Baustein liegen im Vorrat', () => {
  const sw = readFileSync('neu/sw.js', 'utf8');
  for (const d of ['./verbinden-qr.mjs', '../kern/abgleich/verbinden-qr.mjs']) assert.ok(sw.includes(`"${d}"`), d);
});
test('der Leser für den QR-Code kommt mit ins Paket von Android und Windows, samt Lizenz', () => {
  const inhalt = JSON.parse(readFileSync('paket/ausgaben.json', 'utf8')).inhalt.map((x) => x.datei);
  for (const d of ['kern/teilen/jsqr/jsQR.js', 'kern/teilen/jsqr/LICENSE']) assert.ok(inhalt.includes(d), d);
});
