// Küchen-Kern · Drucken. Übernommen aus der alten App (printRecipe für ein Rezept, doPrint für Listen).
// druckRezept() und druckListe() sind reine Funktionen: sie liefern ein fertiges, eigenständiges HTML-Dokument als Text.
// drucke() schickt so ein Dokument im Browser an den Drucker („Als PDF speichern“ ist dort der Weg zum PDF).
// Aufbau des Rezeptblatts wie in der alten App: Name · Zeile mit Kategorie, Portionen, Zeit, Geschmack, Sternen · Bild ·
// Zutaten (Kästchen zum Abhaken, Menge für die gewählten Portionen, Name, Notiz) · nummerierte Schritte · Kommentar · Fußzeile.
// Anders als die alte App:
//  - kein neues Fenster (das fing der Popup-Blocker ab), sondern ein unsichtbarer Rahmen in der Seite;
//  - das Dokument trägt eine eigene Inhalts-Richtlinie: kein Skript, kein Abruf aus dem Netz, Bilder nur als data:-Adresse.
//    Ein Bild mit fremder Adresse wird weggelassen. Schriften kommen vom Gerät (Georgia, sonst die Serifenschrift des Systems);
//  - jeder Text aus dem Rezept wird entschärft, auch in Attributen. Die alte App schrieb das Bild und den Kategorienamen roh hinein;
//  - Seitengröße A4 steht ausdrücklich in @page (die alte App nannte nur den Rand).
// rezeptTeile() und rezeptStil() sind die Bausteine des Rezeptblatts; das Buch (buch.mjs) setzt daraus seine Rezeptseiten.
import { text, fuelle, gebiet, kennt } from '../oberflaeche/sprache.mjs';
import { normalisiere, sicht } from '../modell/rezept.mjs';
import { skaliere } from '../modell/mengen.mjs';
import { merkmaleVon, merkmalName, MERKMAL_ZEICHEN } from '../modell/doppel.mjs';

/** Entschärft Text für HTML, im Inhalt wie in Attributen: & < > " ' */
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Die Inhalts-Richtlinie jedes Druck-Dokuments: nichts aus dem Netz, kein Skript; nur eingebettete Bilder und der eigene Stil. */
export const DRUCK_RICHTLINIE = "default-src 'none'; img-src data:; style-src 'unsafe-inline'";
/** Grundfarbe des Blatts, wenn die Ausgabe keine nennt (das Braun der alten App). */
export const DRUCK_FARBE = '#7a5840';

/** Die Grundfarbe eines Dokuments: '#rgb' oder '#rrggbb', sonst das Braun der Vorgabe (nie Text aus fremder Hand im Stil). */
export const druckFarbe = (f) => (typeof f === 'string' && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(f.trim()) ? f.trim() : DRUCK_FARBE);
/** Ein Bild kommt nur ins Dokument, wenn es eingebettet ist (data:image/…;base64) – nie eine Adresse im Netz, kein SVG. */
export const druckBild = (img) => (typeof img === 'string' && /^data:image\/(?:jpeg|jpg|png|webp|gif|avif|bmp);base64,[A-Za-z0-9+/]+=*$/.test(img) ? img : '');
const zahl = (v, sonst) => (v !== '' && v != null && Number.isFinite(+v) ? +v : sonst);
/** Datum für Fußzeile und Deckblatt: Date → ausgeschrieben im Gebietsschema der Sprache, Text bleibt Text, null/'' → ''. */
export const druckDatum = (datum, sprache) => { if (datum == null || datum === '') return ''; if (typeof datum === 'string') return datum; const d = new Date(datum); return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString(gebiet(sprache), { day: 'numeric', month: 'long', year: 'numeric' }); };

const grund = (kopf, abschnitt) => `@page{size:A4;margin:2cm 2cm 2.2cm}
*{box-sizing:border-box}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:Georgia,'Times New Roman',serif;color:#2a1a0a;background:#fff;max-width:16cm;margin:0 auto;font-size:10pt;line-height:1.4}
${kopf}{font-size:20pt;color:var(--f);margin:0 0 4pt;line-height:1.2;break-after:avoid;page-break-after:avoid}
${abschnitt}{font-size:7.5pt;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--f);border-bottom:1pt solid var(--f);padding-bottom:4pt;margin:14pt 0 8pt;break-after:avoid;page-break-after:avoid}
.kasten{display:inline-block;width:10pt;height:10pt;border:1.5pt solid var(--f);border-radius:2pt}
.fuss{margin-top:20pt;padding-top:8pt;border-top:1pt solid #e8ddd0;font-size:7.5pt;color:#777;display:flex;justify-content:space-between;gap:12pt}
`;
const GRUND = grund('h1', 'h2');
const REZEPT_STIL = `.urname{font-size:8.5pt;color:#777;margin:-2pt 0 10pt;font-style:italic}
.meta{font-size:8pt;color:#666;margin-bottom:14pt;display:flex;align-items:center;gap:6pt;flex-wrap:wrap}
.kosten{font-size:8.5pt;color:#444;margin:-8pt 0 12pt}
.kat{background:var(--f);color:#fff;border-radius:10pt;padding:1.5pt 8pt;font-size:7.5pt;font-weight:700}
.port.neu{background:#a0401a;color:#fff;border-radius:8pt;padding:1pt 7pt;font-weight:700}
.chip{border:1pt solid var(--f);color:var(--f);border-radius:10pt;padding:1pt 7pt;font-size:7.5pt;font-weight:700}
.sterne{color:var(--f);font-size:10pt;letter-spacing:1pt}
.bild{margin-bottom:16pt;border-radius:6pt;overflow:hidden;height:160pt;background:#f5efe8}
.bild img{display:block;width:100%;height:100%;object-fit:cover}
table{width:100%;border-collapse:collapse}
td{padding:5pt 0;vertical-align:top;font-size:9pt}
td.k{width:18pt}
td.m{width:95pt;padding-right:10pt;font-weight:700;color:var(--f)}
td.m .e{font-weight:400;color:#666}
td.m .neu{color:#a0401a;font-weight:800}
td.m s{color:#999;font-size:7.5pt;font-weight:400;margin-left:2pt}
.notizen{white-space:pre-line;margin:2pt 0 0}
.notiz{margin-top:2pt;padding:2pt 6pt;background:#f0f7f6;border-left:2pt solid var(--f);font-size:8pt;color:#1e4a45}
ol{list-style:none;margin:0;padding:0}
ol li{display:flex;gap:10pt;margin-bottom:10pt;break-inside:avoid;page-break-inside:avoid}
.nr{background:var(--f);color:#fff;min-width:22pt;height:22pt;border-radius:50%;font-size:8pt;font-weight:800;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.st{font-size:9.5pt;line-height:1.6;padding-top:3pt}
.wort{margin-top:14pt;padding:8pt 10pt;background:#f5efe8;border-left:3pt solid var(--f);font-size:8.5pt;font-style:italic;color:#5a3a20}
.meta,.bild{break-after:avoid;page-break-after:avoid}
.bild,tr{break-inside:avoid;page-break-inside:avoid}
.zubereitung{break-inside:avoid;page-break-inside:avoid}
.rezept.lang .zubereitung{break-inside:auto;page-break-inside:auto}
.rezept.eng1{zoom:.94}
.rezept.eng2{zoom:.88}
.rezept.eng3{zoom:.82}
`;
/* Seitenaufteilung (Klaus 08.12.2026, Paket F): passt ein Rezept auf eine Seite, steht es auf einer – notfalls etwas kleiner
   (eng1–eng3, gesetzt von druckSetzen, das VOR dem Druck misst; im Druck selbst läuft kein Skript). Passt es nicht, steht die
   Zubereitung geschlossen auf der nächsten Seite (.zubereitung zusammenhalten) und Bild und Zutaten auf der ersten. Ist die
   Zubereitung selbst länger als eine Seite, läuft sie weiter, aber kein Schritt reißt (ol li). Die Zutatentabelle hält NICHT als
   Ganzes zusammen (nur Zeile für Zeile): sonst stand bei langen Listen der Name allein auf einer Seite. */
/** Der Stil eines Rezeptblatts für ein Dokument, das mehrere Rezepte trägt (das Buch, buch.mjs): derselbe Text wie hier,
 *  nur stehen Rezeptname und Abschnitts-Überschrift dort unter anderen Elementen (stufe 3: h3 und h4). So gibt es EINE Anmutung. */
export const rezeptStil = (stufe = 1) => grund('h' + stufe, 'h' + (stufe + 1)) + REZEPT_STIL;
const LISTEN_STIL = `h1{font-size:18pt}
h2.abschnitt{font-size:14pt;margin:14pt 0 4pt;border-bottom:1pt solid #ccc;break-after:avoid;page-break-after:avoid}
h3{font-size:10.5pt;margin:6pt 0 2pt}
.datum{font-size:9pt;color:#777;margin:0 0 14pt}
section{break-inside:avoid;page-break-inside:avoid}
ul{list-style:none;margin:0 0 6pt;padding:0}
ul li{display:flex;gap:8pt;align-items:baseline;padding:3pt 0;font-size:10pt;break-inside:avoid;page-break-inside:avoid}
ul li .kasten{flex-shrink:0;position:relative;top:1pt}
.lm{font-weight:700;color:var(--f);min-width:60pt}
`;

function dokument(titel, sprache, farbe, stil, rumpf) {
  return `<!DOCTYPE html>
<html lang="${kennt(sprache) ? sprache : 'de'}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${DRUCK_RICHTLINIE}">
<title>${esc(titel)}</title>
<style>
:root{--f:${druckFarbe(farbe)}}
${GRUND}${stil}</style>
</head>
<body>
${rumpf}
</body>
</html>
`;
}
const fussZeile = (fuss, datum, sprache) => { const t = druckDatum(datum, sprache); return fuss || t ? `<div class="fuss"><span>${esc(fuss)}</span><span>${esc(t)}</span></div>` : ''; };

/** Ein Rezept als druckfertiges HTML-Dokument (A4).
 *  portionen: für so viele wird gerechnet (ohne Angabe die des Rezepts); umgerechnete Mengen stehen hervorgehoben, die
 *  ursprüngliche durchgestrichen daneben. sprache: Sprache der Beschriftung; liegt am Rezept eine Übersetzung in dieser Sprache,
 *  steht sie da und der ursprüngliche Name klein darunter. mitBild: false lässt das Bild weg. kategorieName: Name der
 *  Kategorie für das Schild (leer: kein Schild). farbe: '#rrggbb' der Kategorie. fuss: Text unten links (Name der Ausgabe).
 *  datum: steht unten rechts; Date, fertiger Text oder null für „kein Datum“ (ohne Angabe heute). */
export function druckRezept(rezept, { portionen, sprache = 'de', mitBild = true, kategorieName = '', farbe, fuss = '', datum = new Date(), kosten = '' } = {}) {
  const t = rezeptTeile(rezept, { portionen, sprache, mitBild, kategorieName, kosten });
  return dokument(t.name, sprache, farbe, REZEPT_STIL + (t.ausschnitt ? `.bild img{${t.ausschnitt}}\n` : ''), `<article class="rezept">\n${[...t.teile, fussZeile(fuss, datum, sprache)].filter(Boolean).join('\n')}\n</article>`);
}

/** Bildausschnitt wie in der App als Stil-Text: Lage in Prozent, Vergrößerung 1 bis 3; nur Zahlen in ihren Grenzen. Ohne Ausschnitt ''. */
export function ausschnittStil(crop) {
  if (!crop || typeof crop !== 'object') return '';
  const x = Math.min(100, Math.max(0, zahl(crop.x, 50))), y = Math.min(100, Math.max(0, zahl(crop.y, 50))), z = Math.min(3, Math.max(1, zahl(crop.scale, 1)));
  return `object-position:${x}% ${y}%${z > 1 ? `;transform:scale(${z});transform-origin:${x}% ${y}%` : ''}`;
}

/** Die Teile eines Rezeptblatts, fertig entschärft – für druckRezept und für das Buch (buch.mjs), damit beide gleich aussehen.
 *  Zurück: { name, teile: [Name, ursprünglicher Name, Zeile, Bild, Zutaten, Schritte, Kommentar] (nur was da ist),
 *  ausschnitt: Stil-Text für das Bild oder '' }. stufe: Überschriften-Stufe des Namens (1 → <h1>, Abschnitte <h2>).
 *  portionen, sprache, mitBild, kategorieName wie bei druckRezept. */
/** kosten: fertiger Text der Kostenzeile („Kosten 15,00 € · 5 Portionen · 3,00 € pro Portion“, Quanto costa?) oder '' – die App
 *  rechnet und übersetzt ihn, hier wird er nur entschärft gesetzt. */
export function rezeptTeile(rezept, { portionen, sprache = 'de', mitBild = true, kategorieName = '', stufe = 1, kosten = '' } = {}) {
  const roh = normalisiere(rezept || {}), r = sicht(roh, sprache), name = r.name || text(sprache, 'Rezept', 'Recipe'), h = 'h' + stufe, h2 = 'h' + (stufe + 1);
  const basis = r.servings, wunsch = zahl(portionen, basis), ziel = wunsch > 0 ? Math.min(999, wunsch) : basis, faktor = ziel / basis, anders = Math.abs(faktor - 1) > 1e-9;
  const port = (n) => (n === 1 ? text(sprache, '1 Portion', '1 serving') : fuelle(text(sprache, '{0} Portionen', '{0} servings'), String(n).replace('.', ',')));
  const zeit = parseInt(r.prepTime, 10), sterne = Math.min(5, Math.max(0, Math.round(zahl(r.rating && r.rating.stars, 0)))), bild = mitBild ? druckBild(r.img) : '';
  const meta = [
    kategorieName ? `<span class="kat">${esc(kategorieName)}</span>` : '',
    anders ? `<span class="port neu">${esc(port(ziel))}</span><span>${esc(fuelle(text(sprache, '(Rezept für {0})', '(recipe for {0})'), basis))}</span>` : `<span class="port">${esc(port(basis))}</span>`,
    Number.isFinite(zeit) && zeit > 0 ? `<span class="zeit">${zeit} ${esc(text(sprache, 'Min', 'min'))}</span>` : '',
    ...merkmaleVon(roh).map((m) => `<span class="chip merkmal">${MERKMAL_ZEICHEN[m]} ${esc(merkmalName(m, sprache))}</span>`),   // Hinweis für den, der das Rezept bekommt
    ...r.flavors.map((f) => `<span class="chip">${esc(f)}</span>`),
    sterne ? `<span class="sterne">${'★'.repeat(sterne)}${'☆'.repeat(5 - sterne)}</span>` : '',
  ].filter(Boolean).join('\n');
  const zutaten = r.ings.map((z) => {
    const neu = skaliere(z.amt, faktor), menge = neu !== z.amt ? `<span class="neu">${esc(neu)}</span><s>${esc(z.amt)}</s>` : esc(z.amt);
    return `<tr><td class="k"><span class="kasten"></span></td><td class="m">${menge}${z.unit ? ` <span class="e">${esc(z.unit)}</span>` : ''}</td><td>${esc(z.name)}${z.note ? `<div class="notiz">${esc(z.note)}</div>` : ''}</td></tr>`;
  }).join('\n');
  const schritte = r.steps.map((s, i) => `<li><span class="nr">${i + 1}</span><div class="st">${esc(s.txt)}${s.note ? `<div class="notiz">${esc(s.note)}</div>` : ''}</div></li>`).join('\n');
  const kommentar = r.rating && r.rating.comment ? String(r.rating.comment).trim() : '';
  const notizen = typeof roh.notes === 'string' ? roh.notes.trim() : '';   /* Notizen zum ganzen Rezept (das Mixarium führt sie); die Notiz am Schritt steht beim Schritt */
  const teile = [
    `<${h}>${esc(name)}</${h}>`,
    r.name && roh.name && r.name !== roh.name ? `<p class="urname">${esc(roh.name)}</p>` : '',
    `<div class="meta">\n${meta}\n</div>`,
    kosten ? `<p class="kosten">${esc(String(kosten))}</p>` : '',
    bild ? `<div class="bild"><img src="${esc(bild)}" alt="${esc(name)}"></div>` : '',
    zutaten ? `<${h2}>${esc(text(sprache, 'Zutaten', 'Ingredients'))}</${h2}>\n<table>\n${zutaten}\n</table>` : '',
    schritte ? `<div class="zubereitung">\n<${h2}>${esc(text(sprache, 'Zubereitung', 'Preparation'))}</${h2}>\n<ol>\n${schritte}\n</ol>\n</div>` : '',
    notizen ? `<${h2}>${esc(text(sprache, 'Notizen', 'Notes'))}</${h2}>\n<p class="notizen">${esc(notizen)}</p>` : '',
    kommentar ? `<div class="wort">${esc('„' + kommentar + '“')}</div>` : '',
  ].filter(Boolean);
  return { name, teile, ausschnitt: bild ? ausschnittStil(r.imgCrop) : '' };
}

/** Eine Liste als druckfertiges HTML-Dokument (A4), z. B. die Einkaufsliste: jede Zeile mit einem Kästchen zum Abhaken.
 *  zeilen: [{ text, gruppe, menge }] oder einfache Texte. Zeilen derselben `gruppe` stehen unter einer Überschrift; die
 *  Gruppen folgen in der Reihenfolge, in der sie zuerst vorkommen. `menge` (wenn da) steht fett vor dem Text.
 *  sprache, farbe, fuss, datum wie bei druckRezept. */
export function druckListe(titel, zeilen, { sprache = 'de', farbe, fuss = '', datum = new Date() } = {}) {
  const kopf = String(titel ?? '').trim() || text(sprache, 'Liste', 'List'), gruppen = new Map();
  let mitAbschnitt = false;
  for (const z of Array.isArray(zeilen) ? zeilen : []) {
    const e = typeof z === 'string' || typeof z === 'number' ? { text: z } : z || {}, t = String(e.text ?? '').trim(), m = String(e.menge ?? '').trim(), g = String(e.gruppe ?? '').trim(), a = String(e.abschnitt ?? '').trim();
    if (!t && !m) continue;
    if (a) mitAbschnitt = true;
    const k = a + '\u0000' + g; if (!gruppen.has(k)) gruppen.set(k, { a, g, li: [] });
    gruppen.get(k).li.push(`<li><span class="kasten"></span>${m ? `<span class="lm">${esc(m)}</span>` : ''}<span class="lt">${esc(t)}</span></li>`);
  }
  /* `abschnitt` (Paket K: die Läden der Einkaufsliste) steht als eigene Überschrift über seinen Gruppen; ohne ihn bleibt alles wie bisher. */
  const tag = druckDatum(datum, sprache), hg = mitAbschnitt ? 'h3' : 'h2'; let vorA = null;
  const rumpf = [`<h1>${esc(kopf)}</h1>`, tag ? `<p class="datum">${esc(tag)}</p>` : '',
    ...[...gruppen.values()].map(({ a, g, li }) => { const kopfA = mitAbschnitt && a !== vorA ? `<h2 class="abschnitt">${esc(a)}</h2>\n` : ''; vorA = a;
      return `${kopfA}<section>\n${g ? `<${hg}>${esc(g)}</${hg}>\n` : ''}<ul>\n${li.join('\n')}\n</ul>\n</section>`; }),
    gruppen.size ? '' : `<p>${esc(text(sprache, 'Die Liste ist leer.', 'The list is empty.'))}</p>`,
    fuss ? fussZeile(fuss, null, sprache) : ''].filter(Boolean).join('\n');
  return dokument(kopf, sprache, farbe, LISTEN_STIL, rumpf);
}

/** Woran druckSetzen ein Rezeptblatt erkennt: druckRezept und buchPdf setzen jedes Rezept in <article class="rezept">. Rezepttext ist
 *  entschärft, die Marke kann also nicht aus einem Rezept kommen. */
export const REZEPT_MARKE = '<article class="rezept"';
/** Die Stufen „etwas kleiner“ (Klaus: „notfalls mit etwas kleinerer Schrift“): eng1 … eng3 im Stil, kleiner wird es nie. */
export const DRUCK_ENGER = [0.94, 0.88, 0.82];
/** Höhe der beschreibbaren Fläche einer A4-Seite (297 mm − 2 cm oben − 2,2 cm unten, @page) und was davon frei bleibt, falls der Druck
 *  ein wenig anders rechnet als die Messung (Rundung der Schrift, Rand des Geräts). */
export const DRUCK_SEITE_MM = 255, DRUCK_RESERVE = 0.97;
const kannMessen = (dok) => { try { return !!(dok && dok.body && typeof dok.createElement === 'function' && dok.defaultView && typeof dok.defaultView.getComputedStyle === 'function'); } catch { return false; } };

/** Setzt ein Druck-Dokument, BEVOR es gedruckt wird (Klaus 08.12.2026, Paket F): misst jedes Rezeptblatt in einem unsichtbaren
 *  Rahmen in Druckbreite (17 cm) und trägt eng1–eng3 ein, wenn es erst etwas kleiner auf eine Seite passt. Das Druck-Dokument selbst
 *  darf kein Skript tragen (DRUCK_RICHTLINIE, Rahmen ohne allow-scripts, Android-WebView ohne JavaScript) – darum wird hier, in der
 *  App, vorher entschieden. Passt ein Rezept auch mit der kleinsten Stufe nicht, bleibt es, wie es ist: der Stil hält dann die
 *  Zubereitung geschlossen auf der nächsten Seite.
 *  Zurück: das Dokument mit den Klassen (ohne Rezeptblatt, ohne Browser oder bei einem Fehler: unverändert). frist: ms für das Laden.
 *  Braucht ein Rezept zwei Seiten und passt Seite 1 (bis zur Zubereitung) oder Seite 2 (die Zubereitung) erst etwas kleiner, wird
 *  es ebenso etwas kleiner gesetzt.
 *  wahl (nur zum Nachsehen, z. B. in Proben): bekommt je Rezept { hoehe, seite, stufe, seiten, lang } (Höhen in Pixeln). */
export async function druckSetzen(html, { dokument: dok = globalThis.document, frist = 20000, wahl } = {}) {
  const t = String(html ?? '');
  if (!t.includes(REZEPT_MARKE) || !kannMessen(dok)) return t;
  const rahmen = dok.createElement('iframe');
  for (const [k, v] of [['data-kern-druck-mass', ''], ['aria-hidden', 'true'], ['tabindex', '-1'], ['sandbox', 'allow-same-origin'], ['style', 'position:fixed;left:-30000px;top:0;width:17cm;height:600px;border:0;visibility:hidden;pointer-events:none']]) rahmen.setAttribute(k, v);
  try {
    await new Promise((fertig, fehl) => { const uhr = setTimeout(() => fehl(new Error('frist')), frist); rahmen.addEventListener('load', () => { clearTimeout(uhr); fertig(); }, { once: true }); rahmen.srcdoc = t; dok.body.appendChild(rahmen); });
    const d = rahmen.contentDocument; if (!d || !d.body) return t;
    const mass = d.createElement('div'); mass.style.cssText = `position:absolute;visibility:hidden;height:${DRUCK_SEITE_MM}mm;width:1px`; d.body.appendChild(mass);
    const seite = mass.getBoundingClientRect().height * DRUCK_RESERVE; mass.remove(); if (!(seite > 0)) return t;
    const klassen = [];
    for (const art of d.querySelectorAll('article.rezept')) {
      /* gemessen wird vom Anfang (im Buch samt Kapitel-Überschrift davor) bis zu einem Merker dahinter – im Koordinatenraum der Seite,
         also auch mit zoom richtig */
      const vor = art.previousElementSibling, oben = () => (vor && !vor.matches('article') ? vor : art).getBoundingClientRect().top;
      const merker = d.createElement('div'); art.after(merker);
      const hoehe = () => merker.getBoundingClientRect().top - oben();
      /* zwei Seiten: Kopf (Name, Bild, Zutaten) bis zur Zubereitung auf Seite 1, Zubereitung (samt Notizen dahinter) auf Seite 2 */
      const zub = art.querySelector('.zubereitung'), teil = () => (zub ? [zub.getBoundingClientRect().top - oben(), merker.getBoundingClientRect().top - zub.getBoundingClientRect().top] : [hoehe(), 0]);
      const h0 = hoehe(); let stufe = 0, seiten = 1;
      if (h0 > seite) {
        for (let i = 0; i < DRUCK_ENGER.length; i++) { art.style.zoom = String(DRUCK_ENGER[i]); if (hoehe() <= seite) { stufe = i + 1; break; } }
        if (!stufe) { seiten = 2; art.style.zoom = ''; const [k0, z0] = teil();   /* passt Seite 1 oder 2 erst etwas kleiner, dann etwas kleiner */
          if (zub && (k0 > seite || z0 > seite)) for (let i = 0; i < DRUCK_ENGER.length; i++) { art.style.zoom = String(DRUCK_ENGER[i]); const [k, z] = teil(); if (k <= seite && z <= seite) { stufe = i + 1; break; } } }
      }
      /* ist die Zubereitung selbst länger als eine Seite, hält sie nicht zusammen (sonst stünde Seite 1 fast leer da): sie läuft weiter */
      art.style.zoom = stufe ? String(DRUCK_ENGER[stufe - 1]) : ''; const lang = seiten === 2 && zub && teil()[1] > seite;
      art.style.zoom = ''; merker.remove(); klassen.push((stufe ? ' eng' + stufe : '') + (lang ? ' lang' : ''));
      if (typeof wahl === 'function') wahl({ hoehe: Math.round(h0), seite: Math.round(seite), stufe, seiten, lang });
    }
    let i = 0; return t.replace(/<article class="rezept"/g, (m) => (klassen[i] ? `<article class="rezept${klassen[i++]}"` : (i++, m)));
  } catch { return t; } finally { rahmen.remove(); }
}

/** Die Brücke zum Android-Plugin „Drucken“ (paket/android/DruckenPlugin.java.vorlage, eingesetzt von nachbessern.mjs) oder null.
 *  In der APK ist window.print() ein stummer Leerlauf: kein Dialog, kein afterprint. Darum druckt dort das Plugin. */
export const druckBruecke = (w = globalThis) => { try { const c = w.Capacitor; return c?.isNativePlatform?.() && typeof c.nativePromise === 'function' ? c : null; } catch { return null; } };
/** Größe eines Stücks auf dem Weg zum Plugin (Zeichen). Ein großes Buch geht in Stücken in eine Zwischendatei im Cache, nie als ein
 *  riesiger Aufruf (Lehre aus der leeren Sicherung, 0.26.1). */
export const DRUCK_STUECK = 1 << 20;
/** Der Name des Druckauftrags: der <title> des Dokuments, sonst „Dokument“. */
export function druckName(html) {
  const m = /<title>([^<]*)<\/title>/i.exec(String(html ?? ''));
  const t = (m ? m[1] : '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  return t.slice(0, 120) || 'Dokument';
}
const ohnePlugin = (f) => /not implemented|UNIMPLEMENTED|unable to find plugin|plugin.*not.*(found|available)|nicht vorhanden/i.test(String(f?.message || f?.code || f));

/** Druckt in der APK über das Plugin: Dokument in Stücken in die Zwischendatei, dann Androids Druckdialog („Als PDF speichern“).
 *  Erfüllt sich, sobald der Dialog offen ist; lehnt SOFORT ab, wenn die APK das Plugin nicht kennt (ältere Fassung). */
async function druckeApk(html, c, { sprache, name }) {
  const alt = new Error(text(sprache, 'Diese Fassung der App kann noch nicht drucken. Bitte die App aktualisieren.', 'This version of the app cannot print yet. Please update the app.'));
  if (typeof c.isPluginAvailable === 'function' && !c.isPluginAvailable('Drucken')) throw alt;
  const ruf = (m, o) => c.nativePromise('Drucken', m, o);
  try {
    const t = String(html ?? ''), { id } = await ruf('beginne', {});
    for (let i = 0; i < t.length; i += DRUCK_STUECK) await ruf('teil', { id, text: t.slice(i, i + DRUCK_STUECK) });
    const r = await ruf('drucke', { id, name: name || druckName(t) });
    return { art: r?.art || 'geoeffnet' };
  } catch (f) { if (ohnePlugin(f)) throw alt; throw new Error(text(sprache, 'Drucken ging nicht: ', 'Printing failed: ') + String(f?.message || f)); }
}

/** Druckt ein fertiges Dokument. Kein neues Fenster.
 *  APK (Capacitor): über das Plugin „Drucken“ (siehe druckeApk). Ohne Plugin: sofort eine klare Ablehnung statt Warten.
 *  Browser und Windows-Hülle: legt es in einen unsichtbaren Rahmen und ruft dort print(). Im Rahmen läuft kein Skript (sandbox ohne
 *  allow-scripts; allow-modals braucht print(), allow-same-origin der Aufruf von außen).
 *  Zurück: ein Versprechen, das sich erfüllt, sobald print() zurückkehrt – der Dialog ist dann offen (oder schon zu, wo der Browser
 *  blockiert). Der Aufrufer wartet NICHT bis zur Frist: in der APK kam afterprint nie, und die App zeigte 10 Minuten „Buch wird
 *  gesetzt“ (Klaus 08.12.2026, 0.28.2). Der Rahmen bleibt trotzdem stehen, bis afterprint kommt (danach noch `nachlauf` ms: manche
 *  Geräte bauen die Vorschau erst dann fertig), spätestens bis `frist` ms – nur das Aufräumen wartet.
 *  Abgelehnt, wenn kein Browser da ist oder print() scheitert.
 *  dokument: das Dokument der Seite (für Proben ein gestelltes). fenster: das Fenster (für die APK-Erkennung; Proben stellen es).
 *  sprache: Sprache der Fehlermeldung. name: Name des Druckauftrags (sonst der <title>).
 *  gesetzt: true, wenn druckSetzen schon gelaufen ist (sonst setzt drucke() ein Rezeptblatt vorher selbst). */
export function drucke(html, opt = {}) {
  const { dokument: dok = globalThis.document, nachlauf = 1000, frist = 600000, sprache = 'de', fenster = globalThis, name, gesetzt = false } = opt;
  /* Rezeptblätter werden vorher gesetzt (druckSetzen, Paket F) – auf jedem Weg, auch in der APK; alles andere geht wie bisher sofort */
  if (!gesetzt && String(html ?? '').includes(REZEPT_MARKE) && kannMessen(dok)) return druckSetzen(html, { dokument: dok }).then((h) => drucke(h, { ...opt, gesetzt: true }));
  const c = druckBruecke(fenster);
  if (c) return druckeApk(html, c, { sprache, name });
  return new Promise((erfuellt, abgelehnt) => {
    if (!dok || !dok.body || typeof dok.createElement !== 'function') { abgelehnt(new Error(text(sprache, 'Drucken geht nur im Browser.', 'Printing only works in the browser.'))); return; }
    if (typeof dok.querySelectorAll === 'function') for (const alt of dok.querySelectorAll('iframe[data-kern-druck]')) alt.remove();   /* ein Rahmen vom letzten Mal */
    const vorher = dok.activeElement, rahmen = dok.createElement('iframe');
    for (const [k, v] of [['data-kern-druck', ''], ['aria-hidden', 'true'], ['tabindex', '-1'], ['sandbox', 'allow-same-origin allow-modals'], ['style', 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden']]) rahmen.setAttribute(k, v);
    let zu = false, uhr = null;
    const weg = () => { rahmen.remove(); try { if (vorher && typeof vorher.focus === 'function') vorher.focus(); } catch { /* der Fokus ist nicht wichtiger als das Aufräumen */ } };
    const aufraeumen = () => { if (zu) return; zu = true; clearTimeout(uhr); if (nachlauf > 0) setTimeout(weg, nachlauf); else weg(); };
    rahmen.addEventListener('load', () => {
      try { const w = rahmen.contentWindow; w.addEventListener('afterprint', aufraeumen, { once: true }); uhr = setTimeout(aufraeumen, frist); w.focus(); w.print(); }
      catch (e) { zu = true; clearTimeout(uhr); weg(); abgelehnt(e instanceof Error ? e : new Error(String(e || 'print'))); return; }
      erfuellt();   /* der Dialog ist offen: der Aufrufer ist frei, das Aufräumen folgt afterprint oder der Frist */
    }, { once: true });
    rahmen.srcdoc = String(html ?? '');
    dok.body.appendChild(rahmen);
  });
}

/** Eine Menükarte als druckfertiges HTML-Dokument (A4, R19 Event-Ordner): Anlass, Datum, darunter die Gänge mit ihren Gerichten,
 *  mittig gesetzt wie eine Karte auf dem Tisch. menue: { titel, datum ('JJJJ-MM-TT' oder Date), gaenge: [{ titel, gerichte: [{ name, text }] }] }.
 *  Die Gästezahl steht bewusst NICHT darauf: die Karte ist für die Gäste. Kein Bild (eine Karte soll auch schwarz-weiß gut aussehen). */
export function druckMenuekarte(menue, { sprache = 'de', farbe, fuss = '' } = {}) {
  const m = menue || {}, titel = String(m.titel ?? '').trim() || text(sprache, 'Menü', 'Menu');
  const d = typeof m.datum === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(m.datum) ? new Date(m.datum + 'T12:00') : m.datum;
  const tag = d instanceof Date && !Number.isNaN(d.getTime()) ? d.toLocaleDateString(gebiet(sprache), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const gaenge = (Array.isArray(m.gaenge) ? m.gaenge : []).map((g) => ({ titel: String(g?.titel ?? '').trim(), gerichte: (Array.isArray(g?.gerichte) ? g.gerichte : []).map((x) => ({ name: String(x?.name ?? '').trim(), text: String(x?.text ?? '').trim() })).filter((x) => x.name) })).filter((g) => g.gerichte.length);
  const rumpf = [`<div class="karte"><p class="oben">${esc(text(sprache, 'Menü', 'Menu'))}</p><h1>${esc(titel)}</h1>`, tag ? `<p class="datum">${esc(tag)}</p>` : '', '<div class="zier"></div>',
    ...gaenge.map((g, i) => `<section>${g.titel ? `<h2>${esc(g.titel)}</h2>` : ''}${g.gerichte.map((x) => `<p class="g">${esc(x.name)}</p>${x.text ? `<p class="t">${esc(x.text)}</p>` : ''}`).join('')}</section>${i < gaenge.length - 1 ? '<div class="stern">✦</div>' : ''}`),
    gaenge.length ? '' : `<p>${esc(text(sprache, 'Noch kein Gericht im Menü.', 'No dish in the menu yet.'))}</p>`, '</div>', fuss ? `<p class="fussk">${esc(fuss)}</p>` : ''].filter(Boolean).join('\n');
  return dokument(titel, sprache, farbe, MENUE_STIL, rumpf);
}
const MENUE_STIL = `body{text-align:center}
.karte{border:1.5pt solid var(--f);outline:0.5pt solid var(--f);outline-offset:3pt;padding:28pt 30pt 30pt;margin-top:6pt}
.oben{font-size:8pt;letter-spacing:.35em;text-transform:uppercase;color:var(--f);margin:0 0 6pt}
h1{font-size:24pt;font-weight:400;font-style:italic;margin:0 0 6pt}
.datum{font-size:10pt;color:#555;margin:0}
.zier{width:60pt;border-top:1pt solid var(--f);margin:16pt auto 18pt}
section{break-inside:avoid;page-break-inside:avoid}
h2{border:0;margin:0 0 8pt;padding:0;font-size:8pt;letter-spacing:.25em}
.g{font-size:13pt;margin:0 0 2pt}
.t{font-size:9pt;color:#666;font-style:italic;margin:0 auto 8pt;max-width:12cm}
.stern{color:var(--f);font-size:9pt;margin:12pt 0}
.fussk{font-size:7.5pt;color:#999;margin-top:12pt}
`;
