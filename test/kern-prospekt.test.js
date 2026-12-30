// Prospekt zum Laden (Klaus 30.12.2026): nur aus dem Namen, ganze Wörter, nie geraten.
import test from 'node:test'; import assert from 'node:assert/strict'; import { prospekte } from '../kern/modell/prospekt.mjs';
const k = (l) => prospekte(l).map((x) => /\/rp\/(.+)-prospekte$/.exec(x.adresse)[1]).join();
test('bekannte Läden', () => { for (const [l, w] of [['Edeka', 'edeka'], ['Edeka Muster am Markt', 'edeka'], ['KAUFLAND', 'kaufland'], ['Einkauf Diska', 'diska'], ['Rossmann', 'rossmann'], ['Aldi Süd', 'aldi-sued'], ['ALDI-Nord', 'aldi-nord'], ['dm', 'dm-drogerie-markt'], ['Rewe Center', 'rewe-center'], ['Netto', 'netto-marken-discount']]) assert.equal(k(l), w, l); });
test('Aldi allein: beide zur Wahl', () => assert.equal(k('Aldi'), 'aldi-nord,aldi-sued'));
test('unbekannt: kein Zeichen', () => { for (const l of ['Supermarkt', 'Markt', 'Fischladen', 'Hitzacker', 'Admiral', '', null]) assert.equal(k(l), '', String(l)); });
test('nur https zu marktguru', () => { for (const l of ['Edeka', 'Aldi', 'Lidl']) for (const x of prospekte(l)) assert.ok(x.adresse.startsWith('https://www.marktguru.de/rp/')); });
