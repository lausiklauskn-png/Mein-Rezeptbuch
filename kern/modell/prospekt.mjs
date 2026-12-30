// Küchen-Kern · Prospekt zu einem Laden (Klaus 30.12.2026: „bei Edeka … ein kleines Prospekt-Icon, dann kann ich das jeweilige aktuelle Prospekt anschauen“).
// Aus dem Namen des Ladens wird die Seite „Prospekt zum Blättern“ bei marktguru; der Standort wird dort gewählt. Direkte Links auf diese Seiten sind dort ausdrücklich erwünscht
// (marktguru.de/llms.txt). Die App lädt nichts von dort: Prospekte gehören den Läden, einbetten lässt die Seite nicht zu. Jede Kennung am 30.12.2026 aufgerufen (Antwort 200).
// Kein Treffer → kein Zeichen, nie geraten. „Aldi“ allein ist zweideutig: beide zur Wahl.
const KETTEN = [
  ['aldi-nord', 'aldi nord'], ['aldi-sued', 'aldi süd', 'aldi sued', 'hofer'], ['edeka-center', 'e center', 'edeka center'], ['edeka', 'edeka'], ['kaufland', 'kaufland'], ['lidl', 'lidl'], ['rewe-center', 'rewe center'], ['rewe', 'rewe'],
  ['netto-handelskette', 'netto city', 'netto nord', 'netto mit hund'], ['netto-marken-discount', 'netto marken discount', 'netto'], ['penny', 'penny'], ['norma', 'norma'], ['diska', 'diska'], ['nahkauf', 'nahkauf'], ['marktkauf', 'marktkauf'], ['tegut', 'tegut'], ['hit', 'hit', 'hit markt'],
  ['globus-baumarkt', 'globus baumarkt'], ['globus', 'globus'], ['famila-nordwest', 'famila nordwest'], ['famila-nordost', 'famila'], ['combi', 'combi'], ['v-markt', 'v markt'], ['wasgau', 'wasgau'], ['feneberg', 'feneberg'], ['markant-nord', 'markant'], ['metro', 'metro'],
  ['rossmann', 'rossmann', 'rossman'], ['dm-drogerie-markt', 'dm'], ['mueller-drogeriemarkt', 'müller drogerie', 'müller drogeriemarkt', 'drogerie müller', 'mueller drogerie'], ['budnikowsky', 'budni', 'budnikowsky'], ['biocompany', 'bio company', 'biocompany'], ['denns-biomarkt', 'denns', 'denn s', 'denns biomarkt'], ['tedi', 'tedi'], ['nkd', 'nkd'],
];
const adresse = (k) => `https://www.marktguru.de/rp/${k}-prospekte`;
/** Name des Ladens → [{ name, adresse }]: meist einer, bei „Aldi“ zwei, sonst keiner. Gesucht wird nach ganzen Wörtern („Einkauf Diska“, „Edeka Muster am Markt“), die genaueste Kette gewinnt. */
export function prospekte(laden) {
  const n = ' ' + String(laden ?? '').toLocaleLowerCase('de').replace(/[’'`´]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ' '; let best = null;
  for (const [k, ...worte] of KETTEN) for (const w of worte) if (n.includes(` ${w} `) && (!best || w.length > best.w.length)) best = { k, w };
  if (best) return [{ name: '', adresse: adresse(best.k) }];
  return n.includes(' aldi ') ? [{ name: 'Aldi Nord', adresse: adresse('aldi-nord') }, { name: 'Aldi Süd', adresse: adresse('aldi-sued') }] : [];
}
