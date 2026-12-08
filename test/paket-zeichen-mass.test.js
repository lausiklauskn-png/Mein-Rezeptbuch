// App-Zeichen (Klaus 08.12.2026, Wahl B): die Zeichnung im Vordergrund füllt mit ihrer längeren Seite 56 % der Kante (± 1,5 %).
// Vorher 47 % – auf dem Startbildschirm winzig neben anderen Apps; 63 % lief in Samsungs Squircle-Maske an den Rand (Vorschau).
// Gemessen am Alpha-Kanal der fertigen PNG (Deckkraft > 16 wie im Bauer tools/zeichen-bauen.py). Am Gerät nicht gemessen.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs'; import { inflateSync } from 'node:zlib';
function rahmen(datei) {   // PNG, 8 Bit RGBA, ohne Zeilensprung → Rahmen der Pixel mit Alpha > 16
  const b = readFileSync(datei); let i = 8, w = 0, h = 0, typ = 0, tiefe = 0; const daten = [];
  while (i < b.length) { const n = b.readUInt32BE(i), art = b.toString('ascii', i + 4, i + 8), d = b.subarray(i + 8, i + 8 + n);
    if (art === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); tiefe = d[8]; typ = d[9]; assert.equal(d[12], 0, 'ohne Zeilensprung'); }
    if (art === 'IDAT') daten.push(d); i += 12 + n; }
  assert.equal(tiefe, 8); assert.equal(typ, 6, datei + ': RGBA erwartet');
  const roh = inflateSync(Buffer.concat(daten)), bpp = 4, zl = w * bpp, px = Buffer.alloc(h * zl);
  for (let y = 0; y < h; y++) { const f = roh[y * (zl + 1)], z = roh.subarray(y * (zl + 1) + 1, (y + 1) * (zl + 1));
    for (let x = 0; x < zl; x++) { const a = x >= bpp ? px[y * zl + x - bpp] : 0, o = y ? px[(y - 1) * zl + x] : 0, c = y && x >= bpp ? px[(y - 1) * zl + x - bpp] : 0;
      const p = a + o - c, pa = Math.abs(p - a), pb = Math.abs(p - o), pc = Math.abs(p - c);
      px[y * zl + x] = (z[x] + [0, a, o, (a + o) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? o : c][f]) & 255; } }
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[y * zl + x * 4 + 3] > 16) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return { w, h, breite: x1 - x0 + 1, hoehe: y1 - y0 + 1, mitte: [(x0 + x1) / 2, (y0 + y1) / 2] };
}
const ZEICHEN = ['paket/zeichen/rezeptbuch', 'paket/zeichen/mixarium-voll', 'paket/zeichen/mixarium-store'].filter((d) => existsSync(d + '/icon-foreground.png'));
test('App-Zeichen: es gibt etwas zu messen', () => assert.ok(ZEICHEN.length >= 1, 'kein Zeichen gefunden'));
for (const d of ZEICHEN) test(`App-Zeichen ${d}: die Zeichnung füllt 56 % der Kante, mittig`, () => {
  const r = rahmen(d + '/icon-foreground.png'), anteil = Math.max(r.breite, r.hoehe) / r.w;
  assert.equal(r.w, 1024); assert.equal(r.h, 1024);
  assert.ok(Math.abs(anteil - 0.56) <= 0.015, `längere Seite ${Math.max(r.breite, r.hoehe)} px = ${(anteil * 100).toFixed(1)} % der Kante, erwartet 56 %`);
  assert.ok(Math.abs(r.mitte[0] - 511.5) <= 4 && Math.abs(r.mitte[1] - 511.5) <= 4, 'mittig: ' + r.mitte);
});
