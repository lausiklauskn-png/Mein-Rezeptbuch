// Proben: Wochenplan ohne verwaiste Kennungen (kern/modell/plan.mjs, planAufraeumen) – Klaus 08.12.2026.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planAufraeumen } from '../kern/modell/plan.mjs';

test('entfernt Kennungen ohne Rezept aus Plan und Portionen, der übrige Plan bleibt', () => {
  const plan = { '2026-12-08': ['a', 'weg'], '2026-12-09': ['weg'], '2026-12-10': ['b'] };
  const port = { '2026-12-08': { a: 4, weg: 2 }, '2026-12-09': { weg: 6 } };
  const r = planAufraeumen(plan, port, new Set(['a', 'b']));
  assert.deepEqual(r.plan, { '2026-12-08': ['a'], '2026-12-10': ['b'] });
  assert.deepEqual(r.portionen, { '2026-12-08': { a: 4 } });
  assert.equal(r.weg, 2);
});
test('ohne Waisen bleiben dieselben Objekte (kein unnötiges Speichern)', () => {
  const plan = { '2026-12-08': ['a'] }, port = { '2026-12-08': { a: 2 } };
  const r = planAufraeumen(plan, port, new Set(['a']));
  assert.equal(r.plan, plan); assert.equal(r.portionen, port); assert.equal(r.weg, 0);
});
test('eine verwaiste Portion allein wird auch entfernt', () => {
  const r = planAufraeumen({ '2026-12-08': ['a'] }, { '2026-12-08': { a: 2, x: 3 } }, new Set(['a']));
  assert.deepEqual(r.portionen, { '2026-12-08': { a: 2 } });
});
test('leerer oder fehlender Plan', () => {
  assert.deepEqual(planAufraeumen(null, null, new Set()).plan, null);
  assert.deepEqual(planAufraeumen({}, {}, new Set()).weg, 0);
});
