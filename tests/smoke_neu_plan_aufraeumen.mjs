// Probe im echten Browser: ein gelöschtes Rezept bleibt nicht als unsichtbare Kennung im Wochenplan liegen (Klaus 08.12.2026: „dass wir das
// gar nicht erst von vornherein Konflikte erzeugen, wenn wir sie jetzt schon wegräumen können oder automatisch wegräumen können“).
// Geprüft: (1) alte Waisen (Plan, Portionen, Einkauf) räumt der Start weg, der übrige Plan bleibt; (2) Löschen nimmt das Rezept aus Plan,
// Portionen und Einkauf; (3) „Rückgängig“ bringt Rezept UND Plan-Einträge zurück. Aufruf: node tests/smoke_neu_plan_aufraeumen.mjs (am Gerät NICHT gemessen)
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd();
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, p)); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const ORT = `http://localhost:${srv.address().port}/neu/`;
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
process.on('unhandledRejection', (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); });
const browser = await chromium.launch(); const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const idb = (p, was, z) => p.evaluate(async ([was, z]) => { const d = await new Promise((g, s) => { const a = indexedDB.open('KuechenKern-rezeptbuch', 1); a.onsuccess = () => g(a.result); a.onerror = () => s(a.error); });
  return new Promise((g, s) => { const t = d.transaction('zustand', was === 'lies' ? 'readonly' : 'readwrite'); const o = t.objectStore('zustand');
    if (was === 'lies') { const a = o.get('alles'); a.onsuccess = () => g(a.result); a.onerror = () => s(a.error); } else { o.put(z, 'alles'); t.oncomplete = () => g(); t.onerror = () => s(t.error); } }); }, [was, z]);
const stand = async (p) => { for (let i = 0; i < 40; i++) { const z = await idb(p, 'lies'); if (z?.zustand) return z; await warte(150); } return null; };
try {
  const k = await browser.newContext({ locale: 'de-DE', viewport: { width: 390, height: 820 }, serviceWorkers: 'block' });
  const p = await k.newPage(); const fehler = []; p.on('pageerror', (e) => fehler.push(e.message));
  await p.goto(ORT); await p.waitForSelector('#suchfeld', { timeout: 30000 }); await warte(800);
  let z = await stand(p); ok(!!z && z.zustand.rezepte.length > 2, 'Ausgangslage: Startrezepte gespeichert', String(z?.zustand?.rezepte?.length));
  const [a, b] = z.zustand.rezepte.filter((r) => r.name).map((r) => r.uid);
  console.log('1 · Alte Waisen räumt der Start weg');
  z.zustand.plan = { '2026-12-08': [a, 'geist'], '2026-12-09': ['geist'], '2026-12-10': [b] };
  z.zustand.planPortionen = { '2026-12-08': { a: 0, [a]: 4, geist: 2 } };
  z.zustand.einkauf = { ...(z.zustand.einkauf || {}), posten: [{ uid: a, portionen: 2 }, { uid: 'geist', portionen: 3 }] };
  await idb(p, 'schreibe', z); await p.reload(); await p.waitForSelector('#suchfeld'); await warte(1200);
  z = await stand(p); const pl = z.zustand.plan;
  ok(!JSON.stringify(pl).includes('geist'), 'keine verwaiste Kennung mehr im Plan', JSON.stringify(pl));
  ok(JSON.stringify(pl) === JSON.stringify({ '2026-12-08': [a], '2026-12-10': [b] }), 'der übrige Plan bleibt unverändert', JSON.stringify(pl));
  ok(!JSON.stringify(z.zustand.planPortionen).includes('geist') && z.zustand.planPortionen['2026-12-08'][a] === 4, 'Portionen: Waise weg, die eigene bleibt', JSON.stringify(z.zustand.planPortionen));
  ok(z.zustand.einkauf.posten.length === 1 && z.zustand.einkauf.posten[0].uid === a, 'Einkaufsliste: Waise weg, das eigene Rezept bleibt', JSON.stringify(z.zustand.einkauf.posten));
  console.log('2 · Löschen nimmt das Rezept aus Plan, Portionen und Einkauf');
  await p.click(`[data-a=rezept][data-uid="${a}"]`).catch(async () => { await p.fill('#suchfeld', z.zustand.rezepte.find((r) => r.uid === a).name); await warte(400); await p.click(`[data-a=rezept][data-uid="${a}"]`); });
  await warte(400); if (!(await p.locator('[data-a=loeschen]').count())) await p.click('[data-a=rleiste]'); await warte(200);
  await p.click('[data-a=loeschen]'); await warte(800);
  z = await stand(p);
  ok(!z.zustand.rezepte.some((r) => r.uid === a), 'das Rezept ist gelöscht');
  ok(JSON.stringify(z.zustand.plan) === JSON.stringify({ '2026-12-10': [b] }), 'Plan: nur dieses Gericht ist weg, der übrige Plan bleibt', JSON.stringify(z.zustand.plan));
  ok(!JSON.stringify(z.zustand.planPortionen).includes(a), 'seine Portionen sind weg', JSON.stringify(z.zustand.planPortionen));
  ok(!z.zustand.einkauf.posten.some((x) => x.uid === a), 'und aus der Einkaufsliste', JSON.stringify(z.zustand.einkauf.posten));
  console.log('3 · Rückgängig bringt alles zurück');
  await p.click('text=Rückgängig'); await warte(800); z = await stand(p);
  ok(z.zustand.rezepte.some((r) => r.uid === a), 'das Rezept ist zurück');
  ok(JSON.stringify(z.zustand.plan) === JSON.stringify({ '2026-12-08': [a], '2026-12-10': [b] }), 'sein Platz im Plan ist zurück', JSON.stringify(z.zustand.plan));
  ok(z.zustand.planPortionen['2026-12-08']?.[a] === 4, 'seine Portionen sind zurück', JSON.stringify(z.zustand.planPortionen));
  ok(z.zustand.einkauf.posten.some((x) => x.uid === a), 'und sein Posten auf der Einkaufsliste');
  ok(!fehler.length, 'keine Fehler auf der Seite', fehler.join(' | '));
} catch (f) { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); }
await browser.close(); srv.close();
console.log(`${gruen} grün · ${rot} ROT`);
process.exitCode = rot ? 1 : 0;
