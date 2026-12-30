// Mein Rezeptbuch · Einkaufsliste: Ziehen über Läden und Gruppen, Rand-Mitscrollen, Laden umbenennen und löschen (Paket K, Klaus 21.12.2026).
// Lädt erst mit der Einkaufsliste oder beim ersten Gruppen-Ziehen (app.mjs: ekZiehen) – auf dem Startweg liegt davon nichts. Auch die Liste selbst zeichnet dieser Baustein (html).
// Die Zuordnung führt der Kern (kern/modell/einkauf.mjs); die App reicht ihre Werkzeuge herein.
import { einkaufsliste, ladenListe, zahlAus, postenWeg } from '../kern/modell/einkauf.mjs';
import { mengeTeilen, mengeSetzen, einheitTeilen, einheitWort, kurz, teilen, zeigen, zahlLesen, aendern, unterschied } from '../kern/modell/einkauf-teile.mjs';
import { mitAbteilung, abteilungen, zuordnen, abteilungAus, abteilungAuf, abteilungZu, abteilungNennen, abteilungInLaden } from '../kern/modell/abteilungen.mjs';
import { filialen, prospekte, ladenApps, ladenWort, appAuswahl } from '../kern/modell/prospekt.mjs';
import { preisTeilen, preisLesen } from '../kern/modell/angebot.mjs';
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
  /* Zeilen mit ihrer Abteilung, die Abteilungen dieser Liste und ihr Name (von Hand vergeben oder in der Sprache der App). */
  const zeilen = () => mitAbteilung(app.Z().einkauf, ekZeilen()), abts = () => abteilungen(app.Z().einkauf, zeilen()), heisst = (g) => g?.name || jeSprache(g), abtName = (id) => heisst(abts().find((g) => g.id === id)) || id;
  /* Wo gerade notiert wird: { l: Laden, g: Abteilung|null }. Antippen wählt (Klaus 30.12.2026: „ab dann kann ich anklicken und in diese Abteilung kommt das rein“), nur auf diesem Gerät und nur, solange die App offen ist. */
  let aktiv = null; const aktivIn = (l) => (aktiv?.l === l && aktiv.g && aufteilen(app.Z().einkauf, zeilen(), abts()).find((x) => x.laden === l)?.gruppen.some((x) => x.gid === aktiv.g) ? aktiv.g : null);
  const wahlAus = () => { const f = document.getElementById('ek-abt'); return f && f.value.trim() && f.value.trim() !== f.defaultValue ? abteilungAus(f.value, abts(), heisst) : ''; };
  A['ek-aendern'] = (e) => { const k = e.dataset.k; if (offen && !fertig()) return; const x = app.Z().einkauf.eigene.find((y) => 'eig:' + y.id === k), r = !x && ekZeilen().find((y) => y.schluessel === k); if (!x && !r) return;
    offen = x ? { k, von: x.text } : { k, menge: r.menge, gerechnet: r.gerechnet ?? r.menge }; zeichne(); const zahl = r || teilen(x.text).zahl, f = document.getElementById(zahl ? 'ek-zahl' : 'ek-name'); const u = e.dataset.a === 'ek-menge' && document.getElementById('ek-einheit'); if (u) { u.focus(); try { u.showPicker(); } catch { /* dann klappt es der nächste Tipp auf */ } } else if (f) { f.focus(); if (zahl) f.select(); else f.setSelectionRange(f.value.length, f.value.length); } };
  A['ek-menge'] = (e) => A['ek-aendern'](e);
  /** Übernehmen, was in den zwei Feldern steht. false: die Zahl ist keine, das Feld bleibt offen. */
  function fertig() {
    if (!offen) return true; const o = offen, z = document.getElementById('ek-zahl'), n = document.getElementById('ek-name'); if (!z || (!n && o.menge == null)) { offen = null; return true; }
    if (o.menge != null) return rezFertig(o, z);
    if (zahlLesen(z.value) === null) { z.setAttribute('aria-invalid', 'true'); z.focus(); z.select(); return false; }
    const pf = document.getElementById('ek-preis'), preis = pf && pf.value.trim() !== pf.defaultValue ? preisLesen(pf.value) : undefined; if (preis === null) { pf.setAttribute('aria-invalid', 'true'); pf.focus(); pf.select(); return false; }
    offen = null; const E_ = app.Z().einkauf, x = E_.eigene.find((y) => 'eig:' + y.id === o.k), ea = eigenTeile(o.von).einheit, eh = einheitNeu(ea, z.value), ohne = !z.value.trim() && eh === ea, t = x && aendern(x.text, o.von, { zahl: z.value.trim() || (ohne || !eh ? '' : '1'), name: n.value.trim() ? `${eh && !ohne ? eh + ' ' : ''}${n.value}` : '' }), wahl = x ? wahlAus() : ''; if (!x || (!t && !wahl && preis === undefined)) return true;   /* inzwischen von einem anderen Gerät gelöscht, oder nichts geändert */
    const haken = { ...E_.haken };
    if (t && haken[o.k] && ['mehr', 'anders'].includes(unterschied(x.text, t, zahlAus))) delete haken[o.k];   /* mehr oder etwas anderes: wieder offen */
    const neu = { ...E_, eigene: E_.eigene.map((y) => { if (y !== x) return y; const { preis: alt, ...n } = y, p = preis ?? alt; return { ...n, text: t || y.text, ...(p ? { preis: p } : {}) }; }), haken }; app.setzeEinkauf(wahl ? zuordnen(neu, { schluessel: o.k, name: t || x.text, eigen: true }, wahl) : neu); if (E().ekNeu?.[o.k]) delete E().ekNeu[o.k]; sichern(); return true;
  }
  /* Zutat aus einem Rezept: nur die Zahl (und die Abteilung); leer heißt wieder rechnen lassen. */
  function rezFertig(o, z) {
    const alt = mengeTeilen(o.menge), eh = einheitNeu(alt.einheit, z.value), m = z.value.trim() === alt.zahl && eh === alt.einheit ? undefined : mengeSetzen(o.gerechnet, o.menge, z.value, eh), wahl = wahlAus(); if (m === null) { z.setAttribute('aria-invalid', 'true'); z.focus(); z.select(); return false; }
    offen = null; if (m === undefined && !wahl) return true; const E_ = app.Z().einkauf, x = ekZeilen().find((y) => y.schluessel === o.k); if (!x) return true;
    const mengen = { ...E_.mengen }, haken = { ...E_.haken }; if (m === '') delete mengen[o.k]; else if (m) mengen[o.k] = { m, v: x.gerechnet ?? x.menge };
    if (m && haken[o.k] && eh !== alt.einheit) delete haken[o.k]; if (m != null && haken[o.k] && (zahlAus(m || o.gerechnet) ?? 0) > (zahlAus(o.menge) ?? 0)) delete haken[o.k]; const neu = { ...E_, mengen, haken }; app.setzeEinkauf(wahl ? zuordnen(neu, x, wahl) : neu); sichern(); return true;
  }
  const zumSchluss = () => { if (fertig()) zeichne(); };
  document.addEventListener('submit', (ev) => { if (ev.target.dataset?.form !== 'ek-aendern') return; ev.preventDefault(); zumSchluss(); });
  document.addEventListener('keydown', (ev) => { if (!offen || ev.key !== 'Escape' || !ev.target.closest?.('.ek-form')) return; ev.preventDefault(); ev.stopImmediatePropagation(); offen = null; zeichne(); }, true);
  let runter = null; document.addEventListener('pointerdown', (ev) => { runter = ev.target.closest?.('.ek-gruppe h3') ? { t: performance.now(), x: ev.clientX, y: ev.clientY } : null; }, true);
  document.addEventListener('keydown', (ev) => { if (ev.key !== 'Enter' && ev.key !== ' ') return; const h = ev.target.closest?.('.ek-gruppe h3'); if (h && ev.target === h) { ev.preventDefault(); runter = null; h.click(); } });
  /* Abteilung antippen: sie ist die aktuelle, was danach getippt oder gesprochen wird, landet dort; noch einmal: wieder nach dem Produkt. Ein langer Druck oder ein Zug verschiebt sie, das ist kein Tipp. */
  A['ek-abt-tipp'] = (e, ev) => { if (runter && (performance.now() - runter.t > 340 || Math.hypot(ev.clientX - runter.x, ev.clientY - runter.y) > 6)) return; const { l, g } = e.dataset, z = { ...E().ekZu }; aktiv = aktivIn(l) === g ? { l, g: null } : { l, g }; if (aktiv.g && z[l + '\n' + g]) { delete z[l + '\n' + g]; E().ekZu = z; sichern(true); } zeichne(); };
  A['ek-laden-auf'] = (e) => { const l = e.dataset.l, z = { ...E().ekZu }; if (z[l]) delete z[l]; else z[l] = true; E().ekZu = z; if (!l.includes('\n')) aktiv = z[l] ? (aktiv?.l === l ? null : aktiv) : { l, g: null }; sichern(true); zeichne(); [...document.querySelectorAll('[data-a="ek-laden-auf"]')].find((x) => x.dataset.l === l)?.focus({ preventScroll: true }); };
  /* Umbenennen (Klaus: „Ich kann sie auch Wurst nennen“); eine leere, die jemand eröffnet hat, lässt sich entfernen. */
  A['ek-abt-menue'] = (e) => { const { l, g } = e.dataset, leer = !aufteilen(app.Z().einkauf, zeilen(), abts()).find((x) => x.laden === l)?.gruppen.find((x) => x.gid === g)?.zeilen.length;
    fenster(`<h2>${esc(abtName(g))}</h2><form class="felder" data-form="ek-abt-um" data-l="${esc(l)}" data-g="${esc(g)}"><label>${L('Name', 'Name')}<input class="feld" name="n" value="${esc(abtName(g))}" maxlength="40" autocomplete="off"></label>${ladenListe(app.Z().einkauf).length > 1 ? `<label>${L('Laden', 'Shop')}<select class="feld" name="laden">${ladenListe(app.Z().einkauf).map((x) => `<option value="${esc(x)}" ${x === l ? 'selected' : ''}>${esc(ladenName(x))}</option>`).join('')}</select></label>` : ''}<div class="reihe"><button class="knopf akz" type="submit">${L('Fertig', 'Done')}</button>${leer ? `<button class="knopf rot" type="button" data-a="ek-abt-weg" data-l="${esc(l)}" data-g="${esc(g)}">${ic('muell')}${L('Entfernen', 'Remove')}</button>` : ''}<button class="knopf" type="button" data-a="fenster-zu">${L('Abbrechen', 'Cancel')}</button></div></form>`); };
  /* Die ganze Abteilung in einen anderen Laden: gezogen, gesprochen oder im Stift-Fenster gewählt. */
  function abtUmziehen(von, g, nach) { const vorher = app.Z().einkauf, neu = abteilungInLaden(vorher, zeilen(), von, g, nach); if (neu === vorher) { zeichne(); return false; } const name = abtName(g); app.setzeEinkauf(neu); if (aktiv?.l === von && aktiv.g === g) aktiv = { l: nach, g }; sichern(); zeichne(); melde(`${name} → ${ladenName(nach)}`, L('Rückgängig', 'Undo'), () => { app.setzeEinkauf(vorher); sichern(); zeichne(); }); return true; }
  A['ek-abt-weg'] = (e) => { app.setzeEinkauf(abteilungZu(app.Z().einkauf, e.dataset.l, e.dataset.g)); aktiv = null; sichern(); fensterZu(); zeichne(); };
  const neueAbt = (l, k = '') => { fenster(`<h2>${L('Neue Abteilung', 'New department')}</h2><form class="felder" data-form="ek-abt-neu" data-l="${esc(l)}" data-k="${esc(k)}"><label>${L('Name', 'Name')}<input class="feld" name="n" maxlength="40" required autocomplete="off"></label><div class="reihe"><button class="knopf akz" type="submit">${L('Anlegen', 'Create')}</button><button class="knopf" type="button" data-a="fenster-zu">${L('Abbrechen', 'Cancel')}</button></div></form>`); document.querySelector('#fensterort [name=n]')?.focus(); };
  A['ek-abt-neu'] = (e) => neueAbt(e.dataset.l);
  document.addEventListener('submit', (ev) => { const f = ev.target.dataset?.form; if (f !== 'ek-abt-um' && f !== 'ek-abt-neu') return; ev.preventDefault(); const n = String(new FormData(ev.target).get('n') || '').trim(), { l, k, g } = ev.target.dataset;
    if (f === 'ek-abt-um') { const a = abteilungNennen(app.Z().einkauf, g, n, abts(), heisst); if (a.art === 'da') { melde(fuelle(L('Die Abteilung „{0}“ gibt es schon', 'The department “{0}” already exists'), n)); return; } if (a.art === 'ok') { app.setzeEinkauf(a.lae); if (aktiv?.g === g) aktiv = { ...aktiv, g: a.id }; sichern(); } const nach = new FormData(ev.target).get('laden'); if (nach && nach !== l) { fensterZu(); abtUmziehen(l, a.id, String(nach)); return; } }
    else { const id = abteilungAus(n, abts(), heisst), x = k && zeilen().find((y) => y.schluessel === k); if (!id) return; app.setzeEinkauf(x ? zuordnen(app.Z().einkauf, x, id) : abteilungAuf(app.Z().einkauf, l, id)); if (!x) aktiv = { l, g: id }; sichern(); }
    fensterZu(); zeichne(); });
  /* Ein Tipp daneben übernimmt; auch wenn er selbst etwas auslöst (abhaken, anderer Laden): erst steht das Geänderte, dann geschieht das Neue. */
  document.addEventListener('click', (ev) => { if (!offen || ev.target.closest?.('.ek-form, [data-a="ek-aendern"]')) return; if (!document.querySelector('.ek-form')) { offen = null; return; } const tut = ev.target.closest?.('[data-a]'); if (fertig() && !tut) zeichne(); }, true);

  /* Prospekt zum Laden (Klaus 30.12.2026): öffnet die Seite zum Blättern; die App lädt von dort nichts. „Aldi“ allein: Nord oder Süd, gemerkt auf diesem Gerät. */
  const prospektVon = (l) => { const n = ladenName(l), p = prospekte(n); return filialen(n).find((x) => x.kennung === E().ekFiliale?.[l]) || (p.length > 1 ? p.find((x) => x.name === E().ekAldi) : p[0]); };
  const prospektHtml = (l) => { if (appBruecke()) return appHtml(l); const p = prospekte(ladenName(l)), wahl = prospektVon(l); if (!p.length) return ''; const t = esc(fuelle(L('Prospekt von {0} ansehen', 'View the {0} leaflet'), ladenName(l)));
    return wahl ? `<a class="chip nur-symbol ek-prospekt" href="${esc(wahl.adresse)}" target="_blank" rel="noopener noreferrer" data-a="ek-prospekt" data-l="${esc(l)}" aria-label="${t}" title="${t}">${ic('prospekt')}</a>` : `<button class="chip nur-symbol ek-prospekt" data-a="ek-prospekt-wahl" data-l="${esc(l)}" aria-label="${t}" title="${t}">${ic('prospekt')}</button>`; };
  A['ek-prospekt-wahl'] = (e) => { fenster(`<h2>${esc(ladenName(e.dataset.l))}</h2><div class="reihe">${prospekte(ladenName(e.dataset.l)).map((p) => `<a class="knopf" data-a="ek-prospekt-gewaehlt" data-l="${esc(e.dataset.l)}" data-n="${esc(p.name)}" href="${esc(p.adresse)}" target="_blank" rel="noopener noreferrer">${esc(p.name)}</a>`).join('')}</div>`); };
  A['ek-prospekt'] = (e, ev) => { if (!prospektBruecke()) return; ev.preventDefault(); void prospektAuf(e.dataset.l, e.href); };
  /* In der Android-App füllt der Prospekt das ganze Handy, halbdurchsichtig darüber liegt das Mikrofon (Klaus 30.12.2026): was gesprochen wird, kommt in genau diesen Laden. Zugehört und geschrieben
     wird hier in der App wie immer; das Plugin zeigt nur an (paket/android/ProspektPlugin.java.vorlage). Im Browser und unter Windows geht das nicht, dort öffnet der Link wie bisher. */
  const prospektBruecke = () => { try { const c = globalThis.Capacitor; return c?.isNativePlatform?.() && c.isPluginAvailable?.('Prospekt') ? c.Plugins?.Prospekt || null : null; } catch { return null; } };
  let prosp = null; const prospHoert = new Set();
  const sagen = (text, wort = '', tun = null) => { if (!prosp) { melde(text, wort, tun || undefined); return; } prosp.tun = tun && app.zurueckMit(tun); prosp.text = text; prosp.wort = wort; prosp.doch = null; prosp.P.sage({ text, rueck: tun ? wort : '' }); };
  /* Prospekt und Laden-App teilen sich Leiste, Zuhören und „Rückgängig“; P ist das Plugin, das die Leiste gerade zeigt. */
  function leisteAn(P, l) {
    const feld = document.createElement('input'); feld.id = 'ek-prosp-feld'; feld.hidden = true; feld.setAttribute('aria-hidden', 'true');
    if (!prospHoert.has(P)) { prospHoert.add(P);
      P.addListener('mikro', () => { const o = prosp; if (!o) return; if (!app.sprechenGeht()) { sagen(L('Hier gibt es keine Spracheingabe.', 'There is no voice input here.')); return; } A['ek-sprich']({ dataset: { feld: '#ek-prosp-feld', l: o.l }, setAttribute: (n, w) => { const an = w === 'true'; P.sage({ an, ...(an ? { text: L('Ich höre zu …', 'Listening …'), rueck: '' } : {}) }); } }); });
      /* Aus Versehen „Rückgängig“ angetippt (Klaus 30.12.2026: „muss ich es nochmal einsprechen“): derselbe Knopf holt es zurück. */
      P.addListener('zurueck', () => { const o = prosp; if (!o) return; if (o.doch) { const d = o.doch; o.doch = null; d(); return; } const t = o.tun; if (!t) return; o.tun = null; const { text, wort } = o, nach = app.Z().einkauf; t();
        o.doch = app.zurueckMit(() => { const vor = app.Z().einkauf; app.setzeEinkauf(nach); sichern(); zeichne(); sagen(text, wort, () => { app.setzeEinkauf(vor); sichern(); zeichne(); }); }); P.sage({ text: L('Zurückgenommen', 'Undone') + ': ' + text, rueck: L('Doch behalten', 'Keep it') }); });
      /* Der Haken: passt so, die Leiste ist frei für das Nächste. */
      P.addListener('gut', () => { if (!prosp) return; prosp.tun = prosp.doch = null; P.sage({ text: prosp.hinweis, rueck: '' }); });
      P.addListener('zu', () => { if (prosp?.P === P) prospektZu(); }); }
    prospektZu(); prosp = { P, l, feld, tun: null, hinweis: fuelle(L('Für {0} sprechen, z. B. „Mandarinen für 3,99 €“', 'Speak for {0}, e.g. “oranges for 3.99 €”'), ladenName(l)) }; document.body.appendChild(feld); feld.addEventListener('input', () => { if (feld.value.trim()) P.sage({ text: feld.value }); });
  }
  async function prospektAuf(l, url) {
    const P = prospektBruecke(); leisteAn(P, l);
    try { await P.oeffnen({ url, zu: L('Prospekt schließen', 'Close the leaflet'), sprechen: L('Sprechen', 'Speak'), gut: L('Fertig', 'Done'), hinweis: prosp.hinweis, fehler: L('Der Prospekt lädt nicht. Ist das Internet an?', 'The leaflet does not load. Is the internet on?') }); }
    catch { prospektZu(); globalThis.open?.(url, '_blank', 'noopener,noreferrer'); }
  }
  function prospektZu() { if (!prosp) return; if (app.hoertZu(prosp.feld)) app.hoerenAus(); prosp.feld.remove(); prosp = null; }

  /* Die App des Ladens (Klaus 30.12.2026: „besser, wenn die Apps aufgerufen werden statt die Prospekte, weil man spezifisch für den Laden … manchmal andere Angebote findet“), nur in der Android-App: dasselbe Zeichen
     öffnet die App des Ladens, die Sprechleiste bleibt darüber (paket/android/LadenAppPlugin.java.vorlage). Aus der fremden App wird nichts gelesen. Welche es ist, sagt ihr Name; heißt genau eine so wie der Laden, geht
     sie gleich auf, sonst wählt man einmal, gemerkt auf diesem Gerät. Ist keine da: Play Store oder wie bisher der Prospekt. */
  const appBruecke = () => { try { const c = globalThis.Capacitor; return c?.isNativePlatform?.() && c.isPluginAvailable?.('LadenApp') ? c.Plugins?.LadenApp || null : null; } catch { return null; } };
  let appsDa = null, appsHolt = null;
  const appsHolen = () => (appsHolt ||= appBruecke().apps().then((r) => { const neu = !appsDa; appsDa = r.apps || []; if (neu && document.querySelector('#ek-liste')) zeichne(); }, () => { appsDa ||= []; }).finally(() => { appsHolt = null; }));
  const appVon = (l) => { const g = E().ekApp?.[l], x = g && appsDa?.find((a) => a.paket === g); return x || ladenApps(ladenName(l), appsDa).sicher; };
  const appHtml = (l) => { if (!appsDa) void appsHolen(); const a = appVon(l); if (!a && !prospekte(ladenName(l)).length && !ladenApps(ladenName(l), appsDa).moeglich.length) return ''; const t = esc(fuelle(L('App von {0} öffnen', 'Open the {0} app'), ladenName(l)));
    return `<button class="chip nur-symbol ek-prospekt" data-a="ek-app" data-l="${esc(l)}" aria-label="${t}" title="${t}">${ic('prospekt')}</button>`; };
  A['ek-app'] = async (e) => { const l = e.dataset.l; await appsHolen(); const w = E().ekApp?.[l] === 'prospekt' && prospektBruecke() && prospektVon(l); if (w) { void prospektAuf(l, w.adresse); return; } const a = appVon(l); if (a) void appAuf(l, a.paket); else appWahl(l); };
  /* Oben gleich breite Felder für das, was man wählt, darunter klein und in einer Reihe der Rest (Klaus 30.12.2026: „die Auswahl … etwas besser positionieren“) */
  const nebenbei = (d, andere) => `<div class="ek-wahl ek-neben">${andere ? `<button class="knopf" data-a="ek-app-alle" ${d}>${L('Andere App wählen', 'Choose another app')}</button>` : ''}<button class="knopf" data-a="ek-app-store" ${d}>${L('Im Play Store suchen', 'Search the Play Store')}</button></div>`;
  /* „Andere App wählen“: nur Apps zum Einkaufen, oben ein Suchfeld (Klaus 30.12.2026: „nur Apps, die wirklich was mit Supermärkten zu tun haben … oben eine Suchleiste“). Getippt wird nur die Liste neu geschrieben. */
  const appKnoepfe = (l, liste) => liste.map((a) => `<button class="knopf" data-a="ek-app-nimm" data-l="${esc(l)}" data-p="${esc(a.paket)}"><span>${esc(a.name)}</span></button>`).join('');
  const appListe = (l, wort) => appKnoepfe(l, appAuswahl(ladenName(l), appsDa, wort, E().ekApp?.[l])) || `<p class="klein" role="status">${L('Keine passende App auf diesem Handy.', 'No matching app on this phone.')}</p>`;
  document.addEventListener('input', (ev) => { const f = ev.target; if (f.id !== 'ek-app-such') return; document.getElementById('ek-app-liste').innerHTML = appListe(f.dataset.l, f.value); });
  function appWahl(l, alle = false) {
    if (alle) { fenster(`<h2>${esc(ladenName(l))}</h2><input id="ek-app-such" class="ek-app-such" type="search" data-l="${esc(l)}" autocomplete="off" enterkeyhint="search" placeholder="${esc(L('App suchen …', 'Search for an app …'))}" aria-label="${esc(L('App suchen …', 'Search for an app …'))}"><div class="ek-wahl" id="ek-app-liste">${appListe(l, '')}</div>${nebenbei(`data-l="${esc(l)}"`, false)}`); return; }
    const liste = ladenApps(ladenName(l), appsDa).moeglich, p = prospekte(ladenName(l)), d = `data-l="${esc(l)}"`;
    fenster(`<h2>${esc(ladenName(l))}</h2><div class="ek-wahl">${appKnoepfe(l, liste)}${prospektBruecke() ? p.map((x) => `<button class="knopf" data-a="ek-app-prospekt" ${d} data-u="${esc(x.adresse)}" aria-label="${esc(p.length > 1 ? fuelle(L('Prospekt {0}', '{0} leaflet'), x.name) : L('Prospekt', 'Leaflet'))}">${ic('prospekt')}<span>${esc(x.name || L('Prospekt', 'Leaflet'))}</span></button>`).join('') : ''}</div>${nebenbei(d, appsDa.length)}`);
  }
  /* Langer Druck auf das Zeichen (am Rechner rechte Maustaste; Klaus 30.12.2026: „nochmal die Einstellungen für die verschiedenen Filialen“): App oder Prospekt noch einmal wählen, gemerkt je Laden auf diesem Gerät. Der kurze Tipp
     öffnet danach das Gewählte. Den Markt am Ort kann nur die App des Ladens oder die Prospekt-Seite selbst umstellen; das steht hinter dem Fragezeichen. */
  async function filialeWahl(l) {
    const inApp = !!appBruecke(); if (inApp) await appsHolen(); const n = ladenName(l), f = !inApp || prospektBruecke() ? filialen(n) : [], jetzt = E().ekApp?.[l], app_ = inApp && jetzt !== 'prospekt' ? appVon(l) : null, pr = !app_ && (!inApp || jetzt === 'prospekt') ? prospektVon(l) : null, d = `data-l="${esc(l)}"`, an = (x) => `class="knopf ${x ? 'akz' : ''}" aria-pressed="${!!x}"`;
    const m = inApp ? ladenApps(n, appsDa).moeglich : [], liste = app_ && !m.includes(app_) ? [app_, ...m] : m;
    const kachel = (x) => `${x ? ic('haken') : ''}`;
    fenster(`<h2>${esc(n)} ${frag(L('Was du hier wählst, öffnet danach der kurze Tipp. Deinen Markt am Ort stellst du in der App des Ladens oder im Prospekt selbst ein.', 'What you choose here is what the short tap opens afterwards. You set your local store in the shop’s own app or in the leaflet itself.'))}</h2><div class="ek-wahl">${liste.map((a) => `<button ${an(a === app_)} data-a="ek-app-nimm" ${d} data-p="${esc(a.paket)}">${kachel(a === app_)}<span>${esc(a.name)}</span></button>`).join('')}${f.map((x) => { const da = pr && x.adresse === pr.adresse; return `<a ${an(da)} data-a="ek-filiale" ${d} data-k="${esc(x.kennung)}" href="${esc(x.adresse)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(x.name ? fuelle(L('Prospekt {0}', '{0} leaflet'), x.name) : L('Prospekt', 'Leaflet'))}">${ic('prospekt')}<span>${esc(x.name || L('Prospekt', 'Leaflet'))}</span></a>`; }).join('')}</div>${inApp ? nebenbei(d, appsDa.length) : ''}`);
  }
  A['ek-filiale'] = (e, ev) => { const { l, k } = e.dataset; E().ekFiliale = { ...E().ekFiliale, [l]: k }; if (appBruecke()) E().ekApp = { ...E().ekApp, [l]: 'prospekt' }; sichern(true); if (prospektBruecke()) { ev.preventDefault(); void prospektAuf(l, e.href); } setTimeout(() => { fensterZu(); zeichne(); }, 0); };
  { let uhr = 0, ab = null, lang = 0, schluck = false; const zeichen = (ev) => ev.target.closest?.('.ek-prospekt'), los = (e) => { lang = performance.now(); void filialeWahl(e.dataset.l); }, halt = () => { clearTimeout(uhr); ab = null; };
    document.addEventListener('pointerdown', (ev) => { halt(); schluck = false; const e = zeichen(ev); if (!e || ev.button) return; ab = { x: ev.clientX, y: ev.clientY }; uhr = setTimeout(() => { ab = null; schluck = true; los(e); }, 480); });
    document.addEventListener('pointermove', (ev) => { if (ab && Math.hypot(ev.clientX - ab.x, ev.clientY - ab.y) > 10) halt(); }); document.addEventListener('pointerup', halt); document.addEventListener('pointercancel', halt);
    document.addEventListener('contextmenu', (ev) => { const e = zeichen(ev); if (!e) return; ev.preventDefault(); const schon = performance.now() - lang < 1500; halt(); if (!schon) los(e); });
    document.addEventListener('click', (ev) => { if (!schluck) return; schluck = false; ev.preventDefault(); ev.stopImmediatePropagation(); }, true); }   /* das Loslassen ist kein Tipp, auch nicht auf den Knopf, der jetzt unter dem Finger liegt */
  A['ek-app-alle'] = (e) => appWahl(e.dataset.l, true);
  A['ek-app-waehlen'] = async (e) => { await appsHolen(); appWahl(e.dataset.l, true); };
  A['ek-app-nimm'] = (e) => { const l = e.dataset.l; E().ekApp = { ...E().ekApp, [l]: e.dataset.p }; sichern(true); fensterZu(); zeichne(); void appAuf(l, e.dataset.p); };
  A['ek-app-store'] = (e) => { fensterZu(); appBruecke().suchen({ wort: ladenWort(ladenName(e.dataset.l)) }).catch(() => melde(L('Der Play Store lässt sich nicht öffnen.', 'The Play Store cannot be opened.'))); };
  A['ek-app-prospekt'] = (e) => { fensterZu(); void prospektAuf(e.dataset.l, e.dataset.u); };
  /* Android fragt selbst, ob die Leiste über anderen Apps stehen darf; wir sagen vorher in einem Satz, wofür. */
  const appFrage = (l, paket, nochmal) => fenster(`<h2>${L('Mikrofon über der App?', 'Microphone on top of the app?')}</h2><p>${nochmal ? L('Android hat es noch nicht erlaubt. Ist der Schalter grau: in den App-Infos oben rechts auf ⋮ und „Eingeschränkte Einstellungen zulassen“.', 'Android has not allowed it yet. If the switch is grey: in the app info tap ⋮ at the top right and “Allow restricted settings”.') : L('Dafür „Über anderen Apps einblenden“ für Mein Rezeptbuch einschalten, dann zurück.', 'Turn on “Appear on top” for Mein Rezeptbuch, then come back.')}</p><div class="reihe"><button class="knopf akz" data-a="ek-app-darf" data-l="${esc(l)}" data-p="${esc(paket)}">${L('Erlauben', 'Allow')}</button>${nochmal ? `<button class="knopf" data-a="ek-app-darf" data-i="1" data-l="${esc(l)}" data-p="${esc(paket)}">${L('App-Infos', 'App info')}</button>` : ''}<button class="knopf" data-a="ek-app-ohne" data-l="${esc(l)}" data-p="${esc(paket)}">${L('Ohne Mikrofon öffnen', 'Open without microphone')}</button></div>`);
  A['ek-app-darf'] = async (e) => { const { l, p, i } = e.dataset; let r = {}; try { r = await appBruecke().erlauben({ info: !!i }); } catch { /* bleibt aus */ } if (r.ueber) { fensterZu(); void appAuf(l, p); } else appFrage(l, p, true); };
  A['ek-app-ohne'] = (e) => { fensterZu(); void appAuf(e.dataset.l, e.dataset.p, true); };
  async function appAuf(l, paket, ohne = false) {
    const P = appBruecke(); let leiste = !ohne && app.sprechenGeht();
    if (leiste) { let ueber = false; try { ueber = (await P.darf()).ueber; } catch { /* dann ohne */ } if (!ueber) { appFrage(l, paket); return; } leiste = !!(await app.mikro()); }
    if (leiste) leisteAn(P, l);
    try { const r = await P.oeffnen({ paket, leiste, zu: L('Zurück zur Einkaufsliste', 'Back to the shopping list'), klein: L('Leiste klein machen', 'Shrink the bar'), sprechen: L('Sprechen', 'Speak'), gut: L('Fertig', 'Done'), hinweis: prosp?.hinweis || '', titel: L('Einkaufsliste hört auf Tipp zu', 'Shopping list listens when tapped') }); if (!r?.leiste) prospektZu(); }
    catch { prospektZu(); appsDa = null; melde(L('Die App lässt sich nicht öffnen.', 'The app cannot be opened.')); }
  }
  A['ek-prospekt-gewaehlt'] = (e, ev) => { if (prospektBruecke()) { ev.preventDefault(); void prospektAuf(e.dataset.l, e.href); } E().ekAldi = e.dataset.n; sichern(true); setTimeout(() => { fensterZu(); zeichne(); }, 0); };

  /* Die Einkaufsliste: jeder Laden eine eigene Liste (breit Spalten, schmal untereinander). */
  const NEU = { neu: () => L('neu dazugekommen', 'newly added'), mehr: () => L('mehr als vorher', 'more than before'), weniger: () => L('weniger als vorher', 'less than before'), anders: () => L('geändert', 'changed') }, neuWort = (n) => `<em class="ek-neu">${(NEU[n] || NEU.neu)()}</em>`;
  /* Neben der Zahl die Einheit: Gramm oder Stück ist nicht dasselbe, und was im Rezept in Gramm steht, kauft man oft als Stück oder Packung (Klaus 30.12.2026). Was schon dasteht, bleibt wählbar, auch „Handvoll“. */
  const EINHEITEN = () => ['g', 'kg', 'ml', 'l', L('Stück|Stück', 'piece|pcs'), L('Packung|Packungen', 'pack|packs'), L('Dose|Dosen', 'can|cans'), L('Glas|Gläser', 'jar|jars'), L('Flasche|Flaschen', 'bottle|bottles'), L('Becher|Becher', 'tub|tubs'), L('Beutel|Beutel', 'bag|bags'), L('Bund|Bund', 'bunch|bunches')];
  const einheitWahl = (jetzt, zahl) => { const da = EINHEITEN(), passt = da.find((x) => x.split('|').some((y) => kurz(y).toLowerCase() === kurz(jetzt).toLowerCase())), alle = [...(jetzt && !passt ? [jetzt] : []), ...da], wert = passt || jetzt;
    return `<select class="ek-einheit" id="ek-einheit" data-alt="${esc(wert)}" aria-label="${L('Einheit', 'Unit')}"><option value="" ${wert ? '' : 'selected'}>–</option>${alle.map((x) => `<option value="${esc(x)}" ${x === wert ? 'selected' : ''}>${esc(kurz(einheitWort(x, zahl || '1')))}</option>`).join('')}</select>`; };
  /** Die gewählte Einheit als Wort. Nicht angefasst: wie sie dasteht, nur Einzahl und Mehrzahl folgen der Zahl. */
  const eigenTeile = (text) => { const t = teilen(text); return { zahl: t.zahl, ...(t.zahl ? einheitTeilen(t.name) : { einheit: '', name: t.name }) }; };
  const einheitNeu = (alt, zahl) => { const f = document.getElementById('ek-einheit'); if (!f) return alt; if (f.value === f.dataset.alt && (!f.value.includes('|') || String(zahl).trim() === (document.getElementById('ek-zahl')?.defaultValue ?? ''))) return alt; return einheitWort(f.value, zahl || '1'); };
  /* Freies Feld: vorgeschlagen wird nur, was es auf der Liste schon gibt; ein neuer Name eröffnet eine neue Abteilung. */
  const abtWahl = (x, eigen) => `<div class="ek-form2"><label class="ek-abt"><span>${L('Abteilung', 'Department')}</span><input id="ek-abt" list="ek-abt-da" value="${esc(abtName(x.gruppe))}" maxlength="40" autocomplete="off" enterkeyhint="done"></label><datalist id="ek-abt-da">${[...new Set(aufteilen(app.Z().einkauf, zeilen(), abts()).flatMap((q) => q.gruppen.map((g) => g.gid)))].map((g) => `<option value="${esc(abtName(g))}"></option>`).join('')}</datalist>${eigen ? `<label class="ek-abt ek-preisfeld"><span>${L('Preis', 'Price')}</span><input id="ek-preis" value="${esc(x.preis || '')}" maxlength="16" autocomplete="off" enterkeyhint="done"></label>` : ''}</div>`;
  /* Eine Zeile ist eine einzige Tippfläche (Klaus 30.12.2026: „einmal draufklicken auf den Text oder auf das gesamte Feld bringt es in den Erledigt-Modus“): antippen hakt ab. Rechts der Stift öffnet Zahl und Zutat als
     zwei Felder in derselben Zeile, ein Tipp auf die Menge dasselbe mit aufgeklappter Einheit (Klaus: „mit dem Klick auf die Einheit am einfachsten“), bei Zutaten aus einem Rezept nur die Zahl; daneben das Kreuz. Langes Drücken bleibt dem Verschieben (Klaus: „dauerhaft draufdrücken ist verschieben, das passt nicht … ein Stift“). */
  /* Einzelnes von der Liste nehmen (Klaus 30.12.2026: „einen falschen Eintrag beiseite schieben und löschen“): das Kreuz am Ende der Zeile oder die Zeile zur Seite wischen (unten). */
  const stiftKnopf = (k, name) => `<button class="ek-x" data-a="ek-aendern" data-k="${k}" aria-label="${esc(fuelle(L('{0} ändern', 'Change {0}'), name))}">${ic('stift')}</button>`;
  const wegKnopf = (k, name) => `<button class="ek-x weg" data-a="ek-weg" data-k="${k}" aria-label="${esc(fuelle(L('{0} von der Liste nehmen', 'Take {0} off the list'), name))}">${ic('x')}</button>`;
  function weg(k) { const x = ekZeilen().find((y) => y.schluessel === k), vorher = app.Z().einkauf; if (!x) return; app.setzeEinkauf(postenWeg(vorher, x)); app.aufraeumen(); if (E().ekNeu?.[k]) delete E().ekNeu[k]; sichern(); zeichne();
    melde(fuelle(L('„{0}“ entfernt', '“{0}” removed'), x.name), L('Rückgängig', 'Undo'), () => { app.setzeEinkauf(vorher); sichern(); zeichne(); }); }
  A['ek-weg'] = (e) => { const k = e.dataset.k; if (offen && !fertig()) return; weg(k); };
  const zeileHtml = (x, an, neu, was, menge, name) => { const k = esc(x.schluessel); return `<div class="ek-zeile ${x.eigen ? 'eigen' : 'rez'} ${an ? 'ok' : ''}${neu ? ' neu' : ''}" data-k="${k}" data-n="${esc(x.natur)}"><button class="ek-hak" data-a="ek-haken" data-k="${k}" aria-pressed="${an}"><span class="ek-box">${an ? ic('haken') : ''}</span><span class="was">${was}${neu ? `<small> ${neuWort(neu)}</small>` : ''}</span></button>${menge ? `<button class="ek-mg" data-a="ek-menge" data-k="${k}" aria-label="${esc(fuelle(L('{0} ändern', 'Change {0}'), `${menge} ${name}`))}"><b class="ek-menge">${esc(kurz(menge))}</b></button>` : ''}${stiftKnopf(k, name)}${wegKnopf(k, name)}</div>`; };
  const eigenHtml = (x, an, neu) => { const k = esc(x.schluessel), v = zeigen(x.name);
    if (offen?.k === x.schluessel) { const t = eigenTeile(offen.von), u = t; return `<form class="ek-zeile ek-form" data-form="ek-aendern" data-k="${k}" autocomplete="off"><input class="ek-zahl" id="ek-zahl" value="${esc(t.zahl)}" inputmode="decimal" maxlength="9" enterkeyhint="done" aria-label="${L('Zahl', 'Number')}" placeholder="1">${einheitWahl(u.einheit, t.zahl)}<input class="ek-name" id="ek-name" value="${esc(u.name)}" maxlength="200" enterkeyhint="done" aria-label="${L('Was', 'What')}"><button class="ek-fertig" type="submit" aria-label="${L('Fertig', 'Done')}" title="${L('Fertig', 'Done')}">${ic('haken')}</button>${abtWahl(x, true)}</form>`; }
    return zeileHtml(x, an, neu, `${esc(v.name)}${x.preis ? `<i class="ek-preis"> ${esc(x.preis)}</i>` : ''}`, v.menge, v.name); };
  const ekZeileHtml = (x, E_) => { const an = !!E_.haken[x.schluessel], neu = !an && E().ekNeu?.[x.schluessel]; if (x.eigen) return eigenHtml(x, an, neu);
    const k = esc(x.schluessel); if (offen?.k === x.schluessel) { const t = mengeTeilen(offen.menge); return `<form class="ek-zeile ek-form" data-form="ek-aendern" data-k="${k}" autocomplete="off"><input class="ek-zahl" id="ek-zahl" value="${esc(t.zahl)}" inputmode="decimal" maxlength="24" enterkeyhint="done" aria-label="${L('Zahl', 'Number')}" placeholder="${esc(mengeTeilen(offen.gerechnet).zahl)}">${/\+/.test(t.zahl) ? '' : einheitWahl(t.einheit, t.zahl)}<span class="was">${esc(x.name)}</span><button class="ek-fertig" type="submit" aria-label="${L('Fertig', 'Done')}" title="${L('Fertig', 'Done')}">${ic('haken')}</button>${abtWahl(x)}</form>`; }
    return zeileHtml(x, an, neu, esc(x.name), x.menge, x.name); };
  /* Läden am breiten Schirm: so viele Spalten, dass kein Name in seine Menge ragt (gemessen, nicht geschätzt: am Tablet kann die Schrift des Geräts größer sein). Was nicht daneben passt, steht unter der kürzesten Spalte;
     der letzte Laden einer Spalte reicht bis unten, damit man auch dort etwas hineinziehen kann. */
  let stapelBild = '', stapelUhr = null;
  function stapeln() {
    const li = document.getElementById('ek-liste'); if (!li) return; const l = [...li.children];
    if (!matchMedia('(min-width:700px)').matches) { li.removeAttribute('style'); l.forEach((x) => x.removeAttribute('style')); stapelBild = ''; return; }
    const LUECKE = 14, breit = li.clientWidth, viele = Math.max(1, Math.min(l.length, Math.floor((breit + LUECKE) / (290 + LUECKE)))), namen = [...li.querySelectorAll('.ek-hak .was')].filter((x) => !/\S{25}/.test(x.textContent)) /* ein einzelnes Wortungetüm wird getrennt und nimmt den anderen keine Spalte weg */, setz = (n, hoechstens) => { li.style.gridTemplateColumns = `repeat(${n},minmax(0,${hoechstens}px))`; };
    li.classList.add('misst', 'eng'); li.style.gridAutoRows = ''; l.forEach((x) => x.removeAttribute('style')); let n = viele;
    const passt = () => { let eng = 0; for (const x of namen) if (x.scrollWidth > x.clientWidth + 1) eng++; return eng <= (n === 2 ? namen.length / 10 : 0); };   /* bevor nur noch eine Spalte bleibt und die Hälfte leer steht, darf ein einzelner langer Name getrennt werden */
    for (;; n--) { setz(n, 440); if (passt()) break; const je = (breit - (n - 1) * LUECKE) / n; if (je > 440) { setz(n, 640); if (passt()) break; } if (n === 1 || je >= 640) break; }
    li.classList.remove('eng'); const hoch = l.map((x) => Math.ceil(x.getBoundingClientRect().height / (li.getBoundingClientRect().width / li.offsetWidth || 1))), spalte = Array(n).fill(0), letzte = [];
    l.forEach((x, i) => { const s = spalte.indexOf(Math.min(...spalte)); x.style.gridArea = `${spalte[s] + 1} / ${s + 1} / span ${hoch[i]}`; letzte[s] = [x, spalte[s]]; spalte[s] += hoch[i] + LUECKE; });
    const unten = Math.max(...spalte) - LUECKE; letzte.forEach(([x, ab], s) => { x.style.gridArea = `${ab + 1} / ${s + 1} / ${unten + 1}`; });
    li.style.gridAutoRows = '1px'; li.classList.remove('misst'); stapelBild = bildVon(li);
  }
  const bildVon = (li) => [li.clientWidth, ...[...li.querySelectorAll('.ek-gruppe,.ek-laden-leer')].map((x) => Math.round(x.offsetHeight))].join();
  /* Nach jedem Zeichnen, und wenn sich Breite, Schriftgröße oder die Höhe einer Abteilung ändert */
  function stapelnAn() { stapeln(); const li = document.getElementById('ek-liste'); stapelUhr?.disconnect(); if (!li || typeof ResizeObserver !== 'function') return; stapelUhr = new ResizeObserver(() => { if (li.isConnected && bildVon(li) !== stapelBild) stapeln(); }); for (const x of [li, ...li.querySelectorAll('.ek-gruppe,.ek-laden-leer')]) stapelUhr.observe(x); }
  /* Abgehaktes rutscht nach unten (Klaus 30.12.2026: „abgehakt, eingekauft, im Wagen, die anderen rutschen nach oben … nicht jedes Mal so viel scrollen innerhalb einer Abteilung“): ans Ende seiner Abteilung, eine fertige
     Abteilung hinter die offenen. Nur die Ansicht: gemerkt bleibt die Reihenfolge, wer den Haken zurücknimmt, steht wieder an seinem Platz. Unter dem Finger springt nichts: `gezeigt` hält die Reihenfolge fest, bis eine gute
     Sekunde lang niemand die Liste berührt hat, dann rutscht alles auf einmal; währenddessen zählt kein Tipp, sonst träfe er den Nachbarn. */
  const RUTSCH_RUHE = 1200, RUTSCH_ZEIT = 280; let gezeigt = null, rutschUhr = 0, beruehrt = 0, gedrueckt = false;
  const unten = (k) => !!gezeigt?.has(k);
  function gezeigtJetzt(haken) { const da = Object.keys(haken).filter((k) => haken[k]);
    if (!gezeigt || !document.getElementById('ek-liste')) { gezeigt = new Set(da); clearTimeout(rutschUhr); return; }   /* frisch geöffnet: gleich geordnet */
    if (da.length !== gezeigt.size || da.some((k) => !gezeigt.has(k))) rutschBald(); }
  const rutschBald = () => { clearTimeout(rutschUhr); rutschUhr = setTimeout(rutschen, Math.max(60, beruehrt + RUTSCH_RUHE - performance.now())); };
  function rutschen() {
    const li = document.getElementById('ek-liste'); if (!li) { gezeigt = null; return; } if (gedrueckt || offen || ez || document.querySelector('#fensterort .fenster') || performance.now() - beruehrt < RUTSCH_RUHE - 20) { beruehrt = Math.max(beruehrt, performance.now() - RUTSCH_RUHE + 300); rutschBald(); return; }
    const teile = () => [...document.querySelectorAll('#ek-liste .ek-zeile, #ek-liste .ek-gruppe > h3')], name = (e) => e.closest('.ek-laden').dataset.l + '\n' + (e.dataset.k ?? 'g ' + e.dataset.g), vor = new Map(teile().map((e) => [name(e), e.getBoundingClientRect()])), y = scrollY;
    gezeigt = new Set(Object.keys(app.Z().einkauf.haken).filter((k) => app.Z().einkauf.haken[k])); zeichne(); if (scrollY !== y) scrollTo(0, y);
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; const neu = document.getElementById('ek-liste'); if (!neu) return; neu.style.pointerEvents = 'none'; setTimeout(() => { neu.style.pointerEvents = ''; }, RUTSCH_ZEIT + 60);
    requestAnimationFrame(() => { for (const e of teile()) { const a = vor.get(name(e)), b = e.getBoundingClientRect(); if (!a || !a.height || Math.abs(a.top - b.top) + Math.abs(a.left - b.left) < 2) continue; e.animate?.([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px)` }, { transform: 'none' }], { duration: RUTSCH_ZEIT, easing: 'ease-out' }); } });
  }
  for (const [art, an] of [['pointerdown', true], ['pointerup', false], ['pointercancel', false]]) document.addEventListener(art, (ev) => { gedrueckt = an && !!ev.target.closest?.('#ek-liste'); if (gedrueckt || !an) beruehrt = performance.now(); }, true);
  /* So steht es da: Offenes zuerst, sonst die gemerkte Reihenfolge */
  const ordnen = (laeden) => laeden.map((l) => { const gruppen = l.gruppen.map((g) => ({ ...g, zeilen: [...g.zeilen.filter((x) => !unten(x.schluessel)), ...g.zeilen.filter((x) => unten(x.schluessel))] })), fertig = (g) => g.zeilen.length > 0 && g.zeilen.every((x) => unten(x.schluessel)); return { ...l, gruppen: [...gruppen.filter((g) => !fertig(g)), ...gruppen.filter(fertig)] }; });
  /* Abgelegt wird in der gemerkten Reihenfolge, nicht in der gezeigten: sonst stünde Abgehaktes danach für immer hinten. */
  function echteStelle({ laden, gruppe, vor, reihe }, k) { const u = aufteilen(app.Z().einkauf, zeilen(), abts()).find((l) => l.laden === laden)?.gruppen.find((g) => g.gid === gruppe)?.zeilen.map((x) => x.schluessel).filter((x) => x !== k) || []; if (u.length !== reihe.length) return { vor, reihe };
    const i = vor == null ? reihe.length : reihe.indexOf(vor), davor = reihe[i - 1]; return { reihe: u, vor: (vor == null || unten(vor)) && davor && !unten(davor) ? u[u.indexOf(davor) + 1] ?? null : vor }; }
  function html() {
    queueMicrotask(stapelnAn); gezeigtJetzt(app.Z().einkauf.haken);
    const E_ = app.Z().einkauf, posten = ekPosten(), leer = !posten.length && !E_.eigene.length, abg = app.abgleich();
    let h = `<div class="ueber"><h2 style="font-size:19px">${L('Einkaufsliste', 'Shopping list')}</h2><small>${fuelle(L('{0} offen', '{0} open'), ekOffen())}${abg ? `<span id="ek-abg-stand" class="${abg.schlecht ? 'abg-fehler' : ''}">${esc(abg.stand || '')}</span>` : ''}</small>${abg ? `<button class="chip nur-symbol" data-a="abg-jetzt" aria-label="${L('Jetzt abgleichen', 'Sync now')}" title="${L('Jetzt abgleichen', 'Sync now')}">${ic('abgleich')}</button>` : ''}${leer ? '' : druckKnopf('ek-drucken')}</div>`;
    const nz = app.neuZahl(); if (nz) h += `<button class="ek-neu-zeile" data-a="ek-neu-gesehen" aria-label="${L('Gesehen', 'Seen')}"><span>${esc(nz === 1 ? L('1 neu dazugekommen', '1 newly added') : fuelle(L('{0} neu dazugekommen', '{0} newly added'), nz))}</span>${ic('x')}</button>`;
    if (leer) h += `<div class="leer"><div class="reihe"><button class="knopf" data-a="geh" data-zu="start">${ic('buch')}${L('Zu den Rezepten', 'To the recipes')}</button><button class="knopf" data-a="geh" data-zu="plan">${ic('plan')}${L('Zum Wochenplan', 'To the week plan')}</button></div></div>`;
    else h += `<div class="quellen">${posten.map((p) => `<span class="quelle-chip" data-uid="${esc(p.rezept.uid)}" title="${L('Auf einen Laden ziehen: alle Zutaten dorthin', 'Drag onto a shop: all its ingredients go there')}">${p.rezept.img ? `<img src="${esc(p.rezept.img)}" alt="">` : ''}${esc(p.rezept.name)} · ${p.portionen}<button data-a="ek-rezept-weg" data-uid="${esc(p.rezept.uid)}" aria-label="${esc(fuelle(L('{0} von der Liste nehmen', 'Take {0} off the list'), p.rezept.name))}">${ic('x')}</button></span>`).join('')}</div>`;
    h += `<div class="laeden"><button class="chip" data-a="ek-laden-neu">${ic('plus')}${L('Laden', 'Shop')}</button>${app.sprechenGeht() ? `<button class="chip" data-a="ek-sprich" data-feld="#ek-feld" aria-pressed="false">${ic('mikro')}${L('Sprechen', 'Speak')}</button>` : ''}${abg ? '' : `<button class="chip" data-a="abg-auf">${ic('geraete')}${L('Abgleichen', 'Sync')}</button>`}${frag(L('Jeder Laden ist eine eigene Liste. Eine Zutat mit der Maus festhalten oder mit dem Finger lange drücken und in einen anderen Laden, eine andere Gruppe oder an eine andere Stelle ziehen. Ein Gericht oben auf einen Laden ziehen: alle seine Zutaten gehen dorthin. Eine Gruppe an der Überschrift ziehen: jeder Laden merkt sich seine Reihenfolge.', 'Each shop is a list of its own. Hold an ingredient with the mouse, or long-press it with a finger, and drag it into another shop, another group or another place. Drag a dish at the top onto a shop: all its ingredients go there. Drag a group by its heading: each shop keeps its own order.'))}</div>
     <div class="ek-laeden" id="ek-liste">`;
    ordnen(aufteilen(E_, zeilen(), abts())).forEach(({ laden, gruppen }, i) => {
      const alle = gruppen.flatMap((g) => g.zeilen), hab = alle.filter((x) => E_.haken[x.schluessel]).length, zu = !!E().ekZu?.[laden];
      /* Der Name klappt den Laden ein und aus (Klaus 30.12.2026, nach seinem Bild): erledigt/alle und ein Balken bleiben stehen. Gemerkt nur auf diesem Gerät. */
      h += `<section class="ek-laden ${zu ? 'zu' : ''}" data-l="${esc(laden)}"><div class="ek-laden-kopf"><button class="ek-laden-auf" data-a="ek-laden-auf" data-l="${esc(laden)}" aria-expanded="${!zu}"><h3>${ic('markt')}<span>${esc(ladenName(laden))}</span></h3>${alle.length ? `<small aria-label="${esc(fuelle(L('{0} von {1} erledigt', '{0} of {1} done'), hab, alle.length))}">${hab}/${alle.length}</small>` : ''}<i class="ek-pfeil" aria-hidden="true"></i></button>${prospektHtml(laden)}<button class="chip nur-symbol" data-a="ek-laden-menue" data-l="${esc(laden)}" aria-label="${esc(fuelle(L('Laden „{0}“ umbenennen oder löschen', 'Rename or delete shop “{0}”'), ladenName(laden)))}">${ic('stift')}</button></div>${alle.length ? `<div class="ek-balken" aria-hidden="true"><i style="width:${Math.round(hab / alle.length * 100)}%"></i></div>` : ''}`
        + (zu ? '' : (gruppen.length ? gruppen.map(({ gid, zeilen: zl }) => { const gz = !!E().ekZu?.[laden + '\n' + gid], n = zl.filter((x) => !E_.haken[x.schluessel]).length, name = esc(abtName(gid)), da = aktivIn(laden) === gid, d = `data-l="${esc(laden)}" data-g="${esc(gid)}"`;
          return `<div class="ek-gruppe ${gz ? 'zu' : ''} ${da ? 'aktiv' : ''}" data-g="${esc(gid)}"><h3 role="button" tabindex="0" data-a="ek-abt-tipp" ${d} aria-pressed="${da}">${ic('griff')}<span>${name}</span>${gz ? `<small>${n || '✓'}</small>` : ''}${da ? `<button class="mik" data-a="ek-abt-menue" ${d} aria-label="${esc(fuelle(L('Abteilung „{0}“ umbenennen', 'Rename department “{0}”'), abtName(gid)))}">${ic('stift')}</button>` : ''}${app.sprechenGeht() ? `<button class="mik" data-a="ek-sprich" data-feld="#${i ? 'ek-feld-' + i : 'ek-feld'}" ${d} aria-pressed="false" aria-label="${esc(fuelle(L('Für „{0}“ sprechen', 'Speak for “{0}”'), abtName(gid)))}">${ic('mikro')}</button>` : ''}<button class="mik" data-a="ek-laden-auf" data-l="${esc(laden + '\n' + gid)}" aria-expanded="${!gz}" aria-label="${esc(fuelle(gz ? L('{0} aufklappen', 'Expand {0}') : L('{0} einklappen', 'Collapse {0}'), abtName(gid)))}"><i class="ek-pfeil" aria-hidden="true"></i></button></h3>${gz ? '' : zl.map((x) => ekZeileHtml(x, E_)).join('')}</div>`; }).join('')
          : `<div class="ek-laden-leer">${L('Zutaten hierher ziehen oder unten notieren', 'Drag ingredients here or add them below')}</div>`)
        + ekEigenForm(laden, i)) + `</section>`;
    });
    return h + `</div>` + (leer ? '' : `<div class="reihe" style="margin-top:12px"><button class="knopf" data-a="ek-abgehakt-weg">${L('Abgehaktes entfernen', 'Remove ticked items')}</button><button class="knopf rot" data-a="ek-leeren">${L('Liste leeren', 'Clear list')}</button></div>`);
  }
  /* Jeder Laden hat sein eigenes Feld (Klaus: „was dort notiert wird, landet in genau diesem Laden“). */
  const ekEigenForm = (laden, i) => { const id = i ? 'ek-feld-' + i : 'ek-feld';
    return `<form class="suche ek-eigen" data-form="ek-eigen" data-l="${esc(laden)}">${ic('plus')}<input name="t" id="${id}" placeholder="${esc(aktivIn(laden) ? fuelle(L('Für „{0}“ …', 'For “{0}” …'), abtName(aktivIn(laden))) : L('Noch etwas, z. B. Küchenrolle', 'Something else, e.g. kitchen roll'))}" aria-label="${esc(fuelle(L('Eigenen Posten notieren: {0}', 'Add an item of your own: {0}'), ladenName(laden)))}" autocomplete="off" enterkeyhint="done">${app.sprechenGeht() ? `<button type="button" class="mik" data-a="ek-sprich" data-feld="#${id}" data-l="${esc(laden)}" aria-label="${esc(fuelle(L('Für „{0}“ sprechen', 'Speak for “{0}”'), ladenName(laden)))}" aria-pressed="false">${ic('mikro')}</button>` : ''}</form>`; };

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
    /* „Butter“ steht schon da, jetzt „zweimal Butter“: die Zeile bekommt ihre Zahl, keine zweite Zeile. */
    const mitZahl = (text) => { const v = zeigen(text), x = v.menge && hol().eigene.find((y) => !hol().haken['eig:' + y.id] && y.text.trim().toLowerCase() === v.name.toLowerCase()); if (!x) return null; setz({ ...hol(), eigene: hol().eigene.map((y) => (y === x ? { ...y, text } : y)) }); return hol().eigene.find((y) => y.id === x.id); };
    const legeAn = (n) => { const a = ladenNeu(hol(), n); if (a.neu) setz(a.lae); return a; }, inLaden = (k, l) => { if (l && (l !== ladenListe(hol())[0] || ladenVon(hol(), k) !== l)) setz(zeilenInLaden(hol(), [k], l)); }, getan = [], nicht = [];
    if (laden) aktiv = { l: laden, g: gid || (aktiv?.l === laden ? aktiv.g : null) };
    for (const b of saetze.flatMap((t) => einkaufBefehl(t, { laeden: ladenListe(vorher).map(ladenName), sprache: spr(), abteilungen: abts().map((g) => ({ id: g.id, name: heisst(g) })) }))) {
      if (b.art === 'laden') { const a = legeAn(b.name); if (a.name) { aktiv = { l: a.name, g: null }; getan.push(fuelle(a.neu ? L('Laden „{0}“', 'Shop “{0}”') : L('Den Laden „{0}“ gibt es schon', 'The shop “{0}” already exists'), ladenName(a.name))); } continue; }
      if (b.art === 'abteilung') { const l = (b.laden && kennung(b.laden)) || (ladenListe(hol()).includes(aktiv?.l) ? aktiv.l : ladenListe(hol())[0]), id = b.id || abteilungAus(b.name, abts(), heisst); setz(abteilungAuf(hol(), l, id)); aktiv = { l, g: id }; getan.push(fuelle(L('Abteilung „{0}“', 'Department “{0}”'), abtName(id)) + (ladenListe(hol()).length > 1 ? ` · ${ladenName(l)}` : '')); continue; }
      if (b.art === 'umziehen') { const nach = b.neu ? legeAn(b.laden).name : kennung(b.laden), wo = aufteilen(hol(), zeilen(), abts()).filter((x) => x.laden !== nach && x.gruppen.some((y) => y.gid === b.id)).map((x) => x.laden), von = wo.includes(aktiv?.l) ? [aktiv.l] : wo;
        if (nach && von.length) { for (const l of von) setz(abteilungInLaden(hol(), zeilen(), l, b.id, nach)); aktiv = { l: nach, g: null }; getan.push(`${abtName(b.id)} → ${ladenName(nach)}`); continue; } }   /* sonst ist vielleicht ein Produkt gemeint, das so heißt */
      const zeile = b.art === 'dazu' ? null : zeileFinden(zeilen(), b.text);
      if (b.art === 'ab' || b.art === 'weg') { if (!zeile) { nicht.push(b.text); continue; } if (b.art === 'weg') { setz(postenWeg(hol(), zeile)); app.aufraeumen(); getan.push('− ' + zeile.name); } else { setz({ ...hol(), haken: { ...hol().haken, [zeile.schluessel]: true } }); getan.push('✓ ' + zeile.name); } continue; }
      if (b.art === 'umziehen' && !zeile) { nicht.push(b.text); continue; }
      if (zeile && b.gruppe) { setz(zuordnen(hol(), zeile, b.gruppe)); getan.push(`${zeile.name} → ${abtName(b.gruppe)}`); continue; }
      const genannt = b.neu || b.neuerLaden ? legeAn(b.laden).name : b.laden && kennung(b.laden), hier = ladenListe(hol()).includes(aktiv?.l) ? aktiv.l : null, ziel = genannt || hier;
      if (zeile) { inLaden(zeile.schluessel, genannt); getan.push(`${zeile.name} → ${ladenName(genannt)}`); continue; }
      const da = hol().eigene.find((x) => x.text.toLowerCase() === b.text.toLowerCase() && !hol().haken['eig:' + x.id]) || mitZahl(b.text); let k = da && 'eig:' + da.id; if (!da) { const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5); k = 'eig:' + id; setz({ ...hol(), eigene: [...hol().eigene, { id, text: b.text, ...(b.preis ? { preis: b.preis } : {}) }] }); } else if (b.preis && da.preis !== b.preis) setz({ ...hol(), eigene: hol().eigene.map((x) => (x.id === da.id ? { ...x, preis: b.preis } : x)) });
      const g = b.gruppe || (!genannt || genannt === hier ? aktivIn(hier) : null); inLaden(k, ziel); if (g) setz(zuordnen(hol(), { schluessel: k, name: b.text, eigen: true }, g)); const steht = zeilen().find((x) => x.schluessel === k); getan.push(`+ ${b.text}${b.preis ? ' ' + b.preis : ''} · ${abtName(hol().zuGruppe?.[k] || steht.gruppe)}` + (ziel && ladenListe(hol()).length > 1 ? ` · ${ladenName(ziel)}` : ''));
    }
    if (getan.length) { sichern(); zeichne(); }
    const fehlt = getan.length && nicht.length ? ' · ' + fuelle(L('„{0}“ steht nicht auf der Liste', '“{0}” is not on the list'), nicht[0]) : '';
    sagen(getan.join(', ') + fehlt || (nicht.length ? fuelle(L('„{0}“ steht nicht auf der Liste', '“{0}” is not on the list'), nicht[0]) : L('Das habe ich nicht verstanden.', 'I did not understand that.')), getan.length ? L('Rückgängig', 'Undo') : '', () => { app.setzeEinkauf(vorher); sichern(); zeichne(); });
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
  /* Beim Ziehen steht unter jedem offenen Laden EIN weiteres Ziel: „Neue Abteilung“ (Klaus 30.12.2026: „keine vorgefertigten Abteilungen“). Die Zeile unter dem Finger bleibt dabei, wo sie ist. */
  function abtZiele(el) {
    const vorher = el.getBoundingClientRect().top; for (const l of document.querySelectorAll('.ek-laden:not(.zu)')) { const d = document.createElement('div'); d.className = 'ek-abt-ziel'; d.textContent = '+ ' + L('Neue Abteilung', 'New department'); l.insertBefore(d, l.querySelector('.ek-eigen')); }
    const weg = el.getBoundingClientRect().top - vorher; if (weg) scrollBy(0, weg);
  }
  function ezZiel() {
    ez.geist.style.left = ez.x - ez.dx + 'px'; ez.geist.style.top = ez.y - ez.dy + 'px'; ezMarkenWeg(); ez.ziel = null;
    const unter = document.elementFromPoint(ez.x, ez.y), laden = unter?.closest('.ek-laden'); if (!laden) return;
    if (ez.art === 'rezept') { laden.classList.add('ek-ziel-in'); ez.ziel = { laden: laden.dataset.l }; return; }
    const frei = unter.closest('.ek-abt-ziel'); if (frei) { frei.classList.add('ek-ziel-in'); ez.ziel = { laden: laden.dataset.l, neu: true }; return; }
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
    if (e.ziel.neu) { app.setzeEinkauf(zeilenInLaden(app.Z().einkauf, [e.el.dataset.k], e.ziel.laden)); sichern(); zeichne(); neueAbt(e.ziel.laden, e.el.dataset.k); return; }
    const k = e.el.dataset.k, natur = e.el.dataset.n, jetzt = e.el.closest('.ek-gruppe')?.dataset.g || natur;
    if (e.ziel.gruppe == null) { const zielGr = [...document.querySelectorAll('.ek-laden')].find((x) => x.dataset.l === e.ziel.laden)?.querySelector(`.ek-gruppe[data-g="${jetzt}"]`); e.ziel = { ...e.ziel, gruppe: jetzt, vor: null, reihe: zielGr ? [...zielGr.querySelectorAll('.ek-zeile')].map((x) => x.dataset.k).filter((x) => x !== k) : [] }; }
    e.ziel = { ...e.ziel, ...echteStelle(e.ziel, k) }; const x = zeilen().find((y) => y.schluessel === k), neu = zeileVerschieben(app.Z().einkauf, k, { ...e.ziel, natur }, abts()); app.setzeEinkauf(x && e.ziel.gruppe !== jetzt ? zuordnen(neu, x, e.ziel.gruppe) : neu); sichern(); zeichne();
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

  /* Zeile zur Seite wischen: nur das Produkt unter dem Finger bewegt sich, geblättert wird überall sonst (Klaus 30.12.2026: „dass es nicht kollidiert mit dem großen Seitwisch auf eine andere Seite“; app.mjs lässt
     das Blättern auf einer Zeile aus). Senkrecht rollt die Seite wie immer, langes Drücken zieht wie immer. Erst ab einem Drittel der Zeile geht es weg, vorher schnappt es zurück. */
  let wi = null; const wiWeit = () => wi.el.offsetWidth / 3;
  const wiEnde = () => { const w = wi; wi = null; if (!w?.los) return; const el = w.el; el.style.transition = 'transform .16s'; const raum = () => { w.unter.remove(); el.classList.remove('wischt'); el.style.transition = el.style.transform = ''; };
    if (w.fort && el.isConnected) { el.style.transform = `translateX(${w.dx < 0 ? '-' : ''}100%)`; setTimeout(() => { raum(); weg(el.dataset.k); }, 160); } else { el.style.transform = ''; setTimeout(raum, 170); } };
  document.addEventListener('touchstart', (ev) => { if (wi) { wi.fort = false; wiEnde(); return; } const el = ev.touches.length === 1 && ev.target.closest?.('.ek-laden .ek-zeile:not(.ek-form, .wischt)'), t = ev.touches[0]; if (el && app.wischFrei(el, t.clientX, t.clientY)) wi = { el, x: t.clientX, y: t.clientY, dx: 0 }; }, { passive: true });
  document.addEventListener('touchmove', (ev) => { if (!wi) return; const t = ev.touches[0], dx = t.clientX - wi.x, dy = t.clientY - wi.y;
    if (!wi.los) { if (ez?.weit) { wi = null; return; } if (Math.hypot(dx, dy) < 8) return; if (Math.abs(dx) < Math.abs(dy) * 1.5) { wi = null; return; }
      if (ez) { clearTimeout(ez.uhr); ez = null; } const u = wi.unter = document.createElement('i'); u.className = 'ek-unter'; u.setAttribute('aria-hidden', 'true'); u.innerHTML = ic('muell'); u.style.top = wi.el.offsetTop + 'px'; u.style.height = wi.el.offsetHeight + 'px'; wi.el.parentElement.appendChild(u); wi.el.classList.add('wischt'); wi.los = true; }
    ev.preventDefault(); wi.dx = dx; wi.fort = Math.abs(dx) >= wiWeit(); wi.unter.classList.toggle('fort', wi.fort); wi.unter.classList.toggle('rechts', dx < 0); wi.el.style.transform = `translateX(${dx}px)`; }, { passive: false });
  document.addEventListener('touchend', () => { if (wi) wiEnde(); }, { passive: true }); document.addEventListener('touchcancel', () => { if (wi) { wi.fort = false; wiEnde(); } }, { passive: true });

  /* Laden umbenennen oder löschen; seine Zutaten gehen beim Löschen in den ersten Laden zurück – nach einer Rückfrage. */
  const menue = (e) => { const l = e.dataset.l, n = ladenListe(app.Z().einkauf).length;
    fenster(`<h2>${esc(ladenName(l))}</h2><form class="felder" data-form="laden-um" data-l="${esc(l)}"><label>${L('Name', 'Name')}<input class="feld" name="n" value="${esc(ladenName(l))}" required autocomplete="off"></label><div class="reihe"><button class="knopf akz" type="submit">${L('Umbenennen', 'Rename')}</button><button class="knopf" type="button" data-a="ek-abt-neu" data-l="${esc(l)}">${ic('plus')}${L('Abteilung', 'Department')}</button>${appBruecke() ? `<button class="knopf" type="button" data-a="ek-app-waehlen" data-l="${esc(l)}">${ic('prospekt')}${L('App wählen', 'Choose app')}</button>` : ''}${n > 1 ? `<button class="knopf rot" type="button" data-a="ek-laden-weg" data-l="${esc(l)}">${ic('muell')}${L('Laden löschen', 'Delete shop')}</button>` : ''}<button class="knopf" type="button" data-a="fenster-zu">${L('Abbrechen', 'Cancel')}</button></div></form>`); };
  A['ek-laden-weg'] = (e) => { const l = e.dataset.l, z = ekZeilen().filter((x) => ladenVon(app.Z().einkauf, x.schluessel) === l).length, rest = ladenListe(app.Z().einkauf).filter((x) => x !== l)[0];
    frage(fuelle(L('Laden „{0}“ löschen?', 'Delete shop “{0}”?'), ladenName(l)), z ? fuelle(L('Seine {0} Posten gehen zurück in „{1}“.', 'Its {0} items go back to “{1}”.'), z, ladenName(rest)) : L('Er ist leer.', 'It is empty.'), L('Löschen', 'Delete'), () => {
      const vorher = app.Z().einkauf, a = ladenLoeschen(app.Z().einkauf, l); if (a.art !== 'ok') return; app.setzeEinkauf(a.lae); sichern(); zeichne(); melde(fuelle(L('Laden „{0}“ gelöscht', 'Shop “{0}” deleted'), ladenName(l)), L('Rückgängig', 'Undo'), () => { app.setzeEinkauf(vorher); sichern(); zeichne(); }); }); };
  document.addEventListener('submit', (ev) => { if (ev.target.dataset?.form !== 'laden-um') return; ev.preventDefault(); const alt = ev.target.dataset.l, n = String(new FormData(ev.target).get('n') || '').trim(); if (!n || n === ladenName(alt)) { fensterZu(); return; } const a = ladenUmbenennen(app.Z().einkauf, alt, n);
    if (a.art === 'da') { melde(fuelle(L('Den Laden „{0}“ gibt es schon', 'The shop “{0}” already exists'), n)); return; } if (a.art !== 'ok') return; if (E().ekZu) E().ekZu = Object.fromEntries(Object.entries(E().ekZu).map(([q, w]) => [q === alt || q.startsWith(alt + '\n') ? n + q.slice(alt.length) : q, w])); for (const f of ['ekApp', 'ekFiliale']) if (E()[f]?.[alt]) { const { [alt]: p, ...r } = E()[f]; E()[f] = { ...r, [n]: p }; } app.setzeEinkauf(a.lae); sichern(); fensterZu(); zeichne(); melde(L('Laden umbenannt', 'Shop renamed')); });
  /* Die offenen Posten für den Druck: [{ text, menge, gruppe, abschnitt }] – je Laden in seiner Gruppenfolge; mit mehr als einem Laden steht
     der Laden als eigene Überschrift darüber (druckListe, abschnitt). */
  function einkaufDruckZeilen() {
    const E_ = app.Z().einkauf, mehr = ladenListe(E_).length > 1, aus = [];
    for (const { laden, gruppen } of aufteilen(E_, zeilen(), abts())) for (const { gid, zeilen: zl } of gruppen) { const g = abtName(gid);
      for (const x of zl.filter((y) => !E_.haken[y.schluessel])) aus.push({ ...(x.eigen ? { text: zeigen(x.name).name, menge: zeigen(x.name).menge, ...(x.preis ? { text: `${zeigen(x.name).name} · ${x.preis}` } : {}) } : { text: x.name, menge: kurz(x.menge) }), gruppe: g, ...(mehr ? { abschnitt: ladenName(laden) } : {}) }); }
    return aus;
  }
  /* Notieren je Laden und „＋ Laden“: die Formulare stehen nur in der Einkaufsliste, also erst, wenn dieser Baustein geladen ist. */
  document.addEventListener('submit', (ev) => { const f = ev.target.dataset?.form; if (f !== 'ek-eigen' && f !== 'laden') return; ev.preventDefault();
      if (f === 'ek-eigen') { const { text: t, preis } = preisTeilen(String(new FormData(ev.target).get('t') || '').trim()), l = ev.target.dataset.l; if (!t) return; if (/^(?:neue\s+)?abteilung\s+\S/i.test(t)) { void gesagt([t], l); return; }   /* Getipptes bleibt sonst wörtlich */ const g = aktivIn(l), id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      app.setzeEinkauf({ ...app.Z().einkauf, eigene: [...app.Z().einkauf.eigene, { id, text: t, ...(preis ? { preis } : {}) }] }); if (l && l !== ladenListe(app.Z().einkauf)[0]) app.setzeEinkauf(zeilenInLaden(app.Z().einkauf, ['eig:' + id], l));   /* notiert in diesem Laden → steht in diesem Laden */
      if (g) app.setzeEinkauf(zuordnen(app.Z().einkauf, { schluessel: 'eig:' + id, name: t, eigen: true }, g));
      sichern(); zeichne(); [...document.querySelectorAll('[data-form="ek-eigen"]')].find((x) => x.dataset.l === l)?.querySelector('input')?.focus(); }
      else if (f === 'laden') { const a = ladenNeu(app.Z().einkauf, new FormData(ev.target).get('n')); if (!a.name) return; app.setzeEinkauf(a.lae); sichern(); fensterZu(); zeichne();
      [...document.querySelectorAll('.ek-laden')].find((x) => x.dataset.l === a.name)?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); melde(a.neu ? fuelle(L('Laden „{0}“ angelegt – zieh Zutaten hinein', 'Shop “{0}” created – drag ingredients into it'), a.name) : fuelle(L('Den Laden „{0}“ gibt es schon', 'The shop “{0}” already exists'), ladenName(a.name))); }
  });
  return { sagen, randScroll, menue, html, druckZeilen: einkaufDruckZeilen, abteilungen: abts, abtUmziehen };
}
