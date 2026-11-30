// Mein Rezeptbuch · Spracherkennung fürs Mikrofon: Google (Browser) oder auf dem Gerät (Whisper), mit Stufen und Testfeld (Klaus 30.11.2026).
// Die Rechnungen und das Laden stehen im Kern (oberflaeche/spracherkennung.mjs); hier stehen Gruppe, Testfeld und die Wahl fürs Diktat.
// Entscheidungen: ab Werk Google; „Auf dem Gerät“ erst wählbar, wenn eine Stufe geladen ist; im Testfeld nur gemessene Werte;
// Paschtu von Haus aus Google; Erklärungen hinter dem „i“.
import { STUFEN_FOLGE, STUFEN, stufenName, ladeGroesse, mb, speicherUrteil, urteilText, wegFuer, GOOGLE_VORZUG, probesatz, trefferquote,
  stufeDa, belegt, stufeLaden, stufeLoeschen, erkenne, aufnehmen, geraetErkennung, freigebenImHintergrund, geladeneStufe } from '../kern/oberflaeche/spracherkennung.mjs';
import { SPRECH_SPRACHEN, sprechName, sprachCode, diktatMoeglich, fehlerText } from '../kern/oberflaeche/diktat.mjs';
import { fuelle } from '../kern/oberflaeche/sprache.mjs';

const MODELL = { klein: 'Whisper base', mittel: 'Whisper small', gross: 'Whisper large-v3-turbo' };

/** app: { L, spr, esc, ic, A, E(), sichern, zeichne, melde, frageP, frag, W, art ('kueche'|'bar') } */
export function spracherkennung(app) {
  const { L, spr, esc, ic, A, sichern, zeichne, melde, frageP, frag, W, art = 'kueche' } = app;
  const Ez = () => { const E = app.E(); if (!E.erkennung || typeof E.erkennung !== 'object') E.erkennung = { weg: 'google', stufe: 'mittel', jeSprache: {} }; if (!E.erkennung.jeSprache) E.erkennung.jeSprache = {}; return E.erkennung; };
  const da = { klein: false, mittel: false, gross: false }, platz = {};
  let laedt = null;                                  /* { stufe, anteil } */
  const T = { offen: false, sprache: '', nr: 0, eigen: null, laeuft: '', zeilen: [] };   /* Testfeld */
  const gb = () => { const n = Number(globalThis.navigator && navigator.deviceMemory); return Number.isFinite(n) && n > 0 ? n : null; };
  const irgendeine = () => STUFEN_FOLGE.some((x) => da[x]);
  const iFrag = (t) => frag(t).replace(/>\?<\/summary>/, '>i</summary>').replace('class="frag"', 'class="frag frag-i"');

  /** Stand aus dem Speicher lesen (beim Start und nach Laden/Löschen). */
  async function stand() {
    for (const x of STUFEN_FOLGE) { da[x] = await stufeDa(x); platz[x] = da[x] ? await belegt(x) : 0; }
    const e = Ez(); if (e.weg === 'geraet' && !da[e.stufe]) { const ers = STUFEN_FOLGE.find((x) => da[x]); if (ers) e.stufe = ers; else e.weg = 'google'; }
  }
  const bereit = () => { const e = Ez(); return e.weg === 'geraet' && da[e.stufe]; };

  /** Für den Mikrofon-Knopf: gibt es überhaupt einen Weg? */
  const moeglich = () => diktatMoeglich() || bereit();
  /** Wahl fürs Diktat in Sprache `sprache`: { Erkennung } für „auf dem Gerät“, sonst {} (Google des Browsers). */
  function diktatWahl(sprache) {
    const e = Ez();
    if (wegFuer(sprache, e, da[e.stufe]) !== 'geraet') return {};
    return { Erkennung: geraetErkennung({ stufe: e.stufe, beiArbeit: (an) => { if (an) melde(L('Erkenne auf dem Gerät …', 'Recognising on the device …')); } }) };
  }

  /* ---------- Gruppe in den Einstellungen ---------- */
  function stufeZeile(x) {
    const e = Ez(), u = speicherUrteil(x, gb()), n = stufenName(x, spr()), jetzt = e.weg === 'geraet' && e.stufe === x;
    const marke = x === 'mittel' ? ` <em class="sr-marke">· ${L('empfohlen', 'recommended')}</em>` : u === 'knapp' || u === 'zu-wenig' ? ` <em class="sr-marke warn">· ${u === 'knapp' ? L('knapp', 'tight') : L('zu wenig Speicher', 'too little memory')}</em>` : '';
    const unter = laedt && laedt.stufe === x ? fuelle(L('wird geladen: {0} %', 'loading: {0} %'), Math.round(laedt.anteil * 100))
      : da[x] ? fuelle(L('geladen · belegt {0} MB', 'loaded · uses {0} MB'), mb(platz[x])) : fuelle(L('{0} · Download {1} MB', '{0} · download {1} MB'), MODELL[x], mb(ladeGroesse(x)));
    const knoepfe = laedt && laedt.stufe === x ? '' : da[x]
      ? (jetzt ? `<span class="sr-an">${ic('haken')}${L('in Gebrauch', 'in use')}</span>` : `<button class="knopf klein" data-a="sr-nehmen" data-st="${x}">${L('Nehmen', 'Use')}</button>`) + `<button class="rund rot" data-a="sr-loeschen" data-st="${x}" aria-label="${esc(fuelle(L('{0} löschen', 'Delete {0}'), n))}" title="${esc(fuelle(L('{0} löschen', 'Delete {0}'), n))}">${ic('muell')}</button>`
      : `<button class="knopf klein ${x === 'mittel' ? 'akz' : ''}" data-a="sr-laden" data-st="${x}" ${laedt ? 'disabled' : ''}>${L('Herunterladen', 'Download')}</button>`;
    return `<div class="zeile sr-stufe" data-st="${x}">${ic('mikro')}<span>${esc(n)}${marke}<small>${esc(unter)}</small></span><span class="sr-knoepfe">${knoepfe}</span></div>`;
  }
  function thema(zeile) {
    const e = Ez(), sp = sprachCode(spr()), k = sp.split('-')[0], weg = wegFuer(sp, e, da[e.stufe]);
    const wahl = `<div class="sr-wahl" role="radiogroup" aria-label="${L('Spracherkennung', 'Speech recognition')}">
      <button class="chip" role="radio" aria-checked="${e.weg !== 'geraet'}" data-a="sr-weg" data-weg="google">Google</button>
      <button class="chip" role="radio" aria-checked="${e.weg === 'geraet'}" data-a="sr-weg" data-weg="geraet" ${irgendeine() ? '' : 'disabled'}>${L('Auf dem Gerät', 'On the device')}</button>
      ${irgendeine() ? '' : `<small>${L('„Auf dem Gerät“ wird wählbar, sobald eine Stufe geladen ist.', '“On the device” becomes available once a level is loaded.')}</small>`}</div>`;
    const spZeile = e.weg === 'geraet' ? zeile('sr-sprache', 'welt', fuelle(L('Für {0}', 'For {0}'), sprechName(sp)), weg === 'geraet' ? L('auf dem Gerät', 'on the device') : 'Google' + (GOOGLE_VORZUG.has(k) && !e.jeSprache[k] ? ' · ' + L('Whisper erkennt diese Sprache schwach', 'Whisper recognises this language poorly') : '')) : '';
    const geraet = `<div class="zeile sr-info">${ic('schild')}<span>${L('Dieses Gerät', 'This device')}<small>${esc(urteilText(speicherUrteil(e.stufe, gb()), gb(), spr()))}</small></span></div>`;
    const test = zeile('sr-test', 'mikro', L('Testfeld', 'Test field'), L('Einmal sprechen, alle geladenen Stufen und Google nebeneinander', 'Speak once, all loaded levels and Google side by side'), `aria-expanded="${T.offen}"`);
    const hilfe = L('Welche Erkennung schreibt, was du ins Mikrofon sprichst. Google: Der Ton geht zur Erkennung an Google, das braucht Netz. Auf dem Gerät: Ein Whisper-Modell rechnet in diesem Gerät, ohne Netz. Es wird einmal geladen und bleibt im Speicher dieser App. In den Arbeitsspeicher kommt es nur, wenn du sprichst; ist die App im Hintergrund, wird es freigegeben. Whisper rechnet nach dem Sprechen, das dauert je nach Gerät einige Sekunden. Ruhe geht nicht an das Modell, weil Whisper sonst Sätze erfindet.',
      'Which recognition writes what you say into the microphone. Google: the audio goes to Google for recognition and needs a network. On the device: a Whisper model computes on this device, without a network. It is loaded once and stays in this app’s storage. It only goes into memory while you speak and is released when the app is in the background. Whisper computes after you speak; depending on the device this takes a few seconds. Silence is not sent to the model, because Whisper would otherwise invent sentences.');
    return ['spracherkennung', 'mikro', '#c2562b', L('Spracherkennung', 'Speech recognition'), hilfe,
      wahl + STUFEN_FOLGE.map(stufeZeile).join('') + spZeile + geraet + test + (T.offen ? testfeld() : ''), iFrag];
  }

  /* ---------- Testfeld ---------- */
  const tSprache = () => T.sprache || sprachCode(spr());
  const tSatz = () => (T.eigen != null ? T.eigen : probesatz(tSprache(), T.nr, art));
  function testfeld() {
    const sp = tSprache(), z = (weg, name) => { const r = T.zeilen.find((x) => x.weg === weg) || {};
      const q = r.text != null && r.quote != null ? Math.round(r.quote * 100) + ' %' : '—';
      return `<tr data-weg="${weg}"><th scope="row">${esc(name)}</th><td class="sr-text" dir="auto">${r.text != null ? esc(r.text || '—') : `<span class="sr-leer">${esc(r.hinweis || (weg === 'google' ? (diktatMoeglich() ? L('noch nicht gesprochen', 'not spoken yet') : L('gibt es hier nicht', 'not available here')) : L('noch nicht gesprochen', 'not spoken yet')))}</span>`}</td>
        <td>${r.ms != null ? (r.ms / 1000).toFixed(1).replace('.', spr() === 'en' ? '.' : ',') + ' s' : '—'}</td><td>${q}</td><td>${weg === 'google' ? '—' : platz[weg] ? mb(platz[weg]) + ' MB' : '—'}</td>
        <td>${r.text ? `<button class="knopf klein" data-a="sr-test-nehmen" data-weg="${weg}">${weg === 'google' ? L('Google nehmen', 'Use Google') : L('Diese Stufe nehmen', 'Use this level')}</button>` : ''}</td></tr>`; };
    const geladen = STUFEN_FOLGE.filter((x) => da[x]);
    return `<div class="sr-test" id="sr-test">
      <div class="sr-kopf"><label class="sr-spr">${ic('welt')}<select id="sr-test-sprache" aria-label="${L('Sprache des Satzes', 'Language of the sentence')}">${SPRECH_SPRACHEN.map(([c, n]) => `<option value="${c}" ${c === sp ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
        <span class="laeden"><button class="chip" aria-pressed="${T.eigen == null}" data-a="sr-satz" data-w="bsp">${L('Beispiel', 'Example')}</button><button class="chip" data-a="sr-satz" data-w="anders">${L('Anderer Satz', 'Other sentence')}</button><button class="chip" aria-pressed="${T.eigen != null}" data-a="sr-satz" data-w="eigen">${L('Eigener Satz', 'Own sentence')}</button></span></div>
      ${T.eigen != null ? `<textarea id="sr-eigen" class="feld" rows="2" dir="auto" aria-label="${L('Eigener Satz', 'Own sentence')}">${esc(T.eigen)}</textarea>` : `<p class="sr-satz" dir="auto">„${esc(tSatz())}“</p>`}
      <div class="sr-los"><button class="knopf akz gross" data-a="sr-test-los" ${T.laeuft ? 'disabled' : ''}>${ic('mikro')}${T.laeuft === 'hoert' ? L('Hört zu … zum Beenden still sein', 'Listening … stop by being quiet') : T.laeuft ? L('Erkennt …', 'Recognising …') : L('Einmal sprechen', 'Speak once')}</button>${T.laeuft === 'hoert' ? `<button class="knopf" data-a="sr-test-stopp">${L('Fertig', 'Done')}</button>` : ''}</div>
      <div class="sr-tab"><table><thead><tr><th>${L('Erkennung', 'Recognition')}</th><th>${L('erkannter Text', 'recognised text')}</th><th>${L('Dauer', 'Time')}</th><th>${L('Trefferquote', 'Match rate')}</th><th>${L('Platz', 'Storage')}</th><th></th></tr></thead>
        <tbody>${z('google', 'Google')}${geladen.map((x) => z(x, stufenName(x, spr()))).join('')}</tbody></table></div>
      <p class="sr-fuss">${geladen.length ? '' : L('Noch keine Stufe geladen: im Vergleich steht nur Google.', 'No level loaded yet: only Google is compared.') + ' '}${L('Nur gemessene Werte. Dauer: vom Ende des Sprechens bis zum Text. Trefferquote: Anteil der Wörter des Satzes, die richtig ankamen. Platz: was die Stufe im Speicher belegt.', 'Measured values only. Time: from the end of speaking to the text. Match rate: share of the sentence’s words that arrived correctly. Storage: what the level uses on the device.')}</p></div>`;
  }
  let aufn = null;
  function googleEinmal(sprache) {
    const K = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition; if (typeof K !== 'function') return null;
    let ende = 0, fertig; const z = new Promise((g) => { fertig = g; }), e = new K(); let text = '', fehler = '';
    e.lang = sprache; e.continuous = true; e.interimResults = false;
    e.onresult = (ev) => { text = [...ev.results].filter((r) => r.isFinal).map((r) => r[0].transcript).join(' ').trim(); };
    e.onerror = (ev) => { fehler = ev.error || 'unbekannt'; };
    e.onend = () => fertig({ text, fehler, ms: ende ? Date.now() - ende : null });
    try { e.start(); } catch (f) { return { stopp() {}, z: Promise.resolve({ text: '', fehler: f.name || 'unbekannt', ms: null }) }; }
    return { stopp: () => { ende = Date.now(); try { e.stop(); } catch { /* schon aus */ } }, z };
  }
  async function testLos() {
    if (T.laeuft) return;
    const f = document.getElementById('sr-eigen'); if (f) T.eigen = f.value;
    const satz = tSatz(), sp = tSprache(), k = sp.split('-')[0];
    if (!satz.trim()) { melde(L('Bitte zuerst einen Satz eintragen.', 'Please enter a sentence first.')); return; }
    T.zeilen = []; T.laeuft = 'hoert'; zeichne();
    const g = googleEinmal(sp);
    aufn = aufnehmen({ maxSek: 30, stilleEnde: 1.6 });
    let ton;
    try { ton = await aufn.fertig; } catch (e) { T.laeuft = ''; aufn = null; g && g.stopp(); melde(fehlerText(e, spr())); zeichne(); return; }
    aufn = null; if (g) g.stopp(); T.laeuft = 'rechnet'; zeichne();
    if (g) { const r = await g.z; T.zeilen.push(!r.text ? { weg: 'google', hinweis: r.fehler ? fehlerText({ error: r.fehler }, spr()) : L('Google hat nichts erkannt', 'Google recognised nothing') } : { weg: 'google', text: r.text, ms: r.ms, quote: trefferquote(satz, r.text, k).quote });   /* ohne Text keine Zahlen: 0 % wäre keine Messung */ zeichne(); }
    for (const x of STUFEN_FOLGE.filter((y) => da[y])) {
      try { const r = await W.mit(fuelle(L('{0} erkennt …', '{0} recognising …'), stufenName(x, spr())), () => erkenne(ton.audio, { stufe: x, sprache: sp }));
        T.zeilen.push(r.stille ? { weg: x, hinweis: L('Nur Ruhe gehört, nichts erkannt', 'Only silence heard, nothing recognised') } : { weg: x, text: r.text, ms: r.ms, quote: trefferquote(satz, r.text, k).quote });
      } catch (e) { T.zeilen.push({ weg: x, hinweis: L('Fehler beim Rechnen', 'Error while computing') + ': ' + String((e && e.message) || e).slice(0, 80) }); }
      zeichne();
    }
    T.laeuft = ''; zeichne();
  }

  /* ---------- Aktionen ---------- */
  A['sr-weg'] = (b) => { const e = Ez(); if (b.dataset.weg === 'geraet' && !irgendeine()) return; e.weg = b.dataset.weg; if (e.weg === 'geraet' && !da[e.stufe]) e.stufe = STUFEN_FOLGE.find((x) => da[x]); sichern(); zeichne(); };
  A['sr-nehmen'] = (b) => { const e = Ez(); e.stufe = b.dataset.st; e.weg = 'geraet'; sichern(); zeichne(); melde(fuelle(L('Spracherkennung: {0} auf dem Gerät', 'Speech recognition: {0} on the device'), stufenName(e.stufe, spr()))); };
  A['sr-laden'] = async (b) => {
    const x = b.dataset.st; if (laedt || !STUFEN[x]) return;
    const u = speicherUrteil(x, gb());
    const ok = await frageP(fuelle(L('{0} laden?', 'Load {0}?'), stufenName(x, spr())), `<p>${esc(fuelle(L('Lädt {0} MB von Hugging Face ({1}) in den Speicher dieser App. Das geschieht einmal; danach geht es ohne Netz.', 'Downloads {0} MB from Hugging Face ({1}) into this app’s storage. This happens once; afterwards it works without a network.'), mb(ladeGroesse(x)), MODELL[x]))}</p><p><small>${esc(urteilText(u, gb(), spr()))}${u === 'zu-wenig' ? ' · ' + esc(L('Die Erkennung kann scheitern; dann bleibt Google.', 'Recognition may fail; Google remains.')) : ''}</small></p>`, L('Herunterladen', 'Download'));
    if (!ok) return;
    laedt = { stufe: x, anteil: 0 }; zeichne();
    try {
      await W.mit(fuelle(L('{0} wird geladen …', 'Loading {0} …'), stufenName(x, spr())), (w) => stufeLaden(x, { fortschritt: (a, g, t) => { w.anteil(a); w.text(fuelle(L('{0}: {1} von {2} MB', '{0}: {1} of {2} MB'), stufenName(x, spr()), mb(g), mb(t))); laedt.anteil = a; const el = document.querySelector(`.sr-stufe[data-st="${x}"] small`); if (el) el.textContent = fuelle(L('wird geladen: {0} %', 'loading: {0} %'), Math.round(a * 100)); } }));
      try { await navigator.storage?.persist?.(); } catch { /* der Browser darf nein sagen */ }
      laedt = null; await stand(); const e = Ez(); if (e.weg !== 'geraet') { e.stufe = x; } sichern(); zeichne();
      melde(fuelle(L('{0} ist geladen und geprüft.', '{0} is loaded and verified.'), stufenName(x, spr())));
    } catch (f) {
      laedt = null; await stand(); zeichne();
      melde(f && f.name === 'PinFehler' ? L('Die geladene Datei stimmt nicht mit der Prüfsumme überein und wurde gelöscht.', 'The downloaded file does not match the checksum and was deleted.') : L('Laden hat nicht geklappt. Google bleibt.', 'Loading failed. Google remains.'));
    }
  };
  A['sr-loeschen'] = async (b) => {
    const x = b.dataset.st;
    if (!(await frageP(fuelle(L('{0} löschen?', 'Delete {0}?'), stufenName(x, spr())), `<p>${esc(fuelle(L('Gibt {0} MB frei. Du kannst die Stufe später wieder laden.', 'Frees {0} MB. You can load the level again later.'), mb(platz[x])))}</p>`, L('Löschen', 'Delete')))) return;
    await stufeLoeschen(x); await stand(); sichern(); zeichne();
  };
  A['sr-sprache'] = () => { const e = Ez(), k = sprachCode(spr()).split('-')[0]; e.jeSprache[k] = wegFuer(spr(), e, da[e.stufe]) === 'geraet' ? 'google' : 'geraet'; sichern(); zeichne(); };
  A['sr-test'] = () => { T.offen = !T.offen; zeichne(); };
  A['sr-satz'] = (b) => { const f = document.getElementById('sr-eigen'); if (f) T.eigen = f.value; const w = b.dataset.w;
    if (w === 'bsp') { T.eigen = null; T.nr = 0; } else if (w === 'anders') { T.eigen = null; T.nr++; } else if (T.eigen == null) T.eigen = '';
    T.zeilen = []; zeichne(); if (w === 'eigen') document.getElementById('sr-eigen')?.focus(); };
  A['sr-test-los'] = () => { testLos(); };
  A['sr-test-stopp'] = () => { if (aufn) aufn.stopp(); };
  A['sr-test-nehmen'] = (b) => { const e = Ez(), w = b.dataset.weg; if (w === 'google') e.weg = 'google'; else { e.weg = 'geraet'; e.stufe = w; } sichern(); zeichne();
    melde(w === 'google' ? L('Spracherkennung: Google', 'Speech recognition: Google') : fuelle(L('Spracherkennung: {0} auf dem Gerät', 'Speech recognition: {0} on the device'), stufenName(w, spr()))); };
  document.addEventListener('change', (ev) => { if (ev.target && ev.target.id === 'sr-test-sprache') { T.sprache = ev.target.value; T.nr = 0; T.zeilen = []; zeichne(); } });

  freigebenImHintergrund(document);
  return { thema, diktatWahl, moeglich, stand, geladeneStufe };
}
