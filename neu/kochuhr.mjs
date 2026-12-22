// Kochuhr (Klaus 22.12.2026, Entwurf „Kochuhr Entwurf“ v4 freigegeben: „Perfekt, genau so“). Stoppuhr oder Wecker mit zwei Phasen,
// Zubereitung und Kochen. Wird erst geladen, wenn jemand das Uhr-Symbol antippt oder eine Uhr schon läuft (der Start bleibt, wie er war).
//  · Neben den Personen (Rezept und Kochansicht): bei 0 nur das Uhr-Symbol; sonst EINE Pille – links das Symbol (große Uhr auf/zu),
//    rechts die Ziffern (Start/Stopp der aktiven Phase).
//  · Große Uhr über den ganzen Schirm: zwei Hälften, ein Tipp startet die eine und hält die andere an; ↺ mit Rückgängig; „Fertig · Zeit
//    übernehmen“ schreibt r.zeiten = { zubereitung, kochen } (Minuten) und prepTime = Summe ins Rezept.
//  · Zahnrad: Stoppuhr oder Wecker, Weckzeiten, Aussehen (Farben der App, Klar, Nacht, Küche), Klingelton, Lautstärke (wirkt sofort).
//  · Wecker: ist die Zeit um, geht die große Uhr auf, blinkt rot und klingelt, bis „Aus“ getippt wird.
//  · Unterwegs schwebt die Pille über jeder Ansicht, ziehbar, „In den Hintergrund“ / „Nach vorn“.
//  · Gemerkt wird der Startzeitpunkt, nicht gezählte Ticks: die Zeit läuft über Ansichtswechsel, Neuladen und eine zugeklappte App weiter.
//  · APK: Plugin „Kochuhr“ (paket/android/KochuhrPlugin.java.vorlage) – Klingel auf dem Wecker-Kanal, Weckton des Handys, Bildschirm an,
//    Meldung mit Ton zur Endzeit, wenn die App im Hintergrund ist. Windows: Fenster nach vorn (app://paket/_vorn). Browser: Wake Lock.
// Der Schritt-Wecker der Kochansicht (k-timer) bleibt davon unberührt.

export const PHASEN = ['vor', 'koch'];
export const LOOKS = ['app', 'klar', 'nacht', 'kueche'];
export const TOENE = ['alarm', 'glocke', 'gong', 'kuckuck', 'sanft'];
export const WECK_VOR = [5, 10, 15, 20, 30], WECK_KOCH = [10, 20, 30, 45, 60, 90, 120];
export const VORGABE = () => ({ t: { vor: 0, koch: 0 }, phase: 'vor', lauf: false, ab: 0, modus: 'stopp', weck: { vor: 20, koch: 45 }, look: 'app', ton: 'alarm', vol: 50, pos: null, hinten: false, uid: null, klingelt: false, wachAn: true });
/** Lautstärke 0–100 → Verstärkung (wie im Entwurf: (vol/100)² · 0,9 – der Regler fühlt sich so gleichmäßig an). */
export const verstaerkung = (vol) => Math.pow(Math.max(0, Math.min(100, +vol || 0)) / 100, 2) * 0.9;
/** Millisekunden → „05:07“ bzw. „1:23:45“. */
export function uhrText(ms) {
  const s = Math.floor(Math.max(0, ms) / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60, p = (n) => String(n).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(x)}` : `${p(m)}:${p(x)}`;
}
/** Zustand aus dem Speicher in die erwartete Form bringen (fremde Werte fallen auf die Vorgabe). */
export function glaetten(k) {
  const v = VORGABE(), z = k && typeof k === 'object' ? k : {}, zahl = (x, d) => (Number.isFinite(+x) && +x >= 0 ? +x : d);
  return { ...v, ...z, t: { vor: zahl(z.t?.vor, 0), koch: zahl(z.t?.koch, 0) }, weck: { vor: zahl(z.weck?.vor, 20) || 20, koch: zahl(z.weck?.koch, 45) || 45 },
    phase: PHASEN.includes(z.phase) ? z.phase : 'vor', modus: z.modus === 'wecker' ? 'wecker' : 'stopp', look: LOOKS.includes(z.look) ? z.look : 'app',
    ton: TOENE.includes(z.ton) || z.ton === 'geraet' ? z.ton : 'alarm', vol: Math.min(100, zahl(z.vol, 50)), lauf: !!z.lauf, ab: zahl(z.ab, 0), klingelt: !!z.klingelt, hinten: !!z.hinten, wachAn: z.wachAn !== false };
}
/** Gemessene Zeit einer Phase (aus dem Startzeitpunkt gerechnet). */
export const gemessen = (k, p, jetzt = Date.now()) => k.t[p] + (k.lauf && k.phase === p ? Math.max(0, jetzt - k.ab) : 0);
/** Was die Ziffern zeigen: Stoppuhr die gemessene Zeit, Wecker die Restzeit. */
export const anzeige = (k, p, jetzt = Date.now()) => (k.modus === 'wecker' ? k.weck[p] * 60000 - gemessen(k, p, jetzt) + 999 : gemessen(k, p, jetzt));
export const aktiv = (k) => !!(k && (k.lauf || k.t.vor > 0 || k.t.koch > 0 || k.klingelt));

/* Klingelmuster (aus dem Entwurf): je Ton ein Takt von etwa einer Sekunde. Alarm ist ausdrücklich gewollt und sehr laut. */
export const MUSTER = {
  alarm: (A, g, t) => { for (let i = 0; i < 3; i++) { const o = A.createOscillator(); o.type = 'square'; o.frequency.value = i % 2 ? 1320 : 880; o.connect(g); o.start(t + i * 0.18); o.stop(t + i * 0.18 + 0.14); } },
  glocke: (A, g, t) => { for (const [fq, a] of [[1046, 1], [2093, 0.5], [3136, 0.25]]) { const o = A.createOscillator(), e = A.createGain(); o.type = 'sine'; o.frequency.value = fq; e.gain.setValueAtTime(a, t); e.gain.exponentialRampToValueAtTime(0.001, t + 0.85); o.connect(e); e.connect(g); o.start(t); o.stop(t + 0.9); } },
  gong: (A, g, t) => { for (const [fq, a] of [[196, 1], [293, 0.6], [392, 0.35]]) { const o = A.createOscillator(), e = A.createGain(); o.type = 'sine'; o.frequency.value = fq; e.gain.setValueAtTime(a, t); e.gain.exponentialRampToValueAtTime(0.001, t + 0.88); o.connect(e); e.connect(g); o.start(t); o.stop(t + 0.9); } },
  kuckuck: (A, g, t) => { for (const [fq, d] of [[659, 0], [523, 0.28]]) { const o = A.createOscillator(), e = A.createGain(); o.type = 'triangle'; o.frequency.value = fq; e.gain.setValueAtTime(1, t + d); e.gain.exponentialRampToValueAtTime(0.001, t + d + 0.24); o.connect(e); e.connect(g); o.start(t + d); o.stop(t + d + 0.26); } },
  sanft: (A, g, t) => { for (const d of [0, 0.25]) { const o = A.createOscillator(), e = A.createGain(); o.type = 'sine'; o.frequency.value = 988; e.gain.setValueAtTime(0.6, t + d); e.gain.exponentialRampToValueAtTime(0.001, t + d + 0.18); o.connect(e); e.connect(g); o.start(t + d); o.stop(t + d + 0.2); } },
};
/** Ein Takt eines Tons als WAV (16 bit, mono), für den Wecker-Kanal in der APK. */
export async function tonWav(art, rate = 22050) {
  const Off = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext; if (!Off) return null;
  const A = new Off(1, rate, rate), g = A.createGain(); g.gain.value = 0.9; g.connect(A.destination); (MUSTER[art] || MUSTER.alarm)(A, g, 0.02);
  const b = (await A.startRendering()).getChannelData(0), n = b.length, d = new DataView(new ArrayBuffer(44 + n * 2)), s = (o, t) => { for (let i = 0; i < t.length; i++) d.setUint8(o + i, t.charCodeAt(i)); };
  s(0, 'RIFF'); d.setUint32(4, 36 + n * 2, true); s(8, 'WAVE'); s(12, 'fmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, rate, true); d.setUint32(28, rate * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); s(36, 'data'); d.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) d.setInt16(44 + i * 2, Math.max(-1, Math.min(1, b[i])) * 0x7fff, true);
  let bin = ''; const u = new Uint8Array(d.buffer); for (let i = 0; i < u.length; i += 0x8000) bin += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(bin);
}

export function stilLaden(fassung = '') {
  const da = document.getElementById('uhr-stil'); if (da) return da.dataset.fertig ? Promise.resolve() : new Promise((ok) => da.addEventListener('load', ok, { once: true }));
  const l = document.createElement('link'); l.id = 'uhr-stil'; l.rel = 'stylesheet'; l.href = new URL('./kochuhr.css', import.meta.url).href.split('?')[0] + (fassung ? '?v=' + fassung : '');
  return new Promise((ok) => { const fertig = () => { l.dataset.fertig = '1'; ok(); }; l.addEventListener('load', fertig, { once: true }); l.addEventListener('error', fertig, { once: true }); document.head.appendChild(l); });
}

const bruecke = () => { try { const c = globalThis.Capacitor; return (c?.isNativePlatform?.() && c.Plugins?.Kochuhr) || null; } catch { return null; } };
const huelle = () => location.protocol === 'app:';

export function kochuhr(app) {
  const { L, esc, ic, A, sichern, melde, zeichne, kochZeichnen, rezept, zeig, fuelle, minText, dauerText, rezeptZeitSetzen } = app;
  const E = () => app.E();
  const k = () => (E().kochuhr = glaetten(E().kochuhr));
  let K = k(); const Kneu = () => (K = k());
  const name = (p) => (p === 'vor' ? L('Zubereitung', 'Preparation') : L('Kochen', 'Cooking'));
  const lookName = { app: L('Anzeige (Farben der App)', 'Display (app colours)'), klar: L('Klar', 'Clear'), nacht: L('Nacht', 'Night'), kueche: L('Küche', 'Kitchen') };
  const tonName = { alarm: L('Alarm (sehr laut)', 'Alarm (very loud)'), glocke: L('Glocke', 'Bell'), gong: L('Gong', 'Gong'), kuckuck: L('Kuckuck', 'Cuckoo'), sanft: L('Sanftes Piepen', 'Gentle beep'), geraet: L('Weckton des Handys', 'Phone alarm sound') };
  const U = { offen: false, blatt: null, uhr: null, wach: null, ton: null, test: null, gezogen: 0, laengen: '' };
  /* Schritt-Wecker der Kochansicht (E.schrittUhr, gesetzt von der App): gezählt aus dem Endzeitpunkt, geklingelt über dieselbe Klingel. */
  const SW = () => E().schrittUhr || null;
  const swLauf = () => !!SW()?.ende, swKlingelt = () => !!SW()?.klingelt;
  const swText = () => { const w = SW(); if (!w?.ende) return ''; const s = Math.max(0, Math.ceil((w.ende - Date.now()) / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

  /* ---------- Zeit ---------- */
  const speichern = () => { E().kochuhr = K; sichern(true); };
  function halt() { if (K.lauf) { K.t[K.phase] += Math.max(0, Date.now() - K.ab); K.lauf = false; } }
  function start(p) { halt(); K.phase = p; K.ab = Date.now(); K.lauf = true; tonBereit(); }
  function geaendert() { speichern(); wachSetzen(); planSetzen(); laufen(); zeichneAlles(); }

  /* ---------- Darstellung ---------- */
  const zif = (p, wo) => `<span class="uhr-zif" data-uhr-z="${wo}">${uhrText(anzeige(K, p))}</span>`;
  /** Der Knopf neben den Personen: bei 0 nur das Symbol, sonst die Pille. */
  function knopf(wo = 'rezept') {
    Kneu();
    if (!aktiv(K)) return `<button class="uhr-sym" data-a="uhr-gross" data-wo="${wo}" aria-label="${esc(L('Kochuhr öffnen', 'Open the kitchen timer'))}" title="${esc(L('Kochuhr', 'Kitchen timer'))}">${ic('kochuhr')}</button>`;
    return pille(wo);
  }
  function pille(wo) {
    return `<div class="uhr-pille${K.lauf ? ' lauft' : ''}${K.klingelt ? ' klingelt' : ''}" role="group" aria-label="${esc(L('Kochuhr', 'Kitchen timer'))}" data-wo="${wo}"><button class="uhr-p-sym" data-a="uhr-gross" data-wo="${wo}" title="${esc(L('Tipp: groß · Doppeltipp: Zubereitung/Kochen wechseln', 'Tap: large · double tap: switch preparation/cooking'))}" aria-label="${esc((U.offen ? L('Große Uhr schließen', 'Close the large timer') : L('Große Uhr öffnen', 'Open the large timer')) + ' · ' + L('Tipp: groß · Doppeltipp: Zubereitung/Kochen wechseln', 'Tap: large · double tap: switch preparation/cooking'))}">${ic('kochuhr')}</button><button class="uhr-p-zeit" data-a="uhr-zeit" aria-label="${esc(fuelle(K.lauf ? L('{0} läuft – anhalten', '{0} running – stop') : L('{0} starten', 'Start {0}'), name(K.phase)))}">${zif(K.phase, 'pille')}<small class="uhr-p-lang">${esc(name(K.phase))}${K.modus === 'wecker' ? ' · ' + esc(L('Wecker', 'Alarm')) : ''}</small><small class="uhr-p-kurz" aria-hidden="true">${esc(K.phase === 'vor' ? L('Zub.', 'Prep') : L('Kochen', 'Cooking'))}</small></button></div>`;
  }
  /** Pille in der Knopfgruppe am Rezept (Klaus 22.12.2026, Tab S6: „sprang nicht sofort an die Position hinter den Personen, hat sich nicht verkleinert …
   *  hat eine neue Zeile eröffnet“): immer kompakt („eng“, Kürzel); steht sie damit nicht in der Zeile der Personen oder wird es eine dritte Zeile,
   *  noch enger (nur Ziffern). Bis 0.41.0 griff „eng“ erst ab drei Zeilen – eine Pille allein in Zeile 2 blieb groß. Gemessen, nicht geraten. */
  function zeilenPruefen() {
    for (const g of document.querySelectorAll('#main .rz-aktion')) {
      const p = g.querySelector('.uhr-pille'); if (!p) continue;
      beobachten(g);
      const sicht = () => [...g.children].filter((c) => c.offsetParent !== null), zeilen = () => new Set(sicht().map((c) => Math.round(c.getBoundingClientRect().top))).size;
      const po = g.querySelector('.portion'), daneben = () => !po || Math.abs(p.getBoundingClientRect().top - po.getBoundingClientRect().top) < 3;
      p.classList.remove('enger'); p.classList.add('eng'); p.style.minHeight = '';
      if (zeilen() > 2 || !daneben()) p.classList.add('enger');
      /* Passt sie wirklich nicht neben die Personen, bricht sie um – dann aber so hoch wie der Personen-Knopf, nicht flacher und nicht höher */
      if (po && !daneben()) p.style.minHeight = po.offsetHeight + 'px';
    }
  }
  /* Einpassen nicht nur beim resize des Fensters: auch wenn die Gruppe selbst ihre Breite ändert (geteilter Bildschirm, Seitenleiste), wenn die Schrift
     nachgeladen ist und wenn die App zurück in den Vordergrund kommt. */
  const RO = globalThis.ResizeObserver ? new ResizeObserver(() => requestAnimationFrame(zeilenPruefen)) : null, beobachtet = new WeakSet();
  function beobachten(g) { if (RO && !beobachtet.has(g)) { beobachtet.add(g); RO.observe(g); } }
  document.fonts?.ready?.then(() => zeilenPruefen());
  /* Die schwebende Uhr folgt dem Kopf bzw. der Seitenleiste, auch wenn diese erst nach dem Größenwechsel breiter wird (Übergang, Ziehen der Breite). */
  if (globalThis.ResizeObserver) { const kopf = document.getElementById('kopf'); if (kopf) new ResizeObserver(() => { const f = document.getElementById('uhr-flieg'); if (f) platzieren(f); }).observe(kopf); }
  const inZeile = () => !!document.querySelector('#main .uhr-pille, #kochort .uhr-pille');
  /** Schwebende Pille: läuft eine Uhr und steht sie nicht schon in der Zeile, schwebt sie über der Ansicht. */
  function schweben() {
    let f = document.getElementById('uhr-flieg');
    if (!aktiv(K) || inZeile() || U.offen) { f?.remove(); return; }
    if (!f) { f = document.createElement('div'); f.id = 'uhr-flieg'; document.body.appendChild(f); }
    f.className = 'uhr-flieg' + (K.hinten ? ' hinten' : '');
    f.innerHTML = pille('flieg') + `<button class="uhr-hinten" data-a="uhr-hinten" aria-pressed="${K.hinten}">${esc(K.hinten ? L('Nach vorn', 'To the front') : L('In den Hintergrund', 'To the background'))}</button>`;
    platzieren(f);
  }
  function platzieren(f) {
    const vw = innerWidth, vh = innerHeight;
    if (K.pos && Number.isFinite(K.pos.x) && Number.isFinite(K.pos.y)) {
      /* bottom:auto ist der Riegel gegen das Oval (Tab S6, geteilter Bildschirm): mit top UND dem bottom aus dem CSS wurde der Kasten gestreckt */
      f.style.bottom = 'auto'; const w = f.offsetWidth, h = f.offsetHeight;
      f.style.left = Math.round(Math.max(4, Math.min(vw - w - 4, K.pos.x * vw))) + 'px'; f.style.top = Math.round(Math.max(4, Math.min(vh - h - 4, K.pos.y * vh))) + 'px'; }
    else {   /* Vorgabe: unten links über Toast und unterer Leiste (CSS); am breiten Schirm neben der Seitenleiste, nicht auf ihr */
      f.style.top = ''; f.style.bottom = ''; f.style.left = '';
      const k = document.getElementById('kopf')?.getBoundingClientRect();
      if (k && k.height > vh / 2 && k.left < 40 && k.right < vw / 2) f.style.left = Math.round(k.right + 10) + 'px';
    }
  }
  const titel = () => (K.klingelt ? L('Die Zeit ist um!', 'Time is up!') : K.modus === 'wecker' ? L('Kochuhr · Wecker', 'Kitchen timer · Alarm') : L('Kochuhr · Stoppuhr', 'Kitchen timer · Stopwatch'));
  function grossHtml() {
    const r = K.uid && rezept(K.uid), haelfte = (p) => { const an = K.lauf && K.phase === p;
      return `<button class="uhr-h" data-a="uhr-haelfte" data-k="${p}" aria-pressed="${an}"><span class="uhr-n">${esc(name(p))}</span>${zif(p, p)}<span class="uhr-z">${esc(an ? L('läuft · Tipp hält an', 'running · tap to stop') : K.modus === 'wecker' ? fuelle(L('Wecker {0} Min · Tipp startet', 'Alarm {0} min · tap to start'), K.weck[p]) : L('Tipp startet', 'Tap to start'))}</span></button>`; };
    return `<div class="uhr-kopf"><button class="uhr-rund" data-a="uhr-zu" aria-label="${esc(L('Uhr verkleinern', 'Make the timer small'))}">${ic('kochuhr')}</button><h2><span>${esc(titel())}</span>${r ? `<small>${esc(zeig(r).name)}</small>` : ''}</h2><button class="uhr-rund" data-a="uhr-zu" aria-label="${esc(L('Verkleinern', 'Make small'))}" title="${esc(L('Verkleinern', 'Make small'))}">${ic('verkleinern')}</button><button class="uhr-rund" data-a="uhr-einst" aria-label="${esc(L('Einstellungen der Kochuhr', 'Kitchen timer settings'))}" aria-expanded="${U.blatt === 'einst'}">${ic('einst')}</button></div>
      <div class="uhr-haelften">${PHASEN.map(haelfte).join('')}</div>
      <div class="uhr-fuss">${K.klingelt ? `<button class="uhr-aus" data-a="uhr-aus">${esc(L('Aus', 'Off'))}</button>` : `<span class="uhr-summe">${esc(L('Zusammen', 'Together'))} <span class="uhr-zif-k" data-uhr-z="sum">${uhrText(gemessen(K, 'vor') + gemessen(K, 'koch'))}</span></span><button class="uhr-knopf" data-a="uhr-null" aria-label="${esc(L('Beide auf null', 'Both to zero'))}" title="${esc(L('Beide auf null', 'Both to zero'))}">↺</button><button class="uhr-knopf voll" data-a="uhr-fertig">${esc(L('Fertig · Zeit übernehmen', 'Done · use the time'))}</button>`}</div>${U.blatt ? blattHtml() : ''}`;
  }
  const chip = (attr, an, txt) => `<button class="uhr-chip" ${attr} aria-pressed="${an}">${txt}</button>`;
  function hinweisHintergrund() {
    if (bruecke()) return L('Ist die App im Hintergrund, meldet Android die Zeit mit Ton. Solange eine Uhr läuft, bleibt der Bildschirm an.', 'When the app is in the background, Android announces the time with a sound. While a timer runs, the screen stays on.');
    if (huelle()) return L('Ist das Fenster im Hintergrund, kommt es zur Zeit nach vorn und klingelt.', 'When the window is in the background, it comes to the front at the time and rings.');
    return L('Im Browser klingelt die Uhr nur zuverlässig, solange die App offen und vorn ist. Im Hintergrund kommt der Ton oft erst, wenn du zurückkommst. Der Bildschirm bleibt an, wenn der Browser es kann.', 'In the browser the timer only rings reliably while the app is open and in front. In the background the sound often comes only when you return. The screen stays on if the browser can do it.');
  }
  /** Abschnitt „Standby“ (Klaus 22.12.2026: „die Uhr soll laufen, auch wenn das Tablet oder Handy in Standby geht … Irgendwie muss es da eine
   *  Einstellung geben“). Die Zeit läuft ohnehin weiter (Startzeitpunkt); hier geht es um den Bildschirm und darum, ob der Wecker durchkommt. */
  function standbyHtml() {
    const P = bruecke(), r = U.rechte;
    const satz = P ? L('Die Uhr läuft auch im Standby weiter und klingelt zur Zeit.', 'The timer keeps running in standby and rings on time.')
      : huelle() ? L('Die Uhr läuft auch im Standby weiter. Solange eine Uhr läuft, geht der PC nicht in den Standby.', 'The timer keeps running in standby. While a timer runs, the PC does not go into standby.')
      : L('Die Zeit läuft im Standby weiter. Im Browser kann das Gerät im Standby den Ton verhindern; dafür die App installieren.', 'The time keeps running in standby. In the browser the device can block the sound in standby; install the app for that.');
    const zeile = (ok, ja, nein, knopf) => `<p class="uhr-recht ${ok ? 'ja' : 'nein'}" data-uhr-recht="${ok ? 'ja' : 'nein'}">${ok ? '✓ ' + esc(ja) : '✗ ' + esc(nein)}</p>${ok ? '' : knopf}`;
    const rechte = P && r ? zeile(r.genau, L('Genaue Wecker erlaubt', 'Exact alarms allowed'), L('Genaue Wecker nicht erlaubt: Android kann den Wecker im Standby um Minuten verschieben.', 'Exact alarms not allowed: Android may delay the alarm in standby by minutes.'), `<div class="uhr-chips"><button class="uhr-chip voll" data-a="uhr-genau">${esc(L('Genaue Wecker erlauben', 'Allow exact alarms'))}</button></div>`)
        + zeile(r.akku, L('Von der Akku-Optimierung ausgenommen', 'Excluded from battery optimisation'), L('Manche Geräte beenden Apps im Standby trotzdem. Bleibt der Wecker aus, diese App von der Akku-Optimierung ausnehmen.', 'Some devices still stop apps in standby. If the alarm does not come, exclude this app from battery optimisation.'), `<div class="uhr-chips"><button class="uhr-chip" data-a="uhr-akku">${esc(L('Im Hintergrund weiterlaufen lassen', 'Let it keep running in the background'))}</button></div>`)
        + (r.meldung ? '' : `<p class="uhr-recht nein" data-uhr-recht="nein">✗ ${esc(L('Meldungen nicht erlaubt: im Hintergrund kommt dann kein Ton. Android fragt beim nächsten Start einer Uhr.', 'Notifications not allowed: no sound in the background then. Android asks the next time a timer starts.'))}</p>`) : '';
    return `<section id="uhr-standby"><h4>${esc(L('Standby', 'Standby'))}</h4><div class="uhr-chips">${chip('data-a="uhr-wach-an"', K.wachAn, esc(L('Bildschirm anlassen, solange die Uhr läuft', 'Keep the screen on while the timer runs')))}</div>
      ${K.wachAn ? '' : `<p class="uhr-hin">${esc(L('Aus: das Gerät darf in den Standby gehen. Die Uhr läuft trotzdem weiter und weckt.', 'Off: the device may go into standby. The timer still keeps running and wakes you.'))}</p>`}
      <p class="uhr-hin" id="uhr-standby-satz">${esc(satz)}</p>${rechte}</section>`;
  }
  function rechteHolen() { const P = bruecke(); if (!P?.rechte) return; P.rechte().then((r) => { U.rechte = r || null; if (U.offen && U.blatt === 'einst') grossZeichnen(); }).catch(() => {}); }
  function blattHtml() {
    if (U.blatt === 'einst') return `<div class="uhr-blatt" role="dialog" aria-label="${esc(L('Einstellungen der Kochuhr', 'Kitchen timer settings'))}"><div class="uhr-b-kopf"><h3>${esc(L('Einstellungen', 'Settings'))}</h3><button class="uhr-knopf" data-a="uhr-blatt-zu">${esc(L('Fertig', 'Done'))}</button></div>
      <section><h4>${esc(L('Art', 'Type'))}</h4><div class="uhr-chips">${chip('data-a="uhr-modus" data-m="stopp"', K.modus === 'stopp', esc(L('Stoppuhr', 'Stopwatch')))}${chip('data-a="uhr-modus" data-m="wecker"', K.modus === 'wecker', esc(L('Wecker', 'Alarm')))}</div></section>
      ${K.modus === 'wecker' ? `<section><h4>${esc(L('Weckzeit Zubereitung', 'Alarm time preparation'))}</h4><div class="uhr-chips">${WECK_VOR.map((m) => chip(`data-a="uhr-weck" data-k="vor" data-m="${m}"`, K.weck.vor === m, esc(minText(m)))).join('')}</div><h4>${esc(L('Weckzeit Kochen', 'Alarm time cooking'))}</h4><div class="uhr-chips">${WECK_KOCH.map((m) => chip(`data-a="uhr-weck" data-k="koch" data-m="${m}"`, K.weck.koch === m, esc(minText(m)))).join('')}</div></section>` : ''}
      <section><h4>${esc(L('Aussehen', 'Appearance'))}</h4><div class="uhr-chips">${LOOKS.map((x) => chip(`data-a="uhr-look" data-l="${x}"`, K.look === x, esc(lookName[x]))).join('')}</div></section>
      <section><h4>${esc(L('Klingelton', 'Ringtone'))}</h4><div class="uhr-chips">${[...TOENE, ...(bruecke() ? ['geraet'] : [])].map((x) => chip(`data-a="uhr-ton" data-t="${x}"`, K.ton === x, esc(tonName[x]))).join('')}</div>
       <label class="uhr-laut" for="uhr-vol"><span>${esc(L('Lautstärke', 'Volume'))}</span><b id="uhr-vol-z">${K.vol} %</b></label><input id="uhr-vol" class="uhr-regler" type="range" min="0" max="100" step="5" value="${K.vol}" aria-label="${esc(L('Lautstärke der Klingel', 'Volume of the ring'))}">
       <div class="uhr-chips"><button class="uhr-chip" data-a="uhr-test">${esc(L('Klingel testen', 'Test the ring'))}</button><button class="uhr-chip" data-a="uhr-test-stopp">${esc(L('Stopp', 'Stop'))}</button></div>
       <p class="uhr-hin">${esc(L('Der Regler wirkt sofort, auch während es klingelt.', 'The slider works at once, also while it rings.'))}${bruecke() ? ' ' + esc(L('Dazu kommt die Lautstärke für Wecker am Handy.', 'The phone’s alarm volume applies as well.')) : ''}</p></section>
      <section><h4>${esc(L('Im Hintergrund', 'In the background'))}</h4><p class="uhr-hin" id="uhr-hin-hg">${esc(hinweisHintergrund())}</p></section>
      ${standbyHtml()}</div>`;
    const v = Math.round(gemessen(K, 'vor') / 60000), c = Math.round(gemessen(K, 'koch') / 60000), r = K.uid && rezept(K.uid);
    const bisher = r ? (r.zeiten ? fuelle(L('{0} ({1} Zubereitung, {2} Kochen)', '{0} ({1} preparation, {2} cooking)'), dauerText(r.prepTime || 0), dauerText(r.zeiten.zubereitung), dauerText(r.zeiten.kochen)) : r.prepTime ? dauerText(r.prepTime) : L('keine Zeit', 'no time')) : '';
    return `<div class="uhr-blatt" role="dialog" aria-label="${esc(L('Zeit übernehmen', 'Use the time'))}"><div class="uhr-b-kopf"><h3>${esc(r ? fuelle(L('Ins Rezept „{0}“ übernehmen?', 'Use it in the recipe “{0}”?'), zeig(r).name) : L('Ins Rezept übernehmen?', 'Use it in the recipe?'))}</h3></div>
      <form class="uhr-felder" data-form="uhr-uebernehmen"><label>${esc(L('Zubereitung', 'Preparation'))}<input class="feld" name="vor" type="number" min="0" max="9999" inputmode="numeric" value="${v}"></label><label>${esc(L('Kochen', 'Cooking'))}<input class="feld" name="koch" type="number" min="0" max="9999" inputmode="numeric" value="${c}"></label></form>
      <p class="uhr-hin">${esc(L('Minuten, von Hand änderbar.', 'Minutes, can be changed by hand.'))}${r ? ' ' + esc(fuelle(L('Bisher im Rezept: {0}.', 'So far in the recipe: {0}.'), bisher)) : ''}</p>
      <div class="uhr-chips"><button class="uhr-chip voll" data-a="uhr-ja" ${r ? '' : 'disabled'}>${esc(L('Übernehmen', 'Apply'))}</button><button class="uhr-chip" data-a="uhr-neu">${esc(L('Neu messen', 'Measure again'))}</button><button class="uhr-chip" data-a="uhr-blatt-zu">${esc(L('Nicht übernehmen', 'Don’t use it'))}</button></div>${r ? '' : `<p class="uhr-hin">${esc(L('Das Rezept gibt es nicht mehr.', 'The recipe no longer exists.'))}</p>`}</div>`;
  }
  function grossZeichnen() {
    let g = document.getElementById('uhr-gross');
    if (!U.offen) { g?.remove(); return; }
    if (!g) { g = document.createElement('div'); g.id = 'uhr-gross'; g.setAttribute('role', 'dialog'); g.setAttribute('aria-modal', 'true'); document.body.appendChild(g); }
    const scroll = g.querySelector('.uhr-blatt')?.scrollTop || 0;
    g.className = 'uhr-gross' + (K.klingelt ? ' klingelt' : ''); g.dataset.look = K.look; g.setAttribute('aria-label', titel());
    g.innerHTML = grossHtml(); const b = g.querySelector('.uhr-blatt'); if (b) b.scrollTop = scroll;
    U.laengen = ''; passen();
  }
  function zeichneAlles() {
    grossZeichnen();
    document.querySelectorAll('#main .uhr-sym, #main .uhr-pille, #kochort .uhr-sym, #kochort .uhr-pille').forEach((el) => { const wo = el.dataset.wo || 'rezept'; el.outerHTML = knopf(wo); });
    schweben(); zeilenPruefen();
  }
  /** Die großen Ziffern so groß wie möglich, ohne abgeschnitten zu werden (auch „1:23:45“ und mit Androids vergrößerter Schrift). */
  function passen() {
    for (const z of document.querySelectorAll('#uhr-gross .uhr-h .uhr-zif')) {
      const h = z.parentElement; z.style.fontSize = '';
      for (let i = 0; i < 5; i++) {
        const cs = getComputedStyle(h), breite = h.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        const andere = [...h.children].filter((x) => x !== z).reduce((s, x) => s + x.offsetHeight, 0) + parseFloat(cs.rowGap || 0) * 2;
        const hoehe = h.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - andere;
        const r = Math.min(breite / Math.max(1, z.scrollWidth), hoehe / Math.max(1, z.offsetHeight));
        if (r >= 1) break;
        z.style.fontSize = Math.max(14, (parseFloat(z.style.fontSize) || parseFloat(getComputedStyle(z).fontSize)) * r * 0.96) + 'px';
      }
    }
  }
  addEventListener('resize', () => { if (U.offen) passen(); zeilenPruefen(); const f = document.getElementById('uhr-flieg'); if (f) platzieren(f); });   /* nach einem Größenwechsel zurück ins Fenster */

  /* ---------- Takt: nur, solange etwas läuft, klingelt oder die große Uhr offen ist ---------- */
  function laufen() { const n = K.lauf || K.klingelt || U.offen || swLauf() || swKlingelt(); if (n && !U.uhr) U.uhr = setInterval(takt, 250); if (!n && U.uhr) { clearInterval(U.uhr); U.uhr = null; } }
  function takt() {
    schrittTakt();
    if (K.modus === 'wecker' && K.lauf && gemessen(K, K.phase) >= K.weck[K.phase] * 60000) { halt(); K.t[K.phase] = K.weck[K.phase] * 60000; klingeln(); return; }
    let laengen = '';
    for (const z of document.querySelectorAll('[data-uhr-z]')) { const w = z.dataset.uhrZ, t = w === 'sum' ? uhrText(gemessen(K, 'vor') + gemessen(K, 'koch')) : uhrText(anzeige(K, PHASEN.includes(w) ? w : K.phase)); if (z.textContent !== t) z.textContent = t; if (PHASEN.includes(w)) laengen += t.length; }
    if (U.offen && laengen !== U.laengen) { U.laengen = laengen; passen(); }
    const pl = document.querySelector('#main .rz-aktion [data-uhr-z="pille"]')?.textContent.length || 0; if (pl !== U.pilleLaenge) { U.pilleLaenge = pl; zeilenPruefen(); }
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { requestAnimationFrame(() => { zeilenPruefen(); const f = document.getElementById('uhr-flieg'); if (f) platzieren(f); }); if (U.blatt === 'einst') rechteHolen(); takt(); wachSetzen(); planSetzen(); if ((K.klingelt || swKlingelt()) && !U.ton) klingel(true); } else planSetzen(); });

  /* ---------- Schritt-Wecker ---------- */
  function schrittTakt() {
    const w = SW(); if (!w?.ende) return;
    if (Date.now() >= w.ende) { schrittKlingeln(); return; }
    const t = swText(); for (const z of document.querySelectorAll('[data-schritt-z]')) if (z.textContent !== t) z.textContent = t;
  }
  function schrittKlingeln() {
    const w = SW(); if (!w) return; E().schrittUhr = { ...w, ende: 0, klingelt: true }; sichern(true); wachSetzen(); planSetzen(); laufen(); kochZeichnen(); schrittFlieg();
    if (!bruecke() || document.visibilityState !== 'hidden') klingel(true);   /* APK im Hintergrund: dort klingelt die Meldung von Android */
    huelle() && fetch('/_vorn', { method: 'POST' }).catch(() => null);   /* Windows: Fenster nach vorn (anders geschrieben als in klingeln(), damit jede Zeile ihre eigene Probe hat) */
    melde(L('Die Zeit ist um.', 'Time is up.'), L('Aus', 'Off'), schrittAus);
  }
  function schrittAus() { if (SW()) { E().schrittUhr = null; sichern(true); } schritt(); kochZeichnen(); }
  /** Klingelt der Schritt-Wecker, und sein Knopf steht nicht im Bild (andere Ansicht, nach einem Neuladen): ein „Aus“, das bleibt. */
  function schrittFlieg() {
    let f = document.getElementById('schritt-aus'); const sichtbar = !!document.querySelector('#kochort .k-timer.klingelt');
    if (!swKlingelt() || sichtbar) { f?.remove(); return; }
    if (!f) { f = document.createElement('div'); f.id = 'schritt-aus'; f.className = 'schritt-aus'; f.setAttribute('role', 'alert'); document.body.appendChild(f); }
    f.innerHTML = `<span>${esc(L('Schritt-Wecker: Die Zeit ist um.', 'Step timer: time is up.'))}</span><button data-a="schritt-aus">${esc(L('Aus', 'Off'))}</button>`;
  }
  /** Von der App gerufen, wenn der Schritt-Wecker gestartet, gestoppt oder umgestellt wurde. */
  function schritt() { if (swLauf()) tonBereit(); if (U.ton && !swKlingelt() && !K.klingelt) klingel(false);   /* „Aus“ am Knopf, im Toast oder im Hinweis: die gemeinsame Klingel hört auf, wenn sonst nichts klingelt */
    wachSetzen(); planSetzen(); laufen(); schrittTakt(); schrittFlieg(); }

  /* ---------- Ton ---------- */
  function tonBereit() { try { if (!U.ctx) U.ctx = new (globalThis.AudioContext || globalThis.webkitAudioContext)(); U.ctx.resume?.(); } catch { U.ctx = null; } }
  async function klingel(an, art = K.ton) {
    const P = bruecke();
    if (!an) { if (U.ton) { clearInterval(U.ton.u); try { U.ton.g.disconnect(); } catch { /* schon weg */ } U.ton = null; } if (P) P.stopp?.().catch(() => {}); return; }
    if (U.ton) return;
    if (P) {   /* APK: auf dem Wecker-Kanal über Android (eigene Töne als WAV, „Weckton des Handys“ aus dem System) */
      const marke = U.tonMarke = {}; U.ton = { u: null, g: null, apk: true };
      try { const b64 = art === 'geraet' ? '' : await tonWav(art); if (U.tonMarke !== marke) return; await P.klingel({ art: art === 'geraet' ? 'geraet' : 'eigen', b64, lautstaerke: verstaerkung(K.vol) }); return; } catch { if (U.tonMarke !== marke) return; U.ton = null; }
    }
    if (art === 'geraet') art = 'alarm';
    try { tonBereit(); const A = U.ctx; if (!A) return; const g = A.createGain(); g.gain.value = verstaerkung(K.vol); g.connect(A.destination); const spiel = () => (MUSTER[art] || MUSTER.alarm)(A, g, A.currentTime + 0.02); spiel(); U.ton = { u: setInterval(spiel, 1000), g }; } catch { U.ton = null; }
    navigator.vibrate?.([400, 200, 400]);
  }
  function lautSetzen(v) {
    K.vol = Math.max(0, Math.min(100, Math.round(+v || 0))); const z = document.getElementById('uhr-vol-z'); if (z) z.textContent = K.vol + ' %';
    if (U.ton?.g) U.ton.g.gain.value = verstaerkung(K.vol); if (U.ton?.apk) bruecke()?.lautstaerke?.({ wert: verstaerkung(K.vol) }).catch(() => {});
    speichern();
  }
  function klingeln() {
    K.klingelt = true; U.offen = true; U.blatt = null; speichern(); wachSetzen(); planSetzen(); laufen(); zeichneAlles();
    if (!(bruecke() && document.visibilityState === 'hidden')) klingel(true);   /* APK im Hintergrund: dort klingelt die Meldung von Android; vorn wieder die App */
    if (huelle()) fetch('/_vorn', { method: 'POST' }).catch(() => {});
  }

  /* ---------- Bildschirm an, Meldung im Hintergrund ---------- */
  async function wachSetzen() {
    const laeuft = K.lauf || K.klingelt || swLauf() || swKlingelt(), soll = laeuft && K.wachAn !== false, P = bruecke();
    /* Windows: solange eine Uhr läuft, kein Standby des PCs; mit dem Schalter bleibt auch der Bildschirm an */
    if (huelle()) { const art = laeuft ? (soll ? 'bildschirm' : 'app') : 'aus'; if (art !== U.pcWach) { U.pcWach = art; fetch('/_wach?art=' + art, { method: 'POST' }).catch(() => { U.pcWach = null; }); } }
    if (P) P.wach?.({ an: soll }).catch(() => {});
    if (soll && !U.wach && document.visibilityState === 'visible') { try { U.wach = await navigator.wakeLock?.request('screen') || null; U.wach?.addEventListener?.('release', () => { U.wach = null; }); } catch { U.wach = null; } }
    if (!soll && U.wach) { try { U.wach.release(); } catch { /* schon frei */ } U.wach = null; }
  }
  /** APK: Endzeit des Weckers an Android geben, solange die App im Hintergrund ist; vorn klingelt die App selbst. */
  function planSetzen() {
    const P = bruecke(); if (!P) return;
    const hinten = document.visibilityState === 'hidden', jetzt = Date.now(), uhr = K.modus === 'wecker' && K.lauf ? K.ab + (K.weck[K.phase] * 60000 - K.t[K.phase]) : 0, sw = SW()?.ende || 0;
    /* Android hat EINEN Platz für die Meldung: es bekommt die frühere der beiden Endzeiten (Kochuhr oder Schritt-Wecker). */
    const nimmSchritt = sw > jetzt && !(uhr > jetzt && uhr <= sw), wann = nimmSchritt ? sw : uhr;
    const text = nimmSchritt ? L('Schritt-Wecker: Die Zeit ist um.', 'Step timer: time is up.') : fuelle(L('{0}: die Zeit ist um.', '{0}: time is up.'), name(K.phase));
    if (hinten && wann > jetzt) P.planen?.({ wann, titel: L('Kochuhr', 'Kitchen timer'), text, art: K.ton === 'geraet' ? 'geraet' : 'eigen', lautstaerke: verstaerkung(K.vol) }).catch(() => {});
    else P.absagen?.().catch(() => {});
  }

  /* ---------- Schwebende Pille ziehen ---------- */
  document.addEventListener('pointerdown', (e) => {
    const f = e.target.closest?.('#uhr-flieg'); if (!f || e.target.closest('.uhr-hinten')) return;
    const r = f.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY; let weg = false;
    const mv = (ev) => { const dx = ev.clientX - x0, dy = ev.clientY - y0; if (!weg && Math.abs(dx) + Math.abs(dy) > 6) { weg = true; f.classList.add('zieht'); } if (!weg) return; ev.preventDefault();
      f.style.bottom = 'auto'; f.style.left = Math.max(4, Math.min(innerWidth - r.width - 4, r.left + dx)) + 'px'; f.style.top = Math.max(4, Math.min(innerHeight - r.height - 4, r.top + dy)) + 'px'; };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); f.classList.remove('zieht');
      if (weg) { U.gezogen = Date.now(); const q = f.getBoundingClientRect(); K.pos = { x: +(q.left / innerWidth).toFixed(4), y: +(q.top / innerHeight).toFixed(4) }; speichern(); } };
    addEventListener('pointermove', mv, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
  document.addEventListener('click', (e) => { if (Date.now() - U.gezogen < 350 && e.target.closest?.('#uhr-flieg')) { e.stopPropagation(); e.preventDefault(); } }, true);
  document.addEventListener('input', (e) => { if (e.target.id === 'uhr-vol') lautSetzen(e.target.value); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && U.offen && !K.klingelt) { if (U.blatt) { U.blatt = null; grossZeichnen(); } else { U.offen = false; zeichneAlles(); laufen(); } } });
  document.addEventListener('submit', (e) => { if (e.target.dataset?.form === 'uhr-uebernehmen') { e.preventDefault(); e.stopPropagation(); H['uhr-ja'](); } }, true);

  /* ---------- Handlungen ---------- */
  const DOPPEL = 280;
  function phaseWechseln() { if (!K.uid || !rezept(K.uid)) K.uid = app.s.uid || K.uid; const p = K.phase === 'vor' ? 'koch' : 'vor'; if (K.lauf) start(p); else K.phase = p; geaendert(); }
  function grossUmschalten() { if (K.klingelt) return; if (U.offen) { U.offen = false; U.blatt = null; } else { if (!aktiv(K) || !K.uid || !rezept(K.uid)) K.uid = app.s.uid || K.uid; U.offen = true; } speichern(); laufen(); zeichneAlles(); }
  const H = {
    'uhr-gross': (e) => {
      /* Doppeltipp aufs Uhr-Symbol der Pille (Klaus 22.12.2026): Zubereitung ↔ Kochen; ein einzelner Tipp öffnet die große Uhr erst, wenn binnen
         DOPPEL ms kein zweiter kommt. Eigene Zeitmessung statt dblclick – am Finger kommt dblclick nicht zuverlässig. */
      if (e?.classList?.contains('uhr-p-sym') && !K.klingelt) {
        if (U.tipp) { clearTimeout(U.tipp); U.tipp = null; phaseWechseln(); return; }
        U.tipp = setTimeout(() => { U.tipp = null; grossUmschalten(); }, DOPPEL); return;
      }
      grossUmschalten();
    },
    'uhr-zu': () => { if (K.klingelt) return; U.offen = false; U.blatt = null; laufen(); zeichneAlles(); },
    'uhr-zeit': () => { if (K.klingelt) return; if (!K.uid || !rezept(K.uid)) K.uid = app.s.uid || K.uid; if (K.lauf) halt(); else start(K.phase); geaendert(); },
    'uhr-haelfte': (e) => { if (K.klingelt) return; const p = e.dataset.k; if (K.lauf && K.phase === p) halt(); else start(p); geaendert(); },
    'uhr-null': () => { halt(); const vorher = JSON.parse(JSON.stringify(K)); K.t = { vor: 0, koch: 0 }; K.phase = 'vor'; geaendert();
      melde(L('Beide Zeiten auf null', 'Both times set to zero'), L('Rückgängig', 'Undo'), () => { K = E().kochuhr = { ...vorher, lauf: false }; geaendert(); }); },
    'uhr-fertig': () => { halt(); U.blatt = 'uebern'; geaendert(); document.querySelector('#uhr-gross [name=vor]')?.focus(); },
    'uhr-ja': () => {
      const f = document.querySelector('#uhr-gross [data-form="uhr-uebernehmen"]'), r = K.uid && rezept(K.uid); if (!f || !r) return;
      const d = new FormData(f), z = { zubereitung: Math.max(0, Math.round(+d.get('vor') || 0)), kochen: Math.max(0, Math.round(+d.get('koch') || 0)) };
      const uhrVorher = JSON.parse(JSON.stringify(K)), zurueck = rezeptZeitSetzen(r.uid, z);
      K.t = { vor: 0, koch: 0 }; K.phase = 'vor'; K.lauf = false; U.blatt = null; U.offen = false; geaendert();
      melde(fuelle(L('Zeit übernommen: {0}', 'Time used: {0}'), dauerText(z.zubereitung + z.kochen)), L('Rückgängig', 'Undo'), () => { zurueck(); K = E().kochuhr = { ...uhrVorher, lauf: false }; geaendert(); });
    },
    'uhr-neu': () => { halt(); K.t = { vor: 0, koch: 0 }; K.phase = 'vor'; U.blatt = null; geaendert(); },
    'uhr-einst': () => { U.blatt = U.blatt === 'einst' ? null : 'einst'; grossZeichnen(); if (U.blatt) rechteHolen(); },
    'uhr-wach-an': () => { K.wachAn = !K.wachAn; speichern(); wachSetzen(); grossZeichnen(); },
    'uhr-genau': () => { bruecke()?.genauErlauben?.().catch(() => melde(L('Die Einstellung ließ sich nicht öffnen.', 'The setting could not be opened.'))); },
    'uhr-akku': () => { bruecke()?.akkuErlauben?.().catch(() => melde(L('Die Einstellung ließ sich nicht öffnen.', 'The setting could not be opened.'))); },
    'uhr-blatt-zu': () => { U.blatt = null; grossZeichnen(); },
    'uhr-modus': (e) => { halt(); K.modus = e.dataset.m === 'wecker' ? 'wecker' : 'stopp'; geaendert(); },
    'uhr-weck': (e) => { K.weck[e.dataset.k] = +e.dataset.m; geaendert(); },
    'uhr-look': (e) => { K.look = LOOKS.includes(e.dataset.l) ? e.dataset.l : 'app'; speichern(); grossZeichnen(); },
    'uhr-ton': (e) => { K.ton = e.dataset.t; speichern(); grossZeichnen(); klingel(false); klingel(true); clearTimeout(U.test); U.test = setTimeout(() => { if (!K.klingelt && !swKlingelt()) klingel(false); }, 2500); },
    'uhr-test': () => { klingel(false); klingel(true); clearTimeout(U.test); U.test = setTimeout(() => { if (!K.klingelt && !swKlingelt()) klingel(false); }, 3000); },
    'uhr-test-stopp': () => { clearTimeout(U.test); if (!K.klingelt && !swKlingelt()) klingel(false); },
    'uhr-aus': () => { if (!swKlingelt()) klingel(false); K.klingelt = false; geaendert(); },
    'schritt-aus': () => schrittAus(),
    'uhr-hinten': () => { K.hinten = !K.hinten; speichern(); schweben(); },
  };
  Object.assign(A, H);
  /* Die Klicks verteilt die App selbst (ein Hörer am Dokument für alle [data-a]); die Handlungen stehen deshalb in A. */

  /* Beim Laden: läuft eine Uhr schon, zählt sie aus dem gemerkten Startzeitpunkt weiter; war der Wecker inzwischen um, klingelt es. */
  wachSetzen(); laufen(); if (K.klingelt) { K.klingelt = false; klingeln(); } else takt();
  if (swKlingelt()) schrittKlingeln(); else schritt();   /* Schritt-Wecker nach einem Neuladen: läuft weiter oder klingelt sofort, wenn die Zeit inzwischen um ist */
  return { knopf, nachZeichnen: () => { Kneu(); schweben(); zeilenPruefen(); schrittFlieg(); if (U.offen) grossZeichnen(); }, offen: () => U.offen, zeilenPruefen, schritt };
}
