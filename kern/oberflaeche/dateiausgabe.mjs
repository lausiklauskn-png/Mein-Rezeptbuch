// Dateien aus der App hinaus und hinein (Klaus 07.12.2026, Schritt 3.2). In der APK meldete „Sicherung gespeichert“, obwohl nichts
// gespeichert war: die WebView kennt keinen Download über <a download>, und navigator.share gibt es dort nicht.
//   Browser und Windows-Hülle: ein Download wie bisher (der Browser legt ihn ab), Teilen über navigator.share.
//   Android-Hülle: das Plugin `AppDatei` (paket/android/AppDateiPlugin.java.vorlage, eingesetzt von nachbessern.mjs):
//     speichern  Androids eigener Speichern-Dialog (der Nutzer wählt Ort und Namen), zurück der Name, unter dem es liegt
//     teilen     das Teilen-Menü von Android (WhatsApp, Mail, Drive …) mit der Datei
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

function browserDownload(name, inhalt, typ, w) {
  const d = w.document, a = d.createElement('a'), u = URL.createObjectURL(inhalt instanceof Blob ? inhalt : new Blob([inhalt], { type: typ }));
  a.href = u; a.download = name; d.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
}

/** Speichern. Antwort { art: 'gespeichert', ort } (APK, Nutzer hat gewählt) · { art: 'heruntergeladen' } (Browser) ·
 *  { art: 'abgebrochen' } · { art: 'fehler', text }. */
export async function dateiSpeichern(name, inhalt, typ = 'application/json', w = globalThis) {
  const br = dateiBruecke(w);
  if (!br) { try { browserDownload(name, inhalt, typ, w); return { art: 'heruntergeladen' }; } catch (f) { return { art: 'fehler', text: String(f?.message || f) }; } }
  try { const r = await br('speichern', { name, typ, b64: await alsBase64(inhalt) }); return r?.ort ? { art: 'gespeichert', ort: r.ort } : { art: 'abgebrochen' }; }
  catch (f) { return { art: 'fehler', text: String(f?.message || f) }; }
}

/** Teilen. Antwort { art: 'geteilt' } (Teilen-Menü war offen; ob danach gesendet wurde, weiß niemand) · { art: 'abgebrochen' } ·
 *  { art: 'nicht-moeglich' } (weder Plugin noch Web-Teilen mit Dateien) · { art: 'fehler', text }. */
export async function dateiTeilen(name, inhalt, typ = 'application/json', titel = name, w = globalThis) {
  const br = dateiBruecke(w);
  if (br) { try { await br('teilen', { name, typ, titel, b64: await alsBase64(inhalt) }); return { art: 'geteilt' }; } catch (f) { return /not implemented|nicht vorhanden|UNIMPLEMENTED/i.test(String(f?.message || f?.code || f)) ? { art: 'nicht-moeglich' } : { art: 'fehler', text: String(f?.message || f) }; } }
  let datei; try { datei = new w.File([inhalt], name, { type: typ }); } catch { return { art: 'nicht-moeglich' }; }
  if (!w.navigator?.canShare?.({ files: [datei] })) return { art: 'nicht-moeglich' };
  try { await w.navigator.share({ files: [datei], title: titel }); return { art: 'geteilt' }; } catch (f) { return f?.name === 'AbortError' ? { art: 'abgebrochen' } : { art: 'fehler', text: String(f?.message || f) }; }
}

/** Eine an die APK gegebene Datei abholen: { name, text } oder null. Im Browser immer null. */
export async function dateiEingangHolen(w = globalThis) {
  const br = dateiBruecke(w); if (!br) return null;
  try { const r = await br('eingang', {}); return r && typeof r.text === 'string' ? { name: String(r.name || ''), text: r.text } : null; } catch { return null; }
}

/** Ruft rueckruf({ name, text }) für jede Datei, die die APK bekommt: beim Start und jedes Mal, wenn eine neue eintrifft. */
export function dateiEingangHoeren(rueckruf, w = globalThis) {
  if (!dateiBruecke(w)) return;
  const hol = async () => { const e = await dateiEingangHolen(w); if (e) rueckruf(e); };
  w.addEventListener?.('appdateieingang', hol); hol();
}
