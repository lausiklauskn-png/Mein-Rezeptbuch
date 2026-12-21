// Küchen-Kern · Gemeinsamer Tresor-Ordner für alle Pro-Apps (Klaus 07.12.2026: „Die Sicherungen können als JSON gemacht werden, aber das
// Backup der App, und das soll alles im Prinzip alles an einem Ort sein. Auch von meinem Mixarium.“).
// Ein Ordner, den der Mensch einmal je App wählt (dauerhaft gemerkt). Darin legt JEDE App ihren eigenen Unterordner an:
//   <Tresor>/<App-Titel>/Sicherungen/   Komplett-Sicherungen (Format von kern/sicherung schreibe(), ohne KI-Schlüssel)
//                                       „… (auto).json“: automatisch, höchstens einmal am Tag, nur wenn sich etwas geändert hat;
//                                       die letzten AUTO_BEHALTEN bleiben, ältere automatische werden gelöscht – von Hand gespeicherte NIE.
//   <Tresor>/<App-Titel>/Rezepte/       je Rezept eine Datei unter seinem Namen (Sicherungsformat mit einem Rezept)
//   <Tresor>/<App-Titel>/Bibliothek/    die Rezeptbücher (Klaus 08.12.2026, „aha, das sind meine Rezepte, ich muss nicht lange suchen“):
//                                       je Buch EINE Datei „<Buch>.json“ (Komplett-Sicherung ohne KI-Schlüssel). Das offene Buch wird in
//                                       seine Datei ÜBERSCHRIEBEN – nie „ (2)“, nie „(1)“. Vor der ersten Änderung nach dem Öffnen und danach
//                                       höchstens alle KOPIE_ABSTAND kommt der alte Inhalt als „<Buch> (kopie) <Datum Uhrzeit>.json“ nach
//                                       Sicherungen/; von diesen Kopien bleiben JE BUCH die KOPIEN_BEHALTEN neuesten (Klaus 21.12.2026; bis Kern 0.48
//                                       galten die 5 über alle Bücher zusammen – ersetzt, nicht still getauscht).
// App-neutral: Titel und Name des Rezepte-Ordners kommen von der App (Mein Rezeptbuch, Muttis Rezeptbuch, Mein Mixarium).
// Der In-App-Tresor (kern/speicher/tresor.mjs) bleibt davon unberührt.
//
// Die Dateiarbeit macht `nativ` – je Plattform eine Tür, alle mit denselben Aufrufen:
//   nativ = { art: 'android'|'windows'|'browser', stand()→{gewaehlt, ort, erlaubnis:'ja'|'fragen'}, waehlen()→{ort}|null (null = abgebrochen),
//             bestaetigen()→bool, liste(ordner)→[{name, groesse, datum}], lies(pfad)→string|null, schreibe(pfad, text), loesche(pfad)→bool }
//   Android  Plugin „TresorOrdner“ (paket/android/TresorOrdnerPlugin.java.vorlage, eingesetzt von nachbessern.mjs, Schritt 10)
//   Windows  die Hülle beantwortet app://paket/_tresor/… (paket/windows/haupt.cjs) – keine Brücke, kein Vorlade-Skript
//   Browser  showDirectoryPicker (Chrome/Edge am Computer); der Ordner liegt in IndexedDB, nach einem Neustart fragt der Browser
//            einmal nach („bestaetigen“, braucht einen Tipp). Am Handy-Browser gibt es das nicht: dann `null`, und es bleibt beim Download.
// In Node prüfbar mit einem gestellten `nativ` (test/kern-tresorordner.test.js).
//
// Bons (Klaus 07.12.2026, „Quanto costa?“): der Epson-Scanner legt Kassenbons als durchsuchbares PDF oder .txt in <Tresor>/Bons/ – für
// ALLE Apps derselbe Ordner, direkt im Tresor (nicht unter dem App-Titel). Ist ein Bon einem Rezept zugeordnet, wandert er nach
// <Tresor>/Bons/erledigt/. Dafür kennen die Türen zusätzlich:
//   liste(ordner, endungen)  endungen z. B. ['pdf','txt'] (Vorgabe ['json'])
//   liesDaten(pfad)→Uint8Array|null   die Bytes einer Datei (ein PDF ist kein Text)
//   verschiebe(von, nach)→bool        innerhalb des Tresors; der Zielordner wird angelegt
// Eine ältere Tür ohne diese Aufrufe meldet `bons: false` – dann zeigt die App den Bon-Ordner nicht.

export const SICHERUNGEN = 'Sicherungen';
export const BONS = 'Bons', BONS_ERLEDIGT = 'Bons/erledigt', BON_ENDUNGEN = ['pdf', 'txt'];
const istBonDatei = (n) => /\.(pdf|txt)$/i.test(String(n || ''));
/* Klaus 08.12.2026: eine Sicherung ist mit Bildern ~50 MB; zehn wären 500 MB. Bis Kern 0.44 standen hier 10 – ersetzt, nicht still getauscht. */
export const AUTO_BEHALTEN = 5;
export const BIBLIOTHEK = 'Bibliothek';
export const KOPIEN_BEHALTEN = 5;
export const KOPIE_ABSTAND = 30 * 60 * 1000;   /* höchstens alle 30 min Arbeit eine Sicherheitskopie des offenen Buchs */
export const SATZ = {
  de: 'Lege einen Ordner „Tresor“ an und wähle ihn. Alle Apps wählen denselben.',
  en: 'Create a folder “Tresor” and choose it. All apps choose the same one.',
};

const VERBOTEN = /[\\/:*?"<>|\u0000-\u001f\u007f]/g;
const RESERVIERT = /^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/i;   /* Windows-Gerätenamen */
/** Ein Rezeptname als Dateiname: ohne Zeichen, die Windows, Android oder ein USB-Stick ablehnen, höchstens 80 Zeichen, nie leer. */
export function dateiName(name, ersatz = 'Rezept') {
  let n = String(name ?? '').normalize('NFC').replace(VERBOTEN, ' ').replace(/\s+/g, ' ').trim().replace(/[. ]+$/, '').replace(/^\.+/, '');
  if (n.length > 80) n = n.slice(0, 80).replace(/[. ]+$/, '');
  if (!n) n = ersatz;
  if (RESERVIERT.test(n)) n += '_';
  return n;
}

/** Ein Name, der in `vorhanden` (Dateinamen, Groß/Klein egal) noch nicht steht: „Name.json“, sonst „Name (2).json“, „Name (3).json“ … */
export function eindeutig(basis, vorhanden, endung = '.json') {
  const da = new Set([...vorhanden].map((x) => String(x).toLowerCase()));
  if (!da.has((basis + endung).toLowerCase())) return basis + endung;
  for (let i = 2; ; i++) { const n = `${basis} (${i})${endung}`; if (!da.has(n.toLowerCase())) return n; }
}

const zwei = (x) => String(x).padStart(2, '0');
/** Name einer Komplett-Sicherung, nach Datum sortierbar: „Mein Rezeptbuch 2026-12-07 14-30.json“, automatisch mit „ (auto)“. */
export function sicherungsName(titel, jetzt = new Date(), auto = false) {
  const d = `${jetzt.getFullYear()}-${zwei(jetzt.getMonth() + 1)}-${zwei(jetzt.getDate())} ${zwei(jetzt.getHours())}-${zwei(jetzt.getMinutes())}`;
  return `${dateiName(titel, 'Sicherung')} ${d}${auto ? ' (auto)' : ''}`;
}
/** Name einer Sicherheitskopie des Buchs: „Torten & Backwaren (kopie) 2026-12-08 10-15“. */
export function kopieName(buch, jetzt = new Date()) {
  return `${dateiName(buch, 'Buch')} (kopie) ${jetzt.getFullYear()}-${zwei(jetzt.getMonth() + 1)}-${zwei(jetzt.getDate())} ${zwei(jetzt.getHours())}-${zwei(jetzt.getMinutes())}`;
}
export const istKopie = (name) => / \(kopie\) \d{4}-\d\d-\d\d \d\d-\d\d(?: \(\d+\))?\.json$/i.test(String(name));
/** Die Datei eines Buchs: sein Name, bereinigt, mit .json. Derselbe Name ergibt IMMER dieselbe Datei (kein „ (2)“). */
export const buchDatei = (name) => dateiName(name, 'Buch') + '.json';
/** Welche Sicherheitskopien weg dürfen: alle außer den `behalten` neuesten. Automatische und von Hand gespeicherte stehen nie darin. */
/** Zu welchem Buch eine Sicherheitskopie gehört (Groß/Klein egal): der Name vor „ (kopie) <Datum>“. */
export const kopieBuch = (name) => String(name).replace(/ \(kopie\) \d{4}-\d\d-\d\d \d\d-\d\d(?: \(\d+\))?\.json$/i, '').toLowerCase();
/** Welche Sicherheitskopien weg dürfen: JE BUCH alle außer den `behalten` neuesten. Ein zweites Buch verdrängt die Kopien des ersten nicht.
 *  Automatische und von Hand gespeicherte stehen nie darin. */
export function kopienWeg(liste, behalten = KOPIEN_BEHALTEN) {
  const je = new Map();
  for (const x of neuesteZuerst(liste.filter((x) => istKopie(x.name)))) { const b = kopieBuch(x.name); if (!je.has(b)) je.set(b, []); je.get(b).push(x); }
  return [...je.values()].flatMap((l) => l.slice(behalten).map((x) => x.name));
}
/** Ist eine Sicherheitskopie fällig? Noch keine seit dem Öffnen (merker.kopie leer), oder die letzte ist KOPIE_ABSTAND alt. */
export function kopieFaellig(merker, jetzt = new Date()) {
  const k = Number(merker?.kopie) || 0;
  return !k || jetzt.getTime() - k >= KOPIE_ABSTAND;
}
/** Ein Buchname aus einem Dateinamen (Einlese-Fenster, Klaus 21.12.2026): ohne Ordner, „.json“, „ (auto)“, „ (kopie)“, Datum mit Uhrzeit
 *  und „ (2)“. „Kuchen 2026-12-07 14-30 (auto).json“ → „Kuchen“. Bleibt nichts, kommt `ersatz`. */
export function buchNameAusDatei(datei, ersatz = 'Buch') {
  let n = String(datei ?? '').split(/[\\/]/).pop().replace(/\.json$/i, '');
  for (let alt = ''; alt !== n;) { alt = n; n = n.replace(/\s*\((?:auto|kopie|\d+)\)\s*$/i, '').replace(/\s*\d{4}-\d\d-\d\d(?:[ _T]\d\d[-:.]\d\d(?:[-:.]\d\d)?)?\s*$/, '').trim(); }
  return dateiName(n, ersatz);
}
/** Ein freier Buchname: `name`, wenn in `buecher` (Namen ohne .json, Groß/Klein egal) frei, sonst „name (2)“, „name (3)“ … – nie überschreiben. */
export function freierBuchName(name, buecher = []) {
  const n = dateiName(name, 'Buch'), da = new Set([...buecher].map((x) => String(x?.name ?? x).replace(/\.json$/i, '').toLowerCase()));
  if (!da.has(n.toLowerCase())) return n;
  for (let i = 2; ; i++) { const k = `${n} (${i})`; if (!da.has(k.toLowerCase())) return k; }
}
/** Die Bücher in der Folge, die der Mensch gezogen hat; Bücher, die (noch) nicht in der Folge stehen, behalten ihren Platz nach Namen dahinter. */
export function folgeOrdnen(buecher, folge = []) {
  const pos = new Map((Array.isArray(folge) ? folge : []).map((n, i) => [String(n).toLowerCase(), i]));
  return [...buecher].sort((a, b) => {
    const pa = pos.get(String(a.name).toLowerCase()), pb = pos.get(String(b.name).toLowerCase());
    if (pa != null && pb != null) return pa - pb; if (pa != null) return -1; if (pb != null) return 1;
    return String(a.name).localeCompare(String(b.name), 'de');
  });
}
/** Ein umbenanntes Buch behält seinen Platz in der Folge: der neue Name steht an der Stelle des alten (Groß/Klein egal). */
export function folgeUmbenennen(folge, alt, neu) {
  return (Array.isArray(folge) ? folge : []).map((n) => (String(n).toLowerCase() === String(alt).toLowerCase() ? neu : n));
}
/** Ein Buch in der Folge verschieben: `von` vor (nach=false) oder hinter (nach=true) `zu`. Zurück die VOLLSTÄNDIGE neue Folge (alle Namen). */
export function folgeVerschieben(namen, von, zu, nach = false) {
  const l = namen.filter((n) => n !== von); if (von === zu || !namen.includes(von)) return [...namen];
  const i = l.indexOf(zu); if (i < 0) return [...namen];
  l.splice(nach ? i + 1 : i, 0, von); return l;
}
export const istAuto = (name) => / \(auto\)(?: \(\d+\))?\.json$/i.test(String(name));
const tagVon = (jetzt) => `${jetzt.getFullYear()}-${zwei(jetzt.getMonth() + 1)}-${zwei(jetzt.getDate())}`;

/** Neueste zuerst: nach Datum der Datei, bei gleichem Datum nach Namen (der trägt Datum und Uhrzeit). */
export const neuesteZuerst = (l) => [...l].sort((a, b) => (b.datum || 0) - (a.datum || 0) || String(b.name).localeCompare(String(a.name)));

/** Welche AUTOMATISCHEN Sicherungen weg dürfen: alle außer den `behalten` neuesten. Von Hand gespeicherte stehen nie darin. */
export function wegZuRaeumen(liste, behalten = AUTO_BEHALTEN) {
  return neuesteZuerst(liste.filter((x) => istAuto(x.name) && /\.json$/i.test(x.name))).slice(behalten).map((x) => x.name);
}

/** Ist heute eine automatische Sicherung fällig? Höchstens einmal am Tag, und nur, wenn sich seit der letzten etwas geändert hat. */
export function autoFaellig(merker, pruef, jetzt = new Date()) {
  const m = merker && typeof merker === 'object' ? merker : {};
  return m.tag !== tagVon(jetzt) && m.pruef !== pruef;
}

/** Prüfwert eines Textes (SHA-256, sonst FNV-1a): nur zum Vergleichen „hat sich etwas geändert“. */
export async function pruefwert(text) {
  const s = String(text);
  try { const h = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join(''); }
  catch { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return 'fnv' + h.toString(16) + ':' + s.length; }
}

/** Prüfwert des INHALTS einer Sicherung: der Zeitstempel „exported“ oben (schreibe() setzt ihn bei jedem Aufruf neu) zählt nicht mit –
 *  sonst wäre jedes Speichern eine Änderung, und das offene Buch würde ohne Grund geschrieben und kopiert. */
export const inhaltPruef = (text) => pruefwert(String(text).replace(/^(\{"version":[^,{}]*,)"exported":"[^"]*",/, '$1'));

/**
 * Der Tresor-Ordner einer App.
 * @param {{ titel: string, rezepte?: string, nativ: object|null }} o  titel = Unterordner der App („Mein Rezeptbuch“), rezepte = Name des
 *        Ordners für einzelne Rezepte (Vorgabe „Rezepte“; das Mixarium kann „Getränke“ nehmen).
 */
export function tresorOrdner({ titel, rezepte = 'Rezepte', nativ }) {
  const app = dateiName(titel, 'App'), ordS = `${app}/${SICHERUNGEN}`, ordR = `${app}/${dateiName(rezepte, 'Rezepte')}`, ordB = `${app}/${BIBLIOTHEK}`;
  const nur = (l) => (Array.isArray(l) ? l : []).filter((x) => x && /\.json$/i.test(String(x.name || '')));
  const t = {
    art: nativ?.art || '',
    kann: !!nativ,
    ordner: { app, sicherungen: ordS, rezepte: ordR, bibliothek: ordB },
    /** { gewaehlt, ort, erlaubnis } – ohne Tür { gewaehlt:false } */
    async stand() { if (!nativ) return { gewaehlt: false, ort: '', erlaubnis: '' }; try { const s = await nativ.stand(); return { gewaehlt: !!s?.gewaehlt, ort: String(s?.ort || ''), erlaubnis: s?.erlaubnis === 'fragen' ? 'fragen' : s?.gewaehlt ? 'ja' : '' }; } catch { return { gewaehlt: false, ort: '', erlaubnis: '' }; } },
    /** Ordner wählen: { ort } oder null (abgebrochen). */
    async waehlen() { if (!nativ) return null; const r = await nativ.waehlen(); return r && r.ort != null ? { ort: String(r.ort) } : null; },
    /** Nach einem Neustart des Browsers den Zugriff bestätigen (braucht einen Tipp). Android/Windows: immer true. */
    async bestaetigen() { if (!nativ) return false; return nativ.bestaetigen ? !!(await nativ.bestaetigen()) : true; },
    /** Was im Tresor dieser App liegt, neueste zuerst: { sicherungen:[{name, datum, groesse, auto}], rezepte:[…] } */
    async liste() {
      const [s, r] = await Promise.all([nativ.liste(ordS).catch(() => []), nativ.liste(ordR).catch(() => [])]);
      const form = (x) => ({ name: String(x.name), datum: Number(x.datum) || 0, groesse: Number(x.groesse) || 0, auto: istAuto(x.name), kopie: istKopie(x.name) });
      return { sicherungen: neuesteZuerst(nur(s).map(form)), rezepte: neuesteZuerst(nur(r).map(form)) };
    },
    /** Eine Datei aus dem Tresor lesen. art: 'sicherungen' | 'rezepte'. */
    async lies(art, name) { if (String(name).includes('/') || String(name).includes('\\')) throw new Error('kein Dateiname'); const t2 = await nativ.lies(`${art === 'rezepte' ? ordR : ordS}/${name}`); if (t2 == null) throw new Error('Die Datei ist nicht mehr da.'); return t2; },
    /** Komplett-Sicherung von Hand: { name }. */
    async sicherungSpeichern(text, jetzt = new Date()) {
      const da = nur(await nativ.liste(ordS).catch(() => [])).map((x) => x.name), name = eindeutig(sicherungsName(app, jetzt, false), da);
      await nativ.schreibe(`${ordS}/${name}`, text); return { name };
    },
    /** Automatische Sicherung, wenn fällig. Zurück { art: 'geschrieben', name, merker, geloescht } · { art: 'nicht-faellig' } ·
     *  { art: 'kein-ordner' } · { art: 'fragen' } (Browser: Zugriff erst nach einem Tipp). `merker` danach bei der App speichern. */
    async autoSichern(text, merker, jetzt = new Date()) {
      const st = await t.stand();
      if (!st.gewaehlt) return { art: 'kein-ordner' };
      if (st.erlaubnis === 'fragen') return { art: 'fragen' };
      const pruef = await pruefwert(text);
      if (!autoFaellig(merker, pruef, jetzt)) return { art: 'nicht-faellig' };
      const da = nur(await nativ.liste(ordS).catch(() => [])), name = eindeutig(sicherungsName(app, jetzt, true), da.map((x) => x.name));
      await nativ.schreibe(`${ordS}/${name}`, text);
      const weg = wegZuRaeumen([...da, { name, datum: jetzt.getTime() + 1 }]), geloescht = [];
      for (const n of weg) { try { if (await nativ.loesche(`${ordS}/${n}`)) geloescht.push(n); } catch { /* bleibt liegen, nächstes Mal wieder */ } }
      return { art: 'geschrieben', name, merker: { tag: tagVon(jetzt), pruef }, geloescht };
    },
    /** Kann diese Tür Bons (PDF/.txt lesen, verschieben)? */
    bons: !!(nativ && nativ.liesDaten && nativ.verschiebe),
    /** Bons in <Tresor>/Bons/ (nur .pdf und .txt, neueste zuerst): [{ name, datum, groesse, art: 'pdf'|'txt' }]. */
    async bonListe() {
      if (!t.bons) return [];
      const l = await nativ.liste(BONS, BON_ENDUNGEN).catch(() => []);
      return neuesteZuerst((Array.isArray(l) ? l : []).filter((x) => x && istBonDatei(x.name)).map((x) => ({ name: String(x.name), datum: Number(x.datum) || 0, groesse: Number(x.groesse) || 0, art: /\.pdf$/i.test(x.name) ? 'pdf' : 'txt' })));
    },
    /** Einen Bon lesen: { name, art: 'pdf', bytes } oder { name, art: 'txt', text }. Wirft, wenn er nicht mehr da ist. */
    async bonLies(name) {
      if (!istBonDatei(name) || /[\\/]/.test(String(name))) throw new Error('kein Bon');
      const b = await nativ.liesDaten(`${BONS}/${name}`); if (!b) throw new Error('Der Bon ist nicht mehr da.');
      return /\.pdf$/i.test(name) ? { name, art: 'pdf', bytes: b } : { name, art: 'txt', text: new TextDecoder('utf-8').decode(b) };
    },
    /** Einen Bon nach <Tresor>/Bons/erledigt/ legen (gibt es den Namen dort schon: „ (2)“). Zurück { name } (neuer Name) oder wirft. */
    async bonErledigt(name) {
      if (!istBonDatei(name) || /[\\/]/.test(String(name))) throw new Error('kein Bon');
      const da = (await nativ.liste(BONS_ERLEDIGT, BON_ENDUNGEN).catch(() => [])).map((x) => x.name), i = name.lastIndexOf('.'), neu = eindeutig(name.slice(0, i), da, name.slice(i));
      if (!(await nativ.verschiebe(`${BONS}/${name}`, `${BONS_ERLEDIGT}/${neu}`))) throw new Error('Der Bon ließ sich nicht verschieben.');
      return { name: neu };
    },
    /* ---------- Bibliothek (Klaus 08.12.2026) ---------- */
    /** Die Bücher: [{ name, datei, datum, groesse }], nach Namen. Die Folge des Menschen legt folgeOrdnen() darüber. */
    async bibliothekListe() {
      /* NUR Rezeptbücher (Klaus 21.12.2026): eine Sicherheitskopie oder automatische Sicherung, die in Bibliothek/ gelandet ist, ist kein Buch */
      const l = nur(await nativ.liste(ordB).catch(() => [])).filter((x) => !istKopie(x.name) && !istAuto(x.name));
      return l.map((x) => ({ name: String(x.name).replace(/\.json$/i, ''), datei: String(x.name), datum: Number(x.datum) || 0, groesse: Number(x.groesse) || 0 }))
        .sort((a, b) => a.name.localeCompare(b.name, 'de'));
    },
    /** Ein Buch lesen (Text). Wirft, wenn es nicht mehr da ist. */
    async buchLies(name) { const x = await nativ.lies(`${ordB}/${buchDatei(name)}`); if (x == null) throw new Error('Das Buch ist nicht mehr da.'); return x; },
    /** Ein neues Buch anlegen. Gibt es den Namen schon (Groß/Klein egal), wird NICHTS geschrieben: { art: 'da', name } – die App fragt. */
    async buchNeu(name, text) {
      const datei = buchDatei(name), da = nur(await nativ.liste(ordB).catch(() => [])).some((x) => String(x.name).toLowerCase() === datei.toLowerCase());
      if (da) return { art: 'da', name: datei.slice(0, -5) };
      await nativ.schreibe(`${ordB}/${datei}`, text); return { art: 'angelegt', name: datei.slice(0, -5), merker: { name: datei.slice(0, -5), kopie: 0, pruef: await inhaltPruef(text) } };
    },
    /** Das offene Buch speichern: ÜBERSCHREIBT seine Datei. Vorher, wenn fällig, der alte Inhalt als Sicherheitskopie (die 5 neuesten bleiben).
     *  merker = { name, kopie (Zeit der letzten Kopie seit dem Öffnen, 0 = noch keine), pruef }. Zurück { art: 'geschrieben'|'unveraendert',
     *  merker, kopie (Name oder null), geloescht }. Den merker danach bei der App speichern. */
    async buchSpeichern(name, text, merker, jetzt = new Date()) {
      const datei = buchDatei(name), b = datei.slice(0, -5), m = merker && merker.name === b ? merker : { name: b, kopie: 0, pruef: '' };
      const pruef = await inhaltPruef(text);
      if (m.pruef === pruef) return { art: 'unveraendert', merker: m, kopie: null, geloescht: [] };
      let kopie = null, kopieZeit = m.kopie || 0; const geloescht = [];
      if (kopieFaellig(m, jetzt)) {
        const alt = await nativ.lies(`${ordB}/${datei}`).catch(() => null);
        if (alt != null && alt.length && alt !== text) {
          const da = nur(await nativ.liste(ordS).catch(() => [])); kopie = eindeutig(kopieName(b, jetzt), da.map((x) => x.name));
          await nativ.schreibe(`${ordS}/${kopie}`, alt);
          for (const n of kopienWeg([...da, { name: kopie, datum: jetzt.getTime() + 1 }])) { try { if (await nativ.loesche(`${ordS}/${n}`)) geloescht.push(n); } catch { /* nächstes Mal */ } }
        }
        kopieZeit = jetzt.getTime();
      }
      await nativ.schreibe(`${ordB}/${datei}`, text);
      return { art: 'geschrieben', merker: { name: b, kopie: kopieZeit, pruef }, kopie, geloescht };
    },
    /** Ein Buch umbenennen (Klaus 08.12.2026: „Mix Rezepte mit Getränken“ ließ sich nicht umbenennen): die Datei <alt>.json wird
     *  <neu>.json, der Name bereinigt wie bei buchNeu, der Inhalt bleibt Byte für Byte (die Tür VERSCHIEBT, sie schreibt nicht neu).
     *  Zurück { art: 'umbenannt', alt, name } · { art: 'gleich', name } · { art: 'da', name } (ein anderes Buch heißt so, Groß/Klein egal –
     *  es wird NICHTS geändert, die App fragt) · { art: 'kann-nicht' } (eine Tür ohne verschiebe). Wirft, wenn das Buch nicht mehr da ist
     *  oder die Tür ablehnt. Sicherheitskopien unter dem alten Namen bleiben, wie sie sind. Folge und Merker des offenen Buchs zieht die App mit. */
    async buchUmbenennen(alt, neu) {
      if (!nativ?.verschiebe) return { art: 'kann-nicht' };
      const von = buchDatei(alt), nach = buchDatei(neu), klein = (x) => String(x).toLowerCase();
      if (von === nach) return { art: 'gleich', name: nach.slice(0, -5) };
      const l = nur(await nativ.liste(ordB).catch(() => [])).map((x) => String(x.name));
      const echt = l.find((x) => x === von) ?? l.find((x) => klein(x) === klein(von));
      if (!echt) throw new Error('Das Buch ist nicht mehr da.');
      if (echt === nach) return { art: 'gleich', name: nach.slice(0, -5) };
      if (l.some((x) => x !== echt && klein(x) === klein(nach))) return { art: 'da', name: nach.slice(0, -5) };
      const zieh = async (a, b) => { if (!(await nativ.verschiebe(`${ordB}/${a}`, `${ordB}/${b}`))) throw new Error('Das Buch ließ sich nicht umbenennen.'); };
      if (klein(echt) === klein(nach)) {
        /* nur Groß/Klein: ein Dateisystem ohne Groß/Klein (Windows, Android) hielte das Ziel für „schon da“ – über einen Zwischennamen */
        const zw = eindeutig(`umbenennen ${Date.now()}`, l);
        await zieh(echt, zw);
        try { await zieh(zw, nach); } catch (f) { await zieh(zw, echt).catch(() => {}); throw f; }
      } else await zieh(echt, nach);
      return { art: 'umbenannt', alt: echt.slice(0, -5), name: nach.slice(0, -5) };
    },
    /** Zu einem anderen Buch wechseln: ERST das offene Buch speichern (wenn eines offen ist), DANN das andere lesen.
     *  Zurück { text, merker (für das neue Buch, frisch geöffnet), gespeichert (Ergebnis von buchSpeichern oder null) }. */
    async buchWechseln(offen, textOffen, merkerOffen, ziel, jetzt = new Date()) {
      const gespeichert = offen ? await t.buchSpeichern(offen, textOffen, merkerOffen, jetzt) : null;
      const text = await t.buchLies(ziel);
      return { text, merker: { name: buchDatei(ziel).slice(0, -5), kopie: 0, pruef: await inhaltPruef(text) }, gespeichert };
    },
    /** Einzelne Rezepte: dateien = [{ name (Rezeptname), text }]. Je Rezept eine Datei, Doppelte bekommen „ (2)“. Zurück { namen }. */
    async rezepteSpeichern(dateien) {
      const da = nur(await nativ.liste(ordR).catch(() => [])).map((x) => x.name), namen = [];
      for (const d of dateien) { const n = eindeutig(dateiName(d.name), [...da, ...namen]); await nativ.schreibe(`${ordR}/${n}`, d.text); namen.push(n); }
      return { namen };
    },
  };
  return t;
}

/* ---------------- Türen je Plattform ---------------- */

/** Android: das Plugin „TresorOrdner“ über Capacitor. */
export function tresorAndroid(w = globalThis) {
  let c; try { c = w.Capacitor; if (!c?.isNativePlatform?.() || typeof c.nativePromise !== 'function') return null; } catch { return null; }
  const p = (m, o = {}) => c.nativePromise('TresorOrdner', m, o);
  return {
    art: 'android',
    stand: async () => { const r = await p('stand'); return { gewaehlt: !!r?.gewaehlt, ort: r?.ort || '', erlaubnis: r?.gewaehlt ? 'ja' : '' }; },
    waehlen: async () => { try { return await p('waehlen'); } catch (f) { if (/abgebrochen/.test(String(f?.message || f))) return null; throw f; } },
    bestaetigen: async () => true,
    liste: async (ordner, endungen) => (await p('liste', endungen ? { ordner, endungen: endungen.join(',') } : { ordner }))?.dateien || [],
    lies: async (pfad) => { const r = await p('lies', { pfad }); return typeof r?.text === 'string' ? r.text : null; },
    schreibe: async (pfad, text) => { await p('schreibe', { pfad, text }); },
    loesche: async (pfad) => !!(await p('loesche', { pfad }))?.geloescht,
    /* Bons: eine ältere APK kennt liesDaten/verschiebe nicht – dann wirft der Aufruf („not implemented“), und die Liste bleibt leer */
    liesDaten: async (pfad) => { const r = await p('liesDaten', { pfad }); return typeof r?.b64 === 'string' ? ausB64(r.b64) : null; },
    verschiebe: async (von, nach) => !!(await p('verschiebe', { von, nach }))?.ok,
  };
}

const ausB64 = (b) => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };

/** Windows-Hülle: app://paket/_tresor/… (paket/windows/haupt.cjs). Eine ältere Hülle kennt das nicht → null. */
export async function tresorHuelle(w = globalThis) {
  try { if (!(w.location?.protocol === 'app:' && w.location?.host === 'paket')) return null; const r = await w.fetch('/_huelle', { cache: 'no-store' }); if (!r.ok || !(await r.json())?.tresor) return null; } catch { return null; }
  const q = (pfad) => '?pfad=' + encodeURIComponent(pfad);
  const hol = async (adr, o) => { const r = await w.fetch('/_tresor/' + adr, { cache: 'no-store', ...o }); if (r.status === 404) return null; if (!r.ok) throw new Error((await r.text().catch(() => '')) || 'HTTP ' + r.status); return r; };
  return {
    art: 'windows',
    stand: async () => { const j = await (await hol('stand')).json(); return { gewaehlt: !!j.gewaehlt, ort: j.ort || '', erlaubnis: j.gewaehlt ? 'ja' : '' }; },
    waehlen: async () => { const j = await (await hol('waehlen')).json(); return j?.ort ? { ort: j.ort } : null; },
    bestaetigen: async () => true,
    liste: async (ordner, endungen) => { const r = await hol('liste' + q(ordner) + (endungen ? '&endungen=' + encodeURIComponent(endungen.join(',')) : '')); return r ? (await r.json()).dateien || [] : []; },
    lies: async (pfad) => { const r = await hol('datei' + q(pfad)); return r ? r.text() : null; },
    liesDaten: async (pfad) => { const r = await hol('datei' + q(pfad)); return r ? new Uint8Array(await r.arrayBuffer()) : null; },
    verschiebe: async (von, nach) => { const r = await hol('verschiebe?von=' + encodeURIComponent(von) + '&nach=' + encodeURIComponent(nach), { method: 'POST' }); return !!r; },
    schreibe: async (pfad, text) => { await hol('datei' + q(pfad), { method: 'PUT', body: text, headers: { 'content-type': 'application/json; charset=utf-8' } }); },
    loesche: async (pfad) => { const r = await hol('datei' + q(pfad), { method: 'DELETE' }); return !!r; },
  };
}

/* Browser: der gewählte Ordner (FileSystemDirectoryHandle) liegt in einer eigenen kleinen IndexedDB. */
const DB = 'KuechenKern-tresorordner', ST = 'ordner';
function dbTun(w, art, wert) {
  return new Promise((fertig, fehl) => {
    const a = w.indexedDB.open(DB, 1);
    a.onupgradeneeded = () => a.result.createObjectStore(ST);
    a.onerror = () => fehl(a.error);
    a.onsuccess = () => { const db = a.result, tx = db.transaction(ST, art === 'lies' ? 'readonly' : 'readwrite'), s = tx.objectStore(ST);
      const r = art === 'lies' ? s.get('wahl') : s.put(wert, 'wahl'); r.onsuccess = () => { fertig(r.result); }; tx.oncomplete = () => db.close(); r.onerror = () => fehl(r.error); };
  });
}
/** Browser am Computer (Chrome/Edge): showDirectoryPicker. `schluessel` trennt die Apps auf derselben Adresse (github.io). Ohne → null. */
export function tresorBrowser(w = globalThis, schluessel = 'app') {
  if (typeof w.showDirectoryPicker !== 'function' || !w.indexedDB) return null;
  let h = null;
  const holen = async () => { if (h) return h; const x = await dbTun(w, 'lies').catch(() => null); h = x && x[schluessel] ? x[schluessel] : null; return h; };
  const merken = async (neu) => { const x = (await dbTun(w, 'lies').catch(() => null)) || {}; x[schluessel] = neu; await dbTun(w, 'schreib', x); h = neu; };
  const erlaubt = async (hh) => { try { return (await hh.queryPermission({ mode: 'readwrite' })) === 'granted'; } catch { return false; } };
  const ordnerIn = async (pfad, anlegen) => { let d = await holen(); if (!d) throw new Error('kein Ordner gewählt'); for (const teil of pfad.split('/').filter(Boolean)) d = await d.getDirectoryHandle(teil, { create: anlegen }); return d; };
  const teile = (pfad) => { const i = pfad.lastIndexOf('/'); return [pfad.slice(0, i), pfad.slice(i + 1)]; };
  return {
    art: 'browser',
    stand: async () => { const d = await holen(); if (!d) return { gewaehlt: false, ort: '' }; return { gewaehlt: true, ort: d.name, erlaubnis: (await erlaubt(d)) ? 'ja' : 'fragen' }; },
    waehlen: async () => { let d; try { d = await w.showDirectoryPicker({ id: 'tresor', mode: 'readwrite', startIn: 'documents' }); } catch (f) { if (f?.name === 'AbortError') return null; throw f; } await merken(d); return { ort: d.name }; },
    bestaetigen: async () => { const d = await holen(); if (!d) return false; try { return (await d.requestPermission({ mode: 'readwrite' })) === 'granted'; } catch { return false; } },
    liste: async (ordner) => { let d; try { d = await ordnerIn(ordner, false); } catch { return []; } const l = []; for await (const [name, e] of d.entries()) { if (e.kind !== 'file') continue; try { const f = await e.getFile(); l.push({ name, groesse: f.size, datum: f.lastModified }); } catch { /* nicht lesbar */ } } return l; },
    lies: async (pfad) => { const [o, n] = teile(pfad); try { return await (await (await (await ordnerIn(o, false)).getFileHandle(n)).getFile()).text(); } catch { return null; } },
    schreibe: async (pfad, text) => { const [o, n] = teile(pfad); const f = await (await ordnerIn(o, true)).getFileHandle(n, { create: true }); const s = await f.createWritable(); await s.write(text); await s.close(); },
    loesche: async (pfad) => { const [o, n] = teile(pfad); try { await (await ordnerIn(o, false)).removeEntry(n); return true; } catch { return false; } },
    liesDaten: async (pfad) => { const [o, n] = teile(pfad); try { return new Uint8Array(await (await (await (await ordnerIn(o, false)).getFileHandle(n)).getFile()).arrayBuffer()); } catch { return null; } },
    /* verschieben = kopieren, dann löschen (move() kennt nicht jeder Browser für echte Ordner); schlägt das Löschen fehl, bleibt die Kopie und es heißt false */
    verschiebe: async (von, nach) => {
      const [vo, vn] = teile(von), [no, nn] = teile(nach);
      try { const q = await (await ordnerIn(vo, false)).getFileHandle(vn), daten = await (await q.getFile()).arrayBuffer();
        const z = await (await ordnerIn(no, true)).getFileHandle(nn, { create: true }), s = await z.createWritable(); await s.write(daten); await s.close();
        await (await ordnerIn(vo, false)).removeEntry(vn); return true; } catch { return false; }
    },
  };
}

/** Die Tür dieser Plattform: Android-Plugin, Windows-Hülle, Browser am Computer – oder null (Handy-Browser, ältere Hülle). */
export async function tresorNativ(w = globalThis, schluessel = 'app') {
  return tresorAndroid(w) || (await tresorHuelle(w)) || (w.location?.protocol === 'app:' ? null : tresorBrowser(w, schluessel));
}
