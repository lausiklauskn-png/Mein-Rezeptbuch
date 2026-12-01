// Update-Fähnchen (Kern oberflaeche/update-fahne, Klaus 01.12.2026): mit gestellter Brücke statt echtem Plugin.
import test from 'node:test';
import assert from 'node:assert/strict';
import { updateFahne, RUHE_OK } from '../kern/oberflaeche/update-fahne.mjs';

const welt = (plugin) => ({ Capacitor: { isNativePlatform: () => true, Plugins: plugin ? { DoUpdates: plugin } : {} } });
test('ohne Plugin (PWA, Windows): kein Update-Weg, kein Fähnchen', async () => {
  const u = updateFahne({ w: welt(null), start: false });
  assert.equal(u.da(), false); assert.equal(await u.pruefen(true), null); assert.equal(u.text(), '');
});
test('neue Fassung auf dem Server: Fähnchen „Update X.Y.Z“, Tipp lädt und installiert', async () => {
  let installiert = 0, neu = 0; const meld = [];
  const u = updateFahne({ w: welt({ pruefen: async () => ({ neu: '0.23.0' }), installieren: async () => { installiert++; return {}; } }), start: false, beiAenderung: () => neu++, melde: (t) => meld.push(t) });
  await u.pruefen(false); assert.equal(u.text(), 'Update 0.23.0'); assert.ok(neu > 0);
  await u.laden(); assert.equal(installiert, 1); assert.equal(u.text(), 'Update 0.23.0'); assert.deepEqual(meld, []);
});
test('nicht eingerichtet (kein Schlüssel im Manifest): still kein Fähnchen, laut eine Meldung', async () => {
  const meld = [];
  const u = updateFahne({ w: welt({ pruefen: async () => { throw { code: 'UPDATE_NICHT_EINGERICHTET' }; } }), start: false, melde: (t) => meld.push(t) });
  await u.pruefen(false); assert.equal(u.text(), ''); assert.deepEqual(meld, []);
  await u.pruefen(true); assert.match(meld[0], /nicht eingerichtet/);
});
test('still höchstens alle 15 Minuten, laut immer; aktuell → kein Fähnchen', async () => {
  let t = 0, n = 0;
  const u = updateFahne({ w: welt({ pruefen: async () => { n++; return { aktuell: true }; } }), start: false, jetzt: () => t });
  await u.pruefen(false); await u.pruefen(false); assert.equal(n, 1);
  t = RUHE_OK + 1; await u.pruefen(false); assert.equal(n, 2);
  await u.pruefen(true); assert.equal(n, 3); assert.equal(u.text(), '');
});
test('Laden scheitert (Prüfung der Datei): Fähnchen weg, Meldung', async () => {
  const meld = [];
  const u = updateFahne({ w: welt({ pruefen: async () => ({ neu: '0.23.0' }), installieren: async () => { throw { code: 'UPDATE_BESCHAEDIGT' }; } }), start: false, melde: (t) => meld.push(t) });
  await u.pruefen(false); await u.laden(); assert.equal(u.text(), ''); assert.match(meld[0], /nicht geladen/);
});
