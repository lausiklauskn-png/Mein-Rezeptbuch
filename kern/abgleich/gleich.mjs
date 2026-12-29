// Küchen-Kern · Abgleich zwischen Geräten, Rechenteil (Klaus 29.12.2026: Rezepte und Einkaufsliste über Tablet und Handy abgleichen, „genauso wie das Portemonnaie“).
// Rein: ohne Netz, ohne Speicher, ohne App. Dieselbe Bauart wie Private-Akte src/haushalt/gleich.ts.
// Beide Geräte führen dasselbe Heft aus „Dingen“ (ein Rezept, ein Posten der Liste, ein Laden …) mit Feldern. Zu jedem Feld gehört, wann und auf welchem Gerät es
// zuletzt gesetzt wurde: [wert, zeit, geraet]. Zusammengeführt wird Feld für Feld, das jüngere gewinnt. Die Reihenfolge ist egal, zweimal schadet nie.
//  - Was im Heft des anderen fehlt, löscht hier nie etwas. Gelöscht ist nur, was die Marke `_weg` trägt.
//  - Der Inhalt eines Rezepts (`i`: Name, Zutaten, Schritte, Portionen) wird nie gemischt. Haben ihn zwei Geräte unabhängig geändert, bleiben beide Fassungen: die ältere
//    kommt als eigenes Rezept dazu (`kopien`). Woran man „unabhängig“ erkennt: jede Fassung kennt ihre Vorgänger (`_v`).
const leer = (w) => w === undefined || w === null;
/** Gleicher Inhalt ergibt immer denselben Text, egal in welcher Reihenfolge die Felder entstanden. */
export const fest = (w) => (leer(w) ? 'null' : Array.isArray(w) ? `[${w.map(fest).join(',')}]` : typeof w === 'object' ? `{${Object.keys(w).filter((k) => w[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${fest(w[k])}`).join(',')}}` : JSON.stringify(w));
export const wert = (ding, feld) => { const x = ding?.[feld]; return Array.isArray(x) && !leer(x[0]) ? x[0] : undefined; };
export const lebt = (ding) => !!ding && !wert(ding, '_weg');
export const offenAus = (ding) => Object.fromEntries(Object.entries(ding).filter(([f, x]) => f[0] !== '_' && !leer(x[0])).map(([f, x]) => [f, x[0]]));

const VORGAENGER_MAX = 40;
const fassung = (x) => `${x[1].toString(36)}.${x[2]}`;
const vorgaenger = (d) => { const l = wert(d, '_v'); return Array.isArray(l) ? l.map(String) : []; };
const juenger = (a, b) => (a[1] !== b[1] ? a[1] > b[1] : a[2] !== b[2] ? a[2] > b[2] : fest(a[0]) > fest(b[0]));
const ketteZeit = (v) => parseInt(v, 36) || 0;
const vereint = (...l) => [...new Set(l.flat())].sort((a, b) => ketteZeit(b) - ketteZeit(a) || (a < b ? -1 : 1)).slice(0, VORGAENGER_MAX);

/** Was hier seit dem letzten Mal geändert wurde, bekommt einen Zeitstempel. Wer eine Änderung schon kennt und danach etwas anderes einträgt, ist immer der Jüngere, auch wenn seine Uhr
 *  nachgeht. `flach`: { ding: { feld: wert } }; fehlende Felder gelten als gelöscht. Dinge, die ganz fehlen, sagen nichts aus. `zeit(id)`: wann das Ding hier zuletzt geändert wurde. */
export function merken(heft, flach, geraet, zeit) {
  let n = 0;
  for (const [id, neu] of Object.entries(flach)) {
    const t = zeit(id), alt = (heft[id] ||= {}), felder = new Set([...Object.keys(alt).filter((f) => f[0] !== '_'), ...Object.keys(neu)]);
    if (wert(alt, '_weg')) { alt._weg = [null, Math.max(t, alt._weg[1] + 1), geraet]; n++; }   /* wieder da (Rückgängig, neu notiert) */
    for (const f of felder) {
      const a = alt[f], w = leer(neu[f]) ? null : neu[f]; if (fest(a ? a[0] : null) === fest(w)) continue;
      if (f === 'i' && a) alt._v = [vereint(vorgaenger(alt), [fassung(a)]), 0, ''];
      alt[f] = [structuredClone(w), Math.max(t, a ? a[1] + 1 : 0), geraet]; n++;
    }
  }
  return n;
}
/** Ausdrücklich gelöscht. */
export function wegNehmen(heft, ids, geraet, zeit) { let n = 0; for (const id of ids) { const d = heft[id]; if (!lebt(d)) continue; d._weg = [1, Math.max(zeit, ...Object.values(d).map((x) => x[1] + 1)), geraet]; n++; } return n; }

/** Das Heft eines anderen Geräts dazunehmen. Gibt { n, kopien: [{ id, name, von }] } zurück. `kopieName(name, geraet)` benennt die ältere von zwei unabhängigen Fassungen. */
export function mischen(heft, fern, { kopieName = (n) => `${n} (2)` } = {}) {
  let n = 0; const kopien = [];
  const gueltig = (x) => Array.isArray(x) && Number.isFinite(x[1]) && typeof x[2] === 'string';
  for (const [id, roh] of Object.entries(fern || {})) {
    if (!roh || typeof roh !== 'object' || Array.isArray(roh) || id === '__proto__') continue;
    const d = Object.fromEntries(Object.entries(roh).filter(([f, x]) => f !== '__proto__' && gueltig(x)).map(([f, x]) => [f, [x[0] ?? null, x[1], x[2]]])), hier = heft[id];
    if (!hier) { heft[id] = d; n += Object.keys(d).length || 1; continue; }
    let fremd = false;
    if (d.i && hier.i && fest(d.i[0]) !== fest(hier.i[0]) && !leer(d.i[0]) && !leer(hier.i[0])) {
      const [ju, ae] = juenger(d.i, hier.i) ? [d, hier] : [hier, d];
      if (!vorgaenger(ju).includes(fassung(ae.i))) {
        fremd = !vorgaenger(ju).length && !vorgaenger(ae).length && ju.i[2] !== ae.i[2];   /* noch nie abgeglichen: vielleicht zwei ganz verschiedene Rezepte mit derselben alten Nummer */
        if (lebt(ju) && lebt(ae)) {
          const kid = `${id}~${fassung(ae.i)}`, name = kopieName(String(ae.i[0].name || ''), ae.i[2]);
          if (!heft[kid]) { heft[kid] = Object.fromEntries(Object.entries({ ...(fremd ? {} : ju), ...ae }).filter(([f]) => f !== '_v' && f !== '_weg').map(([f, x]) => [f, structuredClone(x)])); heft[kid].i = [{ ...structuredClone(ae.i[0]), name }, ae.i[1], ae.i[2]]; kopien.push({ id: kid, name, von: ae.i[2] }); n++; }
        }
        ju._v = [vereint(vorgaenger(ju), vorgaenger(ae), [fassung(ae.i)]), 0, ''];
        if (fremd) { if (ju === d) heft[id] = d; else hier._v = ju._v; n++; continue; }   /* das jüngere bleibt ganz, nichts vom anderen mischt sich hinein */
      }
    }
    for (const [f, x] of Object.entries(d)) {
      if (f === '_v') { const v = vereint(vorgaenger(hier), vorgaenger(d)); if (fest(v) !== fest(vorgaenger(hier))) { hier._v = [v, 0, '']; n++; } continue; }
      if (!hier[f] || juenger(x, hier[f])) { hier[f] = x; n++; }
    }
  }
  return { n, kopien };
}
/** Längst Gelöschtes braucht seinen Inhalt nicht mehr, nur die Marke (sonst kommt es über ein lange ausgeschaltetes Gerät wieder). Beide Geräte tun dasselbe. */
export function schlank(heft, jetzt, tage = 30) {
  for (const d of Object.values(heft)) if (wert(d, '_weg') && d._weg[1] < jetzt - tage * 86400000) for (const f of Object.keys(d)) if (f !== '_weg' && d[f][1] <= d._weg[1]) delete d[f];
}
