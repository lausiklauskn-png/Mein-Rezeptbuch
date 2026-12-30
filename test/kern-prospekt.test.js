// Prospekt zum Laden (Klaus 30.12.2026): nur aus dem Namen, ganze Wörter, nie geraten.
import test from 'node:test'; import assert from 'node:assert/strict'; import { prospekte, ladenApps, ladenWort } from '../kern/modell/prospekt.mjs';
const k = (l) => prospekte(l).map((x) => /\/rp\/(.+)-prospekte$/.exec(x.adresse)[1]).join();
test('bekannte Läden', () => { for (const [l, w] of [['Edeka', 'edeka'], ['Edeka Muster am Markt', 'edeka'], ['KAUFLAND', 'kaufland'], ['Einkauf Diska', 'diska'], ['Rossmann', 'rossmann'], ['Aldi Süd', 'aldi-sued'], ['ALDI-Nord', 'aldi-nord'], ['dm', 'dm-drogerie-markt'], ['Rewe Center', 'rewe-center'], ['Netto', 'netto-marken-discount']]) assert.equal(k(l), w, l); });
test('Aldi allein: beide zur Wahl', () => assert.equal(k('Aldi'), 'aldi-nord,aldi-sued'));
test('unbekannt: kein Zeichen', () => { for (const l of ['Supermarkt', 'Markt', 'Fischladen', 'Hitzacker', 'Admiral', '', null]) assert.equal(k(l), '', String(l)); });
test('nur https zu marktguru', () => { for (const l of ['Edeka', 'Aldi', 'Lidl']) for (const x of prospekte(l)) assert.ok(x.adresse.startsWith('https://www.marktguru.de/rp/')); });
/* Die App des Ladens (Klaus 30.12.2026: „besser, wenn die Apps aufgerufen werden statt die Prospekte“) */
const HANDY = ['EDEKA', 'REWE', 'Lidl Plus', 'Lidl', 'ALDI SÜD Angebote & Prospekte', 'Mein dm', 'Edeka, Netto, Penny - Markt', 'Netto plus', 'Kalender', 'Kaufland', 'Admiral'].map((name, i) => ({ paket: 'app.' + i, name }));
const a = (l) => ladenApps(l, HANDY), nam = (x) => x.moeglich.map((y) => y.name).join('|');
test('genau eine App heißt so: sie ist es', () => { for (const [l, w] of [['Edeka', 'EDEKA'], ['Edeka Muster am Markt', 'EDEKA'], ['Rewe', 'REWE'], ['dm', 'Mein dm'], ['Kaufland', 'Kaufland'], ['Aldi Süd', 'ALDI SÜD Angebote & Prospekte'], ['Netto', 'Netto plus']]) assert.equal(a(l).sicher?.name, w, l); });
test('zwei passen oder nur ungefähr: zur Wahl, nie von selbst', () => { assert.equal(a('Lidl').sicher, null); assert.equal(nam(a('Lidl')), 'Lidl Plus|Lidl'); assert.equal(a('Aldi Nord').sicher, null); assert.equal(nam(a('Aldi Nord')), 'ALDI SÜD Angebote & Prospekte'); assert.equal(a('Edeka Center').sicher.name, 'EDEKA'); });
test('nichts da, Sammel-App, leer: nichts', () => { assert.deepEqual(a('Rossmann'), { sicher: null, moeglich: [] }); assert.ok(!nam(a('Penny')).includes('Markt')); assert.deepEqual(a(''), { sicher: null, moeglich: [] }); assert.deepEqual(ladenApps('Edeka', null), { sicher: null, moeglich: [] }); });
test('auch ein kleiner Laden mit eigener App', () => assert.equal(ladenApps('Hofladen Probe', [{ paket: 'x', name: 'Hofladen Probe' }]).sicher.paket, 'x'));
test('Wort für den Play Store', () => { assert.equal(ladenWort('Edeka Muster am Markt'), 'edeka'); assert.equal(ladenWort('Hofladen Probe'), 'Hofladen Probe'); });
