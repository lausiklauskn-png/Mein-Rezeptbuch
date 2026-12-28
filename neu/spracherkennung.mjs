// Mein Rezeptbuch · Spracherkennung fürs Mikrofon: Google (Browser) oder auf dem Gerät (Whisper), mit Stufen und Testfeld (Klaus 30.11.2026).
// Die Rechnungen und das Laden stehen im Kern (oberflaeche/spracherkennung.mjs, oberflaeche/modellablage.mjs); hier stehen Gruppe,
// Testfeld, gemeinsame Ablage (APK) und die Wahl fürs Diktat. Seit Kern 0.36.0 (01.12.2026) wie Mein Mixarium vor59, das am Tab S6
// bestätigt ist: Testfeld mit zwei Knöpfen Google/Whisper, Ablage „KI-Modelle“, Mikrofon-Erlaubnis vorab, „Modell arbeitet“-Punkte.
// Entscheidungen: ab Werk Google; „Auf dem Gerät“ erst wählbar, wenn eine Stufe geladen ist; im Testfeld nur gemessene Werte;
// Paschtu von Haus aus Google; Erklärungen hinter dem „i“. Probesätze aus der Küche (art: 'kueche').
// Paket L (Klaus 21.12.2026: „Es gibt die Standard-Handy-Einstellungen für die Spracheingabe … Nimm für Android. Bei Windows bitte Google
// oder Whisper.“): drei Wege. 'system' = Spracheingabe des Geräts (nur APK mit Plugin „Sprache“, dort die Vorgabe), 'geraet' = Whisper,
// 'google' = Erkennung des Browsers – angeboten NUR im Browser: die Android-WebView hat keinen Erkennungsdienst, und Electron bringt
// keinen mit (Chromium ohne Googles Schlüssel; der Aufruf endet mit „network“). In der Windows-App ist Whisper der Weg.
import { STUFEN_FOLGE, STUFEN, stufenName, ladeGroesse, mb, speicherUrteil, urteilText, GOOGLE_VORZUG, probesatz, trefferquote,
  stufeDa, belegt, stufeLaden, stufeLoeschen, erkenne, rechenStand, aufnehmen, geraetErkennung, freigebenImHintergrund, geladeneStufe, freigeben, ABLAGE } from '../kern/oberflaeche/spracherkennung.mjs';
import { nativAndroid, paket, holen, umziehen, vorhanden, liegtDa, entfernen, eintragen, andereApps, geladenVon, hfUrl, paketGroesse, mikroErlaubnis,
  WHISPER_ORDNER, BEDEUTUNG_ORDNER } from '../kern/oberflaeche/modellablage.mjs';
import { SPRECH_SPRACHEN, sprechName, sprachCode, fehlerText, diktiere, spracheBruecke, geraetSprache, geraetVerfuegbar, browserErkennung } from '../kern/oberflaeche/diktat.mjs';
import { istHuelle } from '../kern/oberflaeche/dateiausgabe.mjs';
import { fuelle } from '../kern/oberflaeche/sprache.mjs';

const MODELL = { klein: 'Whisper base', mittel: 'Whisper small', gross: 'Whisper large-v3-turbo' };

/** app: { L, spr, esc, ic, A, E(), sichern, zeichne, melde, frageP, frag, W, art ('kueche'|'bar'),
 *  denkt(anker, text) – drehende Punkte mit laufender Zeit an einem Feld (Klaus 01.12.2026), name (Name der App für LIESMICH.txt) } */
export const WEITER_SCHLUESSEL = 'mrzsrweiter9m';   /* „Weiter nach der Mikrofon-Erlaubnis“ (eigener Schlüssel dieses Buches, Muttis hat mrz…9) */
export function spracherkennung(app) {
  const { L, spr, esc, ic, A, sichern, zeichne, melde, frageP, frag, W, art = 'kueche', name: APP = 'Mein Rezeptbuch' } = app;
  const denkt = app.denkt || (() => {});
  const nativ = nativAndroid();                      /* nur in der APK: Ordnerwahl und gemeinsame Ablage */
  const ab = { gewaehlt: false, ort: '', von: {} };
  const sysP = spracheBruecke();                     /* Spracheingabe des Geräts (APK mit Plugin „Sprache“) */
  const sys = { da: null, offline: false };          /* da: null = noch nicht gefragt, false = am Gerät kein Erkenner */
  const istApp = (() => { try { return !!globalThis.Capacitor?.isNativePlatform?.(); } catch { return false; } })();
  /** Google gibt es nur im Browser: nicht in der APK (WebView ohne Erkennungsdienst), nicht in der Windows-App (Electron ohne Dienst). */
  const googleDa = () => !istApp && !istHuelle() && typeof browserErkennung() === 'function';
  const Ez = () => { const E = app.E(); if (!E.erkennung || typeof E.erkennung !== 'object') E.erkennung = { weg: sysP ? 'system' : 'google', stufe: 'mittel', jeSprache: {} }; if (!E.erkennung.jeSprache) E.erkennung.jeSprache = {}; return E.erkennung; };
  const da = { klein: false, mittel: false, gross: false }, platz = {};
  let laedt = null;                                  /* { stufe, anteil } */
  const T = { offen: false, sprache: '', nr: 0, eigen: null, laeuft: '', zeilen: [] };   /* Testfeld */
  const gb = () => { const n = Number(globalThis.navigator && navigator.deviceMemory); return Number.isFinite(n) && n > 0 ? n : null; };
  const irgendeine = () => STUFEN_FOLGE.some((x) => da[x]);
  const whisperStufe = () => { const e = Ez(); return da[e.stufe] ? e.stufe : STUFEN_FOLGE.find((x) => da[x]); };
  /** Der Weg, der gilt: der gewählte, wenn es ihn hier gibt; sonst Gerät › Google › Whisper › keiner. Eine Wahl von früher
   *  ('google' in der APK) wird so nicht stumm: sie fällt auf die Spracheingabe des Geräts. */
  function wegGewaehlt() {
    const w = Ez().weg;
    if (w === 'system' && sysP) return 'system';
    if (w === 'geraet' && irgendeine()) return 'geraet';
    if (w === 'google' && googleDa()) return 'google';
    return sysP ? 'system' : googleDa() ? 'google' : irgendeine() ? 'geraet' : 'keiner';
  }
  /** Der andere Weg neben Whisper (für „je Sprache“ und Paschtu): das Gerät in der APK, Google im Browser. */
  const altWeg = () => (sysP ? 'system' : googleDa() ? 'google' : '');
  /** Welcher Weg gilt für diese Sprache? */
  function wegJetzt(sprache) {
    const g = wegGewaehlt(); if (g !== 'geraet') return g;
    const k = sprachCode(sprache).split('-')[0], eig = Ez().jeSprache[k], alt = altWeg();
    if (eig === 'geraet' || !alt) return 'geraet';
    if (eig) return alt;
    return GOOGLE_VORZUG.has(k) ? alt : 'geraet';
  }
  const wegName = (w) => (w === 'system' ? L('Gerät', 'Device') : w === 'google' ? 'Google' : 'Whisper');
  const iFrag = (t) => frag(t).replace(/>\?<\/summary>/, '>i</summary>').replace('class="frag"', 'class="frag frag-i"');

  /** Stand aus dem Speicher lesen (beim Start und nach Laden/Löschen). */
  async function stand() {
    if (nativ) { try { const s = await nativ.stand(); ab.gewaehlt = !!s.gewaehlt; ab.ort = s.ort || ''; } catch { ab.gewaehlt = false; } }
    ABLAGE.basis = ab.gewaehlt ? nativ.url(WHISPER_ORDNER) + '/' : ''; ABLAGE.unter = {}; ABLAGE.groesse = {};
    if (ab.gewaehlt) for (const x of STUFEN_FOLGE) { const p = paket(x);
      try { if ((await vorhanden(nativ, p)) === 'ja') { ABLAGE.unter[x] = p.unter; ABLAGE.groesse[x] = paketGroesse(p); ab.von[x] = await geladenVon(nativ, p); } } catch { /* Ordner nicht lesbar */ } }
    for (const x of STUFEN_FOLGE) { da[x] = await stufeDa(x); platz[x] = da[x] ? await belegt(x) : 0; }
    const e = Ez(); if (e.weg === 'geraet' && !da[e.stufe]) { const ers = STUFEN_FOLGE.find((x) => da[x]); if (ers) e.stufe = ers; }   /* ohne Stufe wählt wegGewaehlt() den nächsten Weg */
    if (sysP) { const v = await geraetVerfuegbar(sysP); sys.da = !!(v && v.da); sys.offline = !!(v && v.offline); }
  }

  /** Für den Mikrofon-Knopf: gibt es überhaupt einen Weg? */
  const moeglich = () => wegGewaehlt() !== 'keiner';
  let ohneErkennerGesagt = false;
  /** Wahl fürs Diktat in Sprache `sprache`: { Erkennung } des Weges, der gilt. Ist am Gerät kein Erkenner eingerichtet, hört Whisper zu,
   *  wenn eine Stufe geladen ist (einmal gesagt); sonst sagt das Diktat den Satz „keine Spracheingabe eingerichtet“. */
  function diktatWahl(sprache, ziel) {
    let w = wegJetzt(sprache);
    if (w === 'system' && sys.da === false && irgendeine()) {
      w = 'geraet';
      if (!ohneErkennerGesagt) { ohneErkennerGesagt = true; melde(L('Auf diesem Gerät ist keine Spracheingabe eingerichtet. Whisper hört zu.', 'No voice input is set up on this device. Whisper is listening.')); }
    }
    if (w === 'system') return { Erkennung: geraetSprache(sysP) };
    if (w === 'google') return { Erkennung: browserErkennung() };
    if (w !== 'geraet') return {};
    const phase = { startet: L('Mikrofon startet …', 'Microphone is starting …'), laedt: L('Modell lädt …', 'Model is loading …'), erkennt: L('Modell erkennt …', 'Model is recognising …') };
    return { Erkennung: geraetErkennung({ stufe: whisperStufe(), beiPhase: (p) => denkt(ziel, phase[p] || '') }) };
  }
  /** Vor dem Mikrofon: Erlaubnis über die APK holen, ohne dass die App dabei verloren geht (Brief: „geht nach der Erlaubnis kurz zu“). */
  const mikro = (wo) => mikroErlaubnis({ wo, schluessel: WEITER_SCHLUESSEL, vorher: freigeben });

  /* ---------- Gruppe in den Einstellungen ---------- */
  function stufeZeile(x) {
    const u = speicherUrteil(x, gb()), n = stufenName(x, spr()), jetzt = wegGewaehlt() === 'geraet' && whisperStufe() === x;
    const marke = x === 'mittel' ? ` <em class="sr-marke">· ${L('empfohlen', 'recommended')}</em>` : u === 'knapp' || u === 'zu-wenig' ? ` <em class="sr-marke warn">· ${u === 'knapp' ? L('knapp', 'tight') : L('zu wenig Speicher', 'too little memory')}</em>` : '';
    const unter = laedt && laedt.stufe === x ? fuelle(L('wird geladen: {0} %', 'loading: {0} %'), Math.round(laedt.anteil * 100))
      : da[x] && ABLAGE.unter[x] ? (ab.von[x] ? fuelle(L('vorhanden (von {0} geladen) · {1} MB', 'available (loaded by {0}) · {1} MB'), ab.von[x], mb(platz[x])) : fuelle(L('vorhanden · {0} MB', 'available · {0} MB'), mb(platz[x])))
      : da[x] ? fuelle(L('geladen · belegt {0} MB', 'loaded · uses {0} MB'), mb(platz[x])) : fuelle(L('{0} · Download {1} MB', '{0} · download {1} MB'), MODELL[x], mb(ladeGroesse(x)));
    const knoepfe = laedt && laedt.stufe === x ? '' : da[x]
      ? (jetzt ? `<span class="sr-an">${ic('haken')}${L('in Gebrauch', 'in use')}</span>` : `<button class="knopf klein" data-a="sr-nehmen" data-st="${x}">${L('Nehmen', 'Use')}</button>`) + `<button class="rund rot" data-a="sr-loeschen" data-st="${x}" aria-label="${esc(fuelle(L('{0} löschen', 'Delete {0}'), n))}" title="${esc(fuelle(L('{0} löschen', 'Delete {0}'), n))}">${ic('muell')}</button>`
      : `<button class="knopf klein ${x === 'mittel' ? 'akz' : ''}" data-a="sr-laden" data-st="${x}" ${laedt ? 'disabled' : ''}>${L('Herunterladen', 'Download')}</button>`;
    return `<div class="zeile sr-stufe" data-st="${x}">${ic('mikro')}<span>${esc(n)}${marke}<small>${esc(unter)}</small></span><span class="sr-knoepfe">${knoepfe}</span></div>`;
  }
  function thema(zeile, farbe = '#c2562b') {
    const e = Ez(), sp = sprachCode(spr()), k = sp.split('-')[0], g = wegGewaehlt(), weg = wegJetzt(sp), alt = altWeg();
    const chip = (w, name, aus = false) => `<button class="chip" role="radio" aria-checked="${g === w}" data-a="sr-weg" data-weg="${w}" ${aus ? 'disabled' : ''}>${name}</button>`;
    const wahl = `<div class="sr-wahl" role="radiogroup" aria-label="${L('Spracherkennung', 'Speech recognition')}">
      ${sysP ? chip('system', L('Spracheingabe des Geräts (empfohlen)', 'Device voice input (recommended)')) : ''}${googleDa() && !sysP ? chip('google', 'Google') : ''}
      ${chip('geraet', sysP ? L('Auf dem Gerät (Whisper)', 'On the device (Whisper)') : L('Auf dem Gerät', 'On the device'), !irgendeine())}${googleDa() && sysP ? chip('google', 'Google') : ''}
      ${irgendeine() ? '' : `<small>${L('„Auf dem Gerät“ wird wählbar, sobald eine Stufe geladen ist.', '“On the device” becomes available once a level is loaded.')}</small>`}
      ${sysP && sys.da === false ? `<small class="sr-warn">${L('Auf diesem Gerät ist keine Spracheingabe eingerichtet (Einstellungen von Android › Spracheingabe). Bis dahin hört Whisper zu, wenn eine Stufe geladen ist.', 'No voice input is set up on this device (Android settings › Voice input). Until then Whisper listens if a level is loaded.')}</small>` : ''}
      ${istHuelle() ? `<small>${L('Google gibt es in der Windows-App nicht. Lade eine Whisper-Stufe, empfohlen „Mittel“.', 'Google is not available in the Windows app. Load a Whisper level; “Medium” is recommended.')}</small>` : ''}</div>`;
    const spZeile = g === 'geraet' && alt ? zeile('sr-sprache', 'welt', fuelle(L('Für {0}', 'For {0}'), sprechName(sp)), weg === 'geraet' ? L('auf dem Gerät', 'on the device') : wegName(alt) + (GOOGLE_VORZUG.has(k) && !e.jeSprache[k] ? ' · ' + L('Whisper erkennt diese Sprache schwach', 'Whisper recognises this language poorly') : '')) : '';
    const geraet = `<div class="zeile sr-info">${ic('schild')}<span>${L('Dieses Gerät', 'This device')}<small>${esc(urteilText(speicherUrteil(e.stufe, gb()), gb(), spr()))}</small></span></div>`;
    const ablage = !nativ ? '' : `<div class="zeile sr-ablage">${ic('ordner')}<span>${L('Ablage', 'Storage place')}<small>${ab.gewaehlt ? esc(fuelle(L('„{0}“ auf {1}', '“{0}” on {1}'), WHISPER_ORDNER, ab.ort || '?')) : L('Speicher dieser App', 'This app’s storage')}</small></span><span class="sr-knoepfe"><button class="knopf klein" data-a="sr-ablage" ${laedt ? 'disabled' : ''}>${ab.gewaehlt ? L('Ändern', 'Change') : L('Ablage wählen', 'Choose place')}</button></span></div>`
      + (ab.gewaehlt ? '' : `<p class="sr-hin">${L('Lege einen Ordner „KI-Modelle“ an und wähle ihn. Alle Apps wählen denselben.', 'Create a folder “KI-Modelle” and choose it. All apps choose the same one.')}</p>`)
      + (ab.gewaehlt ? `<p class="sr-hin">${esc(fuelle(L('Das Modell liegt in „{0}“ auf {1} und bleibt beim Deinstallieren erhalten. Löschen über den Mülleimer oder die Datei-App.', 'The model is in “{0}” on {1} and stays when the app is uninstalled. Delete it with the bin or the Files app.'), WHISPER_ORDNER, ab.ort || '?'))}</p>` : '');
    const test = zeile('sr-test', 'mikro', L('Testfeld', 'Test field'), sysP ? L('Denselben Satz für jede Erkennung einmal sprechen', 'Say the same sentence once for each recognition') : L('Denselben Satz zweimal sprechen: einmal für Google, einmal für Whisper', 'Say the same sentence twice: once for Google, once for Whisper'), `aria-expanded="${T.offen}"`);
    const hilfeGeraet = sysP ? L('Spracheingabe des Geräts: Android erkennt mit der Spracheingabe, die am Gerät eingestellt ist (Einstellungen von Android). Hat sie die Sprache offline geladen, geht es ohne Netz. ', 'Device voice input: Android recognises with the voice input set up on the device (Android settings). If it has the language downloaded for offline use, it works without a network. ') : '';
    const hilfe = hilfeGeraet + L('Welche Erkennung schreibt, was du ins Mikrofon sprichst. Google: Der Ton geht zur Erkennung an Google, das braucht Netz. Auf dem Gerät: Ein Whisper-Modell rechnet in diesem Gerät, ohne Netz. Es wird einmal geladen und bleibt im Speicher dieser App. In den Arbeitsspeicher kommt es nur, wenn du sprichst; ist die App im Hintergrund, wird es freigegeben. Whisper rechnet nach dem Sprechen, das dauert je nach Gerät einige Sekunden. Ruhe geht nicht an das Modell, weil Whisper sonst Sätze erfindet.',
      'Which recognition writes what you say into the microphone. Google: the audio goes to Google for recognition and needs a network. On the device: a Whisper model computes on this device, without a network. It is loaded once and stays in this app’s storage. It only goes into memory while you speak and is released when the app is in the background. Whisper computes after you speak; depending on the device this takes a few seconds. Silence is not sent to the model, because Whisper would otherwise invent sentences.');
    return ['spracherkennung', 'mikro', farbe, L('Spracherkennung', 'Speech recognition'), hilfe,
      wahl + STUFEN_FOLGE.map(stufeZeile).join('') + ablage + spZeile + geraet + test + (T.offen ? testfeld() : ''), iFrag];
  }

  /* ---------- Testfeld ---------- */
  const tSprache = () => T.sprache || sprachCode(spr());
  const tSatz = () => (T.eigen != null ? T.eigen : probesatz(tSprache(), T.nr, art));
  function testfeld() {
    const sp = tSprache(), z = (weg, name) => { const r = T.zeilen.find((x) => x.weg === weg) || {};
      const q = r.text != null && r.quote != null ? Math.round(r.quote * 100) + ' %' : '—';
      return `<tr data-weg="${weg}"><th scope="row">${esc(name)}</th><td class="sr-text" dir="auto">${r.text != null ? esc(r.text || '—') : `<span class="sr-leer">${esc(r.hinweis || (weg === 'system' && sys.da === false ? L('gibt es hier nicht', 'not available here') : L('noch nicht gesprochen', 'not spoken yet')))}</span>`}</td>
        <td class="sr-zahl" data-l="${esc(L('Dauer', 'Time'))}">${r.ms != null ? (r.ms / 1000).toFixed(1).replace('.', spr() === 'en' ? '.' : ',') + ' s' : '—'}</td><td class="sr-zahl" data-l="${esc(L('Trefferquote', 'Match rate'))}">${q}</td>${r.kerne ? `<td class="sr-zahl" data-l="${esc(L('Kerne', 'Cores'))}">${r.kerne}${r.kerne === 1 ? ' · ' + esc(L('mehr lässt das Gerät nicht zu', 'the device allows no more')) : ''}${r.hinten ? '' : ' · ' + esc(L('im Vordergrund', 'in the foreground'))}</td>` : ''}<td class="sr-zahl" data-l="${esc(L('Platz', 'Storage'))}">${weg === 'google' || weg === 'system' ? '—' : platz[weg] ? mb(platz[weg]) + ' MB' : '—'}</td>
        <td class="sr-nehmen">${r.text ? `<button class="knopf klein" data-a="sr-test-nehmen" data-weg="${weg}">${weg === 'google' ? L('Google nehmen', 'Use Google') : weg === 'system' ? L('Gerät nehmen', 'Use device') : L('Diese Stufe nehmen', 'Use this level')}</button>` : ''}</td></tr>`; };
    const geladen = STUFEN_FOLGE.filter((x) => da[x]);
    const sofort = [...(sysP ? ['system'] : []), ...(googleDa() ? ['google'] : [])];   /* Wege, die beim Sprechen erkennen (nicht erst danach) */
    return `<div class="sr-test" id="sr-test">
      <div class="sr-kopf"><label class="sr-spr">${ic('welt')}<select id="sr-test-sprache" aria-label="${L('Sprache des Satzes', 'Language of the sentence')}">${SPRECH_SPRACHEN.map(([c, n]) => `<option value="${c}" ${c === sp ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
        <span class="laeden"><button class="chip" aria-pressed="${T.eigen == null}" data-a="sr-satz" data-w="bsp">${L('Beispiel', 'Example')}</button><button class="chip" data-a="sr-satz" data-w="anders">${L('Anderer Satz', 'Other sentence')}</button><button class="chip" aria-pressed="${T.eigen != null}" data-a="sr-satz" data-w="eigen">${L('Eigener Satz', 'Own sentence')}</button></span></div>
      ${T.eigen != null ? `<textarea id="sr-eigen" class="feld" rows="2" dir="auto" aria-label="${L('Eigener Satz', 'Own sentence')}">${esc(T.eigen)}</textarea>` : `<p class="sr-satz" dir="auto">„${esc(tSatz())}“</p>`}
      <p class="sr-hin">${sysP ? L('Tippe auf eine Erkennung und sprich den Satz, dann auf „Fertig“. Danach die nächste. Es hört erst auf, wenn du „Fertig“ tippst.', 'Tap a recognition and speak the sentence, then “Done”. Then the next one. It only stops when you tap “Done”.') : L('Tippe auf „Google“ und sprich den Satz, dann auf „Fertig“. Danach dasselbe mit „Whisper“. Es hört erst auf, wenn du „Fertig“ tippst.', 'Tap “Google” and speak the sentence, then “Done”. Then the same with “Whisper”. It only stops when you tap “Done”.')}</p>
      <div class="sr-los">${T.laeuft ? `<button class="knopf akz gross" disabled>${ic('mikro')}${T.laeuft === 'google' ? L('Google hört zu …', 'Google is listening …') : T.laeuft === 'system' ? L('Das Gerät hört zu …', 'The device is listening …') : T.laeuft === 'hoert' ? L('Whisper hört zu …', 'Whisper is listening …') : T.laeuft === 'startet' ? L('Mikrofon startet …', 'Microphone is starting …') : L('Erkennt …', 'Recognising …')}</button>${T.laeuft === 'hoert' || T.laeuft === 'startet' || sofort.includes(T.laeuft) ? `<button class="knopf" data-a="sr-test-stopp">${L('Fertig', 'Done')}</button>` : ''}`
        : sofort.map((w) => `<button class="knopf akz" data-a="sr-test-los" data-weg="${w}" ${w === 'system' && sys.da === false ? 'disabled' : ''}>${ic('mikro')}${esc(wegName(w))}</button>`).join('') + `<button class="knopf akz" data-a="sr-test-los" data-weg="geraet" ${geladen.length ? '' : 'disabled'}>${ic('mikro')}Whisper</button>`}</div>
      <div class="sr-tab"><table><thead><tr><th>${L('Erkennung', 'Recognition')}</th><th>${L('erkannter Text', 'recognised text')}</th><th>${L('Dauer', 'Time')}</th><th>${L('Trefferquote', 'Match rate')}</th><th>${L('Platz', 'Storage')}</th><th></th></tr></thead>
        <tbody>${(() => { const s1 = sofort.map((w) => z(w, wegName(w))).join(''), s2 = geladen.map((x) => z(x, stufenName(x, spr()))).join(''); return wegGewaehlt() === 'geraet' ? s2 + s1 : s1 + s2; })()}</tbody></table></div>
      <p class="sr-fuss">${geladen.length || !sofort.length ? '' : fuelle(L('Noch keine Stufe geladen: im Vergleich steht nur {0}.', 'No level loaded yet: only {0} is compared.'), sofort.map(wegName).join(' · ')) + ' '}${L('Nur gemessene Werte. Dauer: vom Ende des Sprechens bis zum Text. Trefferquote: Anteil der Wörter des Satzes, die richtig ankamen. Platz: was die Stufe im Speicher belegt.', 'Measured values only. Time: from the end of speaking to the text. Match rate: share of the sentence’s words that arrived correctly. Storage: what the level uses on the device.')}</p></div>`;
  }
  let aufn = null;
  /** Google allein, über DENSELBEN Weg wie das Diktat in der Suche (kern diktiere, in ein unsichtbares Feld): am Tab S6 ging Google
   *  in der Suche, im Testfeld mit einer eigenen Erkennung nie (Klaus 30.11.2026, 10.0.53: „Google hört zu“, aber nichts kam an).
   *  Dauer: vom letzten Zwischenergebnis bis zum fertigen Text (ohne Zwischenergebnis „—“). */
  let goo = null;
  function googleEinmal(sprache, Erkennung) {
    const feld = document.createElement('input'); feld.type = 'text'; feld.hidden = true; feld.setAttribute('aria-hidden', 'true'); document.body.append(feld);
    let fertig, letzte = 0, davor = 0, fehler = '', zu = false; const z = new Promise((g) => { fertig = g; });
    feld.addEventListener('input', () => { davor = letzte; letzte = Date.now(); });
    const d = diktiere(feld, { sprache, Erkennung, dauer: true, befehle: false, gross: false, meldungen: spr(),
      beiFehler: (satz, art) => { if (art !== 'schrift') fehler = satz; },
      beiStand: (an) => { if (an || zu) return; zu = true;
        /* „Fertig“ meldet den Stand sofort, das letzte Ergebnis kommt danach noch: kurz warten, solange noch Text ankommt */
        const ende = () => { if (Date.now() - Math.max(letzte, aus) < 1200) { setTimeout(ende, 300); return; } const text = feld.value.trim(); feld.remove(); fertig({ text, fehler, ms: davor && letzte ? letzte - davor : null }); };
        const aus = Date.now(); setTimeout(ende, 300); } });
    return { stopp: () => d.stopp(), z };
  }
  const zeile = (weg, satz, k, r) => (!r.text ? { weg, hinweis: r.hinweis } : { weg, text: r.text, ms: r.ms, quote: trefferquote(satz, r.text, k).quote });   /* ohne Text keine Zahlen: 0 % wäre keine Messung */
  /** Nacheinander, nicht gleichzeitig (Tab S6, 30.11.: mit beiden zugleich bekam Google nie das Mikrofon). Die oben gewählte Erkennung
   *  zuerst. JEDER Schritt startet auf einen eigenen Tipp („Jetzt für Google sprechen“): Google startet so immer direkt aus dem Finger. */
  async function testLos(w) {
    if (T.laeuft) return;
    const f = document.getElementById('sr-eigen'); if (f) T.eigen = f.value;
    const satz = tSatz(), sp = tSprache(), k = sp.split('-')[0], stufen = STUFEN_FOLGE.filter((y) => da[y]);
    if (!satz.trim()) { melde(L('Bitte zuerst einen Satz eintragen.', 'Please enter a sentence first.')); return; }
    if (w === 'google' || w === 'system') {
      if (w === 'system' && !(await mikro('testfeld'))) { melde(L('Ohne Mikrofon-Erlaubnis geht es nicht.', 'It does not work without microphone permission.')); return; }
      T.laeuft = w; goo = googleEinmal(sp, w === 'system' ? geraetSprache(sysP) : browserErkennung()); zeichne();   /* direkt aus dem Tipp: startet ohne Warten */
      const r = await goo.z; goo = null;
      T.zeilen = T.zeilen.filter((x) => x.weg !== w).concat(zeile(w, satz, k, r.text ? r : { hinweis: r.fehler || (w === 'system' ? L('Das Gerät hat nichts erkannt', 'The device recognised nothing') : L('Google hat nichts erkannt', 'Google recognised nothing')) }));
      T.laeuft = ''; zeichne(); return;
    }
    if (!stufen.length) return;
    if (!(await mikro('testfeld'))) { melde(L('Ohne Mikrofon-Erlaubnis geht es nicht.', 'It does not work without microphone permission.')); return; }
    T.laeuft = 'startet'; zeichne();   /* bis getUserMedia fertig ist: „Mikrofon startet …“, „Fertig“ ist schon bedienbar */
    aufn = aufnehmen({ maxSek: 60, stilleEnde: Infinity, beiOffen: () => { if (T.laeuft === 'startet') { T.laeuft = 'hoert'; zeichne(); } } });   /* hört bis „Fertig“ (Klaus 30.11.: Luft holen darf nichts beenden) */
    let ton;
    try { ton = await aufn.fertig; } catch (e) { T.laeuft = ''; aufn = null; melde(fehlerText(e, spr())); zeichne(); return; }
    aufn = null;
    if (ton.abgebrochen) { T.laeuft = ''; zeichne(); return; }   /* „Fertig“ vor dem Mikrofon: nichts aufgenommen, nichts an Whisper */
    T.laeuft = 'rechnet'; zeichne();
    for (const x of stufen) {
      const n = stufenName(x, spr());
      try {
        if (geladeneStufe() !== x) { denkt('#sr-test .sr-los', fuelle(L('{0}: Modell lädt …', '{0}: model is loading …'), n)); await stufeLaden(x); }
        denkt('#sr-test .sr-los', fuelle(L('{0}: Modell erkennt …', '{0}: model is recognising …'), n));
        const r = await erkenne(ton.audio, { stufe: x, sprache: sp }), rs = rechenStand();   /* gemessen: wo und mit wie vielen Kernen */
        T.zeilen = T.zeilen.filter((y) => y.weg !== x).concat(r.stille ? { weg: x, hinweis: L('Nur Ruhe gehört, nichts erkannt', 'Only silence heard, nothing recognised') } : { ...zeile(x, satz, k, r), kerne: rs.kerne, hinten: rs.worker });
      } catch (e) { T.zeilen.push({ weg: x, hinweis: L('Fehler beim Rechnen', 'Error while computing') + ': ' + String((e && e.message) || e).slice(0, 80) }); }
      denkt('#sr-test .sr-los', ''); zeichne();
    }
    T.laeuft = ''; zeichne();
  }

  /* ---------- Gemeinsame Ablage (APK) ---------- */
  const cache = async () => { try { return await globalThis.caches.open('transformers-cache'); } catch { return null; } };
  /** Ordner wählen; danach ziehen schon geladene Stufen (und das Bedeutungsmodell) um, statt neu zu laden. */
  async function ablageWaehlen() {
    let r; try { r = await nativ.wahl(); } catch (f) { const m = String((f && f.message) || f); if (!/abgebrochen|cancel/i.test(m)) melde(m); return; }
    ab.gewaehlt = true; ab.ort = r.ort || '';
    try { await eintragen(nativ, WHISPER_ORDNER, APP); await eintragen(nativ, BEDEUTUNG_ORDNER, APP); } catch (f) { melde(L('In den Ordner lässt sich nicht schreiben.', 'Cannot write to the folder.')); return; }
    const c = await cache(); let um = 0;
    for (const x of STUFEN_FOLGE) {
      const p = paket(x);
      try { const n = stufenName(x, spr());
        const e = await W.mit(fuelle(L('{0} zieht um …', 'Moving {0} …'), n), (w) => umziehen(nativ, p, { app: APP, cache: c, fortschritt: (a, g, t) => { w.anteil(a); w.text(fuelle(L('{0} zieht um: {1} von {2} MB', 'Moving {0}: {1} of {2} MB'), n, mb(g), mb(t))); } }));
        if (e === 'umgezogen' || e === 'vorhanden') um++;
      } catch (f) { melde(f && f.name === 'PinFehler' ? L('Die Datei im App-Speicher stimmt nicht mit der Prüfsumme überein; sie bleibt dort.', 'The file in the app storage does not match the checksum; it stays there.') : L('Umzug hat nicht geklappt.', 'Moving failed.')); }
    }
    try { if ((await bedeutungUmziehen(c)) !== 'nichts') um++; } catch { /* bleibt im App-Speicher */ }
    freigeben(); await stand(); sichern(); zeichne();
    melde(um ? fuelle(L('Ablage gewählt. {0} Modell(e) liegen jetzt dort.', 'Place chosen. {0} model(s) are there now.'), um) : L('Ablage gewählt. Im Speicher dieser App lag kein Modell zum Umziehen; was du ab jetzt herunterlädst, kommt in den Ordner.', 'Place chosen. There was no model in this app’s storage to move; what you download from now on goes into the folder.'));
  }
  /* Bedeutungsmodell (Sinn-Suche, Modul 03): Modul 03 legt es ohne Ablage unter „main“ im App-Speicher ab. */
  const bedeutungUrls = (p) => (d) => [hfUrl(p, d), `https://huggingface.co/${p.modell}/resolve/main/${d}`];
  async function bedeutungUmziehen(c) { const p = paket('bedeutung'); return umziehen(nativ, p, { app: APP, cache: c || (await cache()), urls: bedeutungUrls(p) }); }
  /** Vor dem Laden der Sinn-Suche: mit Ablage liegt das Bedeutungsmodell dort (übernommen, umgezogen oder dorthin geladen), und
   *  Modul 03 liest es von dort (SBKIM_MODEL_ROOT). Ohne Ablage: nichts, Modul 03 lädt wie bisher. fortschritt(anteil, g, t). */
  async function bedeutungBereit(fortschritt = () => {}) {
    if (!nativ) return false;
    await stand(); if (!ab.gewaehlt) return false;
    const p = paket('bedeutung');
    if ((await vorhanden(nativ, p)) !== 'ja' && (await bedeutungUmziehen()) === 'nichts')
      await holen(nativ, p, { app: APP, fortschritt, quelle: (d) => fetch(hfUrl(p, d)) });
    globalThis.SBKIM_MODEL_ROOT = nativ.url(BEDEUTUNG_ORDNER) + '/';
    return true;
  }

  /** Liegt das Bedeutungsmodell schon in der gewählten Ablage (nur Namen und Größen, ohne Prüfsumme und ohne Abruf)? Für das Lesen beim Start. */
  async function bedeutungLiegtDa() {
    if (!nativ) return false;
    try { const st = await nativ.stand(); if (!st || !st.gewaehlt) return false; } catch { return false; }
    return liegtDa(nativ, paket('bedeutung'));
  }

  /* ---------- Aktionen ---------- */
  A['sr-weg'] = (b) => { const e = Ez(), w = b.dataset.weg; if ((w === 'geraet' && !irgendeine()) || (w === 'system' && !sysP) || (w === 'google' && !googleDa())) return; e.weg = w; if (w === 'geraet' && !da[e.stufe]) e.stufe = STUFEN_FOLGE.find((x) => da[x]); sichern(); zeichne(); };
  A['sr-nehmen'] = (b) => { const e = Ez(); e.stufe = b.dataset.st; e.weg = 'geraet'; sichern(); zeichne(); melde(fuelle(L('Spracherkennung: {0} auf dem Gerät', 'Speech recognition: {0} on the device'), stufenName(e.stufe, spr()))); };
  A['sr-laden'] = async (b) => {
    const x = b.dataset.st; if (laedt || !STUFEN[x]) return;
    const u = speicherUrteil(x, gb());
    const ok = await frageP(fuelle(L('{0} laden?', 'Load {0}?'), stufenName(x, spr())), `<p>${esc(fuelle((ab.gewaehlt ? L('Lädt {0} MB von Hugging Face ({1}) in den gewählten Ordner, falls die Stufe dort noch fehlt. Das geschieht einmal; danach geht es ohne Netz.', 'Downloads {0} MB from Hugging Face ({1}) into the chosen folder if the level is not there yet. This happens once; afterwards it works without a network.') : L('Lädt {0} MB von Hugging Face ({1}) in den Speicher dieser App. Das geschieht einmal; danach geht es ohne Netz.', 'Downloads {0} MB from Hugging Face ({1}) into this app’s storage. This happens once; afterwards it works without a network.')), mb(ladeGroesse(x)), MODELL[x]))}</p><p><small>${esc(urteilText(u, gb(), spr()))}${u === 'zu-wenig' ? ' · ' + esc(L('Die Erkennung kann scheitern; dann bleibt Google.', 'Recognition may fail; Google remains.')) : ''}</small></p>`, L('Herunterladen', 'Download'));
    if (!ok) return;
    laedt = { stufe: x, anteil: 0 }; zeichne();
    try {
      const fort = (w) => (a, g, t) => { w.anteil(a); w.text(fuelle(L('{0}: {1} von {2} MB', '{0}: {1} of {2} MB'), stufenName(x, spr()), mb(g), mb(t))); laedt.anteil = a; const el = document.querySelector(`.sr-stufe[data-st="${x}"] small`); if (el) el.textContent = fuelle(L('wird geladen: {0} %', 'loading: {0} %'), Math.round(a * 100)); };
      if (ab.gewaehlt) { const p = paket(x);   /* erst nachsehen, ob die Stufe schon im gemeinsamen Ordner liegt (eine andere App) */
        const e = await W.mit(fuelle(L('{0} wird geladen …', 'Loading {0} …'), stufenName(x, spr())), (w) => holen(nativ, p, { app: APP, fortschritt: fort(w), quelle: (d) => fetch(hfUrl(p, d)) }));
        laedt = null; await stand(); const ez = Ez(); if (ez.weg !== 'geraet') ez.stufe = x; sichern(); zeichne();
        melde(e === 'vorhanden' ? fuelle(L('{0} lag schon im Ordner und ist übernommen.', '{0} was already in the folder and has been taken over.'), stufenName(x, spr())) : fuelle(L('{0} ist geladen und geprüft.', '{0} is loaded and verified.'), stufenName(x, spr())));
        return; }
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
    if (ABLAGE.unter[x]) { const andere = await andereApps(nativ, WHISPER_ORDNER, APP).catch(() => []);
      if (!(await frageP(fuelle(L('{0} löschen?', 'Delete {0}?'), stufenName(x, spr())), `<p>${esc(andere.length ? fuelle(L('Wird auch von {0} benutzt. Trotzdem löschen?', 'Also used by {0}. Delete anyway?'), andere.join(', ')) : fuelle(L('Gibt {0} MB frei. Du kannst die Stufe später wieder laden.', 'Frees {0} MB. You can load the level again later.'), mb(platz[x])))}</p>`, L('Löschen', 'Delete')))) return;
      if (geladeneStufe() === x) freigeben(); await entfernen(nativ, paket(x), APP); await stand(); sichern(); zeichne(); return; }
    if (!(await frageP(fuelle(L('{0} löschen?', 'Delete {0}?'), stufenName(x, spr())), `<p>${esc(fuelle(L('Gibt {0} MB frei. Du kannst die Stufe später wieder laden.', 'Frees {0} MB. You can load the level again later.'), mb(platz[x])))}</p>`, L('Löschen', 'Delete')))) return;
    await stufeLoeschen(x); await stand(); sichern(); zeichne();
  };
  A['sr-sprache'] = () => { const e = Ez(), k = sprachCode(spr()).split('-')[0], alt = altWeg(); if (!alt) return; e.jeSprache[k] = wegJetzt(spr()) === 'geraet' ? alt : 'geraet'; sichern(); zeichne(); };
  A['sr-test'] = () => { T.offen = !T.offen; zeichne(); };
  A['sr-satz'] = (b) => { const f = document.getElementById('sr-eigen'); if (f) T.eigen = f.value; const w = b.dataset.w;
    if (w === 'bsp') { T.eigen = null; T.nr = 0; } else if (w === 'anders') { T.eigen = null; T.nr++; } else if (T.eigen == null) T.eigen = '';
    T.zeilen = []; zeichne(); if (w === 'eigen') document.getElementById('sr-eigen')?.focus(); };
  A['sr-test-los'] = (b) => { testLos(b.dataset.weg); };
  A['sr-test-stopp'] = () => { if (aufn) aufn.stopp(); if (goo) goo.stopp(); };
  A['sr-ablage'] = () => { if (nativ && !laedt) ablageWaehlen(); };
  A['sr-test-nehmen'] = (b) => { const e = Ez(), w = b.dataset.weg; if (w === 'google' || w === 'system') e.weg = w; else { e.weg = 'geraet'; e.stufe = w; } sichern(); zeichne();
    melde(w === 'google' ? L('Spracherkennung: Google', 'Speech recognition: Google') : w === 'system' ? L('Spracherkennung: Spracheingabe des Geräts', 'Speech recognition: device voice input') : fuelle(L('Spracherkennung: {0} auf dem Gerät', 'Speech recognition: {0} on the device'), stufenName(w, spr()))); };
  document.addEventListener('change', (ev) => { if (ev.target && ev.target.id === 'sr-test-sprache') { T.sprache = ev.target.value; T.nr = 0; T.zeilen = []; zeichne(); } });

  freigebenImHintergrund(document);
  /** Nach einem Neustart während der Mikrofon-Frage: Testfeld wieder öffnen. */
  const weiter = (w) => { if (w && w.wo === 'testfeld') T.offen = true; };
  return { thema, diktatWahl, moeglich, stand, geladeneStufe, mikro, bedeutungBereit, bedeutungLiegtDa, weiter, wegJetzt };
}
