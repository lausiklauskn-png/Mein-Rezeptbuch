// Dateien aus der App hinaus und hinein (Klaus 07.12.2026, Schritt 3.2). In der APK meldete „Sicherung gespeichert“, obwohl nichts
// gespeichert war: die WebView kennt keinen Download über <a download>, und navigator.share gibt es dort nicht.
//   Browser: ein Download wie bisher (der Browser legt ihn ab), Teilen über navigator.share.
//   Windows-Hülle (paket/windows/haupt.cjs, Adresse app://paket/): auch ein Download, aber Windows fragt mit „Speichern unter“,
//     und die Hülle meldet danach über das Ereignis `appdateigespeichert`, was geschah. Eine Datei aus „Öffnen mit“ liegt unter
//     /_eingang. Ob die Hülle das kann, sagt /_huelle (eine ältere Hülle antwortet dort 404 – dann gilt der Browser-Weg).
//   Android-Hülle: das Plugin `AppDatei` (paket/android/AppDateiPlugin.java.vorlage, eingesetzt von nachbessern.mjs):
//     speichern  Androids eigener Speichern-Dialog (der Nutzer wählt Ort und Namen), zurück der Name, unter dem es liegt
//     teilen     das Teilen-Menü von Android (WhatsApp, Mail, Drive …) mit der Datei
//     teileText  dasselbe Menü mit Text oder einem Link (ACTION_SEND text/plain, Paket H 08.12.2026)
//     eingang    eine Datei, die mit „Öffnen mit“ oder „Teilen“ an die App ging (einmal abholen; das Fenster-Ereignis
//                `appdateieingang` meldet, dass eine neue da ist)
// Jede Antwort sagt, was WIRKLICH geschah – daraus macht die App ihre Meldung. Eine ältere APK ohne das Plugin lehnt ab; dann gilt
// „nicht möglich“, nie „gespeichert“.
export const dateiBruecke = (w = globalThis) => { try { const c = w.Capacitor; return c?.isNativePlatform?.() && typeof c.nativePromise === 'function' ? (m, o) => c.nativePromise('AppDatei', m, o) : null; } catch { return null; } };

/** Inhalt (Text, Blob oder Uint8Array) als base64, für die Brücke. */
export async function alsBase64(inhalt) {
  const b = typeof inhalt === 'string' ? new TextEncoder().encode(inhalt) : inhalt instanceof Uint8Array ? inhalt : new Uint8Array(await inhalt.arrayBuffer());
  let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return btoa(s);
}

export const istHuelle = (w = globalThis) => { try { return w.location?.protocol === 'app:' && w.location?.host === 'paket'; } catch { return false; } };
let _huelle = null;
/** Kann die Windows-Hülle Dateien melden? Einmal gefragt, danach gemerkt. */
export function huelleKann(w = globalThis) {
  if (!istHuelle(w)) return Promise.resolve(false);
  return (_huelle ||= w.fetch('/_huelle', { cache: 'no-store' }).then((r) => r.ok).catch(() => false));
}
export const _huelleVergessen = () => { _huelle = null; };   // nur für Proben

/** Download in der Hülle: wartet, bis die Hülle sagt, ob gespeichert wurde. */
function huelleDownload(name, inhalt, typ, w) {
  return new Promise((fertig) => {
    const hoer = (e) => { w.removeEventListener('appdateigespeichert', hoer); const d = e.detail || {}; fertig(d.art === 'gespeichert' ? { art: 'gespeichert', ort: String(d.ort || name) } : d.art === 'abgebrochen' ? { art: 'abgebrochen' } : { art: 'fehler', text: String(d.text || '') }); };
    w.addEventListener('appdateigespeichert', hoer);
    try { browserDownload(name, inhalt, typ, w); } catch (f) { w.removeEventListener('appdateigespeichert', hoer); fertig({ art: 'fehler', text: String(f?.message || f) }); }
  });
}

function browserDownload(name, inhalt, typ, w) {
  const d = w.document, a = d.createElement('a'), u = URL.createObjectURL(inhalt instanceof Blob ? inhalt : new Blob([inhalt], { type: typ }));
  a.href = u; a.download = name; d.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
}

/** Speichern. Antwort { art: 'gespeichert', ort } (APK, Nutzer hat gewählt) · { art: 'heruntergeladen' } (Browser) ·
 *  { art: 'abgebrochen' } · { art: 'fehler', text }. */
export async function dateiSpeichern(name, inhalt, typ = 'application/json', w = globalThis) {
  const br = dateiBruecke(w);
  if (!br && await huelleKann(w)) return huelleDownload(name, inhalt, typ, w);
  if (!br) { try { browserDownload(name, inhalt, typ, w); return { art: 'heruntergeladen' }; } catch (f) { return { art: 'fehler', text: String(f?.message || f) }; } }
  try { const r = await br('speichern', { name, typ, b64: await alsBase64(inhalt) }); return r?.ort ? { art: 'gespeichert', ort: r.ort } : { art: 'abgebrochen' }; }
  catch (f) { return { art: 'fehler', text: String(f?.message || f) }; }
}

/** Teilen. Antwort { art: 'geteilt' } (Teilen-Menü war offen; ob danach gesendet wurde, weiß niemand) · { art: 'abgebrochen' } ·
 *  { art: 'nicht-moeglich' } (weder Plugin noch Web-Teilen mit Dateien) · { art: 'fehler', text }. */
export async function dateiTeilen(name, inhalt, typ = 'application/json', titel = name, w = globalThis) {
  const br = dateiBruecke(w);
  if (br) { try { await br('teilen', { name, typ, titel, b64: await alsBase64(inhalt) }); return { art: 'geteilt' }; } catch (f) { return nichtDa(f) ? { art: 'nicht-moeglich' } : { art: 'fehler', text: String(f?.message || f) }; } }
  let datei; try { datei = new w.File([inhalt], name, { type: typ }); } catch { return { art: 'nicht-moeglich' }; }
  if (!w.navigator?.canShare?.({ files: [datei] })) return { art: 'nicht-moeglich' };
  try { await w.navigator.share({ files: [datei], title: titel }); return { art: 'geteilt' }; } catch (f) { return f?.name === 'AbortError' ? { art: 'abgebrochen' } : { art: 'fehler', text: String(f?.message || f) }; }
}

const nichtDa = (f) => /not implemented|nicht vorhanden|UNIMPLEMENTED/i.test(`${f?.code || ''} ${f?.message || f}`);

/** Kann diese Umgebung Text/Links über ein Teilen-Menü geben? APK (Plugin AppDatei) und Browser mit navigator.share: ja.
 *  Die Windows-Hülle (Electron) kennt kein Teilen: dort bleibt „Link kopieren“. */
export const kannTextTeilen = (w = globalThis) => !!dateiBruecke(w) || typeof w.navigator?.share === 'function';

/** Text oder einen Link teilen (Klaus 08.12.2026: „Teilen wird nur in die Zwischenablage kopiert.“ – in der WebView der APK gibt es
 *  kein navigator.share, der alte Weg fiel still auf die Zwischenablage).
 *    APK      Plugin AppDatei „teileText“: Androids Teilen-Menü (ACTION_SEND text/plain, EXTRA_TEXT)
 *    Browser  navigator.share (ein reiner Link als url, sonst als text)
 *    sonst    Zwischenablage – und die Antwort SAGT es, damit die App es ehrlich melden kann
 *  Antwort { art: 'geteilt' } · { art: 'abgebrochen' } · { art: 'kopiert', alt } (alt = true: eine ältere APK ohne teileText) ·
 *  { art: 'fehler', text }. */
export async function teileText(text, titel = '', w = globalThis) {
  const t = String(text ?? ''), br = dateiBruecke(w); let alt = false;
  if (br) {
    try { await br('teileText', { text: t, titel: String(titel || '') }); return { art: 'geteilt' }; }
    catch (f) { if (!nichtDa(f)) return { art: 'fehler', text: String(f?.message || f) }; alt = true; }
  } else if (typeof w.navigator?.share === 'function') {
    try { await w.navigator.share(/^https?:\/\/\S+$/.test(t) ? { title: String(titel || ''), url: t } : { title: String(titel || ''), text: t }); return { art: 'geteilt' }; }
    catch (f) { if (f?.name === 'AbortError') return { art: 'abgebrochen' }; /* nicht erlaubt o. ä.: weiter mit der Zwischenablage */ }
  }
  try { if (typeof w.navigator?.clipboard?.writeText !== 'function') throw new Error('keine Zwischenablage'); await w.navigator.clipboard.writeText(t); return { art: 'kopiert', alt }; }
  catch (f) { return { art: 'fehler', text: String(f?.message || f) }; }
}

/** Eine an die APK oder die Windows-Hülle gegebene Datei abholen: { name, text } (APK: dazu typ) oder { name, typ, bytes } (PDF, nur APK)
 *  oder null. Im Browser immer null. */
export async function dateiEingangHolen(w = globalThis) {
  const br = dateiBruecke(w);
  if (!br) {
    if (!(await huelleKann(w))) return null;
    try { const r = await w.fetch('/_eingang', { cache: 'no-store' }); if (r.status !== 200) return null; const j = await r.json(); return typeof j?.text === 'string' ? { name: String(j.name || ''), text: j.text } : null; } catch { return null; }
  }
  try {
    const r = await br('eingang', {}); if (!r) return null;
    /* ein PDF (Kassenbon vom Scanner, „Quanto costa?“) kommt als b64: { name, typ: 'application/pdf', bytes } – Text bleibt { name, text } */
    if (typeof r.b64 === 'string') { const s = atob(r.b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return { name: String(r.name || ''), typ: String(r.typ || 'application/pdf'), bytes: u }; }
    return typeof r.text === 'string' ? { name: String(r.name || ''), text: r.text, ...(r.typ ? { typ: String(r.typ) } : {}) } : null;
  } catch { return null; }
}

/** Ruft rueckruf({ name, text }) für jede Datei, die die APK oder die Windows-Hülle bekommt: beim Start und jedes Mal, wenn eine
 *  neue eintrifft. */
export function dateiEingangHoeren(rueckruf, w = globalThis) {
  if (!dateiBruecke(w) && !istHuelle(w)) return;
  const hol = async () => { const e = await dateiEingangHolen(w); if (e) rueckruf(e); };
  w.addEventListener?.('appdateieingang', hol); hol();
}
