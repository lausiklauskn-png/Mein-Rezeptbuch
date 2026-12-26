// Küchen-Kern · Bedeutungssuche („Sinn-Suche“). Übernommen aus der alten App, nicht neu gebaut:
// die geprüften Bausteine Modul 03 (Embedding, multilingual-e5-small) und Modul 04 (Match: Hybrid aus Bedeutung und
// Wort, Multi-Query über Synonyme) werden byte-gleich aus sbkim/ geladen — NUR diese zwei, erst wenn die Sinn-Suche
// eingeschaltet wird, ohne Siegel, Widget, Spore oder Netz-Bausteine. Der Suchtext je Rezept ist derselbe wie bisher
// (Name, Geschmack, Zutaten, Kategorie). Der Deckel von 120 Rezepten ist weg; jeder Vektor wird je Rezept gemerkt.
// Benannte Grenze: das Modell lädt beim ersten Einschalten aus dem Netz (transformers.js und Modell-Datei).
import { merkmaleVon, merkmalName } from '../modell/doppel.mjs';
export const BAUSTEINE = ['03_embedding.js', '04_match.js'];
export const SYNONYME = {"torte":["kuchen"],"kuchen":["torte"],"cocktail":["drink"],"drink":["cocktail","getränk"],"getränk":["drink","getraenk"],"limo":["limonade"],"limonade":["limo"],"smoothie":["shake"],"shake":["smoothie"],"alkoholfrei":["mocktail"],"mocktail":["alkoholfrei"],"plätzchen":["keks"],"keks":["plätzchen","plaetzchen"],"kfz":["auto"],"auto":["kfz","wagen"],"wagen":["auto"],"notebook":["laptop"],"laptop":["notebook"],"handy":["smartphone"],"smartphone":["handy"],"arznei":["medikament"],"medikament":["arznei","arzneimittel"],"foto":["bild"],"bild":["foto"]};

let ladung = null;
const skript = (doc, src) => new Promise((gut, schlecht) => { const el = doc.createElement('script'); el.src = src; el.onload = () => gut(); el.onerror = () => schlecht(new Error('Baustein nicht geladen: ' + src)); doc.head.appendChild(el); });
/** Lädt Modul 03 und 04 nacheinander (einmal). basis: Ordner der sbkim-Bausteine, z. B. '../sbkim/'. */
export function ladeBausteine(basis, doc = document, w = window) {
  workerVerfolgen(w);
  if (w.SbkimEmbedding && w.SbkimMatch) return Promise.resolve();
  if (!ladung) ladung = BAUSTEINE.reduce((p, b) => p.then(() => skript(doc, basis + b)), Promise.resolve()).catch((f) => { ladung = null; throw f; });
  return ladung;
}
/* Hängendes Laden (Klaus 22.12.2026, Handy: das Sprachmodell lud, das Handy ging kurz zu, danach „ließ sich nicht laden“, und ein neuer Tipp startete
   nichts mehr). Modul 03 setzt seine Ladung nur bei einem FEHLER zurück; hängt ein Abruf oder der Worker, bleibt sie offen, bis die Seite neu geladen
   wird. sbkim/ ist eine Kanon-Kopie und bleibt unangetastet – darum hier: */
/* Den alten Worker beenden, bevor Modul 03 frisch geladen wird (Fund Workflow PDF, 26.12.2026: sonst laufen zwei). Modul 03 legt seinen Worker als
   Modul-Worker aus einer blob:-Adresse an und gibt ihn nicht heraus; bis Sage es repariert (PR #1225), merkt sich der Kern solche Worker hier.
   Die Apps legen selbst keine Worker an (gesucht in kern/ und neu/). */
const MODUL03_WORKER = new Set();
let verfolgt = false;
function workerVerfolgen(w) {
  if (verfolgt || !w || typeof w.Worker !== 'function') return; verfolgt = true;
  const W0 = w.Worker;
  const W1 = function (url, o) { const x = new W0(url, o); if (String(url).startsWith('blob:') && o && o.type === 'module') MODUL03_WORKER.add(x); return x; };
  W1.prototype = W0.prototype; try { w.Worker = W1; } catch { /* gesperrt: dann bleibt es beim Alten */ }
}
/** Beendet die Worker, die Modul 03 angelegt hat. Zurück: wie viele. */
export function alteWorkerBeenden() { let n = 0; for (const x of MODUL03_WORKER) { try { x.terminate(); n++; } catch { /* schon weg */ } } MODUL03_WORKER.clear(); return n; }
/** Lädt Modul 03 frisch (neues Skript, eigener Zustand); eine hängende Ladung der alten Fassung wird nicht mehr abgewartet, ihr Worker beendet. */
export function frischLaden(basis, doc = document, w = window) {
  alteWorkerBeenden();
  try { delete w.SbkimEmbedding; } catch { w.SbkimEmbedding = undefined; }
  ladung = null;
  return skript(doc, basis + BAUSTEINE[0] + '?neu=' + Date.now()).then(() => (w.SbkimMatch ? undefined : ladeBausteine(basis, doc, w)));
}
/* Fristen in WACHZEIT (Fund Workflow PDF, 26.12.2026): ein Standby darf keine Frist auslösen. Gezählt wird nur, solange die Seite sichtbar ist;
   ist sie verborgen, ruht die Uhr. Eine Frist ist ein Wächter gegen Hängen, keine Grenze für die Dauer: für das Lesen des ganzen Bestands gibt es
   NIE eine Gesamtfrist, nur die Frist je einzelner Einbettung. */
/** Endet nach ms Wachzeit ohne Antwort mit fehler(). doc: für visibilitychange (ohne: gewöhnliche Uhr). */
export function mitWachfrist(zusage, ms, { doc = globalThis.document, fehler = () => new Error('Frist abgelaufen') } = {}) {
  let rest = ms, ab = 0, uhr = 0, aus = null;
  const verborgen = () => !!doc && doc.visibilityState === 'hidden';
  const anhalten = () => { if (uhr) { clearTimeout(uhr); uhr = 0; rest -= Date.now() - ab; } };
  const laufen = () => { if (!uhr && !verborgen()) { ab = Date.now(); uhr = setTimeout(() => aus?.(fehler()), Math.max(0, rest)); } };
  const sicht = () => (verborgen() ? anhalten() : laufen());
  const abbruch = new Promise((_, nein) => { aus = nein; });
  doc?.addEventListener?.('visibilitychange', sicht); laufen();
  return Promise.race([Promise.resolve(zusage), abbruch]).finally(() => { anhalten(); aus = null; doc?.removeEventListener?.('visibilitychange', sicht); });
}
/** Wartet auf eine Ladung mit Wächter. Kommt frist ms lang kein Fortschritts-Ereignis, endet sie mit dem Fehler art 'haengt'; abbrechen(art)
 *  beendet sie sofort (art 'unterbrochen'). zuletzt(): Zeitpunkt des letzten Fortschritts. Die Ladung selbst läuft weiter, wird aber nicht mehr abgewartet. */
export function mitWaechter(zusage, { frist = 90000, ereignis = 'sbkim:embedding-progress', w = window } = {}) {
  let zuletzt = Date.now(), uhr = 0, aus = null;
  const fehler = (art) => Object.assign(new Error(art === 'haengt' ? 'Das Laden kam nicht weiter' : 'Das Laden wurde unterbrochen'), { art });
  const stellen = () => { w.clearTimeout(uhr); uhr = w.setTimeout(() => aus?.(fehler('haengt')), frist); };
  const hoer = () => { zuletzt = Date.now(); stellen(); };
  const abbruch = new Promise((_, schlecht) => { aus = schlecht; });
  w.addEventListener(ereignis, hoer); stellen();
  const fertig = Promise.race([Promise.resolve(zusage), abbruch]).finally(() => { w.clearTimeout(uhr); w.removeEventListener(ereignis, hoer); aus = null; });
  return { zusage: fertig, abbrechen: (art = 'unterbrochen') => aus?.(fehler(art)), zuletzt: () => zuletzt };
}
/** Suchtext eines Rezepts, wie in der alten App. */
export function passage(r, katName = '') {
  return [String(r.name), ...(Array.isArray(r.flavors) ? r.flavors : []), ...(Array.isArray(r.ings) ? r.ings.map((z) => (z && (z.name || z.origName)) || '') : []), katName, ...merkmaleVon(r).flatMap((m) => [merkmalName(m, 'de'), merkmalName(m, 'en')])].filter(Boolean).join(', ');   // Merkmale nur, wo gesetzt: sonst bleibt der Text gleich und nichts wird neu eingelesen
}
const gemerkt = new Map();   // uid → { text, vec }
/* Kein stilles Scheitern (Klaus 26.12.2026; bis Kern 0.56 `catch { continue; }`): Fehlschläge zählen, Grund und Fortschritt auch beim Scheitern. */
/** Baut den Korpus für alle Rezepte. Ein Rezept, dessen Suchtext sich nicht geändert hat, wird nicht neu eingebettet.
 *  o: { einbetten, fortschritt(i, n, { fehler }), fehlschlag(f, r), gelungen(r, vec) }. Am Array (nicht aufzählbar): fehler, fehlerText, gesamt. */
export async function korpus(rezepte, katNameVon, { einbetten, fortschritt, fehlschlag, gelungen } = {}) {
  const aus = [], da = new Set(); let fehler = 0, fehlerText = '';
  for (let i = 0; i < rezepte.length; i++) {
    const r = rezepte[i], text = passage(r, katNameVon(r)); da.add(r.uid);
    let g = gemerkt.get(r.uid);
    if (!g || g.text !== text) {
      let roh;
      try { roh = await einbetten(text); if (!roh || !(roh.length > 0)) throw new Error('leerer Vektor'); }
      catch (f) { if (f && f.abbruch) throw f;   /* hängt das Modell (Frist je Einbettung), endet das Lesen hier; das Gelesene ist blockweise gespeichert */
        fehler++; if (!fehlerText) fehlerText = String((f && f.message) || f || 'unbekannt'); try { fehlschlag?.(f, r); } catch { /* Anzeige */ } fortschritt?.(i + 1, rezepte.length, { fehler }); continue; }
      g = { text, vec: roh instanceof Float32Array ? roh : new Float32Array(roh) }; gemerkt.set(r.uid, g);
      await gelungen?.(r, g.vec);   /* Vektorspeicher: blockweise ablegen */
    }
    fortschritt?.(i + 1, rezepte.length, { fehler });   /* auch für behaltene Vektoren: „x von y“ steht immer da */
    aus.push({ label: String(r.name), anchorId: String(r.uid), passageVec: g.vec, text });
  }
  for (const k of gemerkt.keys()) if (!da.has(k)) gemerkt.delete(k);
  Object.defineProperties(aus, { fehler: { value: fehler }, fehlerText: { value: fehlerText }, gesamt: { value: rezepte.length } });
  return aus;
}
/** Legt einen Vektor in den Merker (aus dem Vektorspeicher, Fingerabdruck geprüft): korpus() bettet ihn dann nicht neu ein. */
export function korpusMerken(uid, text, vec) { gemerkt.set(uid, { text, vec }); }
/** Vergisst alle gemerkten Vektoren (nach einem Modellwechsel). */
export function korpusVergessen() { gemerkt.clear(); }
/* Lesen beim Start nur, wenn das Modell sicher da ist: transformers.js 2.17.2 legt es im Cache „transformers-cache“ unter der Adresse bei Hugging Face ab. */
export const MODELL_CACHE = 'transformers-cache';
export const MODELL_DATEIEN = ['config.json', 'tokenizer.json', 'tokenizer_config.json', 'onnx/model_quantized.onnx'];
/** Liegt das Modell vollständig im Cache? Ohne Abruf, ohne einen leeren Cache anzulegen; im Zweifel false. */
export async function modellImCache({ caches = globalThis.caches, modell = 'Xenova/multilingual-e5-small', host = 'https://huggingface.co/' } = {}) {
  try {
    if (!caches || typeof caches.has !== 'function' || !(await caches.has(MODELL_CACHE))) return false;
    const c = await caches.open(MODELL_CACHE);
    for (const d of MODELL_DATEIEN) if (!(await c.match(`${host}${modell}/resolve/main/${d}`))) return false;
    return true;
  } catch { return false; }
}
/* Schwelle der Bedeutungssuche (Hauptsitzung 22.12.2026, Klaus: „Irgendwas mit Kaffee“ ergab 12 von 13 Treffern, „passendes Getränk zu Gulasch“
   12 bunt gemischte). Bis hier gab sucheBedeutung immer die besten 12 zurück und warf den Wert weg. Gemessen mit dem echten Modell
   (multilingual-e5-small, quantisiert, wie Modul 03) an den 42 Startrezepten und den 13 Startgetränken des Mixariums: die Kosinusse liegen eng
   (Treffer 0,82–0,87, der Rest 0,77–0,82). Darum zählt beides: ein Mindestwert UND der Abstand zum besten Treffer, dazu eine kleine Höchstzahl.
   Die Messwerte stehen in CLAUDE.md. Gerechnet wird mit der Frage selbst – die Synonym-Varianten (queryLocalMulti) hoben einzelne Treffer über die
   Frage hinaus (gemessen: „getränk → drink“ hob Getränke über die Gulasch-Gerichte). Ein BM25-Treffer zählt nicht von allein: er traf das Füllwort
   „mit“ (Dragon Roll bei „Irgendwas mit Kaffee“). „ohne …“ filtert Modul 04 vorher heraus (exclude). */
export const SINN_MIN = 0.815, SINN_ABSTAND = 0.012, SINN_HOECHSTENS = 6;
/** Wählt aus den Treffern von Modul 04 (score = Kosinus) die, die über der Schwelle liegen; die besten zuerst. */
export function sinnAuswahl(treffer, { min = SINN_MIN, abstand = SINN_ABSTAND, hoechstens = SINN_HOECHSTENS } = {}) {
  const t = (treffer || []).filter((x) => x && Number.isFinite(x.score)).sort((a, b) => b.score - a.score);
  if (!t.length) return [];
  const bester = t[0].score;
  return t.filter((x) => x.score >= min && x.score >= bester - abstand).slice(0, hoechstens);
}
/** Sucht nach Bedeutung; gibt die uids der Treffer über der Schwelle zurück, die besten zuerst (leer = „auch nach Bedeutung nichts“).
 *  match: window.SbkimMatch. o: { min, abstand, hoechstens } (eine Zahl gilt als hoechstens, wie das frühere k). */
export async function sucheBedeutung(match, anfrage, corpus, o = {}) {
  const wahl = typeof o === 'number' ? { hoechstens: o } : o;
  return (await sucheBedeutungStufen(match, anfrage, corpus, { ...wahl, bis: 0 })).oben;   /* nur oben, ohne Rangfolge darunter */
}
/* Oben und eingeklappt (Hauptsitzung 22.12.2026, Klaus: „Beim Wert von unter 84 oder 85 können auch manche Sachen rausfallen, die in etwa in
   Frage gekommen wären“). Die Schwelle oben entscheidet nur, was OBEN steht. Alles Weitere bis SINN_BIS steht in Rangfolge eingeklappt darunter
   („Weniger passend · n“): nichts verschwindet still. Die Rangfolge unten ist der rohe Kosinus über ALLE Rezepte – auch unter dem Boden 0,80 von
   Modul 04, sonst stünde bei einer fremden Frage („Steuererklärung“) unten nichts. Der Ausschluss-Filter („ohne Fleisch“) gilt oben wie unten. */
export const SINN_BIS = 12;
/* Mit Worttreffern (Klaus 26.12.2026, Mixarium: „9 weitere Getränke, die nicht in den näheren Umkreis kommen“): unten nur, was den Boden von Modul 04
   erreicht (SINN_BODEN), höchstens SINN_WENIGER_WORT. Ohne Worttreffer bleibt es bei SINN_BIS, auch unter dem Boden (Klaus 22.12.). */
export const SINN_BODEN = 0.80, SINN_WENIGER_WORT = 5;
/** Wie sucheBedeutung, gibt aber { oben, weniger } zurück (uids, die besten zuerst). o: { min, abstand, hoechstens, bis, embedding }. */
export async function sucheBedeutungStufen(match, anfrage, corpus, o = {}) {
  const { bis = SINN_BIS, embedding = globalThis.SbkimEmbedding, ohne = [], ...wahl } = o;
  if (!corpus || !corpus.length) return { oben: [], weniger: [] };   /* nichts zu suchen – und kein Fragevektor, der hängen könnte */
  const treffer = await match.queryLocal(anfrage, Math.max(1, corpus.length), { corpus, hybrid: true, exclude: true });
  /* ohne (Klaus 25.12.2026): was schon nach WORT dasteht. Die Schwelle misst weiter am besten Treffer ÜBERHAUPT – ein Worttreffer ganz vorn hebt
     keinen schwachen Bedeutungstreffer nach oben –, danach fällt es aus beiden Stufen heraus, und unten wird bis SINN_BIS aufgefüllt. */
  const weg = new Set(ohne || []);
  const oben = sinnAuswahl(treffer, wahl).map((t) => t.anchorId).filter((id) => id && !weg.has(id)), da = new Set([...oben, ...weg]);
  let rang = treffer.map((t) => ({ id: t.anchorId, kos: t.score }));
  if (bis > oben.length && embedding && typeof embedding.embedQuery === 'function' && typeof match.match === 'function') {
    try {
      const qv = await embedding.embedQuery(anfrage);
      const ex = typeof match.parseExclusions === 'function' ? match.parseExclusions(anfrage) : null;
      const c = ex && typeof match.applyExclusions === 'function' ? match.applyExclusions(corpus, ex, (it) => it.text || it.label) : corpus;
      rang = c.map((it) => ({ id: it.anchorId, kos: match.match(qv, it.passageVec) }));
    } catch (e) { console.warn('Rangfolge der Bedeutungssuche:', e?.message || e); }   /* dann bleibt die Rangfolge aus queryLocal (nur ab 0,80) */
  }
  const mitWort = weg.size > 0, platz = mitWort ? Math.min(SINN_WENIGER_WORT, Math.max(0, bis - oben.length)) : Math.max(0, bis - oben.length);
  const weniger = rang.filter((t) => t.id && !da.has(t.id) && Number.isFinite(t.kos) && (!mitWort || t.kos >= SINN_BODEN)).sort((a, b) => b.kos - a.kos).slice(0, platz).map((t) => t.id);
  return { oben, weniger, kos: Object.fromEntries(rang.filter((t) => t.id && Number.isFinite(t.kos)).map((t) => [t.id, t.kos])) };
}
/* „Nach Passung“ (Klaus 26.12.2026): ist die Sinn-Suche an und der Index gelesen, stehen die Worttreffer nach Kosinus absteigend. Ein Treffer ohne
   Wert (sein Einbetten scheiterte) kommt ans Ende, in eigener Reihenfolge; Gleichstand behält die eigene Reihenfolge. */
/** Ordnet eine Liste nach kos (Kennung → Kosinus, aus sucheBedeutungStufen). id(r): Kennung eines Eintrags. */
export function nachPassung(liste, kos, id = (r) => r.uid) {
  const mit = [], ohne = [];
  (liste || []).forEach((r, i) => { const k = kos ? kos[id(r)] : undefined; (Number.isFinite(k) ? mit : ohne).push({ r, i, k }); });
  mit.sort((a, b) => b.k - a.k || a.i - b.i);
  return [...mit, ...ohne].map((x) => x.r);
}
/** Fragt die Frage nach „passt zu …“? Dann sagt die App unter den Treffern, dass „KI prüft“ so etwas beurteilen kann. */
export const istPasstFrage = (f) => /\b(passt|passen|passend\w*|dazu|harmonier\w*)\b|\bzu\s+(dem|der|den|einem|einer)?\s*\S{3,}/i.test(String(f || ''));
