// Gegenprobe zu „Quanto costa?“ (Klaus 01.12.2026, Bons 07.12.2026): je Fall eine Wegwerf-Kopie, eine Sabotage an genau einer Stelle, dann die Probe.
// Jeder Fall muss ROT werden, und zwar mit dem NAMEN seiner Zusicherung (eine andere rote Zeile oder ein Absturz ohne sie zählt als „gestolpert“).
//   WFPDF_KLON=<Workflow-PDF-Klon> node tests/gegenprobe_kosten.mjs   alle Fälle
//   NUR_ANKER=1 node tests/gegenprobe_kosten.mjs                      nur prüfen, dass jeder Anker genau einmal trifft (Sekunden)
//   NUR_FALL=<teil des Namens> …                                      nur passende Fälle
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join, resolve } from 'node:path';
import { spawn } from 'node:child_process';
const WURZEL = process.cwd(), KLON = process.env.WFPDF_KLON || resolve(WURZEL, '..', 'Workflow-PDF');
const FAELLE = [
  { name: 'Start lädt den Rechner immer', datei: 'neu/app.mjs', alt: '  tresorAutoPlanen();   /*', neu: '  kostenUi(); tresorAutoPlanen();   /*', probe: 'browser', rot: 'der Start lädt weder den Rechner' },
  { name: 'Knopf mit Text', datei: 'neu/app.mjs', alt: "title=\"Quanto costa?\">${ic('rechner')}</button>", neu: "title=\"Quanto costa?\">${ic('rechner')}<small>Kosten</small></button>", probe: 'browser', rot: 'nur das Symbol, kein Text' },
  { name: 'ganze Packung statt verbrauchtem Anteil', datei: 'kern/modell/kosten.mjs', alt: 'return { betrag: (Number(preis.preis) / packBasis) * brauch, ungefaehr };', neu: 'return { betrag: Number(preis.preis), ungefaehr };', probe: 'browser', rot: '500 g aus einer 1-kg-Packung' },
  { name: 'Mengen folgen den Portionen nicht', datei: 'neu/kosten.mjs', alt: 'menge = [skaliere(z.amt, f), z.unit]', neu: 'menge = [skaliere(z.amt, 1), z.unit]', probe: 'browser', rot: 'die Mengen folgen' },
  { name: 'Marke still zugeordnet', datei: 'kern/modell/kosten.mjs', alt: "best.wert >= SICHER_AB && best.art !== 'verwandt' &&", neu: 'best.wert >= 0.5 &&', probe: 'browser', rot: '„Birkel Nudeln“ ist NICHT still zugeordnet' },
  { name: 'kein Wert am Rezept', datei: 'neu/app.mjs', alt: 'return t ? `<p class="kosten-zeile"', neu: 'return t && false ? `<p class="kosten-zeile"', probe: 'browser', rot: 'am Rezept: Kosten · Portionen' },
  { name: 'kein Verlauf beim Schließen', datei: 'neu/kosten.mjs', alt: 'if (erg.summe > 0 && (jetzt !== k.vorher || !(kosten.verlauf || []).length)) kosten = verlaufMerken(kosten, erg);', neu: '', probe: 'browser', rot: 'am Rezept: Kosten · Portionen' },
  { name: 'Veränderung fehlt', datei: 'neu/app.mjs', alt: 'if (w.vorher && w.prozent != null) t +=', neu: 'if (false) t +=', probe: 'browser', rot: 'neben dem Wert: vorher' },
  { name: 'Wochenplan-Schalter ohne Wirkung', datei: 'neu/app.mjs', alt: '(r.kosten?.plan === false ? null :', neu: '(false ? null :', probe: 'browser', rot: 'abgewählt: im Wochenplan steht nichts' },
  { name: 'keine Meldung neuer Bons', datei: 'neu/app.mjs', alt: 'async function tresorAutoOrdner() {\n  bonsPruefen();', neu: 'async function tresorAutoOrdner() {', probe: 'browser', rot: 'die App meldet „3 neue Bons“' },
  { name: 'Bon bleibt liegen', datei: 'neu/kosten.mjs', alt: 'if (n) await bonErledigen(P);', neu: '', probe: 'browser', rot: 'danach: der Bon liegt in Bons/erledigt' },
  { name: 'erledigt kopiert statt verschoben', datei: 'kern/oberflaeche/tresorordner.mjs', alt: 'await (await ordnerIn(vo, false)).removeEntry(vn); return true;', neu: 'return true;', probe: 'browser', rot: 'verschoben, nicht kopiert' },
  { name: 'PDF ohne Textebene: still', datei: 'neu/kosten.mjs', alt: "if (!t.trim()) throw new Error(L('Dieses PDF hat keine Textebene.", neu: "if (false) throw new Error(L('Dieses PDF hat keine Textebene.", probe: 'browser', rot: 'ein PDF ohne Textebene' },
  { name: 'KI ohne Halt', datei: 'neu/kosten.mjs', alt: '    if (stellen.length) {', neu: '    if (false) {', probe: 'browser', rot: 'die App hält einmal an' },
  { name: 'KI-Vorschlag vorgewählt', datei: 'neu/kosten.mjs', alt: 'P.ki[offen[x.posten].k] = x.zutat;', neu: '{ P.ki[offen[x.posten].k] = x.zutat; P.wahl[offen[x.posten].k] = x.zutat; }', probe: 'browser', rot: 'auch ein „sicher“ der KI ist nicht vorgewählt' },
  { name: 'APK: geteiltes PDF wird übergangen', datei: 'neu/app.mjs', alt: 'if (e.bytes || (text &&', neu: 'if ((text &&', probe: 'browser', rot: 'die App fragt: für welches Rezept?' },
  { name: 'Bon: Rabatt nicht abgezogen', datei: 'kern/import/bon.mjs', alt: 'p.preis = rund2(p.preis + preis);', neu: 'p.preis = p.preis;', probe: 'kern-bon', rot: 'REWE-Bon' },
  { name: 'Kern: Bon-Liste nimmt alles', datei: 'kern/oberflaeche/tresorordner.mjs', alt: '.filter((x) => x && istBonDatei(x.name))', neu: '.filter((x) => x)', probe: 'kern-tresor', rot: 'Bons: Liste nur .pdf/.txt' },
  { name: 'Android: jede Endung', datei: 'paket/android/TresorOrdnerPlugin.java.vorlage', alt: '(x.equals("json") || x.equals("pdf") || x.equals("txt"))', neu: '(true)', probe: 'android', rot: 'Bons: intent-filter' },
  /* Paket D (Klaus 08.12.2026): Dosen, Früchte nach Kilopreis, eigenes Stückgewicht, nicht mitrechnen, QR, Sicherung als .txt */
  { name: 'Packungs-Regel weg', datei: 'kern/modell/kosten.mjs', alt: "if (istPackungswort(zutat && zutat.unit) && pe.basis !== 'stk') {", neu: 'if (false) {', probe: 'kern-kosten', rot: 'Packungswort: „1 Dose Mango“' },
  { name: 'Mango weg', datei: 'kern/modell/kosten.mjs', alt: '  mango: 200, ', neu: '  ', probe: 'kern-kosten', rot: 'Früchte nach Kilopreis' },
  { name: 'Bund gleich Blatt', datei: 'kern/modell/kosten.mjs', alt: 'if (uz !== up && ((uz in KRAUT_G)', neu: 'if (false && uz !== up && ((uz in KRAUT_G)', probe: 'kern-kosten', rot: 'Bund ist nicht Blatt' },
  { name: 'Liste schlägt eigenes Gewicht', datei: 'kern/modell/kosten.mjs', alt: 'const gZutat = () => eigen ?? gewichtJe(zutat.unit, zutat.name)', neu: 'const gZutat = () => gewichtJe(zutat.unit, zutat.name) ?? eigen', probe: 'kern-kosten', rot: 'Eigenes Stückgewicht schlägt die Liste' },
  { name: 'Schalter zählt als ohne Preis', datei: 'kern/modell/kosten.mjs', alt: 'if (ohne.has(k)) { vorrat++;', neu: 'if (false) { vorrat++;', probe: 'kern-kosten', rot: 'Nicht mitrechnen (Vorrat, Garten)' },
  { name: 'Kosten im QR-Code', datei: 'kern/teilen/qr.mjs', alt: '  if (z) d.t = z;\n', neu: '  if (z) d.t = z;\n  if (rezept && rezept.kosten) d.k = rezept.kosten;\n', probe: 'kern-kosten', rot: 'im QR-Code nicht' },
  { name: 'Fenster: kein Hinweis zur Dose', datei: 'neu/kosten.mjs', alt: '${r.ings.some((z) => istPackungswort(z.unit)) ?', neu: '${false ?', probe: 'browser', rot: 'kurzer Hinweis auf Füllmenge' },
  { name: 'Fenster: kein Gewichtsfeld', datei: 'neu/kosten.mjs', alt: 'const stueckNoetig = (zeile, z) => !zeile.vorrat &&', neu: 'const stueckNoetig = (zeile, z) => false &&', probe: 'browser', rot: 'statt Sackgasse das Feld' },
  { name: 'Fenster: Schalter ohne Wirkung', datei: 'neu/kosten.mjs', alt: 'K.kosten = ohneSetzen(K.kosten, z.name, el.checked); nachrechnen();', neu: 'nachrechnen();', probe: 'browser', rot: '„nicht mitrechnen“: die Zeile zeigt' },
  { name: 'Schalter ohne neue Berechnung', datei: 'neu/kosten.mjs', alt: 'JSON.stringify([preiseJetzt(kosten), (kosten && kosten.ohne) || [], (kosten && kosten.stueck) || {}])', neu: 'JSON.stringify([preiseJetzt(kosten)])', probe: 'browser', rot: 'nach dem Schließen auch so' },
  { name: 'Sicherung als .txt wird Bon', datei: 'neu/app.mjs', alt: "(text && !/^\\s*[{[]/.test(text) && (/\\.txt$/i", neu: "(text && (/\\.txt$/i", probe: 'browser', rot: 'eine Sicherung als text/plain' },
  { name: 'Windows: Verschieben ohne Endungsprüfung', datei: 'paket/windows/pfad.cjs', alt: "  if (!TRESOR_ENDUNGEN.includes(endungVon(von)) || endungVon(von) !== endungVon(nach)) return 'Endung abgelehnt';\n", neu: '', probe: 'windows', rot: 'Tresor-Bons' },
];
const PROBE = { browser: ['node', ['tests/smoke_neu_kosten.mjs']], 'kern-kosten': ['node', ['--test', 'test/kern-kosten.test.js']], 'kern-bon': ['node', ['--test', 'test/kern-bon.test.js']], 'kern-tresor': ['node', ['--test', 'test/kern-tresorordner.test.js']],
  android: ['node', ['--test', 'test/paket-android-teilen.test.js']], windows: ['node', ['--test', 'test/paket-windows-dateien.test.js']] };
const nur = process.env.NUR_FALL || '', faelle = FAELLE.filter((f) => !nur || f.name.includes(nur));

let tot = 0;
for (const f of faelle) { const n = readFileSync(join(WURZEL, f.datei), 'utf8').split(f.alt).length - 1; if (n !== 1) { tot++; console.log(`  ✗ TOTER ANKER (${n}×): ${f.name} — ${f.datei}`); } }
if (process.env.NUR_ANKER) { console.log(`\n${faelle.length - tot} Anker gut · ${tot} tote Anker`); process.exit(tot ? 1 : 0); }

const lauf = (befehl, args, cwd) => new Promise((fertig) => { let aus = ''; const k = spawn(befehl, args, { cwd, env: { ...process.env, WURZEL: cwd, WFPDF_KLON: KLON } }); k.stdout.on('data', (d) => { aus += d; }); k.stderr.on('data', (d) => { aus += d; }); k.on('close', (c) => fertig({ c, aus })); });
let gefangen = 0, durch = 0, gestolpert = 0;
for (const f of faelle) {
  const ort = mkdtempSync(join(tmpdir(), 'gegenprobe-kosten-'));   /* jede Kopie hat ihre eigenen Ablagen: zwei Läufe teilen nichts */
  try {
    for (const d of ['neu', 'kern', 'ausgaben', 'icons', 'beispiele', 'assets', 'sbkim', 'tests', 'test', 'paket', 'tools', 'package.json']) if (existsSync(join(WURZEL, d))) cpSync(join(WURZEL, d), join(ort, d), { recursive: true, filter: (q) => !q.includes('node_modules') });
    const p = join(ort, f.datei), t = readFileSync(p, 'utf8'); if (t.split(f.alt).length !== 2) { tot++; console.log(`  ✗ TOTER ANKER: ${f.name}`); continue; }
    writeFileSync(p, t.replace(f.alt, f.neu));
    const [b, a] = PROBE[f.probe], r = await lauf(b, a, ort);
    const rote = r.aus.split('\n').filter((z) => /✗ ROT|not ok|✖/.test(z));
    if (!rote.length && r.c === 0) { durch++; console.log(`  ✗ DURCHGERUTSCHT: ${f.name}`); }
    else if (rote.some((z) => z.includes(f.rot))) { gefangen++; console.log(`  ✓ gefangen: ${f.name}`); }
    else { gestolpert++; console.log(`  ✗ ROT AUS FALSCHEM GRUND: ${f.name} — ${rote.slice(0, 2).join(' | ') || 'Rückgabe ' + r.c}`); }
  } finally { rmSync(ort, { recursive: true, force: true }); }
}
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${gestolpert} aus falschem Grund · ${tot} tote Anker`);
process.exitCode = durch || gestolpert || tot ? 1 : 0;
