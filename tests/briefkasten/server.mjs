// Gestell für die Proben: der echte Briefkasten aus Datei-Post (`briefkasten.mjs`, byte-gleich, siehe HERKUNFT.json) ohne den Rest jenes Servers. Nur für Proben, nie im Paket.
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import crypto from 'node:crypto';
import { briefkastenBauen, briefkastenEinstellungen } from './briefkasten.mjs';
export async function briefkastenStarten({ herkunft, zugang, mehr = {} }) {
  const daten = fs.mkdtempSync(path.join(os.tmpdir(), 'kueche-briefkasten-')), sha = s => crypto.createHash('sha256').update(s).digest('hex'), log = [];
  const antwort = (res, code, obj, kopf = {}) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...kopf }); res.end(obj === undefined ? '' : JSON.stringify(obj)); };
  const jsonKoerper = async req => { const t = []; for await (const c of req) t.push(c); return JSON.parse(Buffer.concat(t).toString('utf8') || '{}'); };
  const kennung = crypto.pbkdf2Sync(zugang.replace(/-/g, ''), 'datei-post:akte', 600000, 64, 'sha256').subarray(32).toString('hex');
  const bk = briefkastenBauen({ daten, bk: briefkastenEinstellungen({ BRIEFKASTEN_HERKUNFT: herkunft, ...mehr }), antwort, jsonKoerper, sperre: { gesperrt: () => false, fehler() {} }, voll: () => false, codeLesen: async k => k === kennung ? { art: 'akte', status: 'offen', kh: sha(k) } : null });
  const s = { aus: false, sperre: null, log, daten }, server = http.createServer(async (req, res) => { if (s.aus) return req.socket.destroy(); const url = new URL(req.url, 'http://x').pathname; log.push(`${req.method} ${url}`); if (s.sperre?.(req.method, url)) return antwort(res, 500, { fehler: 'server' }, { 'access-control-allow-origin': herkunft }); try { await bk.bearbeiten(req, res, 'probe', url); } catch (e) { if (!res.headersSent) antwort(res, 500, { fehler: 'server' }); console.log('🔴 Briefkasten', e.message); } });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); s.adresse = `http://127.0.0.1:${server.address().port}`;
  s.bytes = () => { const l = []; const geh = d => { for (const x of fs.readdirSync(d, { withFileTypes: true })) x.isDirectory() ? geh(path.join(d, x.name)) : l.push(fs.readFileSync(path.join(d, x.name))); }; geh(daten); return Buffer.concat(l).toString('latin1'); };
  s.verfallen = () => { const g = path.join(daten, 'briefkasten'); for (const f of fs.readdirSync(g)) for (const t of (() => { try { return fs.readdirSync(path.join(g, f, 'teile')); } catch { return []; } })()) fs.rmSync(path.join(g, f, 'teile', t)); };   /* der Inhalt ist abgelaufen, das Fach steht noch */
  s.zu = () => { server.closeAllConnections?.(); server.close(); fs.rmSync(daten, { recursive: true, force: true }); }; return s;
}
