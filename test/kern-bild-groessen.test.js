// Proben: bildGroessen (kern/oberflaeche/bild.mjs) hält den Speicher klein (Klaus 08.12.2026: über 30 Fotos in der APK → Absturz).
// Ohne Browser: Leinwand und createImageBitmap sind gestellt und schreiben mit, was mit ihnen geschieht.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bildGroessen, bildAusDatei, atempause } from '../kern/oberflaeche/bild.mjs';

/** Gestellte Welt: jede Leinwand und jedes Bitmap schreibt mit. */
function welt({ kaputt = false } = {}) {
  const log = { leinen: [], bitmaps: [], zuege: [] };
  globalThis.document = { createElement: (t) => {
    assert.equal(t, 'canvas'); const c = { width: 300, height: 150, getContext: () => ({ fillRect() {}, drawImage: (q, x, y, w, h) => log.zuege.push({ q, ziel: c, w, h, offen: log.bitmaps.filter((b) => !b.zu).length, belegt: log.leinen.filter((l) => l !== c && l !== q && l.width > 0).length }) }),
      toDataURL: (typ) => { if (typ === 'image/webp') return 'data:image/webp;base64,AA'; if (kaputt) throw new Error('kaputt'); return `data:image/jpeg;base64,${c.width}x${c.height}`; } };
    log.leinen.push(c); return c; } };
  globalThis.createImageBitmap = async () => { const b = { width: 4000, height: 3000, zu: false, close() { b.zu = true; } }; log.bitmaps.push(b); return b; };
  return log;
}
const datei = () => new Blob([new Uint8Array(10)], { type: 'image/jpeg' });

test('je Kante ein Bild in der gewünschten Größe und Reihenfolge, auch wenn die kleine zuerst genannt ist', async () => {
  welt(); assert.deepEqual(await bildGroessen(datei(), [1600, 320]), ['data:image/jpeg;base64,1600x1200', 'data:image/jpeg;base64,320x240']);
  welt(); assert.deepEqual(await bildGroessen(datei(), [320, 1600]), ['data:image/jpeg;base64,320x240', 'data:image/jpeg;base64,1600x1200']);
});
test('das dekodierte Foto ist zu, bevor die kleinere Kante entsteht; sie kommt aus der Leinwand davor, nicht aus dem Foto', async () => {
  const log = welt(); await bildGroessen(datei(), [1600, 320]);
  assert.equal(log.zuege.length, 2);
  assert.equal(log.zuege[0].q, log.bitmaps[0], 'die große Kante aus dem Foto');
  assert.equal(log.zuege[1].offen, 0, 'beim zweiten Zeichnen ist das Foto schon zu');
  assert.equal(log.zuege[1].q, log.zuege[0].ziel, 'die kleine Kante aus der großen Leinwand');
});
test('bei drei Kanten ist die größte Leinwand schon frei, während die kleinste entsteht (nur zwei belegt zugleich)', async () => {
  const log = welt(); const aus = await bildGroessen(datei(), [1600, 800, 320]);
  assert.deepEqual(aus.map((u) => u.split(',')[1]), ['1600x1200', '800x600', '320x240']);
  assert.equal(log.zuege[2].belegt, 0, 'außer Quelle und Ziel ist keine Leinwand belegt');
});
test('jede Leinwand ist danach 0 × 0 (freigegeben), und das Foto ist zu', async () => {
  const log = welt(); await bildGroessen(datei(), [1600, 320]);
  assert.equal(log.leinen.length, 2); assert.ok(log.leinen.every((c) => c.width === 0 && c.height === 0), JSON.stringify(log.leinen.map((c) => [c.width, c.height])));
  assert.ok(log.bitmaps.every((b) => b.zu));
});
test('auch wenn das Schreiben scheitert: Foto zu, Leinwand frei', async () => {
  const log = welt({ kaputt: true }); await assert.rejects(bildGroessen(datei(), [1600, 320]));
  assert.ok(log.bitmaps.every((b) => b.zu)); assert.ok(log.leinen.every((c) => c.width === 0 && c.height === 0));
});
test('eine fremde Leinwand (PDF-Seite) wird gelesen, aber weder geschlossen noch geleert', async () => {
  const log = welt(); let zu = false; const seite = { width: 1191, height: 1684, close() { zu = true; } };
  const [g, k] = await bildGroessen(seite, [1600, 320]);
  assert.equal(g, 'data:image/jpeg;base64,1132x1600'); assert.equal(k, 'data:image/jpeg;base64,226x320');
  assert.equal(zu, false); assert.deepEqual([seite.width, seite.height], [1191, 1684]); assert.equal(log.zuege[0].q, seite);
});
test('atempause gibt die Hand ab: ein Zeitgeber, der vorher wartete, läuft vorher (nicht nur ein Mikroschritt)', async () => {
  let zeitgeber = false; setTimeout(() => { zeitgeber = true; }, 0);
  await atempause(); assert.equal(zeitgeber, true);
});
test('bildAusDatei (Rezeptbild, Platz sparen) gibt seine Leinwand danach frei', async () => {
  const log = welt(); assert.equal(await bildAusDatei(datei()), 'data:image/webp;base64,AA');
  assert.equal(log.leinen.length, 1); assert.deepEqual([log.leinen[0].width, log.leinen[0].height], [0, 0]); assert.ok(log.bitmaps[0].zu);
});
