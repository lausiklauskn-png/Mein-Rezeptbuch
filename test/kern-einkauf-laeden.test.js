// Proben: Läden der Einkaufsliste als eigene Listen (kern/modell/einkauf.mjs) – Paket K, Klaus 21.12.2026.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { zuordnungAufraeumen } from '../kern/modell/einkauf.mjs';
import { aufteilen, zeileVerschieben, zeilenInLaden, ladenNeu, ladenUmbenennen, ladenLoeschen, ladenVon, gruppeVon, ladenMit } from '../kern/modell/laeden.mjs';
import { schreibe, lies } from '../kern/sicherung/sicherung.mjs';

const Z = [{ schluessel: 'lachs', gruppe: 'fleisch' }, { schluessel: 'tomat', gruppe: 'gemuese' }, { schluessel: 'zwiebel', gruppe: 'gemuese' }, { schluessel: 'gurk', gruppe: 'gemuese' }, { schluessel: 'eig:1', gruppe: 'sonstiges' }];
const ALT = { posten: [], haken: {}, eigene: [], laeden: { Supermarkt: ['fleisch', 'gemuese'], Fischladen: ['gemuese', 'fleisch'] }, laden: 'Fischladen' };
const keys = (l) => l.gruppen.map((g) => g.gid + ':' + g.zeilen.map((z) => z.schluessel).join(','));

test('alte Daten (nur Gruppenfolgen): alles im ersten Laden, jede Gruppenfolge bleibt, jeder Laden erscheint', () => {
  const a = aufteilen(ALT, Z);
  assert.deepEqual(a.map((l) => l.laden), ['Supermarkt', 'Fischladen']);
  assert.deepEqual(keys(a[0]), ['fleisch:lachs', 'gemuese:tomat,zwiebel,gurk', 'sonstiges:eig:1']);
  assert.deepEqual(a[1].gruppen, []);
  assert.equal(ladenVon(ALT, 'lachs'), 'Supermarkt');
  assert.equal(ladenVon({ laeden: {} }, 'x'), 'Supermarkt', 'ohne Läden gilt der Supermarkt');
});

test('Zuordnung: in einen anderen Laden, dort in seiner Gruppenfolge; ein verschwundener Laden fällt auf den ersten zurück', () => {
  const e = zeileVerschieben(ALT, 'lachs', { laden: 'Fischladen', gruppe: 'fleisch', natur: 'fleisch', reihe: [] });
  assert.deepEqual(e.zuLaden, { lachs: 'Fischladen' }); assert.deepEqual(e.zuGruppe, {});
  const a = aufteilen(e, Z); assert.deepEqual(keys(a[1]), ['fleisch:lachs']); assert.ok(!keys(a[0]).join().includes('lachs'));
  assert.equal(ladenVon({ ...e, zuLaden: { lachs: 'Gibtsnicht' } }, 'lachs'), 'Supermarkt');
  assert.equal(e.posten, ALT.posten, 'die übrigen Felder bleiben');
});

test('Gruppen-Überschreibung je Zutat: gilt, bis sie in ihre eigene Gruppe zurückgezogen wird; unbekannte Gruppe zählt nicht', () => {
  let e = zeileVerschieben(ALT, 'gurk', { laden: 'Supermarkt', gruppe: 'fleisch', natur: 'gemuese', reihe: ['lachs'] });
  assert.deepEqual(e.zuGruppe, { gurk: 'fleisch' }); assert.equal(gruppeVon(e, 'gurk', 'gemuese'), 'fleisch');
  assert.deepEqual(keys(aufteilen(e, Z)[0]).slice(0, 2), ['fleisch:lachs,gurk', 'gemuese:tomat,zwiebel']);
  e = zeileVerschieben(e, 'gurk', { laden: 'Supermarkt', gruppe: 'gemuese', natur: 'gemuese', reihe: ['tomat', 'zwiebel'] });
  assert.deepEqual(e.zuGruppe, {}, 'zurück in die eigene Gruppe: keine Ausnahme mehr');
  assert.equal(gruppeVon({ zuGruppe: { gurk: 'quatsch' } }, 'gurk', 'gemuese'), 'gemuese');
});

test('Reihenfolge je Laden: vor eine Zutat, ans Ende; wer nicht in der Reihe steht, steht hinten in der Vorgabe-Reihenfolge', () => {
  let e = zeileVerschieben(ALT, 'gurk', { laden: 'Supermarkt', gruppe: 'gemuese', natur: 'gemuese', vor: 'tomat', reihe: ['tomat', 'zwiebel', 'gurk'] });
  assert.deepEqual(keys(aufteilen(e, Z)[0])[1], 'gemuese:gurk,tomat,zwiebel');
  e = zeileVerschieben(e, 'gurk', { laden: 'Supermarkt', gruppe: 'gemuese', natur: 'gemuese', vor: null, reihe: ['gurk', 'tomat', 'zwiebel'] });
  assert.deepEqual(keys(aufteilen(e, Z)[0])[1], 'gemuese:tomat,zwiebel,gurk');
  const mehr = [...Z, { schluessel: 'paprika', gruppe: 'gemuese' }];
  assert.deepEqual(keys(aufteilen(e, mehr)[0])[1], 'gemuese:tomat,zwiebel,gurk,paprika', 'eine neue Zutat steht hinten');
  e = zeileVerschieben(e, 'gurk', { laden: 'Fischladen', gruppe: 'gemuese', natur: 'gemuese', reihe: [] });
  assert.ok(!e.reihen.Supermarkt.includes('gurk') && e.reihen.Fischladen.includes('gurk'), 'die Reihe des alten Ladens vergisst sie');
});

test('ein ganzes Gericht in einen Laden; Neu, Umbenennen, Löschen', () => {
  let e = zeilenInLaden(ALT, ['tomat', 'zwiebel'], 'Fischladen'); assert.deepEqual(e.zuLaden, { tomat: 'Fischladen', zwiebel: 'Fischladen' });
  assert.equal(zeilenInLaden(ALT, ['tomat'], 'Gibtsnicht'), ALT, 'in einen Laden, den es nicht gibt: nichts');
  const n = ladenNeu(e, 'Wochenmarkt'); assert.equal(n.neu, true); assert.deepEqual(Object.keys(n.lae.laeden), ['Supermarkt', 'Fischladen', 'Wochenmarkt']); assert.deepEqual(n.lae.laeden.Wochenmarkt, ['fleisch', 'gemuese'], 'übernimmt die Folge des ersten Ladens');
  assert.equal(ladenNeu(n.lae, 'wochenmarkt').neu, false, 'gleicher Name (Groß/Klein egal) → kein zweiter');
  const u = ladenUmbenennen(n.lae, 'Fischladen', 'Fischhändler'); assert.equal(u.art, 'ok');
  assert.deepEqual(Object.keys(u.lae.laeden), ['Supermarkt', 'Fischhändler', 'Wochenmarkt']); assert.deepEqual(u.lae.zuLaden, { tomat: 'Fischhändler', zwiebel: 'Fischhändler' }); assert.equal(u.lae.laden, 'Fischhändler');
  assert.equal(ladenUmbenennen(u.lae, 'Fischhändler', 'supermarkt').art, 'da', 'vergebener Name → nichts geändert');
  const w = ladenLoeschen(u.lae, 'Fischhändler'); assert.equal(w.art, 'ok'); assert.deepEqual(w.zurueck.sort(), ['tomat', 'zwiebel']);
  assert.deepEqual(w.lae.zuLaden, {}); assert.equal(ladenVon(w.lae, 'tomat'), 'Supermarkt', 'seine Zutaten stehen wieder im ersten Laden');
  assert.equal(ladenLoeschen({ laeden: { Supermarkt: [] } }, 'Supermarkt').art, 'letzter', 'der letzte Laden bleibt');
  const erster = ladenLoeschen(u.lae, 'Supermarkt'); assert.equal(ladenVon(erster.lae, 'lachs'), 'Fischhändler', 'den ersten gelöscht: der nächste ist jetzt die Vorgabe');
});

test('Aufräumen: was nicht mehr auf der Liste steht, verliert seine Zuordnung; nichts zu tun → dasselbe Objekt', () => {
  const e = { ...ALT, zuLaden: { lachs: 'Fischladen', weg: 'Fischladen' }, zuGruppe: { weg: 'fleisch' }, reihen: { Supermarkt: ['tomat', 'weg'] } };
  const r = zuordnungAufraeumen(e, ['lachs', 'tomat']);
  assert.deepEqual(r.zuLaden, { lachs: 'Fischladen' }); assert.deepEqual(r.zuGruppe, {}); assert.deepEqual(r.reihen, { Supermarkt: ['tomat'] });
  assert.equal(zuordnungAufraeumen(r, ['lachs', 'tomat']), r);
});

test('eine Gruppe, die die Ausgabe nicht kennt, geht nicht verloren: sie steht unter „sonstiges“', () => {
  const a = aufteilen({ laeden: { Supermarkt: [] } }, [{ schluessel: 'x', gruppe: 'gibtsnicht' }]);
  assert.deepEqual(keys(a[0]), ['sonstiges:x']);
});

test('ladenMit bindet die Warengruppen der Ausgabe (Mixarium) an aufteilen und die Gruppen-Überschreibung', () => {
  const GR = [{ id: 'saft', de: 'Säfte', worte: [] }, { id: 'sirup', de: 'Sirup', worte: [] }, { id: 'sonstiges', de: 'Sonstiges', worte: [] }];
  const E_ = ladenMit({ gruppen: GR }), lae = { laeden: { Bar: ['sirup'] } };
  const e = E_.zeileVerschieben(lae, '7', { laden: 'Bar', gruppe: 'sirup', natur: 'saft', reihe: [] });
  assert.deepEqual(e.zuGruppe, { 7: 'sirup' }, 'eine Gruppe der Ausgabe gilt');
  assert.deepEqual(E_.aufteilen(e, [{ schluessel: '7', gruppe: 'saft' }, { schluessel: '8', gruppe: 'saft' }])[0].gruppen.map((g) => g.gid + ':' + g.zeilen.map((z) => z.schluessel)), ['sirup:7', 'saft:8']);
  assert.equal(E_.gruppeVon({ zuGruppe: { 7: 'gemuese' } }, '7', 'saft'), 'saft', 'eine Gruppe des Rezeptbuchs gibt es im Mixarium nicht');
});

test('Sicherung trägt Zuordnung, Gruppe und Reihenfolge und liest sie wieder', () => {
  const einkauf = { ...ALT, zuLaden: { lachs: 'Fischladen' }, zuGruppe: { gurk: 'fleisch' }, reihen: { Supermarkt: ['gurk'] } };
  const d = schreibe({ rezepte: [], einkauf }); const z = lies(JSON.stringify(d));
  assert.deepEqual(z.einkauf.zuLaden, { lachs: 'Fischladen' }); assert.deepEqual(z.einkauf.zuGruppe, { gurk: 'fleisch' }); assert.deepEqual(z.einkauf.reihen, { Supermarkt: ['gurk'] });
});

test('einkauf.mjs (Startweg) lädt laeden.mjs nicht: die Laden-Funktionen kommen erst mit der Einkaufsliste', async () => {
  const { readFileSync } = await import('node:fs');
  assert.ok(!/(from|import)\s*\(?\s*['"]\.\/laeden\.mjs/.test(readFileSync(new URL('../kern/modell/einkauf.mjs', import.meta.url), 'utf8')));
  assert.ok(!/from\s*['"][^'"]*modell\/laeden\.mjs/.test(readFileSync(new URL('../neu/app.mjs', import.meta.url), 'utf8')), 'app.mjs holt laeden.mjs nicht statisch');
});
