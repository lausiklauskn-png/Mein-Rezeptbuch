// Misst die Bedeutungssuche mit dem ECHTEN Modell, wie die App sie rechnet (Runde 4c, 22.12.2026): Modul 04 byte-gleich aus sbkim/ in einer vm,
// Modell Xenova/multilingual-e5-small (model_quantized.onnx, wie Modul 03), Suchtext und Auswahl aus kern/suche/bedeutung.mjs.
// Vorher (einmal): npm i @xenova/transformers@2.17.2 in einem eigenen Ordner; die Modelldateien (config.json, tokenizer.json, tokenizer_config.json,
// special_tokens_map.json, onnx/model_quantized.onnx) von huggingface.co/Xenova/multilingual-e5-small nach <MODELLE>/Xenova/multilingual-e5-small/.
// Aufruf: TRANSFORMERS=<ordner>/node_modules/@xenova/transformers/src/transformers.js MODELLE=<pfad>/ MIXARIUM=<klon> AUS=sinn.json node tools/sinn-messen.mjs
import { readFileSync, writeFileSync } from 'node:fs'; import vm from 'node:vm';
const { pipeline, env } = await import(process.env.TRANSFORMERS || '@xenova/transformers');
const R = process.env.WURZEL || process.cwd();
const B = await import(R + '/kern/suche/bedeutung.mjs');
const { alleKategorien, beschriftung, leereKategorien } = await import(R + '/kern/modell/kategorien.mjs');
env.allowLocalModels = true; env.allowRemoteModels = false; env.localModelPath = process.env.MODELLE || './models/';
const pipe = await pipeline('feature-extraction', 'Xenova/multilingual-e5-small', { quantized: true });
const vec = async (t) => new Float32Array((await pipe(t, { pooling: 'mean', normalize: true })).data);
const g = { console: { log() {}, warn() {} }, Float32Array, Math, Object, Array, Promise, Error, Number, String, isFinite, JSON, Set, Map, RegExp, Date };
g.window = g; g.globalThis = g; g.SbkimEmbedding = { embedQuery: (t) => vec('query: ' + t), embedPassage: (t) => vec('passage: ' + t) };
vm.createContext(g); vm.runInContext(readFileSync(R + '/sbkim/04_match.js', 'utf8'), g);
const FRAGEN = process.env.FRAGEN ? process.env.FRAGEN.split(',') : ['irgendwas mit kaffee', 'passendes getränk zu gulasch', 'etwas erfrischendes', 'für den winter', 'fisch', 'ohne fleisch', 'kuchen mit obst', 'steuererklärung abgeben', 'gulasch'];   /* FRAGEN=a,b: nur diese messen */
/* Verfahrens-Vergleich (Sage docs/LEHRE-EMBEDDING-MATCH-KALIBRIERUNG.md, „Schnipsel-Mittel“): je Frage die Rezepte, die nach Augenmaß dazugehören.
   Gemessen wird die Lücke min(dazu) − max(nicht dazu) und der Rang der dazugehörigen – heute (ein Text je Rezept) gegen Schnipsel-Mittel
   (Name, Kategorie, Zutaten, erster Schritt einzeln eingebettet, die vier Paar-Kosinusse mit der Frage gemittelt). */
const DAZU = { Rezeptbuch: {
  'irgendwas mit kaffee': ['Melya'],
  'gulasch': ['Szegediner Gulasch', 'Muttis Gulasch von der Beinscheibe', 'Würzfleisch nach DDR-Art'],
  'fisch': ['Bandnudeln mit Lachs', 'Rotbarschfilet mit Möhren und Senfcreme'],
  'kuchen mit obst': ['Saftiger Karottenkuchen', 'Erdbeer-Joghurt-Torte'],
  'etwas erfrischendes': ['Frucht-Shake', 'Bora Bora', 'Tropical Creamwave', 'Tropical-Sunrise-Bowle', 'Tropische Kokostraum-Bowle, alkoholfrei'] } };
const aus = {};
for (const [name, datei] of [['Rezeptbuch', R + '/neu/start-rezepte.json'], ['Mixarium', (process.env.MIXARIUM || '../Mein-Mixarium') + '/neu/start-getraenke.json']]) {
  const d = JSON.parse(readFileSync(datei, 'utf8')); const rs = d.recipes.map((r, i) => ({ ...r, uid: r.uid || 'r' + i }));
  const kat = { ...leereKategorien(), ...(d.kategorien || {}) }; const nm = new Map(alleKategorien(rs, kat).map((c) => [c.id, beschriftung(c, 'de', kat)]));
  const korpus = await B.korpus(rs, (r) => nm.get(r.cat) || '', { einbetten: (t) => g.SbkimEmbedding.embedPassage(t) });
  aus[name] = {};
  for (const f of FRAGEN) {
    const roh = await g.SbkimMatch.queryLocal(f, korpus.length, { corpus: korpus, hybrid: true, exclude: true });
    const st = await B.sucheBedeutungStufen(g.SbkimMatch, f, korpus, { embedding: g.SbkimEmbedding }), ids = st.oben;
    const qv = await g.SbkimEmbedding.embedQuery(f), alle = korpus.map((k) => ({ name: k.label, kos: +g.SbkimMatch.match(qv, k.passageVec).toFixed(4) })).sort((a, b) => b.kos - a.kos);
    const wert = new Map(korpus.map((k) => [k.anchorId, g.SbkimMatch.match(qv, k.passageVec)]));
    aus[name][f] = { treffer: ids.map((u) => ({ name: rs.find((r) => r.uid === u).name, kos: +wert.get(u).toFixed(4) })), vorher: roh.length, bester: roh.length ? +Math.max(...roh.map((t) => t.score)).toFixed(4) : null,
      weniger: st.weniger.map((u) => ({ name: rs.find((r) => r.uid === u).name, kos: +wert.get(u).toFixed(4) })), alle,
      naechster: (() => { const draussen = roh.filter((t) => !ids.includes(t.anchorId)).sort((a, b) => b.score - a.score)[0]; return draussen ? { name: draussen.label, kos: +draussen.score.toFixed(4) } : null; })() };
  }
  if (DAZU[name]) {   /* Schnipsel-Mittel gegen heute */
    const schn = [];
    for (const r of rs) { const teile = [r.name, nm.get(r.cat) || '', (r.ings || []).map((z) => z.name).filter(Boolean).join(', '), (r.steps || [])[0]?.txt || ''].filter((t) => String(t).trim());
      schn.push({ name: r.name, vecs: await Promise.all(teile.map((t) => g.SbkimEmbedding.embedPassage(t))) }); }
    aus[name].vergleich = {};
    for (const [f, dazu] of Object.entries(DAZU[name])) {
      const qv = await g.SbkimEmbedding.embedQuery(f);
      const heute = korpus.map((k) => ({ name: k.label, kos: g.SbkimMatch.match(qv, k.passageVec) }));
      const mittel = schn.map((x) => ({ name: x.name, kos: x.vecs.reduce((a, v) => a + g.SbkimMatch.match(qv, v), 0) / x.vecs.length }));
      const bewerte = (l) => { const o = l.slice().sort((a, b) => b.kos - a.kos), ja = o.filter((x) => dazu.includes(x.name)), nein = o.filter((x) => !dazu.includes(x.name));
        return { luecke: +(Math.min(...ja.map((x) => x.kos)) - Math.max(...nein.map((x) => x.kos))).toFixed(4), raenge: ja.map((x) => o.indexOf(x) + 1), oben3: o.slice(0, 3).map((x) => x.name + ' ' + x.kos.toFixed(4)) }; };
      aus[name].vergleich[f] = { heute: bewerte(heute), schnipselMittel: bewerte(mittel) };
    }
  }
}
writeFileSync(process.env.AUS || 'final.json', JSON.stringify(aus, null, 1)); console.log(JSON.stringify(aus));
