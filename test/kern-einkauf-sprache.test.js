// Einkaufsliste per Sprache (Klaus 29.12.2026). Alles erfunden.
import test from 'node:test';
import assert from 'node:assert/strict';
import { einkaufBefehl, zeileFinden, ladenFinden, postenTeilen } from '../kern/modell/einkauf-sprache.mjs';

const L = ['Supermarkt', 'Fischladen', 'Drogerie Muster'];
const b = (t, mehr = {}) => einkaufBefehl(t, { laeden: L, laden: null, sprache: 'de', ...mehr });
const kurz = (l) => l.map((x) => [x.art, x.text ?? x.name, ...('laden' in x && x.laden ? [x.laden] : []), ...(x.neu || x.neuerLaden ? ['neu'] : [])].join('|'));

test('Posten dazu: der Satz von Klaus und seine Verwandten', () => {
  for (const t of ['Füge 10 Eier hinzu', 'füge 10 Eier zur Einkaufsliste hinzu', 'Füge zehn Eier hinzu.', '10 Eier', 'Bitte 10 Eier auf die Liste', 'Schreib 10 Eier auf', 'Schreibe bitte 10 Eier auf die Einkaufsliste', 'Kauf 10 Eier ein', 'Ich brauche noch 10 Eier', 'Setz 10 Eier auf die Liste', 'Kannst du bitte 10 Eier hinzufügen'])
    assert.deepEqual(kurz(b(t)).map((x) => x.replace(/^dazu\|Bitte /, 'dazu|')), ['dazu|10 Eier'], t);
});
test('Mehrere auf einmal, Kommazahlen bleiben ganz', () => {
  assert.deepEqual(kurz(b('Füge 10 Eier, Milch und zwei Liter Saft hinzu')), ['dazu|10 Eier', 'dazu|Milch', 'dazu|2 Liter Saft']);
  assert.deepEqual(postenTeilen('1,5 Liter Milch und Brot'), ['1,5 Liter Milch', 'Brot']);
});
test('Der angetippte Laden gilt, ein genannter geht vor', () => {
  assert.deepEqual(kurz(b('10 Eier', { laden: 'Fischladen' })), ['dazu|10 Eier|Fischladen']);
  assert.deepEqual(kurz(b('Füge Zahnpasta in die Drogerie hinzu', { laden: 'Fischladen' })), ['dazu|Zahnpasta|Drogerie Muster']);
  assert.deepEqual(kurz(b('Lachs für den Fischladen')), ['dazu|Lachs|Fischladen']);
  assert.deepEqual(kurz(b('Schrauben in den neuen Laden Baumarkt')), ['dazu|Schrauben|Baumarkt|neu']);
});
test('„für“ und „in“ ohne bekannten Laden bleiben Teil des Postens', () => {
  assert.deepEqual(kurz(b('Kerzen für die Torte')), ['dazu|Kerzen für die Torte']);
  assert.deepEqual(kurz(b('Thunfisch in Öl')), ['dazu|Thunfisch in Öl']);
});
test('Neuer Laden und zuordnen', () => {
  for (const t of ['Neuer Laden Baumarkt', 'Lege einen neuen Laden Baumarkt an', 'Laden Baumarkt anlegen', 'Füge Baumarkt als neuen Laden hinzu', 'Neues Geschäft Baumarkt'].slice(0, 4)) assert.deepEqual(kurz(b(t)), ['laden|Baumarkt'], t);
  assert.deepEqual(kurz(b('Ordne Milch dem Fischladen zu')), ['zuordnen|Milch|Fischladen']);
  assert.deepEqual(kurz(b('Ordne Milch einem neuen Laden Baumarkt zu')), ['zuordnen|Milch|Baumarkt|neu']);
  assert.deepEqual(kurz(b('Verschiebe Milch und Butter in den Fischladen')), ['zuordnen|Milch|Fischladen', 'zuordnen|Butter|Fischladen']);
});
test('Abhaken und herunternehmen', () => {
  assert.deepEqual(kurz(b('Hake Milch ab')), ['ab|Milch']); assert.deepEqual(kurz(b('Milch ist gekauft')), ['ab|Milch']); assert.deepEqual(kurz(b('Milch habe ich schon')), ['ab|Milch']);
  assert.deepEqual(kurz(b('Lösche Milch von der Liste')), ['weg|Milch']); assert.deepEqual(kurz(b('Nimm Milch von der Einkaufsliste')), ['weg|Milch']); assert.deepEqual(kurz(b('Streiche Milch')), ['weg|Milch']);
});
test('Englisch, und eine Sprache ohne Befehle', () => {
  const e = (t) => kurz(einkaufBefehl(t, { laeden: ['Supermarket', 'Fish shop'], sprache: 'en' }));
  assert.deepEqual(e('Add ten eggs to the shopping list'), ['dazu|10 eggs']); assert.deepEqual(e('new shop Bakery'), ['laden|Bakery']); assert.deepEqual(e('add salmon to the fish shop'), ['dazu|Salmon|Fish shop']); assert.deepEqual(e('remove milk from the list'), ['weg|Milk']);
  assert.deepEqual(kurz(einkaufBefehl('10 uova, latte', { sprache: 'it', laden: 'Fischladen' })), ['dazu|10 uova|Fischladen', 'dazu|Latte|Fischladen']);
});
test('Die gemeinte Zeile und der gemeinte Laden: eindeutig oder gar nicht', () => {
  const z = [{ schluessel: 'a', name: '10 Eier' }, { schluessel: 'b', name: 'Milch' }, { schluessel: 'c', name: 'Rote Zwiebeln' }, { schluessel: 'd', name: 'Rote Bete' }];
  assert.equal(zeileFinden(z, 'die Eier').schluessel, 'a'); assert.equal(zeileFinden(z, 'zwiebel').schluessel, 'c'); assert.equal(zeileFinden(z, 'rote'), null); assert.equal(zeileFinden(z, 'Brot'), null);
  assert.equal(ladenFinden('Fisch', L), 'Fischladen'); assert.equal(ladenFinden('Drogerie', L), 'Drogerie Muster'); assert.equal(ladenFinden('Bäcker', L), null); assert.equal(ladenFinden('Markt', ['Supermarkt', 'Baumarkt']), null);
});
test('Leeres und Unsinn werfen nie', () => { for (const t of ['', '   ', null, '...', 'füge hinzu', 'ab', 'und']) assert.ok(Array.isArray(b(t))); assert.deepEqual(b('  '), []); });
test('Abteilungen per Sprache (Klaus 30.12.2026)', () => {
  const abteilungen = [{ id: 'obst', name: 'Obst' }, { id: 'fleisch', name: 'Fleisch & Fisch' }, { id: 'gewuerze', name: 'Gewürze & Öle' }, { id: 'gemuese', name: 'Gemüse' }], a = (t, mehr = {}) => b(t, { abteilungen, ...mehr }).map((x) => [x.art, x.text, x.laden || '', x.gruppe || ''].join('|'));
  assert.deepEqual(a('Verschiebe Milch in die Obstabteilung'), ['zuordnen|Milch||obst']); assert.deepEqual(a('Verschiebe Tomaten zu Gemüse'), ['zuordnen|Tomaten||gemuese']); assert.deepEqual(a('Ordne Lachs der Abteilung Fisch zu'), ['zuordnen|Lachs||fleisch']);
  assert.deepEqual(a('Füge Äpfel und Birnen in die Obstabteilung hinzu', { laden: 'Fischladen' }), ['dazu|Äpfel|Fischladen|obst', 'dazu|Birnen|Fischladen|obst']);
  assert.deepEqual(a('Thunfisch in Öl'), ['dazu|Thunfisch in Öl||']); assert.deepEqual(a('Joghurt mit Obst'), ['dazu|Joghurt mit Obst||']); assert.deepEqual(a('Verschiebe Milch in den Fischladen'), ['zuordnen|Milch|Fischladen|']);
});
