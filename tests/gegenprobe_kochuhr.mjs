// Gegenprobe zu tests/smoke_neu_kochuhr.mjs (Klaus 22.12.2026: Kochuhr). Je Fall eine Wegwerf-Kopie, eine Sabotage, dann der betroffene Teil der
// Probe im Browser. Jeder Fall muss ROT werden, mit dem Namen seiner Zusicherung.
//   node tests/gegenprobe_kochuhr.mjs · NUR_ANKER=1 … (nur die Anker) · NUR_FALL=<name> … · PARALLEL=3
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { spawn } from 'node:child_process';
const WURZEL = process.cwd();
const U = 'neu/kochuhr.mjs', C = 'neu/kochuhr.css', APP = 'neu/app.mjs';
const G1 = '360x740,740x360,300x640';   /* Teil 1 in der Gegenprobe: hoch, quer, schmal */
const FAELLE = [
  { teil: '2', name: 'bei 0 schon die Pille', datei: U, alt: 'if (!aktiv(K)) return `<button class="uhr-sym"', neu: 'if (false) return `<button class="uhr-sym"', rot: 'wieder nur das Symbol' },
  { teil: '1', name: 'kein Knopf neben den Personen', datei: APP, alt: "</small></div>${uhrKnopf('rezept')}</div>", neu: '</small></div></div>', rot: 'nur das Uhr-Symbol' },
  { teil: '1', name: 'große Uhr nicht über den ganzen Schirm', datei: C, alt: '.uhr-gross{position:fixed;inset:0;', neu: '.uhr-gross{position:fixed;inset:0 0 30% 0;', rot: 'über den ganzen Schirm' },
  { teil: '1', name: 'Kopf-Knöpfe kleiner als 44 px', datei: C, alt: '.uhr-rund{width:48px;height:48px;', neu: '.uhr-rund{width:36px;height:36px;', rot: '≥ 44 px' },
  { teil: '1', name: 'Ziffern werden nicht eingepasst', datei: U, alt: '        if (r >= 1) break;', neu: '        break;', rot: 'ganz in' },
  { teil: '1', name: 'quer nicht nebeneinander', datei: C, alt: '@media (min-width:600px),(orientation:landscape){.uhr-haelften', neu: '@media (min-width:600px){.uhr-haelften', rot: 'nebeneinander', groessen: '568x320' },
  { teil: '1', name: 'Ziffern nicht groß', datei: C, alt: '.uhr-h .uhr-zif{font:700 min(30vw,30vh,240px)/1', neu: '.uhr-h .uhr-zif{font:700 min(15vw,15vh,240px)/1', rot: 'von fern lesbar' },
  { teil: '1', name: 'eine Hälfte hält die andere nicht an', datei: U, alt: 'function start(p) { halt(); K.phase = p;', neu: 'function start(p) { K.phase = p;', rot: 'hält die Zubereitung an' },
  { teil: '1', name: 'Tipp auf die Ziffern stoppt nicht', datei: U, alt: "'uhr-zeit': () => { if (K.klingelt) return; if (!K.uid || !rezept(K.uid)) K.uid = app.s.uid || K.uid; if (K.lauf) halt(); else start(K.phase);", neu: "'uhr-zeit': () => { if (K.klingelt) return; if (!K.uid || !rezept(K.uid)) K.uid = app.s.uid || K.uid; start(K.phase);", rot: 'stoppt' },
  { teil: '1', name: 'Verkleinern-Pfeil tut nichts', datei: U, alt: `<button class="uhr-rund" data-a="uhr-zu" aria-label="\${esc(L('Verkleinern', 'Make small'))}"`, neu: `<button class="uhr-rund" data-a="uhr-nix" aria-label="\${esc(L('Verkleinern', 'Make small'))}"`, rot: 'Verkleinern' },
  { teil: '1', name: 'keine kompakte Pille (dritte Zeile)', datei: U, alt: "const p = g.querySelector('.uhr-pille'); if (!p) continue;", neu: 'continue;', rot: 'höchstens 2 Zeilen' },
  { teil: '1', name: 'Pille ohne Kürzel-Stufe', datei: C, alt: '.uhr-pille.eng .uhr-p-zeit{padding:2px 9px 2px 7px}.uhr-pille.eng .uhr-zif{font-size:17px}', neu: '', rot: 'Kürzel', groessen: '300x640' },
  { teil: '2', name: 'Zeit nicht getrennt gespeichert', datei: APP, alt: 'zeiten: { zubereitung: z.zubereitung, kochen: z.kochen }, prepTime: summe', neu: 'prepTime: summe', rot: 'r.zeiten getrennt' },
  { teil: '2', name: 'Aufteilung im Rezept nur in Minuten', datei: APP, alt: "'{0} preparation · {1} cooking'), dauerText(r.zeiten.zubereitung), dauerText(r.zeiten.kochen))", neu: "'{0} preparation · {1} cooking'), minText(r.zeiten.zubereitung), minText(r.zeiten.kochen))", rot: '1 Std 40' },
  { teil: '2', name: 'Uhr nach Übernehmen nicht auf null', datei: U, alt: "K.t = { vor: 0, koch: 0 }; K.phase = 'vor'; K.lauf = false; U.blatt = null; U.offen = false; geaendert();", neu: 'U.blatt = null; U.offen = false; geaendert();', rot: 'Uhr auf null' },
  { teil: '2', name: 'Rückgängig holt die Uhr nicht zurück', datei: U, alt: 'zurueck(); K = E().kochuhr = { ...uhrVorher, lauf: false }; geaendert();', neu: 'zurueck(); geaendert();', rot: 'UND Uhr' },
  { teil: '2', name: '↺ ohne Rückgängig', datei: U, alt: "melde(L('Beide Zeiten auf null', 'Both times set to zero'), L('Rückgängig', 'Undo'),", neu: "melde(L('Beide Zeiten auf null', 'Both times set to zero'), '',", rot: '↺ hat Rückgängig' },
  { teil: '2', name: 'Formular lässt alte Aufteilung stehen', datei: APP, alt: "zeiten: alt?.zeiten && f.prepTime !== '' && +f.prepTime === alt.zeiten.zubereitung + alt.zeiten.kochen ? alt.zeiten : undefined", neu: 'zeiten: alt?.zeiten', rot: 'fällt weg' },
  { teil: '2', name: 'Formular wirft Aufteilung immer weg', datei: APP, alt: "zeiten: alt?.zeiten && f.prepTime !== '' && +f.prepTime === alt.zeiten.zubereitung + alt.zeiten.kochen ? alt.zeiten : undefined", neu: 'zeiten: undefined', rot: 'Aufteilung bleibt' },
  { teil: '2', name: 'Blatt nicht von unten', datei: C, alt: '.uhr-blatt{position:absolute;left:0;right:0;bottom:0;', neu: '.uhr-blatt{position:absolute;left:0;right:0;top:0;', rot: 'Blatt von unten' },
  { teil: '3', name: 'Wecker klingelt nicht', datei: U, alt: "if (K.modus === 'wecker' && K.lauf && gemessen(K, K.phase) >= K.weck[K.phase] * 60000)", neu: 'if (false)', rot: 'große Uhr geht auf' },
  { teil: '3', name: 'nicht rot', datei: C, alt: '.uhr-gross.klingelt{--g-bg:#b3150f;', neu: '.uhr-gross.klingelt{', rot: 'sie ist rot' },
  { teil: '3', name: 'klingelt nur einmal', datei: U, alt: 'U.ton = { u: setInterval(spiel, 1000), g };', neu: 'U.ton = { u: 0, g };', rot: 'klingelt weiter' },
  { teil: '3', name: 'Verstärkung linear', datei: U, alt: 'export const verstaerkung = (vol) => Math.pow(Math.max(0, Math.min(100, +vol || 0)) / 100, 2) * 0.9;', neu: 'export const verstaerkung = (vol) => Math.max(0, Math.min(100, +vol || 0)) / 100 * 0.9;', rot: '0,225' },
  { teil: '3', name: 'Regler wirkt erst beim nächsten Klingeln', datei: U, alt: '    if (U.ton?.g) U.ton.g.gain.value = verstaerkung(K.vol);', neu: '', rot: 'wirkt sofort' },
  { teil: '3', name: '„Aus“ stoppt den Ton nicht', datei: U, alt: "'uhr-aus': () => { if (!swKlingelt()) klingel(false); K.klingelt = false;", neu: "'uhr-aus': () => { K.klingelt = false;", rot: 'kein Ton mehr' },
  { teil: '3', name: 'Einstellungen nicht gemerkt', datei: U, alt: 'const speichern = () => { E().kochuhr = K; sichern(true); };', neu: 'const speichern = () => { E().kochuhr = K; };', rot: 'gemerkt' },
  { teil: '3', name: 'Blatt nicht scrollbar', datei: C, alt: 'max-height:min(88%,720px);overflow:auto;', neu: 'max-height:min(88%,720px);overflow:visible;', rot: 'scrollbar' },
  { teil: '3', name: 'Weckton des Handys auch im Browser', datei: U, alt: "${[...TOENE, ...(bruecke() ? ['geraet'] : [])]", neu: "${[...TOENE, 'geraet']", rot: 'nur in der APK' },
  { teil: '3', name: 'kein ehrlicher Satz zum Browser', datei: U, alt: "    return L('Im Browser klingelt die Uhr nur zuverlässig", neu: "    return ''; return L('Im Browser klingelt die Uhr nur zuverlässig", rot: 'ehrlich' },
  { teil: '4', name: 'schwebt nie', datei: U, alt: 'if (!aktiv(K) || inZeile() || U.offen) { f?.remove(); return; }', neu: '{ f?.remove(); return; }', rot: 'schwebt mit Ziffern' },
  { teil: '4', name: 'schwebt auch bei 0', datei: U, alt: 'if (!aktiv(K) || inZeile() || U.offen) { f?.remove(); return; }', neu: 'if (inZeile() || U.offen) { f?.remove(); return; }', rot: 'schwebt nichts' },
  { teil: '4', name: 'schwebt breit auf der Seitenleiste', datei: U, alt: "if (k && k.height > vh / 2 && k.left < 40 && k.right < vw / 2) f.style.left = Math.round(k.right + 10) + 'px';", neu: '', rot: 'verdeckt weder' },
  { teil: '4', name: 'Platz nicht gemerkt', datei: U, alt: 'K.pos = { x: +(q.left / innerWidth).toFixed(4), y: +(q.top / innerHeight).toFixed(4) }; speichern();', neu: 'K.pos = { x: +(q.left / innerWidth).toFixed(4), y: +(q.top / innerHeight).toFixed(4) };', rot: 'Platz gemerkt' },
  { teil: '4', name: 'Ziehen zählt als Tipp', datei: U, alt: "if (Date.now() - U.gezogen < 350 && e.target.closest?.('#uhr-flieg')) { e.stopPropagation(); e.preventDefault(); }", neu: '', rot: 'kein Tipp' },
  { teil: '4', name: 'Hintergrund ohne Wirkung', datei: C, alt: '.uhr-flieg.hinten{opacity:.55;transform:scale(.85)}', neu: '', rot: 'In den Hintergrund' },
  { teil: '4', name: 'Zeit überlebt das Neuladen nicht', datei: APP, alt: '  if (uhrAktiv() || schrittLaeuft()) uhrLaden().catch(() => {});', neu: '  if (schrittLaeuft()) uhrLaden().catch(() => {});', rot: 'Neuladen' },
  { teil: '5', name: 'Anzeige mit der blassen App-Schrift', datei: C, alt: '--g-mut:color-mix(in srgb,var(--ink) 80%,var(--bg));', neu: '--g-mut:var(--mut);', rot: 'jeder Farbe der App' },
  { teil: '5', name: 'beim Klingeln dunkle Schrift', datei: C, alt: '.uhr-gross.klingelt{--g-bg:#b3150f;--g-ink:#fff;', neu: '.uhr-gross.klingelt{--g-bg:#b3150f;', rot: 'beim Klingeln' },
  { teil: '5', name: 'Küche zu blass', datei: C, alt: '.uhr-gross[data-look="kueche"]{--g-bg:#8f3a12;', neu: '.uhr-gross[data-look="kueche"]{--g-bg:#c25d2c;', rot: 'kueche' },
  { teil: '6', name: 'APK: Bildschirm geht aus', datei: U, alt: '    if (P) P.wach?.({ an: soll }).catch(() => {});', neu: '', rot: 'Bildschirm an' },
  { teil: '6', name: 'APK: keine Meldung im Hintergrund', datei: U, alt: 'if (hinten && wann > jetzt) P.planen?.(', neu: 'if (false) P.planen?.(', rot: 'Endzeit' },
  { teil: '6', name: 'APK: Klingel über die Seite statt Android', datei: U, alt: 'if (P) {   /* APK: auf dem Wecker-Kanal', neu: 'if (false) {   /* APK: auf dem Wecker-Kanal', rot: 'WAV auf dem Wecker-Kanal' },
  { teil: '6', name: 'APK: Regler erreicht Android nicht', datei: U, alt: 'if (U.ton?.apk) bruecke()?.lautstaerke?.(', neu: 'if (false) bruecke()?.lautstaerke?.(', rot: 'Regler wirkt sofort in Android' },
  { teil: '6', name: 'APK: im Hintergrund klingelt die Seite mit', datei: U, alt: "    if (!(bruecke() && document.visibilityState === 'hidden')) klingel(true);", neu: '    klingel(true);', rot: 'nur die Meldung von Android' },
  { teil: '6', name: 'Windows: Fenster kommt nicht nach vorn', datei: U, alt: "    if (huelle()) fetch('/_vorn', { method: 'POST' }).catch(() => {});", neu: '', rot: 'Windows' },
  { teil: '6', name: 'Kochansicht ohne Uhr', datei: APP, alt: "<span class=\"k-name\">${esc(r.name)}</span>${uhrKnopf('koch')}", neu: '<span class="k-name">${esc(r.name)}</span>', rot: 'Kochansicht' },
];
const nur = process.env.NUR_FALL || '', faelle = FAELLE.filter((f) => !nur || f.name.includes(nur));
let tot = 0;
for (const f of faelle) { const n = readFileSync(join(WURZEL, f.datei), 'utf8').split(f.alt).length - 1; if (n !== 1) { tot++; console.log(`  ✗ TOTER ANKER (${n}×): ${f.name} — ${f.datei}: ${f.alt.slice(0, 70)}`); } }
if (process.env.NUR_ANKER) { console.log(`\n${faelle.length} Fälle · ${tot} tote Anker`); process.exit(tot ? 1 : 0); }
const lauf = (cwd, f) => new Promise((fertig) => { let aus = ''; const k = spawn('node', ['tests/smoke_neu_kochuhr.mjs'], { cwd, env: { ...process.env, WURZEL: cwd, NUR: f.teil, GROESSEN: f.teil === '1' ? (f.groessen || G1) : '' } }); k.stdout.on('data', (d) => { aus += d; }); k.stderr.on('data', (d) => { aus += d; }); k.on('close', (c) => fertig({ c, aus })); });
let gefangen = 0, durch = 0, gestolpert = 0;
async function fall(f) {
  const ort = mkdtempSync(join(tmpdir(), 'gegenprobe-kochuhr-'));   /* jede Kopie hat ihre eigenen Ablagen */
  try {
    for (const d of ['neu', 'kern', 'ausgaben', 'icons', 'beispiele', 'assets', 'sbkim', 'tests', 'package.json']) if (existsSync(join(WURZEL, d))) cpSync(join(WURZEL, d), join(ort, d), { recursive: true, filter: (q) => !q.includes('node_modules') });
    const p = join(ort, f.datei), t = readFileSync(p, 'utf8'); if (t.split(f.alt).length !== 2) { tot++; console.log(`  ✗ TOTER ANKER: ${f.name}`); return; } writeFileSync(p, t.replace(f.alt, () => f.neu));
    const r = await lauf(ort, f), rote = r.aus.split('\n').filter((z) => /✗ ROT/.test(z));
    if (!rote.length && r.c === 0) { durch++; console.log(`  ✗ DURCHGERUTSCHT: ${f.name}`); }
    else if (rote.some((z) => z.includes(f.rot))) { gefangen++; console.log(`  ✓ gefangen: ${f.name}`); }
    else { gestolpert++; console.log(`  ✗ ROT AUS FALSCHEM GRUND: ${f.name} — ${rote.slice(0, 2).join(' | ').slice(0, 300) || 'Rückgabe ' + r.c}`); }
  } finally { rmSync(ort, { recursive: true, force: true }); }
}
const schlange = [...faelle], P = +(process.env.PARALLEL || 3);
await Promise.all(Array.from({ length: P }, async () => { while (schlange.length) await fall(schlange.shift()); }));
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${gestolpert} aus falschem Grund · ${tot} tote Anker`);
process.exitCode = durch || gestolpert || tot ? 1 : 0;
