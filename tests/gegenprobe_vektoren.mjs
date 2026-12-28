// Gegenprobe zu tests/smoke_neu_vektoren.mjs und test/kern-vektorspeicher.test.js (Auftrag R8, Klaus 26.12.2026). Je Fall eine Wegwerf-Kopie, eine
// Sabotage, dann der betroffene Teil (teil 'kern' = der Kern-Test; probe: eine andere Probe). Jeder Fall muss ROT werden, mit dem Namen seiner Zusicherung.
//   node tests/gegenprobe_vektoren.mjs · NUR_ANKER=1 … · NUR_FALL=<name> … · PARALLEL=3
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { spawn } from 'node:child_process';
const WURZEL = process.cwd();
const VS = 'kern/suche/vektorspeicher.mjs', LES = 'neu/sinn-lesen.mjs';
const FAELLE = [
  { teil: 'L', name: 'Datenbank ohne Tabelle wird nicht nachgerüstet', datei: VS, alt: '      if (!db.objectStoreNames.contains(LADEN)) { const v = db.version + 1; db.close(); db = await auf(v); }', neu: '', rot: 'trotzdem 42 gespeichert' },
  { teil: 'kern', name: 'gespeicherte Vektoren nicht in den Merker', datei: VS, alt: 'if (g && g.fp === v.fps.get(u)) korpusMerken(r.uid, passage(r, katNameVon(r)), g.vec); }', neu: '}', rot: 'der zweite liest nichts' },
  { teil: 'kern', name: 'je Eintrag geschrieben statt gebündelt', datei: VS, alt: 'if (puffer.length >= BLOCK) return leeren();', neu: 'return leeren();', rot: 'der zweite liest nichts' },
  { teil: 'K', name: 'erst am Ende geschrieben (Abbruch beginnt von vorn)', datei: VS, alt: 'if (puffer.length >= BLOCK) return leeren();', neu: '', rot: 'abgebrochen nach' },
  { teil: 'kern', name: 'ein gescheiterter Eintrag wird gespeichert', datei: VS, alt: 'einbetten: o.einbetten, fehlschlag: o.fehlschlag,', neu: "einbetten: o.einbetten, fehlschlag: (f, r) => { puffer.push({ uid: String(r.uid), fp: v.fps.get(String(r.uid)), vec: new Float32Array(384) }); o.fehlschlag?.(f, r); },", rot: 'gescheiterter Eintrag' },
  { teil: 'kern', name: 'gelöschte bleiben im Speicher', datei: VS, alt: '  if (weg.length) await speicher.loeschen(weg).catch(() => {});', neu: '', rot: 'nur der Unterschied' },
  { teil: 'M', name: 'Bestand ohne Kennung gilt als fremdes Modell', datei: VS, alt: "if ((e.m ?? MODELL_KENNUNG) !== kennung)", neu: "if (e.m !== kennung)", rot: 'ohne Kennung: kein Rezept neu' },
  { teil: 'E', name: 'andere Modellkennung wird benutzt', datei: VS, alt: "if ((e.m ?? MODELL_KENNUNG) !== kennung) { anderesModell++; weg.push(e.uid); continue; }", neu: '', rot: 'alle 42 neu eingebettet' },
  { teil: 'G', name: 'kaputter Vektor wird benutzt', datei: VS, alt: '&& e.vec instanceof Float32Array && e.vec.length === VEKTOR_DIM && e.vec.every(Number.isFinite)', neu: '&& !!e.vec', rot: 'die drei kaputten' },
  { teil: 'H', name: 'Speicher voll wird nicht bemerkt', datei: VS, alt: 'catch { aus = true; return false; }', neu: 'catch { return false; }', rot: 'die App sagt es' },
  { teil: 'kern', name: 'Kennung kennt die transformers-Fassung nicht', datei: VS, alt: "export const TRANSFORMERS_FASSUNG = '2.17.2';", neu: "export const TRANSFORMERS_FASSUNG = '2.17.3';", rot: 'Modellkennung' },
  { teil: 'A', name: 'auch ohne Unterschied wird das Modell geladen', datei: LES, alt: 'if (!vor.zuLesen && !suche) k = await lesen(null);', neu: 'if (false) k = await lesen(null);', rot: 'das Modell wird gar nicht erst gestartet' },
  { teil: 'E', name: 'keine Meldung beim neuen Modell', datei: LES, alt: "if (vor.stand.neuesModell) melde(", neu: "if (false) melde(", rot: 'Neues Sprachmodell' },
  { teil: 'B', name: 'Fortschritt über alle statt über die geänderten', datei: LES, alt: "const t = (o.zuLesen < n ?", neu: "const t = (false ?", rot: '1 neue/geänderte Rezepte' },
  { teil: 'H', name: 'Speicher voll wird nicht gesagt', datei: LES, alt: "if (sem.hinweis) { const h = sem.hinweis; sem.hinweis = ''; semStatus(''); melde(h); return; }", neu: '', rot: 'die App sagt es' },
  { teil: '4', probe: 'tests/smoke_neu_sinn_lesen.mjs', name: 'Start lädt das Modell, obwohl es fehlt und etwas zu lesen ist', datei: LES, alt: '      if (vor.zuLesen && !(await semModellDa())) return;\n', neu: '', rot: 'Modul 03 wird nicht geholt' },
];
const nur = process.env.NUR_FALL || '', faelle = FAELLE.filter((f) => !nur || f.name.includes(nur));
const stellen = (f) => f.stellen || [{ datei: f.datei, alt: f.alt, neu: f.neu }];
let tot = 0;
for (const f of faelle) for (const s of stellen(f)) { const n = readFileSync(join(WURZEL, s.datei), 'utf8').split(s.alt).length - 1; if (n !== 1) { tot++; console.log(`  ✗ TOTER ANKER (${n}×): ${f.name} — ${s.datei}: ${s.alt.slice(0, 60)}`); } }
if (process.env.NUR_ANKER) { console.log(`\n${faelle.length} Fälle · ${tot} tote Anker`); process.exit(tot ? 1 : 0); }
const lauf = (cwd, f) => new Promise((fertig) => { let aus = ''; const k = f.teil === 'kern' ? spawn('node', ['--test', 'test/kern-vektorspeicher.test.js'], { cwd }) : spawn('node', [f.probe || 'tests/smoke_neu_vektoren.mjs'], { cwd, env: { ...process.env, WURZEL: cwd, NUR: f.teil } }); k.stdout.on('data', (d) => { aus += d; }); k.stderr.on('data', (d) => { aus += d; }); k.on('close', (c) => fertig({ c, aus })); });
let gefangen = 0, durch = 0, gestolpert = 0;
async function fall(f) {
  const ort = mkdtempSync(join(tmpdir(), 'gegenprobe-vektoren-'));
  try {
    for (const d of ['neu', 'kern', 'ausgaben', 'icons', 'beispiele', 'assets', 'sbkim', 'tests', 'test', 'package.json']) if (existsSync(join(WURZEL, d))) cpSync(join(WURZEL, d), join(ort, d), { recursive: true, filter: (q) => !q.includes('node_modules') });
    for (const s of stellen(f)) { const p = join(ort, s.datei), t = readFileSync(p, 'utf8'); if (t.split(s.alt).length !== 2) { tot++; console.log(`  ✗ TOTER ANKER: ${f.name}`); return; } writeFileSync(p, t.replace(s.alt, s.neu)); }
    const r = await lauf(ort, f), rote = r.aus.split('\n').filter((z) => /✗ ROT|^not ok/.test(z));
    if (!rote.length && r.c === 0) { durch++; console.log(`  ✗ DURCHGERUTSCHT: ${f.name}`); }
    else if (rote.some((z) => z.includes(f.rot))) { gefangen++; console.log(`  ✓ gefangen: ${f.name}`); }
    else { gestolpert++; console.log(`  ✗ ROT AUS FALSCHEM GRUND: ${f.name} — ${rote.slice(0, 2).join(' | ').slice(0, 300) || 'Rückgabe ' + r.c}`); }
  } finally { rmSync(ort, { recursive: true, force: true }); }
}
const schlange = [...faelle], P = +(process.env.PARALLEL || 3);
await Promise.all(Array.from({ length: P }, async () => { while (schlange.length) await fall(schlange.shift()); }));
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${gestolpert} aus falschem Grund · ${tot} tote Anker`);
process.exitCode = durch || gestolpert || tot ? 1 : 0;
