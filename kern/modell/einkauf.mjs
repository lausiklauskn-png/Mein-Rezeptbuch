// Küchen-Kern · Einkaufsliste: aus mehreren Rezepten zusammengezählt, nach Warengruppen, Einheiten vereinheitlicht.
import { WARENGRUPPEN } from './warengruppen.mjs';
import { skaliere } from './mengen.mjs';

const falten = (s) => String(s || '').toLowerCase().trim();
const EINHEIT = { tl: ['tl', 1], teelöffel: ['tl', 1], el: ['tl', 3], esslöffel: ['tl', 3], ml: ['ml', 1], cl: ['ml', 10], dl: ['ml', 100], l: ['ml', 1000], liter: ['ml', 1000], g: ['g', 1], gramm: ['g', 1], kg: ['g', 1000] };
const BRUCH = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 0.125, '⅜': 0.375, '⅝': 0.625, '⅞': 0.875 };

/** Zahl aus einer Mengenangabe: '1 ½' → 1.5, '400-500' → 500 (lieber zu viel als zu wenig), 'etwas' → null */
export function zahlAus(menge) {
  const s = String(menge ?? '').trim(); if (!s) return null;
  const teil = (t) => { let v = 0, gefunden = false;
    for (const m of t.matchAll(/(\d+)\/(\d+)|(\d+(?:[.,]\d+)?)|([½¼¾⅓⅔⅛⅜⅝⅞])/g)) { gefunden = true; v += m[1] ? +m[1] / +m[2] : m[3] ? parseFloat(m[3].replace(',', '.')) : BRUCH[m[4]]; }
    return gefunden ? v : null; };
  const bereich = s.split(/\s*(?:–|-|bis)\s*/).map(teil).filter((x) => x != null);
  return bereich.length ? Math.max(...bereich) : null;
}
export function warengruppe(name, gruppen = WARENGRUPPEN) {
  const n = ' ' + falten(name) + ' ';
  for (const g of gruppen) if (g.worte.some((w) => n.includes(w))) return g.id;
  return 'sonstiges';
}
function schoen(basis, v) {
  if (basis === 'tl') return v >= 3 ? [Math.round(v / 3 * 10) / 10, 'EL'] : [Math.round(v * 10) / 10, 'TL'];
  if (basis === 'ml') return v >= 1000 ? [Math.round(v / 100) / 10, 'l'] : [Math.round(v), 'ml'];
  if (basis === 'g') return v >= 1000 ? [Math.round(v / 100) / 10, 'kg'] : [Math.round(v), 'g'];
  return [Math.round(v * 100) / 100, basis];
}
const zahlDe = (v) => String(v).replace('.', ',');

/** Schlüssel einer Zutat: Einzahl und Mehrzahl fallen zusammen („Zwiebel“/„Zwiebeln“, „Knoblauchzehe“/„Knoblauchzehen“). */
export function stamm(name) { const k = falten(name).replace(/\s*\([^)]*\)\s*$/, ''); return k.length >= 6 ? k.replace(/(en|n|e|s)$/, '') : k; }

/** posten: [{rezept, portionen}] → [{schluessel, name, menge, gruppe, aus: [Rezeptnamen]}], sortiert nach Name.
 *  Gleiche Zutat (gleicher Name) wird zusammengezählt; verschiedene Einheiten stehen mit „+“ nebeneinander. */
export function einkaufsliste(posten, { gruppen = WARENGRUPPEN, einheiten = {} } = {}) {
  const tabelle = { ...EINHEIT, ...einheiten };
  const map = new Map();
  for (const { rezept: r, portionen } of posten) {
    const f = (portionen || r.servings) / (r.servings || 1);
    for (const z of r.ings || []) {
      const k = stamm(z.name); if (!k) continue;
      let e = map.get(k); if (!e) { e = { schluessel: k, name: z.name, basen: new Map(), ohne: false, aus: [], gruppe: warengruppe(z.name, gruppen) }; map.set(k, e); }
      if (!e.aus.includes(r.name)) e.aus.push(r.name);
      if (z.name.length > e.name.length) e.name = z.name;   // „Knoblauchzehen“ statt „Knoblauchzehe“
      const n = zahlAus(skaliere(z.amt, f));
      if (n == null) { e.ohne = true; continue; }
      const u = tabelle[falten(z.unit)] || [z.unit || '', 1];
      e.basen.set(u[0], (e.basen.get(u[0]) || 0) + n * u[1]);
    }
  }
  return [...map.values()].map((e) => ({ schluessel: e.schluessel, name: e.name, gruppe: e.gruppe, aus: e.aus,
    menge: [...e.basen].map(([b, v]) => { const [w, u] = schoen(b, v); return (zahlDe(w) + ' ' + u).trim(); }).join(' + ') })).sort((a, b) => a.name.localeCompare(b.name, 'de'));
}
/** Gruppen in der Reihenfolge eines Ladens (folge: Kennungen); fehlende Gruppen hinten in der Vorgabe-Reihenfolge. */
export function gruppenFolge(folge = [], gruppen = WARENGRUPPEN) {
  const alle = gruppen.map((g) => g.id), vorn = folge.filter((id) => alle.includes(id));
  return [...vorn, ...alle.filter((id) => !vorn.includes(id))];
}
export function gruppeVerschieben(folge, id, vorId, gruppen = WARENGRUPPEN) {
  const ids = gruppenFolge(folge, gruppen).filter((x) => x !== id), i = vorId == null ? ids.length : ids.indexOf(vorId);
  ids.splice(i < 0 ? ids.length : i, 0, id); return ids;
}
export { WARENGRUPPEN };

/** Einkaufsliste mit den Warengruppen und Einheiten einer anderen Ausgabe (Mixarium: Säfte, Sirup …; oz, cl).
 *  einheiten: { kennung: [basis, faktor] } ergänzt die Tabelle des Kerns, z. B. { oz: ['ml', 29.5735] }. */
export function einkaufMit({ gruppen = WARENGRUPPEN, einheiten = {} } = {}) {
  return {
    GRUPPEN: gruppen,
    einkaufsliste: (posten) => einkaufsliste(posten, { gruppen, einheiten }),
    warengruppe: (name) => warengruppe(name, gruppen),
    gruppenFolge: (folge) => gruppenFolge(folge, gruppen),
    gruppeVerschieben: (folge, id, vorId) => gruppeVerschieben(folge, id, vorId, gruppen),
    zahlAus, stamm, ladenListe, ladenVon, zeilenInLaden, ladenNeu, ladenUmbenennen, ladenLoeschen, zuordnungAufraeumen,
    gruppeVon: (lae, k, natur) => gruppeVon(lae, k, natur, gruppen),
    aufteilen: (lae, zeilen) => aufteilen(lae, zeilen, gruppen),
    zeileVerschieben: (lae, k, ziel) => zeileVerschieben(lae, k, ziel, gruppen),
  };
}

/* ── Läden als eigene Listen (Klaus 21.12.2026, Paket K) ─────────────────────────────────────────────────────────────────
 * Ein Laden war bis hier nur eine Reihenfolge der Warengruppen; jeder Laden zeigte dieselben Zutaten. Jetzt gehört jede Zutat
 * einem Laden. Die Zuordnung steht in einem Objekt, das die App neben ihrer Liste führt (Rezeptbuch: Z.einkauf, Mixarium:
 * A.einkaufLaeden), und nennt Zutaten nur bei ihrem Schlüssel – das Datenmodell der Posten bleibt Sache der App:
 *   laeden:   { Laden: [Gruppenfolge] }   (wie bisher; die Reihenfolge der Schlüssel ist die Reihenfolge der Läden)
 *   zuLaden:  { schluessel: Laden }       fehlt der Eintrag (oder der Laden), gilt der erste Laden
 *   zuGruppe: { schluessel: Gruppe }      nur, wenn die Zutat in eine andere Warengruppe gezogen wurde
 *   reihen:   { Laden: [schluessel …] }   eigene Reihenfolge innerhalb der Gruppen; wer nicht darin steht, steht hinten
 * Alte Daten ohne diese Felder bleiben gültig: alles steht im ersten Laden, die Gruppenfolgen aller Läden bleiben. */
const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
export function ladenListe(lae) { const l = Object.keys(obj(lae?.laeden)); return l.length ? l : ['Supermarkt']; }
export function ladenVon(lae, k) { const l = obj(lae?.zuLaden)[k]; return l && Object.prototype.hasOwnProperty.call(obj(lae?.laeden), l) ? l : ladenListe(lae)[0]; }
export function gruppeVon(lae, k, natur, gruppen = WARENGRUPPEN) { const g = obj(lae?.zuGruppe)[k]; return g && gruppen.some((x) => x.id === g) ? g : natur; }

/** zeilen: [{ schluessel, gruppe (die eigene Warengruppe der Zutat), … }] in der Vorgabe-Reihenfolge →
 *  [{ laden, gruppen: [{ gid, zeilen: [{ …zeile, gruppe (gilt jetzt), natur (eigene) }] }] }] für JEDEN Laden, auch einen leeren;
 *  je Laden nur Gruppen mit Zeilen, in der Gruppenfolge des Ladens. */
export function aufteilen(lae, zeilen, gruppen = WARENGRUPPEN) {
  const reihen = obj(lae?.reihen);
  return ladenListe(lae).map((laden) => {
    const r = Array.isArray(reihen[laden]) ? reihen[laden] : [], platz = (k) => { const i = r.indexOf(k); return i < 0 ? Infinity : i; };
    /* eine Gruppe, die die Ausgabe nicht kennt, ginge sonst verloren: sie steht unter „sonstiges“ (oder der letzten Gruppe) */
    const da = (g) => (gruppen.some((x) => x.id === g) ? g : gruppen.some((x) => x.id === 'sonstiges') ? 'sonstiges' : gruppen[gruppen.length - 1]?.id);
    const meine = zeilen.filter((z) => ladenVon(lae, z.schluessel) === laden).map((z) => { const n = da(z.gruppe); return { ...z, natur: n, gruppe: gruppeVon(lae, z.schluessel, n, gruppen) }; });
    const gs = gruppenFolge(obj(lae?.laeden)[laden] || [], gruppen).map((gid) => ({ gid, zeilen: meine.filter((z) => z.gruppe === gid).map((z, i) => [z, i]).sort((a, b) => platz(a[0].schluessel) - platz(b[0].schluessel) || a[1] - b[1]).map(([z]) => z) })).filter((g) => g.zeilen.length);
    return { laden, gruppen: gs };
  });
}
/** Eine Zutat an eine Stelle setzen: in `laden`, in die Gruppe `gruppe` (gleich `natur` → keine Ausnahme mehr), vor die Zutat `vor`
 *  (null → ans Ende). `reihe` ist die Folge der Schlüssel in der Zielgruppe, wie sie gerade zu sehen ist. */
export function zeileVerschieben(lae, k, { laden, gruppe, natur, vor = null, reihe = [] } = {}, gruppen = WARENGRUPPEN) {
  const l = laden && Object.prototype.hasOwnProperty.call(obj(lae?.laeden), laden) ? laden : ladenListe(lae)[0];
  const zuLaden = { ...obj(lae?.zuLaden), [k]: l }, zuGruppe = { ...obj(lae?.zuGruppe) };
  if (gruppe && gruppe !== natur && gruppen.some((x) => x.id === gruppe)) zuGruppe[k] = gruppe; else if (gruppe) delete zuGruppe[k];
  const ids = reihe.filter((x) => x !== k), i = vor == null ? ids.length : ids.indexOf(vor); ids.splice(i < 0 ? ids.length : i, 0, k);
  const reihen = {}; for (const [n, r] of Object.entries(obj(lae?.reihen))) if (Array.isArray(r)) reihen[n] = r.filter((x) => x !== k && (n !== l || !ids.includes(x)));
  reihen[l] = [...(reihen[l] || []), ...ids];
  return { ...lae, zuLaden, zuGruppe, reihen };
}
/** Mehrere Zutaten (z. B. alle eines Gerichts) in einen Laden; ihre Warengruppe bleibt, sie stehen dort hinten. */
export function zeilenInLaden(lae, schluessel, laden) {
  if (!Object.prototype.hasOwnProperty.call(obj(lae?.laeden), laden)) return lae;
  const zuLaden = { ...obj(lae?.zuLaden) }; for (const k of schluessel) zuLaden[k] = laden;
  const reihen = {}; for (const [n, r] of Object.entries(obj(lae?.reihen))) if (Array.isArray(r)) reihen[n] = n === laden ? r : r.filter((x) => !schluessel.includes(x));
  return { ...lae, zuLaden, reihen };
}
const nameFrei = (lae, n, ausser) => !ladenListe(lae).some((x) => x !== ausser && x.toLowerCase() === n.toLowerCase());
/** Neuer Laden hinten; er übernimmt die Gruppenfolge des ersten Ladens. Gibt es den Namen schon: { neu: false }, nichts geändert. */
export function ladenNeu(lae, name) {
  const n = String(name ?? '').trim(); if (!n) return { neu: false, lae, name: '' };
  const da = ladenListe(lae).find((x) => x.toLowerCase() === n.toLowerCase()); if (da) return { neu: false, lae, name: da };
  const erste = obj(lae?.laeden)[ladenListe(lae)[0]] || [];
  return { neu: true, name: n, lae: { ...lae, laeden: { ...obj(lae?.laeden), [n]: [...erste] } } };
}
/** Umbenennen: Platz, Gruppenfolge, Zuordnungen und Reihenfolge ziehen mit. Vergebener Name → { art: 'da' }, nichts geändert. */
export function ladenUmbenennen(lae, alt, neu) {
  const n = String(neu ?? '').trim(); if (!n) return { art: 'leer', lae }; if (!Object.prototype.hasOwnProperty.call(obj(lae?.laeden), alt)) return { art: 'fehlt', lae };
  if (n === alt) return { art: 'gleich', lae }; if (!nameFrei(lae, n, alt)) return { art: 'da', lae };
  const um = (o) => Object.fromEntries(Object.entries(obj(o)).map(([x, v]) => [x === alt ? n : x, v]));
  return { art: 'ok', lae: { ...lae, laeden: um(lae.laeden), reihen: um(lae.reihen), zuLaden: Object.fromEntries(Object.entries(obj(lae.zuLaden)).map(([k, v]) => [k, v === alt ? n : v])), ...(lae.laden === alt ? { laden: n } : {}) } };
}
/** Löschen: seine Zutaten gehen in den (neuen) ersten Laden, ihre Warengruppe bleibt. Der letzte Laden bleibt stehen ({ art: 'letzter' }). */
export function ladenLoeschen(lae, name) {
  if (!Object.prototype.hasOwnProperty.call(obj(lae?.laeden), name)) return { art: 'fehlt', lae }; if (ladenListe(lae).length < 2) return { art: 'letzter', lae };
  const laeden = { ...lae.laeden }; delete laeden[name]; const reihen = { ...obj(lae.reihen) }; delete reihen[name];
  const zuLaden = Object.fromEntries(Object.entries(obj(lae.zuLaden)).filter(([, v]) => v !== name)), zurueck = Object.entries(obj(lae.zuLaden)).filter(([, v]) => v === name).map(([k]) => k);
  return { art: 'ok', zurueck, lae: { ...lae, laeden, reihen, zuLaden, ...(lae.laden === name ? { laden: Object.keys(laeden)[0] } : {}) } };
}
/** Was nicht mehr auf der Liste steht, verliert seine Zuordnung (Klaus: „solange die Zutat auf der Liste steht“). Nichts zu tun → dasselbe Objekt. */
export function zuordnungAufraeumen(lae, schluesselDa) {
  const da = schluesselDa instanceof Set ? schluesselDa : new Set(schluesselDa); let anders = false;
  const nur = (o) => Object.fromEntries(Object.entries(obj(o)).filter(([k]) => { const b = da.has(k); if (!b) anders = true; return b; }));
  const zuLaden = nur(lae?.zuLaden), zuGruppe = nur(lae?.zuGruppe), reihen = {};
  for (const [n, r] of Object.entries(obj(lae?.reihen))) { const f = Array.isArray(r) ? r.filter((k) => da.has(k)) : []; if (!Array.isArray(r) || f.length !== r.length) anders = true; reihen[n] = f; }
  return anders ? { ...lae, zuLaden, zuGruppe, reihen } : lae;
}
