// Handbuch für beide Apps (Klaus 22.12.2026): Stichpunkte zum Aufklappen, oben eine Einleitung, ein Suchfeld, je Punkt eine Vorschau mit rot
// eingekreister Stelle und „Zeigen“ (öffnet die echte Seite, legt einen roten Ring um das Element). Mit der Mixarium-Sitzung abgestimmt.
// „Was kann man wo einstellen? Wenn es geht, die entsprechende Seite mit aufrufen. Wenn ich mit der Maus auf den Punkt gehe, sehe ich als Vorschau ein
// Bild davon, und die Stelle ist rot eingekreist.“
//
// Inhalt (app-eigen): { titel, einleitung: [text], themen: [[symbol, titel, [punkt]]] }, punkt = { t, a: [data-a …], wahl?, weg?, bild? }
//   t: der Stichpunkt · a: Aktionsnamen der beschriebenen Knöpfe · wahl: CSS-Selektor der Stelle · weg: app-eigener Name, wie die Seite aufgeht
//   bild: Kennung des Vorschaubilds (Datei <bildPfad>), nur zusammen mit wahl.
// Die Bilder erzeugt ein app-eigenes Werkzeug (tools/handbuch-bilder.mjs): es klickt „Zeigen“ und nimmt den Ring auf.

/** Stichpunkt-Helfer: p(text, …aktionen).zeig(weg, wahl, bild = erste Aktion). */
export function punkt(t, ...a) {
  return { t, a, zeig(weg, wahl, bild = a[0]) { this.weg = weg; this.wahl = wahl; this.bild = bild; return this; } };
}

import { text } from './sprache.mjs';

const falte = (t) => String(t).toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Das Fenster-Innere. opt: { sprache, ic(name), esc(text) }. Punkte tragen data-hb="<thema>.<punkt>". */
export function handbuchHtml(h, { sprache, ic, esc }) {
  const L = (de, en) => text(sprache, de, en);
  const knoepfe = (x) => (x.wahl ? `<span class="hb-k"><button type="button" class="hb-bild" aria-label="${esc(L('Vorschau', 'Preview'))}" title="${esc(L('Vorschau', 'Preview'))}">${ic('bild')}</button><button type="button" class="hb-zeig" title="${esc(L('In der App zeigen', 'Show in the app'))}">${ic('auge')}<span>${esc(L('Zeigen', 'Show'))}</span></button></span>` : '');
  const liste = (ps, i) => `<ul>${ps.map((x, j) => `<li${i == null ? '' : ` data-hb="${i}.${j}"`}><span class="hb-t">${esc(typeof x === 'string' ? x : x.t)}</span>${typeof x === 'string' ? '' : knoepfe(x)}</li>`).join('')}</ul>`;
  return `<input class="feld hb-suche" id="hb-suche" type="search" autocomplete="off" placeholder="${esc(L('Im Handbuch suchen …', 'Search the manual …'))}" aria-label="${esc(L('Im Handbuch suchen', 'Search the manual'))}">
    <div class="handbuch" id="handbuch"><section class="hb-einl"><h3>${esc(h.titel)}</h3>${liste(h.einleitung)}</section>${h.themen.map(([i, titel, ps], n) => `<details><summary>${ic(i)}<span>${esc(titel)}</span></summary>${liste(ps, n)}</details>`).join('')}<p class="hb-leer" id="hb-leer" hidden>${esc(L('Nichts gefunden.', 'Nothing found.'))}</p></div>
    <div class="hb-vorschau" id="hb-vorschau" hidden><img alt="" decoding="async" loading="lazy"></div>`;
}

/** Punkt zu data-hb. */
export const punktVon = (h, kennung) => { const [i, j] = String(kennung).split('.').map(Number); return h.themen[i]?.[2]?.[j] || null; };

/** Suche, Vorschau und Zeigen anhängen. opt: { h, bildPfad(bild) → url, zeigen(punkt) } */
export function handbuchBinden(wurzel, { h, bildPfad, zeigen }) {
  const d = wurzel.ownerDocument, $ = (s) => wurzel.querySelector(s), feld = $('#hb-suche'), vor = $('#hb-vorschau');
  /* Die Vorschau hängt am Dokument, nicht im Fenster: ein Fenster mit transform würde position:fixed verschieben. */
  if (vor) { d.querySelectorAll('body > .hb-vorschau').forEach((x) => x.remove()); d.body.appendChild(vor); new MutationObserver((_, b) => { if (!wurzel.isConnected) { vor.remove(); b.disconnect(); } }).observe(d.body, { childList: true, subtree: true }); }
  if (feld) feld.addEventListener('input', () => {
    const w = falte(feld.value).split(/\s+/).filter(Boolean); let n = 0;
    for (const block of wurzel.querySelectorAll('#handbuch details, #handbuch .hb-einl')) {
      const kopf = falte(block.querySelector('summary, h3')?.textContent || ''); let da = 0;
      for (const li of block.querySelectorAll('li')) { const t = falte(li.querySelector('.hb-t')?.textContent ?? li.textContent); const ok = w.every((x) => (kopf + ' ' + t).includes(x)); li.hidden = !ok; da += ok; }
      block.hidden = !!w.length && !da; if (block.tagName === 'DETAILS') block.open = !!w.length && !!da; n += da;
    }
    $('#hb-leer').hidden = !w.length || n > 0;
  });
  /* Vorschau: ein Bild für alle Punkte, neben dem Punkt, ganz im Fenster. Das Bild lädt erst, wenn es gebraucht wird. */
  let offen = null, seit = 0;   /* seit: wann die Vorschau aufging – ein Tipp öffnet sie am Handy oft schon über Fokus oder Zeiger, bevor sein Klick kommt */
  const zeige = (li) => {
    const x = li && punktVon(h, li.dataset.hb); if (!x?.wahl || !vor) return;
    const img = vor.querySelector('img'), url = bildPfad(x.bild);
    if (img.getAttribute('src') !== url) img.setAttribute('src', url);
    img.alt = x.t; if (vor.hidden || offen !== li) seit = Date.now(); vor.hidden = false; offen = li;
    const r = li.getBoundingClientRect(), b = vor.offsetWidth || 320, hh = vor.offsetHeight || 200, W = d.documentElement.clientWidth, H = d.documentElement.clientHeight;
    let left, top = r.top + r.height / 2 - hh / 2;
    if (r.right + 12 + b <= W - 8) left = r.right + 12;
    else if (r.left - 12 - b >= 8) left = r.left - 12 - b;
    else { left = Math.max(8, (W - b) / 2); top = r.bottom + 6 + hh <= H - 8 ? r.bottom + 6 : r.top - hh - 6; }   /* schmal: unter oder über dem Punkt */
    top = Math.max(8, Math.min(H - hh - 8, top));
    vor.style.left = left + 'px'; vor.style.top = top + 'px';
  };
  const weg = () => { if (vor) vor.hidden = true; offen = null; };
  wurzel.addEventListener('pointerover', (e) => { if (e.pointerType !== 'touch') { const li = e.target.closest('li[data-hb]'); if (li && li !== offen) zeige(li); } });
  wurzel.addEventListener('pointerout', (e) => { if (e.pointerType !== 'touch' && offen && !offen.contains(e.relatedTarget)) weg(); });
  /* Fokus nur von der Tastatur: ein Fingertipp setzt auch den Fokus, und der folgende Klick auf 🖼 würde die Vorschau gleich wieder schließen. */
  wurzel.addEventListener('focusin', (e) => { const li = e.target.closest('li[data-hb]'); if (li && e.target.matches(':focus-visible')) zeige(li); else if (!li) weg(); });
  wurzel.addEventListener('click', (e) => {
    const li = e.target.closest('li[data-hb]'); if (!li || !e.target.closest('button')) { weg(); return; }
    if (e.target.closest('.hb-bild')) { e.preventDefault(); if (offen === li && !vor.hidden && Date.now() - seit > 400) weg(); else zeige(li); return; }
    if (e.target.closest('.hb-zeig')) { e.preventDefault(); weg(); zeigen(punktVon(h, li.dataset.hb)); }
  });
  /* Rollt die Liste (auch durch den Fokus der Tastatur), wandert die Vorschau mit; ist der Punkt aus dem Bild, geht sie zu. */
  wurzel.querySelector('#handbuch')?.addEventListener('scroll', (e) => { if (!offen) return; const r = offen.getBoundingClientRect(), l = e.currentTarget.getBoundingClientRect(); if (r.bottom < l.top || r.top > l.bottom) weg(); else zeige(offen); }, { passive: true });
}

/** Elemente zum Selektor, die man sieht und die obenauf liegen (nicht verdeckt). */
export function sichtbar(selektor, d = document) {
  let alle; try { alle = [...d.querySelectorAll(selektor)]; } catch { return []; }
  return alle.filter((e) => {
    const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false;
    const st = d.defaultView.getComputedStyle(e); if (st.visibility === 'hidden' || +st.opacity === 0) return false;
    const x = Math.min(Math.max(r.left + r.width / 2, 0), d.documentElement.clientWidth - 1), y = Math.min(Math.max(r.top + r.height / 2, 0), d.documentElement.clientHeight - 1);
    const oben = d.elementFromPoint(x, y); return !!oben && (oben === e || e.contains(oben) || oben.contains(e));
  });
}

/** Wartet, bis der Selektor genau ein sichtbares Element trifft, das obenauf liegt (scrollt es vorher ins Bild). Zurück: Element oder null. */
export async function warteAuf(selektor, { frist = 2500, d = document } = {}) {
  const bis = Date.now() + frist;
  for (;;) {
    const roh = (() => { try { return [...d.querySelectorAll(selektor)].filter((e) => e.getClientRects().length); } catch { return []; } })();
    if (roh.length === 1) { roh[0].scrollIntoView({ block: 'center', inline: 'nearest' }); await new Promise((ok) => setTimeout(ok, 60)); }
    const s = sichtbar(selektor, d); if (s.length === 1) return s[0];
    if (Date.now() > bis) return null;
    await new Promise((ok) => setTimeout(ok, 80));
  }
}

/** Roter Ring um ein Element, pulsierend (ohne Puls bei weniger Bewegung), nach `dauer` oder beim nächsten Tipp weg. */
export function zeigeRing(el, { dauer = 4000 } = {}) {
  const d = el.ownerDocument; d.querySelectorAll('.hb-ring').forEach((x) => x.remove());
  const ring = d.createElement('div'); ring.className = 'hb-ring'; ring.setAttribute('aria-hidden', 'true'); d.body.appendChild(ring);
  const setze = () => { const r = el.getBoundingClientRect(), p = 9; Object.assign(ring.style, { left: r.left - p + 'px', top: r.top - p + 'px', width: r.width + 2 * p + 'px', height: r.height + 2 * p + 'px' }); };
  setze();
  const weg = () => { ring.remove(); d.removeEventListener('scroll', setze, true); d.defaultView.removeEventListener('resize', setze); d.removeEventListener('pointerdown', weg, true); clearTimeout(uhr); };
  d.addEventListener('scroll', setze, true); d.defaultView.addEventListener('resize', setze);
  setTimeout(() => d.addEventListener('pointerdown', weg, true), 300);
  const uhr = setTimeout(weg, dauer);
  return ring;
}

export const HANDBUCH_CSS = `.handbuch{max-height:62vh;overflow:auto;margin:0 -4px 10px;padding:0 4px}
.handbuch details{border-bottom:1px solid var(--line)}
.handbuch summary{display:flex;align-items:center;gap:10px;padding:11px 2px;cursor:pointer;font-weight:600;list-style:none}
.handbuch summary::-webkit-details-marker{display:none}
.handbuch summary .ic{width:20px;height:20px;flex:none;color:var(--akz)}
.handbuch details[open] summary{color:var(--akz)}
.handbuch ul{margin:0 2px 10px 32px;padding:0 0 0 16px;font-size:14px;line-height:1.4;color:var(--ink)}
.handbuch li{margin:0 0 4px}
.handbuch [hidden]{display:none}
.handbuch li[data-hb]{display:flex;align-items:flex-start;gap:6px}
.handbuch li[data-hb]::before{content:'•';flex:none;margin-left:-14px;width:8px}
.hb-t{flex:1;min-width:0}
.hb-k{display:inline-flex;gap:4px;flex:none}
.hb-k button{display:inline-flex;align-items:center;gap:4px;min-height:28px;padding:2px 7px;border:1px solid var(--line);border-radius:14px;background:transparent;color:var(--akz);font:inherit;font-size:12px;cursor:pointer}
.hb-k .ic{width:15px;height:15px}
.hb-einl{border-bottom:1px solid var(--line);padding:4px 0 2px}
.hb-einl h3{margin:6px 2px 6px;font-size:15px;color:var(--akz)}
.hb-einl ul{margin-left:2px}
.hb-suche{width:100%;margin:0 0 8px}
.hb-leer{margin:12px 2px;color:var(--mut)}
.hb-vorschau{position:fixed;z-index:2147482000;width:320px;padding:4px;border-radius:10px;background:#fff;box-shadow:0 6px 24px rgba(0,0,0,.28);pointer-events:none}
.hb-vorschau img{display:block;width:100%;aspect-ratio:8/5;border-radius:7px;background:#eee}
.hb-ring{position:fixed;z-index:2147483000;pointer-events:none;border:3px solid #e0302a;border-radius:50%;box-shadow:0 0 0 3px rgba(224,48,42,.25);animation:hb-puls 1s ease-in-out infinite}
@keyframes hb-puls{50%{transform:scale(1.08);box-shadow:0 0 0 8px rgba(224,48,42,.12)}}
@media (prefers-reduced-motion:reduce){.hb-ring{animation:none}}`;

/** Setzt HANDBUCH_CSS einmal ins Dokument. */
export function handbuchStil(d = document) {
  if (d.getElementById('hb-stil')) return; const s = d.createElement('style'); s.id = 'hb-stil'; s.textContent = HANDBUCH_CSS; d.head.appendChild(s);
}
