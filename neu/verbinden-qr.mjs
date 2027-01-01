// Mein Rezeptbuch · Verbinden mit QR-Code (Klaus 01.01.2027: „den leichten Weg mit dem Scan machen … auch bei mein Rezeptbuch und Mixarium“). Eines zeigt, das andere scannt, egal welches; wer schon verbunden ist, gibt.
// Zwei getrennte Wege: eigene Geräte (abgleich.mjs, Sorte `kueche`) und Freunde in der gemeinsamen Bibliothek (regal.mjs, Sorte `buecher`). Ein Bild der einen Sorte öffnet nie ein Treffen der anderen.
//  - ⛔ Im Bild steht nur ein gewürfelter Schlüssel. Übergeben wird erst, nachdem am gebenden Gerät die Zahl vom anderen abgetippt (ein Versuch) und gewählt ist, WAS es bekommt; am nehmenden wird dieselbe Zahl bestätigt.
//    Nichts ist vorgewählt. Sind beide verbunden, aber nicht miteinander, wird nie etwas ersetzt. Treffpunkt, Schlüssel und Prüfzahl: kern/abgleich/verbinden-qr.mjs (aus der Familienakte, nie von Hand ändern).
//  - Die Kamera liest auf dem Gerät, kein Bild wird behalten.
import { Abbruch, bildLesen, bildNeu, bildText, treffen } from '../kern/abgleich/verbinden-qr.mjs';
import { treffpunktRuf } from '../kern/abgleich/briefkasten.mjs';
import { qrSvg } from '../kern/teilen/qr.mjs';
import { fuelle } from '../kern/oberflaeche/sprache.mjs';

/** o: { sorte, kopf(), hallo() → { name, verbunden, buch }, server() (eigener, sonst ''), jedeApp?, wahlen() → [[id, Text]], wahlSatz, geben(id) → Paket, nehmSatz(paket, name), name? (Vorgabe für „Dein Name“), nehmen(paket, name), gegeben(name, id), genommen(name), saetze: { neu(hier, name), verschieden, schon(name), frage(name) }, tippen(), satz(fehler) } */
export function verbindenUi({ L, esc, ic, fenster, fensterZu, beiZu }, o) {
  const APP = 'mein-rezeptbuch'; let s = null, lauf = null, g = null, paket = null, uhr = 0, strom = null, film = 0, da = false;
  const ort = () => (da ? document.querySelector('#fensterort .fenster') : null), kopf = () => `${o.kopf()}`, zuKnopf = `<button class="knopf" type="button" data-a="fenster-zu">${L('Schließen', 'Close')}</button>`;
  const SAETZE = () => ({ vorbei: L('Der QR-Code ist abgelaufen. Bitte einen neuen zeigen.', 'The QR code has expired. Please show a new one.'), benutzt: L('Diesen QR-Code hat schon ein anderes Gerät benutzt. Warst du das nicht selbst, tippe dort auf „Nein“ und zeig einen neuen.', 'Another device has already used this QR code. If that was not you, tap “No” there and show a new one.'), viele: L('Gerade verbinden sich zu viele Geräte. Bitte in ein paar Minuten noch einmal.', 'Too many devices are connecting right now. Please try again in a few minutes.'),
    gesperrt: L('Zu viele Versuche. Bitte in ein paar Minuten noch einmal.', 'Too many attempts. Please try again in a few minutes.'), netz: L('Der Server ist gerade nicht zu erreichen.', 'The server cannot be reached right now.'), weg: L('Dieser Server braucht zuerst ein Update.', 'This server needs an update first.'), sicher: L('Die Verbindung war nicht sicher und wurde abgebrochen.', 'The connection was not secure and was cancelled.'), ende: L('Auf dem anderen Gerät wurde abgebrochen.', 'It was cancelled on the other device.') });
  const grund = (f) => (f instanceof Abbruch && SAETZE()[f.art]) || o.satz(f);

  // ---------- Zeichnen ----------
  const knoepfe = () => `<div class="reihe"><button class="knopf akz" type="button" data-qr="zeigen">${L('QR-Code zeigen', 'Show QR code')}</button><button class="knopf akz" type="button" data-qr="scannen">${L('QR-Code scannen', 'Scan QR code')}</button></div>`;
  const nein = (t = L('Nein', 'No')) => `<button class="knopf" type="button" data-qr="nein">${t}</button>`, satzP = (t, rolle = 'status') => `<p class="ftext${rolle === 'alert' ? ' abg-fehler' : ''}" role="${rolle}" data-qr-satz>${esc(t)}</p>`, zahlP = () => `<p class="abg-zahl" data-qr-zahl>${esc(s.zahl)}</p>`;
  const HTML = {
    wahl: () => `<p class="ftext">${L('Öffne dieses Fenster auch am anderen Gerät. Eines zeigt, das andere scannt, egal welches.', 'Open this window on the other device too. One shows, the other scans, it does not matter which.')}</p>${knoepfe()}<div class="reihe" style="margin-top:10px">${o.tippen ? `<button class="chip" type="button" data-qr="tippen">${L('Ohne Kamera', 'Without a camera')}</button>` : ''}${zuKnopf}</div>`,
    zeigen: () => `<div class="qr-bild" data-qr-bild>${qrSvg(s.bild, { rand: 3, groesse: 300, stufe: 'M', titel: L('QR-Code zum Verbinden', 'QR code for connecting') })}</div><p class="ftext" data-qr-rest></p><div class="reihe">${zuKnopf}</div>`,
    abgelaufen: () => `${satzP(SAETZE().vorbei)}${knoepfe()}`,
    scannen: () => `<video class="qr-film" muted playsinline></video><p class="ftext" role="status" data-qr-hinweis>${L('Halte die Kamera auf den QR-Code am anderen Gerät.', 'Point the camera at the QR code on the other device.')}</p><div class="reihe"><label class="knopf qr-foto">${L('Foto machen', 'Take a photo')}<input type="file" accept="image/*" capture="environment" hidden data-qr-foto></label>${zuKnopf}</div>`,
    server: () => `<p class="ftext">${esc(fuelle(L('Dieser QR-Code benutzt einen eigenen Server: {0}. Damit verbinden?', 'This QR code uses its own server: {0}. Connect with it?'), s.server))}</p><div class="reihe"><button class="knopf akz" type="button" data-qr="server-ja">${L('Ja', 'Yes')}</button>${nein()}</div>`,
    trifft: () => satzP(L('Die Geräte finden sich …', 'The devices are finding each other …')),
    zahl: () => `<form class="felder" data-qr-form="zahl"><label>${esc(fuelle(L('„{0}“ möchte sich verbinden. Welche Zahl steht dort?', '“{0}” wants to connect. Which number is shown there?'), s.name))}<input class="feld abg-zahlfeld" name="z" inputmode="numeric" maxlength="4" autocomplete="off" aria-describedby="qr-fehlt"></label><p class="ftext" id="qr-fehlt" role="status" data-qr-fehlt></p><div class="reihe"><button class="knopf akz" type="submit">${L('Weiter', 'Next')}</button>${nein(L('Dort steht keine', 'There is none'))}</div></form>`,
    geben: () => `<p class="ftext">${esc(o.saetze.frage(s.name))}</p><div class="reihe">${o.wahlen().map(([id, t], i) => `<button class="knopf ${i ? '' : 'akz'}" type="button" data-qr="geben" data-wahl="${id}">${esc(t)}</button>`).join('')}${nein()}</div>${o.wahlSatz ? `<p class="ftext" style="margin-top:10px">${esc(o.wahlSatz())}</p>` : ''}`,
    wartet: () => zahlP() + satzP(s.satz),
    nehmen: () => `<form class="felder" data-qr-form="ja"><p class="ftext">${esc(o.nehmSatz(paket, s.name))}</p>${o.name ? `<label>${L('Dein Name', 'Your name')}<input class="feld" name="n" maxlength="40" value="${esc(o.name())}" autocomplete="off" required></label>` : ''}<p class="ftext"><b>${esc(fuelle(L('Wurde eben am „{0}“ diese Zahl eingetippt?', 'Was this number just entered on “{0}”?'), s.name))}</b></p>${zahlP()}<p class="ftext">${L('Wenn nicht, tippe auf „Nein“: dann hat ein fremdes Gerät den QR-Code gelesen.', 'If not, tap “No”: then another device has read the QR code.')}</p>${paket.server ? `<p class="ftext">${esc(paket.server)}</p>` : ''}<div class="reihe"><button class="knopf akz" type="submit">${L('Ja, verbinden', 'Yes, connect')}</button>${nein()}</div></form>`,
    arbeitet: () => satzP(s.satz), fertig: () => `<p class="ftext" role="status" data-qr-satz>✓ ${esc(s.satz)}</p><div class="reihe"><button class="knopf akz" type="button" data-qr="gut">${L('Fertig', 'Done')}</button></div>`,
    erst: () => `${satzP(s.satz)}<div class="reihe"><button class="knopf akz" type="button" data-qr="zurueck">${L('Zurück', 'Back')}</button></div>`, fehler: () => satzP(s.satz, 'alert') + knoepfe(),
  };
  function zu(neu) { s = neu; const f = ort(); if (!f) return; kameraAus(); clearInterval(uhr); f.dataset.qrSchritt = s.art; f.innerHTML = `${kopf()}<div data-qr-fenster>${HTML[s.art]()}</div>`;
    if (s.art === 'zeigen') { const rest = () => { const p = f.querySelector('[data-qr-rest]'), r = Math.max(0, Math.round((s.bis - Date.now()) / 1000)); if (p) p.textContent = fuelle(L('Am anderen Gerät „QR-Code scannen“ tippen. Gilt noch {0} Minuten.', 'Tap “Scan QR code” on the other device. Valid for {0} more minutes.'), `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}`); }; rest(); uhr = setInterval(rest, 1000); }
    if (s.art === 'scannen') void kamera(); f.querySelector('[name=z], [name=n]')?.focus({ preventScroll: true }); }

  // ---------- Ablauf ----------
  const schluss = () => { lauf?.abort(); lauf = null; void g?.ende(); g = null; paket = null; }, loslassen = () => { lauf = null; g = null; paket = null; };   /* der Treffpunkt endet beim anderen Gerät, sonst fehlte ihm die letzte Nachricht */
  const fehler = (f) => { schluss(); if (f?.art !== 'selbst') zu({ art: 'fehler', satz: grund(f) }); };
  const absagen = (x, dann) => { void g?.sagen(x).catch(() => {}); loslassen(); zu(dann); };
  async function los(bild, zeigt) {
    schluss(); const ab = new AbortController(); lauf = ab; const meins = () => lauf === ab; zu({ art: 'trifft' });
    try {
      const h = await o.hallo(), ich = { name: h.name, app: APP, verbunden: !!h.buch, buch: h.buch }; if (!meins()) return;
      const x = await treffen(bild, ich, zeigt, treffpunktRuf(bild.server || globalThis.__abgleichServer), { ende: ab.signal, pause: globalThis.__abgleichTakt, gezeigt: (sek) => { if (meins()) zu({ art: 'zeigen', bild: bildText(bild), bis: Date.now() + sek * 1000 }); } }).catch((f) => { if (zeigt && f?.art === 'vorbei' && meins()) { schluss(); zu({ art: 'abgelaufen' }); return null; } throw f; });
      if (!x) return; if (!meins()) { void x.ende(); return; } g = x; const name = x.du.name, ende = (satz, art = 'erst') => { if (x.zuletzt) schluss(); else loslassen(); zu({ art, satz }); };
      if (!o.jedeApp && x.du.app !== APP) return ende(L('Auf dem anderen Gerät ist eine andere App offen.', 'A different app is open on the other device.'));
      if (x.rolle === 'verschieden') return ende(o.saetze.verschieden()); if (x.rolle === 'beide-neu') return ende(o.saetze.neu(zeigt, name)); if (x.rolle === 'schon') return ende(o.saetze.schon(name), 'fertig');
      if (x.rolle === 'geben') return zu({ art: 'zahl', name });
      zu({ art: 'wartet', name, zahl: x.zahl, satz: fuelle(L('Diese Zahl jetzt am „{0}“ eintippen.', 'Now enter this number on “{0}”.'), name) }); const p = await x.hoeren(); if (!meins()) return;
      if (p.nein) { schluss(); return zu({ art: 'fehler', satz: fuelle(L('Am „{0}“ wurde abgelehnt. Es ist nichts verbunden.', 'It was declined on “{0}”. Nothing is connected.'), name) }); } if (p.v !== 1) throw Object.assign(new Error('fassung'), { art: 'fassung' }); paket = p; zu({ art: 'nehmen', name, zahl: x.zahl });
    } catch (f) { if (meins()) fehler(f); }
  }
  function zahl(z) { if (!g || s.art !== 'zahl') return; if (z !== g.zahl) return absagen({ v: 1, nein: true }, { art: 'fehler', satz: L('Die Zahl stimmt nicht. Zur Sicherheit wurde nichts verbunden. Zeig einen neuen QR-Code.', 'The number is not right. To be safe, nothing was connected. Show a new QR code.') }); zu({ art: 'geben', name: g.du.name }); }
  async function geben(id) {
    if (!g || s.art !== 'geben' || !o.wahlen().some(([w]) => w === id)) return; const x = g, ab = lauf, name = x.du.name; zu({ art: 'arbeitet', satz: L('Einen Moment …', 'One moment …') });
    try { const p = await o.geben(id); if (lauf !== ab) return; await x.sagen({ ...p, v: 1 }); if (lauf !== ab) return; zu({ art: 'wartet', name, zahl: x.zahl, satz: fuelle(L('Jetzt am „{0}“ bestätigen.', 'Now confirm on “{0}”.'), name) }); const r = await x.hoeren(); if (lauf !== ab) return; schluss();
      if (!r.ok) return zu({ art: 'fehler', satz: fuelle(L('„{0}“ hat nicht verbunden.', '“{0}” did not connect.'), name) }); zu({ art: 'fertig', satz: fuelle(L('„{0}“ ist verbunden.', '“{0}” is connected.'), name) }); o.gegeben?.();
    } catch (f) { if (lauf === ab) fehler(f); }
  }
  async function nehmen(wer) {
    if (!g || !paket || s.art !== 'nehmen') return; const x = g, p = paket, ab = lauf, name = x.du.name; zu({ art: 'arbeitet', satz: L('Wird verbunden …', 'Connecting …') });
    try { await o.nehmen(p, wer); await x.sagen({ ok: true }).catch(() => {}); if (lauf === ab) { loslassen(); zu({ art: 'fertig', satz: fuelle(L('Verbunden mit „{0}“.', 'Connected to “{0}”.'), name) }); } o.genommen?.(); }
    catch (f) { await x.sagen({ ok: false }).catch(() => {}); if (lauf === ab) fehler(f); }
  }

  // ---------- Kamera ----------
  let leser = null; const jsQr = () => (globalThis.jsQR ? Promise.resolve(globalThis.jsQR) : (leser ||= new Promise((ja, weg) => { const x = document.createElement('script'); x.src = new URL('../kern/teilen/jsqr/jsQR.js', import.meta.url).href; x.onload = () => (globalThis.jsQR ? ja(globalThis.jsQR) : weg(new Error('Leser fehlt'))); x.onerror = () => { leser = null; weg(new Error('Leser fehlt')); }; document.head.append(x); })));
  async function lies(q, b, h) { const k = Math.min(1, 1200 / Math.max(b, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(b * k)); c.height = Math.max(1, Math.round(h * k)); const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(q, 0, 0, c.width, c.height); const r = (await jsQr())(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'dontInvert' }); c.width = c.height = 0; return r?.data || ''; }
  const hinweis = (t) => { const p = ort()?.querySelector('[data-qr-hinweis]'); if (p) p.textContent = t; };
  function kameraAus() { film++; strom?.getTracks().forEach((t) => t.stop()); strom = null; }
  async function kamera() {
    kameraAus(); const meiner = film, v = ort()?.querySelector('.qr-film'); if (!v) return; const lebt = () => film === meiner && v.isConnected;
    try { if (!navigator.mediaDevices?.getUserMedia) throw new Error('keine Kamera'); const q = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment', width: { ideal: 1280 } } }); if (!lebt()) { q.getTracks().forEach((t) => t.stop()); return; } strom = q; v.srcObject = q; await v.play();
      while (lebt()) { if (v.videoWidth) { const t = await lies(v, v.videoWidth, v.videoHeight).catch(() => ''); if (!lebt()) return; if (bildLesen(t)) return gelesen(t); if (t) hinweis(L('Das ist ein anderer QR-Code. Gemeint ist der, den die App auf dem anderen Gerät zeigt.', 'That is a different QR code. Use the one the app shows on the other device.')); } await new Promise((r) => setTimeout(r, 250)); }
    } catch { if (!lebt()) return; kameraAus(); v.hidden = true; hinweis(L('Die Kamera geht hier nicht. Mach ein Foto vom QR-Code.', 'The camera does not work here. Take a photo of the QR code.')); }
  }
  async function foto(f) { const vor = s; hinweis(L('Das Foto wird gelesen …', 'Reading the photo …'));
    try { const b = await createImageBitmap(f); let t = await lies(b, b.width, b.height); if (!bildLesen(t) && Math.min(b.width, b.height) > 400) { const q = Math.min(b.width, b.height) * 0.6, m = await createImageBitmap(b, (b.width - q) / 2, (b.height - q) / 2, q, q); t = (await lies(m, m.width, m.height)) || t; } if (s !== vor) return; if (bildLesen(t)) return gelesen(t); hinweis(L('Darauf ist der QR-Code nicht zu erkennen. Bitte näher heran und noch einmal.', 'The QR code cannot be seen in it. Please move closer and try again.')); }
    catch { if (s === vor) hinweis(L('Das Foto ließ sich nicht lesen. Bitte noch einmal.', 'The photo could not be read. Please try again.')); } }
  function gelesen(t) { const b = bildLesen(t); kameraAus(); navigator.vibrate?.(30); if (b.art !== o.sorte) { zu({ art: 'fehler', satz: b.art === 'kueche' ? L('Dieser QR-Code ist für eigene Geräte: Einstellungen › Sichern › „Mit anderen Geräten abgleichen“.', 'This QR code is for your own devices: Settings › Backup › “Sync with other devices”.') : b.art === 'buecher' ? L('Dieser QR-Code gehört zu einer gemeinsamen Bibliothek: Bibliothek › „Vom Server“.', 'This QR code belongs to a shared library: Library › “From the server”.') : L('Dieser QR-Code gehört zu einer anderen App.', 'This QR code belongs to a different app.') }); return; }
    if (b.server) return zu({ art: 'server', server: b.server, b }); void los(b, false); }

  // ---------- Bedienung ----------
  const tun = async (k) => { const was = k.dataset.qr; if (was === 'zeigen') { zu({ art: 'trifft' }); try { await los(bildNeu(o.sorte, await o.server()), true); } catch (f) { fehler(f); } } else if (was === 'scannen') { schluss(); zu({ art: 'scannen' }); } else if (was === 'geben') void geben(k.dataset.wahl); else if (was === 'server-ja') void los(s.b, false); else if (was === 'gut' || was === 'zurueck') o.zurueck(); else if (was === 'tippen') o.tippen();
    else if (was === 'nein') { if (s.art === 'server') zu({ art: 'wahl' }); else absagen(s.art === 'nehmen' ? { ok: false } : { v: 1, nein: true }, { art: 'wahl' }); } };
  const binden = (f) => { f.addEventListener('click', (e) => { const k = e.target.closest('[data-qr]'); if (k) { e.stopPropagation(); void tun(k); } }); f.addEventListener('input', (e) => { if (e.target.name !== 'z') return; e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4); f.querySelector('[data-qr-fehlt]').textContent = ''; });
    f.addEventListener('submit', (e) => { const w = e.target.dataset.qrForm; if (!w) return; e.preventDefault(); e.stopPropagation(); if (w === 'zahl') { const z = e.target.z; if (z.value.length !== 4) { f.querySelector('[data-qr-fehlt]').textContent = L('Die Zahl hat vier Stellen.', 'The number has four digits.'); z.focus(); return; } /* nie stumm gesperrt, und es zählt nicht als Versuch */ zahl(z.value); } else void nehmen(e.target.n?.value.trim() || ''); }); f.addEventListener('change', (e) => { if (!e.target.matches('[data-qr-foto]')) return; const d = e.target.files?.[0]; e.target.value = ''; if (d) void foto(d); }); };
  document.addEventListener('visibilitychange', () => { if (!da || s?.art !== 'scannen') return; if (document.hidden) kameraAus(); else if (!strom) void kamera(); });
  return { auf() { fenster(`${kopf()}`); da = true; beiZu(() => { da = false; kameraAus(); clearInterval(uhr); schluss(); s = null; }); binden(ort()); zu({ art: 'wahl' }); } };
}
