// Probe am FERTIGEN PDF: Seitenaufteilung beim Drucken (Paket F, Klaus 08.12.2026, APK 0.31.0 am Tab S6).
// Befund: Einzelrezept „Hühnerfrikassee mit Käse überbacken“ = Seite 1 Titel, Bild, Zutaten und nur Schritt 1, Seite 2 der Rest und viel
// Leere; Buch-PDF mit Restseiten aus 1–4 Schritten, „Zubereitung“ abgetrennt oben auf einer Folgeseite.
// Klaus' Regel: passt ein Rezept auf eine Seite, steht es auf einer (notfalls etwas kleiner). Braucht es zwei, stehen Bild und Zutaten auf
// Seite 1 und die Zubereitung geschlossen auf Seite 2. Im Buch beginnt jedes Rezept auf einer neuen Seite.
// Gedruckt wird wie in der App: Dokument aus dem Kern → druckSetzen im Browser (misst, setzt eng1–eng3) → Chromium page.pdf (A4 aus @page).
// Ausgewertet wird das PDF mit pdftotext (poppler), Seite für Seite: wo beginnt ein Rezept, wo steht „Zubereitung“, wo jeder Schritt.
// Aufruf: node tests/smoke_druck_seiten.mjs   (WURZEL=<Kopie> prüft eine Kopie; braucht pdftotext/pdfinfo)
// ⚠ Gedruckt hat hier Chromium am Rechner. Die Android-WebView ist auch Chromium, aber am Gerät ist nichts gemessen.
import { createRequire } from 'node:module'; import { execFileSync } from 'node:child_process'; import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import http from 'node:http'; import { join, extname } from 'node:path'; import { tmpdir } from 'node:os';
const WURZEL = process.env.WURZEL || process.cwd();
const { chromium } = createRequire(join(WURZEL, 'package.json'))('playwright');
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
const ablage = mkdtempSync(join(tmpdir(), 'druck-seiten-'));
const srv = http.createServer((q, a) => { try { const p = decodeURIComponent(q.url.split('?')[0]); const d = readFileSync(join(WURZEL, p)); a.writeHead(200, { 'content-type': extname(p) === '.mjs' || extname(p) === '.js' ? 'text/javascript' : extname(p) === '.json' ? 'application/json' : 'text/html' }); a.end(d); } catch { a.writeHead(200, { 'content-type': 'text/html' }); a.end('<!doctype html><meta charset="utf-8"><body></body>'); } });
await new Promise((r) => srv.listen(0, r));
const browser = await chromium.launch();
const schluss = async () => { await browser.close().catch(() => {}); srv.close(); rmSync(ablage, { recursive: true, force: true }); console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0; };
process.on('unhandledRejection', async (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); await schluss(); });

const kern = `http://localhost:${srv.address().port}/`;
const { druckRezept } = await import(join(WURZEL, 'kern/ausgabe/druck.mjs')); const { buchTeile } = await import(join(WURZEL, 'kern/ausgabe/buch.mjs'));
const REZEPTE = JSON.parse(readFileSync(join(WURZEL, 'neu/start-rezepte.json'), 'utf8')).recipes;
const KATS = [...new Set(REZEPTE.map((r) => r.cat))].map((id) => ({ id, name: id }));
const mess = await browser.newPage(), druck = await browser.newPage(); await mess.goto(kern + 'leer.html');
/** druckSetzen im Browser, wie drucke() es vor dem Druck tut. Zurück { html, wahl: [{ hoehe, seite, stufe, seiten }] }. */
const setze = (html) => mess.evaluate(async (h) => { const m = await import('/kern/ausgabe/druck.mjs'); const wahl = []; if (typeof m.druckSetzen !== 'function') return { html: h, wahl, fehlt: true }; const html = await m.druckSetzen(h, { wahl: (x) => wahl.push(x) }); return { html, wahl }; }, html);
let nrPdf = 0;
/** Druckt ein Dokument zu PDF und liefert je Seite die nicht-leeren Zeilen (Leerraum zusammengezogen). */
async function seiten(html) {
  const f = join(ablage, `d${++nrPdf}.pdf`); await druck.setContent(html, { waitUntil: 'load' }); await druck.pdf({ path: f, preferCSSPageSize: true, printBackground: true });
  const n = +/Pages:\s+(\d+)/.exec(execFileSync('pdfinfo', [f]).toString())[1], s = [];
  for (let i = 1; i <= n; i++) s.push(execFileSync('pdftotext', ['-f', String(i), '-l', String(i), '-layout', f, '-']).toString().split('\n').map((z) => z.replace(/\s+/g, ' ').trim()).filter(Boolean));
  return s;
}
const dicht = (s) => s.replace(/\s+/g, '').toLowerCase();
const istZub = (z) => dicht(z) === 'zubereitung';
/** Die Regel für ein Rezept über die Seiten pp (nur seine): eine Seite, oder zwei mit der Zubereitung geschlossen oben auf Seite 2. */
function regel(pp) {
  if (pp.length === 1) return '';
  if (pp.length > 2) return `${pp.length} Seiten`;
  if (pp[0].some(istZub)) return '„Zubereitung“ beginnt schon auf Seite 1';
  if (!istZub(pp[1][0] || '')) return `Seite 2 beginnt mit „${pp[1][0]}“ statt mit der Zubereitung`;
  return '';
}

try {
  console.log('0 · Selbst-Riegel');
  { let da = true; try { execFileSync('pdftotext', ['-v'], { stdio: 'ignore' }); execFileSync('pdfinfo', ['-v'], { stdio: 'ignore' }); } catch { da = false; }
    ok(da, 'pdftotext und pdfinfo sind da (ohne sie misst diese Probe nichts)');
    ok(REZEPTE.length === 42 && REZEPTE.filter((r) => /^data:image\//.test(r.img || '')).length === 42, '42 Startrezepte, alle mit Bild (der Fall vom Gerät)'); }

  console.log('1 · Einzelrezept: Hühnerfrikassee mit Käse überbacken');
  const huhn = REZEPTE.find((r) => r.name === 'Hühnerfrikassee mit Käse überbacken');
  { const roh = await seiten(druckRezept(huhn, { kategorieName: 'Fleisch' })), g = await setze(druckRezept(huhn, { kategorieName: 'Fleisch' })), s = await seiten(g.html);
    console.log(`    (ungesetzt ${roh.length} Seiten, gemessen ${g.wahl[0]?.hoehe} px bei ${g.wahl[0]?.seite} px je Seite, Stufe ${g.wahl[0]?.stufe})`);
    ok(s.length === 1 || !regel(s), 'eine Seite, oder Zutaten auf Seite 1 und alle Schritte auf Seite 2', `${s.length} Seiten: ${regel(s)}`);
    ok(s.length === 1, 'es steht auf EINER Seite (passt etwas kleiner)', `${s.length} Seiten`);
    ok(g.wahl[0]?.stufe > 0 && /<article class="rezept eng\d"/.test(g.html), 'dafür ist es etwas kleiner gesetzt (eng1–eng3)', JSON.stringify(g.wahl)); }

  console.log('2 · alle 42 Startrezepte einzeln');
  { let fehler = [], eine = 0, enger = 0, falschGesagt = [], zwei = 0;
    for (const r of REZEPTE) {
      const g = await setze(druckRezept(r, { kategorieName: r.cat })), s = await seiten(g.html), w = g.wahl[0] || {}, f = regel(s);
      if (f) fehler.push(`${r.name}: ${f}`);
      if (s.length === 1) eine++; else zwei++;
      if (w.stufe && w.seiten === 1) enger++;
      if (w.seiten === 1 && s.length !== 1) falschGesagt.push(`${r.name} (Stufe ${w.stufe}, ${s.length} Seiten)`);
    }
    console.log(`    (${eine} auf einer Seite, ${enger} davon etwas kleiner; ${zwei} auf zwei)`);
    ok(!fehler.length, 'jedes: eine Seite, oder Zubereitung geschlossen oben auf Seite 2 (kein Schritt reißt, kein Rest-Schritt allein)', fehler.slice(0, 4).join(' · '));
    ok(!falschGesagt.length, 'was druckSetzen „passt auf eine Seite“ nennt, steht im PDF auf einer Seite', falschGesagt.slice(0, 4).join(' · '));
    ok(enger >= 3, 'mehrere passen erst etwas kleiner auf eine Seite (sonst misst die Verkleinerung nichts)', String(enger)); }

  console.log('3 · Buch-PDF: 42 Startrezepte in Teilen, nach Kategorie');
  { const teile = buchTeile(REZEPTE, { titel: 'Probe', kategorien: KATS }); let alle = 0, nichtOben = [], fehler = [], duenn = [], ms = 0;
    for (const t of teile) {
      const t0 = Date.now(), g = await setze(t.html); ms += Date.now() - t0;
      const s = await seiten(g.html), namen = [];
      const folge = [...g.html.matchAll(/<article class="rezept[^"]*" id="r(\d+)">\n<p class="rnr">\d+<\/p>\n<h3[^>]*>([^<]*)<\/h3>/g)].map((m) => ({ nr: +m[1], name: m[2].replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'") }));
      alle += folge.length; const nachInhalt = s.findIndex((z) => dicht(z[0] || '') === 'inhalt') + 1;   /* das Verzeichnis nennt die Namen auch */
      /* Anfang eines Rezepts: sein Name (die ersten 30 Zeichen ohne Leerraum) in den ersten vier Zeilen einer Seite (davor höchstens Kapitel und
         Nummer; ein langer Name darf umbrechen), und zwar NACH der Seite, auf der das vorige begann – zwei Namen können gleich anfangen */
      for (const e of folge) { const k = dicht(e.name).slice(0, 30), vor = namen.at(-1)?.ab; const p = s.findIndex((z, i) => i >= nachInhalt && (vor == null || vor < 0 || i > vor) && dicht(z.slice(0, 4).join('')).includes(k)); namen.push({ ...e, ab: p }); if (p < 0) nichtOben.push(e.name); }
      for (let i = 0; i < namen.length; i++) {
        const a = namen[i].ab; if (a < 0) continue; const b = i + 1 < namen.length && namen[i + 1].ab > a ? namen[i + 1].ab : (i + 1 < namen.length ? a + 1 : s.length);
        const f = regel(s.slice(a, b)); if (f) fehler.push(`${namen[i].name}: ${f} (S.${a + 1}–${b})`);
      }
      s.forEach((z, i) => { if (i > 0 && z.length < 4) duenn.push(`Teil ${t.teil} S.${i + 1}: ${z.length} Zeilen („${z[0]}“)`); });
    }
    console.log(`    (${teile.length} Teile, druckSetzen zusammen ${ms} ms)`);
    ok(alle === 42, 'alle 42 Rezepte stehen im Buch', String(alle));
    ok(!nichtOben.length, 'jedes Rezept beginnt oben auf einer neuen Seite', nichtOben.slice(0, 4).join(' · '));
    ok(!fehler.length, 'jedes Rezept: eine Seite, oder Zubereitung geschlossen oben auf seiner zweiten Seite', fehler.slice(0, 4).join(' · '));
    ok(!duenn.length, 'keine fast leere Seite (unter 4 Zeilen) außer dem Deckblatt', duenn.slice(0, 4).join(' · ')); }

  console.log('4 · Zubereitung länger als eine Seite: sie läuft weiter, kein Schritt reißt');
  { const lang = { name: 'Langes Rezept', servings: 2, ings: [{ amt: '1', unit: 'kg', name: 'Mehl' }], steps: Array.from({ length: 24 }, (_, i) => ({ txt: `Anfang${i + 1} ` + 'Teig rühren und ruhen lassen, dann weiter rühren. '.repeat(5) + `Ende${i + 1}.` })) };
    const g = await setze(druckRezept(lang)), s = await seiten(g.html), voll = s.map((z) => dicht(z.join(' ')));
    const gerissen = lang.steps.map((_, i) => i + 1).filter((n) => !voll.some((p) => p.includes(`anfang${n}teig`) && p.includes(`ende${n}.`)));
    ok(s.length >= 2, 'mehr als eine Seite', String(s.length));
    ok(!gerissen.length, 'jeder Schritt steht ganz auf einer Seite', 'gerissen: ' + gerissen.join(', '));
    ok(!s.slice(1).some((z) => z.length < 4), 'keine fast leere Seite', s.map((z) => z.length).join('/')); }

  console.log('5 · drucke() setzt vorher – auf dem Weg der APK');
  { const html = druckRezept(huhn, { kategorieName: 'Fleisch' });
    const gedruckt = await mess.evaluate(async (h) => {
      const datei = {}; const fenster = { Capacitor: { isNativePlatform: () => true, isPluginAvailable: () => true, nativePromise: async (pl, m, o) => { if (m === 'beginne') { datei.d = ''; return { id: 'd' }; } if (m === 'teil') { datei.d += o.text; return {}; } return { art: 'geoeffnet' }; } } };
      const m = await import('/kern/ausgabe/druck.mjs'); await m.drucke(h, { fenster }); return datei.d; }, html);
    ok(/<article class="rezept eng\d"/.test(gedruckt || ''), 'das Plugin bekommt das gesetzte Dokument (eng1–eng3 am Rezept)', (gedruckt || '').slice(0, 0));
    ok(!(await mess.evaluate(() => document.querySelectorAll('iframe').length)), 'der Mess-Rahmen ist danach wieder weg'); }
} catch (f) { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.stack || f)); }
await schluss();
