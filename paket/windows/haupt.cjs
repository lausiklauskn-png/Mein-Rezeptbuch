// Windows-Hülle (Electron) · zeigt den Web-Ordner „www“ aus dem Paket in einem Fenster. Mehr nicht.
// Die App selbst ist dieselbe wie im Browser und in der APK; hier steht nur, was Windows braucht.
//  - Die Seiten kommen über eine eigene Adresse (app://paket/…), nicht über file://. Diese Adresse ist die Herkunft, an der
//    die Daten der App hängen (IndexedDB). ⚠ SCHEMA und HOST nie ändern: mit einer anderen Adresse sähe die App ihre Daten nicht mehr.
//  - Die Daten liegen je Ausgabe in einem eigenen Ordner unter %APPDATA% (datenOrdner aus paket-windows.json), damit zwei
//    Ausgaben mit demselben Namen (Mixarium Store und voll) sich nichts teilen.
//  - Die Seite bekommt kein Node, kein Vorlade-Skript, keine Brücke. Fremde Adressen öffnet der Browser des Rechners.
//  - Es gibt keine Selbst-Aktualisierung und keinen Netzverkehr der Hülle. Ins Netz geht nur, was die App selbst auf Knopfdruck holt.
//  - Dateien (Klaus 07.12.2026, Schritt 3.2): ein Download der Seite öffnet „Speichern unter“; danach erfährt die Seite über das Ereignis
//    appdateigespeichert, ob gespeichert oder abgebrochen wurde (sonst meldete sie „gespeichert“ auch nach „Abbrechen“). Eine .json, die
//    mit „Öffnen mit“ kommt (Befehlszeile, auch an ein schon offenes Fenster), liegt einmal unter app://paket/_eingang bereit; das
//    Ereignis appdateieingang sagt der Seite, dass sie da ist. app://paket/_huelle sagt, dass die Hülle beides kann. Weiter keine Brücke.
//  - Tresor-Ordner (Klaus 07.12.2026: „alles an einem Ort“): die Seite fragt app://paket/_tresor/… (stand, waehlen, liste, datei mit GET/PUT/
//    DELETE). Der gewählte Ordner steht in tresor-ordner.json im Datenordner; die Wahl beginnt in Dokumente\Tresor (wird angelegt). Gelesen und
//    geschrieben wird NUR darin (pfad.cjs tresorPfad: keine „..“, keine Verknüpfung nach draußen). Auch das ist keine Brücke: die Seite
//    spricht nur mit ihrer eigenen Adresse, und nur sie kann das (fremde Seiten öffnet der Browser des Rechners).
//    Bons (Klaus 07.12.2026, „Quanto costa?“): liste mit ?endungen=pdf,txt, datei liest auch .pdf/.txt (schreiben und löschen bleiben .json),
//    verschiebe (POST ?von=&nach=) legt einen Bon nach Bons/erledigt – beide Pfade durch tresorPfad, gleiche Endung, Ziel nicht schon da.
//  - Kochuhr (Klaus 22.12.2026): ist die Zeit um, ruft die Seite app://paket/_vorn; das Fenster kommt nach vorn und blinkt in der Taskleiste.
//    backgroundThrottling ist aus, damit der Wecker auch im verkleinerten Fenster pünktlich zählt. Den Ton spielt die Seite selbst.
//    Standby (Klaus 22.12.2026): solange eine Uhr läuft, ruft die Seite app://paket/_wach?art=bildschirm|app|aus – „bildschirm“ hält den Bildschirm
//    an (Schalter im Zahnrad an), „app“ lässt ihn ausgehen, hält aber den PC wach, damit der Wecker klingelt; „aus“ gibt beides frei.
// Nicht gemessen: diese Datei ist geschrieben, aber noch nie unter Windows gelaufen (siehe docs/BAU_APK_WINDOWS.md).
'use strict';
const { app, BrowserWindow, Menu, dialog, powerSaveBlocker, protocol, session, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { aufloesen, kopf, dateiAusArgv, eingangLesen, tresorPfad, tresorListe, tresorSchreiben, tresorVerschieben, tresorEndungen, TRESOR_MAX } = require('./pfad.cjs');

const SCHEMA = 'app', HOST = 'paket', START = `${SCHEMA}://${HOST}/index.html`;
const WWW = path.join(__dirname, 'www');
const EIN = JSON.parse(fs.readFileSync(path.join(__dirname, 'paket-windows.json'), 'utf8'));
/* Was die App vom Rechner erfragen darf – nur von der eigenen Adresse aus. Alles andere wird abgelehnt.
   media = Mikrofon/Kamera (Spracheingabe, sobald es dafür einen Weg gibt) · screen-wake-lock = Bildschirm bleibt beim Kochen an */
const ERLAUBT = new Set(['media', 'persistent-storage', 'screen-wake-lock', 'fullscreen', 'clipboard-read', 'clipboard-sanitized-write', 'notifications']);

const eigen = (adresse) => { try { const u = new URL(adresse); return u.protocol === SCHEMA + ':' && u.host === HOST; } catch { return false; } };
const nachDraussen = (adresse) => { try { const u = new URL(adresse); if (u.protocol === 'https:' || u.protocol === 'mailto:') shell.openExternal(u.href); } catch { /* keine Adresse */ } };

protocol.registerSchemesAsPrivileged([{ scheme: SCHEMA, privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, codeCache: true } }]);
app.setPath('userData', path.join(app.getPath('appData'), EIN.datenOrdner));

let fenster = null, eingang = null;
const anSeite = (ereignis, detail) => { try { if (fenster && !fenster.webContents.isDestroyed()) fenster.webContents.executeJavaScript(`dispatchEvent(new CustomEvent(${JSON.stringify(ereignis)}, { detail: ${JSON.stringify(detail || null)} }))`).catch(() => {}); } catch { /* Fenster weg */ } };
function nimmDatei(argv) { const d = dateiAusArgv(argv); const e = d ? eingangLesen(d) : null; if (e) { eingang = e; anSeite('appdateieingang'); } }
const json = (o) => new Response(JSON.stringify(o), { status: 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const nein = (status, text = '') => new Response(text, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
/* ---------- Tresor-Ordner ---------- */
const tresorMerker = () => path.join(app.getPath('userData'), 'tresor-ordner.json');
function tresorWurzel() { try { const o = JSON.parse(fs.readFileSync(tresorMerker(), 'utf8')).ordner; return o && fs.statSync(o).isDirectory() ? o : ''; } catch { return ''; } }
async function tresorAnfrage(anfrage, u) {
  const art = u.pathname.slice('/_tresor/'.length), m = anfrage.method;
  if (art === 'stand' && m === 'GET') { const w = tresorWurzel(); return json({ gewaehlt: !!w, ort: w ? path.basename(w) : '' }); }
  if (art === 'waehlen' && m === 'GET') {
    const vorgabe = path.join(app.getPath('documents'), 'Tresor'); try { fs.mkdirSync(vorgabe, { recursive: true }); } catch { /* dann eben ohne Vorgabe */ }
    const r = await dialog.showOpenDialog(fenster, { title: 'Tresor', defaultPath: tresorWurzel() || vorgabe, properties: ['openDirectory', 'createDirectory', 'promptToCreate'] });
    if (r.canceled || !r.filePaths || !r.filePaths[0]) return json({});
    const o = r.filePaths[0]; try { fs.mkdirSync(o, { recursive: true }); fs.writeFileSync(tresorMerker(), JSON.stringify({ ordner: o })); } catch (f) { return nein(500, String(f.message || f)); }
    return json({ ort: path.basename(o) });
  }
  const w = tresorWurzel(); if (!w) return nein(409, 'kein Ordner gewählt');
  if (art === 'verschiebe' && m === 'POST') {   /* Bons → Bons/erledigt (Klaus 07.12.2026, „Quanto costa?“) */
    const von = tresorPfad(w, u.searchParams.get('von')), nach = tresorPfad(w, u.searchParams.get('nach'));
    const grund = von && nach ? tresorVerschieben(von, nach) : 'Pfad abgelehnt';
    return grund ? nein(grund === 'nicht da' ? 404 : 400, grund) : json({ ok: true });
  }
  const ziel = tresorPfad(w, u.searchParams.get('pfad'));
  if (!ziel) return nein(400, 'Pfad abgelehnt');
  if (art === 'liste' && m === 'GET') return json({ dateien: tresorListe(ziel, tresorEndungen(u.searchParams.get('endungen'))) });
  if (art !== 'datei') return nein(404);
  /* lesen: .json, und die Bons als .pdf/.txt; schreiben und löschen weiter NUR .json */
  const lesbar = /\.(json|pdf|txt)$/i.test(ziel);
  if (!lesbar || (m !== 'GET' && !/\.json$/i.test(ziel))) return nein(400, 'nur .json');
  if (m === 'GET') { try { const st = fs.statSync(ziel); if (!st.isFile() || st.size > TRESOR_MAX) return nein(413); const typ = /\.pdf$/i.test(ziel) ? 'application/pdf' : /\.txt$/i.test(ziel) ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8'; return new Response(fs.readFileSync(ziel), { status: 200, headers: { 'content-type': typ, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } }); } catch { return nein(404); } }
  if (m === 'PUT') { try { const text = await anfrage.text(); if (Buffer.byteLength(text) > TRESOR_MAX) return nein(413); tresorSchreiben(ziel, text); return json({ ok: true }); } catch (f) { return nein(500, String(f.message || f)); } }
  if (m === 'DELETE') { try { fs.unlinkSync(ziel); return json({ geloescht: true }); } catch { return nein(404); } }
  return nein(405);
}
/* Kochuhr (Klaus 22.12.2026): ist die Zeit um, holt die Seite das Fenster nach vorn (app://paket/_vorn). Keine Brücke: nur diese eine Adresse. */
let wachSperre = null, wachArt = 'aus';
function wach(art) {
  art = art === 'bildschirm' || art === 'app' ? art : 'aus'; if (art === wachArt) return wachArt;
  if (wachSperre !== null && powerSaveBlocker.isStarted(wachSperre)) powerSaveBlocker.stop(wachSperre);
  wachSperre = art === 'aus' ? null : powerSaveBlocker.start(art === 'bildschirm' ? 'prevent-display-sleep' : 'prevent-app-suspension');
  return (wachArt = art);
}
function vorn() {
  if (!fenster) return;
  if (fenster.isMinimized()) fenster.restore();
  fenster.show(); fenster.setAlwaysOnTop(true); fenster.focus(); fenster.flashFrame(true);
  fenster.once('focus', () => fenster && fenster.flashFrame(false));
  setTimeout(() => { if (fenster) fenster.setAlwaysOnTop(false); }, 1500);
}
function oeffnen() {
  fenster = new BrowserWindow({
    width: 1200, height: 820, minWidth: 360, minHeight: 520, title: EIN.titel, backgroundColor: EIN.grund || '#2a1a10', autoHideMenuBar: true,
    icon: fs.existsSync(path.join(__dirname, 'zeichen', 'icon.png')) ? path.join(__dirname, 'zeichen', 'icon.png') : undefined,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true, spellcheck: false, devTools: process.argv.includes('--werkzeuge'), backgroundThrottling: false /* Kochuhr: der Wecker zählt auch im verkleinerten Fenster */ },
  });
  const wc = fenster.webContents;
  fenster.on('page-title-updated', (ev) => ev.preventDefault());                       // der Fenstertitel ist der Name der Ausgabe, nicht der Seitentitel
  wc.setWindowOpenHandler(({ url }) => { nachDraussen(url); return { action: 'deny' }; });   // kein zweites Fenster; https und mailto öffnet der Rechner
  wc.on('will-navigate', (ev, url) => { if (!eigen(url)) { ev.preventDefault(); nachDraussen(url); } });
  wc.on('will-attach-webview', (ev) => ev.preventDefault());
  if (process.argv.includes('--werkzeuge')) wc.openDevTools({ mode: 'detach' });
  fenster.on('closed', () => { fenster = null; });
  fenster.loadURL(START);
}

if (!app.requestSingleInstanceLock()) app.quit();   // zwei Fenster auf demselben Datenordner sperren sich gegenseitig aus
else {
  app.on('second-instance', (ev, argv) => { if (fenster) { if (fenster.isMinimized()) fenster.restore(); fenster.focus(); } nimmDatei(argv); });
  nimmDatei(process.argv);
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    protocol.handle(SCHEMA, async (anfrage) => {
      let u; try { u = new URL(anfrage.url); } catch { return new Response('', { status: 400 }); }
      if (u.host !== HOST) return new Response('', { status: 404 });
      if (u.pathname.startsWith('/_tresor/')) return tresorAnfrage(anfrage, u);
      if (u.pathname === '/_vorn') { vorn(); return json({ vorn: true }); }
      if (u.pathname === '/_wach') return json({ wach: wach(u.searchParams.get('art')) });
      if (anfrage.method !== 'GET' && anfrage.method !== 'HEAD') return new Response('', { status: 405 });
      if (u.pathname === '/_huelle') return json({ dateien: 1, tresor: 1, vorn: 1, wach: 1 });
      if (u.pathname === '/_eingang') { const e = eingang; eingang = null; return e ? json(e) : new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } }); }
      const z = aufloesen(WWW, u.pathname);
      if (!z.datei) return new Response('Nicht im Paket: ' + u.pathname, { status: z.status, headers: { 'content-type': 'text/plain; charset=utf-8' } });
      try { return new Response(anfrage.method === 'HEAD' ? null : await fs.promises.readFile(z.datei), { status: 200, headers: kopf(z.datei) }); }
      catch { return new Response('', { status: 404 }); }
    });
    const s = session.defaultSession;
    s.setPermissionRequestHandler((wc, erlaubnis, antwort, einzel) => antwort(eigen((einzel && einzel.requestingUrl) || (wc && wc.getURL()) || '') && ERLAUBT.has(erlaubnis)));
    s.setPermissionCheckHandler((wc, erlaubnis, herkunft) => eigen(herkunft || '') && ERLAUBT.has(erlaubnis));
    s.on('will-download', (ev, item, wc) => {
      if (!wc || !eigen(wc.getURL())) return;
      const name = item.getFilename();
      item.setSaveDialogOptions({ defaultPath: path.join(app.getPath('documents'), name) });
      item.once('done', (e, zustand) => anSeite('appdateigespeichert', zustand === 'completed' ? { name, art: 'gespeichert', ort: item.getSavePath() } : { name, art: zustand === 'cancelled' ? 'abgebrochen' : 'fehler', text: zustand }));
    });
    oeffnen();
  });
}
