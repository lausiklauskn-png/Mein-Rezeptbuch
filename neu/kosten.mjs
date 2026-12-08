// Mein Rezeptbuch · „Quanto costa?“ – Kostenrechner je Rezept (Klaus 01.12.2026, Plan docs/PLAN_2026-12-01_QUANTO-COSTA.md; Bons 07.12.2026).
// Wird erst beim ersten Tipp auf den Rechner (oder bei einem Bon) geladen – nichts davon liegt auf dem Startweg.
//  - Eigenes Fenster je Rezept: Zutaten mit Mengen für die eingestellten Portionen, je Zutat Packung und Preis wie auf dem Bon.
//    Es zählt nur der verbrauchte Anteil (Kern modell/kosten.mjs). Ändern sich die Portionen, ändern sich Mengen und Kosten mit.
//  - Hauptweg: Einkauf per Sprache (das Diktat der App, Google oder Whisper) oder getippt. Dazu Bons vom Epson-Scanner aus
//    <Tresor>/Bons/ (PDF mit Textebene oder .txt) oder über „Teilen“/„Öffnen mit“. Nie ein Foto, nie ein Bild an eine KI.
//  - Zuordnung Posten → Zutat zuerst mit Regeln. Sicher = vorgewählt; unsicher = ein Vorschlag zum Antippen, nie still.
//    Die KI (Anthropic, eigener Schlüssel) hilft nur auf Knopfdruck und nur mit Text; vor dem Senden prüft die Prüfliste den Text
//    und hält einmal an, wenn darin eine Anweisung an eine KI steht. Ohne Bon und ohne Schlüssel geht alles von Hand.
//  - Fenster zu → die Berechnung kommt mit Datum in den Verlauf; am Rezept steht nur der Wert („Kosten 15,00 € · 5 Portionen · 3,00 € pro Portion“).
//  - Ist ein Bon zugeordnet, wandert er nach <Tresor>/Bons/erledigt/.
//  - Klaus 08.12.2026: „1 Dose“ = die ganze Packung (Füllmenge oder Abtropfgewicht als Packung eintragen); fehlt ein Stückgewicht, steht an der
//    Zutat „1 Stück ≈ ___ g“ statt einer Sackgasse; je Zutat „nicht mitrechnen“ (Vorrat, Garten): 0 €, zählt nicht unter „ohne Preis“.
import { leseEinkauf, zuordnen, rechne, preisSetzen, preisWeg, verlaufMerken, preiseJetzt, packungAus, preisZahl, bedarf, letzterPreis, schluessel, preisVerlauf, kostenWerte, ohneSetzen, stueckSetzen, istPackungswort } from '../kern/modell/kosten.mjs';
import { leseBon, istBon, einzelPreis, pdfText, kiAuftrag, kiAntwort } from '../kern/import/bon.mjs';
import { frageClaude, jsonAusAntwort } from '../kern/ki/claude.mjs';
import { kiAnweisungen } from '../kern/pruefung/datei.mjs';
import { pdfjsLaden } from '../kern/ki/reinigung.mjs';
import { skaliere } from '../kern/modell/mengen.mjs';
import { fuelle } from '../kern/oberflaeche/sprache.mjs';

/** app: { L, spr, esc, ic, s, Z(), E(), fenster, fensterZu, beiZu(f), melde, sichern, zeichne, rezept(uid), zeig(r), geb(), mik(sel), frageP,
 *         befehlFrage(stellen), schluesselFenster(a), SK, tresor() → Promise<Tresor-Ordner des Kerns>, euro(v), portionenText(n), istInhalt, geh } */
export function kostenRechner(app) {
  const { L, esc, ic, melde, sichern } = app;
  const $ = (id) => document.getElementById(id);
  const euro = (v) => app.euro(v);
  let K = null;   // offenes Fenster: { uid, n, kosten, vorher, panel }

  const roh = () => (K ? app.rezept(K.uid) : null);
  const faktor = () => { const r = roh(); return K.n / (r?.servings || 4); };
  const zahlText = (v) => (v == null || !Number.isFinite(+v) ? '' : new Intl.NumberFormat(app.geb(), { maximumFractionDigits: 2 }).format(+v));
  const einhText = (e) => ({ stk: L('Stück', 'pcs'), gramm: 'g', liter: 'l', kilo: 'kg', ltr: 'l' }[e] || e || '');
  const packText = (p) => (p && p.menge > 0 ? `${zahlText(p.menge)} ${einhText(p.einheit)}`.trim() : '');
  const datumText = (d) => { const x = new Date(d + 'T12:00:00'); return Number.isNaN(+x) ? String(d) : x.toLocaleDateString(app.geb(), { day: 'numeric', month: 'short', year: 'numeric' }); };
  const prozentText = (p) => (p == null ? '' : (p > 0 ? '+' : p < 0 ? '−' : '±') + Math.abs(p) + ' %');

  /* ---------- eine Zeile je Zutat ---------- */
  function betragText(z) {
    if (z.vorrat) return `<span class="ko-vorrat-t">${L('aus dem Vorrat', 'from the pantry')}</span>`;
    if (z.fehlt === 'preis') return '–';
    if (z.fehlt === 'packung') return `<span class="ko-frag">${L('Packung?', 'Pack size?')}</span>`;
    if (z.fehlt === 'menge') return `<span class="ko-frag">${L('Anteil schätzen', 'Estimate share')}</span>`;
    if (z.fehlt === 'umrechnung') return `<span class="ko-frag">${L('Gewicht je Stück?', 'Weight per piece?')}</span>`;
    if (z.fehlt === 'einheit') return `<span class="ko-frag">${L('Einheit unbekannt', 'Unknown unit')}</span>`;
    return (z.ungefaehr ? L('ca. ', 'approx. ') : '') + euro(z.betrag);
  }
  function zeileHtml(r, z, i, erg) {
    const p = preiseJetzt(K.kosten)[schluessel(z.name)], ohneMenge = bedarf(z).fehlt === 'menge', f = faktor(), menge = [skaliere(z.amt, f), z.unit].filter(Boolean).join(' ');
    const anderswo = p ? null : letzterPreis(app.Z().rezepte.filter((x) => x.uid !== K.uid), z.name);   /* Vorschlag: der zuletzt bekannte Preis aus einem anderen Rezept */
    const letzt = anderswo && !ohneMenge ? `<button class="chip ko-letzt" data-a="ko-letzter" data-i="${i}">${esc(fuelle(L('zuletzt {0} für {1}', 'last {0} for {1}'), euro(anderswo.preis), packText(anderswo)))}</button>` : '';
    const preisWert = p ? (p.anteil != null ? zahlText(p.anteil * f) : zahlText(p.preis)) : '';
    return `<div class="ko-z" data-i="${i}"><span class="ko-name">${menge ? `<b>${esc(menge)}</b> ` : ''}${esc(z.name)}</span>`
      + (ohneMenge ? `<span class="ko-ohne">${L('ohne Menge', 'no amount')}</span>` : `<input class="feld ko-pack" data-i="${i}" value="${esc(packText(p))}" placeholder="${esc(L('500 g', '500 g'))}" aria-label="${esc(fuelle(L('Packung: {0}', 'Pack: {0}'), z.name))}" autocomplete="off">`)
      + `<input class="feld ko-preis" data-i="${i}" inputmode="decimal" value="${esc(preisWert)}" placeholder="${ohneMenge ? '0,10' : '1,99'}" aria-label="${esc(fuelle(ohneMenge ? L('Anteil in Euro: {0}', 'Share in euros: {0}') : L('Preis der Packung: {0}', 'Price of the pack: {0}'), z.name))}" autocomplete="off">`
      + `<span class="ko-betrag" id="ko-b-${i}">${betragText(erg.zeilen[i])}</span>${letzt}`
      + `<span class="ko-extra"><label class="ko-stk" id="ko-stk-${i}"${stueckNoetig(erg.zeilen[i], z) ? '' : ' hidden'}>${esc(fuelle('1 {0} ≈', stueckWort(z)))} <input class="feld ko-stueck" data-i="${i}" inputmode="decimal" value="${esc(zahlText(eigenG(z)))}" placeholder="${esc(L('Gramm', 'grams'))}" aria-label="${esc(fuelle(L('Gewicht je Stück in Gramm: {0}', 'Weight per piece in grams: {0}'), z.name))}" autocomplete="off"> g</label>`
      + `<label class="ko-vorrat"><input type="checkbox" data-i="${i}"${vorratAn(z) ? ' checked' : ''}> ${L('nicht mitrechnen', 'do not count')}</label></span></div>`;
  }
  const eigenG = (z) => ((K.kosten.stueck || {})[schluessel(z.name)] ?? null);
  const vorratAn = (z) => (K.kosten.ohne || []).includes(schluessel(z.name));
  const stueckWort = (z) => (z.unit && !istPackungswort(z.unit) ? z.unit : L('Stück', 'piece'));
  /* Das Feld „1 Stück ≈ ___ g“ steht, wenn die Umrechnung fehlt oder schon ein eigenes Gewicht da ist. */
  const stueckNoetig = (zeile, z) => !zeile.vorrat && (zeile.fehlt === 'umrechnung' || eigenG(z) != null);
  function summeText(erg) {
    if (!(erg.summe > 0)) return L('Noch kein Preis eingetragen.', 'No price entered yet.');
    const ung = erg.ungefaehr ? L('ca. ', 'approx. ') : '';
    return fuelle(L('Kosten {0} · {1} · {2} pro Portion', 'Cost {0} · {1} · {2} per serving'), ung + euro(erg.summe), app.portionenText(erg.portionen), euro(erg.proPortion))
      + (erg.fehlen ? ' · ' + (erg.fehlen === 1 ? L('1 Zutat ohne Preis', '1 ingredient without price') : fuelle(L('{0} Zutaten ohne Preis', '{0} ingredients without price'), erg.fehlen)) : '')
      + (erg.vorrat ? ' · ' + (erg.vorrat === 1 ? L('1 aus dem Vorrat', '1 from the pantry') : fuelle(L('{0} aus dem Vorrat', '{0} from the pantry'), erg.vorrat)) : '');
  }

  /* ---------- Zuordnung (Einkauf oder Bon) ---------- */
  function panelHtml(r) {
    const P = K.panel; if (!P) return '';
    const opt = (k) => `<option value="">${L('— zu keiner Zutat —', '— to no ingredient —')}</option>` + r.ings.map((z, j) => `<option value="${j}"${P.wahl[k] === j ? ' selected' : ''}>${esc(z.name)}</option>`).join('');
    const zeilen = P.posten.map((p, k) => {
      if (p.nebenbei) return '';
      const a = P.zu[k] || { sicher: false, vorschlaege: [] }, vs = (a.sicher ? [] : a.vorschlaege).filter((j) => P.wahl[k] !== j), ki = P.ki?.[k];
      const chips = [...vs.map((j) => `<button class="chip ko-vor" data-a="ko-vorschlag" data-p="${k}" data-z="${j}">${esc(fuelle(L('Vorschlag: {0}', 'Suggestion: {0}'), r.ings[j].name))}</button>`),
        ...(ki != null && ki !== P.wahl[k] && !vs.includes(ki) ? [`<button class="chip ko-vor ki" data-a="ko-vorschlag" data-p="${k}" data-z="${ki}">${esc(fuelle(L('KI: {0}', 'AI: {0}'), r.ings[ki].name))}</button>`] : [])].join('');
      const info = [packText(p), p.preis != null ? euro(einzelPreis(p)) + (p.anzahl > 1 ? ` (${zahlText(p.anzahl)} ×)` : '') : L('Preis fehlt', 'price missing')].filter(Boolean).join(' · ');
      return `<div class="ko-p${a.sicher || P.wahl[k] !== '' ? '' : ' pruefen'}${p.vonKi ? ' von-ki' : ''}" data-p="${k}"><span class="ko-pn">${esc(p.name)}<small>${esc(info)}${p.vonKi ? ' · ' + esc(L('von der KI gelesen', 'read by the AI')) : ''}</small></span>`
        + `<select class="feld ko-wahl" data-p="${k}" aria-label="${esc(fuelle(L('Zutat für {0}', 'Ingredient for {0}'), p.name))}">${opt(k)}</select>${chips ? `<span class="ko-chips">${chips}</span>` : ''}</div>`;
    }).join('');
    const neben = P.posten.filter((p) => p.nebenbei).map((p) => p.name), unsicher = P.posten.some((p, k) => !p.nebenbei && !(P.zu[k] || {}).sicher);
    return `<section class="ko-zu" id="ko-zu" aria-label="${esc(L('Zuordnen', 'Assign'))}"><h3>${P.quelle === 'bon' ? esc(fuelle(L('Bon „{0}“', 'Receipt “{0}”'), P.bonName)) : L('Einkauf zuordnen', 'Assign the shopping')}</h3>
      <p class="ftext">${L('Sicher Erkanntes ist vorgewählt. Bei „Vorschlag“ bitte selbst wählen – nichts wird still zugeordnet.', 'What is certain is preselected. For a “suggestion” please choose yourself – nothing is assigned silently.')}</p>${zeilen || `<p>${L('Keine Posten gelesen.', 'No items read.')}</p>`}
      ${neben.length ? `<p class="ko-neben">${esc(L('Gehört zu keiner Zutat:', 'Belongs to no ingredient:'))} ${esc(neben.join(', '))}</p>` : ''}
      ${P.unklar.length ? `<div class="ko-unklar"><b>${L('Nicht gelesen:', 'Not read:')}</b><ul>${P.unklar.map((z) => `<li><code>${esc(z)}</code></li>`).join('')}</ul></div>` : ''}
      ${P.summe != null ? `<p class="ftext">${esc(fuelle(L('Summe auf dem Bon: {0}', 'Total on the receipt: {0}'), euro(P.summe)))}</p>` : ''}
      <div class="reihe"><button class="knopf akz" data-a="ko-uebernehmen">${ic('haken')}${L('Preise übernehmen', 'Apply prices')}</button>${unsicher || P.unklar.length ? `<button class="knopf" data-a="ko-ki" title="${esc(L('Nur Text geht hinaus, mit deinem Anthropic-Schlüssel', 'Only text goes out, with your Anthropic key'))}">${ic('stern')}${L('KI fragen (nur Text)', 'Ask the AI (text only)')}</button>` : ''}<button class="knopf" data-a="ko-verwerfen">${L('Verwerfen', 'Discard')}</button></div></section>`;
  }
  function verlaufHtml(r) {
    const v = (K.kosten.verlauf || []).slice().reverse(); if (!v.length) return '';
    const zeilen = v.slice(0, 8).map((e, i) => { const a = v[i + 1], pp = e.summe / e.portionen, vpp = a ? a.summe / a.portionen : null;
      return `<li><span>${esc(datumText(e.datum))}</span><b>${esc((e.ungefaehr ? L('ca. ', 'approx. ') : '') + fuelle(L('{0} pro Portion', '{0} per serving'), euro(pp)))}</b>${vpp ? `<small>${esc(prozentText(Math.round(((pp - vpp) / vpp) * 100)))}</small>` : ''}</li>`; }).join('');
    const preise = r.ings.map((z) => ({ z, l: preisVerlauf(K.kosten, z.name) })).filter((x) => x.l.length > 1)
      .map(({ z, l }) => { const a = l[l.length - 2], b = l[l.length - 1]; return `<li><span>${esc(z.name)}</span><b>${esc(`${euro(a.preis)} → ${euro(b.preis)}`)}</b>${b.prozent != null && (a.menge !== b.menge || a.einheit !== b.einheit) ? `<small>${esc(fuelle(L('je Menge {0}', 'per amount {0}'), prozentText(b.prozent)))}</small>` : ''}</li>`; }).join('');
    return `<details class="ko-verlauf" id="ko-verlauf"><summary>${L('Früher berechnet', 'Earlier calculations')}</summary><ul>${zeilen}</ul>${preise ? `<h4>${L('Preise je Einkauf', 'Prices per shopping')}</h4><ul>${preise}</ul>` : ''}</details>`;
  }
  function html() {
    const r = roh(), erg = rechne(r, K.kosten, K.n);
    return `<div class="ko" id="ko" data-uid="${esc(K.uid)}"><h2 class="ko-kopf">${ic('rechner')}<span>Quanto costa?<small>${esc(app.zeig(r).name)}</small></span></h2>
     <div class="ko-port portion kompakt" role="group" aria-label="${L('Portionen', 'Servings')}"><span class="st"><button data-a="ko-port" data-d="-1" aria-label="${L('Weniger', 'Fewer')}">${ic('minus')}</button><span class="pz" aria-hidden="true">${ic('leute')}</span><button data-a="ko-port" data-d="1" aria-label="${L('Mehr', 'More')}">${ic('plus')}</button></span><small><b id="ko-n">${K.n}</b> ${L('Pers.', 'ppl')}</small></div>
     <p class="ftext">${L('Packung und Preis eintragen, wie auf Bon oder Rechnung. Es zählt nur, was das Rezept davon verbraucht.', 'Enter pack size and price as on the receipt. Only what the recipe uses counts.')}</p>
     ${r.ings.some((z) => istPackungswort(z.unit)) ? `<p class="ftext ko-hin" id="ko-hin-dose">${L('Dose, Glas, Becher: als Packung die Füllmenge oder das Abtropfgewicht eintragen (steht auf dem Etikett). Gerechnet wird mit dem, was dasteht.', 'Can, jar, tub: enter the net or drained weight as the pack (it is on the label). The app calculates with what is there.')}</p>` : ''}
     <div class="ko-tab" id="ko-tab">${r.ings.map((z, i) => zeileHtml(r, z, i, erg)).join('') || `<p>${L('Dieses Rezept hat keine Zutaten.', 'This recipe has no ingredients.')}</p>`}</div>
     <p class="ko-summe" id="ko-summe" role="status">${esc(summeText(erg))}</p>
     <h3 class="ko-h">${L('Einkauf eingeben', 'Enter the shopping')}</h3>
     <div class="ko-ein"><textarea id="ko-einkauf" class="feld" rows="3" placeholder="${esc(L('Spaghetti 500 Gramm 1,99 €, Schinkenwürfel 250 Gramm 1,99 € …', 'Spaghetti 500 grams 1.99 €, diced ham 250 grams 1.99 € …'))}" aria-label="${esc(L('Einkauf: Posten, Packung und Preis', 'Shopping: item, pack and price'))}"></textarea>${app.mik('#ko-einkauf')}</div>
     <div class="reihe"><button class="knopf" data-a="ko-lesen">${ic('haken')}${L('Einkauf zuordnen', 'Assign the shopping')}</button><button class="knopf" data-a="ko-bons">${ic('ordner')}${L('Bon wählen', 'Choose a receipt')}</button></div>
     ${panelHtml(r)}${verlaufHtml(r)}
     <div class="ko-schalter"><label><input type="checkbox" id="ko-druck"${K.kosten.druck === false ? '' : ' checked'}> ${L('im Druck zeigen', 'show in print')}</label><label><input type="checkbox" id="ko-plan"${K.kosten.plan === false ? '' : ' checked'}> ${L('im Wochenplan zeigen', 'show in the week plan')}</label></div>
     <div class="reihe"><button class="knopf akz gross" data-a="fenster-zu">${ic('haken')}${L('Fertig', 'Done')}</button></div></div>`;
  }
  function zeigen() {
    if (!K) return;
    const auf = $('ko-verlauf')?.open, txt = $('ko-einkauf')?.value || '';
    app.beiZu(null);   /* sonst schlösse fenster() erst den eigenen Rechner (und speicherte) */
    app.fenster(html()); app.beiZu(schliessen);
    if (auf && $('ko-verlauf')) $('ko-verlauf').open = true; if (txt && $('ko-einkauf')) $('ko-einkauf').value = txt;
    $('ko')?.addEventListener('change', aenderung);
  }
  /* nur die gerechneten Teile neu, damit der Finger im Feld bleibt */
  function nachrechnen() {
    const r = roh(), erg = rechne(r, K.kosten, K.n);
    erg.zeilen.forEach((z, i) => { const el = $('ko-b-' + i); if (el) el.innerHTML = betragText(z); const s = $('ko-stk-' + i); if (s) s.hidden = !stueckNoetig(z, r.ings[i]); });
    if ($('ko-summe')) $('ko-summe').textContent = summeText(erg);
  }
  function aenderung(ev) {
    const el = ev.target, r = roh(); if (!r) return;
    if (el.id === 'ko-druck' || el.id === 'ko-plan') { K.kosten = { ...K.kosten, [el.id === 'ko-druck' ? 'druck' : 'plan']: el.checked }; return; }
    if (el.classList.contains('ko-wahl')) { K.panel.wahl[+el.dataset.p] = el.value === '' ? '' : +el.value; zeigen(); return; }
    if (el.closest('.ko-vorrat')) { const z = r.ings[+el.dataset.i]; if (z) { K.kosten = ohneSetzen(K.kosten, z.name, el.checked); nachrechnen(); } return; }
    if (el.classList.contains('ko-stueck')) {
      const z = r.ings[+el.dataset.i], roh = el.value.trim(), g = roh ? preisZahl(roh) : null; if (!z) return;
      el.setAttribute('aria-invalid', String(!!roh && !(g > 0)));
      if (roh && !(g > 0)) { melde(L('Das Gewicht verstehe ich nicht. Beispiel: 200', 'I do not understand the weight. Example: 200')); return; }
      K.kosten = stueckSetzen(K.kosten, z.name, g); nachrechnen(); return;
    }
    const i = +el.dataset.i, z = r.ings[i]; if (!z || !(el.classList.contains('ko-pack') || el.classList.contains('ko-preis'))) return;
    const zeile = el.closest('.ko-z'), packEl = zeile.querySelector('.ko-pack'), preisEl = zeile.querySelector('.ko-preis');
    const preisRoh = preisEl.value.trim(), packRoh = packEl ? packEl.value.trim() : '';
    if (!preisRoh && !packRoh) { K.kosten = preisWeg(K.kosten, z.name); nachrechnen(); return; }
    const preis = preisRoh ? preisZahl(preisRoh) : null, pack = packRoh ? packungAus(packRoh) : null;
    preisEl.setAttribute('aria-invalid', String(!!preisRoh && preis == null)); if (packEl) packEl.setAttribute('aria-invalid', String(!!packRoh && !pack));
    if (preisRoh && preis == null) { melde(L('Den Preis verstehe ich nicht. Beispiel: 1,99', 'I do not understand the price. Example: 1.99')); return; }
    if (packRoh && !pack) { melde(L('Die Packung verstehe ich nicht. Beispiel: 500 g, 1 l, 6 Stück', 'I do not understand the pack. Example: 500 g, 1 l, 6 pcs')); return; }
    if (!packEl) K.kosten = preisSetzen(K.kosten, z.name, { anteil: preis / faktor(), quelle: 'hand' });
    else K.kosten = preisSetzen(K.kosten, z.name, { posten: z.name, menge: pack ? pack.menge : null, einheit: pack ? pack.einheit : null, preis, quelle: 'hand' });
    nachrechnen();
  }
  /* Fenster zu: Berechnung mit Datum in den Verlauf (wenn sich etwas geändert hat), am Rezept nur der Wert. */
  function schliessen() {
    if (!K) return; const r = roh(), k = K; K = null; if (!r) return;
    let kosten = k.kosten; const erg = rechne(r, kosten, k.n), jetzt = stand(kosten);
    if (erg.summe > 0 && (jetzt !== k.vorher || !(kosten.verlauf || []).length)) kosten = verlaufMerken(kosten, erg);
    if (!(erg.summe > 0) && !(kosten.verlauf || []).length && !Object.keys(kosten.preise || {}).length && !(kosten.ohne || []).length && !Object.keys(kosten.stueck || {}).length && kosten.druck !== false && kosten.plan !== false) { delete r.kosten; }
    else r.kosten = kosten;
    app.s.portion[r.uid] = k.n; sichern(); setTimeout(() => app.zeichne(), 0);
  }

  /* ---------- Bons ---------- */
  async function bonText(b) {
    if (b.art === 'txt' || typeof b.text === 'string') return String(b.text || '');
    let P; try { P = await pdfjsLaden(); } catch { throw new Error(L('Das PDF lässt sich gerade nicht lesen (pdf.js lädt nicht). Ohne Netz bitte als .txt scannen.', 'The PDF cannot be read right now (pdf.js does not load). Without internet please scan as .txt.')); }
    const t = await pdfText(b.bytes, P);
    if (!t.trim()) throw new Error(L('Dieses PDF hat keine Textebene. Bitte am Scanner „durchsuchbares PDF“ oder .txt wählen – ein Bild wird nicht gelesen.', 'This PDF has no text layer. Please choose “searchable PDF” or .txt on the scanner – an image is not read.'));
    return t;
  }
  function panelAus(posten, extra) {
    const r = roh(), echt = posten.filter((p) => !p.nebenbei), zu = zuordnen(echt, r.ings), Z = [];
    let e = 0; for (const p of posten) Z.push(p.nebenbei ? null : zu[e++]);
    K.panel = { posten, zu: Z, wahl: Z.map((a) => (a && a.sicher ? a.zutat : '')), unklar: [], ki: null, ...extra };
  }
  async function bonLaden(b, quelle) {
    const t = await bonText(b), bon = leseBon(t);
    if (!bon.posten.length) throw new Error(L('Auf diesem Bon habe ich keine Posten gefunden.', 'I found no items on this receipt.'));
    panelAus(bon.posten, { quelle: 'bon', bonName: b.name, bonQuelle: quelle, text: t, unklar: bon.unklar, summe: bon.summe });
  }
  async function tresorBons() {
    let t; try { t = await app.tresor(); } catch { t = null; }
    const st = t?.kann ? await t.stand() : null;
    if (!t?.kann || !st?.gewaehlt) return { t, liste: null, grund: L('Bons kommen aus dem Tresor-Ordner (Einstellungen → Sichern → Tresor-Ordner wählen), Unterordner „Bons“. Oder über „Teilen“ aus der App des Scanners.', 'Receipts come from the vault folder (Settings → Backup → choose vault folder), subfolder “Bons”. Or via “Share” from the scanner app.') };
    if (st.erlaubnis === 'fragen' && !(await t.bestaetigen())) return { t, liste: null, grund: L('Zugriff auf den Tresor-Ordner bitte bestätigen.', 'Please confirm access to the vault folder.') };
    if (!t.bons) return { t, liste: null, grund: L('Diese Fassung der App kann Bons noch nicht lesen. Bitte die App aktualisieren.', 'This version of the app cannot read receipts yet. Please update the app.') };
    return { t, liste: await t.bonListe() };
  }
  function bonListeHtml(liste, aktion) {
    return liste.length ? `<div class="wahl-liste">${liste.map((b) => `<button class="zeile" data-a="${aktion}" data-name="${esc(b.name)}">${ic(b.art === 'pdf' ? 'datei' : 'karte')}<span>${esc(b.name)}<small>${esc(new Date(b.datum).toLocaleString(app.geb(), { dateStyle: 'medium', timeStyle: 'short' }))}</small></span></button>`).join('')}</div>`
      : `<p>${L('Im Ordner „Tresor/Bons“ liegt gerade kein Bon (PDF oder .txt).', 'There is no receipt (PDF or .txt) in the folder “Tresor/Bons” right now.')}</p>`;
  }
  /* Bons zum Wählen, aus dem Rechner heraus (für dieses Rezept). */
  async function bonsImRechner() {
    const { liste, grund } = await tresorBons();
    if (!liste) { melde(grund); return; }
    const uid = K.uid; app.fensterZu();   // speichert den Stand; danach ist der Rechner wieder da
    app.fenster(`<h2>${L('Bon wählen', 'Choose a receipt')}</h2><p class="ftext">${L('Aus „Tresor/Bons“, neueste zuerst. Nach dem Zuordnen wandert der Bon nach „Bons/erledigt“.', 'From “Tresor/Bons”, newest first. After assigning, the receipt moves to “Bons/erledigt”.')}</p>${bonListeHtml(liste, 'ko-bon-hier')}<div class="reihe"><button class="knopf" data-a="ko-zurueck" data-uid="${esc(uid)}">${L('Zurück', 'Back')}</button></div>`);
  }
  /* Ein Bon kommt zuerst (Meldung „1 neuer Bon“, Teilen, Öffnen mit): für welches Rezept? Rezepte mit den meisten sicheren Treffern zuerst. */
  async function rezeptFuerBon(b, quelle) {
    let t; try { t = await bonText(b); } catch (f) { melde(f.message); return; }
    const bon = leseBon(t), echt = bon.posten.filter((p) => !p.nebenbei);
    if (!echt.length) { melde(L('Auf diesem Bon habe ich keine Posten gefunden.', 'I found no items on this receipt.')); return; }
    const alle = app.Z().rezepte.filter(app.istInhalt).map((r) => ({ r, n: zuordnen(echt, r.ings).filter((a) => a.sicher).length })).sort((a, b2) => b2.n - a.n || a.r.name.localeCompare(b2.r.name));
    WARTEND = { b: { ...b, text: t }, quelle };
    app.fenster(`<h2>${esc(fuelle(L('Bon „{0}“ – für welches Rezept?', 'Receipt “{0}” – for which recipe?'), b.name))}</h2><p class="ftext">${esc(fuelle(L('{0} Posten gelesen. Rezepte mit passenden Zutaten stehen oben.', '{0} items read. Recipes with matching ingredients are on top.'), echt.length))}</p>
      <div class="wahl-liste">${alle.map(({ r, n }) => `<button class="zeile" data-a="ko-bon-rezept" data-uid="${esc(r.uid)}">${r.img ? `<img src="${esc(r.img)}" alt="" loading="lazy">` : ic('karte')}<span>${esc(app.zeig(r).name)}${n ? `<small>${esc(n === 1 ? L('1 Posten passt', '1 item matches') : fuelle(L('{0} Posten passen', '{0} items match'), n))}</small>` : ''}</span></button>`).join('')}</div>`);
  }
  let WARTEND = null;
  async function bonErledigen(P) {
    if (P.quelle !== 'bon' || P.bonQuelle !== 'tresor') return;
    try { const t = await app.tresor(), r = await t.bonErledigt(P.bonName); melde(fuelle(L('Bon liegt jetzt in „Bons/erledigt“ ({0})', 'Receipt is now in “Bons/erledigt” ({0})'), r.name)); }
    catch (f) { melde(fuelle(L('Der Bon ließ sich nicht nach „erledigt“ legen: {0}', 'The receipt could not be moved to “erledigt”: {0}'), String(f?.message || f))); }
  }

  /* ---------- KI-Hilfe: nur auf Knopfdruck, nur Text, Halt bei Anweisungen ---------- */
  async function kiFragen() {
    const P = K.panel, r = roh(); if (!P || !r) return;
    if (!app.SK.anthropic) { melde(L('Für die KI-Hilfe braucht es einen Anthropic-Schlüssel. Ohne geht alles von Hand.', 'The AI help needs an Anthropic key. Without one everything works by hand.')); app.schluesselFenster('anthropic'); return; }
    const offen = P.posten.map((p, k) => ({ p, k })).filter(({ p, k }) => !p.nebenbei && !(P.zu[k] || {}).sicher);
    const auftrag = kiAuftrag(offen.map(({ p }) => p), r.ings.map((z) => z.name), P.unklar);
    const merk = { uid: K.uid, n: K.n }, stellen = await kiAnweisungen(auftrag + '\n' + (P.text || ''));
    if (stellen.length) {   /* Halt: einmal fragen. Die Frage ersetzt das Fenster; danach steht der Rechner mit derselben Zuordnung wieder da. */
      const ja = await app.befehlFrage(stellen); oeffnen(merk.uid, merk.n); K.panel = P; zeigen();
      if (!ja) { melde(L('Nichts gesendet.', 'Nothing was sent.')); return; }
    }
    const hier = K; melde(L('Die KI liest mit …', 'The AI is reading …'));
    try {
      const j = jsonAusAntwort(await frageClaude(app.SK.anthropic, auftrag, { stufe: 'schnell', sprache: app.spr(), maxTokens: 4000 }), app.spr());
      const a = kiAntwort(j, offen.length, r.ings.length, P.unklar.length);
      if (K !== hier) return;   // Fenster inzwischen zu
      P.ki = {}; for (const x of a.zuordnung) if (x.zutat != null) P.ki[offen[x.posten].k] = x.zutat;
      for (const z of a.zeilen) { const p = { name: z.name, menge: z.menge, einheit: z.einheit, preis: z.preis, anzahl: 1, roh: P.unklar[z.zeile], vonKi: true }; P.posten.push(p); P.zu.push({ sicher: false, vorschlaege: zuordnen([p], r.ings)[0].vorschlaege }); P.wahl.push(''); }
      const gelesen = new Set(a.zeilen.map((z) => z.zeile)); P.unklar = P.unklar.filter((_, i) => !gelesen.has(i));
      zeigen(); melde(L('Die KI hat Vorschläge gemacht – bitte prüfen und wählen.', 'The AI made suggestions – please check and choose.'));
    } catch (f) { melde(String(f?.message || f)); }
  }

  /* ---------- Aktionen ---------- */
  const A = {
    'ko-port': (e) => { const r = roh(); K.n = Math.min(99, Math.max(1, K.n + +e.dataset.d)); app.s.portion[r.uid] = K.n; zeigen(); },
    'ko-letzter': (e) => { const r = roh(), z = r.ings[+e.dataset.i], l = letzterPreis(app.Z().rezepte.filter((x) => x.uid !== K.uid), z.name); if (!l) return; K.kosten = preisSetzen(K.kosten, z.name, { posten: l.posten, menge: l.menge, einheit: l.einheit, preis: l.preis, quelle: 'vorschlag' }); zeigen(); },
    'ko-lesen': () => {
      const t = ($('ko-einkauf')?.value || '').trim(); if (!t) { melde(L('Erst sprechen oder tippen: Posten, Packung, Preis.', 'First speak or type: item, pack, price.')); $('ko-einkauf')?.focus(); return; }
      const p = istBon(t) && !/€|euro|cent/i.test(t) ? leseBon(t).posten : leseEinkauf(t);
      const unklar = p.filter((x) => x.unklar).map((x) => x.roh), gut = p.filter((x) => !x.unklar || x.unklar === 'preis');
      panelAus(gut, { quelle: 'einkauf', unklar }); $('ko-einkauf').value = ''; zeigen();
    },
    'ko-bons': () => bonsImRechner().catch((f) => melde(String(f?.message || f))),
    'ko-bon-hier': async (e) => {
      const uid = WARTEND_UID; try { const t = await app.tresor(), b = await t.bonLies(e.dataset.name); oeffnen(uid); await bonLaden(b, 'tresor'); zeigen(); } catch (f) { melde(String(f?.message || f)); }
    },
    'ko-zurueck': (e) => oeffnen(e.dataset.uid),
    'ko-bon-rezept': async (e) => { const w = WARTEND; WARTEND = null; if (!w) return; app.fensterZu(); app.geh('rezept', { uid: e.dataset.uid }); oeffnen(e.dataset.uid); try { await bonLaden(w.b, w.quelle); zeigen(); } catch (f) { melde(String(f?.message || f)); } },
    'ko-bon-oeffnen': async (e) => { try { const t = await app.tresor(), b = await t.bonLies(e.dataset.name); await rezeptFuerBon(b, 'tresor'); } catch (f) { melde(String(f?.message || f)); } },
    'ko-vorschlag': (e) => { K.panel.wahl[+e.dataset.p] = +e.dataset.z; zeigen(); },
    'ko-verwerfen': () => { K.panel = null; zeigen(); },
    'ko-ki': () => kiFragen(),
    'ko-uebernehmen': async () => {
      const P = K.panel, r = roh(); if (!P || !r) return; let n = 0, ohnePack = 0;
      P.posten.forEach((p, k) => { const j = P.wahl[k]; if (j === '' || j == null || p.nebenbei || p.preis == null) return; const z = r.ings[j];
        K.kosten = preisSetzen(K.kosten, z.name, { posten: p.name, menge: p.menge, einheit: p.einheit, preis: einzelPreis(p), quelle: P.quelle === 'bon' ? 'bon' : 'sprache' }); n++; if (!(p.menge > 0)) ohnePack++; });
      K.panel = null; zeigen();
      melde(n ? (n === 1 ? L('1 Preis übernommen', '1 price applied') : fuelle(L('{0} Preise übernommen', '{0} prices applied'), n)) + (ohnePack ? ' · ' + L('bei einigen fehlt die Packungsgröße – bitte eintragen', 'some lack the pack size – please enter it') : '') : L('Nichts zugeordnet.', 'Nothing assigned.'));
      if (n) await bonErledigen(P);
    },
  };
  let WARTEND_UID = null;
  /* Was die Rechnung ändert: Preise, „nicht mitrechnen“, eigene Stückgewichte. Ändert sich eins davon, kommt beim Schließen eine Berechnung in den Verlauf. */
  const stand = (kosten) => JSON.stringify([preiseJetzt(kosten), (kosten && kosten.ohne) || [], (kosten && kosten.stueck) || {}]);
  function oeffnen(uid, n) {
    const r = app.rezept(uid); if (!r) return;
    WARTEND_UID = uid;
    K = { uid, n: n || app.s.portion[uid] || r.servings, kosten: r.kosten ? JSON.parse(JSON.stringify(r.kosten)) : {}, vorher: stand(r.kosten), panel: null };
    zeigen();
  }
  return {
    A,
    /** Rechner für ein Rezept öffnen. */
    oeffnen,
    /** Bons im Tresor-Ordner (aus der Meldung „1 neuer Bon“): Bon wählen → Rezept wählen → Rechner mit dem Bon. */
    async bonsFenster() {
      const { liste, grund } = await tresorBons(); if (!liste) { melde(grund); return; }
      app.fenster(`<h2>${L('Bons', 'Receipts')}</h2><p class="ftext">${L('Aus „Tresor/Bons“, neueste zuerst. Einen Bon antippen, dann das Rezept wählen.', 'From “Tresor/Bons”, newest first. Tap a receipt, then choose the recipe.')}</p>${bonListeHtml(liste, 'ko-bon-oeffnen')}`);
    },
    /** Ein Bon über „Teilen“/„Öffnen mit“ (APK): { name, bytes } (PDF) oder { name, text }. */
    bonEingang(e) { return rezeptFuerBon(e.bytes ? { name: e.name || 'Bon.pdf', art: 'pdf', bytes: e.bytes } : { name: e.name || 'Bon.txt', art: 'txt', text: e.text }, 'eingang'); },
    istBon,
    kostenWerte,
  };
}
