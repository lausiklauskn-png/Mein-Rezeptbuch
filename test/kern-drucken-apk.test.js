// Proben: Drucken in der Android-App und das Buch in Teilen (Paket A, Klaus 08.12.2026, APK 0.28.2).
// Befund: „Buch als PDF“ mit 42 Rezepten zeigte über 300 s „Buch wird gesetzt …“, dann Abbruch, kein Druckfenster; Drucken aus dem
// Rezept ging auch nicht. In der Android-WebView ist window.print() stumm, afterprint kommt nie, drucke() wartete die Frist von 10 min.
// Hier: drucke() mit gestellter APK-Brücke (Capacitor) und mit gestelltem Browser-Dokument; buchTeile() an den 42 Startrezepten.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as druck from '../kern/ausgabe/druck.mjs';
const { drucke } = druck, druckName = (h) => druck.druckName(h), DRUCK_STUECK = druck.DRUCK_STUECK ?? 1 << 20;
import * as buch from '../kern/ausgabe/buch.mjs';

/** Eine gestellte APK: Capacitor mit nativePromise. mitPlugin=false: eine ältere APK, die „Drucken“ nicht kennt. */
function apk({ mitPlugin = true, mitVerfuegbar = true, druckFehler = null } = {}) {
  const rufe = [], datei = new Map();
  const Capacitor = {
    isNativePlatform: () => true,
    nativePromise: async (plugin, methode, o) => {
      rufe.push({ plugin, methode, o });
      if (plugin !== 'Drucken') throw new Error('falsches Plugin');
      if (!mitPlugin) throw Object.assign(new Error('"Drucken" plugin is not implemented on android'), { code: 'UNIMPLEMENTED' });
      if (methode === 'beginne') { const id = 'a' + datei.size; datei.set(id, ''); return { id }; }
      if (methode === 'teil') { datei.set(o.id, datei.get(o.id) + o.text); return {}; }
      if (methode === 'drucke') { if (druckFehler) throw new Error(druckFehler); return { art: 'geoeffnet' }; }
      throw new Error('unbekannt ' + methode);
    },
  };
  if (mitVerfuegbar) Capacitor.isPluginAvailable = (n) => mitPlugin && n === 'Drucken';
  return { fenster: { Capacitor }, rufe, datei };
}
/** Ein Dokument, dessen print() wie in der Android-WebView stumm bleibt: kein Dialog, kein afterprint. */
function stummesDokument() {
  const rahmen = [];
  const dok = { activeElement: null, querySelectorAll: () => rahmen.filter((r) => r.da),
    createElement: () => { const hoerer = {}, w = { addEventListener: () => {}, focus: () => {}, print: () => {} };
      const r = { da: false, attr: {}, contentWindow: w, setAttribute: (k, v) => { r.attr[k] = v; }, addEventListener: (n, f) => { hoerer[n] = f; }, remove: () => { r.da = false; } };
      r.lade = () => hoerer.load && hoerer.load(); rahmen.push(r); return r; },
    body: { appendChild: (r) => { r.da = true; setTimeout(() => r.lade(), 0); } } };
  return { dok, rahmen };
}
const binnen = (p, ms) => Promise.race([p.then(() => 'erfuellt', (f) => 'abgelehnt: ' + f.message), new Promise((r) => setTimeout(() => r('hängt'), ms))]);

test('APK · das Dokument geht ans Plugin „Drucken“ (beginne, Stücke, drucke mit Namen), nicht an window.print()', async () => {
  const a = apk(), html = '<!DOCTYPE html><html><head><title>Kartoffel &amp; Suppe</title></head><body>' + 'x'.repeat(DRUCK_STUECK * 2 + 17) + '</body></html>';
  const { dok, rahmen } = stummesDokument();
  const erg = await drucke(html, { dokument: dok, fenster: a.fenster });
  assert.equal(erg?.art, 'geoeffnet');
  assert.deepEqual(a.rufe.map((r) => r.methode), ['beginne', 'teil', 'teil', 'teil', 'drucke'], 'in Stücken, kein riesiger Aufruf');
  assert.ok(a.rufe.every((r) => r.methode !== 'teil' || r.o.text.length <= DRUCK_STUECK), 'kein Stück über DRUCK_STUECK');
  assert.equal(a.datei.get('a0'), html, 'in der Zwischendatei steht genau das Dokument');
  assert.equal(a.rufe.at(-1).o.name, 'Kartoffel & Suppe', 'der Druckauftrag heißt wie der <title>');
  assert.equal(rahmen.length, 0, 'in der APK kein Rahmen (window.print() ist dort stumm)');
});

test('APK ohne Plugin (ältere Fassung): Ablehnung unter 1 s mit klarem Satz statt 10 Minuten Warten', async () => {
  for (const art of [{ mitPlugin: false }, { mitPlugin: false, mitVerfuegbar: false }]) {
    const a = apk(art), { dok } = stummesDokument(), t0 = Date.now();
    const r = await binnen(drucke('<title>x</title>', { dokument: dok, fenster: a.fenster }), 1000);
    assert.match(r, /^abgelehnt: .*kann noch nicht drucken/, JSON.stringify(art) + ' → ' + r); assert.ok(Date.now() - t0 < 1000);
  }
  const en = await binnen(drucke('<title>x</title>', { fenster: apk({ mitPlugin: false }).fenster, sprache: 'en' }), 1000);
  assert.match(en, /cannot print yet/);
});

test('APK · ein Fehler des Plugins kommt als Fehler an (nicht als „geöffnet“)', async () => {
  const r = await binnen(drucke('<title>x</title>', { fenster: apk({ druckFehler: 'kein PrintManager' }).fenster }), 1000);
  assert.match(r, /^abgelehnt: Drucken ging nicht: kein PrintManager/);
});

test('Browser · print() stumm (kein afterprint): der Aufrufer ist sofort frei, der Rahmen bleibt bis zur Frist', async () => {
  const { dok, rahmen } = stummesDokument();
  const r = await binnen(drucke('<p>x</p>', { dokument: dok, fenster: {}, nachlauf: 0, frist: 400 }), 200);
  assert.equal(r, 'erfuellt', 'nicht bis zur Frist warten');
  assert.equal(rahmen[0].da, true, 'der Rahmen steht noch (der Dialog könnte offen sein)');
  await new Promise((x) => setTimeout(x, 450)); assert.equal(rahmen[0].da, false, 'nach der Frist ist er weg');
});

test('druckName: <title> entschärft zurück, sonst „Dokument“', () => {
  assert.equal(druckName('<title>A &lt;b&gt; &quot;c&quot;</title>'), 'A <b> "c"'); assert.equal(druckName('<p>x</p>'), 'Dokument');
});

// ───────────── das Buch in Teilen ─────────────

const START = JSON.parse(readFileSync(new URL('../neu/start-rezepte.json', import.meta.url), 'utf8'));
const KATS = (START.kategorien?.folge || []).map((id) => ({ id, name: id }));

test('Buch · 42 Startrezepte → 2 Teile (25 + 17), „Teil n/m“ im Titel, Nummern laufen weiter, gesetzt unter 2 s', () => {
  assert.equal(typeof buch.buchTeile, 'function', 'buchTeile fehlt');
  const rs = START.recipes, t0 = Date.now(), teile = buch.buchTeile(rs, { titel: 'Mein Rezeptbuch', kategorien: KATS, datum: '8. Dezember 2026' }), ms = Date.now() - t0;
  assert.ok(ms < 2000, ms + ' ms');
  assert.equal(teile.length, 2); assert.deepEqual(teile.map((x) => [x.von, x.bis, x.anzahl]), [[1, 25, 25], [26, 42, 17]]);
  assert.deepEqual(teile.map((x) => x.titel), ['Mein Rezeptbuch – Teil 1/2', 'Mein Rezeptbuch – Teil 2/2']);
  assert.equal(druckName(teile[1].html), 'Mein Rezeptbuch – Teil 2/2', 'der Druckauftrag trägt den Teil');
  assert.match(teile[1].html, /Rezepte 26–42/); assert.match(teile[1].html, /id="r26"/); assert.doesNotMatch(teile[1].html, /id="r1"/);
  assert.equal((teile[0].html.match(/<article class="rezept"/g) || []).length, 25); assert.equal((teile[1].html.match(/<article class="rezept"/g) || []).length, 17);
  assert.ok(teile.every((x) => x.groesse === buch.buchGroesse(x.html)), 'die Größe ist genannt');
  const ganz = buch.buchInhalt(rs, { kategorien: KATS }), folge = ganz.gruppen.flatMap((g) => g.rezepte.map((e) => e.uid));
  const inTeilen = teile.flatMap((x) => [...x.html.matchAll(/<article class="rezept" id="r(\d+)"/g)].map((m) => +m[1]));
  assert.deepEqual(inTeilen, folge.map((_, i) => i + 1), 'jedes Rezept genau einmal, in der Reihenfolge des ganzen Buchs');
});

test('Buch · bis 25 Rezepte ein Teil ohne „Teil“; ein zu großer Teil wird halbiert; leeres Buch ein Teil', () => {
  const eins = buch.buchTeile(START.recipes.slice(0, 10), { titel: 'B', kategorien: KATS });
  assert.equal(eins.length, 1); assert.equal(eins[0].titel, 'B'); assert.doesNotMatch(eins[0].html, /Teil/);
  const klein = buch.buchTeile(START.recipes, { titel: 'B', kategorien: KATS }, { je: 25, grenze: 60000 });
  assert.ok(klein.length > 2, 'über der Grenze geteilt: ' + klein.length); assert.ok(klein.every((x) => x.groesse <= 60000 || x.anzahl === 1));
  assert.equal(klein.reduce((s, x) => s + x.anzahl, 0), 42);
  const bar = buch.buchTeile(START.recipes, { titel: 'Bar', kategorien: KATS, bereichText: (v, b) => `Getränke ${v}–${b}` });
  assert.match(bar[1].html, /Getränke 26–42/); assert.doesNotMatch(bar[1].html, /Rezepte 26–42/);
  const leer = buch.buchTeile([], { titel: 'B' }); assert.equal(leer.length, 1); assert.match(leer[0].html, /Das Buch ist leer/);
});
