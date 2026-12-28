// Küchen-Kern · Vektorspeicher der Sinn-Suche (Auftrag R8, Klaus 26.12.2026: „Es muss funktionieren.“ Die Vektoren überleben den Neustart,
// nachgelesen wird nur der Unterschied – wie bei einer Synchronisation). Bauregel für alle Apps: docs/BAUREGEL_VEKTOREN_NACHLESEN.md.
//  · Ablage: IndexedDB, eigene Datenbank je Ausgabe (der Name kommt von der App, wie beim übrigen Speicher).
//  · Je Eintrag: uid, Fingerabdruck (SHA-256 über den Suchtext aus passage()), Vektor (Float32Array) und die Modellkennung.
//  · Andere Modellkennung → alles verwerfen und neu lesen. Ein beschädigter oder fremder Eintrag (falsche Länge, NaN) wird verworfen, nie benutzt.
//  · Geschrieben wird gebündelt (blockweise, je BLOCK Einträge eine Transaktion): ein abgebrochenes Lesen beginnt nicht von vorn.
//  · Ein Eintrag, dessen Einbetten scheitert, wird nicht gespeichert und beim nächsten Mal wieder versucht.
//  · Speicher voll oder gesperrt: es geht weiter wie bisher, nur im Arbeitsspeicher (nurArbeitsspeicher), und die App sagt es einmal.
//  · Die Vektoren bleiben auf dem Gerät: sie gehen weder in die Sicherung noch in den Tresor noch nach draußen.
// Der Baustein wird erst geladen, wenn die Sinn-Suche gebraucht wird (neu/sinn-lesen.mjs).
import { korpus, korpusMerken, passage } from './bedeutung.mjs';
import { BEDEUTUNG } from '../oberflaeche/modellablage.mjs';

export const VEKTOR_DIM = 384, BLOCK = 25;
/* Die Modellkennung ändert sich, wenn sich das Modell ändert: Name, fester Stand (Revision) und SHA-256 der Modelldatei aus dem Pin der Ablage,
   dazu die Fassung von transformers.js, die Modul 03 lädt (sie bestimmt Zerlegung und Rechnung). Eine Probe besteht darauf, dass die Fassung hier
   dieselbe ist wie in sbkim/03_embedding.js – sonst blieben alte Vektoren nach einem Wechsel stehen. */
export const TRANSFORMERS_FASSUNG = '2.17.2';
const ONNX = Object.entries(BEDEUTUNG.dateien).find(([d]) => d.endsWith('.onnx'));
/* Modell-unabhängig (Klaus 26.12.2026: „die Apps nutzen wahrscheinlich verschiedene Bedeutungsmodelle“): id + Revision + SHA der Gewichtsdatei +
   Vektorlänge + Rechenart (quantisiert) + Fassung der Vorsilben („query: “/„passage: “) + Fassung von transformers.js. Vorbild Familienakte sameModel
   (id, revision, dim). Ein Bestand OHNE Kennung gilt als genau dieses Modell (e5-small 761b726d): so liest niemand unnötig alles neu. */
export const PRAEFIX_FASSUNG = 'e5-1';
export const MODELL_KENNUNG = `${BEDEUTUNG.modell}@${BEDEUTUNG.revision.slice(0, 12)}#${ONNX ? ONNX[1][0].slice(0, 16) : '?'}|dim${VEKTOR_DIM}|q8|praefix-${PRAEFIX_FASSUNG}|transformers-${TRANSFORMERS_FASSUNG}`;

/** SHA-256 eines Texts als Hex. ⚠ In Apps mit Tresor ist ein bloßer SHA-256 zu wenig (er verrät, ob ein bestimmter Text da ist): dort HMAC mit
 *  einem Schlüssel aus dem Tresor und alles versiegelt – siehe Bauregel. Rezeptbuch und Mixarium haben keinen Tresor für Rezepte. */
export async function fingerabdruck(text, subtle = globalThis.crypto?.subtle) {
  const roh = await subtle.digest('SHA-256', new TextEncoder().encode(String(text)));
  return [...new Uint8Array(roh)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
const LADEN = 'v';
const gueltig = (e) => e && typeof e.uid === 'string' && /^[0-9a-f]{64}$/.test(e.fp || '') && (e.m === undefined || typeof e.m === 'string')
  && e.vec instanceof Float32Array && e.vec.length === VEKTOR_DIM && e.vec.every(Number.isFinite);
const anfrage = (a) => new Promise((gut, schlecht) => { a.onsuccess = () => gut(a.result); a.onerror = () => schlecht(a.error); });
const fertig = (t) => new Promise((gut, schlecht) => { t.oncomplete = () => gut(); t.onerror = () => schlecht(t.error); t.onabort = () => schlecht(t.error || new Error('abgebrochen')); });

/** Öffnet den Speicher. dbName: eigene Datenbank je Ausgabe. Wirft nie: ohne IndexedDB arbeitet er nur im Arbeitsspeicher. */
export function vektorspeicher(dbName, { idb = globalThis.indexedDB } = {}) {
  let db = null, aus = !idb;
  const hol = async () => {
    if (aus) return null;
    if (db) return db;
    try {
      const auf = (v) => { const a = idb.open(dbName, v); a.onupgradeneeded = () => { if (!a.result.objectStoreNames.contains(LADEN)) a.result.createObjectStore(LADEN, { keyPath: 'uid' }); }; return anfrage(a); };
      db = await auf(1);
      if (!db.objectStoreNames.contains(LADEN)) { const v = db.version + 1; db.close(); db = await auf(v); }   /* eine Datenbank ohne Tabelle (fremd angelegt): nachrüsten */
      return db;
    } catch { aus = true; return null; }
  };
  return {
    get nurArbeitsspeicher() { return aus; },
    /** Liest alle Einträge zur Kennung. Zurück: { eintraege: Map(uid → { fp, vec }), neuesModell, verworfen }. Fremde, kaputte und Einträge einer
     *  anderen Kennung werden gelöscht. */
    async laden(kennung) {
      const d = await hol(); const eintraege = new Map(); if (!d) return { eintraege, neuesModell: false, verworfen: 0 };
      let alle; try { alle = await anfrage(d.transaction(LADEN).objectStore(LADEN).getAll()); } catch { return { eintraege, neuesModell: false, verworfen: 0 }; }
      const weg = []; let anderesModell = 0;
      for (const e of alle || []) {
        if (!gueltig(e)) { weg.push(e && e.uid); continue; }
        if ((e.m ?? MODELL_KENNUNG) !== kennung) { anderesModell++; weg.push(e.uid); continue; }   /* ohne Kennung = das heutige Modell; nie zwei Modelle mischen */
        eintraege.set(e.uid, { fp: e.fp, vec: e.vec });
      }
      if (weg.length) await this.loeschen(weg.filter((u) => u != null)).catch(() => {});
      return { eintraege, neuesModell: anderesModell > 0, verworfen: weg.length - anderesModell };
    },
    /** Schreibt Einträge [{ uid, fp, vec }] in EINER Transaktion. Speicher voll oder gesperrt → nurArbeitsspeicher, zurück false. */
    async schreiben(liste, kennung) {
      const d = await hol(); if (!d || !liste.length) return !!d;
      try { const t = d.transaction(LADEN, 'readwrite'), s = t.objectStore(LADEN); for (const e of liste) s.put({ uid: String(e.uid), fp: e.fp, vec: e.vec, m: kennung }); await fertig(t); return true; }
      catch { aus = true; return false; }
    },
    async loeschen(uids) { const d = await hol(); if (!d || !uids.length) return; const t = d.transaction(LADEN, 'readwrite'), s = t.objectStore(LADEN); for (const u of uids) s.delete(String(u)); await fertig(t); },
    async leeren() { const d = await hol(); if (!d) return; const t = d.transaction(LADEN, 'readwrite'); t.objectStore(LADEN).clear(); await fertig(t); },
  };
}

/** Wie viele Rezepte müssen gelesen werden? Vergleicht die Fingerabdrücke mit dem Speicher (ohne zu rechnen).
 *  Zurück: { fps: Map(uid → fp), zuLesen: Zahl, stand } – stand ist das Ergebnis von laden(). */
export async function abgleichVorbereiten(rezepte, katNameVon, speicher, kennung) {
  const stand = await speicher.laden(kennung), fps = new Map(); let zuLesen = 0;
  for (const r of rezepte) { const fp = await fingerabdruck(passage(r, katNameVon(r))); fps.set(String(r.uid), fp); const g = stand.eintraege.get(String(r.uid)); if (!g || g.fp !== fp) zuLesen++; }
  return { fps, zuLesen, stand };
}
/** Abgleich: legt die gespeicherten Vektoren in den Merker des Kerns, bettet nur Neues und Geändertes ein (korpus), speichert blockweise und löscht,
 *  was es nicht mehr gibt. o: { einbetten, fortschritt(i, n, { fehler, gelesen, zuLesen }), fehlschlag, vorbereitet } – vorbereitet: Ergebnis von
 *  abgleichVorbereiten (sonst wird es hier geholt). Zurück: der Korpus (wie korpus(), mit fehler/fehlerText/gesamt) und am Array: zuLesen, neuesModell. */
export async function korpusAbgleichen(rezepte, katNameVon, speicher, kennung, o = {}) {
  const v = o.vorbereitet || await abgleichVorbereiten(rezepte, katNameVon, speicher, kennung);
  for (const r of rezepte) { const u = String(r.uid), g = v.stand.eintraege.get(u); if (g && g.fp === v.fps.get(u)) korpusMerken(r.uid, passage(r, katNameVon(r)), g.vec); }
  let puffer = [], gelesen = 0;
  const leeren = async () => { if (!puffer.length) return; const b = puffer; puffer = []; await speicher.schreiben(b, kennung); };
  const k = await korpus(rezepte, katNameVon, {
    einbetten: o.einbetten, fehlschlag: o.fehlschlag,
    gelungen: (r, vec) => { gelesen++; puffer.push({ uid: String(r.uid), fp: v.fps.get(String(r.uid)), vec }); if (puffer.length >= BLOCK) return leeren(); },
    fortschritt: (i, n, x) => o.fortschritt?.(i, n, { ...x, gelesen, zuLesen: v.zuLesen }),
  });
  await leeren();
  const da = new Set(rezepte.map((r) => String(r.uid))), weg = [...v.stand.eintraege.keys()].filter((u) => !da.has(u));
  if (weg.length) await speicher.loeschen(weg).catch(() => {});
  Object.defineProperties(k, { zuLesen: { value: v.zuLesen }, neuesModell: { value: v.stand.neuesModell }, gelesen: { value: gelesen } });
  return k;
}
