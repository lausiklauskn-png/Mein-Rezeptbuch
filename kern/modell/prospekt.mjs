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
/* Welche Apps auf dem Handy überhaupt zum Einkaufen gehören (Klaus 30.12.2026: „nur Apps, die wirklich was mit Supermärkten zu tun haben. Oder mit Drogerien … keine Apps wie Google-Suche“). Nur am Namen, ganze Wörter: die Ketten
   oben, weitere Läden und Prospekt-Apps. MEHRDEUTIG gilt nur, wenn die App bis auf Füllwörter genau so heißt („HIT Markt“ ja, „Hit Radio“ nein); was unter dem Namen eines Ladens Telefon, Reisen oder Fotos verkauft, zählt nicht. */
const WEITERE = ['kaufda', 'marktguru', 'meinprospekt', 'mein prospekt', 'prospekte', 'prospekt', 'bonial', 'smhaggle', 'payback', 'deutschlandcard', 'too good to go', 'flink', 'picnic', 'flaschenpost', 'knuspr', 'bringmeister', 'getränke hoffmann', 'trinkgut', 'alnatura', 'mydealz', 'supermarkt', 'supermarket',
  'drogerie', 'drugstore', 'reformhaus', 'wochenmarkt', 'hofladen', 'mix markt', 'cap markt', 'bünting', 'jibi', 'k k schaper', 'selgros', 'billa', 'spar', 'interspar', 'mpreis', 'bipa', 'migros', 'coop', 'denner', 'volg', 'tesco', 'sainsburys', 'asda', 'morrisons', 'waitrose', 'iceland', 'walmart', 'kroger', 'costco', 'trader joes', 'whole foods',
  'publix', 'safeway', 'aldi', 'carrefour', 'leclerc', 'auchan', 'intermarché', 'monoprix', 'casino max', 'mercadona', 'eroski', 'alcampo', 'consum', 'conad', 'esselunga', 'eurospin', 'despar', 'albert heijn', 'jumbo', 'delhaize', 'colruyt', 'biedronka', 'żabka', 'stokrotka', 'continente', 'pingo doce', 'hepsiburada market', 'getir', 'bim', 'şok', 'a101', 'пятёрочка', 'пятерочка', 'магнит', 'перекрёсток', 'перекресток', 'лента', 'вкусвилл', 'дикси'];
const MEHRDEUTIG = new Set(['hit', 'combi', 'metro', 'markant', 'norma', 'globus', 'flink', 'spar', 'jumbo', 'bim', 'iceland', 'consum', 'лента', 'магнит']);
const FUELL = /^(mein|meine|my|app|die|der|das|plus|markt|supermarkt|angebote|prospekte|prospekt|und|online|shop|card|karte|club)$/, KEIN_LADEN = /^(connect|talk|mobil|mobile|smart|reisen|reise|foto|fotos|fotowelt|fotoparadies|photo|karriere|jobs|job|radio|home|bank|banking|baumarkt|games|spiel|tv)$/;
const adresse = (k) => `https://www.marktguru.de/rp/${k}-prospekte`;
const worte = (t) => ' ' + String(t ?? '').toLocaleLowerCase('de').replace(/[’'`´]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ' ';
const kette = (n) => { let best = null; for (const [k, ...w_] of KETTEN) for (const w of w_) if (n.includes(` ${w} `) && (!best || w.length > best.w.length)) best = { k, w }; return best; };
/** Name des Ladens → [{ name, adresse }]: meist einer, bei „Aldi“ zwei, sonst keiner. Gesucht wird nach ganzen Wörtern („Einkauf Diska“, „Edeka Muster am Markt“), die genaueste Kette gewinnt. */
export function prospekte(laden) {
  const n = worte(laden), best = kette(n);
  if (best) return [{ name: '', adresse: adresse(best.k) }];
  return n.includes(' aldi ') ? [{ name: 'Aldi Nord', adresse: adresse('aldi-nord') }, { name: 'Aldi Süd', adresse: adresse('aldi-sued') }] : [];
}
/* Ketten, die es in mehreren Ausgaben gibt: unterwegs gilt manchmal eine andere (Klaus 30.12.2026: „zum Beispiel Aldi Süd, Aldi Nord … wenn jetzt … der Standort gewechselt werden muss“). */
const FAMILIEN = { aldi: [['Aldi Nord', 'aldi-nord'], ['Aldi Süd', 'aldi-sued']], edeka: [['Edeka', 'edeka'], ['E-Center', 'edeka-center']], rewe: [['Rewe', 'rewe'], ['Rewe Center', 'rewe-center']], netto: [['Netto Marken-Discount', 'netto-marken-discount'], ['Netto mit dem Hund', 'netto-handelskette']], famila: [['Famila Nordwest', 'famila-nordwest'], ['Famila Nordost', 'famila-nordost']] };
/** Alle Prospekte, zwischen denen man bei diesem Laden wechseln kann: [{ kennung, name, adresse }]. Gibt es nur einen, ist `name` leer. */
export function filialen(laden) {
  const n = worte(laden), k = kette(n)?.k, f = Object.entries(FAMILIEN).find(([w, l]) => (k ? l.some(([, x]) => x === k) : n.includes(` ${w} `)));
  return f ? f[1].map(([name, x]) => ({ kennung: x, name, adresse: adresse(x) })) : k ? [{ kennung: k, name: '', adresse: adresse(k) }] : [];
}
/** Name des Ladens und die Apps auf dem Handy ([{ paket, name }]) → { sicher, moeglich }. Sicher ist nur eine einzige App, die so heißt wie der Laden („Edeka Muster am Markt“ → EDEKA); Sammel-Apps mit mehreren Ketten im
 *  Namen zählen nie dazu. Alles andere steht zur Wahl: „ALDI SÜD“ für „Aldi Nord“ wird angeboten, aber nie von selbst geöffnet. */
export function ladenApps(laden, apps) {
  const n = worte(laden), k = kette(n), genau = k ? k.w : n.trim(); if (genau.length < 2) return { sicher: null, moeglich: [] };
  const grob = k ? k.k.split('-')[0].replace('mueller', 'müller') : genau, hat = (a, w) => worte(a.name).includes(` ${w} `), einzeln = (a) => KETTEN.filter(([x], i) => KETTEN.findIndex(([y]) => y.split('-')[0] === x.split('-')[0]) === i && hat(a, x.split('-')[0])).length < 2;
  const nebenher = (t) => worte(t).trim().split(' ').some((x) => KEIN_LADEN.test(x)), eigen = nebenher(laden);   /* „ALDI TALK“, „Lidl Connect“ heißen nur wie der Laden */
  const da = (apps || []).filter((a) => a && a.paket && einzeln(a) && (eigen || !nebenher(a.name))), passt = da.filter((a) => hat(a, genau)), moeglich = [...passt, ...da.filter((a) => !passt.includes(a) && hat(a, grob))];
  const center = !passt.length && moeglich.length === 1 && k?.k.endsWith('-center');   /* „Edeka Center“: dieselbe App wie Edeka */
  return { sicher: passt.length === 1 ? passt[0] : center ? moeglich[0] : null, moeglich };
}
/** Gehört diese App zum Einkaufen? Supermarkt, Discounter, Drogerie oder Prospekte. */
export function istLadenApp(name) {
  const n = worte(name), w = n.trim().split(' '); if (w.some((x) => KEIN_LADEN.test(x))) return false;
  const rest = w.filter((x) => !FUELL.test(x)).join(' ');
  return [...KETTEN.filter(([k]) => k !== 'globus-baumarkt').flatMap(([, ...x]) => x), ...WEITERE].some((x) => (MEHRDEUTIG.has(x) ? rest === x : n.includes(` ${x} `)));
}
/** Auswahl im Fenster „Andere App wählen“: ohne Suchwort nur Apps zum Einkaufen und solche, die heißen wie der Laden; wer sucht (ab zwei Zeichen), findet darin nach Wortanfang, danach auch jede andere App – für den kleinen Laden
 *  mit ungewöhnlichem Namen. `immer`: die gewählte App fehlt nie. */
export function appAuswahl(laden, apps, wort = '', immer = '') {
  const da = (apps || []).filter((a) => a && a.paket), eigen = new Set(ladenApps(laden, da).moeglich.map((a) => a.paket)), folge = (l) => [...l].sort((x, y) => x.name.localeCompare(y.name, 'de'));
  const laeden = folge(da.filter((a) => eigen.has(a.paket) || a.paket === immer || istLadenApp(a.name))), w = worte(wort).trim(); if (w.length < 2) return laeden;
  const passt = (a) => w.split(' ').every((x) => worte(a.name).includes(' ' + x)), treffer = laeden.filter(passt); return [...treffer, ...folge(da.filter((a) => !laeden.includes(a) && passt(a)))];
}
/** Suchwort für den Play Store. */
export const ladenWort = (laden) => { const k = kette(worte(laden)); return k ? k.w : String(laden ?? '').trim(); };
