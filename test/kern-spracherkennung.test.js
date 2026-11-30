// Proben: Kern oberflaeche/spracherkennung.mjs – die Rechnungen ohne Browser und die Erkennung zum Einstecken (mit nachgestelltem Modell).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STUFEN, STUFEN_FOLGE, ladeGroesse, mb, speicherUrteil, wegFuer, GOOGLE_VORZUG, whisperSprache, pegel, istStille, auf16k, woerter, trefferquote,
  PROBESAETZE, probesatz, urteilText, geraetErkennung } from '../kern/oberflaeche/spracherkennung.mjs';
import { SPRECH_SPRACHEN } from '../kern/oberflaeche/diktat.mjs';

test('Stufen: drei, jede mit festem Stand (40 Hex) und zwei Dateien mit SHA-256 (64 Hex) und Größe', () => {
  assert.deepEqual(STUFEN_FOLGE, ['klein', 'mittel', 'gross']);
  for (const s of STUFEN_FOLGE) {
    assert.match(STUFEN[s].revision, /^[0-9a-f]{40}$/);
    const d = Object.entries(STUFEN[s].dateien); assert.equal(d.length, 2);
    for (const [, [sha, n]] of d) { assert.match(sha, /^[0-9a-f]{64}$/); assert.ok(n > 1e6); }
  }
  assert.equal(mb(ladeGroesse('klein')), 77); assert.equal(mb(ladeGroesse('mittel')), 249); assert.equal(mb(ladeGroesse('gross')), 1085);
  assert.ok(ladeGroesse('klein') < ladeGroesse('mittel') && ladeGroesse('mittel') < ladeGroesse('gross'));
});

test('Speicher-Urteil: nur aus dem Wert des Browsers; ohne Wert „unbekannt“, nie geraten', () => {
  assert.equal(speicherUrteil('mittel', 8), 'passt'); assert.equal(speicherUrteil('mittel', 4), 'passt');
  assert.equal(speicherUrteil('mittel', 2), 'knapp'); assert.equal(speicherUrteil('mittel', 1), 'zu-wenig');
  assert.equal(speicherUrteil('gross', 4), 'knapp'); assert.equal(speicherUrteil('klein', 2), 'passt');
  for (const x of [undefined, null, 0, NaN, 'x']) assert.equal(speicherUrteil('mittel', x), 'unbekannt');
  assert.match(urteilText('unbekannt', null, 'de'), /nennt keinen Wert/);
  assert.match(urteilText('knapp', 4, 'de'), /4 GB · knapp/);
});

test('Weg je Sprache: Google ohne geladene Stufe oder ohne Wahl; Paschtu von Haus aus Google; eigene Wahl je Sprache gewinnt', () => {
  assert.equal(wegFuer('ru-RU', { weg: 'geraet' }, false), 'google');
  assert.equal(wegFuer('ru-RU', { weg: 'google' }), 'google');
  assert.equal(wegFuer('ru-RU', { weg: 'geraet' }), 'geraet');
  assert.ok(GOOGLE_VORZUG.has('ps')); assert.equal(wegFuer('ps-AF', { weg: 'geraet' }), 'google');
  assert.equal(wegFuer('ps-AF', { weg: 'geraet', jeSprache: { ps: 'geraet' } }), 'geraet');
  assert.equal(wegFuer('ar-SA', { weg: 'geraet', jeSprache: { ar: 'google' } }), 'google');
  assert.equal(whisperSprache('de-DE'), 'de'); assert.equal(whisperSprache('zh-CN'), 'zh'); assert.equal(whisperSprache(''), 'de');
});

test('Stille: ein leiser Ton ist Stille, ein lauter nicht; leer ist Stille', () => {
  const ton = (amp, sek = 1) => Float32Array.from({ length: 16000 * sek }, (_, i) => amp * Math.sin(i / 5));
  assert.ok(istStille(new Float32Array(48000))); assert.ok(istStille(new Float32Array(0))); assert.ok(istStille(null));
  assert.ok(istStille(ton(0.005))); assert.ok(!istStille(ton(0.2)));
  const kurz = new Float32Array(48000); kurz.set(ton(0.3, 1).subarray(0, 800), 20000);   /* 50 ms Sprechen in 3 s Ruhe */
  assert.ok(!istStille(kurz), 'auch ein kurzes lautes Stück zählt'); assert.ok(pegel(kurz) > 0.1);
});

test('Umrechnung auf 16 kHz: Länge stimmt, ein Gleichwert bleibt, 16 kHz bleibt unverändert', () => {
  const a = new Float32Array(44100).fill(0.25), b = auf16k(a, 44100);
  assert.equal(b.length, 16000); assert.ok(b.every((x) => Math.abs(x - 0.25) < 1e-6));
  const c = Float32Array.from([0.1, 0.2, 0.3]); assert.deepEqual([...auf16k(c, 16000)], [...c]); assert.notEqual(auf16k(c, 16000), c);
  assert.equal(auf16k(new Float32Array(8000), 8000).length, 16000);
  assert.equal(auf16k(null, 48000).length, 0);
});

test('Trefferquote nach Vorkommen (Kern 0.36.0): Satzzeichen und Groß/klein zählen nicht; Zahlwörter angeglichen; Fehler = fehlt; Chinesisch je Zeichen', () => {
  const s = 'Für 4 Personen 250 Gramm Mehl.';
  assert.deepEqual(trefferquote(s, 'für 4 personen, 250 gramm mehl'), { quote: 1, fehler: 0, woerter: 6, getroffen: 6 });
  assert.equal(trefferquote(s, 'Für vier Personen 250 Gramm Mehl').fehler, 0, 'vier = 4');
  assert.equal(trefferquote(s, 'Für 4 Personen 250 Mehl').fehler, 1);
  assert.equal(trefferquote(s, 'Für 4 Personen 250 Gramm Mehl und Salz').fehler, 0, 'zusätzliche Wörter ziehen nichts ab');
  assert.equal(trefferquote(s, '').quote, 0); assert.equal(trefferquote('', '').quote, 1);
  assert.ok(trefferquote(s, 'ganz etwas anderes und noch viel mehr Wörter hier').quote === 0, 'nie unter 0');
  assert.deepEqual(woerter('用180度烤20分钟。', 'zh'), ['用', '1', '8', '0', '度', '烤', '2', '0', '分', '钟']);
  assert.equal(trefferquote('Бег на среднюю дистанцию', 'бег на среднюю дистанцию', 'ru').quote, 1);
});

test('Probesätze: jede Sprache des Diktats hat zwei Sätze für Küche und Bar; der Kreis läuft; unbekannt → Deutsch', () => {
  const codes = SPRECH_SPRACHEN.map(([c]) => c.split('-')[0]);
  for (const art of ['kueche', 'bar']) for (const k of codes) { assert.equal(PROBESAETZE[art][k]?.length, 2, `${art} ${k}`); for (const t of PROBESAETZE[art][k]) assert.ok(t.length > 20); }
  assert.equal(probesatz('ru-RU', 2), PROBESAETZE.kueche.ru[0]); assert.equal(probesatz('ru', -1), PROBESAETZE.kueche.ru[1]);
  assert.equal(probesatz('ja', 0), PROBESAETZE.kueche.de[0]); assert.equal(probesatz('de', 0, 'bar'), PROBESAETZE.bar.de[0]);
});

test('Erkennung zum Einstecken: Ruhe → no-speech ohne Modell; Mikrofon gesperrt → not-allowed; immer ein Ende', async () => {
  const lauf = (aufnahme) => new Promise((fertig) => { const K = geraetErkennung({ aufnahme }), e = new K(), ev = [];
    e.onresult = (x) => ev.push(['result', x]); e.onerror = (x) => ev.push(['error', x.error]); e.onend = () => fertig(ev); e.start(); });
  const ruhe = await lauf(() => ({ fertig: Promise.resolve({ audio: new Float32Array(48000), rate: 16000 }), stopp() {} }));
  assert.deepEqual(ruhe, [['error', 'no-speech']]);
  const gesperrt = await lauf(() => ({ fertig: Promise.reject(Object.assign(new Error('x'), { name: 'NotAllowedError' })), stopp() {} }));
  assert.deepEqual(gesperrt, [['error', 'not-allowed']]);
  const ohne = await lauf(() => ({ fertig: Promise.reject(Object.assign(new Error('x'), { name: 'NotFoundError' })), stopp() {} }));
  assert.deepEqual(ohne, [['error', 'audio-capture']]);
  /* abort vor dem Ende: kein Ergebnis, kein Fehler, aber ein Ende */
  const ab = await new Promise((fertig) => { let gut; const K = geraetErkennung({ aufnahme: () => ({ fertig: new Promise((g) => { gut = g; }), stopp() { gut({ audio: Float32Array.from({ length: 16000 }, () => 0.5), rate: 16000 }); } }) });
    const e = new K(), ev = []; e.onresult = () => ev.push('result'); e.onerror = () => ev.push('error'); e.onend = () => fertig(ev); e.start(); setTimeout(() => e.abort(), 5); });
  assert.deepEqual(ab, []);
});
