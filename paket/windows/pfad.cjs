// Windows-Hülle · Aus einer Adresse der App wird eine Datei im Web-Ordner. Ohne Electron, damit es sich in Node prüfen lässt
// (paket/probe.mjs fährt genau diese Datei). Regeln:
//  - nichts außerhalb des Web-Ordners (kein „..“, kein Rückstrich, kein Doppelpunkt, kein NUL, keine Verknüpfung nach draußen)
//  - „/“ am Ende und ein Ordner führen auf dessen index.html
//  - was fehlt, ist 404 – es gibt KEINEN Rückfall auf die Startseite (sonst läse ein Baustein die Startseite als JSON)
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const ART = {
  '.html': 'text/html; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.wasm': 'application/wasm', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8', '.traineddata': 'application/octet-stream',
};

/** Adresse (nur der Pfad-Teil, z. B. „/neu/index.html“) → { datei } oder { status: 400 | 403 | 404 }. */
function aufloesen(wwwOrdner, urlPfad) {
  let p;
  try { p = decodeURIComponent(String(urlPfad || '/')); } catch { return { status: 400 }; }
  if (p.includes('\0') || p.includes('\\') || p.includes(':')) return { status: 400 };   // „:“ wäre unter Windows ein Laufwerk oder ein Nebenstrom
  if (!p.startsWith('/')) p = '/' + p;
  if (p.split('/').includes('..')) return { status: 403 };
  const wurzel = path.resolve(wwwOrdner);
  let datei = path.resolve(wurzel, '.' + p);
  if (datei !== wurzel && !datei.startsWith(wurzel + path.sep)) return { status: 403 };
  let st;
  try { st = fs.statSync(datei); } catch { return { status: 404 }; }
  if (st.isDirectory()) { datei = path.join(datei, 'index.html'); try { st = fs.statSync(datei); } catch { return { status: 404 }; } }
  if (!st.isFile()) return { status: 404 };
  let echt, echteWurzel;
  try { echt = fs.realpathSync(datei); echteWurzel = fs.realpathSync(wurzel); } catch { return { status: 404 }; }
  if (echt !== echteWurzel && !echt.startsWith(echteWurzel + path.sep)) return { status: 403 };   // Verknüpfung nach draußen
  return { datei };
}

/** Kopfzeilen für eine Datei: die Art nach der Endung, nie geraten. */
function kopf(datei) {
  return { 'content-type': ART[path.extname(datei).toLowerCase()] || 'application/octet-stream', 'x-content-type-options': 'nosniff', 'cache-control': 'no-cache' };
}

/** „Öffnen mit“ (Klaus 07.12.2026): Windows hängt den Pfad der Datei an die Befehlszeile. Gesucht wird das letzte Argument, das
 *  eine vorhandene .json-Datei ist; Schalter („--…“) und die App selbst zählen nicht. Ohne Treffer: ''. */
function dateiAusArgv(argv, istDatei = (d) => { try { return fs.statSync(d).isFile(); } catch { return false; } }) {
  const l = (argv || []).slice(1).filter((a) => typeof a === 'string' && !a.startsWith('-') && /\.json$/i.test(a));
  for (let i = l.length - 1; i >= 0; i--) if (istDatei(l[i])) return path.resolve(l[i]);
  return '';
}

/** Die Antwort auf app://paket/_eingang: die wartende Datei einmal als JSON, sonst 204. Höchstens 50 MB. */
const EINGANG_MAX = 50 * 1024 * 1024;
function eingangLesen(datei) {
  try { const st = fs.statSync(datei); if (!st.isFile() || st.size > EINGANG_MAX) return null; return { name: path.basename(datei), text: fs.readFileSync(datei, 'utf8') }; } catch { return null; }
}

/** Tresor-Ordner (Klaus 07.12.2026): ein Pfad, den die Seite nennt („Mein Rezeptbuch/Sicherungen/x.json“), als Datei IM gewählten Ordner.
 *  Nur einfache Teile: kein „..“, kein „.“ am Anfang eines Teils, kein Rückstrich, kein Doppelpunkt, kein NUL, keine Verknüpfung nach draußen.
 *  Zurück der volle Pfad oder '' (abgelehnt). Der Ordner selbst muss nicht existieren (beim Schreiben wird er angelegt). */
function tresorPfad(wurzel, rel) {
  const r = String(rel || '');
  if (!wurzel || !r || r.length > 400 || /[\\:\0*?"<>|]/.test(r) || r.startsWith('/')) return '';
  const teile = r.split('/');
  if (teile.some((t) => !t || t === '.' || t === '..' || t.startsWith('.') || /[. ]$/.test(t))) return '';
  const w = path.resolve(wurzel), ziel = path.resolve(w, ...teile);
  if (!ziel.startsWith(w + path.sep)) return '';
  /* eine Verknüpfung auf dem Weg darf nicht hinausführen: der längste vorhandene Teil wird echt aufgelöst */
  let da = ziel; while (da !== w && !fs.existsSync(da)) da = path.dirname(da);
  try { const echt = fs.realpathSync(da), echteW = fs.realpathSync(w); if (echt !== echteW && !echt.startsWith(echteW + path.sep)) return ''; } catch { return ''; }
  return ziel;
}

/** Endungen, die im Tresor überhaupt vorkommen dürfen: .json (Sicherungen, Rezepte), .pdf und .txt (Bons, Klaus 07.12.2026). */
const TRESOR_ENDUNGEN = ['json', 'pdf', 'txt'];
/** Aus „pdf,txt“ die erlaubten Endungen; Vorgabe nur json. Unbekanntes fällt weg. */
function tresorEndungen(t) { const l = String(t || 'json').toLowerCase().split(',').map((x) => x.trim()).filter((x) => TRESOR_ENDUNGEN.includes(x)); return l.length ? l : ['json']; }
const endungVon = (datei) => path.extname(String(datei)).slice(1).toLowerCase();

/** Dateien eines Ordners im Tresor: [{ name, groesse, datum }], Vorgabe nur .json (endungen: ['pdf','txt'] für Bons); fehlt der Ordner: []. */
function tresorListe(ordner, endungen = ['json']) {
  try { return fs.readdirSync(ordner, { withFileTypes: true }).filter((e) => e.isFile() && endungen.includes(endungVon(e.name)) && !e.name.startsWith('.')).map((e) => { const st = fs.statSync(path.join(ordner, e.name)); return { name: e.name, groesse: st.size, datum: st.mtimeMs }; }); } catch { return []; }
}

/** Schreibt erst in eine Nebendatei und benennt dann um: eine halb geschriebene Sicherung bleibt nie unter dem richtigen Namen liegen. */
function tresorSchreiben(datei, text) {
  fs.mkdirSync(path.dirname(datei), { recursive: true });
  const neben = datei + '.schreibt-' + process.pid;
  fs.writeFileSync(neben, text, 'utf8'); fs.renameSync(neben, datei);
}

/** Größte Sicherung im Tresor-Ordner (mit Bildern können es viele MB sein). */
const TRESOR_MAX = 200 * 1024 * 1024;

/** Verschieben im Tresor (Bons → Bons/erledigt): beide Pfade schon geprüft (tresorPfad), gleiche Endung aus .pdf/.txt/.json, das Ziel darf
 *  nicht schon da sein. Der Zielordner wird angelegt. Zurück '' (gut) oder der Grund. */
function tresorVerschieben(von, nach) {
  if (!von || !nach) return 'Pfad abgelehnt';
  if (!TRESOR_ENDUNGEN.includes(endungVon(von)) || endungVon(von) !== endungVon(nach)) return 'Endung abgelehnt';
  try { if (!fs.statSync(von).isFile()) return 'keine Datei'; } catch { return 'nicht da'; }
  if (fs.existsSync(nach)) return 'Ziel schon da';
  try { fs.mkdirSync(path.dirname(nach), { recursive: true }); fs.renameSync(von, nach); return ''; }
  catch { try { fs.copyFileSync(von, nach, fs.constants.COPYFILE_EXCL); fs.unlinkSync(von); return ''; } catch (f) { return String(f.message || f); } }
}

module.exports = { aufloesen, kopf, ART, dateiAusArgv, eingangLesen, EINGANG_MAX, TRESOR_MAX, TRESOR_ENDUNGEN, tresorEndungen, tresorPfad, tresorListe, tresorSchreiben, tresorVerschieben };
