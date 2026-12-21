// Proben: Spracheingabe des Geräts in der Android-App (Paket L, Klaus 21.12.2026). Die Brücke (Capacitor.Plugins.Sprache) ist nachgestellt:
// Vorgabe in der APK ist das Gerät, der Text kommt im Feld an, Zwischenergebnisse ersetzen sich, Fehler werden ein Satz, ohne Erkenner der
// eigene Satz, stopp() lässt das Gehörte noch ankommen, ohne Plugin (ältere APK, Browser) bleibt es beim bisherigen Weg.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spracheBruecke, geraetSprache, geraetVerfuegbar, browserErkennung, diktatMoeglich, diktiere, diktat, diktatAus, fehlerArt, fehlerText } from '../kern/oberflaeche/diktat.mjs';

const tick = () => new Promise((r) => setTimeout(r, 0));
const ticks = async (n = 5) => { for (let i = 0; i < n; i++) await tick(); };
/* Nachgestelltes Plugin „Sprache“: hoeren() wartet, bis die Probe sagt/fehlt; zwischen() meldet ein Zwischenergebnis. */
function plugin({ da = true } = {}) {
  const P = { aufrufe: [], hoerer: {}, offen: null, halts: 0, abbr: 0,
    addListener(n, f) { P.hoerer[n] = f; return Promise.resolve({ remove() { delete P.hoerer[n]; } }); },
    hoeren(o) { P.aufrufe.push(o); return new Promise((gut, schlecht) => { P.offen = { gut, schlecht }; }); },
    halt() { P.halts++; return Promise.resolve(); }, abbrechen() { P.abbr++; if (P.offen) { const o = P.offen; P.offen = null; o.schlecht(Object.assign(new Error('aborted'), { code: 'aborted' })); } return Promise.resolve(); },
    verfuegbar() { return Promise.resolve({ da, offline: true }); },
    zwischen(t) { if (P.hoerer.zwischen) P.hoerer.zwischen({ text: t }); },
    sage(t) { const o = P.offen; P.offen = null; o.gut({ text: t }); },
    fehle(code) { const o = P.offen; P.offen = null; o.schlecht(Object.assign(new Error(code), { code })); } };
  return P;
}
const apk = (P) => ({ Capacitor: { isNativePlatform: () => true, Plugins: P ? { Sprache: P } : {} } });
function feldMit(wert = '') { return { tagName: 'INPUT', value: wert, selectionStart: wert.length, selectionEnd: wert.length, isConnected: true, setSelectionRange(a, b) { this.selectionStart = a; this.selectionEnd = b; }, dispatchEvent() { return true; } }; }
function alsApk(P, f) { const alt = globalThis.Capacitor; globalThis.Capacitor = apk(P).Capacitor; return Promise.resolve().then(f).finally(() => { diktatAus(); if (alt === undefined) delete globalThis.Capacitor; else globalThis.Capacitor = alt; }); }

test('Brücke: nur in der APK mit Plugin; Browser, Windows und ältere APK ohne Plugin → null', () => {
  const P = plugin();
  assert.equal(spracheBruecke(apk(P)), P);
  assert.equal(spracheBruecke(apk(null)), null, 'ältere APK ohne Plugin');
  assert.equal(spracheBruecke({ Capacitor: { isNativePlatform: () => false, Plugins: { Sprache: P } } }), null, 'kein natives Gerät');
  assert.equal(spracheBruecke({}), null);
  assert.equal(geraetSprache(P), geraetSprache(P), 'eine Klasse je Plugin');
  assert.equal(geraetSprache(null), null);
});

test('Vorgabe in der APK ist das Gerät: diktatMoeglich() ohne Browser-Erkennung, der Text des Plugins steht im Feld', async () => {
  const P = plugin();
  await alsApk(P, async () => {
    assert.equal(typeof browserErkennung(), 'undefined', 'Node hat keine Browser-Erkennung');
    assert.ok(diktatMoeglich(), 'mit Plugin geht Spracheingabe');
    const f = feldMit(), stand = [];
    diktat(f, 'de', (an) => stand.push(an));
    await ticks();
    assert.equal(P.aufrufe.length, 1); assert.equal(P.aufrufe[0].sprache, 'de-DE', 'Sprache der Oberfläche'); assert.equal(P.aufrufe[0].offline, true, 'offline, wenn möglich');
    P.zwischen('zwei Eier'); assert.equal(f.value, 'Zwei Eier', 'Zwischenergebnis steht da');
    P.zwischen('zwei Eier und Mehl'); assert.equal(f.value, 'Zwei Eier und Mehl', 'Zwischenergebnisse ersetzen sich');
    P.sage('zwei Eier und Mehl Punkt'); await ticks();
    assert.equal(f.value, 'Zwei Eier und Mehl.', 'Endergebnis mit Satzzeichen-Befehl');
    assert.deepEqual(stand, [true, false], 'hört zu, dann nicht mehr (ein Satz im einzeiligen Feld)');
  });
});

test('Sprache: englische Oberfläche → en-US an das Gerät', async () => {
  const P = plugin();
  await alsApk(P, async () => { diktat(feldMit(), 'en', () => {}); await ticks(); assert.equal(P.aufrufe[0].sprache, 'en-US'); P.sage(''); await ticks(); });
});

test('Fehler des Geräts werden ein Satz: keine Erlaubnis, kein Netz; ohne Erkenner der eigene Satz mit dem Weg zu Whisper', async () => {
  for (const [code, art] of [['not-allowed', 'erlaubnis'], ['network', 'netz'], ['language-not-supported', 'sprache'], ['kein-erkenner', 'geraet']]) {
    const P = plugin();
    await alsApk(P, async () => {
      const gesagt = []; const f = feldMit('');
      diktiere(f, { sprache: 'de', beiFehler: (satz, a) => gesagt.push([a, satz]) }); await ticks();
      P.fehle(code); await ticks();
      assert.equal(gesagt.length, 1, code); assert.equal(gesagt[0][0], art, code); assert.equal(f.value, '', 'nichts geschrieben');
    });
  }
  assert.equal(fehlerArt('kein-erkenner'), 'geraet');
  assert.match(fehlerText('kein-erkenner', 'de'), /keine Spracheingabe eingerichtet.*Whisper/);
  assert.match(fehlerText('kein-erkenner', 'en'), /No voice input is set up.*Whisper/);
});

test('stopp(): das Gerät hält an, das Gehörte kommt noch an; abbrechen() schreibt nichts und meldet keinen Fehler', async () => {
  const P = plugin();
  await alsApk(P, async () => {
    const f = feldMit(), d = diktiere(f, { sprache: 'de', dauer: true }); await ticks();
    P.zwischen('Salz'); d.stopp(); assert.equal(P.halts, 1, 'halt an das Gerät');
    P.sage('Salz und Pfeffer'); await ticks(); assert.equal(f.value, 'Salz und Pfeffer');
    assert.equal(P.aufrufe.length, 1, 'kein Wiederanlauf nach stopp()');
  });
  const Q = plugin();
  await alsApk(Q, async () => {
    const gesagt = [], f = feldMit(), d = diktiere(f, { sprache: 'de', dauer: true, beiFehler: (s) => gesagt.push(s) }); await ticks();
    d.abbrechen(); await ticks();
    assert.equal(Q.abbr, 1); assert.deepEqual(gesagt, []); assert.equal(f.value, '');
  });
});

test('Dauer-Diktat (Notizfeld): nach jedem Satz hört das Gerät wieder zu, der Text schließt an', async () => {
  const P = plugin();
  await alsApk(P, async () => {
    const f = { ...feldMit(), tagName: 'TEXTAREA' }; diktiere(f, { sprache: 'de' }); await ticks();
    P.sage('erst die Butter'); await ticks(); assert.equal(P.aufrufe.length, 2, 'Wiederanlauf');
    P.sage('dann der Zucker'); await ticks(); assert.equal(f.value, 'Erst die Butter dann der Zucker');
  });
});

test('Verfügbarkeit: { da, offline } vom Plugin; ohne Plugin null; ein Fehler gilt als „kein Erkenner“', async () => {
  assert.deepEqual(await geraetVerfuegbar(plugin()), { da: true, offline: true });
  assert.deepEqual(await geraetVerfuegbar(plugin({ da: false })), { da: false, offline: true });
  assert.equal(await geraetVerfuegbar(null), null);
  assert.deepEqual(await geraetVerfuegbar({ verfuegbar: () => Promise.reject(new Error('x')) }), { da: false, offline: false });
});

test('Ohne Plugin (Browser, ältere APK): die Vorgabe bleibt die Browser-Erkennung', async () => {
  await alsApk(null, async () => { assert.equal(diktatMoeglich(), false, 'Node ohne Browser-Erkennung und ohne Plugin'); });
  class B { start() {} stop() {} abort() {} }
  const alt = globalThis.webkitSpeechRecognition; globalThis.webkitSpeechRecognition = B;
  try { assert.equal(browserErkennung(), B); assert.ok(diktatMoeglich()); } finally { if (alt === undefined) delete globalThis.webkitSpeechRecognition; else globalThis.webkitSpeechRecognition = alt; }
});

test('Klasse direkt: abort() meldet keinen Fehler, nur das Ende; ein echter Fehler kommt als onerror mit dem Code', async () => {
  const P = plugin(), K = geraetSprache(P), e = new K(), log = [];
  e.onerror = (x) => log.push('fehler:' + x.error); e.onend = () => log.push('ende'); e.onresult = () => log.push('ergebnis');
  e.start(); await ticks(); e.abort(); await ticks();
  assert.deepEqual(log, ['ende'], 'abort: kein onerror');
  const Q = plugin(), f = new (geraetSprache(Q))(), log2 = [];
  f.onerror = (x) => log2.push('fehler:' + x.error); f.onend = () => log2.push('ende');
  f.start(); await ticks(); Q.fehle('no-speech'); await ticks();
  assert.deepEqual(log2, ['fehler:no-speech', 'ende']);
});
