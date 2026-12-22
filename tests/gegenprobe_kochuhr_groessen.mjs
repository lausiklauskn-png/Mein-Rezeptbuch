// Gegenprobe zu tests/smoke_neu_kochuhr_groessen.mjs (Gerätefunde Klaus 22.12.2026: Kochuhr in jeder Fenstergröße, Doppeltipp). Je Fall eine Wegwerf-Kopie,
// eine Sabotage, dann der betroffene Teil der Probe im Browser. Jeder Fall muss ROT werden, mit dem Namen seiner Zusicherung.
//   node tests/gegenprobe_kochuhr_groessen.mjs · NUR_ANKER=1 … · NUR_FALL=<name> … · PARALLEL=3
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { spawn } from 'node:child_process';
const WURZEL = process.cwd();
const U = 'neu/kochuhr.mjs', C = 'neu/kochuhr.css';
const FAELLE = [
  { teil: '1', name: 'kompakt erst ab drei Zeilen (alter Stand)', datei: U, alt: "p.classList.remove('enger'); p.classList.add('eng'); p.style.minHeight = '';\n      if (zeilen() > 2 || !daneben()) p.classList.add('enger');", neu: "p.classList.remove('eng', 'enger'); p.style.minHeight = '';\n      if (zeilen() > 2) p.classList.add('eng');\n      if (zeilen() > 2) p.classList.add('enger');", rot: 'im Rezept kompakt' },
  { teil: '1', name: 'umgebrochene Pille flacher als die Personen', datei: U, alt: "if (po && !daneben()) p.style.minHeight = po.offsetHeight + 'px';", neu: '', rot: 'so hoch wie der Personen-Knopf' },
  { teil: '1', name: 'Pille höher als die Nachbarn', datei: C, alt: '.uhr-pille.eng{min-height:0}', neu: '.uhr-pille.eng{min-height:64px}', rot: 'nie höher als die Nachbarknöpfe (gegen' },
  { teil: '1', name: 'alter dicker Rahmen', datei: C, alt: 'border-radius:12px;border:1px solid var(--line);background:var(--fl);color:var(--ink);overflow:hidden;flex:none;max-width:100%}', neu: 'border-radius:12px;border:1px solid var(--line);background:var(--fl);color:var(--ink);overflow:hidden;flex:none;max-width:100%}.uhr-pille.lauft{border:3px solid var(--uhr-lauf)}', rot: 'gleicher Rahmen' },
  { teil: '1', name: 'volle Rundung', datei: C, alt: '.uhr-pille{display:inline-flex;align-items:stretch;min-height:48px;border-radius:12px;', neu: '.uhr-pille{display:inline-flex;align-items:stretch;min-height:48px;border-radius:999px;', rot: 'gleiche Ecken' },
  { teil: '1', name: 'kein Einpassen bei Größenwechsel der Gruppe', datei: U, alt: "const RO = globalThis.ResizeObserver ? new ResizeObserver(() => requestAnimationFrame(zeilenPruefen)) : null", neu: "const RO = null", rot: 'nur die Gruppe schmaler' },
  { teil: '2', name: 'Oval: bottom aus dem CSS bleibt stehen', datei: U, alt: "      f.style.bottom = 'auto'; const w = f.offsetWidth, h = f.offsetHeight;", neu: "      f.style.bottom = ''; const w = f.offsetWidth, h = f.offsetHeight;", rot: 'feste Größe' },
  /* zwei Riegel decken einander (resize-Hörer und ResizeObserver auf #kopf, der bei jedem Größenwechsel mitfeuert): einzeln nicht gegenprüfbar, darum beide zusammen */
  { teil: '2', name: 'nach Größenwechsel nicht geklemmt', datei: U, alt: "const f = document.getElementById('uhr-flieg'); if (f) platzieren(f); });   /* nach einem Größenwechsel zurück ins Fenster */", neu: "});", weitere: [{ alt: "if (kopf) new ResizeObserver(", neu: "if (false) new ResizeObserver(" }], rot: 'ins Fenster geklemmt' },
  { teil: '2', name: 'schwebend über der Seitenleiste', datei: U, alt: "if (k && k.height > vh / 2 && k.left < 40 && k.right < vw / 2) f.style.left = Math.round(k.right + 10) + 'px';", neu: '', rot: 'nicht über Kopf' },
  { teil: '2', name: 'Hintergrund-Knopf gestreckt', datei: C, alt: '.uhr-hinten{height:32px;min-height:0;', neu: '.uhr-hinten{min-height:32px;height:300px;', rot: 'nie ein Oval' },
  { teil: '3', name: 'kein Doppeltipp', datei: U, alt: "        if (U.tipp) { clearTimeout(U.tipp); U.tipp = null; phaseWechseln(); return; }", neu: '', rot: 'Doppeltipp → Kochen' },
  { teil: '3', name: 'Einzeltipp wartet nicht', datei: U, alt: "        U.tipp = setTimeout(() => { U.tipp = null; grossUmschalten(); }, DOPPEL); return;", neu: "        U.tipp = setTimeout(() => { U.tipp = null; }, DOPPEL); grossUmschalten(); return;", rot: 'öffnet die große Uhr NICHT' },
  { teil: '3', name: 'Doppeltipp startet auch ruhend', datei: U, alt: "if (K.lauf) start(p); else K.phase = p; geaendert(); }", neu: "start(p); geaendert(); }", rot: 'ohne zu starten' },
  { teil: '3', name: 'kein Hinweis im title', datei: U, alt: `title="\${esc(L('Tipp: groß · Doppeltipp: Zubereitung/Kochen wechseln', 'Tap: large · double tap: switch preparation/cooking'))}" aria-label="\${esc((U.offen ? L('Große Uhr schließen', 'Close the large timer') : L('Große Uhr öffnen', 'Open the large timer')) + ' · ' + L('Tipp: groß · Doppeltipp: Zubereitung/Kochen wechseln', 'Tap: large · double tap: switch preparation/cooking'))}"`, neu: `aria-label="\${esc(U.offen ? L('Große Uhr schließen', 'Close the large timer') : L('Große Uhr öffnen', 'Open the large timer'))}"`, rot: 'nennt den Doppeltipp' },
  { teil: '4', name: 'Standby-Abschnitt fehlt', datei: U, alt: '      ${standbyHtml()}</div>`;', neu: '      </div>`;', rot: 'Abschnitt „Standby“' },
  { teil: '4', name: 'Schalter wirkt nicht', datei: U, alt: 'soll = laeuft && K.wachAn !== false, P = bruecke();', neu: 'soll = laeuft, P = bruecke();', rot: 'Bildschirm darf ausgehen' },
  { teil: '4', name: 'Schalter nicht gemerkt', datei: U, alt: "'uhr-wach-an': () => { K.wachAn = !K.wachAn; speichern();", neu: "'uhr-wach-an': () => { K.wachAn = !K.wachAn;", rot: 'wird gemerkt' },
  { teil: '4', name: 'Vorgabe aus', datei: U, alt: 'hinten: !!z.hinten, wachAn: z.wachAn !== false };', neu: 'hinten: !!z.hinten, wachAn: !!z.wachAn };', rot: 'vorgegeben an' },
  { teil: '4', name: 'Rechte nicht gefragt', datei: U, alt: 'grossZeichnen(); if (U.blatt) rechteHolen(); },', neu: 'grossZeichnen(); },', rot: 'drei ✗-Zeilen' },
  { teil: '4', name: 'Knöpfe öffnen nichts', datei: U, alt: "'uhr-genau': () => { bruecke()?.genauErlauben?.()", neu: "'uhr-genau': () => { Promise.resolve()", rot: 'öffnen die Systemseiten' },
  { teil: '4', name: 'Browser ohne ehrlichen Satz', datei: U, alt: ": L('Die Zeit läuft im Standby weiter. Im Browser kann das Gerät", neu: ": '' && L('Die Zeit läuft im Standby weiter. Im Browser kann das Gerät", rot: 'ehrlicher Satz' },
];
const nur = process.env.NUR_FALL || '', faelle = FAELLE.filter((f) => !nur || f.name.includes(nur));
let tot = 0;
for (const f of faelle) for (const w of f.weitere || []) { const n = readFileSync(join(WURZEL, f.datei), 'utf8').split(w.alt).length - 1; if (n !== 1) { tot++; console.log(`  ✗ TOTER ANKER (${n}×): ${f.name} (weitere) — ${w.alt.slice(0, 70)}`); } }
for (const f of faelle) { const n = readFileSync(join(WURZEL, f.datei), 'utf8').split(f.alt).length - 1; if (n !== 1) { tot++; console.log(`  ✗ TOTER ANKER (${n}×): ${f.name} — ${f.datei}: ${f.alt.slice(0, 70)}`); } }
if (process.env.NUR_ANKER) { console.log(`\n${faelle.length} Fälle · ${tot} tote Anker`); process.exit(tot ? 1 : 0); }
const lauf = (cwd, f) => new Promise((fertig) => { let aus = ''; const k = spawn('node', ['tests/smoke_neu_kochuhr_groessen.mjs'], { cwd, env: { ...process.env, WURZEL: cwd, NUR: f.teil } }); k.stdout.on('data', (d) => { aus += d; }); k.stderr.on('data', (d) => { aus += d; }); k.on('close', (c) => fertig({ c, aus })); });
let gefangen = 0, durch = 0, gestolpert = 0;
async function fall(f) {
  const ort = mkdtempSync(join(tmpdir(), 'gegenprobe-kochuhr-groessen-'));   /* jede Kopie hat ihre eigenen Ablagen */
  try {
    for (const d of ['neu', 'kern', 'ausgaben', 'icons', 'beispiele', 'assets', 'sbkim', 'tests', 'package.json']) if (existsSync(join(WURZEL, d))) cpSync(join(WURZEL, d), join(ort, d), { recursive: true, filter: (q) => !q.includes('node_modules') });
    const p = join(ort, f.datei), t = readFileSync(p, 'utf8'); if (t.split(f.alt).length !== 2) { tot++; console.log(`  ✗ TOTER ANKER: ${f.name}`); return; } let t2 = t.replace(f.alt, () => f.neu); for (const w of f.weitere || []) t2 = t2.replace(w.alt, () => w.neu); writeFileSync(p, t2);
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
