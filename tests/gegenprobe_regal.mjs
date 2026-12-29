// Gegenprobe zu test/kern-regal.test.js: baut je einen Fehler in eine Wegwerf-Kopie des Kerns, die Proben müssen rot werden. Aufruf: node tests/gegenprobe_regal.mjs (NUR_ANKER=1: nur die Stellen prüfen)
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process';
const W = process.cwd(), D = 'kern/abgleich/regal.mjs', F = [
  ['ein anderes Buch darf hinein, während der Server antwortet', 'weiter = () => hier(id) && passt(id)', 'weiter = () => true'],
  ['der Name allein verbindet', "const offenes = () => app.zustand().regal?.id || null, hier = (id) => offenes() === id;", "const offenes = () => Object.keys(links).find((x) => links[x] === app.buchName()) || null, hier = () => true;"],
  ['ein altes Siegel gilt', 'gilt = !!l.s && z.regal?.s === l.s, roh', 'gilt = true, roh'],
  ['leere Felder gehen hinaus', "if (wk === LEER) { if (gilt", "if (wk === LEER) { stueck[f] = w; if (gilt"],
  ['bekannte alte Texte gelten als neu', "if (texte[id]?.has(wk)) continue; ", ''],
  ['Gelöschtes lebt mit altem Text wieder auf', "l.zurueck?.includes(id) || !texte[id]?.has(kurz(d.i))", 'true'],
  ['Zweitfassungen eigener Geräte gehen hinaus', 'if (rez && altFassung(id, d, texte)) l.alt.push(id); else ', ''],
  ['wer löscht, hat nichts im Korb', 'korbDazu(id, r.zustand.rezepte);', ''],
  ['Sterne gehen hinaus', "!privat.felder.has(f) && ", ''],
  ['Sterne werden nicht gemerkt', "for (const [d, p] of Object.entries(l.privat)) if", "for (const [d, p] of []) if"],
  ['gescheitertes Speichern lässt Gelöschtes verschwinden', "app.setze(vorher, { kopien: [], weg: [], zurueck: true });", ''],
  ['die Reihenfolge der Ordner geht hinaus', " && !(f === 'p' && id.startsWith('o:'))", ''],
  ['alte Bilder bleiben für immer liegen', 'await N.teilWeg(b, n, da[n]).catch(() => {}); } l.bilder', '; } l.bilder'],
  ['Weggenommenes wird für alle gelöscht', "l.weg.push(id);\n", "{ l.weg.push(id); wegNehmen(l.heft, [id], l.geraet, jetzt); }\n"]];
let tot = 0; const text = fs.readFileSync(D, 'utf8'); for (const [n, a] of F) if (text.split(a).length !== 2) { console.log(`✗ TOTER ANKER (${text.split(a).length - 1}×): ${n}`); tot++; } if (process.env.NUR_ANKER || tot) { console.log(`${F.length} Anker · ${tot} tot`); process.exit(tot ? 1 : 0); }
const lauf = ([n, a, b]) => new Promise((fertig) => { const k = fs.mkdtempSync(path.join(os.tmpdir(), 'mr-regal-')); for (const x of ['kern', 'test/kern-regal.test.js', 'tests/briefkasten', 'package.json']) fs.cpSync(path.join(W, x), path.join(k, x), { recursive: true }); fs.writeFileSync(path.join(k, D), text.replace(a, () => b)); let aus = ''; const p = spawn('node', ['--test', '--test-force-exit', '--test-reporter=tap', 'test/kern-regal.test.js'], { cwd: k }), u = setTimeout(() => p.kill('SIGKILL'), 90000); p.stdout.on('data', (d) => { aus += d; }); p.on('close', () => { clearTimeout(u); fs.rmSync(k, { recursive: true, force: true }); const rot = aus.split('\n').filter((z) => /^not ok/.test(z)).length; console.log(`${rot ? '✓' : '✗ BLIND'} ${n} → ${rot} rot`); fertig(rot ? 0 : 1); }); });
let blind = 0; const l = [...F]; await Promise.all(Array.from({ length: 4 }, async () => { while (l.length) { const x = await lauf(l.shift()); blind += x; } })); console.log(`\n${F.length - blind} gefangen · ${blind} blind`); process.exit(blind ? 1 : 0);
