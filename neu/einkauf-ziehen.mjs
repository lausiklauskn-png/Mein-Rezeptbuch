// Mein Rezeptbuch · Einkaufsliste: Ziehen über Läden und Gruppen, Rand-Mitscrollen, Laden umbenennen und löschen (Paket K, Klaus 21.12.2026).
// Lädt erst mit der Einkaufsliste oder beim ersten Gruppen-Ziehen (app.mjs: ekZiehen) – auf dem Startweg liegt davon nichts. Auch die Liste selbst zeichnet dieser Baustein (html).
// Die Zuordnung führt der Kern (kern/modell/einkauf.mjs); die App reicht ihre Werkzeuge herein.
import { WARENGRUPPEN, einkaufsliste, ladenListe } from '../kern/modell/einkauf.mjs';
import { aufteilen, zeileVerschieben, zeilenInLaden, ladenNeu, ladenUmbenennen, ladenLoeschen, ladenVon } from '../kern/modell/laeden.mjs';
import { fuelle } from '../kern/oberflaeche/sprache.mjs';

/** app: { L, esc, ic, A, Z(), setzeEinkauf(e), fenster, fensterZu, frage, melde, sichern, zeichne, rezept(uid), ekPosten(), ekZeilen(), ladenName(l) } */
/** Das CSS der Läden (neu/einkauf.css) hängt der Baustein selbst an; die App zeichnet die Liste erst, wenn es geladen ist (sonst stünden die
 *  Spalten einen Augenblick ungeordnet da). */
export function stilLaden(fassung = '') {
  const da = document.getElementById('ek-stil'); if (da) return da.dataset.fertig ? Promise.resolve() : new Promise((ok) => da.addEventListener('load', ok, { once: true }));
  const l = document.createElement('link'); l.id = 'ek-stil'; l.rel = 'stylesheet'; l.href = './einkauf.css' + (fassung ? '?v=' + fassung : '');
  return new Promise((ok) => { const fertig = () => { l.dataset.fertig = '1'; ok(); }; l.addEventListener('load', fertig, { once: true }); l.addEventListener('error', fertig, { once: true }); document.head.appendChild(l); });
}
export function einkaufZiehen(app) {
  const { L, esc, ic, A, fenster, fensterZu, frage, melde, sichern, zeichne, rezept, ekPosten, ekZeilen, ladenName, ekOffen, frag, mik, jeSprache, druckKnopf, E, spr } = app;

  /* Die Einkaufsliste: jeder Laden eine eigene Liste (breit Spalten, schmal untereinander). */
  const ekZeileHtml = (x, E_) => { const an = !!E_.haken[x.schluessel], neu = !an && E().ekNeu?.[x.schluessel];
    return `<button class="ek-zeile ${an ? 'ok' : ''}${neu ? ' neu' : ''}" data-a="ek-haken" data-k="${esc(x.schluessel)}" data-n="${esc(x.natur)}" aria-pressed="${an}"><span class="ek-box">${an ? ic('haken') : ''}</span><span class="was">${esc(x.name)}<small>${neu ? `<em class="ek-neu">${neu === 'mehr' ? L('mehr als vorher', 'more than before') : L('neu dazugekommen', 'newly added')}</em>${x.eigen ? '' : ' · '}` : ''}${x.eigen ? (neu ? '' : L('selbst notiert', 'added by hand')) : esc(x.aus.join(', '))}</small></span>${x.menge ? `<b>${esc(x.menge)}</b>` : ''}</button>`; };
  function html() {
    const E_ = app.Z().einkauf, posten = ekPosten(), leer = !posten.length && !E_.eigene.length, abg = app.abgleich();
    let h = `<div class="ueber"><h2 style="font-size:19px">${L('Einkaufsliste', 'Shopping list')}</h2><small>${fuelle(L('{0} offen', '{0} open'), ekOffen())}${abg ? `<span id="ek-abg-stand" class="${abg.schlecht ? 'abg-fehler' : ''}">${esc(abg.stand || '')}</span>` : ''}</small>${abg ? `<button class="chip nur-symbol" data-a="abg-jetzt" aria-label="${L('Jetzt abgleichen', 'Sync now')}" title="${L('Jetzt abgleichen', 'Sync now')}">${ic('abgleich')}</button>` : ''}${leer ? '' : druckKnopf('ek-drucken')}</div>`;
    const nz = app.neuZahl(); if (nz) h += `<button class="ek-neu-zeile" data-a="ek-neu-gesehen" aria-label="${L('Gesehen', 'Seen')}"><span>${esc(nz === 1 ? L('1 neu dazugekommen', '1 newly added') : fuelle(L('{0} neu dazugekommen', '{0} newly added'), nz))}</span>${ic('x')}</button>`;
    if (leer) h += `<div class="leer"><div class="reihe"><button class="knopf" data-a="geh" data-zu="start">${ic('buch')}${L('Zu den Rezepten', 'To the recipes')}</button><button class="knopf" data-a="geh" data-zu="plan">${ic('plan')}${L('Zum Wochenplan', 'To the week plan')}</button></div></div>`;
    else h += `<div class="quellen">${posten.map((p) => `<span class="quelle-chip" data-uid="${esc(p.rezept.uid)}" title="${L('Auf einen Laden ziehen: alle Zutaten dorthin', 'Drag onto a shop: all its ingredients go there')}">${p.rezept.img ? `<img src="${esc(p.rezept.img)}" alt="">` : ''}${esc(p.rezept.name)} · ${p.portionen}<button data-a="ek-rezept-weg" data-uid="${esc(p.rezept.uid)}" aria-label="${esc(fuelle(L('{0} von der Liste nehmen', 'Take {0} off the list'), p.rezept.name))}">${ic('x')}</button></span>`).join('')}</div>`;
    h += `<div class="laeden"><button class="chip" data-a="ek-laden-neu">${ic('plus')}${L('Laden', 'Shop')}</button>${app.sprechenGeht() ? `<button class="chip" data-a="ek-sprich" data-feld="#ek-feld" aria-pressed="false">${ic('mikro')}${L('Sprechen', 'Speak')}</button>` : ''}${abg ? '' : `<button class="chip" data-a="abg-auf">${ic('geraete')}${L('Abgleichen', 'Sync')}</button>`}${frag(L('Jeder Laden ist eine eigene Liste. Eine Zutat mit der Maus festhalten oder mit dem Finger lange drücken und in einen anderen Laden, eine andere Gruppe oder an eine andere Stelle ziehen. Ein Gericht oben auf einen Laden ziehen: alle seine Zutaten gehen dorthin. Eine Gruppe an der Überschrift ziehen: jeder Laden merkt sich seine Reihenfolge.', 'Each shop is a list of its own. Hold an ingredient with the mouse, or long-press it with a finger, and drag it into another shop, another group or another place. Drag a dish at the top onto a shop: all its ingredients go there. Drag a group by its heading: each shop keeps its own order.'))}</div>
     <div class="ek-laeden" id="ek-liste">`;
    aufteilen(E_, ekZeilen()).forEach(({ laden, gruppen }, i) => {
      const offen = gruppen.reduce((n, g) => n + g.zeilen.filter((x) => !E_.haken[x.schluessel]).length, 0);
      h += `<section class="ek-laden" data-l="${esc(laden)}"><div class="ek-laden-kopf"><h3>${ic('markt')}<span>${esc(ladenName(laden))}</span></h3><small>${offen || ''}</small><button class="chip nur-symbol" data-a="ek-laden-menue" data-l="${esc(laden)}" aria-label="${esc(fuelle(L('Laden „{0}“ umbenennen oder löschen', 'Rename or delete shop “{0}”'), ladenName(laden)))}">${ic('stift')}</button></div>`
        + (gruppen.length ? gruppen.map(({ gid, zeilen }) => `<div class="ek-gruppe" data-g="${gid}"><h3 title="${L('Zum Verschieben lange drücken oder ziehen', 'Long-press or drag to move')}">${ic('griff')}${esc(jeSprache(WARENGRUPPEN.find((x) => x.id === gid)))}</h3>${zeilen.map((x) => ekZeileHtml(x, E_)).join('')}</div>`).join('')
          : `<div class="ek-laden-leer">${L('Zutaten hierher ziehen oder unten notieren', 'Drag ingredients here or add them below')}</div>`)
        + ekEigenForm(laden, i) + `</section>`;
    });
    return h + `</div>` + (leer ? '' : `<div class="reihe" style="margin-top:12px"><button class="knopf" data-a="ek-abgehakt-weg">${L('Abgehaktes entfernen', 'Remove ticked items')}</button><button class="knopf rot" data-a="ek-leeren">${L('Liste leeren', 'Clear list')}</button></div>`);
  }
  /* Jeder Laden hat sein eigenes Feld (Klaus: „was dort notiert wird, landet in genau diesem Laden“). */
  const ekEigenForm = (laden, i) => { const id = i ? 'ek-feld-' + i : 'ek-feld';
    return `<form class="suche ek-eigen" data-form="ek-eigen" data-l="${esc(laden)}">${ic('plus')}<input name="t" id="${id}" placeholder="${L('Noch etwas, z. B. Küchenrolle', 'Something else, e.g. kitchen roll')}" aria-label="${esc(fuelle(L('Eigenen Posten notieren: {0}', 'Add an item of your own: {0}'), ladenName(laden)))}" autocomplete="off" enterkeyhint="done">${app.sprechenGeht() ? `<button type="button" class="mik" data-a="ek-sprich" data-feld="#${id}" data-l="${esc(laden)}" aria-label="${esc(fuelle(L('Für „{0}“ sprechen', 'Speak for “{0}”'), ladenName(laden)))}" aria-pressed="false">${ic('mikro')}</button>` : ''}</form>`; };

  /* Einkaufsliste per Sprache (Klaus 29.12.2026): das Mikrofon oben gilt für die ganze Liste, das an einem Laden für diesen Laden. Ein Satz, dann geschieht es gleich, mit
     „Rückgängig“. Was gesagt werden kann, steht im Kern (modell/einkauf-sprache.mjs). Das Gehörte erscheint im Feld; wer hineintippt, behält es dort. */
  A['ek-sprich'] = (e) => {
    const feld = document.querySelector(e.dataset.feld); if (!feld) return; if (app.hoertZu(feld)) { app.hoerenAus(); return; }
    let fertig = false, uhr = 0; const schon = feld.value.trim(), schluss = () => { if (!fertig && schon && !feld.value) feld.value = schon; fertig = true; clearTimeout(uhr); feld.removeEventListener('input', nochmal); feld.removeEventListener('keydown', schluss); };
    const los = () => { if (fertig || app.hoertZu(feld)) return; const t = feld.value.trim(); if (!t) return; schluss(); feld.value = ''; void gesagt(schon ? [schon, t] : [t], e.dataset.l || null); }, nochmal = () => { clearTimeout(uhr); uhr = setTimeout(los, 700); };
    feld.value = ''; feld.addEventListener('input', nochmal); feld.addEventListener('keydown', schluss); setTimeout(() => { if (!fertig && !app.hoertZu(feld) && !feld.value) schluss(); }, 90000);
    app.hoeren(feld, (an) => { e.setAttribute('aria-pressed', String(an)); if (!an) nochmal(); }, e.dataset.feld);
  };
  async function gesagt(saetze, laden) {
    const { einkaufBefehl, zeileFinden } = await import('../kern/modell/einkauf-sprache.mjs'), vorher = app.Z().einkauf, hol = () => app.Z().einkauf, setz = (x) => app.setzeEinkauf(x), kennung = (n) => ladenListe(hol()).find((l) => ladenName(l) === n || l === n) || null;
    const legeAn = (n) => { const a = ladenNeu(hol(), n); if (a.neu) setz(a.lae); return a; }, inLaden = (k, l) => { if (l && (l !== ladenListe(hol())[0] || ladenVon(hol(), k) !== l)) setz(zeilenInLaden(hol(), [k], l)); }, getan = [], nicht = [];
    for (const b of saetze.flatMap((t) => einkaufBefehl(t, { laeden: ladenListe(vorher).map(ladenName), laden: laden && ladenName(laden), sprache: spr() }))) {
      if (b.art === 'laden') { const a = legeAn(b.name); if (a.name) getan.push(fuelle(a.neu ? L('Laden „{0}“', 'Shop “{0}”') : L('Den Laden „{0}“ gibt es schon', 'The shop “{0}” already exists'), ladenName(a.name))); continue; }
      const zeile = b.art === 'dazu' ? null : zeileFinden(ekZeilen(), b.text);
      if (b.art === 'ab' || b.art === 'weg') { if (!zeile) { nicht.push(b.text); continue; } if (b.art === 'weg' && zeile.eigen) setz({ ...hol(), eigene: hol().eigene.filter((x) => 'eig:' + x.id !== zeile.schluessel) }); else setz({ ...hol(), haken: { ...hol().haken, [zeile.schluessel]: true } }); getan.push('✓ ' + zeile.name); continue; }   /* eine Zutat aus einem Rezept lässt sich nur abhaken */
      const ziel = b.neu || b.neuerLaden ? legeAn(b.laden).name : b.laden && kennung(b.laden);
      if (zeile) { inLaden(zeile.schluessel, ziel); getan.push(`${zeile.name} → ${ladenName(ziel)}`); continue; }
      const da = hol().eigene.find((x) => x.text.toLowerCase() === b.text.toLowerCase() && !hol().haken['eig:' + x.id]); let k = da && 'eig:' + da.id; if (!da) { const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5); k = 'eig:' + id; setz({ ...hol(), eigene: [...hol().eigene, { id, text: b.text }] }); }
      inLaden(k, ziel); getan.push('+ ' + b.text + (ziel && ladenListe(hol()).length > 1 ? ` · ${ladenName(ziel)}` : ''));
    }
    if (getan.length) { sichern(); zeichne(); }
    const fehlt = getan.length && nicht.length ? ' · ' + fuelle(L('„{0}“ steht nicht auf der Liste', '“{0}” is not on the list'), nicht[0]) : '';
    melde(getan.join(', ') + fehlt || (nicht.length ? fuelle(L('„{0}“ steht nicht auf der Liste', '“{0}” is not on the list'), nicht[0]) : L('Das habe ich nicht verstanden.', 'I did not understand that.')), getan.length ? L('Rückgängig', 'Undo') : '', () => { app.setzeEinkauf(vorher); sichern(); zeichne(); });
  }

  /* Rand-Mitscrollen beim Ziehen (Klaus 21.12.2026: „bei langer Liste kann man nichts nach oben setzen“): kommt der Zeiger an den oberen oder
     unteren Rand dessen, was scrollt (ein scrollender Kasten um das gezogene Stück, sonst die Seite), scrollt es mit – je näher am Rand, desto
     schneller. Waagrecht genauso für die Laden-Spalten. Gibt zurück, ob etwas gescrollt hat. */
  const RAND_ZONE = 64, RAND_MAX = 24;   /* Streifen 64 px; am Rand 24 px je Bild, darüber hinaus (über der Kopfleiste) bis doppelt so schnell */
  /* Die Kopfleiste klebt oben (schmal: quer über die Seite); der Rand, an dem mitgescrollt wird, beginnt unter ihr – sonst bliebe vom Streifen
     nur, was die Leiste nicht verdeckt (gemessen am Handy: 12 von 64 px). Breit steht die Kopfleiste als Seitenleiste daneben und zählt nicht. */
  const obenVerdeckt = () => { let a = 0; for (const k of document.querySelectorAll('.kopf')) { const st = getComputedStyle(k).position, r = k.getBoundingClientRect(); if (/(sticky|fixed)/.test(st) && r.top <= 1 && r.bottom > 0 && r.height < innerHeight / 2 && r.width > innerWidth / 2) a = Math.max(a, r.bottom); } return a; };
  const scrollt = (el, achse) => { const st = getComputedStyle(el), o = achse === 'y' ? st.overflowY : st.overflowX; return /(auto|scroll)/.test(o) && (achse === 'y' ? el.scrollHeight > el.clientHeight + 1 : el.scrollWidth > el.clientWidth + 1); };
  function randScroll(x, y, von) {
    const zone = RAND_ZONE, tempo = (abstand) => Math.ceil(RAND_MAX * Math.min(2, (zone - abstand) / zone));
    let tat = false;
    for (const achse of ['y', 'x']) {
      const kette = []; for (let e = von?.parentElement; e && e !== document.body && e !== document.documentElement; e = e.parentElement) if (scrollt(e, achse)) kette.push(e);
      kette.push(document.scrollingElement || document.documentElement);
      for (const sc of kette) {
        const seite = sc === document.scrollingElement || sc === document.documentElement, r = seite ? { top: seite ? obenVerdeckt() : 0, left: 0, bottom: innerHeight, right: innerWidth } : sc.getBoundingClientRect();
        const p = achse === 'y' ? y : x, a = achse === 'y' ? Math.max(0, r.top) : Math.max(0, r.left), e = achse === 'y' ? Math.min(innerHeight, r.bottom) : Math.min(innerWidth, r.right);
        const q = achse === 'y' ? x : y, qa = achse === 'y' ? r.left : r.top, qe = achse === 'y' ? r.right : r.bottom; if (q < qa || q > qe) continue;   /* der Zeiger steht quer gar nicht über diesem Kasten; über oder unter ihm (Kopfleiste) zählt er als Rand */
        const pos = achse === 'y' ? sc.scrollTop : sc.scrollLeft, max = achse === 'y' ? sc.scrollHeight - sc.clientHeight : sc.scrollWidth - sc.clientWidth;
        let d = 0; if (p < a + zone && pos > 0) d = -tempo(p - a); else if (p > e - zone && pos < max - 1) d = tempo(e - p);
        if (!d) continue;
        if (achse === 'y') sc.scrollTop = pos + d; else sc.scrollLeft = pos + d;
        if ((achse === 'y' ? sc.scrollTop : sc.scrollLeft) !== pos) { tat = true; break; }
      }
    }
    return tat;
  }

  /* Eine Zutat ziehen (Paket K): mit der Maus sofort (ab 6 px), mit dem Finger nach 350 ms Langdruck – vorher scrollt der Finger die Liste wie
     immer, ein kurzer Tipp hakt ab. Ziel: eine Zeile (davor/dahinter), eine Gruppe (ans Ende) oder ein Laden (in ihrer Gruppe ans Ende).
     Ein Gericht oben (quelle-chip) lässt sich auf einen Laden ziehen: alle seine Zutaten gehen dorthin. Ein Strich zeigt, wohin es fällt. */
  let ez = null;
  const ezMarkenWeg = () => document.querySelectorAll('.ek-ziel-vor, .ek-ziel-nach, .ek-ziel-in').forEach((x) => x.classList.remove('ek-ziel-vor', 'ek-ziel-nach', 'ek-ziel-in'));
  function ezAn() {
    if (!ez || ez.weit) return; ez.weit = true; const r = ez.el.getBoundingClientRect(), g = ez.el.cloneNode(true);
    g.classList.add('ek-geist'); g.removeAttribute('data-a'); g.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;pointer-events:none;z-index:60`; document.body.appendChild(g);
    ez.geist = g; ez.dx = ez.x - r.left; ez.dy = ez.y - r.top; ez.el.classList.add('zieht'); navigator.vibrate?.(15);
    const lauf = () => { if (!ez?.weit) return; if (randScroll(ez.x, ez.y, ez.el)) ezZiel(); ez.raf = requestAnimationFrame(lauf); }; ez.raf = requestAnimationFrame(lauf);
  }
  function ezZiel() {
    ez.geist.style.left = ez.x - ez.dx + 'px'; ez.geist.style.top = ez.y - ez.dy + 'px'; ezMarkenWeg(); ez.ziel = null;
    const unter = document.elementFromPoint(ez.x, ez.y), laden = unter?.closest('.ek-laden'); if (!laden) return;
    if (ez.art === 'rezept') { laden.classList.add('ek-ziel-in'); ez.ziel = { laden: laden.dataset.l }; return; }
    const zeile = unter.closest('.ek-zeile'), gr = unter.closest('.ek-gruppe');
    if (zeile && zeile !== ez.el && gr) { const r = zeile.getBoundingClientRect(), vorher = ez.y < r.top + r.height / 2, folg = [...gr.querySelectorAll('.ek-zeile')].filter((x) => x !== ez.el), i = folg.indexOf(zeile);
      zeile.classList.add(vorher ? 'ek-ziel-vor' : 'ek-ziel-nach'); ez.ziel = { laden: laden.dataset.l, gruppe: gr.dataset.g, vor: vorher ? zeile.dataset.k : folg[i + 1]?.dataset.k ?? null, reihe: folg.map((x) => x.dataset.k) }; return; }
    if (gr) { const folg = [...gr.querySelectorAll('.ek-zeile')].filter((x) => x !== ez.el); (folg[folg.length - 1] || gr).classList.add(folg.length ? 'ek-ziel-nach' : 'ek-ziel-in'); ez.ziel = { laden: laden.dataset.l, gruppe: gr.dataset.g, vor: null, reihe: folg.map((x) => x.dataset.k) }; return; }
    laden.classList.add('ek-ziel-in'); ez.ziel = { laden: laden.dataset.l, gruppe: null };
  }
  function ezEnde(fallen) {
    const e = ez; ez = null; if (!e) return; clearTimeout(e.uhr); cancelAnimationFrame(e.raf); e.geist?.remove(); e.el.classList.remove('zieht'); ezMarkenWeg(); if (!e.weit) return;
    const schlucke = (c) => { c.stopPropagation(); c.preventDefault(); }; document.addEventListener('click', schlucke, { capture: true, once: true }); setTimeout(() => document.removeEventListener('click', schlucke, true), 0);   /* der Klick nach dem Loslassen kommt in derselben Aufgabe; danach zählt wieder jeder Klick */
    if (!fallen || !e.ziel) { zeichne(); return; }
    if (e.art === 'rezept') { const r = rezept(e.uid), ks = einkaufsliste(ekPosten()).filter((x) => r && x.aus.includes(r.name)).map((x) => x.schluessel); app.setzeEinkauf(zeilenInLaden(app.Z().einkauf, ks, e.ziel.laden)); sichern(); zeichne();
      melde(fuelle(L('{0} Zutaten von „{1}“ stehen jetzt in „{2}“', '{0} ingredients of “{1}” are now in “{2}”'), ks.length, r?.name || '', ladenName(e.ziel.laden))); return; }
    const k = e.el.dataset.k, natur = e.el.dataset.n, jetzt = e.el.closest('.ek-gruppe')?.dataset.g || natur;
    if (e.ziel.gruppe == null) { const zielGr = [...document.querySelectorAll('.ek-laden')].find((x) => x.dataset.l === e.ziel.laden)?.querySelector(`.ek-gruppe[data-g="${jetzt}"]`); e.ziel = { ...e.ziel, gruppe: jetzt, vor: null, reihe: zielGr ? [...zielGr.querySelectorAll('.ek-zeile')].map((x) => x.dataset.k).filter((x) => x !== k) : [] }; }
    app.setzeEinkauf(zeileVerschieben(app.Z().einkauf, k, { ...e.ziel, natur })); sichern(); zeichne();
  }
  document.addEventListener('pointerdown', (ev) => {
    if (ev.button > 0 || ez) return; const el = ev.target.closest?.('.ek-laden .ek-zeile, .quellen .quelle-chip'); if (!el || ev.target.closest('.quelle-chip button')) return;
    ez = { el, art: el.classList.contains('quelle-chip') ? 'rezept' : 'zeile', uid: el.dataset.uid, x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY, maus: ev.pointerType === 'mouse', weit: false };
    if (!ez.maus) ez.uhr = setTimeout(ezAn, 350);
  });
  document.addEventListener('pointermove', (ev) => { if (!ez) return; ez.x = ev.clientX; ez.y = ev.clientY;
    if (!ez.weit) { const weg = Math.hypot(ev.clientX - ez.x0, ev.clientY - ez.y0); if (ez.maus && weg >= 6) ezAn(); else if (!ez.maus && weg > 10) { clearTimeout(ez.uhr); ez = null; } if (!ez?.weit) return; }
    ezZiel(); });
  document.addEventListener('pointerup', () => ezEnde(true)); document.addEventListener('pointercancel', () => ezEnde(false));
  /* Während ein Finger zieht, scrollt die Seite nicht unter ihm weg (vorher, in den 350 ms, scrollt sie wie immer). */
  document.addEventListener('touchmove', (ev) => { if (ez?.weit) ev.preventDefault(); }, { passive: false });
  document.addEventListener('contextmenu', (ev) => { if (ez) ev.preventDefault(); });

  /* Laden umbenennen oder löschen; seine Zutaten gehen beim Löschen in den ersten Laden zurück – nach einer Rückfrage. */
  const menue = (e) => { const l = e.dataset.l, n = ladenListe(app.Z().einkauf).length;
    fenster(`<h2>${esc(ladenName(l))}</h2><form class="felder" data-form="laden-um" data-l="${esc(l)}"><label>${L('Name', 'Name')}<input class="feld" name="n" value="${esc(ladenName(l))}" required autocomplete="off"></label><div class="reihe"><button class="knopf akz" type="submit">${L('Umbenennen', 'Rename')}</button>${n > 1 ? `<button class="knopf rot" type="button" data-a="ek-laden-weg" data-l="${esc(l)}">${ic('muell')}${L('Laden löschen', 'Delete shop')}</button>` : ''}<button class="knopf" type="button" data-a="fenster-zu">${L('Abbrechen', 'Cancel')}</button></div></form>`); };
  A['ek-laden-weg'] = (e) => { const l = e.dataset.l, z = ekZeilen().filter((x) => ladenVon(app.Z().einkauf, x.schluessel) === l).length, rest = ladenListe(app.Z().einkauf).filter((x) => x !== l)[0];
    frage(fuelle(L('Laden „{0}“ löschen?', 'Delete shop “{0}”?'), ladenName(l)), z ? fuelle(L('Seine {0} Posten gehen zurück in „{1}“.', 'Its {0} items go back to “{1}”.'), z, ladenName(rest)) : L('Er ist leer.', 'It is empty.'), L('Löschen', 'Delete'), () => {
      const vorher = app.Z().einkauf, a = ladenLoeschen(app.Z().einkauf, l); if (a.art !== 'ok') return; app.setzeEinkauf(a.lae); sichern(); zeichne(); melde(fuelle(L('Laden „{0}“ gelöscht', 'Shop “{0}” deleted'), ladenName(l)), L('Rückgängig', 'Undo'), () => { app.setzeEinkauf(vorher); sichern(); zeichne(); }); }); };
  document.addEventListener('submit', (ev) => { if (ev.target.dataset?.form !== 'laden-um') return; ev.preventDefault(); const alt = ev.target.dataset.l, n = String(new FormData(ev.target).get('n') || '').trim(); if (!n || n === ladenName(alt)) { fensterZu(); return; } const a = ladenUmbenennen(app.Z().einkauf, alt, n);
    if (a.art === 'da') { melde(fuelle(L('Den Laden „{0}“ gibt es schon', 'The shop “{0}” already exists'), n)); return; } if (a.art !== 'ok') return; app.setzeEinkauf(a.lae); sichern(); fensterZu(); zeichne(); melde(L('Laden umbenannt', 'Shop renamed')); });
  /* Die offenen Posten für den Druck: [{ text, menge, gruppe, abschnitt }] – je Laden in seiner Gruppenfolge; mit mehr als einem Laden steht
     der Laden als eigene Überschrift darüber (druckListe, abschnitt). */
  function einkaufDruckZeilen() {
    const E_ = app.Z().einkauf, mehr = ladenListe(E_).length > 1, aus = [];
    for (const { laden, gruppen } of aufteilen(E_, ekZeilen())) for (const { gid, zeilen } of gruppen) { const g = jeSprache(WARENGRUPPEN.find((x) => x.id === gid));
      for (const x of zeilen.filter((y) => !E_.haken[y.schluessel])) aus.push({ text: x.name, menge: x.menge, gruppe: g, ...(mehr ? { abschnitt: ladenName(laden) } : {}) }); }
    return aus;
  }
  /* Notieren je Laden und „＋ Laden“: die Formulare stehen nur in der Einkaufsliste, also erst, wenn dieser Baustein geladen ist. */
  document.addEventListener('submit', (ev) => { const f = ev.target.dataset?.form; if (f !== 'ek-eigen' && f !== 'laden') return; ev.preventDefault();
      if (f === 'ek-eigen') { const t = String(new FormData(ev.target).get('t') || '').trim(), l = ev.target.dataset.l; if (!t) return; const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      app.setzeEinkauf({ ...app.Z().einkauf, eigene: [...app.Z().einkauf.eigene, { id, text: t }] }); if (l && l !== ladenListe(app.Z().einkauf)[0]) app.setzeEinkauf(zeilenInLaden(app.Z().einkauf, ['eig:' + id], l));   /* notiert in diesem Laden → steht in diesem Laden */
      sichern(); zeichne(); [...document.querySelectorAll('[data-form="ek-eigen"]')].find((x) => x.dataset.l === l)?.querySelector('input')?.focus(); }
      else if (f === 'laden') { const a = ladenNeu(app.Z().einkauf, new FormData(ev.target).get('n')); if (!a.name) return; app.setzeEinkauf(a.lae); sichern(); fensterZu(); zeichne();
      [...document.querySelectorAll('.ek-laden')].find((x) => x.dataset.l === a.name)?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); melde(a.neu ? fuelle(L('Laden „{0}“ angelegt – zieh Zutaten hinein', 'Shop “{0}” created – drag ingredients into it'), a.name) : fuelle(L('Den Laden „{0}“ gibt es schon', 'The shop “{0}” already exists'), ladenName(a.name))); }
  });
  return { randScroll, menue, html, druckZeilen: einkaufDruckZeilen };
}
