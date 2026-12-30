// Mein Rezeptbuch · Einkaufsliste: Ziehen über Läden und Gruppen, Rand-Mitscrollen, Laden umbenennen und löschen (Paket K, Klaus 21.12.2026).
// Lädt erst mit der Einkaufsliste oder beim ersten Gruppen-Ziehen (app.mjs: ekZiehen) – auf dem Startweg liegt davon nichts. Auch die Liste selbst zeichnet dieser Baustein (html).
// Die Zuordnung führt der Kern (kern/modell/einkauf.mjs); die App reicht ihre Werkzeuge herein.
import { WARENGRUPPEN, einkaufsliste, warengruppe, ladenListe, zahlAus } from '../kern/modell/einkauf.mjs';
import { mengeTeilen, mengeSetzen, teilen, zeigen, zahlLesen, aendern, unterschied } from '../kern/modell/einkauf-teile.mjs';
import { prospekte } from '../kern/modell/prospekt.mjs';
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

  /* Was gerade geändert wird: { k, von } – `von` ist der Text, den man beim Antippen vor sich hatte. */
  let offen = null;
  A['ek-aendern'] = (e) => { const k = e.dataset.k, zahl = e.dataset.feld === 'zahl'; if (offen && !fertig()) return; const x = app.Z().einkauf.eigene.find((y) => 'eig:' + y.id === k), r = !x && ekZeilen().find((y) => y.schluessel === k); if (!x && !r) return;
    offen = x ? { k, von: x.text } : { k, menge: r.menge, gerechnet: r.gerechnet ?? r.menge }; zeichne(); const f = document.getElementById(zahl || r ? 'ek-zahl' : 'ek-name'); if (f) { f.focus(); if (zahl || r) f.select(); else f.setSelectionRange(f.value.length, f.value.length); } };
  /** Übernehmen, was in den zwei Feldern steht. false: die Zahl ist keine, das Feld bleibt offen. */
  function fertig() {
    if (!offen) return true; const o = offen, z = document.getElementById('ek-zahl'), n = document.getElementById('ek-name'); if (!z || (!n && o.menge == null)) { offen = null; return true; }
    if (o.menge != null) return rezFertig(o, z);
    if (zahlLesen(z.value) === null) { z.setAttribute('aria-invalid', 'true'); z.focus(); z.select(); return false; }
    offen = null; const E_ = app.Z().einkauf, x = E_.eigene.find((y) => 'eig:' + y.id === o.k), t = x && aendern(x.text, o.von, { zahl: z.value, name: n.value }), abt = document.getElementById('ek-abt'), wahl = x && abt && ![...abt.options].find((q) => q.value === abt.value)?.defaultSelected ? abt.value : ''; if (!t && !wahl) return true;   /* inzwischen von einem anderen Gerät gelöscht, oder nichts geändert */
    const haken = { ...E_.haken }, zuGruppe = { ...E_.zuGruppe }; if (wahl) { if (wahl === warengruppe(t || x.text)) delete zuGruppe[o.k]; else zuGruppe[o.k] = wahl; }   /* die Abteilung gilt nur fest, wenn sie von Hand gewählt ist; sonst folgt sie dem Namen */
    if (t && haken[o.k] && ['mehr', 'anders'].includes(unterschied(x.text, t, zahlAus))) delete haken[o.k];   /* mehr oder etwas anderes: wieder offen */
    app.setzeEinkauf({ ...E_, eigene: t ? E_.eigene.map((y) => (y === x ? { ...y, text: t } : y)) : E_.eigene, haken, ...(wahl ? { zuGruppe } : {}) }); if (E().ekNeu?.[o.k]) delete E().ekNeu[o.k]; sichern(); return true;
  }
  /* Zutat aus einem Rezept: nur die Zahl (und die Abteilung); leer heißt wieder rechnen lassen. */
  function rezFertig(o, z) {
    const m = z.value.trim() === mengeTeilen(o.menge).zahl ? undefined : mengeSetzen(o.gerechnet, o.menge, z.value), abt = document.getElementById('ek-abt'), wahl = abt && ![...abt.options].find((q) => q.value === abt.value)?.defaultSelected ? abt.value : ''; if (m === null) { z.setAttribute('aria-invalid', 'true'); z.focus(); z.select(); return false; }
    offen = null; if (m === undefined && !wahl) return true; const E_ = app.Z().einkauf, x = ekZeilen().find((y) => y.schluessel === o.k); if (!x) return true;
    const mengen = { ...E_.mengen }, zuGruppe = { ...E_.zuGruppe }, haken = { ...E_.haken }; if (m === '') delete mengen[o.k]; else if (m) mengen[o.k] = { m, v: x.gerechnet ?? x.menge }; if (wahl) { if (wahl === x.gruppe) delete zuGruppe[o.k]; else zuGruppe[o.k] = wahl; }
    if (m != null && haken[o.k] && (zahlAus(m || o.gerechnet) ?? 0) > (zahlAus(o.menge) ?? 0)) delete haken[o.k]; app.setzeEinkauf({ ...E_, mengen, zuGruppe, haken }); sichern(); return true;
  }
  const zumSchluss = () => { if (fertig()) zeichne(); };
  document.addEventListener('submit', (ev) => { if (ev.target.dataset?.form !== 'ek-aendern') return; ev.preventDefault(); zumSchluss(); });
  document.addEventListener('keydown', (ev) => { if (!offen || ev.key !== 'Escape' || !ev.target.closest?.('.ek-form')) return; ev.preventDefault(); ev.stopImmediatePropagation(); offen = null; zeichne(); }, true);
  let runter = null; document.addEventListener('pointerdown', (ev) => { runter = ev.target.closest?.('.ek-gruppe h3') ? { t: performance.now(), x: ev.clientX, y: ev.clientY } : null; }, true);
  document.addEventListener('keydown', (ev) => { if (ev.key !== 'Enter' && ev.key !== ' ') return; const h = ev.target.closest?.('.ek-gruppe h3'); if (h && !ev.target.closest('.mik')) { ev.preventDefault(); runter = null; h.click(); } });
  /* Laden und Abteilung klappen gleich; an der Abteilung zählt ein langer Druck oder ein Zug als Verschieben, nicht als Tipp. */
  A['ek-laden-auf'] = (e, ev) => { if (runter && e.tagName === 'H3' && (performance.now() - runter.t > 340 || Math.hypot(ev.clientX - runter.x, ev.clientY - runter.y) > 6)) return; const l = e.dataset.l, z = { ...E().ekZu }; if (z[l]) delete z[l]; else z[l] = true; E().ekZu = z; sichern(true); zeichne(); [...document.querySelectorAll('[data-a="ek-laden-auf"]')].find((x) => x.dataset.l === l)?.focus({ preventScroll: true }); };
  /* Ein Tipp daneben übernimmt; auch wenn er selbst etwas auslöst (abhaken, anderer Laden): erst steht das Geänderte, dann geschieht das Neue. */
  document.addEventListener('click', (ev) => { if (!offen || ev.target.closest?.('.ek-form, [data-a="ek-aendern"]')) return; if (!document.querySelector('.ek-form')) { offen = null; return; } const tut = ev.target.closest?.('[data-a]'); if (fertig() && !tut) zeichne(); }, true);

  /* Prospekt zum Laden (Klaus 30.12.2026): öffnet die Seite zum Blättern; die App lädt von dort nichts. „Aldi“ allein: Nord oder Süd, gemerkt auf diesem Gerät. */
  const prospektHtml = (l) => { const p = prospekte(ladenName(l)), wahl = p.length > 1 ? p.find((x) => x.name === E().ekAldi) : p[0]; if (!p.length) return ''; const t = esc(fuelle(L('Prospekt von {0} ansehen', 'View the {0} leaflet'), ladenName(l)));
    return wahl ? `<a class="chip nur-symbol ek-prospekt" href="${esc(wahl.adresse)}" target="_blank" rel="noopener noreferrer" aria-label="${t}" title="${t}">${ic('prospekt')}</a>` : `<button class="chip nur-symbol ek-prospekt" data-a="ek-prospekt-wahl" data-l="${esc(l)}" aria-label="${t}" title="${t}">${ic('prospekt')}</button>`; };
  A['ek-prospekt-wahl'] = (e) => { fenster(`<h2>${esc(ladenName(e.dataset.l))}</h2><div class="reihe">${prospekte(ladenName(e.dataset.l)).map((p) => `<a class="knopf" data-a="ek-prospekt-gewaehlt" data-n="${esc(p.name)}" href="${esc(p.adresse)}" target="_blank" rel="noopener noreferrer">${esc(p.name)}</a>`).join('')}</div>`); };
  A['ek-prospekt-gewaehlt'] = (e) => { E().ekAldi = e.dataset.n; sichern(true); setTimeout(() => { fensterZu(); zeichne(); }, 0); };

  /* Die Einkaufsliste: jeder Laden eine eigene Liste (breit Spalten, schmal untereinander). */
  const NEU = { neu: () => L('neu dazugekommen', 'newly added'), mehr: () => L('mehr als vorher', 'more than before'), weniger: () => L('weniger als vorher', 'less than before'), anders: () => L('geändert', 'changed') }, neuWort = (n) => `<em class="ek-neu">${(NEU[n] || NEU.neu)()}</em>`;
  const abtWahl = (x) => `<select class="ek-abt" id="ek-abt" aria-label="${L('Abteilung', 'Department')}">${WARENGRUPPEN.map((g) => `<option value="${g.id}" ${g.id === x.gruppe ? 'selected' : ''}>${esc(jeSprache(g))}</option>`).join('')}</select>`;
  /* Selbst Notiertes (Klaus 30.12.2026: „einmal draufdrücken und den Text ändern … die Zahl und die Zutat getrennt“): das Kästchen hakt ab, ein Tipp auf Text oder Zahl öffnet beide als zwei Felder in derselben Zeile.
     Bei Zutaten aus einem Rezept hakt wie bisher die Zeile ab, nur die Menge rechts lässt sich antippen und ändern. */
  const eigenHtml = (x, an, neu) => { const k = esc(x.schluessel), v = zeigen(x.name);
    if (offen?.k === x.schluessel) { const t = teilen(offen.von); return `<form class="ek-zeile ek-form" data-form="ek-aendern" data-k="${k}" autocomplete="off"><input class="ek-zahl" id="ek-zahl" value="${esc(t.zahl)}" inputmode="decimal" maxlength="9" enterkeyhint="done" aria-label="${L('Zahl', 'Number')}" placeholder="1"><input class="ek-name" id="ek-name" value="${esc(t.name)}" maxlength="200" enterkeyhint="done" aria-label="${L('Was', 'What')}"><button class="ek-fertig" type="submit" aria-label="${L('Fertig', 'Done')}" title="${L('Fertig', 'Done')}">${ic('haken')}</button>${abtWahl(x)}</form>`; }
    return `<div class="ek-zeile eigen ${an ? 'ok' : ''}${neu ? ' neu' : ''}" data-k="${k}" data-n="${esc(x.natur)}"><button class="ek-hak" data-a="ek-haken" data-k="${k}" aria-pressed="${an}" aria-label="${esc(fuelle(L('{0} abhaken', 'Tick off {0}'), x.name))}"><span class="ek-box">${an ? ic('haken') : ''}</span></button><button class="was" data-a="ek-aendern" data-k="${k}">${esc(v.name)}<small>${neu ? neuWort(neu) : L('selbst notiert', 'added by hand')}</small></button><button class="ek-menge" data-a="ek-aendern" data-k="${k}" data-feld="zahl" aria-label="${esc(fuelle(v.menge ? L('Zahl ändern: {0}', 'Change number: {0}') : L('Zahl zu {0}', 'Number for {0}'), v.menge || v.name))}">${v.menge ? `<b>${esc(v.menge)}</b>` : ''}</button></div>`; };
  const ekZeileHtml = (x, E_) => { const an = !!E_.haken[x.schluessel], neu = !an && E().ekNeu?.[x.schluessel]; if (x.eigen) return eigenHtml(x, an, neu);
    const k = esc(x.schluessel); if (offen?.k === x.schluessel) { const t = mengeTeilen(offen.menge); return `<form class="ek-zeile ek-form" data-form="ek-aendern" data-k="${k}" autocomplete="off"><input class="ek-zahl" id="ek-zahl" value="${esc(t.zahl)}" inputmode="decimal" maxlength="24" enterkeyhint="done" aria-label="${L('Zahl', 'Number')}" placeholder="${esc(mengeTeilen(offen.gerechnet).zahl)}"><span class="was">${esc((t.einheit ? t.einheit + ' ' : '') + x.name)}</span><button class="ek-fertig" type="submit" aria-label="${L('Fertig', 'Done')}" title="${L('Fertig', 'Done')}">${ic('haken')}</button>${abtWahl(x)}</form>`; }
    return `<div class="ek-zeile eigen rez ${an ? 'ok' : ''}${neu ? ' neu' : ''}" data-k="${k}" data-n="${esc(x.natur)}"><button class="ek-hak" data-a="ek-haken" data-k="${k}" aria-pressed="${an}"><span class="ek-box">${an ? ic('haken') : ''}</span><span class="was">${esc(x.name)}<small>${neu ? neuWort(neu) + ' · ' : ''}${esc(x.aus.join(', '))}</small></span></button><button class="ek-menge" data-a="ek-aendern" data-k="${k}" data-feld="zahl" aria-label="${esc(fuelle(x.menge ? L('Zahl ändern: {0}', 'Change number: {0}') : L('Zahl zu {0}', 'Number for {0}'), x.menge || x.name))}">${x.menge ? `<b>${esc(x.menge)}</b>` : ''}</button></div>`; };
  function html() {
    const E_ = app.Z().einkauf, posten = ekPosten(), leer = !posten.length && !E_.eigene.length, abg = app.abgleich();
    let h = `<div class="ueber"><h2 style="font-size:19px">${L('Einkaufsliste', 'Shopping list')}</h2><small>${fuelle(L('{0} offen', '{0} open'), ekOffen())}${abg ? `<span id="ek-abg-stand" class="${abg.schlecht ? 'abg-fehler' : ''}">${esc(abg.stand || '')}</span>` : ''}</small>${abg ? `<button class="chip nur-symbol" data-a="abg-jetzt" aria-label="${L('Jetzt abgleichen', 'Sync now')}" title="${L('Jetzt abgleichen', 'Sync now')}">${ic('abgleich')}</button>` : ''}${leer ? '' : druckKnopf('ek-drucken')}</div>`;
    const nz = app.neuZahl(); if (nz) h += `<button class="ek-neu-zeile" data-a="ek-neu-gesehen" aria-label="${L('Gesehen', 'Seen')}"><span>${esc(nz === 1 ? L('1 neu dazugekommen', '1 newly added') : fuelle(L('{0} neu dazugekommen', '{0} newly added'), nz))}</span>${ic('x')}</button>`;
    if (leer) h += `<div class="leer"><div class="reihe"><button class="knopf" data-a="geh" data-zu="start">${ic('buch')}${L('Zu den Rezepten', 'To the recipes')}</button><button class="knopf" data-a="geh" data-zu="plan">${ic('plan')}${L('Zum Wochenplan', 'To the week plan')}</button></div></div>`;
    else h += `<div class="quellen">${posten.map((p) => `<span class="quelle-chip" data-uid="${esc(p.rezept.uid)}" title="${L('Auf einen Laden ziehen: alle Zutaten dorthin', 'Drag onto a shop: all its ingredients go there')}">${p.rezept.img ? `<img src="${esc(p.rezept.img)}" alt="">` : ''}${esc(p.rezept.name)} · ${p.portionen}<button data-a="ek-rezept-weg" data-uid="${esc(p.rezept.uid)}" aria-label="${esc(fuelle(L('{0} von der Liste nehmen', 'Take {0} off the list'), p.rezept.name))}">${ic('x')}</button></span>`).join('')}</div>`;
    h += `<div class="laeden"><button class="chip" data-a="ek-laden-neu">${ic('plus')}${L('Laden', 'Shop')}</button>${app.sprechenGeht() ? `<button class="chip" data-a="ek-sprich" data-feld="#ek-feld" aria-pressed="false">${ic('mikro')}${L('Sprechen', 'Speak')}</button>` : ''}${abg ? '' : `<button class="chip" data-a="abg-auf">${ic('geraete')}${L('Abgleichen', 'Sync')}</button>`}${frag(L('Jeder Laden ist eine eigene Liste. Eine Zutat mit der Maus festhalten oder mit dem Finger lange drücken und in einen anderen Laden, eine andere Gruppe oder an eine andere Stelle ziehen. Ein Gericht oben auf einen Laden ziehen: alle seine Zutaten gehen dorthin. Eine Gruppe an der Überschrift ziehen: jeder Laden merkt sich seine Reihenfolge.', 'Each shop is a list of its own. Hold an ingredient with the mouse, or long-press it with a finger, and drag it into another shop, another group or another place. Drag a dish at the top onto a shop: all its ingredients go there. Drag a group by its heading: each shop keeps its own order.'))}</div>
     <div class="ek-laeden" id="ek-liste">`;
    aufteilen(E_, ekZeilen()).forEach(({ laden, gruppen }, i) => {
      const alle = gruppen.flatMap((g) => g.zeilen), hab = alle.filter((x) => E_.haken[x.schluessel]).length, zu = !!E().ekZu?.[laden];
      /* Der Name klappt den Laden ein und aus (Klaus 30.12.2026, nach seinem Bild): erledigt/alle und ein Balken bleiben stehen. Gemerkt nur auf diesem Gerät. */
      h += `<section class="ek-laden ${zu ? 'zu' : ''}" data-l="${esc(laden)}"><div class="ek-laden-kopf"><button class="ek-laden-auf" data-a="ek-laden-auf" data-l="${esc(laden)}" aria-expanded="${!zu}"><h3>${ic('markt')}<span>${esc(ladenName(laden))}</span></h3>${alle.length ? `<small aria-label="${esc(fuelle(L('{0} von {1} erledigt', '{0} of {1} done'), hab, alle.length))}">${hab}/${alle.length}</small>` : ''}<i class="ek-pfeil" aria-hidden="true"></i></button>${prospektHtml(laden)}<button class="chip nur-symbol" data-a="ek-laden-menue" data-l="${esc(laden)}" aria-label="${esc(fuelle(L('Laden „{0}“ umbenennen oder löschen', 'Rename or delete shop “{0}”'), ladenName(laden)))}">${ic('stift')}</button></div>${alle.length ? `<div class="ek-balken" aria-hidden="true"><i style="width:${Math.round(hab / alle.length * 100)}%"></i></div>` : ''}`
        + (zu ? '' : (gruppen.length ? gruppen.map(({ gid, zeilen }) => { const gz = !!E().ekZu?.[laden + '\n' + gid], n = zeilen.filter((x) => !E_.haken[x.schluessel]).length; return `<div class="ek-gruppe ${gz ? 'zu' : ''}" data-g="${gid}"><h3 role="button" tabindex="0" data-a="ek-laden-auf" data-l="${esc(laden + '\n' + gid)}" aria-expanded="${!gz}" title="${L('Tippen klappt ein und aus, lange drücken oder ziehen verschiebt', 'Tap to fold, long-press or drag to move')}">${ic('griff')}<span>${esc(jeSprache(WARENGRUPPEN.find((x) => x.id === gid)))}</span>${gz ? `<small>${n || '✓'}</small>` : ''}${app.sprechenGeht() ? `<button class="mik" data-a="ek-sprich" data-feld="#${i ? 'ek-feld-' + i : 'ek-feld'}" data-l="${esc(laden)}" data-g="${gid}" aria-pressed="false" aria-label="${esc(fuelle(L('Für „{0}“ sprechen', 'Speak for “{0}”'), jeSprache(WARENGRUPPEN.find((x) => x.id === gid))))}">${ic('mikro')}</button>` : ''}<i class="ek-pfeil" aria-hidden="true"></i></h3>${gz ? '' : zeilen.map((x) => ekZeileHtml(x, E_)).join('')}</div>`; }).join('')
          : `<div class="ek-laden-leer">${L('Zutaten hierher ziehen oder unten notieren', 'Drag ingredients here or add them below')}</div>`)
        + ekEigenForm(laden, i)) + `</section>`;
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
    const los = () => { if (fertig || app.hoertZu(feld)) return; const t = feld.value.trim(); if (!t) return; schluss(); feld.value = ''; void gesagt(schon ? [schon, t] : [t], e.dataset.l || null, e.dataset.g || null); }, nochmal = () => { clearTimeout(uhr); uhr = setTimeout(los, 700); };
    feld.value = ''; feld.addEventListener('input', nochmal); feld.addEventListener('keydown', schluss); setTimeout(() => { if (!fertig && !app.hoertZu(feld) && !feld.value) schluss(); }, 90000);
    app.hoeren(feld, (an) => { e.setAttribute('aria-pressed', String(an)); if (!an) nochmal(); }, e.dataset.feld);
  };
  async function gesagt(saetze, laden, gid = null) {
    const { einkaufBefehl, zeileFinden } = await import('../kern/modell/einkauf-sprache.mjs'), vorher = app.Z().einkauf, hol = () => app.Z().einkauf, setz = (x) => app.setzeEinkauf(x), kennung = (n) => ladenListe(hol()).find((l) => ladenName(l) === n || l === n) || null;
    const legeAn = (n) => { const a = ladenNeu(hol(), n); if (a.neu) setz(a.lae); return a; }, inLaden = (k, l) => { if (l && (l !== ladenListe(hol())[0] || ladenVon(hol(), k) !== l)) setz(zeilenInLaden(hol(), [k], l)); }, getan = [], nicht = [];
    for (const b of saetze.flatMap((t) => einkaufBefehl(t, { laeden: ladenListe(vorher).map(ladenName), laden: laden && ladenName(laden), sprache: spr(), abteilungen: WARENGRUPPEN.map((g) => ({ id: g.id, name: jeSprache(g) })) }))) {
      if (b.art === 'laden') { const a = legeAn(b.name); if (a.name) getan.push(fuelle(a.neu ? L('Laden „{0}“', 'Shop “{0}”') : L('Den Laden „{0}“ gibt es schon', 'The shop “{0}” already exists'), ladenName(a.name))); continue; }
      const zeile = b.art === 'dazu' ? null : zeileFinden(ekZeilen(), b.text);
      if (b.art === 'ab' || b.art === 'weg') { if (!zeile) { nicht.push(b.text); continue; } if (b.art === 'weg' && zeile.eigen) setz({ ...hol(), eigene: hol().eigene.filter((x) => 'eig:' + x.id !== zeile.schluessel) }); else setz({ ...hol(), haken: { ...hol().haken, [zeile.schluessel]: true } }); getan.push('✓ ' + zeile.name); continue; }   /* eine Zutat aus einem Rezept lässt sich nur abhaken */
      const inAbt = (k, g, natur) => { const z = { ...hol().zuGruppe }; if (g === natur) delete z[k]; else z[k] = g; setz({ ...hol(), zuGruppe: z }); }, abtName = (g) => jeSprache(WARENGRUPPEN.find((x) => x.id === g));
      if (zeile && b.gruppe) { inAbt(zeile.schluessel, b.gruppe, zeile.gruppe); getan.push(`${zeile.name} → ${abtName(b.gruppe)}`); continue; }
      const ziel = b.neu || b.neuerLaden ? legeAn(b.laden).name : b.laden && kennung(b.laden);
      if (zeile) { inLaden(zeile.schluessel, ziel); getan.push(`${zeile.name} → ${ladenName(ziel)}`); continue; }
      const da = hol().eigene.find((x) => x.text.toLowerCase() === b.text.toLowerCase() && !hol().haken['eig:' + x.id]); let k = da && 'eig:' + da.id; if (!da) { const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5); k = 'eig:' + id; setz({ ...hol(), eigene: [...hol().eigene, { id, text: b.text }] }); }
      const g = b.gruppe || gid; inLaden(k, ziel); if (g) inAbt(k, g, warengruppe(b.text)); getan.push('+ ' + b.text + (g ? ` · ${abtName(g)}` : '') + (ziel && ladenListe(hol()).length > 1 ? ` · ${ladenName(ziel)}` : ''));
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
    ez.geist = g; ez.dx = ez.x - r.left; ez.dy = ez.y - r.top; ez.el.classList.add('zieht'); navigator.vibrate?.(15); if (ez.art === 'zeile') abtZiele(ez.el);
    const lauf = () => { if (!ez?.weit) return; if (randScroll(ez.x, ez.y, ez.el)) ezZiel(); ez.raf = requestAnimationFrame(lauf); }; ez.raf = requestAnimationFrame(lauf);
  }
  /* Beim Ziehen stehen unter jedem offenen Laden auch die Abteilungen, die gerade leer sind (Klaus 30.12.2026: „falls ich ein Produkt in eine andere Abteilung verschieben möchte“). Die Zeile unter dem Finger bleibt dabei, wo sie ist. */
  function abtZiele(el) {
    const vorher = el.getBoundingClientRect().top; for (const l of document.querySelectorAll('.ek-laden:not(.zu)')) { const da = new Set([...l.querySelectorAll('.ek-gruppe')].map((g) => g.dataset.g)), d = document.createElement('div'); d.className = 'ek-abt-ziele';
      d.innerHTML = WARENGRUPPEN.filter((g) => !da.has(g.id)).map((g) => `<span class="ek-abt-ziel" data-g="${g.id}">${esc(jeSprache(g))}</span>`).join(''); l.insertBefore(d, l.querySelector('.ek-eigen')); }
    const weg = el.getBoundingClientRect().top - vorher; if (weg) scrollBy(0, weg);
  }
  function ezZiel() {
    ez.geist.style.left = ez.x - ez.dx + 'px'; ez.geist.style.top = ez.y - ez.dy + 'px'; ezMarkenWeg(); ez.ziel = null;
    const unter = document.elementFromPoint(ez.x, ez.y), laden = unter?.closest('.ek-laden'); if (!laden) return;
    if (ez.art === 'rezept') { laden.classList.add('ek-ziel-in'); ez.ziel = { laden: laden.dataset.l }; return; }
    const frei = unter.closest('.ek-abt-ziel'); if (frei) { frei.classList.add('ek-ziel-in'); ez.ziel = { laden: laden.dataset.l, gruppe: frei.dataset.g, vor: null, reihe: [] }; return; }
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
    if (ev.button > 0 || ez) return; const el = ev.target.closest?.('.ek-laden .ek-zeile, .quellen .quelle-chip'); if (!el || ev.target.closest('.quelle-chip button, .ek-form')) return;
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
    if (a.art === 'da') { melde(fuelle(L('Den Laden „{0}“ gibt es schon', 'The shop “{0}” already exists'), n)); return; } if (a.art !== 'ok') return; if (E().ekZu) E().ekZu = Object.fromEntries(Object.entries(E().ekZu).map(([q, w]) => [q === alt || q.startsWith(alt + '\n') ? n + q.slice(alt.length) : q, w])); app.setzeEinkauf(a.lae); sichern(); fensterZu(); zeichne(); melde(L('Laden umbenannt', 'Shop renamed')); });
  /* Die offenen Posten für den Druck: [{ text, menge, gruppe, abschnitt }] – je Laden in seiner Gruppenfolge; mit mehr als einem Laden steht
     der Laden als eigene Überschrift darüber (druckListe, abschnitt). */
  function einkaufDruckZeilen() {
    const E_ = app.Z().einkauf, mehr = ladenListe(E_).length > 1, aus = [];
    for (const { laden, gruppen } of aufteilen(E_, ekZeilen())) for (const { gid, zeilen } of gruppen) { const g = jeSprache(WARENGRUPPEN.find((x) => x.id === gid));
      for (const x of zeilen.filter((y) => !E_.haken[y.schluessel])) aus.push({ ...(x.eigen ? { text: zeigen(x.name).name, menge: zeigen(x.name).menge } : { text: x.name, menge: x.menge }), gruppe: g, ...(mehr ? { abschnitt: ladenName(laden) } : {}) }); }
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
