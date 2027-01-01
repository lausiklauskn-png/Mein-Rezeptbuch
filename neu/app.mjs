// Mein Rezeptbuch – neue PWA (Ausgabe „rezeptbuch“ des Küchen-Kerns). Erste Fassung: Start, Rezept, Anlegen/Bearbeiten,
// Kategorien, Suche, Sicherung ein/aus, Beispielbuch, Übernahme aus der alten App.
// Netz von selbst (berichtigt 28.12.2026, stand hier „nur auf Knopfdruck“): das Update-Fähnchen prüft in der Android-App beim Start und alle 15 min;
// in APK und Windows kommt KATALOG.json zuerst von der öffentlichen Adresse. Alles Übrige (KI, Teilen, Modelle, Pakete) nur auf Knopfdruck.
import { normalisiere, istInhalt, katVonRezept, ordnerVonRezept, neueUid, KAT_OHNE, sicht, rezeptVerschieben } from '../kern/modell/rezept.mjs';
import { anlegen as ordAnlegen, umbenennen as ordUmbenennen, loeschen as ordLoeschen, legeIn, umsortieren as ordUmsortieren, imOrdner, uebersicht as ordUebersicht, findeOrdner, ordnerName, istEvent, eventSetzen, eventWeg, gaenge as ordGaenge, inKalender, abgleich as evAbgleich, abgleichAnwenden, eventEinkauf } from '../kern/modell/ordner.mjs';
import { alleKategorien, beschriftung, anzahl, leereKategorien, KATEGORIEN_FEST, anlegen as katAnlegen, umbenennen as katUmbenennen, loeschen as katLoeschen, umsortieren as katUmsortieren, katBild, bildWaehlen } from '../kern/modell/kategorien.mjs';
import { suche } from '../kern/modell/suche.mjs';
import { skaliere } from '../kern/modell/mengen.mjs';
import { leererZustand } from '../kern/modell/zustand.mjs';
import { lies, schreibe, schreibeEinzeln, fuehreZusammen, hinweise } from '../kern/sicherung/sicherung.mjs';
import { ausAltemSpeicher } from '../kern/speicher/uebernahme.mjs';
import { alteBilder, bilderAnhaengen } from '../kern/speicher/alt-tresor.mjs';
import { speicher } from '../kern/speicher/speicher.mjs';
import { symbol as ic } from '../kern/oberflaeche/symbole.mjs';
import { FARBEN, TOENE, TOENE_EN, farbeSetzen, istDunkel } from '../kern/oberflaeche/farben.mjs';
import { schriftSetzen, schriftRegler, schriftWert } from '../kern/oberflaeche/schrift.mjs';
import { bildAusDatei, platzSparen, datenGroesse, aufloesung, ausschnittRechteck } from '../kern/oberflaeche/bild.mjs';
import { zutatenFuerSchritt, zeitImSchritt } from '../kern/modell/kochen.mjs';
import { GERAETE, erkenne, geraetSvg } from '../kern/oberflaeche/geraete.mjs';
import { einkaufsliste, mengenVonHand, ohneRaus, gruppeVerschieben, zuordnungAufraeumen, ladenListe, listeLoesen, listeBinden } from '../kern/modell/einkauf.mjs';
import { rezeptAusText, zutatAusZeile, zutatZeile } from '../kern/import/text.mjs';
import { diktat, diktatAus, diktatMoeglich, diktatLaeuft } from '../kern/oberflaeche/diktat.mjs';
import { kiBild, gratisBild, KOSTEN } from '../kern/ki/bild.mjs';
import { hinweiseEinrichten } from '../kern/oberflaeche/hinweis.mjs';
import { installation, istApple, aktualisieren, imPaket } from '../kern/oberflaeche/app-pflege.mjs';
import { updateFahne } from '../kern/oberflaeche/update-fahne.mjs';
import { vollbildSetzen } from '../kern/oberflaeche/vollbild.mjs';
import { dateiSpeichern, dateiTeilen, dateiBruecke, dateiEingangHoeren, teileText, kannTextTeilen } from '../kern/oberflaeche/dateiausgabe.mjs';
import { blattFenster } from '../kern/oberflaeche/blatt-fenster.mjs';
import { wartenEinrichten, bytesMitAnteil } from '../kern/oberflaeche/warten.mjs';
import { tresor } from '../kern/speicher/tresor.mjs';
import { zusatz } from './zusatz.mjs';
import { spracherkennung, WEITER_SCHLUESSEL } from './spracherkennung.mjs';
import { weiterNachStart } from '../kern/oberflaeche/modellablage.mjs';
import { zine } from './zine.mjs';
import { kreativbuch } from './kreativbuch.mjs';
import { notizbuch } from './notizbuch.mjs';
import { sucheBedeutungStufen, frischLaden as semFrisch, istPasstFrage, nachPassung, mitWachfrist } from '../kern/suche/bedeutung.mjs';
import { woche, planen, ausAltemMenu, tagIso, portionenIm, portionenSetzen, entplanenMit, planAufraeumen } from '../kern/modell/plan.mjs';
import { text as spText, fuelle, sprache as sprWahl, kennt as sprKennt, sprachName, SPRACHEN, gebiet, ladeTabelle } from '../kern/oberflaeche/sprache.mjs';
import { schluessel as schluesselLager, ANBIETER, erklaerung as schlErklaerung, formPasst, pruefeSchluessel, schluesselAdresse } from '../kern/ki/schluessel.mjs';
import { STUFEN } from '../kern/ki/claude.mjs';
import { vorbereiten, erkennen, rezeptAusScan, wasGehtHinaus, wohinKurz, istPdf, istBild } from '../kern/import/scan.mjs';
import { vermerken, vermerkHtml, fundeZumEntscheiden, fundName, meldung as kiMeldung } from '../kern/ki/reinigung.mjs';
import { dateiPruefen, pruefHtml, kiAnweisungen } from '../kern/pruefung/datei.mjs';
import { webAdresse, holeSeite, ausEingefuegtem, ohneKi, fuerKi, mitKi, holeBild } from '../kern/import/web.mjs';
import { naehrwerte, naehrwerteAnRezept, naehrwertZeilen, rechtschreibung, rechtschreibungAnwenden, uebersetze, uebersetzungAnRezept, uebersetzungPasst, uebersetzeMit, rateSprache, alsUebersetzung, alsHauptfassung, SPRACH_CODES, kostenSchaetzung, wasGehtHinaus as helferHinaus } from '../kern/ki/helfer.mjs';
import { druckRezept, drucke, druckMenuekarte } from '../kern/ausgabe/druck.mjs';
import { teilLink, ausTeilLink, qrSvg, passtInQr, teilBasis, teilLinkIn, appLink, paketPruefen, ausPaketLink, istPaketLink, PAKET_MAX_REZEPTE } from '../kern/teilen/qr.mjs';
import { rezeptIn } from '../kern/modell/einheiten.mjs';
import { findeDoppel, findeDoppelImBuch, wendeAn, dHash, MERKMALE, merkmaleVon, merkmalUmschalten } from '../kern/modell/doppel.mjs';

const FASSUNG = '0.61.1';
/* Modul 04 (Sage 77bce5d3) verdeckt vor dem KI-Richter Namen; Rezepte sind keine persönlichen Inhalte. Gesetzt, bevor die Sinn-Suche 04 lädt.
   „KI prüft“ dieser App läuft ohnehin über kern/suche/richter.mjs, nur auf Knopfdruck. */
window.SAGE_KI_MASKE_AUS = true;
const breit = () => matchMedia('(min-width:1000px)').matches;
const $ = (id) => document.getElementById(id);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* Sprache der Oberfläche (Kern: oberflaeche/sprache.mjs): Deutsch ist die Quelle, Englisch steht daneben, die übrigen sechs Sprachen kommen aus
   Tabellen mit dem deutschen Text als Schlüssel (kern/sprachen/<code>.mjs und neu/sprachen/<code>.mjs); fehlt ein Eintrag, steht Englisch da.
   E.sprache leer heißt „wie das Gerät“. L() bekommt nur wörtliche Texte, damit tools/sprach-schluessel.mjs sie auslesen kann;
   Paare, die der Kern oder die Ausgabe mitbringt (Farben, Geräte, Stufen), laufen über Lk(). */
const spr = () => sprWahl(E.sprache);
const L = (de, en) => spText(spr(), de, en);
const Lk = (de, en) => spText(spr(), de, en);
const geb = () => gebiet(spr());   // Gebietsschema für Datum und Zahlen
const jeSprache = (o) => (o && (o[spr()] || (spr() === 'de' ? '' : o.en) || o.de)) || '';   // Namen, die der Kern in allen acht Sprachen trägt (Kategorien, Warengruppen)
/* Tabellen der übrigen sechs Sprachen: geholt, sobald die Sprache gilt (beim Start und bei jedem Wechsel), eine aus dem Kern, eine aus der App.
   Fehlt eine, steht Englisch da. Der Start wartet höchstens `frist` ms darauf; kommt die Tabelle später, wird noch einmal gezeichnet. */
const tabGeholt = new Set();
function tabelleHolen(code = spr()) {
  if (code === 'de' || code === 'en' || tabGeholt.has(code)) return Promise.resolve(false);
  tabGeholt.add(code);
  return ladeTabelle(code, [new URL('../kern/sprachen/' + code + '.mjs', import.meta.url).href, new URL('./sprachen/' + code + '.mjs', import.meta.url).href]).then((da) => { if (!da) tabGeholt.delete(code); return da; }, () => { tabGeholt.delete(code); return false; });
}
async function spracheBereit(frist = 1200) {
  document.documentElement.lang = spr();
  let gewartet = false; const holen = tabelleHolen().then((da) => { if (da && gewartet) zeichne(); });
  await Promise.race([holen, new Promise((weiter) => setTimeout(weiter, frist))]); gewartet = true;
}

let ausgabe = null, lager = null;
let Z = leererZustand();                     // Rezepte, Wochenplan, Ordner, Kategorien
let E = { sprache: null, farbe: 'braun', leiste: { seite: 'r', pos: 64 }, zuletzt: null, ton: 'geraet', schrift: 100, railZu: false, sinn: false };   // Einstellungen dieses Geräts
const s = { ansicht: 'start', uid: null, frage: '', kat: 'alle', portion: {}, werkzeug: false, leisteAuf: false, form: null, nurDies: false, planTag: new Date(), bilder: { gross: false, filter: 'alle', wahl: new Set() }, bildZiel: null, rleiste: false, scan: null, web: null, scanMehr: false, werkAuf: new Set(), original: null, baum: { q: '', auf: new Set(), wahl: null, teilAuf: new Set() } };
const LEER_EINKAUF = () => ({ posten: [], haken: {}, eigene: [], laeden: { Supermarkt: [] }, laden: 'Supermarkt', zuLaden: {}, zuGruppe: {}, reihen: {} });
function ergaenze() { Z.einkauf = { ...LEER_EINKAUF(), ...(Z.einkauf || {}) }; if (!Z.einkauf.laeden[Z.einkauf.laden]) Z.einkauf.laden = Object.keys(Z.einkauf.laeden)[0] || 'Supermarkt'; if (!Z.einkauf.laeden[Z.einkauf.laden]) Z.einkauf.laeden[Z.einkauf.laden] = []; if (!Z.plan) Z.plan = ausAltemMenu(Z.menu, Z.rezepte); if (!Z.planPortionen || typeof Z.planPortionen !== 'object') Z.planPortionen = {}; const v = verwaisteWeg(), e0 = Z.einkauf; ekAufraeumen(); return v || e0 !== Z.einkauf; }
/* Klaus 08.12.2026: ein gelöschtes Rezept bleibt nicht als unsichtbare Kennung in Wochenplan, Portionen und Einkaufsliste liegen. */
const standVorher = () => ({ r: Z.rezepte, p: Z.plan, pp: Z.planPortionen, e: Z.einkauf });
const standZurueck = (v) => { Z.rezepte = v.r; Z.plan = v.p; Z.planPortionen = v.pp; Z.einkauf = v.e; };
function umhaengen(tag, von, nach) { const n = portionenIm(Z.planPortionen, tag, von); ({ plan: Z.plan, portionen: Z.planPortionen } = entplanenMit(Z.plan, Z.planPortionen, tag, von)); Z.plan = planen(Z.plan, tag, nach); if (n && !portionenIm(Z.planPortionen, tag, nach)) Z.planPortionen = portionenSetzen(Z.planPortionen, tag, nach, n); if (Z.einkauf.posten.some((x) => x.uid === von)) Z.einkauf = { ...Z.einkauf, posten: Z.einkauf.posten.some((x) => x.uid === nach) ? Z.einkauf.posten.filter((x) => x.uid !== von) : Z.einkauf.posten.map((x) => (x.uid === von ? { ...x, uid: nach } : x)) }; }
function verwaisteWeg() { const da = new Set(Z.rezepte.map((r) => r.uid)), vor = [Z.plan, Z.planPortionen, Z.einkauf]; ({ plan: Z.plan, portionen: Z.planPortionen } = planAufraeumen(Z.plan, Z.planPortionen, da)); if (Z.einkauf.posten.some((x) => !da.has(x.uid) && !x.kurz)) Z.einkauf = { ...Z.einkauf, posten: Z.einkauf.posten.filter((x) => da.has(x.uid) || x.kurz) }; return vor[0] !== Z.plan || vor[1] !== Z.planPortionen || vor[2] !== Z.einkauf; }

/* ---------- Abgleich mit anderen Geräten (Klaus 29.12.2026): Einkaufsliste und Rezepte über den eigenen Server, ab Werk aus. Ablauf im Kern (kern/abgleich/),
   Fenster und Takt in neu/abgleich.mjs; beides lädt erst, wenn es eingeschaltet ist (E.abgleich) oder jemand das Fenster öffnet. ABG.siegel gehört zum
   gespeicherten Stand: passt es nicht zum Merker des Abgleichs, gilt hier nichts als gelöscht (kern/abgleich/abgleich.mjs). Wer den ganzen Stand austauscht, setzt es. ---------- */
/** Die gemeinsame Einkaufsliste gehört zu keinem Buch: vor einem Wechsel trägt jeder Posten sein Gericht selbst, sonst verschwände es auf allen Geräten. null = kein Abgleich. */
const listeMit = () => (E.abgleich ? listeLoesen(Z.einkauf, Z.rezepte) : null);
const ABG = { ui: null, laedt: null, siegel: {} };
const abgUi = () => (ABG.laedt ||= import('./abgleich.mjs').then((m) => { ABG.ui = m.abgleichUi({ L, esc, ic, frag, A, s, FASSUNG, Z: () => Z, setzeZ: (z) => { Z = z; }, E: () => E, lager: () => lager, siegel: ABG.siegel, sichern, zeichne, geh, fenster, fensterZu, beiZu: (f) => { zuTun = f; }, melde, frage, rezept, ekZeilen, ekPosten, diktatLaeuft, geb, kopf: () => { kopfZeichnen(); leisteZeichnen(); }, normal: normalisiere }); return ABG.ui; }).catch((f) => { ABG.laedt = null; throw f; }));
/* Gemeinsame Bücher auf dem Server (Klaus 29.12.2026): Fenster in neu/regal.mjs, Ablauf in kern/abgleich/regal.mjs. Lädt erst, wenn es jemand öffnet oder schon welche hat (E.regal). */
const RG = { ui: null, laedt: null, zuletzt: 0 };
const rgUi = () => (RG.laedt ||= import('./regal.mjs').then(async (m) => { RG.ui = m.regalUi({ L, esc, ic, frag, A, Z: () => Z, setzeZ: (z) => { Z = z; RG.zuletzt = Date.now(); ABG.ui?.geaendert(); bibPlanen(); }, E: () => E, lager: () => lager, siegel: ABG.siegel, sichern, fenster, fensterZu, beiZu: (f) => { zuTun = f; }, melde, frage, navNeu: () => { kopfZeichnen(); leisteZeichnen(); }, neuZeichnen: rgZeichnen, teilText: async (t) => { const r = await textTeilenGeben(t, L('Gemeinsame Rezepte', 'Shared recipes')); return !!r; }, bib: { bereit: () => bibUi().then(() => toKlar()), neuesBuch: (n) => bibUi().then((u) => u.leeresBuch(n)), da: (n) => BIB.ui?.da(n) !== false }, rezept: () => rezept(s.uid),
  /* „Für alle ändern“: der Text der eigenen Fassung kommt in das gemeinsame Rezept, die Fassung fällt weg */
  alleAendern: (war, uid) => { const k = rezept(uid); if (!k || !rezept(war.uid)) return; const { eigen: _e, ...r } = k, name = k.name === `${war.name} (${L('eigene Fassung', 'my version')})` ? war.name : k.name; RG.fuerAlle = war.uid; RG.eigen = null; if (s.uid === uid) { s.uid = war.uid; if (s.ansicht === 'rezept') history.replaceState({ ansicht: 'rezept', uid: war.uid }, ''); } Z.rezepte = Z.rezepte.filter((x) => x.uid !== uid).map((x) => (x.uid === war.uid ? { ...r, uid: war.uid, id: war.id, name, rating: x.rating, modified: new Date().toISOString() } : x)); sichern(); zeichne(); return RG.ui.fuerAlle(war); }, rezeptNeu: (uid, tun) => { Z.rezepte = Z.rezepte.flatMap((r) => (r.uid === uid ? [].concat(tun(r)) : [r])); sichern(); if (s.ansicht === 'rezept' && !rezept(s.uid) && RG.eigen?.neu === s.uid) s.uid = RG.eigen.alt; zeichne(); } }); await RG.ui.laden(); await bibUi().catch(() => {}); return RG.ui; }).catch((f) => { RG.laedt = null; throw f; }));
/* Ein Rezept des gemeinsamen Buchs geändert (Klaus 01.01.2027: „können es bearbeiten als eigene Version“): nie still für alle. Die Änderung steht gleich in einer eigenen Fassung, das gemeinsame Rezept bleibt; „Für alle ändern“ gibt es mit einem Tipp dazu. */
const rezeptText = (r) => JSON.stringify([r.name, r.servings, (r.ings || []).map((z) => [z.amt, z.unit, z.name, z.note]), (r.steps || []).map((x) => [x.txt, x.note]), r.img || '']);
function geteiltesGeaendert(alt) {
  const neu = alt && rezept(alt.uid); if (!E.regal || !Z.regal || !neu || alt.eigen || alt.bildNach || (RG.ui && !RG.ui.geteilt(alt.uid)) || rezeptText(alt) === rezeptText(neu)) return;
  if (RG.fuerAlle === alt.uid && s.uid === alt.uid) { rgUi().then((u) => u.fuerAlle(alt)).catch(() => {}); return; }   /* für dieses Rezept schon gesagt, solange es offen ist */
  RG.fuerAlle = null; const uid = neueUid(), name = neu.name === alt.name ? `${alt.name} (${L('eigene Fassung', 'my version')})` : neu.name;
  RG.eigen = { alt: alt.uid, neu: uid }; if (s.uid === alt.uid) { s.uid = uid; if (s.ansicht === 'rezept') history.replaceState({ ansicht: 'rezept', uid }, ''); }
  Z.rezepte = Z.rezepte.flatMap((r) => (r.uid === alt.uid ? [alt, { ...neu, uid, id: Z.rezepte.reduce((m, x) => Math.max(m, +x.id || 0), 0) + 1, name, eigen: 1 }] : [r])); sichern(); zeichne();
  rgUi().then((u) => u.frageAlle(alt, uid)).catch(() => {});
}
/** Nach Neuem vom Server neu zeichnen, ohne jemandem das Formular unter den Fingern wegzunehmen: gezeichnet wird sonst beim Speichern oder Abbrechen. */
function rgZeichnen() { if (['form', 'kochen'].includes(s.ansicht) || document.querySelector('#main .abschnitt') || diktatLaeuft()) { kopfZeichnen(); return; } if (s.ansicht === 'rezept' && !rezept(s.uid)) geh('start', { uid: null }, true); else zeichne(); }
/* ---------- Speichern ---------- */
let schreibUhr = null;
function sichern(ohneBuch) { ABG.ui?.geaendert(); if (E.buch && ohneBuch !== true) bibPlanen(); /* Bibliothek: das offene Buch wird gebündelt in seine Datei geschrieben */ if (Z.rezepte.some((r) => r && 'zine' in r)) ZI.nachziehen(); /* alte Food-Zine-Seiten am Rezept (bis 0.15, auch aus einer Sicherung) → Sammlung */ clearTimeout(schreibUhr); schreibUhr = setTimeout(() => lager.schreibe({ fassung: 1, zustand: Z, einstellungen: E, siegel: ABG.siegel }).catch(() => melde(L('Speichern ist fehlgeschlagen. Bitte eine Sicherung als Datei anlegen.', 'Saving failed. Please make a backup file.'))), 150); }
const rezept = (uid) => Z.rezepte.find((r) => r.uid === uid);
/* Klaus 25.11.: „Übersetzt: Italiano“, aber es stand weiter Deutsch da – gezeigt wurde nur die Fassung in der Sprache der Oberfläche.
   Seitdem gilt je Rezept eine Lesesprache: nach dem Übersetzen die neue Fassung, umschaltbar an den Sprach-Chips im Kopf. */
const leseSprache = (r) => (s.lese && r && s.lese.uid === r.uid ? s.lese.s : spr());
const zeig = (r) => (r && s.original !== r.uid ? sicht(r, leseSprache(r)) : r);   // Anzeige: liegt eine Übersetzung in der App-Sprache am Rezept, gilt sie (außer „Original zeigen“); bearbeitet wird das Original
const katName = (c) => beschriftung(c, spr(), Z.kategorien);
/* Wortsuche über das, was dasteht: das Original und, wenn eine Übersetzung gezeigt wird, auch sie („potato“ findet die „Potato soup“). */
const finde = (frage) => { const da = new Set([...suche(Z.rezepte, frage, Z.kategorien, spr()), ...suche(Z.rezepte.map(zeig), frage, Z.kategorien, spr())].map((r) => r.uid)); return Z.rezepte.filter((r) => da.has(r.uid)); };
const minText = (m) => fuelle(L('{0} Min', '{0} min'), m);
const portionenText = (n) => (n === 1 ? L('1 Portion', '1 serving') : fuelle(L('{0} Portionen', '{0} servings'), n));
/* ---------- Quanto costa? (Klaus 01.12.2026): Kostenrechner je Rezept – Fenster in neu/kosten.mjs, Rechnung im Kern (modell/kosten.mjs).
   Beides wird erst geladen, wenn ein Rezept Kosten trägt oder jemand den Rechner antippt: der Start bleibt, wie er war. Am Rezept steht
   nur der Wert, im Druck und im Wochenplan auch (abwählbar im Rechner). Die Kosten gehen nicht in einen QR-Code. ---------- */
const KOS = { m: null, laedt: null, ui: null, uiLaedt: null };
const kostenKern = () => (KOS.laedt ||= import('../kern/modell/kosten.mjs').then((m) => { KOS.m = m; return m; }));
function kostenUi() {
  return (KOS.uiLaedt ||= import('./kosten.mjs').then((m) => {
    KOS.ui = m.kostenRechner({ L, spr, esc, ic, s, Z: () => Z, E: () => E, fenster, fensterZu, beiZu: (f) => { zuTun = f; }, melde, sichern, zeichne, rezept, zeig, geb, mik, frageP, befehlFrage, schluesselFenster, SK,
      tresor: tresorOrdnerBereit, euro, portionenText, istInhalt, geh });
    Object.assign(A, KOS.ui.A); return KOS.ui;
  }));
}
const euro = (v) => new Intl.NumberFormat(geb(), { style: 'currency', currency: 'EUR' }).format(v);
/* ---------- Kochuhr (Klaus 22.12.2026): Stoppuhr oder Wecker für Zubereitung und Kochen, neben den Personen. Steht die Uhr bei 0, steht
   dort nur das Symbol; alles Weitere (Pille, große Uhr, Einstellungen, Klingel, schwebende Pille) lädt erst beim ersten Tipp oder wenn beim
   Start schon eine Uhr läuft (neu/kochuhr.mjs, neu/kochuhr.css). Zustand in E.kochuhr; gemerkt wird der Startzeitpunkt. ---------- */
const UHR = { m: null, laedt: null };
const uhrAktiv = () => { const k = E.kochuhr; return !!(k && (k.lauf || k.klingelt || +k.t?.vor > 0 || +k.t?.koch > 0)); };
const uhrLaden = () => (UHR.laedt ||= import('./kochuhr.mjs').then((m) => m.stilLaden(FASSUNG).then(() => { UHR.m = m.kochuhr({ L, esc, ic, A, E: () => E, s, sichern, melde, zeichne, kochZeichnen, rezept, zeig, fuelle, minText, dauerText, rezeptZeitSetzen }); zeichne(); return UHR.m; })).catch((f) => { UHR.laedt = null; throw f; }));
const uhrKnopf = (wo) => { if (UHR.m) return UHR.m.knopf(wo); if (uhrAktiv()) uhrLaden().catch(() => {}); return `<button class="uhr-sym" data-a="uhr-gross" data-wo="${wo}" aria-label="${esc(L('Kochuhr öffnen', 'Open the kitchen timer'))}" title="${esc(L('Kochuhr', 'Kitchen timer'))}">${ic('kochuhr')}</button>`; };
/** Zeit aus der Kochuhr ins Rezept: Zubereitung und Kochen getrennt (r.zeiten, Minuten), prepTime = Summe (Karte, Druck, QR). Gibt das Rückgängig zurück. */
function rezeptZeitSetzen(uid, z) { const vorher = Z.rezepte, summe = z.zubereitung + z.kochen;
  Z.rezepte = Z.rezepte.map((r) => { if (r.uid !== uid) return r; const { zeiten, prepTime, ...rest } = r; return { ...rest, ...(summe > 0 ? { zeiten: { zubereitung: z.zubereitung, kochen: z.kochen }, prepTime: summe } : {}), modified: new Date().toISOString() }; });
  sichern(); zeichne(); return () => { Z.rezepte = vorher; sichern(); zeichne(); }; }
/** Minuten → „25 Min“, „1 Std 40“, „2 Std“ (Hauptsitzung 22.12.2026: so steht die Aufteilung im Rezept). */
const dauerText = (m) => { m = Math.max(0, Math.round(+m || 0)); const h = Math.floor(m / 60), r = m % 60; return h ? (r ? fuelle(L('{0} Std {1}', '{0} h {1}'), h, r) : fuelle(L('{0} Std', '{0} h'), h)) : minText(m); };
const zeitenText = (r) => (r.zeiten ? fuelle(L('{0} Zubereitung · {1} Kochen', '{0} preparation · {1} cooking'), dauerText(r.zeiten.zubereitung), dauerText(r.zeiten.kochen)) : '');
/* ---------- Bibliothek (Klaus 08.12.2026): die Rezeptbücher als JSON im Tresor-Ordner, <Tresor>/<App>/Bibliothek/<Buch>.json, aufklappbar in
   der Navi. Fenster und Ziehen in neu/bibliothek.mjs, Dateiarbeit im Kern (oberflaeche/tresorordner.mjs). Beides lädt erst, wenn die
   Bibliothek aufgeklappt wird oder ein Buch offen ist (E.buch): der Start bleibt, wie er war. E.buch = { name, kopie, pruef } ist der
   Merker des offenen Buchs, E.bibFolge die gezogene Reihenfolge (beides im Speicher DIESER App). ---------- */
const BIB = { ui: null, laedt: null, uhr: 0 };
function bibUi() {
  return (BIB.laedt ||= tresorOrdnerBereit().then(() => import('./bibliothek.mjs')).then((m) => {
    BIB.ui = m.bibliothek({ L, esc, ic, s, mik, E: () => E, t: () => TO.t, m: () => TO.m, tresor: tresorOrdnerBereit, bereit: toBereit, stand: () => TO.stand, klar: toKlar, waehlen: toWaehlen, satz: toSatz,
      navNeu: () => { kopfZeichnen(); leisteZeichnen(); }, fenster, fensterZu, melde, sichern, W, groesse, regal: () => RG.ui, ohneMarke: () => { delete Z.regal; }, vorWechsel: () => ABG.ui?.vorWechsel(), umbenannt: (alt, neu) => ABG.ui?.umbenannt(alt, neu), eigenesBuch: () => { delete Z.regal; if (ABG.siegel.buch !== undefined) { ABG.siegel.buch = ''; ABG.ui?.geoeffnet(); } }, text: (eigen) => JSON.stringify(schreibe(eigen ? { ...Z, regal: null } : Z)), leerText: () => JSON.stringify(schreibe({ ...leererZustand(), kategorien: leereKategorien() })),
      lies, ersetzeBuch, dazu: (e) => einfuegen(e), tresorAuto, anzahl: () => Z.rezepte.filter(istInhalt).length });
    Object.assign(A, BIB.ui.A); return BIB.ui;
  }));
}
/* Gebündelt: nach der letzten Änderung 10 s Ruhe, dann im Leerlauf. Beim Verlassen der App sofort (visibilitychange/pagehide unten). */
function bibPlanen() { clearTimeout(BIB.uhr); BIB.uhr = setTimeout(() => (globalThis.requestIdleCallback || ((f) => setTimeout(f, 50)))(() => bibUi().then((u) => u.speichern()).catch(() => {}), { timeout: 10000 }), 10000); }
/** Der Eintrag „Bibliothek“ in der Navi, aufgeklappt mit den Büchern. ort: 'rail' (Seitenleiste) | 'fl' (fliegende Leiste). */
function bibNavi(ort) {
  const auf = !!s.bibAuf, kopf = ort === 'rail'
    ? `<button class="rail-n bib-kopf" data-a="bib-auf" aria-expanded="${auf}" title="${L('Bibliothek', 'Library')}">${ic('bibliothek')}<span class="t">${L('Bibliothek', 'Library')}</span>${ic('hoch', 'bib-pf t')}</button>`
    : `<button role="menuitem" class="bib-kopf" data-a="bib-auf" aria-expanded="${auf}">${ic('bibliothek')}${L('Bibliothek', 'Library')}${ic('hoch', 'bib-pf')}</button>`;
  if (!auf) return `<div class="bib bib-${ort}">${kopf}</div>`;
  if (!BIB.ui) bibUi().then(() => { kopfZeichnen(); leisteZeichnen(); }).catch(() => {});
  return `<div class="bib bib-${ort} auf" id="bib-${ort}">${kopf}<div class="bib-inhalt">${BIB.ui ? BIB.ui.html() : '<p class="bib-satz">…</p>'}</div></div>`;
}
/** Der Eintrag „Drucken“ in der Navi (Paket G, Klaus 08.12.2026: „Ein Klick drucken im Menü … direkt auf der ersten Seite“), aufgebaut wie
    „Bibliothek“. Jeder Unterpunkt ruft einen vorhandenen Druckweg (data-a wie dort), keine eigene Druckfunktion. ort: 'rail' | 'fl'. */
function druckNavi(ort) {
  const auf = !!s.druckAuf, t = L('Drucken', 'Print'), kopf = ort === 'rail'
    ? `<button class="rail-n dr-kopf" data-a="druck-auf" aria-expanded="${auf}" title="${t}">${ic('drucken')}<span class="t">${t}</span>${ic('hoch', 'dr-pf t')}</button>`
    : `<button role="menuitem" class="dr-kopf" data-a="druck-auf" aria-expanded="${auf}">${ic('drucken')}${t}${ic('hoch', 'dr-pf')}</button>`;
  if (!auf) return `<div class="druck druck-${ort}">${kopf}</div>`;
  const z = (a, i, text, mehr = '') => `<button class="dr-k" data-a="${a}" ${mehr}>${ic(i)}<span>${esc(text)}</span></button>`;
  const r = (['rezept', 'kochen'].includes(s.ansicht) || (breit() && ['start', 'baum'].includes(s.ansicht))) ? rezept(s.uid) : null, offen =   /* am breiten Schirm steht es rechts neben der Liste */ s.kat.startsWith('ordner:') ? s.kat.slice(7) : null;
  const ords = (Z.ordner || []).filter((o) => imOrdner(Z.rezepte, Z.ordner, o.id).length).sort((a, b) => (String(b.id) === offen) - (String(a.id) === offen));
  return `<div class="druck druck-${ort} auf" id="druck-${ort}">${kopf}<div class="dr-inhalt">`
    + (r ? z('drucken', 'karte', L('Dieses Rezept', 'This recipe'), 'data-druck="rezept"') : '')
    + z('buch', 'buch', L('Buch als PDF', 'Book as a PDF'), 'data-art="pdf" data-druck="buch"')
    + z('ek-drucken', 'einkauf', L('Einkaufsliste', 'Shopping list'), 'data-druck="einkauf"')
    + z('plan-drucken', 'plan', L('Wochenplan', 'Week plan'), 'data-druck="plan"')
    + ords.map((o) => z('ev-karte', 'ordner', fuelle(L('Menükarte · {0}', 'Menu card · {0}'), ordTitel(o)), `data-oid="${esc(o.id)}" data-druck="karte"`)).join('')
    + z('geh', 'zine', L('Kreativbuch & Food-Zine', 'Creative book & food zine'), 'data-zu="kreativ" data-druck="kreativ"')
    + `</div></div>`;
}
/* Ein Buch öffnen (Wechseln): wie „Ersetzen“, aber ohne „Rückgängig“ – das offene Buch ist schon das neue, ein Zurück schriebe den alten
   Inhalt in die Datei des neuen. Der alte Stand liegt in seiner eigenen Datei. */
function ersetzeBuch(eingang) {
  const liste = listeMit(); if (ABG.siegel.buch !== undefined) ABG.siegel.buch = '';   /* Abgleich: ein anderes Buch ist keine Löschung, und die gemeinsame Einkaufsliste gehört zu keinem Buch */
  Z = fuehreZusammen(Z, eingang, 'ersetzen').zustand; if (!eingang.plan && eingang.menu.length) Z.plan = null; if (liste) Z.einkauf = listeBinden(liste, Z.rezepte);
  if (eingang.regal) Z.regal = eingang.regal; else delete Z.regal;   /* gemeinsames Buch auf dem Server: die Marke steht im Buch */
  ergaenze(); ABG.ui?.geoeffnet(); s.frage = ''; s.kat = 'alle'; sichern(true); geh('start', { uid: null }, true);
}
const monatText = (d) => { const x = new Date(String(d) + 'T12:00:00'); return Number.isNaN(+x) ? String(d) : x.toLocaleDateString(geb(), { month: 'long', year: x.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }); };   /* „vorher 2,60 € (März)“ wie in Klaus’ Beispiel; ein anderes Jahr steht dabei */
/** Werte für `n` Portionen, oder null (nie berechnet; Kern noch nicht geladen – dann wird er geholt und neu gezeichnet). */
function kostenWert(r, n) { if (!r?.kosten?.verlauf?.length) return null; if (!KOS.m) { kostenKern().then(() => zeichne()).catch(() => {}); return null; } return KOS.m.kostenWerte(r.kosten, n); }
/** „Kosten 15,00 € · 5 Portionen · 3,00 € pro Portion · vorher 2,60 € (März) · +15 %“ – '' wenn nichts berechnet ist. */
function kostenText(r, n) {
  const w = kostenWert(r, n); if (!w) return '';
  let t = fuelle(L('Kosten {0} · {1} · {2} pro Portion', 'Cost {0} · {1} · {2} per serving'), (w.ungefaehr ? L('ca. ', 'approx. ') : '') + euro(w.summe), portionenText(w.portionen), euro(w.proPortion));
  if (w.vorher && w.prozent != null) t += ' · ' + fuelle(L('vorher {0} ({1}) · {2}', 'before {0} ({1}) · {2}'), euro(w.vorher.proPortion), monatText(w.vorher.datum), (w.prozent > 0 ? '+' : w.prozent < 0 ? '−' : '±') + Math.abs(w.prozent) + ' %');
  if (w.fehlen) t += ' · ' + (w.fehlen === 1 ? L('1 Zutat ohne Preis', '1 ingredient without price') : fuelle(L('{0} Zutaten ohne Preis', '{0} ingredients without price'), w.fehlen));
  return t;
}
/* Sticker einer Kategorie (Klaus 23.11.): ein kleines Foto aus der Kategorie, sonst das Zeichen. Der Name steht immer daneben. */
/* Was man ausdrücklich wählt, gilt (Klaus 25.11.: „die Emojis kann ich nicht ändern“): ein gewähltes Zeichen schlägt das automatische Foto, ein gewähltes Foto schlägt das Zeichen. */
const katSticker = (c) => { const n = Z.kategorien.namen?.[c.id]; if (n?.emoji && !n?.bild) return katZeichen(c); const b = katBild(Z.rezepte, Z.kategorien, c.id); return b ? `<img class="sticker" src="${esc(b.img)}" alt="" loading="lazy">` : katZeichen(c); };
const katZeichen = (c) => { const e = Z.kategorien.namen?.[c.id]?.emoji || c.emoji || c.emojiAlt; /* Vorgabe: das Zeichen aus der alten App, frei änderbar */ return e ? `<span aria-hidden="true">${esc(e)}</span>` : ic(c.art === 'ohne' ? 'frage' : c.art === 'unbekannt' ? 'paket' : 'karte'); };

/* ---------- Meldungen ---------- */
let toastUhr = null;
function melde(text, knopf, tun) {
  const t = $('toast'); t.innerHTML = `<span>${esc(text)}</span>` + (knopf ? `<button data-a="toast-tun">${esc(knopf)}</button>` : '');   /* der Text kürzt sich mit „…“, der Knopf bleibt immer ganz im Bild */
  t.title = text;
  toastTun = tun && !tun.einzeln && knopf === L('Rückgängig', 'Undo') ? zurueckMit(tun) : tun || null;   /* einzeln: nimmt nur ein Rezept zurück, nicht den ganzen Stand */ clearTimeout(toastUhr); toastUhr = setTimeout(() => { t.innerHTML = ''; toastTun = null; }, knopf ? 7000 : 3500);
}
function zurueckMit(tun) {
  const zurueck = E.abgleich || E.regal ? Date.now() : null;   /* Abgleich: „Rückgängig“ setzt einen alten Stand zurück. Was inzwischen von einem anderen Gerät kam, muss darin wieder stehen, sonst gälte es als hier gelöscht. */
  return zurueck == null ? tun : () => { const r = tun(), nach = () => { if (Z.regal && RG.zuletzt >= zurueck - 5000) { Z.regal = { ...Z.regal, s: '' }; sichern(); }   /* inzwischen kam etwas vom gemeinsamen Buch: der alte Stand kennt es nicht, es gilt nicht als weggenommen */ if (ABG.ui?.nachtragen(zurueck)) { sichern(); zeichne(true); } }; if (r?.then) r.then(nach, nach); else nach(); return r; };
}
let toastTun = null;

/* ---------- Navigation (mit Zurück-Taste) ---------- */
function geh(ansicht, extra = {}, ersetzen = false) {
  diktatAus();
  if (ansicht === 'form' && s.ansicht !== 'form') s.formVon = s.ansicht;   /* woher das Formular kam: am breiten Schirm bleibt diese Liste links stehen */
  Object.assign(s, { ansicht, leisteAuf: false, rleiste: false, abschnitt: null, ...extra });   /* jede Ansicht beginnt mit eingeklappten Werkzeugen */
  if ((ansicht === 'baum' || ansicht === 'ordner') && s.baum) { s.baum.teilAuf = new Set(); s.baum.auf = new Set(); }   /* Klaus 26.11.: wer die Ordner öffnet, sieht beide Bäume zugeklappt */
  if (ansicht === 'form' && s.ausNotiz && s.form?.neu) { s.form.notiz = s.ausNotiz; s.ausNotiz = null; }   /* aus dem Notizbuch (Foto lesen, Vom Teller): die Notiz reist mit */
  if (ansicht === 'kochen') { $('toast').innerHTML = ''; toastTun = null; }   // nichts über den Knöpfen der Kochansicht
  const st = { ansicht, uid: s.uid };
  if (ersetzen) history.replaceState(st, ''); else history.pushState(st, '');
  zeichne(true); scrollTo(0, 0); if (ansicht === 'form') document.querySelector('.md-detail')?.scrollTo(0, 0);
}
let nachZurueck = null;   // was nach einem Schritt zurück noch geschehen soll (Vollbild → Bild-Blatt)
let nurZurueck = false;
addEventListener('popstate', (e) => { if (nurZurueck) { nurZurueck = false; return; }
  if (s.nurDies && !breit() && !e.state?.nur) { s.nurDies = false; zeichne(); return; }   /* die Zurück-Geste beendet zuerst „nur das Rezept“ */
  const st = e.state || { ansicht: 'start' }; Object.assign(s, { ansicht: st.ansicht, uid: st.uid || null, leisteAuf: false, form: null }); fensterZu(); zeichne(st.ansicht !== 'rezept' || !breit()); if (nachZurueck) { const f = nachZurueck; nachZurueck = null; f(); } });

const mik = (feld) => (SR.moeglich() ? `<button type="button" class="mik" data-a="diktat" data-feld="${feld}" aria-label="${L('Sprechen statt tippen', 'Speak instead of typing')}" aria-pressed="false">${ic('mikro')}</button>` : '');
/* ---------- Kopf ---------- */
const INST = installation(() => { if ($('kopf') && ausgabe) kopfZeichnen(); if (s.ansicht === 'werkstatt' && ausgabe) zeichne(); });
/* Klaus 24.11.: oben ein Knopf „Installieren“, weg nach der Installation; die Versionsnummer oben holt beim Tippen die neueste Fassung. */
const kopfInstall = () => (INST.zeigen() ? `<button class="rund" data-a="installieren" aria-label="${L('Als App installieren', 'Install as an app')}" title="${L('Als App installieren', 'Install as an app')}">${ic('laden')}</button>` : '');
const kopfFassung = () => `<button class="ver" data-a="aktualisieren" title="${L('Tippen: App aktualisieren', 'Tap: update the app')}" aria-label="${fuelle(L('Fassung {0} – tippen zum Aktualisieren', 'Version {0} – tap to update'), FASSUNG)}">${FASSUNG}</button>${UPD.text() ? `<button class="ver-fahne" data-a="update-laden" aria-label="${esc(L('Update laden und installieren', 'Download and install the update'))}">${esc(UPD.text())}</button>` : ''}`;
/* Update-Fähnchen nur in der Android-App (Kern update-fahne, Plugin DoUpdates, Klaus 01.12.2026). */
const UPD = updateFahne({ beiAenderung: () => kopfZeichnen(), melde: (t) => melde(t), L: L, fassung: FASSUNG });
/* Seite der Leiste am breiten Schirm: 'l' | 'r' | 'o' | 'u' (Klaus 22.12.2026: „nach unten, nach rechts oder nach oben hinlegen“). */
const RAIL_SEITEN = ['l', 'r', 'o', 'u'];
const railSeite = () => (RAIL_SEITEN.includes(E.railSeite) ? E.railSeite : 'l');
const railQuer = () => breit() && ['o', 'u'].includes(railSeite());   /* oben/unten: waagrechte Gestalt */
/* Der Klapp-Pfeil zeigt, wohin die Leiste geht: einklappen zum Rand hin, ausklappen vom Rand weg. Oben/unten klappt sie in der Höhe nicht, nur die Namen fallen weg. */
const railKlappZeichen = () => { const sz = railSeite(); if (sz === 'o' || sz === 'u') return ic(E.railZu ? 'rechts' : 'links'); const zumRand = sz === 'r' ? 'rechts' : 'links', weg = sz === 'r' ? 'links' : 'rechts'; return ic(E.railZu ? weg : zumRand); };
function kopfZeichnen() {
  const k = $('kopf');
  k.classList.toggle('zu', !!E.railZu);
  if (breit()) {
    const n = (zu, i, t) => `<button class="rail-n" data-a="geh" data-zu="${zu}" ${(zu === 'start' ? ['start', 'rezept', 'kochen'].includes(s.ansicht) : zu === 'kreativ' ? ['kreativ', 'zine'].includes(s.ansicht) : s.ansicht === zu) ? 'aria-current="page"' : ''} title="${t}">${ic(i)}<span class="t">${t}</span></button>`;
    k.innerHTML = `<div class="rail-oben"><img class="logo" src="${esc(seitenZeichen())}" alt="" width="42" height="42"><span class="name t">${esc(ausgabe.titel)}${kopfFassung()}</span>${kopfInstall()}<button class="rail-klapp" data-a="rail" aria-label="${E.railZu ? L('Leiste ausklappen', 'Expand bar') : L('Leiste einklappen', 'Collapse bar')}">${railKlappZeichen()}</button><button class="rail-griff" data-a="rail-seite" aria-haspopup="dialog" aria-label="${L('Leiste verschieben: ein Tipp wählt links, rechts, oben oder unten; lange drücken und ziehen legt sie dorthin', 'Move the bar: a tap chooses left, right, top or bottom; long-press and drag puts it there')}" title="${L('Leiste verschieben', 'Move the bar')}">${ic('pfeile')}</button></div>
     <div class="rail-mitte"><button class="knopf akz rail-neu" data-a="neu" aria-label="${L('Neues Rezept', 'New recipe')}">${ic('plus')}<span class="t">${L('Rezept', 'Recipe')}</span></button>${NB.kopfKnopf(true)}${mitZahl(n('start', 'buch', L('Rezepte', 'Recipes')), rezeptZahl())}${mitZahl(n('baum', 'ordner', L('Ordner', 'Folders')), ordnerZahl())}${n('plan', 'plan', L('Planer', 'Planner'))}${mitZahl(n('einkauf', 'einkauf', L('Einkauf', 'Shopping')), ekOffen())}${n('kreativ', 'zine', L('Kreativbuch', 'Creative book'))}${n('werkstatt', 'einst', L('Einstellungen', 'Settings'))}${druckNavi('rail')}${bibNavi('rail')}
     <button class="rail-n" data-a="farbe" title="${L('Farbe', 'Colour')}"><span class="farbknopf"></span><span class="t">${L('Farbe', 'Colour')}</span></button></div>${E.railZu || railQuer() ? '' : `<div class="rail-breite" role="separator" aria-orientation="vertical" tabindex="0" aria-valuemin="${RAIL_MIN}" aria-valuemax="${railMax()}" aria-valuenow="${railBreite()}" aria-label="${L('Breite der Leiste: ziehen; Doppeltipp setzt sie zurück', 'Width of the bar: drag; double-tap resets it')}" title="${L('Breite ziehen · Doppeltipp: Standard', 'Drag the width · double-tap: default')}"></div>`}`;
    railQuerLage();
    return;
  }
  /* Klaus 23.11.: am schmalen Schirm bleiben oben Suche, Farbpalette und das Plus; Schrift, Hell/Dunkel, Sichern und die Einstellungen
     stehen in der fliegenden Leiste. Kein Pfeil mehr, nichts zum Aufklappen. */
  k.innerHTML = `<img class="logo" src="${esc(seitenZeichen())}" alt="" width="42" height="42"><span class="name">${esc(ausgabe.titel)}${kopfFassung()}</span>${kopfInstall()}<button class="rund" data-a="zur-suche" aria-label="${L('Suchen', 'Search')}" title="${L('Suchen', 'Search')}">${ic('suche')}</button><button class="farbknopf" data-a="farbe" aria-label="${L('Farbpalette', 'Colour palette')}" title="${L('Farbe', 'Colour')}"></button>${NB.kopfKnopf()}<button class="rund akz" data-a="neu" aria-label="${L('Neues Rezept', 'New recipe')}" title="${L('Neues Rezept', 'New recipe')}">${ic('plus')}</button>`;
}

/* ---------- Start ---------- */
/** Bildausschnitt (r.imgCrop wie in der alten App: x, y in Prozent, scale) als Stil. */
const zahl = (v, sonst) => (Number.isFinite(+v) && v !== '' && v != null ? +v : sonst);   // 0 ist ein gültiger Wert (Lage oben/links)
const ausschnitt = (r) => { const c = r.imgCrop; if (!c || (c.x === 50 && c.y === 50 && (c.scale || 1) === 1)) return ''; const x = zahl(c.x, 50), y = zahl(c.y, 50), z = Math.min(3, Math.max(1, zahl(c.scale, 1))); return `style="object-position:${x}% ${y}%;${z > 1 ? `transform:scale(${z});transform-origin:${x}% ${y}%` : ''}"`; };
const bildOder = (r, gr = '', vorn = false) => (r.img ? `<img src="${esc(r.img)}" alt="" ${vorn ? 'fetchpriority="high"' : 'loading="lazy"'} ${ausschnitt(r)} ${gr}>` : ic('karte'));   /* vorn: das große Bild oben ist das größte Element beim Öffnen, es lädt sofort (Lighthouse 26.11.: lazy kostete 7,6 s bis zum Bild) */
/* Klaus 23.11.: ein Kochbuch ist ein Bilderbuch. Unter dem Bild steht nur der Name; die Kategorie wird nicht auf jeder Karte wiederholt
   (sie steht in der Leiste und über dem Abschnitt), nur in gemischten Trefferlisten (mitKat). */
const karte = (r0, c, mitKat = false, r = zeig(r0)) => { const unter = [r.prepTime ? ic('uhr') + esc(minText(r.prepTime)) : '', mitKat && c ? esc(katName(c)) : ''].filter(Boolean).join(' · '); return `<button class="karte" data-a="rezept" data-uid="${esc(r.uid)}"><span class="bild">${bildOder(r)}</span><span class="text"><strong>${esc(r.name)}${merkZeichen(r0)}</strong>${unter ? `<small>${unter}</small>` : ''}</span></button>`; };

function startHtml() {
  const heute = new Date().toLocaleDateString(geb(), { weekday: 'long', day: 'numeric', month: 'long' });
  let h = `<p class="gruss">${esc(ausgabe.begruessung?.[spr()] || L('Was kochen wir heute?', 'What are we cooking today?'))}<small class="datum">${esc(heute)}</small></p>
   <form class="suche" data-form="suche" role="search">${ic('suche')}<input id="suchfeld" name="q" value="${esc(s.frage)}" placeholder="${L('Rezept, Zutat oder Kategorie …', 'Recipe, ingredient or category …')}" aria-label="${L('Suchen', 'Search')}" autocomplete="off" enterkeyhint="search">${mik('#suchfeld')}<button type="button" class="sinn" data-a="sinn" aria-pressed="${!!E.sinn}" aria-label="${L('Sinn-Suche: auch nach Bedeutung suchen', 'Meaning search: also search by meaning')}" title="${L('Sinn-Suche', 'Meaning search')}">${ic('funken')}</button><button type="button" id="suche-x" data-a="suche-leer" aria-label="${L('Eingabe löschen', 'Clear input')}" ${s.frage ? '' : 'hidden'}>${ic('x')}</button></form>`;
  return h + `<div id="start-rest">${startRest()}</div>`;
}
/* Statuszeile und Bedeutungstreffer unter den Worttreffern; mit Worttreffern heißt die Überschrift „Passt auch nach Bedeutung“. */
function sinnTeil(tr, katVon = new Map(alleKategorien(Z.rezepte, Z.kategorien).map((c) => [c.id, c]))) {
  const k = (r) => karte(r, katVon.get(katVonRezept(r)), true);
  const st = sinnTreffer(tr), passt = E.sinn && !st.length && istPasstFrage(s.frage) ? `<p class="sinn-hinweis" id="sinn-passt">${ic('funken')}${esc(L('Ob etwas wirklich dazu passt, kann „KI prüft“ beurteilen – die Suche nach Bedeutung findet nur Ähnliches.', 'Whether something really goes with it can be judged by “AI check” – the meaning search only finds similar things.'))}</p>` : '';   /* „passt zu …“: der Hinweis steht schon, während gesucht wird (Klaus 26.12.2026) */
  return (E.sinn ? `<p class="sinn-status" id="sinn-status" role="status">${semStatusHtml()}</p>` : '') + passt + ZU.sinnBlock(st, k, sinnWeniger(tr), tr.length ? L('Passt auch nach Bedeutung', 'Also fits by meaning') : '');
}
function startRest() {
  const alle = Z.rezepte.filter(istInhalt), kats = alleKategorien(Z.rezepte, Z.kategorien).filter((c) => anzahl(Z.rezepte, c.id) > 0);
  const katVon = new Map(kats.map((c) => [c.id, c])), ordner = ordUebersicht(Z.rezepte, Z.ordner).filter((o) => o.anzahl > 0);
  if (s.kat.startsWith('ordner:') && !ordner.some((o) => 'ordner:' + o.id === s.kat)) s.kat = 'alle';   /* der Ordner ist leer oder weg */
  let h = ersteHtml();
  if (!alle.length) return h + leerHtml();
  if (s.frage.trim()) {
    const tr = wortFolge(finde(s.frage));
    const sinn = sinnTreffer(tr);
    return `<div class="ueber"><h2>${L('Treffer', 'Results')}</h2><small>${fuelle(L('{0} von {1}', '{0} of {1}'), tr.length, alle.length)}</small></div>` + (tr.length ? `<div class="gitter" id="wort-treffer">${tr.map((r) => karte(r, katVon.get(katVonRezept(r)), true)).join('')}</div>` : sinn.length ? '' : `<div class="leer"><p>${fuelle(L('Nichts gefunden für „{0}“.', 'Nothing found for “{0}”.'), esc(s.frage))}</p></div>`)
      + `<div id="sinn-teil">${sinnTeil(tr, katVon)}</div>`;
  }
  const erstesBild = (id) => katBild(Z.rezepte, Z.kategorien, id);
  h += `<div class="fotokat" role="group" aria-label="${L('Kategorien', 'Categories')}">` + [{ id: 'alle' }, ...kats].map((c) => {
    const b = erstesBild(c.id), n = c.id === 'alle' ? alle.length : anzahl(Z.rezepte, c.id);
    return `<button data-a="kat" data-kat="${esc(c.id)}" aria-pressed="${s.kat === c.id}"><span class="bild">${b ? `<img src="${esc(b.img)}" alt="" loading="lazy">` : (c.id === 'alle' ? ic('buch') : katZeichen(c))}</span><span>${esc(c.id === 'alle' ? L('Alle', 'All') : katName(c))} <small>${n}</small>${c.id !== 'alle' && s.kat === c.id ? `<i class="kat-stift" title="${L('Noch einmal tippen: umbenennen oder alle verschieben', 'Tap again: rename or move all')}">${ic('stift')}</i>` : ''}</span></button>`;
  }).join('') + ordner.map((o) => `<button class="ord" data-a="kat" data-kat="ordner:${esc(o.id)}" aria-pressed="${s.kat === 'ordner:' + o.id}" title="${L('Event-Ordner', 'Event folder')}"><span class="bild">${o.bild ? `<img src="${esc(o.bild)}" alt="" loading="lazy">` : ''}<i class="ord-marke">${o.ico ? esc(o.ico) : ic('ordner')}</i></span><span>${esc(ordTitel(o))} <small>${o.anzahl}</small></span></button>`).join('') + `</div>`;
  if (s.kat === 'alle') {
    const trink = new Set(['drk', 'smooth', 'mock', 'afckt', 'limo', 'tee', 'ckt', 'bowle', 'sirup']);
    const z = rezept(E.zuletzt) || alle.find((r) => r.img && !trink.has(r.cat)) || alle.find((r) => r.img) || alle[0];
    h += `${E.zuletzt && rezept(E.zuletzt) ? `<div class="ueber held-ueber"><h2>${L('Weiterkochen', 'Continue cooking')}</h2></div>` : ''}
     <button class="held" data-a="rezept" data-uid="${esc(z.uid)}">${bildOder(z, '', true)}<span class="verlauf"><strong>${esc(z.name)}</strong><span class="meta">${z.prepTime ? `<span>${ic('uhr')}${esc(minText(z.prepTime))}</span>` : ''}<span>${ic('leute')}${portionenText(z.servings)}</span></span></span></button>`;
    /* Ein Raster, keine Überschrift je Kategorie: die Kategorien stehen als Fotos darüber, und eine Zeile je Gruppe wäre bei wenigen Rezepten mehr Rahmen als Inhalt. In der Reihenfolge der Kategorien. */
    h += `<div class="gitter alle">${kats.flatMap((c) => alle.filter((r) => katVonRezept(r) === c.id)).map((r) => karte(r)).join('')}</div>`;
  } else if (s.kat.startsWith('ordner:')) {
    const o = ordner.find((x) => 'ordner:' + x.id === s.kat), rz = imOrdner(Z.rezepte, Z.ordner, o.id);
    h += `<div class="gitter eins" data-ordner="${esc(o.id)}">${rz.map((r) => karte(r)).join('')}</div>`;   /* der gewählte Ordner steht schon in der Leiste; keine zweite Überschrift */
  } else {
    const c = katVon.get(s.kat), rz = alle.filter((r) => katVonRezept(r) === s.kat);
    h += `<div class="gitter eins">${rz.map((r) => karte(r, c)).join('')}</div>`;   /* die gewählte Kategorie steht schon in der Leiste */
  }
  return h;
}
/* Klaus 26.11.: ein neuer Event-Ordner steht immer oben – er ist der, mit dem man gerade arbeitet; man muss nicht nach unten rollen. */
function ordNeu(n) { const a = ordAnlegen(Z.ordner, n); Z.ordner = a.neu ? ordUmsortieren(a.ordner, a.id, Z.ordner[0]?.id ?? null) : a.ordner; return a; }
const ordTitel = (o) => ordnerName(o) || L('Event-Ordner', 'Event folder');
function leerHtml() {
  return `<div class="leer einladung"><img class="leer-bild" src="../icons/ausgeloest-48fb59f123.jpg?v=1" alt="" width="640" height="427"><div class="leer-text"><h2>${L('Noch keine Rezepte', 'No recipes yet')}</h2>
   <div class="reihe"><button class="knopf akz" data-a="neu">${ic('plus')}${L('Rezept', 'Recipe')}</button><button class="knopf" data-a="beispiel" title="${esc(beispielText())}">${ic('paket')}${L('Beispielbuch', 'Example book')}</button></div></div></div>`;
}
let katalog = null;
const beispielText = () => { const p = katalog?.pakete?.find((x) => x.id === ausgabe.beispiele[0]); return p ? fuelle(L('{0} Rezepte, {1} MB', '{0} recipes, {1} MB'), p.anzahl, (p.bytes / 1e6).toFixed(0)) : L('aus dem Netz', 'from the net'); };

/* ---------- Erste Schritte und „Rezepte holen“ (Klaus 07.12.2026, Schritt 3.3): „Wenn die App installiert wurde, egal wie, soll oben erst
   einmal eine Leiste entstehen. Wie möchtest du Rezepte haben? … vorgekaut mit Button … Wenn man keine Rezepte haben will, dann kann man das
   auch wegklicken … aus den Einstellungen … für Spätentschlossene.“
   E.erste: leer = noch offen (die Leiste steht, solange es keine eigenen Rezepte gibt) · 'weg' = weggeklickt · 'fertig' = eine Wahl getroffen ·
   'zeigen' = aus den Einstellungen zurückgeholt (steht dann auch neben eigenen Rezepten). */
const hatEigene = () => Z.rezepte.some((r) => istInhalt(r) && !r.beispiel);
const ersteZeigen = () => E.erste === 'zeigen' || (!E.erste && !hatEigene());
function ersteHtml() {
  if (!ersteZeigen() || s.frage.trim()) return '';
  const b = Z.rezepte.filter((r) => istInhalt(r) && r.beispiel).length, k = (a, i, t, u, mehr = '') => `<button class="erste-k" data-a="${a}" ${mehr}>${i}<span><strong>${t}</strong>${u ? `<small>${u}</small>` : ''}</span></button>`;
  const geschenk = (katalog?.pakete || []).find((p) => p.id === ausgabe.beispiele[0]);
  return `<section class="erste" id="erste" aria-label="${L('Erste Schritte', 'First steps')}"><div class="erste-kopf"><h2>${L('Erste Schritte', 'First steps')}<small>${L('Wie möchtest du Rezepte haben?', 'How would you like to get recipes?')}</small></h2><button class="rund" data-a="erste-weg" aria-label="${L('Ausblenden', 'Hide')}" title="${L('Ausblenden – zurückholen unter Einstellungen → Rezepte holen', 'Hide – bring back under Settings → Get recipes')}">${ic('x')}</button></div><div class="erste-reihe">`
    + (b ? k('erste-behalten', '🎁', L('Geschenk behalten', 'Keep the gift'), fuelle(L('{0} Rezepte werden deine', '{0} recipes become yours'), b))
      : k('erste-paket', '🎁', L('Geschenkbuch', 'Gift book'), geschenk ? fuelle(L('{0} Rezepte, {1} MB', '{0} recipes, {1} MB'), geschenk.anzahl, (geschenk.bytes / 1e6).toFixed(0)) : L('aus dem Netz', 'from the net'), `data-paket="${esc(ausgabe.beispiele[0])}"`))
    + k('pakete', ic('paket'), L('Mehr Rezepte holen', 'Get more recipes'), L('Pakete zum Laden', 'Packages to load'))
    + k('erste-einlesen', ic('datei'), L('Sicherung einlesen', 'Read in a backup'), L('von einem anderen Gerät', 'from another device'))
    + (tresorMoeglich() ? k('erste-tresor', ic('tresor'), L('Aus dem Tresor holen', 'Restore from vault'), L('Tresor-Ordner wählen', 'Choose vault folder'), `title="${L('Tresor-Ordner wählen und die neueste Sicherung einlesen', 'Choose the vault folder and read in the newest backup')}"`) : '')
    + (b ? k('erste-leer', ic('stift'), L('Leer anfangen', 'Start empty'), L('Beispiele entfernen', 'Remove the examples')) : k('neu', ic('plus'), L('Selbst anfangen', 'Start yourself'), L('erstes Rezept', 'first recipe')))
    + `</div></section>`;
}
/* Der Katalog: in der APK und unter Windows zuerst von der öffentlichen Adresse (so kommen neue Pakete ohne neue App an), sonst der im Paket. */
const katalogBasen = () => { const w = ausgabe.teilen?.webAdresse; let fern = ''; try { fern = imPaket() && w ? new URL('../beispiele/', w).href : ''; } catch { fern = ''; } return [...new Set([fern, '../beispiele/'].filter(Boolean))]; };
async function katalogHolen() {
  for (const b of katalogBasen()) { try { const a = await fetch(b + 'KATALOG.json', { cache: 'no-cache' }); if (a.ok) { const k = await a.json(); if (Array.isArray(k?.pakete)) return { ...k, basis: b }; } } catch { /* die nächste Quelle */ } }
  return null;
}
const paketeFuerMich = () => (katalog?.pakete || []).filter((p) => (ausgabe.beispiele.includes(p.id) || p.fuer?.includes(ausgabe.name)) && (!p.alkohol || ausgabe.alkoholErlaubt) && (p.art === 'rezepte' || p.art === 'foodzine'));
async function paketeFenster() {
  fenster(`<h2 class="imp-kopf">${ic('paket')}<span>🎁 ${L('Rezepte holen', 'Get recipes')}</span></h2><p class="ftext" id="pakete-liste">${L('Pakete werden gesucht …', 'Looking for packages …')}</p>`);
  if (!katalog) katalog = await katalogHolen();
  const ort = $('pakete-liste'); if (!ort) return;
  const ps = paketeFuerMich();
  ort.outerHTML = ps.length ? `<div class="liste" id="pakete-liste">${ps.map((p) => `<button class="zeile" data-a="paket-laden" data-paket="${esc(p.id)}" title="${L('Wird erst beim Antippen geladen', 'Loads only when tapped')}">${ic(p.art === 'foodzine' ? 'zine' : 'paket')}<span>${esc(p.titel)}<small>${esc(p.art === 'foodzine' ? fuelle(L('{0} Sätze, {1} MB', '{0} sets, {1} MB'), p.anzahl, (p.bytes / 1e6).toFixed(0)) : fuelle(L('{0} Rezepte, {1} MB', '{0} recipes, {1} MB'), p.anzahl, (p.bytes / 1e6).toFixed(0)))}</small></span>${ic('laden', 'pf')}</button>`).join('')}</div>`
    : `<p class="ftext" id="pakete-liste">${katalog ? L('Zurzeit gibt es kein Paket für dieses Buch.', 'There is no package for this book at the moment.') : L('Die Paketliste ließ sich nicht laden. Bist du online?', 'The package list could not be loaded. Are you online?')}</p>`;
}
async function paketLaden(id) {
  if (!katalog) katalog = await katalogHolen();
  const p = katalog?.pakete?.find((x) => x.id === id); if (!p) { melde(L('Paket nicht erreichbar', 'Package not reachable')); return; }
  fensterZu();
  if (p.art === 'foodzine') return A['zine-beispiele']();
  try {
    const roh = await W.mit(fuelle(L('„{0}“ wird geladen …', 'Loading “{0}” …'), p.titel), async (w) => { const ant = await fetch((katalog.basis || '../beispiele/') + p.datei); if (!ant.ok) throw new Error(String(ant.status)); return bytesMitAnteil(ant, (a) => w.anteil(a)); });
    const sum = [...new Uint8Array(await crypto.subtle.digest('SHA-256', roh))].map((b) => b.toString(16).padStart(2, '0')).join('');
    if (sum !== p.sha256) { melde(L('Paket beschädigt, nicht eingelesen', 'Package damaged, not imported')); return; }
    einfuegen(lies(new TextDecoder().decode(roh)), true);
  } catch { melde(L('Paket nicht geladen. Netz?', 'Package not loaded. Network?')); }
}

/* ---------- Sinn-Suche: Modul 03 und 04 der bisherigen App, erst beim Einschalten geladen ---------- */
const sem = { kos: null, ids: [], weniger: [], fuer: '', status: '', uhr: null, laeuft: false, korpus: null, sig: '', erneut: false, laden: null, nochmal: 0, teil: '', ohneOrdner: false, geheilt: false };
/* Hängt das Laden (Klaus 22.12.2026: Handy kurz zu, danach tot bis zum Neustart), endet es über den Wächter (SEM_FRIST ohne Fortschritt) oder bei der
   Rückkehr in den Vordergrund, wenn seitdem nichts mehr kam. Dann wird Modul 03 frisch geladen, einmal von selbst neu versucht, sonst steht in der
   Statuszeile „Erneut versuchen“. globalThis.__semFrist: kürzere Frist nur für Proben. */
const SEM_FRIST = 90000;
const semFrist = () => +globalThis.__semFrist || SEM_FRIST;
/* Treffer der Sinn-Suche zur jetzigen Frage, ohne die, die schon nach Wort gefunden sind. */
/* Klaus 25.12.2026 (ersetzt die Regel vom 24.11. „nach Bedeutung nur, wenn die Wortsuche nichts findet“): ein ungefährer Worttreffer verhinderte sonst
   die Bedeutungssuche ganz. Jetzt stehen die Worttreffer sofort da, die Bedeutungstreffer kommen darunter dazu – ohne die, die schon nach Wort dastehen. */
function sinnTreffer(wort = finde(s.frage), welche = sem.ids) { const da = new Set(wort.map((r) => r.uid)); return E.sinn && sem.fuer === s.frage.trim().toLowerCase() ? welche.filter((u) => !da.has(u)).map(rezept).filter((r) => r && istInhalt(r)) : []; }
/* Die übrigen in Rangfolge, eingeklappt unter „Weniger passend“ (Hauptsitzung 22.12.2026: nichts verschwindet still). */
const sinnWeniger = (wort = finde(s.frage)) => sinnTreffer(wort, sem.weniger);
/* „Nach Passung“ (Klaus 26.12.2026): Sinn-Suche an und Index gelesen → Worttreffer nach Kosinus; sonst die eigene Reihenfolge. Ausnahme vom
   „nichts springt“ aus R7: umsortiert wird nur innerhalb der Worttreffer, dieselben Elemente, die Scrollposition bleibt. */
const wortFolge = (tr) => (E.sinn && sem.korpus?.length && sem.kos && sem.fuer === s.frage.trim().toLowerCase() ? nachPassung(tr, sem.kos) : tr);
function wortUmsortieren() {
  const g = $('wort-treffer'); if (!g) return;
  const y = scrollY, el = new Map([...g.children].map((e) => [e.dataset.uid, e]));
  for (const r of wortFolge(finde(s.frage))) { const e = el.get(String(r.uid)); if (e) g.appendChild(e); }
  if (scrollY !== y) scrollTo(0, y);
}
const semStatusHtml = () => esc(sem.status) + (sem.erneut ? ` <button class="knopf klein" data-a="sinn-erneut">${esc(L('Erneut versuchen', 'Try again'))}</button>` : '');
const semStatus = (t, erneut = false) => { sem.status = t; sem.erneut = erneut; const el = $('sinn-status'); if (el) el.innerHTML = semStatusHtml(); };
/* Ladebalken (Klaus 23.11.): das Sprachmodell (beim ersten Mal rund 120 MB) und das Einlesen der Rezepte zeigen ihren Stand. */
const W = wartenEinrichten(document);
/* Lesen, Selbstheilung, Lesen beim Start (R8, CLAUDE.md): neu/sinn-lesen.mjs, erst geladen, wenn die Sinn-Suche gebraucht wird. */
let semMod = null;
const semUi = () => (semMod ||= import('./sinn-lesen.mjs').then((m) => m.sinnLesen({ L, sem, W, SR, melde, semStatus, an: () => !!E.sinn, rezepte: () => Z.rezepte.filter(istInhalt),
  katNamen: () => new Map(alleKategorien(Z.rezepte, Z.kategorien).map((c) => [c.id, katName(c)])), katVon: katVonRezept, frist: semFrist, erneut: () => A['sinn-erneut'](), frischNachFehler: semFrischNachFehler, vektorDb: 'KuechenKern-vektoren-' + ausgabe.name, frage: (t, x, j) => frageP(t, `<p>${esc(x)}</p>`, j) })).catch((f) => { semMod = null; throw f; }));
const semBereit = (o) => semUi().then((u) => u.bereit(o));
function semVorbereiten() { semUi().then((u) => u.vorbereiten()).catch(() => melde(L('Die Sinn-Suche ließ sich nicht laden.', 'The meaning search could not be loaded.'))); }
const semBeimStart = () => semUi().then((u) => u.beimStart()).catch(() => {});
function semPlanen() { clearTimeout(sem.uhr); if (!E.sinn) return; const f = s.frage.trim().toLowerCase(); if (!f) { sem.ids = []; sem.weniger = []; sem.fuer = ''; return; }
  if (finde(s.frage).length && !sem.korpus?.length) { sem.ids = []; sem.weniger = []; sem.fuer = ''; semStatus(''); return; }   /* Worttreffer und kein Modell geladen: nichts laden, nichts melden */
  sem.uhr = setTimeout(() => semLauf(f), 350); }
async function semLauf(f) {
  const f0 = f;
  if (!E.sinn) return; if (sem.laeuft) { sem.uhr = setTimeout(() => semLauf(f), 300); return; }
  if (finde(s.frage).length && !sem.korpus?.length) return;   /* inzwischen Worttreffer, und das Modell ist nicht da: kein Download */
  sem.laeuft = true; const da = !!sem.korpus?.length;   /* ein leerer Index gilt nie als geladen (Klaus 26.12.: „sucht nach Bedeutung …“ blieb stehen) */
  denkt('#suchfeld', da ? L('Modell sucht …', 'Model is searching …') : L('Modell lädt …', 'Model is loading …')); semStatus(da ? L('sucht nach Bedeutung …', 'searching by meaning …') : L('Sinn-Suche wird vorbereitet (beim ersten Mal lädt das Sprachmodell) …', 'Preparing meaning search (the language model loads the first time) …'));
  try {
    const c = await semBereit({ suche: true }); if (s.frage.trim().toLowerCase() !== f) return;   // es wurde schon weitergetippt
    sem.nochmal = 0; sem.erneut = false;
    const wort = finde(s.frage);
    const st = await semMitFrist(sucheBedeutungStufen(window.SbkimMatch, f, c, { ohne: wort.map((r) => r.uid) })); sem.ids = st.oben; sem.weniger = st.weniger; sem.kos = st.kos; sem.fuer = f; if (s.frage.trim().toLowerCase() !== f) return;
    const nWort = finde(s.frage).length, dazu = sinnTreffer().length, rest = sinnWeniger().length;
    sem.status = (nWort ? fuelle(L('{0} nach Wort', '{0} by word'), nWort) + ' · ' + (dazu ? fuelle(L('{0} nach Bedeutung', '{0} by meaning'), dazu) : L('nach Bedeutung nichts dazu', 'nothing more by meaning'))
      : dazu ? fuelle(L('Nach Wort nichts gefunden · {0} nach Bedeutung', 'Nothing found by word · {0} by meaning'), dazu) : L('Auch nach Bedeutung nichts gefunden', 'Nothing found by meaning either'))
      + (rest ? ' · ' + fuelle(L('{0} weniger passend', '{0} less fitting'), rest) : '') + (sem.teil ? ' · ' + sem.teil : ''); sem.erneut = !!sem.teil;
    /* Mit Worttreffern wird NUR der Teil darunter neu gezeichnet: die Worttreffer bleiben dieselben Elemente an derselben Stelle, die Liste springt nicht. */
    if (s.ansicht === 'start' && nWort && $('sinn-teil')) { wortUmsortieren(); $('sinn-teil').innerHTML = sinnTeil(finde(s.frage)); }
    else if (s.ansicht === 'start' && $('start-rest')) $('start-rest').innerHTML = startRest();
  } catch (f) { console.warn('Sinn-Suche:', f?.message || f); await semFrischNachFehler(f);
    if (f?.art && sem.nochmal < 1 && s.frage.trim().toLowerCase() === f0) { sem.nochmal++; setTimeout(() => semLauf(f0), 0); return; }   /* nach dem finally, das sem.laeuft freigibt */   /* unterbrochen oder hängend: einmal von selbst neu */
    semStatus(f?.lesen || f?.frist ? f.message : f?.art ? L('Das Laden des Sprachmodells wurde unterbrochen.', 'Loading the language model was interrupted.') : L('Die Sinn-Suche ist gerade nicht verfügbar. Die Wortsuche läuft weiter.', 'Meaning search is not available right now. Word search keeps working.'), true);
 } finally { sem.laeuft = false; denkt('#suchfeld', ''); }
}
/* Nach einem Fehler oder Abbruch Modul 03 frisch laden: die alte Ladung bliebe sonst offen, und jeder neue Versuch wartete auf sie. */
/* Jede Suche endet mit einem Ergebnis oder einer Meldung (Klaus 26.12.2026: „sucht nach Bedeutung …“ blieb stehen): nach SEM_SUCHFRIST ohne Antwort
   eine Meldung mit „Erneut versuchen“. globalThis.__semSuchFrist: kürzer nur für Proben. */
const SEM_SUCHFRIST = 30000;
function semMitFrist(zusage) {   /* in Wachzeit: ein Standby löst sie nicht aus. Sie gilt nur für die Suche selbst (Frage einbetten, vergleichen), nie für das Lesen davor. */
  return mitWachfrist(zusage, +globalThis.__semSuchFrist || SEM_SUCHFRIST, { fehler: () => Object.assign(new Error(L('Die Suche nach Bedeutung kam nicht zum Ende. Die Wortsuche läuft weiter.', 'The meaning search did not finish. Word search keeps working.')), { frist: true }) });
}
async function semFrischNachFehler() { sem.korpus = null; sem.sig = ''; try { await semFrisch('../sbkim/'); } catch (e) { console.warn('Sinn-Suche neu laden:', e?.message || e); } }
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !sem.laden) return;
  const zurueck = Date.now(), l = sem.laden;
  setTimeout(() => { if (sem.laden === l && l.zuletzt() < zurueck) l.abbrechen('unterbrochen'); }, 4000);   /* nach der Rückkehr 4 s lang kein Fortschritt: es hängt */
});

/* ---------- Rezept ---------- */
/* Einheiten: '' = wie notiert, sonst 'metrisch' oder 'us' (Kern modell/einheiten.mjs). Umgerechnet wird nur die Anzeige. */
const inEinheit = (r) => (r && (E.einheiten === 'us' || E.einheiten === 'metrisch') ? rezeptIn(r, E.einheiten, { sprache: spr() }) : r);
const einhName = () => ({ us: 'US', metrisch: L('metrisch', 'metric') }[E.einheiten] || L('wie notiert', 'as written'));
/* Bewertung am Rezept: fünf Sterne zum Antippen; derselbe Stern noch einmal nimmt die Bewertung zurück. */
function sterneHtml(r) {
  const n = Math.round(Number(r.rating?.stars) || 0);
  return `<span class="sterne" role="group" aria-label="${fuelle(L('Bewertung: {0} von 5', 'Rating: {0} of 5'), n)}">${[1, 2, 3, 4, 5].map((i) => `<button data-a="stern" data-n="${i}" class="${i <= n ? 'an' : ''}" aria-pressed="${i === n}" aria-label="${i === 1 ? L('1 Stern', '1 star') : fuelle(L('{0} Sterne', '{0} stars'), i)}">${ic('stern')}</button>`).join('')}</span>`;
}
/* Das Zeichen dieser Seite (index.html: das neue, muttis.html: ihr eigenes) – aus dem <link rel=icon> der Seite, nicht fest verdrahtet. */
const seitenZeichen = () => document.querySelector('link[data-logo]')?.getAttribute('href') || document.querySelector('link[rel=icon]')?.getAttribute('href') || '../icons/rezeptbuch-neu-192.png?v=1';   /* das Logo im Kopf: 128 px WebP für 42 px (Klaus 08.12.: zu klein; PageSpeed 26.11.: kein 48-KB-PNG dafür) */
function rezeptHtml() {
  const roh = rezept(s.uid), r = inEinheit(zeig(roh)); if (!r) return `<div class="leer"><p>${L('Dieses Rezept gibt es nicht mehr.', 'This recipe no longer exists.')}</p><button class="knopf" data-a="geh" data-zu="start">${L('Zur Startseite', 'To the start page')}</button></div>`;
  const c = alleKategorien(Z.rezepte, Z.kategorien).find((x) => x.id === katVonRezept(r));
  const n = s.portion[r.uid] || r.servings, f = n / r.servings;
  /* Liegt eine Fassung in der Sprache der Oberfläche am Rezept, steht sie da; ein kleiner Umschalter in der Meta-Zeile zeigt das Original. */
  const fass = Object.keys(roh.translations || {}).filter((c) => sprKennt(c) && hatUebersetzung(roh, c)), jetzt = uebGezeigt(roh);
  const fChip = (c, an, txt, tipp) => `<button class="chip ueb-um" data-a="lese" data-s="${c}" aria-pressed="${an}" aria-label="${esc(tipp)}" title="${esc(tipp)}" lang="${c === 'orig' ? '' : c}">${txt}</button>`;
  const uebUm = fass.length ? `<span class="ueb-fass" role="group" aria-label="${esc(L('Fassungen', 'Versions'))}">${ic('welt')}${fChip('orig', !jetzt, esc(SPRACH_CODES.includes(roh.sprache) ? roh.sprache.toUpperCase() : L('Original', 'Original')), L('Original zeigen', 'Show the original'))}${fass.map((c) => fChip(c, jetzt === c, c.toUpperCase(), fuelle(L('Fassung {0} zeigen', 'Show the {0} version'), sprachName(c)))).join('')}</span>` : '';
  const wk = (akt, i, t, kl = '') => `<button class="chip ${kl}" data-a="${akt}" aria-label="${esc(t)}" title="${esc(t)}">${ic(i)}<span class="wk-t">${esc(t)}</span></button>`;   /* am Handy nur das Symbol (Klaus 23.11.: „kein Button-Kino“), am Monitor neben dem Bild mit Wort */
  const winkel = (d) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  return `<div class="rezept-held" data-a="held" role="button" tabindex="0" aria-label="${r.img ? L('Bild groß ansehen', 'View picture large') : L('Bild einfügen', 'Add picture')}">${r.img ? `<img src="${esc(r.img)}" alt="${esc(r.name)}" ${ausschnitt(r)}>` : ic('karte')}${blaetterPfeile()}
    ${vollKnopf()}<div class="verlauf"><div class="tzeile">${s.rleiste ? `<div class="rwerk" role="toolbar">${wk('einordnen', 'ordner', L('Einordnen: Kategorie und Event-Ordner', 'Organise: category and event folder'))}${wk('bild-blatt', 'bild', L('Bild', 'Picture'))}${wk('uebersetzen', 'welt', L('Übersetzen', 'Translate'))}${E.regal && rgZeigt(roh) ? wk('rg-rezept', 'bibliothek', L('In die gemeinsame Bibliothek', 'Into the shared library')) : ''}${wk('rmenue', 'mehr', L('Mehr: Drucken, Teilen, Nährwerte …', 'More: print, share, nutrition …'))}${wk('bearbeiten', 'stift', L('Bearbeiten', 'Edit'))}${wk('loeschen', 'muell', L('Rezept löschen', 'Delete recipe'), 'rot')}</div>` : ''}<button class="wk-pf zur" data-a="zurueck" aria-label="${L('Zurück', 'Back')}">${winkel('M15 5l-7 7 7 7')}</button><h1>${esc(r.name)}</h1><button class="wk-pf" data-a="rleiste" aria-expanded="${s.rleiste}" aria-label="${L('Werkzeuge für Rezept und Bild', 'Tools for recipe and picture')}">${winkel(s.rleiste ? 'M5 9l7 7 7-7' : 'M5 15l7-7 7 7')}</button></div><div class="meta">${r.prepTime ? `<span class="rz-zeit">${ic('uhr')}${esc(r.zeiten ? zeitenText(r) : minText(r.prepTime))}</span>` : ''}<span>${ic('karte')}${esc(c ? katName(c) : '')}</span>${ordnerVonRezept(r, Z.ordner) ? `<span class="im-ordner">${ic('ordner')}${esc(ordTitel(findeOrdner(Z.ordner, r.folder)))}</span>` : ''}${sterneHtml(roh)}${uebUm}</div></div></div>
   <div class="bogen"><div class="zweispalt"><div>
    <div class="rz-aktion">${r.steps.length ? `<button class="sym akz" data-a="kochen">${ic('koch')}<small>${L('Kochen', 'Cook')}</small></button>` : ''}<button class="sym" data-a="auf-liste">${ic('einkauf')}<small>${L('Einkaufen', 'Shop')}</small></button><button class="sym" data-a="planen" aria-label="${L('In den Wochenplan', 'Into the week plan')}">${ic('plan')}<small>${L('Planen', 'Plan')}</small></button><button class="sym rechner" data-a="kosten" aria-label="Quanto costa?" title="Quanto costa?">${ic('rechner')}</button>
    <div class="portion kompakt" role="group" aria-label="${L('Portionen', 'Servings')}"><span class="st"><button data-a="portion" data-d="-1" aria-label="${L('Weniger', 'Fewer')}">${ic('minus')}</button><span class="pz" aria-hidden="true">${ic('leute')}</span><button data-a="portion" data-d="1" aria-label="${L('Mehr', 'More')}">${ic('plus')}</button></span><small><b id="portionen">${n}</b> ${L('Pers.', 'ppl')}</small></div>${uhrKnopf('rezept')}</div>${merkLeiste(roh)}${roh.eigen && Z.regal ? `<p class="kosten-zeile" data-eigen>${L('Eigene Fassung, nur bei dir', 'My version, only here')}</p>` : ''}${(() => { const t = kostenText(roh, n); return t ? `<p class="kosten-zeile" id="kosten-zeile">${esc(t)}</p>` : ''; })()}
    ${abschnittKopf('ings', L('Zutaten', 'Ingredients'))}${s.abschnitt?.uid === roh.uid && s.abschnitt.teil === 'ings' ? abschnittForm(roh, 'ings') : `<ul class="zut">${r.ings.map((z) => `<li><b>${esc([skaliere(z.amt, f), z.unit].filter(Boolean).join(' '))}</b><span>${esc(z.name)}${z.note ? `<small>${esc(z.note)}</small>` : ''}</span></li>`).join('')}</ul>`}${naehrHtml(r, n)}${geraeteVon(r).length ? `<h2 class="h">${L('Geräte', 'Equipment')}</h2><div class="gr-liste">${geraeteVon(r).map((g) => `<span class="gr-chip">${geraetSvg(g)}${esc(geraetName(g))}</span>`).join('')}</div>` : ''}</div>
    <div>${abschnittKopf('steps', L('Zubereitung', 'Method'))}${s.abschnitt?.uid === roh.uid && s.abschnitt.teil === 'steps' ? abschnittForm(roh, 'steps') : `<ol class="schritte">${r.steps.map((x) => `<li><span>${esc(x.txt)}${x.note ? `<small>${esc(x.note)}</small>` : ''}</span></li>`).join('')}</ol>`}
    ${r.source ? `<p class="quelle">${fuelle(L('Quelle: {0}', 'Source: {0}'), esc(r.source))}${/^https?:/.test(r.source) ? ` · <span class="weitergeben">${L('vor dem Weitergeben: eigene Worte, eigenes Bild', 'before sharing: your own words, your own picture')}</span>` : ''}</p>` : ''}${vermerkHtml(r, spr())}</div></div></div>`;
}

/* ---------- Abschnitt an Ort und Stelle bearbeiten (Klaus 25.11.): der Stift an „Zutaten“ und „Zubereitung“ macht genau diesen Teil zum Textfeld.
   Bearbeitet wird, was dasteht: die Übersetzung, wenn sie gezeigt wird (dann fragt das Speichern, ob sie die Hauptfassung wird). Die Nummern
   der Schritte stehen nur als Anzeige links, nicht im Text. ---------- */
const uebGezeigt = (roh) => (roh && s.original !== roh.uid && sicht(roh, leseSprache(roh)) !== roh ? leseSprache(roh) : '');
const abschnittKopf = (teil, titel) => `<h2 class="h ab-kopf">${esc(titel)}<button class="ab-stift" data-a="abschnitt" data-t="${teil}" aria-pressed="${s.abschnitt?.uid === s.uid && s.abschnitt?.teil === teil}" aria-label="${esc(fuelle(L('{0} bearbeiten', 'Edit {0}'), titel))}" title="${esc(fuelle(L('{0} bearbeiten', 'Edit {0}'), titel))}">${ic('stift')}</button></h2>`;
const abSchrittFeld = (i, txt) => `<li><span class="ab-nr" aria-hidden="true">${i + 1}</span><textarea class="feld" name="s" rows="3" aria-label="${esc(fuelle(L('Schritt {0}', 'Step {0}'), i + 1))}">${esc(txt)}</textarea></li>`;
function abschnittForm(roh, teil) {
  const ueb = uebGezeigt(roh), z = ueb ? sicht(roh, ueb) : roh;
  const hin = ueb ? `<small class="ab-hin">${esc(fuelle(L('Du bearbeitest die Übersetzung ({0}).', 'You are editing the translation ({0}).'), sprachName(ueb)))}</small>` : '';
  const knoepfe = `<div class="reihe"><button class="knopf akz" type="submit">${ic('haken')}${L('Speichern', 'Save')}</button><button class="knopf" type="button" data-a="ab-zu">${L('Abbrechen', 'Cancel')}</button></div>`;
  if (teil === 'ings') return `<form class="abschnitt" data-form="abschnitt" data-t="ings">${hin}<textarea class="feld" name="ings" id="ab-ings" rows="${Math.max(4, z.ings.length + 1)}" aria-label="${L('Zutaten, eine je Zeile', 'Ingredients, one per line')}">${esc(z.ings.map(zutatZeile).join('\n'))}</textarea>${knoepfe}</form>`;
  return `<form class="abschnitt" data-form="abschnitt" data-t="steps">${hin}<ol class="ab-schritte">${(z.steps.length ? z.steps : [{ txt: '' }]).map((x, i) => abSchrittFeld(i, x.txt)).join('')}</ol><button class="knopf" type="button" data-a="ab-schritt-dazu">${ic('plus')}${L('Schritt', 'Step')}</button>${knoepfe}</form>`;
}
function abschnittSpeichern(form) {
  if (s.abschnitt?.von && !rezept(s.abschnitt.uid)) Z.rezepte = [...Z.rezepte, s.abschnitt.von];   /* inzwischen anderswo gelöscht: wer hier daran schreibt, will es behalten */
  const roh = rezept(s.abschnitt?.uid); if (!roh) return;
  const teil = form.dataset.t, d = new FormData(form), ueb = uebGezeigt(roh), basis = ueb ? sicht(roh, ueb) : roh;
  const neuTeil = teil === 'ings' ? String(d.get('ings') || '').split('\n').filter((t) => t.trim()).map(zutatAusZeile) : schritteMitNotiz(d.getAll('s').map(String).map((t) => t.trim()).filter(Boolean), roh.steps);
  const neu = normalisiere({ ...basis, [teil]: neuTeil });
  /* Wovon die Bearbeitung ausging (`von`), kann inzwischen überholt sein (Abgleich): hier nichts geändert → es gilt, was jetzt im Buch steht. Beide geändert → die andere Fassung bleibt als eigenes Rezept. */
  const von = s.abschnitt.von || roh, wie = (r) => JSON.stringify((r?.[teil] || []).map(teil === 'ings' ? zutatZeile : (x) => x.txt)), alt = wie(von === roh || !ueb ? von : sicht(von, ueb)), jetzt = wie(basis), hier = wie(neu);
  if (hier === jetzt || hier === alt) { s.abschnitt = null; zeichne(); return; }   /* nichts geändert */
  const zwei = alt !== jetzt, fertig = () => { s.abschnitt = null; zeichne(); melde(zwei ? zweiSatz(roh.name) : L('Gespeichert', 'Saved')); }; if (zwei) { andereFassung(roh); s.abschnitt.von = roh; }
  if (!ueb) { rezeptSetzen(neu); fertig(); return; }
  fassungFrage(roh, neu, ueb, fertig);
}
/* ---------- Eine bearbeitete Übersetzung speichern: einmal fragen, ob sie die Hauptfassung wird (Kern: alsHauptfassung / alsUebersetzung) ---------- */
const rezeptDirekt = (r) => { Z.rezepte = Z.rezepte.map((x) => (x.uid === r.uid ? { ...r, modified: new Date().toISOString() } : x)); sichern(); };   /* ohne das Wegwerfen alter Übersetzungen: hier bleibt jede Fassung */
let fassungOffen = null, quelleFertig = null;
function fassungFrage(alt, neu, ziel, fertig) {
  fassungOffen = { uid: alt.uid, neu, ziel, fertig };
  fenster(`<h2>${L('Als Hauptfassung übernehmen?', 'Use as the main version?')}</h2><p>${esc(fuelle(L('Du hast die Übersetzung ({0}) bearbeitet. Als Hauptfassung wird sie der Text des Rezepts; das bisherige Original bleibt als Übersetzung erhalten.', 'You edited the translation ({0}). As the main version it becomes the text of the recipe; the previous original stays as a translation.'), sprachName(ziel)))}</p>
   <div class="reihe" id="fassung-wahl"><button class="knopf akz" data-a="fassung-haupt">${L('Ja, als Hauptfassung', 'Yes, as the main version')}</button><button class="knopf" data-a="fassung-ueb">${L('Nein, nur die Übersetzung', 'No, only the translation')}</button><button class="knopf" data-a="fenster-zu">${L('Abbrechen', 'Cancel')}</button></div>`);
}
/* Sprache des bisherigen Originals: r.sprache, sonst geraten aus dem Text (Kern: rateSprache); ist beides nicht eindeutig, wird gefragt. */
function quellSprache(r, ziel) {
  const q = [r.sprache, rateSprache(r)].find((c) => SPRACH_CODES.includes(c) && c !== ziel);
  if (q) return Promise.resolve(q);
  return new Promise((fertig) => {
    fenster(`<h2>${L('Sprache des Originals', 'Language of the original')}</h2><p>${esc(L('In welcher Sprache ist das bisherige Original geschrieben?', 'In which language is the previous original written?'))}</p><div class="tagwahl" id="quelle-wahl">${SPRACHEN.filter(([c]) => c !== ziel).map(([c, n]) => `<button class="chip" data-a="quelle-wahl" data-s="${c}" lang="${c}">${esc(n)}</button>`).join('')}</div>`);
    quelleFertig = fertig; zuTun = () => { quelleFertig = null; fertig(''); };
  });
}

/* Vollbild (Klaus 25.11., wie in der Familienakte): ein runder Knopf mit vier Ecken unten rechts im Rezeptbild schaltet die GANZE App ins
   Vollbild des Browsers (documentElement: Leiste, Liste, Rezept, Fenster und Meldungen bleiben bedienbar, nur die Browserleiste verschwindet).
   Derselbe Knopf beendet es; endet es über Esc oder das System, folgt der Knopf über `fullscreenchange`. Geht es nicht, passiert nichts. */
const vollAn = () => !!document.fullscreenElement;
const ecken = (innen) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${innen ? 'M9 4v5H4M15 4v5h5M20 15h-5v5M4 15h5v5' : 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5'}"/></svg>`;
/* Klaus 25.11. abends: „vorher war besser, wo auch die Navi-Leisten ausgeblendet wurden … ich will das Rezept kochen“. Der Knopf zeigt jetzt
   NUR das Rezept (Leiste, Liste und Baum weg, wie das alte „Nur dieses Rezept“) UND schaltet den Browser auf Vollbild; derselbe Knopf, Esc oder
   die Zurück-Geste führen zur ganzen App zurück. Geht Vollbild nicht (iPhone), steht trotzdem nur das Rezept da. */
const vollKnopf = () => { const an = vollAn() || s.nurDies, t = an ? L('Zurück zur ganzen App', 'Back to the whole app') : L('Nur das Rezept, im Vollbild', 'Only the recipe, full screen'); return `<button class="held-voll" data-a="vollbild" aria-pressed="${an}" aria-label="${t}" title="${t}">${ecken(an)}</button>`; };
/* ---------- Vor und Zurück im Vollbild (Klaus 26.11.: „ein Vor und Zurück … in der jeweiligen Kategorie. Wählt man alle, durch alle; wählt man nur Fisch, nur durch Fisch“).
   Am Monitor zwei Pfeile im Bildbereich und ←/→, am Handy Wischen (Pfeile stören dort). Die Folge ist die der Startseite: Suche, Kategorie oder Event-Ordner. ---------- */
function blaetterListe() {
  const alle = Z.rezepte.filter(istInhalt);
  if (s.frage.trim()) return finde(s.frage).filter(istInhalt);
  if (s.kat.startsWith('ordner:')) { const id = s.kat.slice(7); return findeOrdner(Z.ordner, id) ? imOrdner(Z.rezepte, Z.ordner, id) : alle; }
  if (s.kat === 'alle') return alleKategorien(Z.rezepte, Z.kategorien).filter((c) => anzahl(Z.rezepte, c.id) > 0).flatMap((c) => alle.filter((r) => katVonRezept(r) === c.id));
  return alle.filter((r) => katVonRezept(r) === s.kat);
}
const bildOffen = () => !!document.querySelector('#fensterort .vollbild');
/* Klaus 27.11.: echtes Vollbild (auch in der APK, dort über die Brücke der Hülle) – solange „nur das Rezept“ an ist oder das Bild groß
   dasteht. Abgeglichen nach jedem Zeichnen und Schließen; der Aufruf läuft noch im Tipp, sonst lehnt der Browser ab. */
let vollZuletzt = false;
const vollAbgleich = () => { const soll = !!(s.nurDies || bildOffen()); if (soll === vollZuletzt) return; vollZuletzt = soll; vollbildSetzen(soll); };
const blattFolge = () => { const l = blaetterListe(); return bildOffen() ? l.filter((r) => zeig(r)?.img) : l; };   /* im Vollbild des Bildes nur Rezepte mit Bild */
const blaetternAn = () => !!rezept(s.uid) && s.ansicht !== 'kochen' && (bildOffen() || (s.nurDies && ['rezept', 'start', 'baum'].includes(s.ansicht) && !$('fensterort').innerHTML));
function nachbar(d) { const l = blattFolge(), i = l.findIndex((r) => r.uid === s.uid); return i < 0 ? null : l[i + d] || null; }
const blaetterPfeile = (imBild = false) => {
  if (!breit() || !(imBild || blaetternAn())) return '';
  const l = imBild ? blaetterListe().filter((r) => zeig(r)?.img) : blattFolge(), i = l.findIndex((r) => r.uid === s.uid); if (i < 0 || l.length < 2) return '';
  return `<button class="blatt-pfeil links" data-a="blatt" data-d="-1" ${i > 0 ? '' : 'disabled'} aria-label="${L('Voriges Rezept', 'Previous recipe')}" title="${L('Voriges Rezept', 'Previous recipe')}">${ic('links')}</button><button class="blatt-pfeil rechts" data-a="blatt" data-d="1" ${i < l.length - 1 ? '' : 'disabled'} aria-label="${L('Nächstes Rezept', 'Next recipe')}" title="${L('Nächstes Rezept', 'Next recipe')}">${ic('rechts')}</button><span class="blatt-stand" aria-hidden="true">${i + 1} / ${l.length}</span>`;
};
const vollbildHtml = (r) => `<div class="vollbild" data-a="voll-zu" role="dialog" aria-modal="true" aria-label="${esc(r.name)}"><img src="${esc(r.img)}" alt="${esc(r.name)}"><button class="voll-werk" data-a="voll-werk" aria-label="${L('Bild bearbeiten', 'Edit picture')}" title="${L('Bild bearbeiten', 'Edit picture')}">${ic('bild')}<span>${L('Bild bearbeiten', 'Edit picture')}</span></button><button class="voll-x" data-a="voll-zu" aria-label="${L('Schließen', 'Close')}">${ic('x')}</button><p>${esc(r.name)}</p>${blaetterPfeile(true)}</div>`;
function blaettern(d) {
  if (!blaetternAn()) return false; const n = nachbar(d); if (!n) return false; const bild = bildOffen();
  s.uid = n.uid; E.zuletzt = n.uid; s.rleiste = false; s.original = null; sichern();
  if (s.ansicht === 'rezept' && history.state) history.replaceState({ ...history.state, uid: n.uid }, '');
  zeichne(); document.querySelector('.md-detail')?.scrollTo(0, 0); if (!breit()) scrollTo(0, 0);
  if (bild) $('fensterort').innerHTML = vollbildHtml(zeig(n));
  return true;
}
document.addEventListener('keydown', (ev) => { if ((ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') && blaetternAn() && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '') && blaettern(ev.key === 'ArrowRight' ? 1 : -1)) ev.preventDefault(); });
let bw = null;
document.addEventListener('touchstart', (ev) => { const t = ev.target; bw = !breit() && ev.touches.length === 1 && blaetternAn() && !t.closest?.('button, input, textarea, select, .portion, .ueb-fass, .rwerk') && !rolltQuer(t) ? { x: ev.touches[0].clientX, y: ev.touches[0].clientY } : null; }, { passive: true });
document.addEventListener('touchend', (ev) => { if (!bw) return; const a = bw; bw = null; const dx = ev.changedTouches[0].clientX - a.x, dy = ev.changedTouches[0].clientY - a.y; if (Math.abs(dx) >= 60 && Math.abs(dx) > 2 * Math.abs(dy)) blaettern(dx < 0 ? 1 : -1); }, { passive: true });
document.addEventListener('fullscreenchange', () => { if (!vollAn() && s.nurDies) { s.nurDies = false; zeichne(); return; } document.querySelectorAll('.held-voll').forEach((k) => { k.outerHTML = vollKnopf(); }); });

const geraeteVon = (r) => [...new Set(r.steps.flatMap((x) => erkenne(x.txt)))];
const geraetName = (g) => Lk(GERAETE[g].de, GERAETE[g].en);
/* Nährwerte je Portion (r.nutrition wie in der alten App): eine eingeklappte Zeile, aufgeklappt die Werte. „geschätzt“, wenn sie von der KI kommen. */
function naehrHtml(r) {
  const z = naehrwertZeilen(r.nutrition, spr()); if (!z.length) return '';
  return `<details class="naehr" data-naehr><summary>${ic('flamme')}<span>${z[0].wert} kcal ${L('je Portion', 'per serving')}${r.nutrition.quelle === 'ki' ? ' · ' + L('geschätzt', 'estimated') : ''}</span></summary><ul>${z.slice(1).map((x) => `<li><span>${esc(x.name)}</span><b>${x.wert} ${esc(x.einheit)}</b></li>`).join('')}</ul></details>`;
}
/* ---------- Menü am Rezept (abgenommene Vorschau, Punkt 11): hinter dem Winkel → „Mehr“. Eine Liste, je Zeile ein Zeichen und ein Wort.
   KI-Zeilen sagen in der Zeile selbst, was an wen hinausgeht (Klaus: Auskunft im Knopf); gesendet wird erst beim Tipp. ---------- */
const kiKurz = (was) => { const a = Lk('Hinaus geht: ', 'Sent: '), z = Lk('an Anthropic (Claude).', 'to Anthropic (Claude).'); let k = String(was); if (k.startsWith(a)) k = k.slice(a.length); if (k.endsWith(z)) k = k.slice(0, -z.length); return 'Anthropic · ' + k.trim(); };   /* aus „Hinaus geht: … an Anthropic (Claude).“ wird „Anthropic · …“ – mit genau den Satzteilen des Kerns, damit es in jeder Sprache stimmt */
const kiZeile = (a, i, t, was) => `<button class="zeile" data-a="${a}" title="${esc(was)}">${ic(i)}<span>${esc(t)}<small>${esc(kiKurz(was))}</small></span><i class="ki-marke">${L('KI', 'AI')}</i></button>`;
/** Liegt das Rezept schon im gemeinsamen Buch, gibt es nichts hineinzulegen. */
const rgZeigt = (r) => r.eigen || !E.regal || !Z.regal || !RG.ui?.geteilt(r.uid);
function rezeptMenue() {
  const r = rezept(s.uid); if (!r) return;
  fenster(`<h2 class="imp-kopf"><span>${esc(zeig(r).name)}</span></h2><div class="liste menue" id="rmenue">
   ${zeile('drucken', 'drucken', L('Drucken', 'Print'))}${zeile('qr', 'qr', L('Teilen per QR-Code', 'Share by QR code'))}${rgZeigt(r) ? zeile('rg-rezept', 'bibliothek', L('In die gemeinsame Bibliothek', 'Into the shared library')) : ''}${zeile('einheiten', 'waage', L('Einheiten', 'Units'), einhName())}${zeile('zine', 'zine', L('Food-Zine', 'Food zine'), ZI.stand())}
   ${kiZeile('naehrwerte', 'flamme', L('Nährwerte schätzen', 'Estimate nutrition'), helferHinaus('naehrwerte', r, spr()))}${kiZeile('rechtschreibung', 'abc', L('Rechtschreibung prüfen', 'Check spelling'), helferHinaus('rechtschreibung', r, spr()))}${kiZeile('uebersetzen', 'welt', L('Übersetzen', 'Translate'), helferHinaus('uebersetzung', r, spr()))}</div>`);
}
/* Eine Übersetzung gilt für den Text, aus dem sie entstand: ändern sich Name, Zutaten oder Schritte, fällt sie weg – sonst stünde der alte Text weiter da. */
const textKern = (r) => JSON.stringify([r.name, (r.ings || []).map((z) => z.name), (r.steps || []).map((x) => x.txt)]);
const ohneAlteUebersetzung = (alt, neu, textBlieb = false) => { if (textBlieb || !alt?.translations || neu.translations !== alt.translations || textKern(alt) === textKern(neu)) return neu; const { translations, ...rest } = neu; return rest; };
/* Klaus 25.11.: ändert sich der Text eines übersetzten Rezepts, fällt die alte Fassung weg (sie stimmt nicht mehr) – und wird neu übersetzt,
   wie bei neuen Rezepten (R23): im Gerät gratis und still, sonst eine Meldung mit „Übersetzen“. */
const neuUebersetzen = (alt, neu) => { const weg = Object.keys(alt?.translations || {}).filter((c) => sprKennt(c) && !neu?.translations?.[c]); if (weg.length) setTimeout(() => nachEinlesen([neu.uid], weg, true), 3600); };
const rezeptSetzen = (neu) => { let vorher = null; Z.rezepte = Z.rezepte.map((x) => { if (x.uid !== neu.uid) return x; vorher = x; return { ...ohneAlteUebersetzung(x, neu), modified: new Date().toISOString() }; }); sichern(); const jetzt = rezept(neu.uid); geteiltesGeaendert(vorher); neuUebersetzen(vorher, jetzt); };

/* ---------- Übersetzen (Kern: ki/helfer.mjs). Die Fassung liegt unter r.translations[ziel] (wie in der alten App) und wird gezeigt, wenn die Oberfläche
   diese Sprache spricht. Die eigene Sprache steht vorn. Gesendet wird erst beim Tipp auf eine Sprache; was hinausgeht, steht darüber. ---------- */
const zielSprachen = () => [...SPRACHEN].sort((a, b) => (b[0] === spr()) - (a[0] === spr()));
const hatUebersetzung = (r, ziel) => uebersetzungPasst(r, r.translations?.[ziel]);
/* Klaus 25.11.: kostenlos im Gerät, wo der Browser einen Übersetzer mitbringt (Chromes Translator-API; am Android-Chrome fehlt sie bisher, dann
   steht dieser Weg nicht da). Claude bleibt der zweite Weg (beste Qualität, eigener Schlüssel). Beide legen die Fassung unter r.translations ab. */
const geraetUebersetzer = () => typeof self !== 'undefined' && 'Translator' in self && typeof self.Translator?.create === 'function';
/* Angeboten wird der Weg nur, wenn der Übersetzer von der Sprache des Rezepts aus wenigstens eine Sprache kann (die API allein reicht nicht:
   ohne Sprachmodell meldet sie überall „unavailable“). Gemerkt je Ausgangssprache. */
const geraetKann = new Map();
async function geraetMoeglich(r) {
  if (!geraetUebersetzer()) return false;
  const q = SPRACH_CODES.includes(r.sprache) ? r.sprache : rateSprache(r) || 'en';
  if (!geraetKann.has(q)) geraetKann.set(q, Promise.race([new Promise((ja) => { const ziele = SPRACH_CODES.filter((z) => z !== q); let offen = ziele.length; const eins = (v) => { if (v && v !== 'unavailable') ja(true); else if (--offen === 0) ja(false); };
    for (const z of ziele) { try { self.Translator.availability({ sourceLanguage: q, targetLanguage: z }).then(eins, () => eins('')); } catch { eins(''); } } }), new Promise((w) => setTimeout(() => w(false), 1500))]));   /* antwortet die API nicht, gilt sie als nicht da */
  return geraetKann.get(q);
}
async function uebersetzFenster() {
  const r = rezept(s.uid); if (!r) return;
  const geraet = await geraetMoeglich(r);
  if (!geraet && !SK.anthropic) return schluesselFenster('anthropic', 'uebersetzen');
  const weg = geraet && s.uebWeg !== 'claude' ? 'geraet' : 'claude', was = helferHinaus('uebersetzung', r, spr());
  const wk = (w, t, u) => `<button class="chip" role="radio" aria-checked="${weg === w}" data-a="ueb-weg" data-w="${w}">${esc(t)}<small>${esc(u)}</small></button>`;
  fenster(`<h2 class="imp-kopf">${ic('welt')}<span>${L('Übersetzen', 'Translate')}<small id="ueb-was">${esc(weg === 'geraet' ? L('im Gerät · es geht nichts hinaus', 'on the device · nothing is sent') : kiKurz(was))}</small></span></h2>
   ${geraet ? `<div class="tagwahl ueb-wege" id="ueb-weg" role="radiogroup" aria-label="${L('Weg', 'Way')}">${wk('geraet', L('Im Gerät', 'On the device'), L('kostenlos', 'free'))}${wk('claude', 'Claude', L('beste Qualität', 'best quality'))}</div>` : ''}
   <div class="tagwahl" id="ueb-wahl" data-weg="${weg}" title="${esc(weg === 'geraet' ? '' : was)}">${zielSprachen().map(([c, n]) => `<button class="chip" data-a="uebersetze" data-s="${c}" lang="${c}">${hatUebersetzung(r, c) ? ic('haken') : ''}${esc(n)}</button>`).join('')}</div>`);
  if (weg === 'geraet') uebGeraetPruefen(r);
}
/* Welche Sprachen kann der Übersetzer im Gerät von der Sprache des Rezepts aus? Was er nicht kann, wird ausgegraut. */
async function uebGeraetPruefen(r) {
  const q = SPRACH_CODES.includes(r.sprache) ? r.sprache : rateSprache(r); if (!q) return;
  for (const b of document.querySelectorAll('#ueb-wahl [data-s]')) {
    const ziel = b.dataset.s; if (ziel === q) { b.disabled = true; b.title = L('Sprache des Rezepts', 'Language of the recipe'); continue; }
    try { const v = await Promise.race([self.Translator.availability({ sourceLanguage: q, targetLanguage: ziel }), new Promise((w) => setTimeout(() => w(''), 1500))]); if (v === 'unavailable' && b.isConnected) { b.disabled = true; b.title = L('Im Gerät nicht verfügbar', 'Not available on the device'); } } catch { /* unbekannt: Knopf bleibt */ }
  }
}
async function uebersetzeImGeraet(r, ziel) {
  const quelle = await quellSprache(r, ziel); if (!quelle) return;
  fensterZu();
  try {
    const t = await W.mit(fuelle(L('Wird im Gerät übersetzt: {0} …', 'Translating on the device: {0} …'), sprachName(ziel)), async (w) => {
      const v = await self.Translator.availability({ sourceLanguage: quelle, targetLanguage: ziel });
      if (v === 'unavailable') throw new Error(fuelle(L('Der Übersetzer im Gerät kann {0} → {1} nicht. Bitte Claude wählen.', 'The translator on the device cannot do {0} → {1}. Please choose Claude.'), sprachName(quelle), sprachName(ziel)));
      if (v !== 'available') w.text(L('Sprachpaket wird geladen …', 'Downloading the language pack …'));
      const tr = await self.Translator.create({ sourceLanguage: quelle, targetLanguage: ziel, monitor(m) { m.addEventListener('downloadprogress', (e) => { w.anteil(e.loaded); w.text(fuelle(L('Sprachpaket wird geladen: {0} %', 'Downloading the language pack: {0} %'), Math.round((e.loaded || 0) * 100))); }); } });
      w.anteil(null); w.text(fuelle(L('Wird im Gerät übersetzt: {0} …', 'Translating on the device: {0} …'), sprachName(ziel)));
      try { return await uebersetzeMit(r, ziel, (x) => tr.translate(x), { sprache: spr() }); } finally { try { tr.destroy?.(); } catch { /* schon frei */ } }
    });
    const da = rezept(r.uid) || r; rezeptSetzen(uebersetzungAnRezept(SPRACH_CODES.includes(da.sprache) ? da : { ...da, sprache: quelle }, ziel, t, spr())); s.original = null; s.lese = { uid: r.uid, s: ziel }; zeichne(); melde(fuelle(L('Im Gerät übersetzt: {0}', 'Translated on the device: {0}'), sprachName(ziel)));
  } catch (f) { melde(f?.message || L('Die Übersetzung im Gerät ist fehlgeschlagen.', 'Translating on the device failed.')); }
}
async function uebersetzeEins(ziel) {
  const r = rezept(s.uid); if (!r || !sprKennt(ziel)) return;
  if (geraetUebersetzer() && document.querySelector('#ueb-wahl')?.dataset.weg === 'geraet') return uebersetzeImGeraet(r, ziel);
  if (!SK.anthropic) return schluesselFenster('anthropic', 'uebersetzen');
  fensterZu();
  try {
    const t = await W.mit(fuelle(L('Wird übersetzt: {0} …', 'Translating: {0} …'), sprachName(ziel)), () => uebersetze(r, ziel, { schluessel: SK.anthropic, stufe: E.scan.stufe, sprache: spr() }));
    rezeptSetzen(uebersetzungAnRezept(rezept(r.uid) || r, ziel, t, spr())); s.original = null; s.lese = { uid: r.uid, s: ziel }; zeichne(); melde(fuelle(L('Übersetzt: {0}', 'Translated: {0}'), sprachName(ziel)));
  } catch (f) { melde(f.message); }
}
/* Alle übersetzen: erst die Zielsprache, dann steht im Knopf, wie viele Rezepte ohne diese Fassung es sind und was es etwa kostet (Kern: kostenSchaetzung).
   Schon Übersetzte werden übersprungen, ein Fehlschlag hält den Rest nicht auf. Solange es läuft, steht ein Fenster mit „Abbrechen“ da; es zu schließen bricht ab. */
/* R23 (Klaus 25.11.): neu eingelesene Rezepte bekommen die Sprachen, in denen das Buch schon Übersetzungen hat. Klaus' Wahl: gratis
   automatisch – wo Chromes Übersetzer im Gerät das Sprachpaket schon hat („available“), wird still im Gerät übersetzt (es geht nichts
   hinaus, nichts kostet); ein Sprachpaket wird ungefragt nicht geladen. Was übrig bleibt, nennt eine Meldung mit „Übersetzen“: das
   öffnet „Alle übersetzen“ mit Kostenangabe, Claude übersetzt erst auf diesen Tipp. */
/* Sprachname im Satz, in der Sprache der Oberfläche („noch nicht auf Französisch“); ohne Intl der Eigenname. */
const sprachImSatz = (c) => { try { const n = new Intl.DisplayNames([geb()], { type: 'language' }).of(c); return n && n !== c ? n.charAt(0).toLocaleUpperCase(geb()) + n.slice(1) : sprachName(c); } catch { return sprachName(c); } };
const buchZiele = () => { const m = new Map(); for (const r of Z.rezepte) if (istInhalt(r)) for (const c of Object.keys(r.translations || {})) if (sprKennt(c) && hatUebersetzung(r, c)) m.set(c, (m.get(c) || 0) + 1); return [...m.keys()]; };
async function nachEinlesen(uids, ziele = buchZiele(), geaendert = false) {
  if (!uids?.length || !ziele.length) return;
  let imGeraet = 0; const rest = new Map();
  for (const ziel of ziele) for (const uid of uids) {
    const r = rezept(uid); if (!r || !istInhalt(r) || hatUebersetzung(r, ziel)) continue;
    const q = SPRACH_CODES.includes(r.sprache) ? r.sprache : rateSprache(r); if (!q || q === ziel) continue;
    let geschafft = false;
    if (geraetUebersetzer()) try {
      const v = await Promise.race([self.Translator.availability({ sourceLanguage: q, targetLanguage: ziel }), new Promise((w) => setTimeout(() => w(''), 1500))]);
      if (v === 'available') { const tr = await self.Translator.create({ sourceLanguage: q, targetLanguage: ziel });
        try { const t = await uebersetzeMit(r, ziel, (x) => tr.translate(x), { sprache: spr() }); const da = rezept(uid); if (da) { rezeptSetzen(uebersetzungAnRezept(SPRACH_CODES.includes(da.sprache) ? da : { ...da, sprache: q }, ziel, t, spr())); imGeraet++; geschafft = true; } } finally { try { tr.destroy?.(); } catch { /* schon frei */ } } }
    } catch { /* bleibt für Claude */ }
    if (!geschafft) rest.set(ziel, (rest.get(ziel) || 0) + 1);
  }
  if (imGeraet) zeichne();
  const [ziel, n] = [...rest][0] || [];
  if (n) melde(geaendert ? fuelle(L('Geändert: die Fassung {0} ist neu zu übersetzen', 'Changed: the {0} version needs translating again'), sprachImSatz(ziel)) : fuelle(L('{0} neue Rezepte noch nicht auf {1}', '{0} new recipes not yet in {1}'), n, sprachImSatz(ziel)) + (imGeraet ? ' · ' + fuelle(L('{0} im Gerät übersetzt', '{0} translated on the device'), imGeraet) : ''), L('Übersetzen', 'Translate'), () => (geaendert && s.uid === uids[0] ? uebersetzFenster() : alleUebFenster(ziel)));   /* geändert: nur dieses Rezept, mit Kosten im Fenster */
  else if (imGeraet) melde(geaendert ? L('Geändert und im Gerät neu übersetzt', 'Changed and translated again on the device') : fuelle(L('{0} neue Übersetzungen im Gerät angelegt', '{0} new translations made on the device'), imGeraet));
}
const uebOffen = (ziel) => Z.rezepte.filter((r) => istInhalt(r) && !hatUebersetzung(r, ziel));
const rezepteText = (n) => (n === 1 ? L('1 Rezept', '1 recipe') : fuelle(L('{0} Rezepte', '{0} recipes'), n));
const kostenKurz = (n, k) => [rezepteText(n), k.usd == null ? fuelle(L('etwa {0} Token', 'about {0} tokens'), k.token.toLocaleString(geb())) : k.usd < 0.01 ? L('unter 0,01 $', 'under $0.01') : fuelle(L('etwa {0} $', 'about ${0}'), k.usd.toLocaleString(geb(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })), 'Anthropic'].join(' · ');
function alleUebFenster(ziel = '') {
  if (!SK.anthropic) return schluesselFenster('anthropic', 'alle-ueb');
  const offen = ziel ? uebOffen(ziel) : [], k = ziel ? kostenSchaetzung(offen, [ziel], E.scan.stufe, spr()) : null;
  fenster(`<h2 class="imp-kopf">${ic('welt')}<span>${L('Alle übersetzen', 'Translate all')}</span></h2>
   <div class="tagwahl" id="alle-ueb-wahl" role="radiogroup" aria-label="${L('Zielsprache', 'Target language')}">${zielSprachen().map(([c, n]) => `<button class="chip" role="radio" aria-checked="${c === ziel}" data-a="alle-ueb-ziel" data-s="${c}" lang="${c}">${esc(n)}</button>`).join('')}</div>
   ${!ziel ? '' : offen.length ? `<div class="reihe" style="margin-top:12px"><button class="knopf akz gross" data-a="alle-ueb-los" data-s="${ziel}" title="${esc(k.text + ' ' + helferHinaus('uebersetzung', offen, spr()))}">${ic('welt')}<span>${L('Übersetzen', 'Translate')}</span><small id="alle-ueb-was">${esc(kostenKurz(offen.length, k))}</small></button></div>` : `<p class="scan-was" id="alle-ueb-fertig" style="margin-top:12px">${L('Alle schon übersetzt', 'All translated already')}</p>`}`);
}
async function alleUebersetzen(ziel) {
  if (!SK.anthropic || !sprKennt(ziel)) return;
  const offen = uebOffen(ziel), n = offen.length, ab = new AbortController(); if (!n) return;
  const hol = (adresse, wahl) => fetch(adresse, { ...wahl, signal: ab.signal });   /* „Abbrechen“ beendet auch den laufenden Aufruf */
  let ok = 0, nicht = 0, halt = '';
  fenster(`<h2 class="imp-kopf">${ic('welt')}<span>${esc(sprachName(ziel))}</span></h2><div class="reihe"><button class="knopf gross" id="alle-ueb-stopp" data-a="fenster-zu">${L('Abbrechen', 'Cancel')}</button></div>`);
  zuTun = () => ab.abort();
  await W.mit(fuelle(L('{0} Rezepte werden übersetzt …', 'Translating {0} recipes …'), n), async (w) => {
    for (let i = 0; i < n && !ab.signal.aborted; i++) {
      const r = rezept(offen[i].uid); if (!r) continue;
      w.anteil(i / n); w.text(fuelle(L('Rezept {0} von {1}: {2}', 'Recipe {0} of {1}: {2}'), i + 1, n, r.name));
      try { const t = await uebersetze(r, ziel, { schluessel: SK.anthropic, stufe: E.scan.stufe, sprache: spr(), hol }), da = rezept(r.uid); if (da) { rezeptSetzen(uebersetzungAnRezept(da, ziel, t, spr())); ok++; } }
      catch (f) { if (ab.signal.aborted) break; nicht++; if (f.schluesselAbgelehnt || f.keinSchluessel || f.status === 402 || f.status === 429) { halt = f.message; nicht = n - ok; break; } }   /* Schlüssel, Guthaben, Limit: der Rest käme genauso zurück */
    }
  });
  const abgebrochen = ab.signal.aborted; zuTun = null; if ($('alle-ueb-stopp')) fensterZu(); zeichne();
  melde(halt && !ok ? halt : [fuelle(L('{0} übersetzt', '{0} translated'), ok), nicht ? fuelle(L('{0} nicht', '{0} not'), nicht) : '', abgebrochen ? L('abgebrochen', 'cancelled') : ''].filter(Boolean).join(' · '));
}
/* Sprache der Oberfläche: „wie das Gerät“ oder eine der acht Sprachen in ihrem Eigennamen. Die Wahl wirkt sofort. */
function sprachFenster() {
  const jetzt = E.sprache || '', z = (code, name) => `<button class="zeile" role="menuitemradio" aria-checked="${jetzt === code}" data-a="sprache-wahl" data-s="${code}"${code ? ` lang="${code}"` : ''}><span>${esc(name)}</span>${jetzt === code ? ic('haken', 'pf') : ''}</button>`;
  fenster(`<h2 class="imp-kopf">${ic('welt')}<span>${L('Sprache', 'Language')}</span></h2><div class="wahl-liste" id="sprach-wahl" role="menu">${z('', L('wie das Gerät', 'same as device'))}${SPRACHEN.map(([c, n]) => z(c, n)).join('')}</div>`);
}
async function kiAmRezept(art) {
  const r = rezept(s.uid); if (!r) return;
  if (!SK.anthropic) { schluesselFenster('anthropic', 'rmenue'); return; }
  fensterZu();
  try {
    if (art === 'naehrwerte') { const w = await W.mit(L('Nährwerte werden geschätzt …', 'Estimating nutrition …'), () => naehrwerte(r, { schluessel: SK.anthropic, stufe: E.scan.stufe, sprache: spr() })); rezeptSetzen(naehrwerteAnRezept(rezept(r.uid) || r, w)); zeichne(); melde(L('Nährwerte geschätzt', 'Nutrition estimated')); return; }
    const e = await W.mit(L('Rechtschreibung wird geprüft …', 'Checking spelling …'), () => rechtschreibung(r, { schluessel: SK.anthropic, stufe: E.scan.stufe, sprache: spr() }));
    if (!e.aenderungen.length) { melde(L('Keine Fehler gefunden', 'No mistakes found')); return; }
    s.recht = e;
    fenster(`<h2 class="imp-kopf">${ic('abc')}<span>${fuelle(L('{0} Vorschläge', '{0} suggestions'), e.aenderungen.length)}</span></h2><form data-form="recht"><ul class="recht-liste">${e.aenderungen.map((x, i) => `<li><label><input type="checkbox" name="n" value="${i}" checked><span><s>${esc(x.alt)}</s> <b>${esc(x.neu)}</b></span></label></li>`).join('')}</ul><div class="reihe"><button class="knopf akz gross" type="submit">${ic('haken')}${L('Übernehmen', 'Apply')}</button></div></form>`);
  } catch (f) { melde(f.message); }
}
async function qrFenster() {
  const r = rezept(s.uid); if (!r) return;
  const basis = teilBasis(ausgabe.teilen?.webAdresse, { paket: imPaket() });   /* in der APK nie https://localhost (Klaus 07.12.2026: das andere Handy öffnete sich selbst) */
  if (!basis) { melde(L('Für diese Ausgabe ist keine öffentliche Adresse eingetragen', 'No public address is set for this edition')); return; }
  let link = ''; try { link = await teilLink(zeig(r), basis); } catch { link = ''; }
  if (!link || !passtInQr(link, 'L')) { melde(L('Dieses Rezept ist zu lang für einen QR-Code', 'This recipe is too long for a QR code')); return; }
  s.teil = link; s.teilTitel = zeig(r).name;
  fenster(`<h2 class="imp-kopf">${ic('qr')}<span>${esc(zeig(r).name)}</span></h2><div class="qr-bild" id="qr-bild" title="${L('Mit der Kamera eines anderen Geräts scannen: das Rezept öffnet sich dort im Rezeptbuch. Ohne Bild.', 'Scan with the camera of another device: the recipe opens there in the recipe book. Without picture.')}">${qrSvg(link, { stufe: 'L', groesse: 300, titel: zeig(r).name, sprache: spr() })}</div>
   <div class="reihe">${kannTextTeilen() ? `<button class="knopf akz gross" data-a="qr-teilen">${ic('teilen')}${L('Link teilen', 'Share link')}</button>` : ''}<button class="knopf gross" data-a="qr-kopieren">${ic('kopieren')}${L('Link kopieren', 'Copy link')}</button></div>`);
}

/* ---------- Mehrere Rezepte in einem QR-Code (Klaus 07.12.2026, „#paket=“). Ohne Bilder, wie beim einzelnen Rezept. Ein Code fasst
   höchstens 2953 Bytes (Version 40, Stufe L); was nicht passt, wird nicht gekürzt: das Fenster sagt es und zeigt keinen Code. ---------- */
const PQ = { wahl: new Set(), lauf: 0, stand: null };
const pqBasis = () => teilBasis(ausgabe.teilen?.webAdresse, { paket: imPaket() });
function paketQrFenster() {
  if (!pqBasis()) { melde(L('Für diese Ausgabe ist keine öffentliche Adresse eingetragen', 'No public address is set for this edition')); return; }
  const alle = Z.rezepte.filter(istInhalt), kats = alleKategorien(Z.rezepte, Z.kategorien), katVon = new Map(kats.map((c) => [c.id, c]));
  const vorwahl = s.kat && s.kat !== 'alle' && !s.kat.startsWith('ordner:') ? alle.filter((r) => katVonRezept(r) === s.kat) : [];
  PQ.wahl = new Set(vorwahl.map((r) => r.uid)); PQ.stand = null;
  const reihe = kats.flatMap((c) => alle.filter((r) => katVonRezept(r) === c.id));
  fenster(`<h2 class="imp-kopf">${ic('qr')}<span>${L('Mehrere Rezepte per QR-Code', 'Several recipes by QR code')}</span></h2>
   <p class="ftext">${L('Ohne Bilder. Ein Code fasst je nach Länge etwa 4 bis 8 Rezepte; mehr geht als Sicherung.', 'Without pictures. Depending on length, one code holds about 4 to 8 recipes; for more, use a backup.')}</p>
   <div class="liste pq-liste" id="pq-liste">${reihe.map((r) => `<label class="zeile pq-zeile"><input type="checkbox" class="pq-wahl" value="${esc(r.uid)}"${PQ.wahl.has(r.uid) ? ' checked' : ''}><span>${esc(zeig(r).name)}<small>${katVon.has(katVonRezept(r)) ? esc(katName(katVon.get(katVonRezept(r)))) : ''}</small></span></label>`).join('')}</div>
   <p class="ftext pq-stand" id="pq-stand" role="status"></p>
   <div class="reihe"><button class="knopf akz gross" data-a="pq-zeigen" id="pq-zeigen" disabled>${ic('qr')}${L('QR-Code zeigen', 'Show QR code')}</button></div>`);
  pqPruefen();
}
async function pqPruefen() {
  const lauf = ++PQ.lauf, rz = Z.rezepte.filter((r) => PQ.wahl.has(r.uid)).map(zeig), ort = $('pq-stand'), k = $('pq-zeigen'); if (!ort) return;
  if (!rz.length) { PQ.stand = null; ort.textContent = L('Bitte Rezepte ankreuzen.', 'Please tick some recipes.'); ort.dataset.passt = ''; if (k) k.disabled = true; return; }
  const p = rz.length > PAKET_MAX_REZEPTE ? { passt: false, bytes: 0, max: 0, link: '' } : await paketPruefen(rz, pqBasis(), { stufe: 'L' }); if (lauf !== PQ.lauf || !$('pq-stand')) return;
  PQ.stand = p; ort.dataset.passt = p.passt ? 'ja' : 'nein'; if (k) k.disabled = !p.passt;
  ort.textContent = p.passt ? fuelle(L('{0} Rezepte · {1} % eines QR-Codes', '{0} recipes · {1} % of a QR code'), rz.length, Math.max(1, Math.round(p.bytes / p.max * 100)))
    : fuelle(L('{0} Rezepte passen nicht in einen QR-Code ({1} % zu viel). Bitte weniger ankreuzen oder als Sicherung teilen.', '{0} recipes do not fit into a QR code ({1} % too much). Please tick fewer or share a backup.'), rz.length, p.max ? Math.max(1, Math.round((p.bytes - p.max) / p.max * 100)) : 100);
}
async function pqZeigen() {
  await pqPruefen(); const p = PQ.stand;
  if (!p || !p.passt) { melde(L('Das passt nicht in einen QR-Code', 'This does not fit into a QR code')); return; }
  const n = PQ.wahl.size; s.teil = p.link; s.teilTitel = fuelle(L('{0} Rezepte', '{0} recipes'), n);
  fenster(`<h2 class="imp-kopf">${ic('qr')}<span>${esc(s.teilTitel)}</span></h2><div class="qr-bild" id="qr-bild" data-paket="${n}" title="${L('Mit der Kamera eines anderen Geräts scannen: die Rezepte öffnen sich dort im Rezeptbuch. Ohne Bilder.', 'Scan with the camera of another device: the recipes open there in the recipe book. Without pictures.')}">${qrSvg(p.link, { stufe: 'L', groesse: 300, titel: s.teilTitel, sprache: spr() })}</div>
   <div class="reihe">${kannTextTeilen() ? `<button class="knopf akz gross" data-a="qr-teilen">${ic('teilen')}${L('Link teilen', 'Share link')}</button>` : ''}<button class="knopf gross" data-a="qr-kopieren">${ic('kopieren')}${L('Link kopieren', 'Copy link')}</button></div>`);
}

/* ---------- Ein geteiltes Rezept kommt an (Klaus 07.12.2026). Wie in der alten App ein eigenes Fenster mit „Übernehmen“, aber ein Tipp daneben
   schließt es nicht mehr (dort ging das Rezept so verloren). Auf einem leeren Gerät beginnt das Buch nur mit diesem Rezept. Im Browser unter
   Android steht zusätzlich „In meiner App öffnen“ (eigenes Schema der APK; fehlt die App, kommt Chrome mit ?keine-app hierher zurück). ---------- */
let empfang = null;
const empfangKat = (r) => (alleKategorien(Z.rezepte, Z.kategorien).some((c) => c.id === r.cat) ? r.cat : '');
async function empfangen(adresse, { leer = false, keineApp = false } = {}) {
  if (istPaketLink(adresse)) return empfangenPaket(adresse, { leer, keineApp });
  let r = null; try { r = await ausTeilLink(adresse); } catch { r = null; }
  if (!r || !r.name) { melde(L('Der geteilte Link ließ sich nicht lesen', 'The shared link could not be read')); if (leer) await empfangLeerStart(); return; }
  empfang = { r, leer }; empfangGesehen.add(adresse);
  const app = empfangAppLink(adresse, '#share=', keineApp);
  fenster(`<h2 class="imp-kopf">${ic('teilen')}<span>${L('Rezept empfangen', 'Recipe received')}</span></h2><div id="empfang"><p class="empf-name"><b>${esc(r.name)}</b></p>
   <p class="empf-umfang">${fuelle(L('{0} Zutaten · {1} Schritte', '{0} ingredients · {1} steps'), r.ings.length, r.steps.length)}</p>
   ${keineApp && !imPaket() ? `<p class="empf-hinweis" id="empf-keine-app">${L('Die App ist auf diesem Gerät nicht installiert. Du kannst das Rezept hier im Browser übernehmen.', 'The app is not installed on this device. You can keep the recipe here in the browser.')}</p>` : ''}
   <div class="reihe"><button class="knopf akz gross" data-a="empf-ja">${ic('haken')}${L('Ins Buch übernehmen', 'Add to my book')}</button><button class="knopf gross" data-a="empf-ansehen">${L('Erst ansehen', 'Look first')}</button><button class="knopf" data-a="empf-nein">${L('Nein, danke', 'No, thanks')}</button></div>
   ${app ? `<div class="reihe"><a class="knopf" id="empf-app" href="${esc(app)}">${L('In meiner App öffnen', 'Open in my app')}</a></div>` : ''}</div>`, true);
}
function empfangAppLink(adresse, marke, keineApp) {
  const i = adresse.indexOf(marke), schema = ausgabe.teilen?.schema;
  return !imPaket() && !keineApp && schema && i > 0 && /Android/i.test(navigator.userAgent) ? appLink(adresse, schema, adresse.slice(0, i).split('?')[0] + '?keine-app' + adresse.slice(i)) : '';
}
/* Ein ganzes Paket kommt an: dasselbe Fenster, eine Liste der Namen, „Alle übernehmen“. „Erst ansehen“ gibt es nur beim einzelnen Rezept. */
async function empfangenPaket(adresse, { leer = false, keineApp = false } = {}) {
  let pk = null; try { pk = await ausPaketLink(adresse); } catch { pk = null; }
  if (!pk) { melde(L('Der geteilte Link ließ sich nicht lesen', 'The shared link could not be read')); if (leer) await empfangLeerStart(); return; }
  empfang = { rs: pk.rezepte, leer }; empfangGesehen.add(adresse);
  const app = empfangAppLink(adresse, '#paket=', keineApp);
  fenster(`<h2 class="imp-kopf">${ic('teilen')}<span>${fuelle(L('{0} Rezepte empfangen', '{0} recipes received'), pk.rezepte.length)}</span></h2><div id="empfang" data-paket="${pk.rezepte.length}">
   <ul class="empf-liste">${pk.rezepte.map((r) => `<li>${esc(r.name)}</li>`).join('')}</ul>
   ${keineApp && !imPaket() ? `<p class="empf-hinweis" id="empf-keine-app">${L('Die App ist auf diesem Gerät nicht installiert. Du kannst die Rezepte hier im Browser übernehmen.', 'The app is not installed on this device. You can keep the recipes here in the browser.')}</p>` : ''}
   <div class="reihe"><button class="knopf akz gross" data-a="empf-ja">${ic('haken')}${L('Alle ins Buch übernehmen', 'Add all to my book')}</button><button class="knopf" data-a="empf-nein">${L('Nein, danke', 'No, thanks')}</button></div>
   ${app ? `<div class="reihe"><a class="knopf" id="empf-app" href="${esc(app)}">${L('In meiner App öffnen', 'Open in my app')}</a></div>` : ''}</div>`, true);
}
async function appStartLink() { try { const a = globalThis.Capacitor?.Plugins?.App; return a?.getLaunchUrl ? teilLinkIn((await a.getLaunchUrl())?.url) : ''; } catch { return ''; } }
/* Läuft die APK schon, kommt ein Link über appUrlOpen; derselbe Link wird nur einmal angeboten (er kann beim Kaltstart auch hier ankommen). */
const empfangGesehen = new Set();
function appLinksHoeren() { try { globalThis.Capacitor?.Plugins?.App?.addListener?.('appUrlOpen', (ev) => { const t = teilLinkIn(ev?.url); if (t && !empfangGesehen.has(t)) empfangen(t); }); } catch { /* ohne Hülle nichts zu hören */ } }
async function empfangLeerStart() { await startRezepte(); ergaenze(); sichern(); bilderNachladenPlanen(); zeichne(true); }   /* abgelehnt auf einem leeren Gerät: wie ein gewöhnlicher erster Start */
function empfangUebernehmen() {
  const e = empfang; empfang = null; fensterZu(); if (!e) return;
  const jetzt = new Date().toISOString(), id0 = naechsteId(), neu = (e.rs || [e.r]).map((r, i) => normalisiere({ ...r, cat: empfangKat(r), id: id0 + i, uid: neueUid(), created: jetzt, modified: jetzt }));
  einfuegen({ fassung: 11, rezepte: neu, menu: [], ordner: [], kategorien: leereKategorien(), einkauf: null, plan: null, planPortionen: {}, notizen: null });
}
function empfangAnsehen() {
  const e = empfang; if (!e?.r) return; empfang = null; fensterZu(); const r = e.r;
  s.form = { ...formAus(null), name: r.name, cat: empfangKat(r), servings: r.servings || 4, prepTime: r.prepTime ?? '', ings: (r.ings || []).map(zutatZeile).join('\n'), steps: (r.steps || []).map((x) => x.txt).join('\n\n'), flavors: r.flavors || [] };
  geh('form'); melde(L('Geteiltes Rezept. Bitte prüfen und speichern.', 'Shared recipe. Please check and save.'));
}

/* ---------- Kochansicht: ein Schritt groß, Wischen oder Pfeiltasten, Bildschirm bleibt an ---------- */
const K = { i: 0, kopf: true, wach: null, warKochen: false };
const zeitText = (sek) => `${Math.floor(sek / 60)}:${String(sek % 60).padStart(2, '0')}`;
/* Schritt-Wecker (Klaus 22.12.2026, „Ja, Schritt-Wecker umstellen“): gemerkt wird der Endzeitpunkt in E.schrittUhr = { ende, min, uid, i, klingelt },
   nicht gezählte Ticks – die Restzeit überlebt Neuladen und Schlaf. Zählen und Klingeln übernimmt die Kochuhr (neu/kochuhr.mjs): dieselben Töne,
   derselbe Regler, in der APK das Plugin „Kochuhr“. Das Modul lädt beim ersten Tipp auf den Wecker oder beim Start, wenn einer läuft. */
const schrittLaeuft = () => !!(E.schrittUhr?.ende || E.schrittUhr?.klingelt);
const schrittRest = () => (E.schrittUhr?.ende ? Math.max(0, Math.ceil((E.schrittUhr.ende - Date.now()) / 1000)) : 0);
const schrittHier = (r, i) => !!(E.schrittUhr && schrittLaeuft() && E.schrittUhr.uid === r.uid && E.schrittUhr.i === i);
function kochHtml() {
  const r = zeig(rezept(s.uid)); if (!r || !r.steps.length) return '';
  const i = Math.min(K.i, r.steps.length - 1), x = r.steps[i], f = (s.portion[r.uid] || r.servings) / r.servings;
  const zs = zutatenFuerSchritt(r, i), gs = erkenne(x.txt), min = zeitImSchritt(x.txt);
  const balken = `<div class="k-balken" aria-hidden="true">${r.steps.map((_, n) => `<i class="${n < i ? 'an' : n === i ? 'jetzt' : ''}"></i>`).join('')}</div>`;
  const zut = zs.length ? `<div class="k-zut">${zs.map((z) => `<span><b>${esc([skaliere(z.amt, f), z.unit].filter(Boolean).join(' '))}</b> ${esc(z.name)}</span>`).join('')}</div>` : '';
  const hier = schrittHier(r, i), klingelt = hier && E.schrittUhr.klingelt;
  const wecker = min ? `<button class="k-timer${klingelt ? ' klingelt' : ''}" data-a="wecker" data-min="${min}">${ic('uhr')}<span id="k-zeit" data-schritt-z>${klingelt ? esc(L('Aus', 'Off')) : hier ? zeitText(schrittRest()) : fuelle(L('Wecker {0} Min', 'Timer {0} min'), min)}</span></button>` : '';
  const ger = gs.length ? `<div class="k-geraete">${gs.map((g) => `<span class="gr-k">${geraetSvg(g)}${esc(geraetName(g))}</span>`).join('')}</div>` : '';
  return `<div class="koch" role="dialog" aria-modal="true" aria-label="${L('Kochansicht', 'Cooking view')}">
   ${K.kopf ? `<div class="k-kopf"><button class="rund" data-a="zurueck" aria-label="${L('Kochansicht schließen', 'Close cooking view')}">${ic('x')}</button><span class="k-name">${esc(r.name)}</span>${uhrKnopf('koch')}${K.wach ? `<span class="k-wach"><i></i>${L('bleibt an', 'stays on')}</span>` : ''}<button class="k-klapp" data-a="k-kopf" aria-label="${L('Kopf einklappen', 'Collapse header')}">${ic('hoch')}</button></div>${balken}`
     : `<div class="k-kopf-zu">${balken}${uhrKnopf('koch')}<button class="k-klapp" data-a="k-kopf" aria-label="${L('Kopf ausklappen', 'Expand header')}">${ic('x')}</button></div>`}
   <div class="k-rumpf"><div class="k-inhalt" id="k-inhalt">${r.img ? `<div class="k-bild"><img src="${esc(r.img)}" alt=""></div>` : ''}
     <span class="k-nr">${fuelle(L('Schritt {0} von {1}', 'Step {0} of {1}'), i + 1, r.steps.length)}</span><p class="k-text">${esc(x.txt)}</p>${x.note ? `<p class="k-notiz">${esc(x.note)}</p>` : ''}
     <div class="k-nurschmal">${zut}${wecker}${ger}</div></div>
    <aside class="k-seite"><h3>${L('Für diesen Schritt', 'For this step')}</h3>${zut || `<p class="k-notiz">${L('keine neuen Zutaten', 'no new ingredients')}</p>`}${wecker}${ger ? `<h3>${L('Geräte', 'Equipment')}</h3>${ger}` : ''}</aside></div>
   <div class="k-fuss"><button data-a="k-schritt" data-d="-1" ${i === 0 ? 'disabled' : ''}>${ic('links')}${L('Zurück', 'Back')}</button><button class="vor" data-a="${i === r.steps.length - 1 ? 'zurueck' : 'k-schritt'}" data-d="1">${i === r.steps.length - 1 ? L('Fertig', 'Done') : L('Weiter', 'Next')}${ic(i === r.steps.length - 1 ? 'haken' : 'rechts')}</button></div></div>`;
}
async function wachAn() { try { K.wach = await navigator.wakeLock?.request('screen') || null; } catch { K.wach = null; } if (s.ansicht === 'kochen') kochZeichnen(); }
function wachAus() { try { K.wach?.release(); } catch { /* schon frei */ } K.wach = null; }
function weckerAus() { if (!E.schrittUhr) return; E.schrittUhr = null; sichern(true); UHR.m?.schritt(); }
function kochZeichnen() { $('kochort').innerHTML = s.ansicht === 'kochen' ? kochHtml() : ''; }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && s.ansicht === 'kochen' && !K.wach) wachAn(); });


/* ---------- Einkaufsliste ---------- */
const ekRezept = (p) => rezept(p.uid) || (p.kurz ? { uid: p.uid, img: '', ings: [], ...p.kurz } : null);   /* kurz: jemand anders hat das Gericht auf die gemeinsame Liste gesetzt, das Rezept gibt es hier nicht */
const ekPosten = () => (Z.einkauf?.posten || []).map((p) => ({ rezept: ekRezept(p), portionen: p.portionen })).filter((p) => p.rezept);
const ekOffen = () => { if (!Z.einkauf) return 0; const l = ohneRaus(Z.einkauf, einkaufsliste(ekPosten())); return l.filter((x) => !Z.einkauf.haken[x.schluessel]).length + Z.einkauf.eigene.filter((x) => !Z.einkauf.haken['eig:' + x.id]).length; };
/* Zahlen in der Navi wie im alten Rezeptbuch (Klaus 08.12.2026): Rezepte wie „Alle“ auf der Startseite, Ordner = die Event-Ordner selbst
   (nicht die Rezepte darin, nicht die Kategorien), Notizbuch = alle Notizen. 0 → keine Pille. Eine Quelle je Zahl. */
const rezeptZahl = () => Z.rezepte.filter(istInhalt).length;
const ordnerZahl = () => (Z.ordner || []).length;
const zahlPille = (n) => (n ? ` <span class="zahl">${n}</span>` : '');
const mitZahl = (knopf, n) => (n ? knopf.replace(/<\/button>$/, `<span class="zahl">${n}</span></button>`) : knopf);
/* Läden als eigene Listen (Klaus 21.12.2026, Paket K): jede Zutat gehört einem Laden (Vorgabe: der erste), kann in eine andere
   Warengruppe und an eine eigene Stelle gezogen werden. Die Zuordnung führt der Kern (modell/einkauf: aufteilen, zeileVerschieben …);
   eine Zeile nennt er nur bei ihrem Schlüssel – selbst notierte Posten heißen „eig:<id>“ wie beim Abhaken. */
const ekZeilen = () => [...mengenVonHand(Z.einkauf, ohneRaus(Z.einkauf, einkaufsliste(ekPosten()))), ...(Z.einkauf?.eigene || []).map((x) => ({ schluessel: 'eig:' + x.id, name: x.text, ...(x.preis ? { preis: x.preis } : {}), menge: '', aus: [], gruppe: 'sonstiges', eigen: true }))];
function ekAufraeumen() { if (Z.einkauf) Z.einkauf = zuordnungAufraeumen(Z.einkauf, new Set(ekZeilen().map((x) => x.schluessel)), einkaufsliste(ekPosten()).map((x) => x.schluessel)); }
/* Die Einkaufsliste selbst (Läden als Spalten), Ziehen, Mitscrollen und das Laden-Fenster laden erst mit der Einkaufsliste (oder beim ersten
   Gruppen-Ziehen): neu/einkauf-ziehen.mjs.
   Auf dem Startweg liegt davon nichts (Lighthouse 21.12.2026: mit allem in app.mjs FCP 3,05 → 3,20 s, mit dem Ziehen allein draußen noch 3,15 s). */
/* Neu dazugekommen (Klaus 29.12.2026: „wird rot markiert, sodass er sieht, aha, das ist hinzugekommen“): was ein anderes Gerät auf die Liste gesetzt hat, bis es abgehakt oder gesehen ist. Nur auf diesem Gerät gemerkt. */
const ekNeuZahl = () => { const n = E.ekNeu; if (!n || !Object.keys(n).length) return 0; const da = new Set(ekZeilen().map((x) => x.schluessel)); return Object.keys(n).filter((k) => da.has(k) && !Z.einkauf.haken[k]).length; };
const ekNeuZeigen = () => { document.body.classList.toggle('ek-neu-da', ekNeuZahl() > 0); };
const EKZ = { m: null, laedt: null };
const ekZiehen = () => (EKZ.laedt ||= import('./einkauf-ziehen.mjs').then((m) => m.stilLaden(FASSUNG).then(() => (EKZ.m = m.einkaufZiehen({ L, esc, ic, A, wischFrei: (el, x, y) => !rolltQuer(el) && !amRand(x, y) && !flInZone(x, y), aufraeumen: ekAufraeumen, zurueckMit, Z: () => Z, setzeEinkauf: (e) => { Z.einkauf = e; }, fenster, fensterZu, frage, melde, sichern, zeichne, rezept, ekPosten, ekZeilen, ladenName, ekOffen, frag, mik, jeSprache, E: () => E, spr, neuZahl: ekNeuZahl, sprechenGeht: () => SR.moeglich(), mikro: () => SR.mikro('diktat'), hoeren: (feld, stand, ziel) => (async () => { if (!(await SR.mikro('diktat'))) { (EKZ.m?.sagen || melde)(L('Ohne Mikrofon-Erlaubnis geht es nicht.', 'It does not work without microphone permission.')); return; } diktat(feld, spr(), stand, { beiFehler: (satz) => (EKZ.m?.sagen || melde)(satz), ...SR.diktatWahl(spr(), ziel) }); })(), hoertZu: diktatLaeuft, hoerenAus: diktatAus, abgleich: () => (E.abgleich ? ABG.ui?.lage() || {} : null), druckKnopf: (a) => ZU.druckKnopf(a) })))));
function einkaufHtml() {
  if (EKZ.m) return EKZ.m.html();
  ekZiehen().then(() => { if (s.ansicht === 'einkauf') zeichne(); });
  return `<div class="ueber"><h2 style="font-size:19px">${L('Einkaufsliste', 'Shopping list')}</h2></div>`;
}
/* Der erste Laden heißt im Speicher „Supermarkt“ (Kennung der Reihenfolge); gezeigt wird er in der Sprache der Oberfläche. Eigene Läden bleiben, wie sie heißen. */
const ladenName = (l) => (l === 'Supermarkt' ? L('Supermarkt', 'Supermarket') : l);

/* ---------- Wochenplan ---------- */
const WT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const wtName = (t, i) => (spr() === 'de' ? WT[i] : t.toLocaleDateString(geb(), { weekday: 'short' }));
/* Portionen im Plan (R19): ohne Eintrag gilt die Zahl des Rezepts; ein Event-Ordner trägt die Gästezahl ein. Ein Tipp ändert sie. */
const planPort = (tag, r) => portionenIm(Z.planPortionen, tag, r.uid) || r.servings;
const planPortKnopf = (tag, r) => { const eig = portionenIm(Z.planPortionen, tag, r.uid), n = eig || r.servings;
  return `<button class="w-port ${eig ? 'eig' : ''}" data-a="plan-port" data-tag="${tag}" data-uid="${esc(r.uid)}" aria-label="${esc(fuelle(L('Portionen für „{0}“: {1}. Ändern', 'Servings for “{0}”: {1}. Change'), r.name, n))}">${ic('leute')}<span>${n}</span></button>`; };
/* Quanto costa? im Wochenplan (abwählbar im Rechner): je Gericht der Wert für die geplanten Portionen, darunter die Woche. */
const planKostenWert = (tag, r) => (r.kosten?.plan === false ? null : kostenWert(r, planPort(tag, r)));
const planKosten = (tag, r) => { const w = planKostenWert(tag, r); return w ? `<small class="w-kosten">${esc((w.ungefaehr ? L('ca. ', 'approx. ') : '') + euro(w.summe))}</small>` : ''; };
function planKostenWoche(w) {
  let summe = 0, mit = 0, alle = 0, ung = false;
  for (const t of w.tage) { const tag = tagIso(t); for (const r of (Z.plan[tag] || []).map(rezept).filter(Boolean)) { alle++; const k = planKostenWert(tag, r); if (k) { mit++; summe += k.summe; if (k.ungefaehr || k.fehlen) ung = true; } } }
  if (!mit) return '';
  return `<p class="w-kosten-woche" id="w-kosten-woche">${esc(fuelle(L('Kosten der Woche: {0} · für {1} von {2} Gerichten berechnet', 'Cost of the week: {0} · calculated for {1} of {2} dishes'), (ung ? L('ca. ', 'approx. ') : '') + euro(summe), mit, alle))}</p>`;
}
function planHtml() {
  const w = woche(s.planTag), heute = tagIso(new Date());
  const von = w.tage[0].toLocaleDateString('de-DE', { day: 'numeric', month: w.tage[0].getMonth() === w.tage[6].getMonth() ? undefined : 'long' }), bis = w.tage[6].toLocaleDateString('de-DE', { day: 'numeric', month: 'long' });
  const spanne = spr() === 'de' ? `${von}${von.includes('.') ? '' : '.'} bis ${bis}` : new Intl.DateTimeFormat(geb(), { day: 'numeric', month: 'long' }).formatRange(w.tage[0], w.tage[6]);   /* andere Sprachen: die Spanne, wie das Gebiet sie schreibt */
  const anzahlW = w.tage.reduce((n, t) => n + (Z.plan[tagIso(t)] || []).filter(rezept).length, 0);
  return `<div class="w-kopf"><button class="rund" data-a="plan-woche" data-d="-7" aria-label="${L('Vorige Woche', 'Previous week')}">${ic('links')}</button><strong>${fuelle(L('Woche {0}', 'Week {0}'), w.kw)}<small>${esc(spanne)}</small></strong><button class="rund" data-a="plan-woche" data-d="7" aria-label="${L('Nächste Woche', 'Next week')}">${ic('rechts')}</button></div>
   <div class="w-tage">${w.tage.map((t, i) => { const tag = tagIso(t), rz = (Z.plan[tag] || []).map(rezept).filter(Boolean);
     return `<div class="w-tag ${tag === heute ? 'heute' : ''}"><div class="d"><small>${esc(wtName(t, i))}</small><b>${t.getDate()}</b></div><div class="w-slots">${rz.map((r) => `<div class="w-slot"><button class="w-auf" data-a="rezept" data-uid="${esc(r.uid)}">${r.img ? `<img src="${esc(r.img)}" alt="" loading="lazy">` : `<span class="w-ohne">${ic('karte')}</span>`}<span>${esc(r.name)}${r.prepTime ? `<small>${esc(minText(r.prepTime))}</small>` : ''}${planKosten(tag, r)}</span></button>${planPortKnopf(tag, r)}<button class="w-weg" data-a="plan-weg" data-tag="${tag}" data-uid="${esc(r.uid)}" aria-label="${esc(fuelle(L('{0} aus dem Plan nehmen', 'Remove {0} from the plan'), r.name))}">${ic('x')}</button></div>`).join('')}<button class="w-leer ${rz.length ? 'mehr' : ''}" data-a="plan-waehlen" data-tag="${tag}">${ic('plus')}${rz.length ? L('noch eins', 'one more') : L('Gericht planen', 'Plan a dish')}</button></div></div>`; }).join('')}</div>
   ${planKostenWoche(w)}<div class="reihe" style="margin-top:14px"><button class="knopf ${anzahlW ? 'akz' : ''}" data-a="plan-einkauf" ${anzahlW ? '' : 'disabled'}>${ic('einkauf')}${L('Einkaufsliste für die Woche', 'Shopping list for the week')}</button><button class="knopf" data-a="plan-heute">${L('Heute', 'Today')}</button>${anzahlW ? ZU.druckKnopf('plan-drucken') : ''}${ZU.planKnopf()}</div>`;
}
function planWahlFenster(tag, uidFest) {
  if (uidFest) { const w = woche(new Date()), w2 = woche(new Date(Date.now() + 7 * 864e5));
    fenster(`<h2>${L('Wann kochen?', 'When to cook?')}</h2><div class="tagwahl">${[...w.tage, ...w2.tage].filter((t) => tagIso(t) >= tagIso(new Date())).map((t) => `<button class="chip" data-a="plan-setzen" data-tag="${tagIso(t)}" data-uid="${esc(uidFest)}">${esc(t.toLocaleDateString(geb(), { weekday: 'short', day: 'numeric', month: 'numeric' }))}</button>`).join('')}</div>`); return; }
  const alle = Z.rezepte.filter(istInhalt);
  fenster(`<h2>${L('Gericht planen', 'Plan a dish')}</h2><div class="wahl-liste">${alle.map((r) => `<button class="zeile" data-a="plan-setzen" data-tag="${tag}" data-uid="${esc(r.uid)}">${r.img ? `<img src="${esc(r.img)}" alt="" loading="lazy">` : ic('karte')}<span>${esc(r.name)}</span></button>`).join('') || `<p>${L('Noch keine Rezepte im Buch.', 'No recipes in the book yet.')}</p>`}</div>`);

}

/* ---------- Kategorien verwalten ---------- */
const EMOJI = '🥗 🍜 🍲 🐟 🥦 🍰 🍮 🍷 🥤 🍹 🍸 🍋 ☕ 🍶 🫙 🥨 🍢 🍣 🍕 🍝 🍔 🌮 🥘 🍛 🥩 🍗 🥓 🧀 🥚 🥞 🧇 🍞 🥐 🥖 🥔 🥕 🌽 🍅 🍆 🥑 🌶 🧄 🧅 🍄 🥜 🍎 🍓 🍒 🍑 🍍 🥭 🍌 🍇 🍪 🧁 🍫 🍦 🍯 🫖 🍵 🥛 🧃 🍺 🎄 🎂 ❤️ ⭐ 🔥 ❄️ 👶 👵'.split(' ');
function kategorienHtml() {
  const kats = alleKategorien(Z.rezepte, Z.kategorien), aus = (Z.kategorien.ausgeblendet || []).filter((id) => !kats.some((c) => c.id === id)).map((id) => KATEGORIEN_FEST.find((c) => c.id === id)).filter(Boolean);
  return `<div class="ueber"><h2 style="font-size:19px">${L('Kategorien', 'Categories')}</h2>${frag(L('Namen und Zeichen kannst du frei ändern; ein leeres Namensfeld heißt Vorgabe. Zum Ordnen eine Zeile am Griff lange drücken oder mit der Maus ziehen. Eine Kategorie mit Rezepten fragt beim Löschen, wohin die Rezepte sollen. Ein eigener Name gilt in allen Sprachen.', 'You can change names and symbols freely; an empty name field means the default. To reorder, long-press a row at the handle or drag it with the mouse. A category with recipes asks on deletion where the recipes should go. A name of your own applies in all languages.'))}</div>
   ${(() => { const offen = kats.filter((c) => ['ohne', 'unbekannt'].includes(c.art)).reduce((m, c) => m + anzahl(Z.rezepte, c.id), 0); return offen ? `<p class="hinweis" id="kat-offen">${esc(fuelle(L('{0} Rezepte haben keine oder eine unbekannte Kategorie. Mit dem Pfeil-Knopf ordnest du alle auf einmal zu, einzeln über „Kategorie“ am Rezept.', '{0} recipes have no or an unknown category. Use the arrow button to assign them all at once, one by one via “Category” at the recipe.'), offen))}</p>` : ''; })()}
   <div class="liste" id="kat-liste">${kats.map((c) => { const n = anzahl(Z.rezepte, c.id), eig = Z.kategorien.namen?.[c.id]?.name || '';
     return `<div class="kat-zeile" data-kid="${esc(c.id)}"><span class="griff" aria-hidden="true" title="${L('Zum Verschieben lange drücken oder ziehen', 'Long-press or drag to move')}">${ic('griff')}</span><button class="kat-zeichen" data-a="kat-emoji" data-kid="${esc(c.id)}" aria-label="${L('Bild oder Zeichen ändern', 'Change picture or symbol')}">${katSticker(c)}</button>
      ${c.art === 'ohne' ? `<span class="kat-fest">${esc(katName(c))}</span>` : `<input class="feld kat-name" data-kid="${esc(c.id)}" value="${esc(c.art === 'eigen' && !eig ? c.de : eig)}" placeholder="${esc(jeSprache(c) || c.id)}" aria-label="${esc(fuelle(L('Name der Kategorie {0}', 'Name of the category {0}'), katName(c)))}" autocomplete="off">`}
      <small>${n}</small>${n && ['ohne', 'unbekannt', 'fremd'].includes(c.art) ? `<button class="rund" data-a="kat-alle" data-kid="${esc(c.id)}" aria-label="${esc(fuelle(L('Alle {0} Rezepte aus „{1}“ einer Kategorie zuordnen', 'Assign all {0} recipes from “{1}” to a category'), n, katName(c)))}" title="${esc(L('Alle zuordnen', 'Assign all'))}">${ic('pfeile')}</button>` : ''}${c.art === 'ohne' ? '<span style="width:34px"></span>' : `<button class="rund" data-a="kat-weg" data-kid="${esc(c.id)}" aria-label="${esc(fuelle(L('Kategorie {0} löschen', 'Delete category {0}'), katName(c)))}">${ic('muell')}</button>`}</div>`; }).join('')}</div>
   <div class="reihe" style="margin-top:12px"><button class="knopf akz" data-a="kat-neu">${ic('plus')}${L('Neue Kategorie', 'New category')}</button></div>
   ${aus.length ? `<div class="gruppe"><h3>${L('Ausgeblendet', 'Hidden')}</h3><div class="liste">${aus.map((c) => `<button class="zeile" data-a="kat-zurueck" data-kid="${esc(c.id)}">${ic('plus')}<span>${esc(jeSprache(c))}<small>${L('wieder zeigen', 'show again')}</small></span></button>`).join('')}</div></div>` : ''}`;
}
/* Klaus 27.11.: eine Kategorie aus der Leiste heraus umbenennen oder ALLE ihre Rezepte auf einmal in eine andere (auch eine neue)
   Kategorie legen – statt jedes Rezept einzeln umzustellen. Ein Ordner bleibt dabei, wo er ist. */
function katBearbeiten(id) {
  const kats = alleKategorien(Z.rezepte, Z.kategorien), c = kats.find((k) => k.id === id); if (!c) return;
  const n = anzahl(Z.rezepte, id), name = katName(c), ziele = kats.filter((k) => k.art !== 'ohne' && k.id !== id);
  fenster(`<h2><span class="kat-zeichen">${katSticker(c)}</span> ${esc(name)} <small>${n}</small></h2>
   ${c.art === 'ohne' ? '' : `<h3>${L('Umbenennen', 'Rename')}</h3><form class="suche" data-form="kat-umbenennen" data-kid="${esc(id)}">${ic('stift')}<input name="n" value="${esc(name)}" autocomplete="off" enterkeyhint="done" aria-label="${L('Neuer Name', 'New name')}"><button class="knopf akz">${L('Speichern', 'Save')}</button></form>`}
   ${n ? `<h3 style="margin-top:14px">${esc(fuelle(L('Alle {0} Rezepte verschieben nach …', 'Move all {0} recipes to …'), n))}</h3><div class="wahl-liste" id="kat-alle-ziele">${ziele.map((k) => `<button class="zeile" data-a="kat-alle-ziel" data-kid="${esc(id)}" data-ziel="${esc(k.id)}"><span class="kat-zeichen">${katSticker(k)}</span><span>${esc(katName(k))}</span></button>`).join('')}
    ${c.art === 'ohne' ? '' : `<button class="zeile" data-a="kat-alle-ziel" data-kid="${esc(id)}" data-ziel="">${ic('frage')}<span>${L('ohne Kategorie', 'no category')}</span></button>`}</div>
    <form class="suche" data-form="kat-alle-neu" data-kid="${esc(id)}" style="margin-top:10px">${ic('plus')}<input name="n" placeholder="${L('Neue Kategorie anlegen und alle dorthin', 'Create a new category and move all there')}" autocomplete="off" enterkeyhint="done" aria-label="${L('Neue Kategorie', 'New category')}"></form>` : ''}
   <div class="reihe" style="margin-top:14px"><button class="chip" data-a="geh" data-zu="kategorien">${ic('stift')}${L('Alle Kategorien verwalten', 'Manage all categories')}</button></div>`);
}
function katWahlFenster(titel, ohneId, aktion, uid = '') {
  const kats = alleKategorien(Z.rezepte, Z.kategorien).filter((c) => c.art !== 'ohne' && c.id !== ohneId);
  fenster(`<h2>${esc(titel)}</h2><div class="wahl-liste">${kats.map((c) => `<button class="zeile" data-a="${aktion}" data-ziel="${esc(c.id)}" data-kid="${esc(ohneId || '')}" data-uid="${esc(uid)}"><span class="kat-zeichen">${katSticker(c)}</span><span>${esc(katName(c))}</span></button>`).join('')}
    <button class="zeile" data-a="${aktion}" data-ziel="" data-kid="${esc(ohneId || '')}" data-uid="${esc(uid)}">${ic('frage')}<span>${L('ohne Kategorie', 'no category')}</span></button></div>
    ${aktion === 'kat-setzen' ? `<form class="suche" data-form="kat-neu-zu" style="margin-top:10px">${ic('plus')}<input name="n" placeholder="${L('Neue Kategorie anlegen', 'Create new category')}" autocomplete="off" aria-label="${L('Neue Kategorie', 'New category')}"></form>` : ''}`);
}

/* ---------- Ordner (Kern: modell/ordner.mjs): eigene Sammlungen neben den Kategorien. Ein Ordner frisst die Kategorie nicht. ---------- */
const ORD_ERKL = () => L('Event-Ordner sind eigene Sammlungen neben den Kategorien, zum Beispiel „Hochzeit von Jonas und Lisa“. Ein Rezept liegt in höchstens einem Event-Ordner und behält seine Kategorie. Wird ein Event-Ordner gelöscht, bleiben die Rezepte.', 'Event folders are your own collections next to the categories, e.g. “Jonas and Lisa’s wedding”. A recipe is in one event folder at most and keeps its category. If an event event folder is deleted, the recipes stay.');
/* Einordnen (Klaus 25.11.): EIN Fenster für Kategorie und Ordner. Ein Tipp setzt sofort, das Fenster bleibt offen, damit beides in einem Gang geht. */
function einordnenFenster(uid) {
  const r = rezept(uid); if (!r) return; const kJetzt = katVonRezept(r), oJetzt = ordnerVonRezept(r, Z.ordner);
  const kats = alleKategorien(Z.rezepte, Z.kategorien).filter((c) => c.art !== 'ohne'), haken = (an) => (an ? ic('haken', 'pf') : '');
  fenster(`<h2 class="imp-kopf"><span>${L('Einordnen', 'Organise')}<small>${esc(zeig(r).name)}</small></span><button class="rund" data-a="fenster-zu" aria-label="${L('Schließen', 'Close')}">${ic('x')}</button></h2>
   <p class="ein-satz">${L('Die Kategorie sagt, was es ist. Ein Event-Ordner ist eine eigene Sammlung quer dazu, z. B. „Hochzeit von Jonas und Lisa“; jedes Gericht bleibt in seiner Kategorie.', 'The category says what it is. An event event folder is a separate collection across it, e.g. “Jonas and Lisa’s wedding”; every dish stays in its category.')}</p>
   <h3 class="ein-h">${L('Kategorie', 'Category')}</h3><div class="wahl-liste" id="ein-kat">${kats.map((c) => `<div class="ein-kzeile"><button class="kat-zeichen ein-kbild" data-a="ein-bild" data-kid="${esc(c.id)}" data-uid="${esc(uid)}" aria-label="${esc(fuelle(L('Bild oder Zeichen von „{0}“ ändern', 'Change the picture or symbol of “{0}”'), katName(c)))}" title="${esc(L('Bild oder Zeichen ändern', 'Change picture or symbol'))}">${katSticker(c)}</button><button class="zeile" data-a="ein-kat" data-ziel="${esc(c.id)}" data-uid="${esc(uid)}" aria-pressed="${c.id === kJetzt}"><span>${esc(katName(c))}</span>${haken(c.id === kJetzt)}</button></div>`).join('')}
    <div class="ein-kzeile"><span class="ein-kbild" aria-hidden="true">${ic('frage')}</span><button class="zeile" data-a="ein-kat" data-ziel="" data-uid="${esc(uid)}" aria-pressed="${kJetzt === KAT_OHNE}"><span>${L('ohne Kategorie', 'no category')}</span>${haken(kJetzt === KAT_OHNE)}</button></div></div>
   <form class="suche" data-form="ein-kat-neu" data-uid="${esc(uid)}" style="margin-top:8px">${ic('plus')}<input name="n" placeholder="${L('Neue Kategorie anlegen', 'Create new category')}" autocomplete="off" enterkeyhint="done" aria-label="${L('Neue Kategorie', 'New category')}"><button type="submit" class="ein-ok" aria-label="${L('Anlegen', 'Create')}" title="${L('Anlegen', 'Create')}">${ic('haken')}</button></form>
   <h3 class="ein-h ein-ord">${L('Event-Ordner (optional)', 'Event folder (optional)')}</h3><div class="wahl-liste" id="ein-ord">${Z.ordner.map((o) => { const an = String(o.id) === oJetzt; return `<div class="ein-ozeile"><button class="zeile" data-a="ein-ord" data-oid="${an ? '' : esc(o.id)}" data-uid="${esc(uid)}" aria-pressed="${an}">${o.ico ? `<span class="kat-zeichen" aria-hidden="true">${esc(o.ico)}</span>` : ic('ordner')}<span>${esc(ordTitel(o))}</span>${haken(String(o.id) === oJetzt)}</button>${an ? `<button class="rund ein-ox" data-a="ein-ord" data-oid="" data-uid="${esc(uid)}" aria-label="${esc(fuelle(L('Rezept aus „{0}“ nehmen', 'Take the recipe out of “{0}”'), ordTitel(o)))}" title="${esc(L('Rezept herausnehmen', 'Take the recipe out'))}">${ic('x')}</button>` : ''}</div>`; }).join('')}</div>
   <form class="suche" data-form="ein-ord-neu" data-uid="${esc(uid)}" style="margin-top:8px">${ic('plus')}<input name="n" placeholder="${L('Neuer Event-Ordner, z. B. Hochzeit von Jonas und Lisa', 'New event folder, e.g. Jonas and Lisa’s wedding')}" autocomplete="off" enterkeyhint="done" aria-label="${L('Neuer Event-Ordner', 'New event folder')}"><button type="submit" class="ein-ok" aria-label="${L('Anlegen', 'Create')}" title="${L('Anlegen', 'Create')}">${ic('haken')}</button></form>`);
}
const einKat = (uid, ziel) => { Z.rezepte = Z.rezepte.map((r) => (r.uid === uid ? { ...r, cat: ziel } : r)); sichern(); zeichne(); einordnenFenster(uid); melde(L('Kategorie geändert', 'Category changed')); };
const einOrd = (uid, oid) => { const o = findeOrdner(Z.ordner, oid); Z.rezepte = legeIn(Z.rezepte, Z.ordner, uid, oid); sichern(); zeichne(); einordnenFenster(uid); melde(o ? fuelle(L('Liegt jetzt im Event-Ordner „{0}“', 'Now in the event folder “{0}”'), ordTitel(o)) : L('Rezept aus dem Event-Ordner genommen', 'Recipe taken out of the event folder')); };
function ordnerWahlFenster(uid) {
  const r = rezept(uid); if (!r) return; const jetzt = ordnerVonRezept(r, Z.ordner);
  fenster(`<h2>${L('In einen Event-Ordner legen', 'Put into an event event folder')} ${frag(ORD_ERKL())}</h2><div class="wahl-liste" id="ord-wahl">${Z.ordner.map((o) => `<button class="zeile" data-a="ordner-setzen" data-oid="${esc(o.id)}" data-uid="${esc(uid)}" aria-pressed="${String(o.id) === jetzt}">${o.ico ? `<span class="kat-zeichen" aria-hidden="true">${esc(o.ico)}</span>` : ic('ordner')}<span>${esc(ordTitel(o))}</span>${String(o.id) === jetzt ? ic('haken', 'pf') : ''}</button>`).join('')}
    ${jetzt ? `<button class="zeile" data-a="ordner-setzen" data-oid="" data-uid="${esc(uid)}">${ic('x')}<span>${L('Rezept aus dem Event-Ordner nehmen', 'Take the recipe out of the event folder')}</span></button>` : ''}</div>
    <form class="suche" data-form="ordner-neu-zu" data-uid="${esc(uid)}" style="margin-top:10px">${ic('plus')}<input name="n" placeholder="${L('Neuer Event-Ordner, z. B. Hochzeit von Jonas und Lisa', 'New event folder, e.g. Jonas and Lisa’s wedding')}" autocomplete="off" aria-label="${L('Neuer Event-Ordner', 'New event folder')}"></form>`);
}

/* ---------- Explorer „Ordner“ (Klaus 25.11., R3/R9): alle Kategorien und Ordner als Baum, wie „Meine Ordner“ der alten App ----------
   Eine Kategorie zeigt die Rezepte, die in keinem Ordner liegen (wer in einem Ordner liegt, steht nur dort; die Zahl daneben sagt es).
   Ziehen am Griff (Finger: lange drücken; Maus: ziehen): ein Rezept auf eine Kategorie setzt r.cat und nimmt es aus dem Ordner, auf einen
   Ordner setzt es r.folder (die Kategorie bleibt). Eine Gruppe am Griff ihrer Kopfzeile ordnet die Kategorien bzw. Ordner um.
   Mehrere auf einmal: „Auswählen“, Haken setzen, „Verschieben nach …“. Breiter Schirm: Baum links, Rezept rechts. */
const BAUM_ERKL = () => L('Hier stehen alle Kategorien und Event-Ordner mit ihren Rezepten. Ein Tipp auf die Zeile klappt sie auf, ein Tipp auf ein Rezept öffnet es. Zum Verschieben ein Rezept am Griff lange drücken (mit der Maus: ziehen) und auf eine Kategorie oder einen Event-Ordner legen; eine ganze Kategorie oder einen Event-Ordner verschiebst du am Griff der Kopfzeile. Mehrere auf einmal: „Auswählen“, Haken setzen, „Verschieben nach …“. Ein Rezept in einem Event-Ordner behält seine Kategorie und steht im Baum nur beim Event-Ordner.', 'Here are all categories and event folders with their recipes. A tap on the row opens it, a tap on a recipe opens the recipe. To move, long-press a recipe at its handle (with the mouse: drag) and drop it on a category or an event event folder; move a whole category or event folder at the handle of its header. Several at once: “Select”, tick, “Move to …”. A recipe in an event event folder keeps its category and appears in the tree only under the event folder.');
const bzKey = (art, id) => (art === 'kat' ? 'k:' : 'o:') + id;
function baumGruppen() {
  const q = s.baum.q.trim().toLowerCase(), alle = Z.rezepte.filter(istInhalt);
  const passt = (r) => !q || zeig(r).name.toLowerCase().includes(q) || String(r.name || '').toLowerCase().includes(q);
  const kats = alleKategorien(Z.rezepte, Z.kategorien).map((c) => { const eig = alle.filter((r) => katVonRezept(r) === c.id), frei = eig.filter((r) => !ordnerVonRezept(r, Z.ordner));
    return { art: 'kat', id: c.id, c, name: katName(c), alle: frei, rz: frei.filter(passt), imOrdner: eig.length - frei.length }; });
  const ords = ordUebersicht(Z.rezepte, Z.ordner).map((o) => { const rs = imOrdner(Z.rezepte, Z.ordner, o.id); return { art: 'ord', id: String(o.id), o, name: ordTitel(o), alle: rs, rz: rs.filter(passt) }; });
  return { q, kats, ords };
}
function baumHtml() {
  const g = baumGruppen(), alleAuf = [...g.kats, ...g.ords].every((x) => s.baum.auf.has(bzKey(x.art, x.id)));
  return `<div class="ueber"><h2 style="font-size:19px">${L('Ordner', 'Folders')}</h2>${frag(BAUM_ERKL())}</div>
   <form class="suche bz-suche" data-form="baum-suche" role="search">${ic('suche')}<input id="baumfeld" name="q" value="${esc(s.baum.q)}" placeholder="${L('Im Baum suchen …', 'Search the tree …')}" aria-label="${L('Im Baum suchen', 'Search the tree')}" autocomplete="off" enterkeyhint="search"><button type="button" id="baum-x" data-a="baum-suche-leer" aria-label="${L('Eingabe löschen', 'Clear input')}" ${s.baum.q ? '' : 'hidden'}>${ic('x')}</button></form>
   <div class="reihe bz-knoepfe"><button class="chip" data-a="baum-ordner-neu">${ic('plus')}${L('Neuer Event-Ordner', 'New event folder')}</button><button class="chip" data-a="geh" data-zu="kategorien">${ic('stift')}${L('Kategorien umbenennen', 'Rename categories')}</button><button class="chip" data-a="baum-alle" aria-pressed="${alleAuf}">${ic(alleAuf ? 'hoch' : 'rechts')}${alleAuf ? L('Alle einklappen', 'Collapse all') : L('Alle aufklappen', 'Expand all')}</button><button class="chip" data-a="baum-wahl" aria-pressed="${!!s.baum.wahl}">${ic('haken')}${L('Auswählen', 'Select')}</button>${s.baum.wahl ? (() => { const alle = baumAlleUids(), an = alle.length > 0 && alle.every((u) => s.baum.wahl.has(u)); return `<button class="chip bz-alle-wahl" data-a="baum-alle-haken" aria-pressed="${an}" aria-label="${an ? L('Alle abwählen', 'Deselect all') : L('Alle auswählen', 'Select all')}"><span class="bz-haken" aria-hidden="true">${an ? ic('haken') : ''}</span>${L('Alle', 'All')}</button>`; })() : ''}<button class="chip" data-a="doppel-buch" title="${esc(L('Sucht im ganzen Buch nach doppelten Rezepten, auch nach einer deutschen und einer englischen Fassung desselben Rezepts', 'Looks through the whole book for duplicate recipes, including a German and an English version of the same recipe'))}">${ic('suche')}${L('Doppelte suchen', 'Find duplicates')}</button></div>
   <div id="baum-rest">${baumRest(g)}</div>${s.baum.wahl ? baumWahlLeiste() : ''}`;
}
function baumRest(g = baumGruppen()) {
  const kats = g.q ? g.kats.filter((x) => x.rz.length) : g.kats, ords = g.q ? g.ords.filter((x) => x.rz.length) : g.ords;
  if (g.q && !kats.length && !ords.length) return `<div class="leer"><p>${fuelle(L('Nichts gefunden für „{0}“.', 'Nothing found for “{0}”.'), esc(g.q))}</p></div>`;
  /* leere Kategorien (Klaus 25.11.): eingeklappt hinter einer Zeile, nicht versteckt – man muss noch Rezepte hineinziehen können */
  const leer = g.q ? [] : kats.filter((x) => !x.alle.length && !x.imOrdner), voll = kats.filter((x) => !leer.includes(x));
  const leerZeile = leer.length ? `<button class="bz-leere" data-a="baum-leere" aria-expanded="${!!s.baum.leere}">${ic('rechts', 'bz-pf')}${esc(fuelle(L('+ {0} leere Kategorien', '+ {0} empty categories'), leer.length))}</button>` : '';
  /* Klaus 26.11.: wie im Explorer – „Event-Ordner“ und „Kategorien“ sind zwei Äste, beim Öffnen zugeklappt; die Event-Ordner stehen
     oben (sie sind klein und kommen und gehen), die Folge lässt sich mit dem Griff am Ast umstellen (E.baumFolge). Bei einer Suche sind beide offen. */
  const teilAuf = (t) => !!g.q || (s.baum.teilAuf || new Set()).has(t);
  const kopf = (t, titel, n) => `<div class="bz-teilkopf" data-teil="${t}"><span class="griff bz-tgriff" data-teil="${t}" aria-hidden="true" title="${L('Zum Verschieben ziehen', 'Drag to move')}">${ic('griff')}</span><button class="bz-teil" data-a="baum-teil" data-teil="${t}" aria-expanded="${teilAuf(t)}">${ic('rechts', 'bz-pf')}${titel} <small>${n}</small></button></div>`;
  const katBlock = `<section class="bz-block" data-block="kat">${kopf('kat', L('Kategorien', 'Categories'), voll.length)}${teilAuf('kat') ? `<div class="bz-baum" data-teil="kat">${voll.map((x) => baumGruppe(x, g.q)).join('')}${s.baum.leere ? leer.map((x) => baumGruppe(x, g.q)).join('') : ''}</div>${leerZeile}` : ''}</section>`;
  const ordInhalt = ords.map((x) => baumGruppe(x, g.q)).join('') || `<p class="quelle" id="bz-ord-leer">${g.q ? '' : L('Noch kein Event-Ordner. „Neuer Event-Ordner“ legt einen an; danach Rezepte hineinziehen.', 'No event folder yet. “New event folder” creates one; then drag recipes into it.')}</p>`;
  const ordBlock = `<section class="bz-block" data-block="ord">${kopf('ord', L('Event-Ordner', 'Event folders'), ords.length)}${teilAuf('ord') ? `<div class="bz-baum" data-teil="ord">${ordInhalt}</div>` : ''}</section>`;
  return (E.baumFolge === 'kat-ord' ? [katBlock, ordBlock] : [ordBlock, katBlock]).join('');
}
function baumGruppe(x, q) {
  /* Klaus 25.11.: wie die alte Liste – gleich da ändern, wo es steht: Name im Feld, Tipp aufs Bild ändert das Bild, Müll löscht, Pfeile ordnen zu. Kein Zwischenfenster. */
  const k = bzKey(x.art, x.id), auf = !!q || s.baum.auf.has(k), kat = x.art === 'kat', n = x.alle.length;
  const zeichen = kat ? katSticker(x.c) : istEvent(x.o) ? ic('plan') : x.o.bild ? `<img class="sticker" src="${esc(x.o.bild)}" alt="" loading="lazy">` : x.o.ico ? `<span aria-hidden="true">${esc(x.o.ico)}</span>` : ic('ordner');
  const zahl = (n === 1 ? L('1 Rezept', '1 recipe') : fuelle(L('{0} Rezepte', '{0} recipes'), n)) + (kat && x.imOrdner ? ' · ' + fuelle(L('+{0} in Event-Ordnern', '+{0} in event folders'), x.imOrdner) : '') + (!kat && istEvent(x.o) ? evKurz(x.o.event) : '');
  const eig = kat ? Z.kategorien.namen?.[x.id]?.name || '' : '';
  const feld = !kat ? `<input class="feld ord-name" data-oid="${esc(x.id)}" value="${esc(ordnerName(x.o))}" placeholder="${L('Name des Event-Ordners', 'Event folder name')}" aria-label="${L('Name des Event-Ordners', 'Event folder name')}" autocomplete="off">`
    : x.c.art === 'ohne' ? `<span class="kat-fest">${esc(x.name)}</span>` : `<input class="feld kat-name" data-kid="${esc(x.id)}" value="${esc(x.c.art === 'eigen' && !eig ? x.c.de : eig)}" placeholder="${esc(jeSprache(x.c) || x.c.id)}" aria-label="${esc(fuelle(L('Name der Kategorie {0}', 'Name of the category {0}'), x.name))}" autocomplete="off">`;
  const bild = kat ? `<button class="kat-zeichen" data-a="kat-emoji" data-kid="${esc(x.id)}" aria-label="${L('Bild oder Zeichen ändern', 'Change picture or symbol')}">${zeichen}</button>` : `<span class="kat-zeichen">${zeichen}</span>`;
  const knoepfe = kat
    ? (n + x.imOrdner && ['ohne', 'unbekannt', 'fremd'].includes(x.c.art) ? `<button class="chip bz-alle" data-a="kat-alle" data-kid="${esc(x.id)}" aria-label="${esc(fuelle(L('Alle {0} Rezepte aus „{1}“ einer Kategorie zuordnen', 'Assign all {0} recipes from “{1}” to a category'), n + x.imOrdner, x.name))}">${esc(L('Alle zuordnen →', 'Assign all →'))}</button>` : '')
      + (x.c.art === 'ohne' ? '<span class="bz-platz"></span>' : `<button class="rund" data-a="kat-weg" data-kid="${esc(x.id)}" aria-label="${esc(fuelle(L('Kategorie {0} löschen', 'Delete category {0}'), x.name))}">${ic('muell')}</button>`)
    : `<button class="rund" data-a="ordner-weg" data-oid="${esc(x.id)}" aria-label="${esc(fuelle(L('Event-Ordner „{0}“ löschen', 'Delete event folder “{0}”'), x.name))}">${ic('muell')}</button>`;
  return `<section class="bz-gruppe" data-art="${x.art}" data-id="${esc(x.id)}" data-g="${esc(k)}" data-name="${esc(x.name)}"><div class="bz-kopf">${q ? '' : `<span class="griff bz-ggriff" aria-hidden="true" title="${L('Zum Verschieben lange drücken oder ziehen', 'Long-press or drag to move')}">${ic('griff')}</span>`}${bild}<span class="bz-name">${feld}<button class="bz-zahl" data-a="baum-auf" data-g="${esc(k)}" tabindex="-1">${esc(zahl)}</button></span><button class="bz-auf" data-a="baum-auf" data-g="${esc(k)}" aria-expanded="${auf}" aria-label="${esc(auf ? fuelle(L('„{0}“ zuklappen', 'Collapse “{0}”'), x.name) : fuelle(L('„{0}“ aufklappen', 'Expand “{0}”'), x.name))}">${ic('rechts', 'bz-pf')}</button>${knoepfe}</div>${kat ? '' : evBand(x, auf && !q)}
   ${auf ? `<div class="bz-rezepte">${x.rz.map((r) => baumZeile(r)).join('') || `<p class="bz-leer">${L('Keine Rezepte. Zieh eines hierher.', 'No recipes. Drag one here.')}</p>`}</div>` : ''}</section>`;
}
/* ---------- Event-Ordner (Klaus 25.11., R19; Kern: modell/ordner.mjs) ----------
   Ein Ordner wird zum Anlass, wenn er ein Datum und Gäste bekommt; der Name ist der Anlass („Hochzeit von Jonas und Lisa“).
   Das Band steht direkt unter der Kopfzeile, auch zugeklappt: Datum und Gäste ändert man da, wo sie stehen. Daneben:
   In den Kalender (alle Gerichte an dem Tag, in Gängen nach Kategorie, Portionen = Gäste) · Einkaufsliste (mit Gästezahl) ·
   Menükarte drucken. Ändert sich der Ordner danach, bleibt der Kalender; am Band steht „Kalender abgleichen“. */
const evStand = () => ({ rezepte: Z.rezepte, ordner: Z.ordner, plan: Z.plan, portionen: Z.planPortionen });
const katFolge = () => alleKategorien(Z.rezepte, Z.kategorien).map((c) => c.id);
const evTag = (iso, lang = false) => new Date(iso + 'T12:00').toLocaleDateString(geb(), lang ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } : { weekday: 'short', day: 'numeric', month: 'numeric', year: 'numeric' });
const gaesteText = (n) => (n === 1 ? L('1 Gast', '1 guest') : fuelle(L('{0} Gäste', '{0} guests'), n));
const evKurz = (e) => (e.datum ? ' · ' + evTag(e.datum) : '') + (e.gaeste ? ' · ' + gaesteText(e.gaeste) : '');
function evBand(x, auf) {
  const o = x.o, id = esc(x.id), n = x.alle.length;
  if (!istEvent(o)) return auf ? `<div class="bz-event aus"><button class="chip" data-a="ev-an" data-oid="${id}">${ic('plan')}${L('Als Anlass planen: Datum und Gäste', 'Plan as an occasion: date and guests')}</button></div>` : '';
  const e = o.event, ab = evAbgleich(evStand(), x.id), drin = !!e.kalender;
  const kal = ab?.offen ? `<button class="chip akz" data-a="ev-abgleich" data-oid="${id}">${ic('pfeile')}${L('Kalender abgleichen', 'Update calendar')}</button>`
    : drin ? `<button class="chip" data-a="ev-zum-plan" data-oid="${id}">${ic('haken')}${L('Im Kalender · ansehen', 'In the calendar · view')}</button>`
    : `<button class="chip ${e.datum && n ? 'akz' : ''}" data-a="ev-kalender" data-oid="${id}" ${e.datum && n ? '' : 'disabled'}>${ic('plan')}${L('In den Kalender übernehmen', 'Add to the calendar')}</button>`;
  return `<div class="bz-event" data-oid="${id}"><div class="ev-felder"><label class="ev-feld"><span>${L('Datum', 'Date')}</span><input type="date" class="feld ev-datum" data-oid="${id}" value="${esc(e.datum || '')}"></label>
    <label class="ev-feld"><span>${L('Gäste', 'Guests')}</span><input type="number" min="1" max="999" step="1" inputmode="numeric" class="feld ev-gaeste" data-oid="${id}" value="${e.gaeste || ''}" placeholder="–"></label>
    <button class="rund" data-a="ev-weg" data-oid="${id}" aria-label="${esc(fuelle(L('„{0}“ ist kein Anlass mehr (der Kalender bleibt)', '“{0}” is no longer an occasion (the calendar stays)'), x.name))}" title="${esc(L('Kein Anlass mehr', 'No longer an occasion'))}">${ic('x')}</button></div>
    <div class="reihe ev-knoepfe">${kal}<button class="chip" data-a="ev-einkauf" data-oid="${id}" ${n ? '' : 'disabled'}>${ic('einkauf')}${L('Einkaufsliste', 'Shopping list')}</button><button class="chip" data-a="ev-karte" data-oid="${id}" ${n ? '' : 'disabled'}>${ic('drucken')}${L('Menükarte', 'Menu card')}</button></div></div>`;
}
/* Datum oder Gäste geändert: speichern und neu zeichnen; der Fokus bleibt in dem Feld, in das man gerade gewechselt ist. */
function evFeld(f) {
  const id = f.dataset.oid; Z.ordner = eventSetzen(Z.ordner, id, f.classList.contains('ev-datum') ? { datum: f.value } : { gaeste: f.value }); sichern();
  setTimeout(() => { const a = document.activeElement, sel = a?.matches?.('.ev-datum, .ev-gaeste') ? `.${a.classList.contains('ev-datum') ? 'ev-datum' : 'ev-gaeste'}[data-oid="${CSS.escape(a.dataset.oid)}"]` : null; zeichne(); if (sel) document.querySelector(sel)?.focus(); }, 0);
}
function evAbgleichFenster(id) {
  const o = findeOrdner(Z.ordner, id), a = evAbgleich(evStand(), id); if (!o || !a) return;
  if (!a.offen) { fensterZu(); zeichne(); melde(L('Kalender und Event-Ordner stimmen überein', 'Calendar and event folder match')); return; }
  const nm = (u) => esc(zeig(rezept(u))?.name || u), zeile = (art, u, text) => `<label class="haken-zeile"><input type="checkbox" data-ab="${art}" value="${esc(u)}" checked> ${text}</label>`;
  fenster(`<h2 class="imp-kopf"><span>${L('Kalender abgleichen', 'Update calendar')}<small>${esc(ordTitel(o))}</small></span><button class="rund" data-a="fenster-zu" aria-label="${L('Schließen', 'Close')}">${ic('x')}</button></h2>
   <p class="ein-satz">${L('Der Event-Ordner hat sich geändert, seit er im Kalender steht. Was angehakt ist, wird übernommen; der Rest bleibt, wie er im Kalender steht.', 'The event folder has changed since it was added to the calendar. What is ticked is applied; the rest stays as it is in the calendar.')}</p>
   ${a.neu.length ? `<h3 class="ein-h">${L('Neu im Event-Ordner · in den Kalender', 'New in the event folder · add to the calendar')}</h3>${a.neu.map((u) => zeile('neu', u, nm(u))).join('')}` : ''}
   ${a.fehlt.length ? `<h3 class="ein-h">${L('Nicht mehr im Event-Ordner · aus dem Kalender nehmen', 'No longer in the event folder · remove from the calendar')}</h3>${a.fehlt.map((u) => zeile('fehlt', u, nm(u))).join('')}` : ''}
   ${a.verschoben.length ? `<h3 class="ein-h">${L('Neues Datum', 'New date')}</h3>${zeile('verschieben', '1', esc(fuelle(L('{0} Gerichte vom {1} auf den {2} verschieben', 'Move {0} dishes from {1} to {2}'), a.verschoben.length, evTag(a.verschoben[0].von), evTag(a.verschoben[0].nach))))}` : ''}
   ${a.gaeste ? `<h3 class="ein-h">${L('Gäste', 'Guests')}</h3>${zeile('gaeste', '1', esc(fuelle(L('Portionen im Kalender von {0} auf {1} ändern', 'Change servings in the calendar from {0} to {1}'), a.gaeste.von || '–', a.gaeste.nach)))}` : ''}
   <div class="reihe" style="margin-top:12px"><button class="knopf akz" data-a="ev-abgleich-los" data-oid="${esc(id)}">${ic('haken')}${L('Übernehmen', 'Apply')}</button><button class="knopf" data-a="fenster-zu">${L('Abbrechen', 'Cancel')}</button></div>`);
}
function baumZeile(r0) {
  const r = zeig(r0), w = s.baum.wahl, an = w?.has(r0.uid), c = alleKategorien(Z.rezepte, Z.kategorien).find((x) => x.id === katVonRezept(r0));
  return `<div class="bz-zeile" data-uid="${esc(r0.uid)}" ${breit() && s.uid === r0.uid ? 'aria-current="true"' : ''}>${w ? `<button class="bz-haken" data-a="baum-haken" data-uid="${esc(r0.uid)}" aria-pressed="${!!an}" aria-label="${esc(fuelle(L('„{0}“ auswählen', 'Select “{0}”'), r.name))}">${an ? ic('haken') : ''}</button>` : ''}<button class="bz-r" data-a="baum-rezept" data-uid="${esc(r0.uid)}"><span class="kat-zeichen bz-bild">${r0.img ? `<img class="sticker" src="${esc(r0.img)}" alt="" loading="lazy" ${ausschnitt(r0)}>` : c ? katZeichen(c) : ic('karte')}</span><span class="bz-rname">${esc(r.name)}</span></button><span class="griff bz-rgriff" aria-hidden="true" title="${L('Zum Verschieben lange drücken oder ziehen', 'Long-press or drag to move')}">${ic('griff')}</span></div>`;
}
const baumAlleUids = () => { const g = baumGruppen(); return [...new Set([...g.kats, ...g.ords].flatMap((x) => x.rz.map((r) => r.uid)))]; };
const baumWahlLeiste = () => { const n = s.baum.wahl.size; return `<div class="bz-wahl" role="toolbar" aria-label="${L('Auswahl', 'Selection')}"><span id="bz-wahl-zahl">${esc(fuelle(L('{0} gewählt', '{0} selected'), n))}</span><button class="knopf akz" data-a="baum-verschieben" ${n ? '' : 'disabled'}>${ic('pfeile')}${L('Verschieben nach …', 'Move to …')}</button><button class="knopf rot" data-a="baum-wahl-weg" ${n ? '' : 'disabled'}>${ic('muell')}${L('Löschen', 'Delete')}</button><button class="rund" data-a="baum-wahl" aria-label="${L('Auswahl beenden', 'End selection')}">${ic('x')}</button></div>`; };
function baumZielFenster(uids) {
  const kats = alleKategorien(Z.rezepte, Z.kategorien);
  fenster(`<h2>${esc(fuelle(L('{0} Rezepte verschieben nach …', 'Move {0} recipes to …'), uids.length))}</h2><h3>${L('Kategorie', 'Category')}</h3><div class="wahl-liste" id="bz-ziele">${kats.map((c) => `<button class="zeile" data-a="baum-ziel" data-art="kat" data-id="${esc(c.id)}"><span class="kat-zeichen">${katSticker(c)}</span><span>${esc(katName(c))}</span></button>`).join('')}</div>
    <h3 style="margin-top:12px">${L('Event-Ordner', 'Event folder')}</h3><div class="wahl-liste">${Z.ordner.map((o) => `<button class="zeile" data-a="baum-ziel" data-art="ord" data-id="${esc(o.id)}">${o.ico ? `<span class="kat-zeichen" aria-hidden="true">${esc(o.ico)}</span>` : ic('ordner')}<span>${esc(ordTitel(o))}</span></button>`).join('')}
    <button class="zeile" data-a="baum-ziel" data-art="ord" data-id="">${ic('x')}<span>${L('Rezepte aus ihrem Event-Ordner nehmen', 'Take the recipes out of their event folder')}</span></button></div>`);
}
/** Legt Rezepte ab: auf eine Kategorie (r.cat, raus aus dem Ordner) oder in einen Ordner (r.folder; leer = heraus). Mit Rückgängig. */
function baumAblegen(uids, art, id) {
  const vorher = Z.rezepte, menge = new Set(uids); let n = 0;
  if (art === 'kat') { const cat = id === KAT_OHNE ? '' : id; Z.rezepte = Z.rezepte.map((r) => (menge.has(r.uid) && (katVonRezept(r) !== (cat || KAT_OHNE) || ordnerVonRezept(r, Z.ordner)) ? (n++, { ...r, cat, folder: '' }) : r)); }
  else { if (id && !findeOrdner(Z.ordner, id)) return; for (const u of menge) { const r = rezept(u); if (r && (ordnerVonRezept(r, Z.ordner) || '') !== String(id)) { Z.rezepte = legeIn(Z.rezepte, Z.ordner, u, id); n++; } } }
  if (!n) { zeichne(); return; }
  if (art === 'kat') s.baum.auf.add(bzKey('kat', id)); else if (id) s.baum.auf.add(bzKey('ord', id));
  if (s.baum.wahl) s.baum.wahl.clear();
  sichern(); zeichne();
  const ziel = art === 'kat' ? katName(alleKategorien(Z.rezepte, Z.kategorien).find((c) => c.id === id) || { id, de: id }) : id ? ordTitel(findeOrdner(Z.ordner, id)) : '';
  melde(ziel ? fuelle(L('{0} Rezepte nach „{1}“ verschoben', '{0} recipes moved to “{1}”'), n, ziel) : fuelle(L('{0} Rezepte aus dem Event-Ordner genommen', '{0} recipes taken out of the event folder'), n), L('Rückgängig', 'Undo'), () => { Z.rezepte = vorher; sichern(); zeichne(); });
}
/* Ziehen im Baum: Griff am Rezept oder an der Kopfzeile; Finger nach 350 ms, Maus sofort nach 6 px. Ein Schattenbild folgt dem Zeiger. */
let bz = null, bzGezogen = 0;
const bzRoll = () => (breit() ? document.querySelector('.md-liste') : null);
function bzAn() {
  if (!bz || bz.weit) return; bz.weit = true; const w = s.baum.wahl, uids = bz.art === 'r' ? (w?.has(bz.uid) ? [...w] : [bz.uid]) : [];
  bz.uids = uids; bz.el.classList.add('bz-zieht');
  const g = document.createElement('div'); g.className = 'bz-geist'; g.textContent = bz.art === 'r' ? (uids.length > 1 ? fuelle(L('{0} Rezepte', '{0} recipes'), uids.length) : zeig(rezept(bz.uid))?.name || '') : bz.el.dataset.name || '';
  document.body.appendChild(g); bz.geist = g; bzSetze(bz.x, bz.y); navigator.vibrate?.(15);
  bz.roll = setInterval(() => { if (!bz) return; const d = bz.y < 70 ? -14 : bz.y > innerHeight - 70 ? 14 : 0; if (!d) return; const c = bzRoll(); if (c) c.scrollTop += d; else scrollBy(0, d); bzZiel(); }, 30);
}
function bzSetze(x, y) { if (bz?.geist) { bz.geist.style.left = x + 'px'; bz.geist.style.top = y + 'px'; } }
function bzZiel() {
  document.querySelectorAll('.bz-ziel,.ziel-vor,.ziel-nach').forEach((e) => e.classList.remove('bz-ziel', 'ziel-vor', 'ziel-nach'));
  /* durch Meldung, fliegende Leiste und Schattenbild hindurch: das Ziel ist die Gruppe darunter (am Gerät liegt die Meldung oft genau über dem untersten Ordner) */
  let el = null; for (const e of document.elementsFromPoint(bz.x, bz.y)) { el = e.closest('.bz-gruppe'); if (el || e.closest('.md-detail, .fenster, .bz-wahl')) break; }
  bz.ziel = null; if (!el) return;
  if (bz.art === 'r') { el.classList.add('bz-ziel'); bz.ziel = { art: el.dataset.art, id: el.dataset.id }; return; }
  if (el === bz.el || el.dataset.art !== bz.el.dataset.art) return;
  const r = el.getBoundingClientRect(), vor = bz.y < r.top + Math.min(r.height, 52) / 2; el.classList.add(vor ? 'ziel-vor' : 'ziel-nach');
  let nach = el.nextElementSibling; if (nach === bz.el) nach = nach.nextElementSibling;
  bz.ziel = { vorId: vor ? el.dataset.id : nach?.dataset.id ?? null };
}
document.addEventListener('pointerdown', (ev) => {
  const h = ev.target.closest?.('.bz-rgriff, .bz-ggriff'); if (!h || ev.button > 0) return;
  const el = h.classList.contains('bz-rgriff') ? h.closest('.bz-zeile') : h.closest('.bz-gruppe');
  bz = { el, art: h.classList.contains('bz-rgriff') ? 'r' : 'g', uid: el.dataset.uid, x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY, maus: ev.pointerType === 'mouse', weit: false, ziel: null };
  bz.uhr = setTimeout(bzAn, 350); try { h.setPointerCapture(ev.pointerId); } catch { /* geht auch ohne */ } ev.preventDefault();
});
document.addEventListener('pointermove', (ev) => {
  if (!bz) return; bz.x = ev.clientX; bz.y = ev.clientY;
  if (!bz.weit) { if (Math.hypot(ev.clientX - bz.x0, ev.clientY - bz.y0) < 6) return; if (!bz.maus) { clearTimeout(bz.uhr); bz = null; return; } clearTimeout(bz.uhr); bzAn(); }
  bzSetze(ev.clientX, ev.clientY); bzZiel();
});
document.addEventListener('touchmove', (ev) => { if (bz?.weit) ev.preventDefault(); }, { passive: false });   // während des Ziehens scrollt der Finger die Seite nicht
const bzLos = (ev) => {
  if (!bz) return; const b = bz; bz = null; clearTimeout(b.uhr); clearInterval(b.roll); b.geist?.remove(); b.el.classList.remove('bz-zieht');
  document.querySelectorAll('.bz-ziel,.ziel-vor,.ziel-nach').forEach((e) => e.classList.remove('bz-ziel', 'ziel-vor', 'ziel-nach'));
  if (!b.weit) return; bzGezogen = Date.now(); if (ev?.type === 'pointercancel' || !b.ziel) { zeichne(); return; }
  if (b.art === 'r') { baumAblegen(b.uids, b.ziel.art, b.ziel.id); return; }
  if (b.el.dataset.art === 'kat') Z.kategorien = katUmsortieren(Z.rezepte, Z.kategorien, b.el.dataset.id, b.ziel.vorId); else Z.ordner = ordUmsortieren(Z.ordner, b.el.dataset.id, b.ziel.vorId);
  sichern(); zeichne();
};
document.addEventListener('pointerup', bzLos); document.addEventListener('pointercancel', bzLos);
document.addEventListener('contextmenu', (ev) => { if (ev.target.closest?.('.bz-rgriff, .bz-ggriff')) ev.preventDefault(); });
/* Klaus 26.11.: die zwei Äste (Event-Ordner, Kategorien) mit der Hand umstellen – am Griff ziehen und auf den anderen Ast fallen lassen. */
let bt = null;
document.addEventListener('pointerdown', (ev) => { const h = ev.target.closest?.('.bz-tgriff'); if (!h || ev.button > 0) return; const el = h.closest('.bz-block'); bt = { el, y0: ev.clientY }; el.classList.add('bz-zieht'); try { h.setPointerCapture(ev.pointerId); } catch { /* geht auch ohne */ } ev.preventDefault(); });
document.addEventListener('pointermove', (ev) => { if (bt) bt.el.style.transform = `translateY(${ev.clientY - bt.y0}px)`; });
const btLos = (ev) => { if (!bt) return; const b = bt; bt = null; b.el.classList.remove('bz-zieht'); b.el.style.transform = '';
  if (ev.type === 'pointercancel' || Math.abs(ev.clientY - b.y0) < 20) return;
  b.el.style.visibility = 'hidden'; const unter = document.elementFromPoint(ev.clientX, ev.clientY)?.closest?.('.bz-block'); b.el.style.visibility = '';
  const andere = [...document.querySelectorAll('.bz-block')].find((x) => x !== b.el), oben = document.querySelector('.bz-block')?.dataset.block;
  if (unter !== andere && !(andere && (ev.clientY - b.y0 > 0 ? ev.clientY > andere.getBoundingClientRect().top : ev.clientY < andere.getBoundingClientRect().bottom))) return;
  E.baumFolge = oben === 'kat' ? 'ord-kat' : 'kat-ord'; sichern(); zeichne(); };
document.addEventListener('pointerup', btLos); document.addEventListener('pointercancel', btLos);

/* ---------- R5 (Klaus 25.11., Vorbild Muttis `_rcardHdStart`): eine Rezeptkarte lange drücken (Finger 350 ms, Maus nach 6 px) und ziehen.
   Vor oder hinter eine andere Karte derselben Gruppe: eigene Reihenfolge. Auf ein Kategorie- oder Event-Ordner-Foto oben: zuordnen.
   Bewegt sich der Finger vor dem Langdruck, wird normal gerollt oder gewischt. Beides mit Rückgängig. ---------- */
let kz = null, kzGezogen = 0;
const kzGruppe = (k) => { const r = rezept(k?.dataset.uid); return !r ? '' : k.closest('.gitter.alle') ? 'kat:' + katVonRezept(r) : 'eins'; };
function kzAn() {
  if (!kz || kz.weit) return; kz.weit = true; kz.el.classList.add('kz-zieht');
  const g = document.createElement('div'); g.className = 'bz-geist'; g.textContent = zeig(rezept(kz.uid))?.name || ''; document.body.appendChild(g); kz.geist = g; kzSetze(); navigator.vibrate?.(15);
  kz.roll = setInterval(() => { if (!kz) return; const d = kz.y < 70 ? -14 : kz.y > innerHeight - 70 ? 14 : 0; if (d) { scrollBy(0, d); kzZiel(); } }, 30);
}
function kzSetze() { if (kz?.geist) { kz.geist.style.left = kz.x + 'px'; kz.geist.style.top = kz.y + 'px'; } }
const kzMarkenWeg = () => document.querySelectorAll('.kz-ziel,.ziel-vor,.ziel-nach').forEach((e) => e.classList.remove('kz-ziel', 'ziel-vor', 'ziel-nach'));
function kzZiel() {
  kzMarkenWeg(); kz.ziel = null;
  for (const e of document.elementsFromPoint(kz.x, kz.y)) {
    const f = e.closest('.fotokat button[data-kat]'); if (f && f.dataset.kat !== 'alle') { f.classList.add('kz-ziel'); kz.ziel = { art: 'kat', kat: f.dataset.kat }; return; }
    const k = e.closest('.gitter .karte'); if (k && k !== kz.el) { if (kzGruppe(k) !== kz.gruppe) return;
      const r = k.getBoundingClientRect(), quer = r.width < k.parentElement.clientWidth * 0.6, nach = quer ? kz.x > r.left + r.width / 2 : kz.y > r.top + r.height / 2;
      k.classList.add(nach ? 'ziel-nach' : 'ziel-vor'); kz.ziel = { art: 'karte', uid: k.dataset.uid, nach }; return; }
    if (e.closest('.fenster, #leiste, #kopf')) return;
  }
}
document.addEventListener('pointerdown', (ev) => {
  const k = ev.target.closest?.('.gitter .karte'); if (!k || ev.button > 0 || kz || !k.closest('#start-rest')) return;
  kz = { el: k, uid: k.dataset.uid, gruppe: kzGruppe(k), x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY, maus: ev.pointerType === 'mouse', weit: false, ziel: null };
  if (kz.maus) ev.preventDefault(); else kz.uhr = setTimeout(kzAn, 350);   /* Maus: kein Bild-Ziehen des Browsers; ein Klick bleibt ein Klick */
});
document.addEventListener('pointermove', (ev) => {
  if (!kz) return; kz.x = ev.clientX; kz.y = ev.clientY;
  if (!kz.weit) { if (Math.hypot(ev.clientX - kz.x0, ev.clientY - kz.y0) < (kz.maus ? 6 : 8)) return; if (!kz.maus) { clearTimeout(kz.uhr); kz = null; return; } kzAn(); }
  kzSetze(); kzZiel();
});
document.addEventListener('touchmove', (ev) => { if (kz?.weit) ev.preventDefault(); }, { passive: false });   // während des Ziehens rollt der Finger die Seite nicht
const kzLos = (ev) => {
  if (!kz) return; const b = kz; kz = null; clearTimeout(b.uhr); clearInterval(b.roll); b.geist?.remove(); b.el.classList.remove('kz-zieht'); kzMarkenWeg();
  if (!b.weit) return; kzGezogen = Date.now(); if (ev?.type === 'pointercancel' || !b.ziel) return;
  if (b.ziel.art === 'kat') { const k = b.ziel.kat; if (k.startsWith('ordner:')) baumAblegen([b.uid], 'ord', k.slice(7)); else baumAblegen([b.uid], 'kat', k); return; }
  const vorher = Z.rezepte; Z.rezepte = rezeptVerschieben(Z.rezepte, b.uid, b.ziel.uid, b.ziel.nach); if (Z.rezepte === vorher) return;
  sichern(); zeichne(); melde(L('Reihenfolge geändert', 'Order changed'), L('Rückgängig', 'Undo'), () => { Z.rezepte = vorher; sichern(); zeichne(); });
};
document.addEventListener('pointerup', kzLos); document.addEventListener('pointercancel', kzLos);
document.addEventListener('contextmenu', (ev) => { if (ev.target.closest?.('.gitter .karte')) ev.preventDefault(); });   // langer Druck öffnet kein Menü des Browsers
document.addEventListener('dragstart', (ev) => { if (ev.target.closest?.('.gitter .karte')) ev.preventDefault(); });

/* ---------- Wischen zwischen den Bildschirmen (Klaus 25.11., wie Muttis): am Handy nach links/rechts zum nächsten Punkt der Leiste.
   Nicht in Fenstern, nicht in der Kochansicht (die wischt zwischen den Schritten), nicht auf waagerecht rollenden Leisten, in Feldern,
   an der fliegenden Leiste oder während eines Ziehens. Mindestens 55 px, deutlich waagerechter als senkrecht. ---------- */
const WISCH_FOLGE = ['start', 'baum', 'plan', 'einkauf', 'kreativ', 'werkstatt'];
let sw = null;
const rolltQuer = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) { if (e.scrollWidth > e.clientWidth + 2 && /(auto|scroll)/.test(getComputedStyle(e).overflowX)) return true; } return false; };
document.addEventListener('touchstart', (ev) => {
  const t = ev.target; sw = null;
  if (breit() || ev.touches.length > 1 || $('fensterort').innerHTML || document.querySelector('.vollbild, .bildvoll') || t.closest?.('input, textarea, select, #leiste, #zs-rahmen, .koch, .bz-rgriff, .bz-ggriff, .griff, .ek-laden .ek-zeile') || rolltQuer(t) || amRand(ev.touches[0].clientX, ev.touches[0].clientY) || flInZone(ev.touches[0].clientX, ev.touches[0].clientY)) return;   /* im Randstreifen öffnet ein Wisch die Leiste; auf einem Produkt der Einkaufsliste bewegt er nur das Produkt (neu/einkauf-ziehen.mjs) */
  sw = { x: ev.touches[0].clientX, y: ev.touches[0].clientY };
}, { passive: true });
document.addEventListener('touchend', (ev) => {
  if (!sw) return; const a = sw; sw = null; if (kz || bz || Date.now() - kzGezogen < 400) return;
  const dx = ev.changedTouches[0].clientX - a.x, dy = ev.changedTouches[0].clientY - a.y; if (Math.abs(dx) < 55 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
  const jetzt = ['rezept', 'kochen', 'form'].includes(s.ansicht) ? null : s.ansicht === 'zine' ? 'kreativ' : s.ansicht, i = WISCH_FOLGE.indexOf(jetzt); if (i < 0) return;
  const ziel = WISCH_FOLGE[i + (dx < 0 ? 1 : -1)]; if (ziel) geh(ziel, { uid: null, form: null });
}, { passive: true });
/** Name einer Kategorie setzen (Kategorien-Liste und Stift im Baum): eigene Kategorien tragen ihren Namen selbst, feste bekommen einen eigenen Namen. */
function katNameSetzen(id, wert) {
  const eig = Z.kategorien.eigene.some((c) => c.id === id);
  if (eig && wert.trim()) Z.kategorien = { ...katUmbenennen(Z.kategorien, id, ''), eigene: Z.kategorien.eigene.map((c) => (c.id === id ? { ...c, de: wert.trim() } : c)) }; else if (!eig) Z.kategorien = katUmbenennen(Z.kategorien, id, wert);
}


/* ---------- Bilder-Ordner ---------- */
function bilderHtml() {
  const B = s.bilder, mit = Z.rezepte.filter((r) => istInhalt(r) && r.img), ohne = Z.rezepte.filter((r) => istInhalt(r) && !r.img);
  if (!['alle', 'eigene', 'beispiele'].includes(B.filter)) B.filter = 'alle';   /* den Filter „Food-Zine“ gibt es seit 0.16 nicht mehr: die Food-Zine-Bilder haben ihre eigene Sammlung (Kreativbuch) */
  const gez = mit.filter((r) => B.filter === 'alle' || (B.filter === 'beispiele' ? r.beispiel : !r.beispiel));
  for (const u of [...B.wahl]) if (!gez.some((r) => r.uid === u)) B.wahl.delete(u);
  return `<div class="ueber"><h2 style="font-size:19px">${L('Bilder', 'Pictures')}</h2><small>${fuelle(L('{0} Bilder · {1} Rezepte ohne Bild', '{0} pictures · {1} recipes without a picture'), mit.length, ohne.length)}</small></div>
   <div class="laeden">${[['alle', L('Alle', 'All')], ['eigene', L('Eigene', 'Own')], ['beispiele', L('Beispiele', 'Examples')]].map(([f, t]) => `<button class="chip" data-a="bilder-filter" data-f="${f}" aria-pressed="${B.filter === f}">${t}</button>`).join('')}<span class="segment" role="group" aria-label="${L('Vorschau', 'Preview')}"><button class="chip" data-a="bilder-gross" data-g="0" aria-pressed="${!B.gross}">${L('Klein', 'Small')}</button><button class="chip" data-a="bilder-gross" data-g="1" aria-pressed="${!!B.gross}">${ic('voll')}${L('Groß', 'Large')}</button></span>${frag(L('Tippe Bilder an, um sie auszuwählen. „Löschen“ entfernt nur das Bild; das Rezept mit seinem Text bleibt.', 'Tap pictures to select them. “Delete” removes only the picture; the recipe with its text stays.'))}</div>
   <div class="reihe" style="margin-bottom:10px"><button class="knopf rot" data-a="bilder-weg" ${B.wahl.size ? '' : 'disabled'}>${ic('muell')}${fuelle(L('Löschen ({0})', 'Delete ({0})'), B.wahl.size)}</button><button class="knopf" data-a="bilder-alle-wahl">${B.wahl.size === gez.length && gez.length ? L('Auswahl aufheben', 'Clear selection') : L('Alle auswählen', 'Select all')}</button><button class="knopf rot" data-a="bilder-alle-weg" ${mit.length ? '' : 'disabled'}>${L('Alle Bilder löschen', 'Delete all pictures')}</button>${ZU.sammelKnopf()}<button class="knopf" data-a="bilder-sparen" title="${esc(L('Rechnet große Bilder platzsparend neu (1600 px, WebP). Ein Bild wird nur ersetzt, wenn es dabei mindestens 10 % kleiner wird.', 'Re-saves large pictures to save space (1600 px, WebP). A picture is only replaced if it gets at least 10 % smaller.'))}">${ic('paket')}${L('Platz sparen', 'Save space')}</button><button class="knopf" data-a="doppel-buch">${ic('suche')}${L('Doppelte suchen', 'Find duplicates')}</button>${mit.some((r) => r.beispiel) || Z.rezepte.some((r) => r.beispiel) ? `<button class="knopf" data-a="beispiele-uebernehmen">${ic('haken')}${L('Beispiele übernehmen', 'Keep the examples')}</button>` : ''}</div>
   <div class="bildgitter ${B.gross ? 'gross' : ''}">${gez.map((r) => `<button class="bildkachel" data-a="bild-wahl" data-uid="${esc(r.uid)}" aria-pressed="${B.wahl.has(r.uid)}"><img src="${esc(r.img)}" alt="" loading="lazy"><span class="hk">${B.wahl.has(r.uid) ? ic('haken') : ''}</span><span class="bn">${esc(r.name)}</span></button>`).join('') || `<p class="quelle">${L('Keine Bilder in dieser Auswahl.', 'No pictures in this selection.')}</p>`}</div>
   ${ohne.length ? `<div class="gruppe"><h3>${L('Rezepte ohne Bild', 'Recipes without a picture')}</h3><div class="liste">${ohne.map((r) => `<button class="zeile" data-a="bild-dazu" data-uid="${esc(r.uid)}">${ic('kamera')}<span>${esc(r.name)}<small>${L('Foto einfügen', 'Add photo')}</small></span></button>`).join('')}</div></div>` : ''}`;
}
/* Bild anpassen: Ausschnitt ziehen, Zoom, schnelle Lagen. Gespeichert in r.imgCrop wie in der alten App. */
let zs = null;
/* Klaus 25.11. (R10): „Bild anpassen“ geht im Vollbild auf, auch am Handy. Der Rahmen hat die Form des Kopfbilds, die Vorschauen Karte und
   Kopfbild sind aus den echten Maßen der Seite gerechnet. Die übrigen Bildwege stehen unten rechts am Bild. */
function bildMasse() {
  const v = (el) => { const b = el?.getBoundingClientRect(); return b && b.width > 20 && b.height > 20 ? b.width / b.height : 0; };
  let karte = v(document.querySelector('.karte .bild'));
  if (!karte) { const k = document.createElement('div'); k.style.cssText = 'position:absolute;left:-9999px;top:0;width:180px;visibility:hidden'; k.innerHTML = '<span class="karte"><span class="bild"></span></span>'; $('main').appendChild(k); karte = v(k.querySelector('.bild')); k.remove(); }
  const kopf = v(document.querySelector('.rezept-held>img')) || v(document.querySelector('.rezept-held'));
  return { karte: +(karte || 4 / 3).toFixed(4), kopf: +(kopf || 3 / 2).toFixed(4) };
}
const blattTexte = () => ({ titel: L('Gerade ziehen & verbessern', 'Straighten & enhance'), schliessen: L('Schließen', 'Close'), ecken: L('Ecken', 'Corners'), ergebnis: L('Ergebnis', 'Result'),
  ecke: L('Ecke', 'Corner'), automatisch: L('Ecken finden', 'Find corners'), ganz: L('Ganzes Bild', 'Whole picture'), drehen: L('Drehen', 'Rotate'),
  hell: L('Helligkeit', 'Brightness'), kontrast: L('Kontrast', 'Contrast'), farbe: L('Farbe', 'Colour'), schaerfe: L('Schärfe', 'Sharpness'), zuruecksetzen: L('Zurücksetzen', 'Reset'),
  uebernehmen: L('Übernehmen', 'Apply'), abbrechen: L('Abbrechen', 'Cancel'), gefunden: L('Blatt gefunden – die Ecken bitte kurz prüfen.', 'Page found – please check the corners.'),
  nichtGefunden: L('Kein Blatt sicher erkannt – die Ecken selbst auf die Blattecken ziehen.', 'No page detected for sure – drag the corners onto the page yourself.'), hand: L('Ecken von Hand gesetzt.', 'Corners set by hand.') });
function zuschnittFenster(uid) {
  const r = rezept(uid); if (!r?.img) { bildBlatt(uid); return; }
  const m = bildMasse();
  zs = { uid, x: zahl(r.imgCrop?.x, 50), y: zahl(r.imgCrop?.y, 50), z: Math.min(3, Math.max(1, zahl(r.imgCrop?.scale, 1))), vh: m.kopf, vk: m.karte, bild: 0, kopf: null };
  const bw = (w, i, t, kl = '') => `<button class="bv-k ${kl}" data-a="bv-werk" data-w="${w}" aria-label="${esc(t)}" title="${esc(t)}">${ic(i)}<span>${esc(t)}</span></button>`;
  fensterZu();
  $('fensterort').innerHTML = `<div class="bildvoll" role="dialog" aria-modal="true" aria-label="${L('Bild anpassen', 'Adjust picture')}" style="--vh:${m.kopf};--vk:${m.karte}">
   <div class="bv-kopf"><h2>${L('Bild anpassen', 'Adjust picture')}<small>${esc(zeig(r).name)}</small></h2><button class="voll-x" data-a="bv-zu" aria-label="${L('Schließen', 'Close')}">${ic('x')}</button></div>
   <div class="bv-bildort"><div class="zs-rahmen" id="zs-rahmen"><img src="${esc(r.img)}" alt="" draggable="false" id="zs-bild"><span class="zs-maske karte" id="zs-mk" aria-hidden="true"><i>${L('Karte', 'Card')}</i></span><span class="zs-maske kopf" id="zs-mh" aria-hidden="true"><i>${L('Kopfbild', 'Header picture')}</i></span></div>
    <div class="bv-werk" role="toolbar" aria-label="${L('Bild', 'Picture')}">${bw('bild-dazu', 'kamera', L('Bild ersetzen', 'Replace picture'))}${bw('blatt-gerade', 'zuschnitt', L('Gerade ziehen & verbessern', 'Straighten & enhance'))}${bw('ki-bild', 'funken', L('Bild von der KI erzeugen', 'Create picture with AI'))}${bw('gratis-bild', 'bild', L('Foto über Pollinations', 'Photo via Pollinations'))}${bw('zine', 'zine', L('Food-Zine', 'Food zine'))}${bw('bild-entfernen', 'muell', L('Bild entfernen', 'Remove picture'), 'rot')}</div></div>
   <div class="bv-regler"><div class="laeden">${[[L('Mitte', 'Centre'), '50,50'], [L('Oben', 'Top'), '50,0'], [L('Unten', 'Bottom'), '50,100'], [L('Links', 'Left'), '0,50'], [L('Rechts', 'Right'), '100,50']].map(([t, l]) => `<button class="chip" data-a="zs-lage" data-l="${l}">${t}</button>`).join('')}</div>
   <label class="zs-regler">${L('Zoom', 'Zoom')}<input type="range" id="zs-zoom" min="100" max="300" value="${Math.round(zs.z * 100)}"><b id="zs-wert"></b></label>
   <div class="zs-vor"><div><span class="vk"><img src="${esc(r.img)}" alt=""></span>${L('Karte', 'Card')}</div><div><span class="vh"><img src="${esc(r.img)}" alt=""></span>${L('Kopfbild', 'Header picture')}</div></div>
   <div class="reihe"><button class="knopf akz" data-a="zs-ok">${ic('haken')}${L('Übernehmen', 'Apply')}</button><button class="knopf" data-a="zs-null">${L('Zurücksetzen', 'Reset')}</button><button class="knopf" data-a="bv-zu">${L('Abbrechen', 'Cancel')}</button></div></div></div>`;
  history.pushState({ ...(history.state || { ansicht: s.ansicht, uid: s.uid }), voll: true }, '');
  zsZeigen();
}
/* Klaus 27.11.: im Rahmen steht das GANZE Bild; abgedunkelt ist, was im Kopfbild nicht zu sehen ist, gestrichelt der Teil der Karte. */
function zsMaske() {
  const i = $('zs-bild'); if (!zs || !i) return;
  if (!zs.bild && i.naturalWidth) { zs.bild = i.naturalWidth / i.naturalHeight; i.closest('.bv-bildort')?.style.setProperty('--bild', zs.bild); }
  if (!zs.bild) { i.addEventListener('load', zsZeigen, { once: true }); return; }
  const setz = (el, q) => { if (el) Object.assign(el.style, { left: q.l * 100 + '%', top: q.t * 100 + '%', width: q.w * 100 + '%', height: q.h * 100 + '%' }); };
  zs.kopf = ausschnittRechteck(zs.bild, zs.vh, zs.x, zs.y, zs.z); setz($('zs-mh'), zs.kopf); setz($('zs-mk'), ausschnittRechteck(zs.bild, zs.vk, zs.x, zs.y, zs.z));
}
function zsZeigen() { if (!zs) return; zsMaske(); document.querySelectorAll('.zs-vor img').forEach((i) => { i.style.objectPosition = `${zs.x}% ${zs.y}%`; i.style.transformOrigin = `${zs.x}% ${zs.y}%`; i.style.transform = `scale(${zs.z})`; }); const w = $('zs-wert'); if (w) w.textContent = zs.z.toLocaleString(geb(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '×'; }
let zsZug = null;
document.addEventListener('pointerdown', (ev) => { const b = ev.target.closest?.('#zs-rahmen'); if (!b || !zs) return; zsZug = { b, x: ev.clientX, y: ev.clientY, cx: zs.x, cy: zs.y }; try { b.setPointerCapture(ev.pointerId); } catch { /* ohne */ } });
document.addEventListener('pointermove', (ev) => { if (!zsZug || !zs) return; const r = zsZug.b.getBoundingClientRect(); const k = zs.kopf || { w: 1 / zs.z, h: 1 / zs.z }, fw = 1 - k.w, fh = 1 - k.h;   /* das helle Feld folgt dem Finger */
  if (fw > 0.001) zs.x = Math.min(100, Math.max(0, zsZug.cx + (ev.clientX - zsZug.x) / r.width / fw * 100)); if (fh > 0.001) zs.y = Math.min(100, Math.max(0, zsZug.cy + (ev.clientY - zsZug.y) / r.height / fh * 100)); zsZeigen(); });
document.addEventListener('pointerup', () => { zsZug = null; }); document.addEventListener('pointercancel', () => { zsZug = null; });

/* ---------- Blatt hinter +: jeder Weg zu einem neuen Rezept ---------- */
/* Klaus 23.11.: Bilder und Symbole sprechen. Das Plus zeigt sechs große Symbole mit je einem Wort; ein Tipp führt in den Weg.
   Dort bleiben die sechs Wege als schmale Symbolreihe oben stehen (wie in der abgenommenen Vorschau), darunter nur, was der Weg braucht.
   „Schreiben“ und „Datei“ gehen ohne Zwischenschritt los. Kein Erklärtext: was ein Knopf tut, sagt sein Hinweis (Tooltip). */
/* Farbfelder wie die Bereiche der Private Akte, aber dezent (Klaus 23.11.: „Wasserfarben, transparent, nicht so stark leuchtend“): --kc färbt Feld und Zeichen. */
const WF = { gelb: '#d39a2e', koralle: '#e0695a', blau: '#4b86d6', petrol: '#2f9d9a', violett: '#8a6bd0', gruen: '#48a878' };
const kfeld = (i) => `<span class="kfeld">${ic(i)}</span>`;
const IMP = () => [['selbst', 'stift', L('Schreiben', 'Write'), WF.gelb], ['scan', 'kamera', L('Foto', 'Photo'), WF.koralle], ['web', 'welt', L('Web', 'Web'), WF.blau], ['text', 'datei', L('Text', 'Text'), WF.petrol], ['datei', 'ordner', L('Datei', 'File'), WF.violett], ['pakete', 'paket', L('Beispiele', 'Examples'), WF.gruen]];
const impKnopf = ([t, i, n, kc], gewaehlt) => `<button style="--kc:${kc}" ${t === 'selbst' ? 'data-a="neu-form"' : t === 'datei' ? 'data-a="einlesen"' : `data-a="neu-tab" data-t="${t}"`} ${gewaehlt == null ? '' : `role="tab" aria-selected="${gewaehlt}" aria-label="${n}" title="${n}"`}>${gewaehlt == null ? kfeld(i) : ic(i)}${gewaehlt === false ? '' : `<span>${n}</span>`}</button>`;
function neuFenster(tab = '') {
  const inhalt = {
    scan: scanInhalt, web: webInhalt,
    text: () => `<span class="mitmik"><textarea class="feld" id="imp-text" style="min-height:150px" placeholder="${L('Rezepttext einfügen', 'Paste the recipe text')}" aria-label="${L('Rezepttext', 'Recipe text')}"></textarea>${mik('#imp-text')}</span><button class="knopf akz gross" data-a="imp-text" title="${L('Teilt den Text ohne KI in Name, Zutaten und Schritte', 'Splits the text into name, ingredients and steps without AI')}">${ic('haken')}${L('Aufteilen', 'Split')}</button>`,
    pakete: () => `<button class="knopf akz gross" data-a="beispiel">${ic('laden')}<span>${L('Beispielbuch laden', 'Load example book')}</span><small>${esc(beispielText())}</small></button>`,
  };
  if (!inhalt[tab]) { fenster(`<h2>${L('Neues Rezept', 'New recipe')}</h2><div class="imp-tabs" role="group" aria-label="${L('Wege zu einem neuen Rezept', 'Ways to a new recipe')}">${IMP().map((x) => impKnopf(x)).join('')}</div>`); return; }
  fenster(`<div class="imp-reihe" role="tablist" aria-label="${L('Wege zu einem neuen Rezept', 'Ways to a new recipe')}">${IMP().map((x) => impKnopf(x, x[0] === tab)).join('')}</div><div class="imp-p" data-weg="${tab}">${inhalt[tab]()}</div>`);
}
/* ---------- Web-Import (Kern: import/web.mjs). Direkt von der Seite, ohne Dienst dazwischen; im Browser hilft sonst Kopieren und Einfügen. ---------- */
function webInhalt() {
  const w = s.web || (s.web = { adresse: '', text: '', stand: '', seitentext: '' });
  const einfuegen = w.stand === 'gesperrt' || w.stand === 'einfuegen', tE = L('Seitentext einfügen statt Adresse', 'Paste page text instead of an address'), tH = L('Rezept von dieser Adresse holen (ohne KI, direkt von der Seite)', 'Get the recipe from this address (without AI, straight from the page)');
  const feld = `<form class="suche web-zeile" data-form="web-holen">${ic('welt')}<input id="web-adresse" name="u" inputmode="url" value="${esc(w.adresse)}" placeholder="https://…" aria-label="${L('Adresse der Seite', 'Address of the page')}" autocomplete="off" autocapitalize="off" enterkeyhint="go">${einfuegen ? '' : `<button type="button" class="feldknopf" data-a="web-einfuegen" aria-label="${tE}" title="${tE}">${ic('kopieren')}</button>`}<button type="button" class="feldknopf akz" data-a="web-holen" aria-label="${L('Rezept holen', 'Get recipe')}" title="${tH}">${ic('rechts')}</button>${frag(L('Zutaten und Arbeitsschritte eines Rezepts gehören niemandem. Fotos sind aber immer geschützt, und ein persönlich geschriebener Text kann es sein. Wer ein geholtes Rezept weitergibt oder veröffentlicht, schreibt es deshalb in eigenen Worten und nimmt ein eigenes Foto oder ein KI-Bild. Die Adresse der Seite bleibt als Quelle am Rezept.', 'Ingredients and method of a recipe belong to no one. Photos, however, are always protected, and a personally written text can be. If you share or publish a fetched recipe, write it in your own words and use your own photo or an AI picture. The address of the page stays with the recipe as its source.'))}</form>`;   /* Klaus 26.11.: was man weitergeben darf – hinter „?“, die Zeile bleibt eine Zeile */
  if (w.stand === 'ohneDaten') { const k = fuerKi(w.seitentext, spr());
    return feld + `<p class="scan-was" id="web-ohne">${L('Keine Rezeptdaten auf der Seite', 'No recipe data on the page')}</p>
     <div class="reihe"><button class="knopf akz gross" data-a="web-mit-ki" title="${esc(k.satz)}">${ic('funken')}<span>${L('Mit Claude lesen', 'Read with Claude')}</span><small id="web-was">Anthropic · ${fuelle(L('{0} Zeichen', '{0} characters'), k.text.length)}</small></button><button class="knopf gross" data-a="web-ohne-ki" title="${L('Erkennt die Überschriften „Zutaten“ und „Zubereitung“', 'Recognises the headings “Ingredients” and “Method”')}">${L('Ohne KI', 'Without AI')}</button></div>`; }
  return feld
    + (w.stand === 'gesperrt' ? `<p class="scan-was" id="web-gesperrt"><span>${L('Die Seite lässt sich nicht direkt lesen: öffnen, alles kopieren, hier einfügen', 'The page cannot be read directly: open it, copy everything, paste here')}</span><a class="rund" href="${esc(w.adresse)}" target="_blank" rel="noopener noreferrer" aria-label="${L('Seite öffnen', 'Open page')}" title="${L('Seite öffnen', 'Open page')}">${ic('link')}</a></p>` : '')
    + (einfuegen ? `<span class="mitmik"><textarea class="feld" id="web-text" style="min-height:96px" placeholder="${L('Seitentext einfügen', 'Paste the page text')}" aria-label="${L('Eingefügter Seitentext', 'Pasted page text')}">${esc(w.text)}</textarea></span><button class="knopf akz gross" data-a="web-eingefuegt">${ic('haken')}${L('Lesen', 'Read')}</button>` : '');
}
async function webHolen() {
  const w = s.web; if (!w) return; const roh = $('web-adresse')?.value ?? w.adresse, a = webAdresse(roh); w.adresse = roh; w.text = $('web-text')?.value ?? w.text;
  if (!a) { melde(L('Bitte eine Web-Adresse eintragen.', 'Please enter a web address.')); return; }
  w.adresse = a; w.stand = '';
  try { webAuswerten(await W.mit(L('Seite wird gelesen …', 'Reading the page …'), () => holeSeite(a, { sprache: spr() }))); }
  catch (f) { if (f.gesperrt) { w.stand = 'gesperrt'; neuFenster('web'); $('web-text')?.focus(); } else melde(f.message); }
}
function webAuswerten(roh) {
  const w = s.web, e = ausEingefuegtem(roh, webAdresse(w.adresse), { kategorien: scanKats() });
  if (e.rezept) return webInsFormular(e.rezept, L('Aus den Rezeptdaten der Seite gelesen. Bitte prüfen.', 'Read from the recipe data of the page. Please check.'));
  if (!e.text) { melde(L('Bitte zuerst etwas einfügen.', 'Please paste something first.')); return; }
  w.seitentext = e.text; w.stand = 'ohneDaten'; neuFenster('web');
}
async function webInsFormular(r, meldung) {
  let img = '';
  if (r.bildAdresse) { const b = await W.mit(L('Bild der Seite wird geholt …', 'Getting the picture of the page …'), () => holeBild(r.bildAdresse)); if (b) { try { img = await bildAusDatei(b); } catch { img = ''; } } }
  fensterZu(); s.form = { ...formAus(null), name: r.name || '', cat: r.cat || '', servings: r.servings || 4, prepTime: r.prepTime ?? '', img, ings: r.ings.map(zutatZeile).join('\n'), steps: r.steps.map((x) => x.txt).join('\n\n'), source: r.source || webAdresse(s.web?.adresse) || '', flavors: r.flavors };
  s.web = null; geh('form'); melde(meldung + (r.bildAdresse && !img ? ' ' + L('Das Bild ließ sich nicht übernehmen.', 'The picture could not be taken over.') : ''));
}
async function webMitKi() {
  const w = s.web; if (!w?.seitentext) return;
  if (!SK.anthropic) { schluesselFenster('anthropic', 'web'); return; }
  const stellen = await kiAnweisungen(fuerKi(w.seitentext, spr()).text);
  if (stellen.length && !(await befehlFrage(stellen))) { neuFenster('web'); return; }
  fensterZu();
  try { const kats = scanKats(), roh = await W.mit(L('Claude liest die Seite …', 'Claude is reading the page …'), () => mitKi(w.seitentext, { schluessel: SK.anthropic, stufe: E.scan.stufe, kategorien: kats, sprache: spr() }));
    webInsFormular({ ...rezeptAusScan(roh, { kategorien: kats, sprache: spr() }), source: webAdresse(w.adresse) || '' }, L('Von Claude gelesen. Bitte prüfen.', 'Read by Claude. Please check.')); }
  catch (f) { melde(f.message); neuFenster('web'); }
}
/* ---------- Foto-Scan (Kern: import/scan.mjs, ki/reinigung.mjs, pruefung/datei.mjs) ---------- */
const scanKats = () => alleKategorien(Z.rezepte, Z.kategorien).filter((c) => c.art !== 'ohne').map((c) => ({ id: c.id, name: katName(c) }));
/* Klaus 23.11.: markieren und entscheiden, raus oder rein – kein Lesetext. Die Fundstellen stehen rot hinterlegt; gefragt wird einmal. */
const befehlFrage = (stellen) => frageP(L('Befehl an eine KI im Text', 'Instruction to an AI in the text'), `<ul class="ki-liste rot" data-ki-halt>${stellen.slice(0, 3).map((x) => `<li><mark>${esc(String(x.text || x.satz || '').slice(0, 160))}</mark></li>`).join('')}</ul>`, L('Trotzdem senden', 'Send anyway'));
function scanInhalt() {
  const sc = s.scan, an = E.scan.anbieter, st = E.scan.stufe, n = sc ? sc.dateien.length : 0, rund = (a, i, t) => `<button class="rund" data-a="${a}" aria-label="${esc(t)}" title="${esc(t)}">${ic(i)}</button>`;
  const tip = { anthropic: L('Claude (Anthropic) liest das Foto direkt', 'Claude (Anthropic) reads the photo directly'), mistral: L('Mistral OCR (EU) liest den Text, Claude sortiert ihn; braucht zusätzlich einen Mistral-Schlüssel', 'Mistral OCR (EU) reads the text, Claude sorts it; also needs a Mistral key'),
    schnell: L('Günstig; reicht für gut lesbare Vorlagen', 'Low cost; enough for clear originals'), standard: L('Genauer bei Handschrift und schwierigen Fotos; kostet mehr', 'More accurate with handwriting and difficult photos; costs more'), profi: L('Am genauesten und am teuersten', 'Most accurate and most expensive') };
  /* Wer liest und wie gründlich: eingeklappt hinter einer Zeile, die die Wahl nennt. Was eine Wahl bedeutet, sagt ihr Hinweis. */
  const wahl = `<details class="mehr" id="scan-mehr" ${s.scanMehr ? 'open' : ''}><summary>${ic('funken')}<span>${an === 'mistral' ? 'Mistral + Claude' : 'Claude'} · ${esc(Lk(STUFEN[st].name[0], STUFEN[st].name[1]))}</span></summary>
   <div class="scan-wahl">${[['anthropic', 'Claude'], ['mistral', 'Mistral (EU)']].map(([a, t]) => `<button class="chip" data-a="scan-anbieter" data-w="${a}" aria-pressed="${an === a}" title="${esc(tip[a])}">${esc(t)}</button>`).join('')}</div>
   <div class="scan-wahl">${Object.entries(STUFEN).map(([k, x]) => `<button class="chip" data-a="scan-stufe" data-w="${k}" aria-pressed="${st === k}" title="${esc(tip[k] || '')}">${esc(Lk(x.name[0], x.name[1]))}</button>`).join('')}</div></details>`;
  if (!n) return `<div class="zwei-gross"><button class="knopf gross" style="--kc:${WF.koralle}" data-a="scan-kamera">${kfeld('kamera')}${L('Kamera', 'Camera')}</button><button class="knopf gross" style="--kc:${WF.violett}" data-a="scan-datei" title="${L('Fotos oder PDFs wählen; mehrere werden nacheinander gelesen', 'Choose photos or PDFs; several are read one after another')}">${kfeld('ordner')}${L('Datei', 'File')}</button><button class="knopf gross" style="--kc:${WF.gelb}" data-a="scan-teller" title="${L('Ein fertiges Gericht fotografieren; Claude schlägt ein Rezept dazu vor', 'Take a picture of a finished dish; Claude suggests a recipe for it')}">${kfeld('teller')}${L('Vom Teller', 'From the plate')}</button></div>${wahl}`;
  const weg = rund('scan-neu', 'x', n === 1 ? L('Andere Datei', 'Other file') : L('Andere Dateien', 'Other files'));
  if (n === 1) { const v = sc.v, d = sc.dateien[0];
    if (fundeZumEntscheiden(v.liste).length && !sc.entschieden) return `<div class="scan-fund" data-ki-halt><div class="fund-bilder ${sc.gross ? 'gross' : ''}" data-a="fund-gross" role="button" tabindex="0" aria-label="${L('Fundstellen größer oder kleiner zeigen', 'Show the marked passages larger or smaller')}">${v.marken.map((m) => `<img src="${esc(m.bild)}" alt="${esc(fundName(v.liste, spr()))}, ${L('Seite', 'page')} ${m.seite}">`).join('')}<span class="fund-name">${ic('schild')}${esc(fundName(v.liste, spr()))}</span></div>
      <div class="reihe"><button class="knopf akz gross" data-a="scan-raus" title="${L('Die markierten Stellen gehen nicht mit an die KI; die Datei bleibt, wie sie ist', 'The marked passages are not sent to the AI; the file stays as it is')}">${ic('haken')}${L('Entfernen', 'Remove')}</button><button class="knopf gross" data-a="scan-rein" title="${L('Die Seiten gehen so an die KI, wie sie sind', 'The pages go to the AI as they are')}">${L('Drin lassen', 'Keep')}</button>${weg}</div></div>`;
    return `<div class="scan-vor" title="${esc(d.name || '')}">${v.bilder.slice(0, 6).map((b) => `<img src="${esc(b)}" alt="">`).join('')}${v.bilder.length > 6 ? `<span>+${v.bilder.length - 6}</span>` : ''}</div>
     <div class="reihe"><button class="knopf akz gross" data-a="scan-senden" title="${esc(wasGehtHinaus(v, sc.teller ? 'anthropic' : an, spr()))}">${ic(sc.teller ? 'teller' : 'scan')}<span>${sc.teller ? L('Rezept vorschlagen', 'Suggest a recipe') : L('Rezept lesen', 'Read recipe')}</span><small id="scan-was">${esc(wohinKurz(v, sc.teller ? 'anthropic' : an, spr()))}</small></button>${rund('scan-pruefen', 'schild', L('Datei gründlich prüfen (im Gerät, auch Text im Bild)', 'Check the file thoroughly (on this device, including text in the picture)'))}${weg}</div>${wahl}`; }
  const lang = L('Je Foto geht die verkleinerte Fassung ohne Aufnahmedaten hinaus, je PDF die gereinigten Seitenbilder (höchstens 10 Seiten). Versteckter Text geht nicht mit. Jede gelesene Datei wird gleich eingetragen; das Ganze lässt sich rückgängig machen.', 'Per photo the reduced version without capture data is sent, per PDF the cleaned page images (10 pages at most). Hidden text is not sent. Each file that was read is added right away; the whole run can be undone.');
  return `<p class="scan-liste" title="${esc(sc.dateien.map((d) => d.name).join(', '))}">${sc.dateien.slice(0, 4).map((d) => esc(d.name)).join(' · ')}${n > 4 ? ' …' : ''}</p>
   <div class="reihe"><button class="knopf akz gross" data-a="scan-senden" title="${esc(lang)}">${ic('scan')}<span>${fuelle(L('{0} Dateien lesen', 'Read {0} files'), n)}</span><small id="scan-was">${an === 'mistral' ? L('Mistral, dann Anthropic', 'Mistral, then Anthropic') : 'Anthropic'}</small></button>${weg}</div>${wahl}`;
}
async function scanGewaehlt(dateien) {
  dateien = dateien.filter((d) => istPdf(d) || istBild(d)); if (!dateien.length) { melde(L('Bitte Fotos oder PDFs wählen.', 'Please choose photos or PDFs.')); return; }
  s.scan = { dateien, v: null, entschieden: '', gross: false, teller: !!s.tellerWahl && dateien.length === 1 && istBild(dateien[0]) }; s.tellerWahl = false;   /* „Vom Teller“: ein Foto eines fertigen Gerichts */
  if (dateien.length === 1) { try { s.scan.v = await W.mit(L('Datei wird vorbereitet …', 'Preparing the file …'), (w) => vorbereiten(dateien[0], { sprache: spr(), fortschritt: (i, n) => { w.anteil(n ? (i - 1) / n : null); w.text(fuelle(L('Seite {0} von {1} wird gezeichnet …', 'Drawing page {0} of {1} …'), i, n)); } })); } catch (f) { s.scan = null; melde(f.message); } }
  neuFenster('scan');
}
const naechsteId = () => Z.rezepte.reduce((m, r) => Math.max(m, +r.id || 0), 0) + 1;
async function scanSenden() {
  const sc = s.scan; if (!sc || !sc.dateien.length) return;
  if (!SK.anthropic) { schluesselFenster('anthropic', 'scan'); return; }
  if (E.scan.anbieter === 'mistral' && !SK.mistral && !sc.teller) { schluesselFenster('mistral', 'scan'); return; }
  const kats = scanKats(), opt = { anbieter: E.scan.anbieter, stufe: E.scan.stufe, schluessel: SK, kategorien: kats, sprache: spr() }, n = sc.dateien.length;
  fensterZu();
  if (n === 1) {
    try {
      const roh = await W.mit(sc.teller ? L('Claude sieht sich das Gericht an …', 'Claude is looking at the dish …') : L('Rezept wird gelesen …', 'Reading the recipe …'), (w) => erkennen(sc.v, { ...opt, vomTeller: !!sc.teller, fortschritt: (t) => w.text(t), beiAnweisung: befehlFrage })), r = rezeptAusScan(roh, { kategorien: kats, bild: sc.v.store, sprache: spr() });
      s.form = { ...formAus(null), name: r.name, cat: r.cat, servings: r.servings, prepTime: r.prepTime ?? '', img: r.img, ings: r.ings.map(zutatZeile).join('\n'), steps: r.steps.map((x) => x.txt).join('\n\n'), flavors: r.flavors, kiEntfernt: sc.v.liste.filter((e) => e.grund === 'meta' || sc.v.zugedeckt), ausScan: true };
      const vorschlag = !!sc.teller; s.scan = null; geh('form'); melde(vorschlag ? L('Ein Vorschlag. Bitte prüfen.', 'A suggestion. Please check.') : L('Gelesen. Bitte prüfen.', 'Read. Please check.'));
    } catch (f) { if (!f.abgebrochen) melde(f.message); neuFenster('scan'); }
    return;
  }
  /* Stapel: versteckter Text geht nie mit (ohne Rückfrage, am Rezept vermerkt); ein Befehl an eine KI im gelesenen Text → die Datei wird nicht gesendet. */
  const vorher = Z.rezepte, fehler = [], neuIds = []; let ok = 0, entfernt = 0;
  await W.mit(L('Dateien werden gelesen …', 'Reading the files …'), async (w) => {
    for (let i = 0; i < n; i++) { const d = sc.dateien[i]; w.anteil(i / n); w.text(fuelle(L('Datei {0} von {1}: {2}', 'File {0} of {1}: {2}'), i + 1, n, d.name));
      try {
        const v = await vorbereiten(d, { sprache: spr() });
        const r = rezeptAusScan(await erkennen(v, { ...opt, beiAnweisung: async () => false }), { kategorien: kats, bild: v.store, sprache: spr() }), jetzt = new Date().toISOString(), neu = normalisiere({ id: naechsteId(), uid: neueUid(), created: jetzt, modified: jetzt, ...r });
        if (v.liste.length) vermerken(neu, v.liste, 'scan'); entfernt += fundeZumEntscheiden(v.liste).length;
        Z.rezepte = [...Z.rezepte, neu]; neuIds.push(neu.uid); ok++;
      } catch (f) { fehler.push([d.name, f.abgebrochen ? L('Befehl an eine KI im Text. Nicht gesendet.', 'Instruction to an AI in the text. Not sent.') : f.message]); if (f.schluesselAbgelehnt || f.keinSchluessel) break; }
    }
  });
  sichern(); s.scan = null; s.kat = 'alle'; s.frage = ''; geh('start', {}, s.ansicht === 'start');
  melde(fuelle(L('{0} von {1} gelesen', '{0} of {1} read'), ok, n) + (entfernt ? ' · ' + fuelle(L('{0} versteckt entfernt', '{0} hidden removed'), entfernt) : ''), ok ? L('Rückgängig', 'Undo') : '', () => { Z.rezepte = vorher; sichern(); zeichne(true); });
  if (fehler.length) { fenster(`<h2>${L('Nicht gelesen', 'Not read')}</h2><ul class="ki-liste" id="scan-fehler">${fehler.map(([name, grund]) => `<li><b>${esc(name)}</b><br>${esc(grund)}</li>`).join('')}</ul><div class="reihe"><button class="knopf" data-a="fenster-zu">${L('Schließen', 'Close')}</button></div>`); zuTun = () => setTimeout(() => doppelPruefen(neuIds), 0); } else doppelPruefen(neuIds);   /* R6: das Fenster „Nicht gelesen“ zuerst */
  if (neuIds.length) setTimeout(() => nachEinlesen(neuIds.filter((u) => rezept(u))), 7200);   /* nach der Meldung mit „Rückgängig“ */
}

/* ---------- Anlegen und Bearbeiten ---------- */
function formHtml() {
  const f = s.form, kats = alleKategorien(Z.rezepte, Z.kategorien).filter((c) => c.art !== 'ohne');
  return `<div class="ueber"><h2 style="font-size:19px">${f.neu ? L('Neues Rezept', 'New recipe') : L('Rezept bearbeiten', 'Edit recipe')}</h2></div>${f.ueb ? `<p class="ab-hin" id="form-ueb">${esc(fuelle(L('Du bearbeitest die Übersetzung ({0}).', 'You are editing the translation ({0}).'), sprachName(f.ueb)))}</p>` : ''}
  <form class="felder" data-form="rezept">
   <label>${L('Name', 'Name')}<input class="feld" name="name" value="${esc(f.name)}" required autocomplete="off"></label>
   <div class="zwei"><label>${L('Kategorie', 'Category')}<select class="feld" name="cat"><option value="">${L('ohne Kategorie', 'no category')}</option>${kats.map((c) => `<option value="${esc(c.id)}" ${f.cat === c.id ? 'selected' : ''}>${esc(katName(c))}</option>`).join('')}</select></label>
   <label>${L('Neue Kategorie (statt Auswahl)', 'New category (instead of choosing)')}<input class="feld" name="katneu" value="${esc(f.katneu || '')}" placeholder="${L('z. B. Sushi', 'e.g. sushi')}" autocomplete="off"></label></div>
   ${Z.ordner.length ? `<label>${L('Event-Ordner', 'Event folder')}<select class="feld" name="folder"><option value="">${L('kein Event-Ordner', 'no event folder')}</option>${Z.ordner.map((o) => `<option value="${esc(o.id)}" ${String(o.id) === String(f.folder || '') ? 'selected' : ''}>${esc(ordTitel(o))}</option>`).join('')}</select></label>` : ''}
   <div class="zwei"><label>${L('Portionen', 'Servings')}<input class="feld" name="servings" type="number" min="1" max="99" value="${esc(f.servings)}"></label><label>${L('Zeit in Minuten', 'Time in minutes')}<input class="feld" name="prepTime" type="number" min="0" max="999" value="${esc(f.prepTime ?? '')}"></label></div>
   <label>${L('Zutaten, eine je Zeile (z. B. „200 g Mehl“)', 'Ingredients, one per line (e.g. “200 g flour”)')}<span class="mitmik"><textarea class="feld" name="ings" id="f-ings">${esc(f.ings)}</textarea>${mik('#f-ings')}</span></label>
   <label>${L('Schritte, einer je Absatz', 'Steps, one per paragraph')}<span class="mitmik"><textarea class="feld" name="steps" id="f-steps" style="min-height:170px">${esc(f.steps)}</textarea>${mik('#f-steps')}</span></label>
   <div class="formbild">${f.img ? `<img src="${esc(f.img)}" alt="">` : ''}<button type="button" class="knopf" data-a="bild-waehlen">${ic('kamera')}${f.img ? L('Anderes Foto', 'Other photo') : L('Foto dazu', 'Add a photo')}</button>${f.img ? `<button type="button" class="knopf" data-a="bild-weg">${L('Foto entfernen', 'Remove photo')}</button>` : ''}</div>
   ${formDoppelBand(f)}<div class="reihe"><button class="knopf akz" type="submit">${ic('haken')}${L('Speichern', 'Save')}</button><button class="knopf" type="button" data-a="zurueck">${L('Abbrechen', 'Cancel')}</button></div>
  </form>`;
}
function formAus(r) {
  return { neu: !r, uid: r?.uid || null, name: r?.name || '', cat: r?.cat || (s.kat !== 'alle' && s.kat !== KAT_OHNE && !s.kat.startsWith('ordner:') ? s.kat : ''), folder: r ? ordnerVonRezept(r, Z.ordner) : (s.kat.startsWith('ordner:') ? s.kat.slice(7) : ''), servings: r?.servings || 4, prepTime: r?.prepTime ?? '', img: r?.img || '',
    ings: (r?.ings || []).map(zutatZeile).join('\n'), steps: (r?.steps || []).map((x) => x.txt).join('\n\n') };
}
function formLesen(form) { const d = new FormData(form); for (const k of ['name', 'cat', 'servings', 'prepTime', 'ings', 'steps', 'katneu']) s.form[k] = d.get(k); if (d.has('folder')) s.form.folder = d.get('folder'); return d; }
/* Das Formular kennt nur den Text der Schritte. Was ein Schritt sonst trägt (seine Notiz), bleibt: zuerst am gleichen Text;
   bleiben danach gleich viele alte und neue Schritte übrig, der Reihe nach (ein umgeschriebener Schritt behält seine Notiz). */
function schritteMitNotiz(texte, alte) {
  const rest = (alte || []).map((x) => ({ x, frei: true }));
  const aus = texte.map((txt) => { const a = rest.find((y) => y.frei && String(y.x.txt).trim() === txt.trim()); if (a) a.frei = false; return a ? { ...a.x, txt } : null; });
  const offen = rest.filter((y) => y.frei), paaren = aus.filter((x) => !x).length === offen.length; let j = 0;
  return aus.map((x, i) => x || (paaren ? { ...offen[j++].x, txt: texte[i] } : { txt: texte[i] }));
}
/* Während das Formular offen war, kann das Rezept anders geworden sein (Abgleich mit einem anderen Gerät, eine Übersetzung im Hintergrund). Was man hier nicht angefasst hat, gilt so, wie es
   jetzt im Buch steht. Haben beide denselben Text geändert, bleibt die andere Fassung als eigenes Rezept: gibt ihren Namen zurück. */
function formNachtragen(f) {
  const jetzt = f.uid ? rezept(f.uid) : null; if (!f.von || !jetzt || jetzt === f.von) return '';
  const wie = (r) => formAus(f.ueb ? sicht(r, f.ueb) : r), a = wie(f.von), b = wie(jetzt), t = (x) => String(x ?? '').replace(/\r\n?/g, '\n').trim(); let streit = false;
  for (const k of ['name', 'cat', 'folder', 'servings', 'prepTime', 'img', 'ings', 'steps']) { if (t(f[k]) === t(a[k])) f[k] = b[k]; else if (t(a[k]) !== t(b[k]) && t(f[k]) !== t(b[k]) && ['name', 'servings', 'ings', 'steps'].includes(k)) streit = true; }
  f.von = jetzt; if (!streit) return ''; andereFassung(jetzt); return jetzt.name;
}
const andereFassung = (r) => { Z.rezepte = [...Z.rezepte, { ...structuredClone(r), uid: neueUid(), id: Z.rezepte.reduce((m, x) => Math.max(m, +x.id || 0), 0) + 1, name: `${r.name} (${L('andere Fassung', 'other version')})`, modified: new Date().toISOString() }]; };
const zweiSatz = (name) => fuelle(L('„{0}“ wurde auf zwei Geräten geändert. Beide Fassungen stehen im Buch.', '“{0}” was changed on two devices. Both versions are in the book.'), name);
async function formSpeichern(form, wahl = '') {
  const d = formLesen(form), f = s.form;
  if (!String(f.name).trim()) { melde(L('Bitte einen Namen eintragen.', 'Please enter a name.')); return; }
  const zwei = formNachtragen(f); let cat = f.cat; const katneu = String(d.get('katneu') || '').trim();   /* erst nachtragen: die Kategorie kann inzwischen anderswo geändert sein */
  if (katneu) {
    const da = alleKategorien(Z.rezepte, Z.kategorien).find((c) => katName(c).toLowerCase() === katneu.toLowerCase());
    if (da) cat = da.id; else { cat = 'eig_' + Date.now().toString(36); Z.kategorien = { ...Z.kategorien, eigene: [...Z.kategorien.eigene, { id: cat, de: katneu, symbol: 'karte' }] }; }
  }
  const alt = f.uid ? rezept(f.uid) : null, basis = alt && f.ueb ? sicht(alt, f.ueb) : alt, vor = basis ? formAus(basis) : null, zeilen = (t) => String(t ?? '').replace(/\r\n?/g, '\n');
  const textBlieb = !!vor && ['name', 'ings', 'steps'].every((k) => zeilen(vor[k]) === zeilen(f[k]));   /* nur Kategorie, Portionen, Zeit oder Foto geändert: eine Übersetzung bleibt */
  const roh = normalisiere({ ...(alt || { id: Z.rezepte.reduce((m, r) => Math.max(m, +r.id || 0), 0) + 1, uid: neueUid(), created: new Date().toISOString() }), name: f.name, cat, ...(findeOrdner(Z.ordner, f.folder) || f.folder === '' ? { folder: f.folder || '' } : {}), servings: f.servings, prepTime: f.prepTime === '' ? undefined : +f.prepTime, zeiten: alt?.zeiten && f.prepTime !== '' && +f.prepTime === alt.zeiten.zubereitung + alt.zeiten.kochen ? alt.zeiten : undefined /* Kochuhr: von Hand geänderte Zeit → die Aufteilung gilt nicht mehr */, img: f.img,
    ings: String(f.ings).split('\n').filter((t) => t.trim()).map(zutatAusZeile), steps: schritteMitNotiz(String(f.steps).split(/\n\s*\n|\n/).filter((t) => t.trim()), alt ? alt.steps : []), modified: new Date().toISOString() });
  if (!alt && !f.doppelOk && wahl !== 'eigen') {   /* R6: ein neues Rezept, das es ähnlich schon gibt – Hinweis im Formular, kein Zwischenfenster */
    if (wahl && f.doppel && rezept(f.doppel.alt)) { const ziel = rezept(f.doppel.alt), zus = wendeAn(ziel, { ...roh, translations: undefined }, wahl); delete zus.beispiel; s.form = null; rezeptSetzen(zus); if (!(f.notiz && NB.uebernommen(f.notiz, ziel.uid))) melde(fuelle(L('In „{0}“ übernommen', 'Merged into “{0}”'), ziel.name));   /* aus einer Notiz: „Notiz abhaken“ wie beim Speichern */ geh(s.formVon === 'baum' && breit() ? 'baum' : 'rezept', { uid: ziel.uid }, true); return; }
    const hash = await fingerabdruecke([...Z.rezepte, roh]).catch(() => new Map()), p = findeDoppel([...Z.rezepte, roh], [roh], { hash })[0];
    if (s.form !== f) return;
    if (p) { f.doppel = p; zeichne(); document.getElementById('form-doppel')?.scrollIntoView({ block: 'center' }); return; }
  }
  /* Klaus 28.11.: nach einem Foto-Scan ist das Bild meist die abfotografierte Seite – das Foto war nur zum Lesen da. Darum gleich ein
     KI-Bild anbieten. Ohne OpenAI-Schlüssel öffnet „KI-Bild“ erst das Schlüsselfenster und macht danach mit dem Bild weiter. */
  const kiAngebot = !alt && f.ausScan;
  const danach = (uid) => { s.form = null; if (!(f.notiz && NB.uebernommen(f.notiz, uid))) { if (kiAngebot) melde(SK.openai ? L('Gespeichert. Ein schöneres Bild von der KI?', 'Saved. A nicer picture from AI?') : L('Gespeichert. Für ein KI-Bild fehlt noch der OpenAI-Schlüssel.', 'Saved. An AI picture still needs the OpenAI key.'), SK.openai ? L('KI-Bild erzeugen', 'Create AI picture') : L('Schlüssel eintragen', 'Enter key'), () => A['ki-bild']({ dataset: { uid } })); else melde(zwei ? zweiSatz(zwei) : L('Gespeichert', 'Saved')); } geh(s.formVon === 'baum' && breit() ? 'baum' : 'rezept', { uid }, true); };
  if (alt && f.ueb && !textBlieb) { fassungFrage(alt, roh, f.ueb, () => danach(alt.uid)); return; }   /* eine Übersetzung bearbeitet: einmal fragen */
  const neu = ohneAlteUebersetzung(alt, alt && (f.ueb || textBlieb) ? { ...roh, name: alt.name, ings: alt.ings, steps: alt.steps } : roh, textBlieb);   /* Text unverändert: Name, Zutaten und Schritte bleiben, wie sie waren (nichts wird neu zerlegt, etwa „1 kleine Zwiebel“) */
  delete neu.beispiel; if (f.neu && f.flavors?.length) neu.flavors = f.flavors; if (f.neu && f.source) neu.source = f.source; if (f.kiEntfernt?.length) vermerken(neu, f.kiEntfernt, 'scan');   /* was vor der KI herausgenommen wurde, steht am Rezept */
  Z.rezepte = alt ? Z.rezepte.map((r) => (r.uid === alt.uid ? neu : r)) : [...Z.rezepte, neu];
  sichern(); danach(neu.uid); if (alt) geteiltesGeaendert(alt); if (!alt) setTimeout(() => nachEinlesen([neu.uid]), kiAngebot ? 7600 : 3600); else neuUebersetzen(alt, neu);   /* nach der Meldung „Gespeichert“ */

}

/* ---------- Einstellungen (Klaus 23.11.: „Werkstatt, was willst du da umbauen? Da wird nur eingestellt.“ Die Ansicht heißt im Code weiter `werkstatt`.) ---------- */
/* Die Zeile „Schriftgröße“ hinter dem Fenster zieht gleich mit (Klaus 30.12.2026: „immer noch 85%, obwohl ich auf 100 gestellt habe“) */
const schriftZeile = () => { const k = document.querySelector('.zeile[data-a=schrift] small'); if (k) k.textContent = E.schrift + ' %'; };
const zeile = (a, i, t, u, extra = '') => `<button class="zeile" data-a="${a}" ${extra}>${ic(i)}<span>${esc(t)}${u ? `<small>${esc(u)}</small>` : ''}</span>${ic('rechts', 'pf')}</button>`;
const frag = (t) => `<details class="frag"><summary aria-label="${L('Erklärung', 'Explanation')}">?</summary><p>${esc(t)}</p></details>`;
/* Klaus 23.11.: keine langen Listen. Sechs Themen; ein Tipp klappt eines auf. Erklärungen stehen hinter „?“ in der Kopfzeile des Themas. */
function werkstattHtml() {
  const n = Z.rezepte.filter(istInhalt).length, b = Z.rezepte.filter((r) => r.beispiel).length, bilder = Z.rezepte.filter((r) => istInhalt(r) && r.img).length;
  const themen = [
    ['sichern', 'tresor', WF.gruen, L('Sichern', 'Backup'), L('Die Rezepte liegen nur in diesem Gerät. Eine Sicherung als Datei schützt sie, wenn der Browser geleert wird, und bringt sie auf ein anderes Gerät; sie liest auch Dateien der alten App, aus Muttis Rezeptbuch und dem Mixarium. Der Tresor hält dazu mehrere Stände im Gerät (fünf automatische, zehn benannte) und hilft, wenn etwas falsch gelöscht oder eingelesen wurde. Mit einem Tresor-Ordner liegen alle Sicherungen an einem Ort, den alle Apps teilen: von Hand gespeicherte, einmal am Tag eine automatische (die letzten fünf bleiben), einzelne Rezepte und die Rezeptbücher der Bibliothek (von jedem Buch bleiben die fünf neuesten Sicherheitskopien). KI-Schlüssel kommen nie in eine Sicherung.', 'The recipes are stored on this device only. A backup file protects them when the browser is cleared and takes them to another device; it also reads files of the old app, Muttis Rezeptbuch and the Mixarium. The vault additionally keeps several states on the device (five automatic, ten named) and helps when something was deleted or imported by mistake. With a vault folder all backups are in one place that all apps share: those saved by hand, one automatic backup a day (the last five stay), single recipes and the recipe books of the library (the five newest safety copies of each book stay). AI keys never go into a backup.'),
      zeile('abg-auf', 'geraete', L('Mit anderen Geräten abgleichen', 'Sync with other devices'), E.abgleich ? L('an', 'on') : L('aus', 'off')) + zeile('sichern', 'laden', toBereit() ? L('Sicherung in den Tresor-Ordner', 'Backup to the vault folder') : L('Sicherung als Datei', 'Backup as a file')) + toZeilen() + (kannTeilen() ? zeile('sicherung-teilen', 'teilen', L('Sicherung teilen', 'Share backup'), L('Quick Share, Bluetooth, E-Mail …', 'Quick Share, Bluetooth, email …')) : '') + zeile('einlesen', 'ordner', L('Sicherung einlesen', 'Read a backup')) + zeile('qr-paket', 'qr', L('Mehrere Rezepte per QR-Code', 'Several recipes by QR code'), L('ohne Bilder, etwa 4 bis 8 je Code', 'without pictures, about 4 to 8 per code')) + zeile('tresor', 'tresor', L('Tresor', 'Vault'))],
    ['ki', 'funken', WF.violett, L('KI-Schlüssel', 'AI keys'), L('KI läuft nur mit deinem eigenen Schlüssel und nur, wenn du es auslöst. Anthropic (Claude) liest Fotos und Webseiten, OpenAI malt Bilder, Mistral liest Text (EU). Ein Schlüssel bleibt in diesem Gerät und kommt in keine Sicherung; die Kosten rechnet der Anbieter direkt mit dir ab.', 'AI runs only with your own key and only when you start it. Anthropic (Claude) reads photos and web pages, OpenAI draws pictures, Mistral reads text (EU). A key stays on this device and is in no backup; the provider bills you directly.'),
      `<div id="schl-liste">${Object.keys(ANBIETER).map((a) => zeile('schluessel', 'schluessel', ANBIETER[a].name, SK[a] ? L('gespeichert', 'saved') : L('noch keiner', 'none yet'), `data-anbieter="${a}"`)).join('')}</div>` + kiZeile('alle-uebersetzen', 'welt', L('Alle übersetzen', 'Translate all'), helferHinaus('uebersetzung', Z.rezepte.find(istInhalt) || { name: '–' }, spr()))],
    ['ordnung', 'karte', WF.gelb, L('Ordnung', 'Order'), '',
      zeile('geh', 'ordner', L('Alle Event-Ordner und Kategorien als Baum', 'All event folders and categories as a tree'), '', 'data-zu="baum"') + zeile('geh', 'karte', L('Kategorien', 'Categories'), '', 'data-zu="kategorien"') + zeile('geh', 'bild', L('Bilder', 'Pictures'), String(bilder), 'data-zu="bilder"')],
    ['aussehen', 'auge', WF.blau, L('Darstellung', 'Appearance'), '',
      zeile('sprache', 'welt', L('Sprache', 'Language'), E.sprache ? sprachName(E.sprache) : L('wie das Gerät', 'same as device')) + zeile('farbe', 'auge', L('Farbe, hell und dunkel', 'Colour, light and dark'), farbName(E.farbe) + ' · ' + Lk(TOENE[E.ton] || '', TOENE_EN[E.ton] || '')) + zeile('schrift', 'stift', L('Schriftgröße', 'Text size'), schriftWert(E.schrift) + ' %') + zeile('kontrast', 'kontrast', L('Hoher Kontrast', 'High contrast'), E.kontrast ? L('an', 'on') : L('aus', 'off'), `aria-pressed="${!!E.kontrast}"`) + zeile('einheiten', 'waage', L('Einheiten', 'Units'), einhName()) + zeile('hinweise', 'frage', L('Hinweis-Blasen', 'Tooltips'), E.hinweiseAus ? L('aus', 'off') : L('an', 'on'), `aria-pressed="${!E.hinweiseAus}"`) + (INST.zeigen() ? zeile('installieren', 'laden', L('Als App installieren', 'Install as an app')) : '')],
    ['beispiele', 'paket', WF.petrol, L('Rezepte holen', 'Get recipes'), '',
      zeile('pakete', 'paket', '🎁 ' + L('Rezepte holen', 'Get recipes'), L('Pakete zum Laden', 'Packages to load')) + zeile('erste-zeigen', 'hilfe', L('Erste Schritte zeigen', 'Show first steps'), ersteZeigen() ? L('stehen auf dem Start', 'shown on the start screen') : '') + zeile('beispiel', 'paket', L('Beispielbuch laden', 'Load example book'), beispielText()) + ZI.beispielZeile(zeile) + (b ? zeile('beispiele-uebernehmen', 'haken', L('Beispiele übernehmen', 'Keep the examples'), L('werden zu deinen Rezepten', 'become your recipes')) + zeile('beispiele-weg', 'muell', L('Beispiele entfernen', 'Remove examples'), String(b)) : '')],
    SR.thema(zeile),
    ZU.hilfeThema(zeile, '#7d8794'),
    ['aufraeumen', 'muell', WF.koralle, L('Aufräumen', 'Clean up'), '', zeile('alles-weg', 'muell', L('Alle Rezepte löschen', 'Delete all recipes'), L('mit Rückfrage', 'asks first'))],
  ];
  return `<div class="ueber"><h2 style="font-size:19px">${L('Einstellungen', 'Settings')}</h2><small>${fuelle(L('{0} Rezepte', '{0} recipes'), n)}</small></div>
  <div class="themen">${themen.map(([id, i, kc, titel, hilfe, zeilen, eigeneFrag]) => { const auf = s.werkAuf.has(id);
    return `<div class="gruppe ${auf ? 'auf' : ''}" data-g="${id}" style="--kc:${kc}"><div class="gkopf-zeile"><button class="gkopf" data-a="werk-auf" data-g="${id}" aria-expanded="${auf}">${kfeld(i)}<span>${esc(titel)}</span>${ic(auf ? 'hoch' : 'rechts', 'pf')}</button>${auf && hilfe ? (eigeneFrag || frag)(hilfe) : ''}</div>${auf ? `<div class="liste">${zeilen}</div>` : ''}</div>`; }).join('')}</div>
  <p class="quelle" id="fassung">${esc(ausgabe.titel)} ${FASSUNG}</p><p class="quelle"><a href="../impressum.html" target="_blank" rel="noopener">${L('Impressum · Datenschutz', 'Legal notice · Privacy')}</a></p>`;   /* Pflichtangabe; fehlte in der neuen App bis 0.19.14 */   /* kein Verweis auf die bisherige App (Klaus 23.11.: „Wir müssen nicht auf eine schlechtere Version verweisen.“) */
}

/* ---------- Kreativbuch (Klaus 25.11., R12): Bücher und Food-Zine als eigener Bereich in der Leiste, nicht mehr in den Einstellungen ---------- */
function kreativHtml() {
  const n = Z.rezepte.filter(istInhalt).length, zine = ZI.anzahl();
  return `<div class="ueber"><h2 style="font-size:19px">${L('Kreativbuch', 'Creative book')}</h2>${frag(L('Aus deinen Rezepten wird ein Buch: als PDF zum Drucken, als Datei zum Blättern, als Kreativbuch mit Texten von Claude in acht Stilen (mit Schlüssel oder über einen kopierten Auftrag ohne Schlüssel) oder aus eigenen Fotos und PDF-Seiten. Projekte heben ein angefangenes Buch auf. Food-Zine baut den Auftrag für ein Poster, das Claude oder ChatGPT zeichnet; die fertigen Bilder sammelst du unter „Meine Food-Zine-Bilder“.', 'Your recipes become a book: as a PDF to print, as a file to leaf through, as a creative book with texts by Claude in eight styles (with a key or via a copied request without a key), or from your own photos and PDF pages. Projects keep a book you started. Food zine builds the request for a poster that Claude or ChatGPT draws; you collect the finished pictures under “My food zine pictures”.'))}</div>
   <div class="gruppe kr-teil" data-g="buch"><h3>${L('Bücher', 'Books')}</h3><div class="liste">${KB.zeile(zeile)}${zeile('eb-auf', 'bild', L('Buch aus Bildern', 'Book from pictures'), L('eigene Fotos und PDF-Seiten', 'own photos and PDF pages'))}${zeile('kbp-auf', 'ordner', L('Projekte', 'Projects'), L('angefangene Bücher', 'books in progress'))}${zeile('buch', 'drucken', L('Als PDF drucken', 'Print as a PDF'), String(n), 'data-art="pdf"')}${zeile('buch', 'buch', L('Zum Blättern', 'To leaf through'), L('als Datei', 'as a file'), 'data-art="blaettern"')}</div></div>
   <div class="gruppe kr-teil" data-g="zine"><h3>${L('Food-Zine', 'Food zine')}</h3><div class="liste">${zeile('zine-auf', 'zine', L('Food-Zine', 'Food zine'), ZI.stand())}${zeile('kreativ-zine', 'bild', L('Meine Food-Zine-Bilder', 'My food zine pictures'), String(zine))}</div></div>`;
}

/* ---------- Fenster ---------- */
function fenster(html, fest = false) { const z = zuTun; zuTun = null; z?.(); $('fensterort').innerHTML = `<div class="schleier"${fest ? '' : ' data-a="fenster-zu"'}><div class="fenster" role="dialog" aria-modal="true">${html}</div></div>`; }   /* fest: ein Tipp daneben schließt nicht (geteiltes Rezept, Klaus 07.12.2026) */
function fensterZu() { document.getElementById('frag-blase')?.remove(); $('fensterort').innerHTML = ''; const z = zuTun; zuTun = null; z?.(); vollAbgleich(); }
function frage(titel, text, ja, tun, rot = true) { jaTun = tun; fenster(`<h2>${esc(titel)}</h2><p>${esc(text)}</p><div class="reihe"><button class="knopf ${rot ? 'rot' : 'akz'}" data-a="ja">${esc(ja)}</button><button class="knopf" data-a="fenster-zu">${L('Abbrechen', 'Cancel')}</button></div>`); }
let jaTun = null, zuTun = null;
/* Frage mit Antwort als Zusage (für Abläufe, die warten): Ja → true; Abbrechen, Schleier, Esc → false. html ist fertiges HTML. */
function frageP(titel, html, ja) { return new Promise((fertig) => { fenster(`<h2>${esc(titel)}</h2>${html}<div class="reihe"><button class="knopf akz" data-a="ja">${esc(ja)}</button><button class="knopf" data-a="fenster-zu">${L('Abbrechen', 'Cancel')}</button></div>`); jaTun = () => fertig(true); zuTun = () => fertig(false); }); }
function farbFenster() {
  fenster(`<h2>${L('Farbe', 'Colour')}</h2><div class="laeden" role="radiogroup" aria-label="${L('Hell oder dunkel', 'Light or dark')}" style="margin-bottom:10px">${[['hell', 'sonne', L('Hell', 'Light')], ['dunkel', 'mond', L('Dunkel', 'Dark')]].map(([t, i, n]) => `<button class="chip" role="radio" aria-checked="${E.ton === t}" data-a="ton" data-ton="${t}">${ic(i)}${n}</button>`).join('')}</div><div class="fleckliste" role="menu">${Object.entries(FARBEN).map(([n, f]) => `<button role="menuitemradio" aria-checked="${E.farbe === n}" data-a="farbe-wahl" data-farbe="${n}"><span class="fleck" style="background:linear-gradient(135deg,${f.k[0]},${f.k[2]})"></span>${esc(farbName(n))}</button>`).join('')}</div>`);
}
const farbName = (n) => Lk(FARBEN[n]?.de || '', FARBEN[n]?.en || '');

/* ---------- Sicherung, Beispiele ---------- */
/* ---------- KI-Schlüssel: dieselben Speicher-Namen wie die bisherige App, damit ein dort hinterlegter Schlüssel gilt ---------- */
/* Kern: ki/schluessel.mjs. Die Schlüssel liegen im Kern-Speicher dieses Geräts; einer aus der bisherigen App gilt weiter (nur gelesen). */
let S = null; const SK = { anthropic: '', openai: '', mistral: '', pollinations: '' };
async function schlLaden() { for (const a of Object.keys(SK)) SK[a] = await S.hol(a).catch(() => ''); }
function schluesselFenster(a = 'openai', danach = '') {
  const B = ANBIETER[a] || ANBIETER.openai, tP = fuelle(L('Prüfen: schickt eine kleinste Anfrage an {0} und sagt, ob der Schlüssel funktioniert', 'Check: sends a minimal request to {0} and tells whether the key works'), B.name);
  fenster(`<h2 class="imp-kopf">${ic('schluessel')}<span>${esc(B.name)}</span>${frag(schlErklaerung(a, spr()))}</h2>
   <form data-form="schluessel" data-anbieter="${esc(a)}" data-danach="${esc(danach)}"><input type="password" class="feld" id="schl-feld" autocomplete="off" placeholder="${esc(B.beginn)}…" value="${esc(SK[a])}" style="width:100%" aria-label="${esc(B.name)}-${L('Schlüssel', 'key')}">
   <p class="schl-stand" id="schl-stand" role="status"></p>
   <div class="reihe"><button class="knopf akz gross" type="submit">${ic('haken')}${L('Speichern', 'Save')}</button><a class="knopf" id="schl-holen" href="${esc(schluesselAdresse(a))}" target="_blank" rel="noopener noreferrer" title="${esc(fuelle(L('Öffnet die Seite von {0}, auf der du einen Schlüssel erstellst', 'Opens the page of {0} where you create a key'), B.name))}">${ic('link')}${L('Schlüssel holen', 'Get a key')}</a><button class="rund" type="button" data-a="schluessel-pruefen" data-anbieter="${esc(a)}" aria-label="${esc(tP)}" title="${esc(tP)}">${ic('schild')}</button>${SK[a] ? `<button class="rund rot" type="button" data-a="schluessel-weg" data-anbieter="${esc(a)}" aria-label="${L('Schlüssel löschen', 'Delete key')}" title="${L('Schlüssel löschen', 'Delete key')}">${ic('muell')}</button>` : ''}</div></form>`);
}
/* ---------- Bild-Blatt: Tipp aufs Bild. Ansehen, anpassen, ersetzen, von der KI erzeugen lassen. Gelöscht wird im Bilder-Ordner. ---------- */
function bildBlatt(uid) {
  const r = rezept(uid); if (!r) return;
  const held = document.querySelector('.rezept-held>img'), a = held?.naturalWidth > 64 ? aufloesung(held.naturalWidth, held.getBoundingClientRect().width, devicePixelRatio) : null;   /* Klaus 26.11.: der Hinweis gehört hierher, nicht dauerhaft aufs Bild */
  fenster(`<h2>${esc(r.name)}</h2>${r.img ? `<img class="bb-bild" data-a="bild-voll" src="${esc(r.img)}" alt="${esc(r.name)}">` : `<p>${L('Dieses Rezept hat noch kein Bild.', 'This recipe has no picture yet.')}</p>`}${a && !a.genug ? `<p class="bb-hinweis">${ic('bild')}${esc(fuelle(L('Das Bild hat {0} px. Auf großen Bildschirmen kann es weich wirken – ein neues Foto oder ein KI-Bild wird schärfer.', 'The picture is {0} px wide. On large screens it may look soft – a new photo or an AI picture will be sharper.'), held.naturalWidth))}</p>` : ''}
   <div class="liste" style="margin-top:10px">${r.img ? zeile('zuschnitt', 'zuschnitt', L('Ausschnitt anpassen', 'Adjust section'), L('verschieben und vergrößern', 'move and enlarge')) : ''}
   ${zeile('bild-dazu', 'kamera', r.img ? L('Bild ersetzen', 'Replace picture') : L('Bild einfügen', 'Add picture'), L('Foto aufnehmen oder Datei wählen', 'Take a photo or choose a file'), `data-uid="${esc(uid)}"`)}
   ${zeile('ki-bild', 'funken', L('Bild von der KI erzeugen', 'Create picture with AI'), 'OpenAI, ' + kostenBild(), `data-uid="${esc(uid)}"`)}
   ${zeile('gratis-bild', 'bild', L('Foto über Pollinations', 'Photo via Pollinations'), SK.pollinations ? L('mit deinem Pollinations-Schlüssel', 'with your Pollinations key') : L('braucht einen eigenen Pollinations-Schlüssel', 'needs your own Pollinations key'), `data-uid="${esc(uid)}"`)}
   ${zeile('zine', 'zine', L('Food-Zine', 'Food zine'), ZI.stand())}</div>
   <div class="reihe" style="margin-top:10px"><button class="knopf" data-a="fenster-zu">${L('Schließen', 'Close')}</button>${frag(L('Ein Bild löschst du in den Einstellungen unter „Bilder“.', 'You delete a picture in the settings under “Pictures”.'))}</div>`);
}
const kostenBild = () => Lk(KOSTEN.de, KOSTEN.en);
/* Meldungen, die der Kern nur deutsch kennt (Sicherung lesen, Bild erzeugen): hier steht ihr englisches Paar, der deutsche Satz ist der Schlüssel. */
function fehlerText(f, sonst = '') {
  const m = String(f?.message || ''), http = m.match(/^(.*) \(HTTP (\d+)\)\.?$/);
  const fest = { 'Die Datei ist keine gültige Sicherung (kein JSON).': L('Die Datei ist keine gültige Sicherung (kein JSON).', 'The file is not a valid backup (no JSON).'), 'In der Datei stehen keine Rezepte.': L('In der Datei stehen keine Rezepte.', 'There are no recipes in the file.'),
    'Kein Bild erhalten': L('Kein Bild erhalten', 'No picture received'), 'Bild konnte nicht gelesen werden': L('Bild konnte nicht gelesen werden', 'The picture could not be read'), 'Kein OpenAI-Schlüssel': L('Kein OpenAI-Schlüssel', 'No OpenAI key'),
    'Der OpenAI-Schlüssel wurde abgelehnt. Bitte prüfen.': L('Der OpenAI-Schlüssel wurde abgelehnt. Bitte prüfen.', 'The OpenAI key was rejected. Please check it.'), 'OpenAI meldet: Limit erreicht oder kein Guthaben.': L('OpenAI meldet: Limit erreicht oder kein Guthaben.', 'OpenAI reports: limit reached or no credit.'),
    'Pollinations verlangt jetzt einen eigenen Schlüssel.': L('Pollinations verlangt jetzt einen eigenen Schlüssel.', 'Pollinations now requires your own key.'), 'Pollinations lehnt den Schlüssel ab. Bitte prüfen.': L('Pollinations lehnt den Schlüssel ab. Bitte prüfen.', 'Pollinations rejects the key. Please check it.'), 'Pollinations meldet: Guthaben des Kontos aufgebraucht.': L('Pollinations meldet: Guthaben des Kontos aufgebraucht.', 'Pollinations reports: the account’s credit is used up.') };
  if (fest[m]) return fest[m];
  if (http && http[1] === 'Der Gratis-Dienst antwortet nicht') return fuelle(L('Der Gratis-Dienst antwortet nicht (HTTP {0}).', 'The free service does not answer (HTTP {0}).'), http[2]);
  if (http && http[1] === 'Bild-Adresse nicht abrufbar') return fuelle(L('Bild-Adresse nicht abrufbar (HTTP {0})', 'Picture address not reachable (HTTP {0})'), http[2]);
  return m || sonst;
}
async function bildErzeugen(uid, gratis) {
  const r = rezept(uid); if (!r) return; fensterZu();
  const frei = await ZU.bildFreigabe(r, gratis); if (!frei) return;   /* steht im Auftrag ein Befehl an eine KI, entscheidet erst der Mensch */
  try {
    const img = await W.mit(gratis ? L('Gratis-Foto wird erzeugt …', 'Creating free photo …') : L('KI-Bild wird erzeugt (etwa 20 s) …', 'Creating AI picture (about 20 s) …'), async (w) => { const roh = gratis ? await gratisBild(frei, { schluessel: SK.pollinations }) : await kiBild(SK.openai, frei); w.text(L('Bild wird gespeichert …', 'Saving the picture …')); return bildAusDatei(await (await fetch(roh)).blob()); }), vorher = Z.rezepte;
    Z.rezepte = Z.rezepte.map((x) => (x.uid === uid ? { ...x, img, imgCrop: { x: 50, y: 50, scale: 1 } } : x)); sichern(); zeichne();
    melde(r.img ? L('Bild ersetzt', 'Picture replaced') : L('Bild eingefügt', 'Picture added'), L('Rückgängig', 'Undo'), () => { Z.rezepte = vorher; sichern(); zeichne(); }); geteiltesGeaendert(r);
  } catch (f) { const t = fehlerText(f, L('Es kam kein Bild zurück.', 'No picture came back.')); if (gratis && f?.schluessel) melde(t, L('Schlüssel', 'Key'), () => schluesselFenster('pollinations', 'gratis:' + uid)); else melde(t); }
}
/* ---------- Tresor ---------- */
let tr = null;
const datum = (ts) => new Date(ts).toLocaleString(geb(), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
/* Der Kern nennt einen Stand ohne eigenen Namen „Automatisch“ oder „Sicherung“; gezeigt wird das in der Sprache der Oberfläche. */
const tresorName = (x) => (x.name === 'Automatisch' ? L('Automatisch', 'Automatic') : x.name === 'Sicherung' ? L('Sicherung', 'Backup') : x.name);
/* Der Stand wird sofort festgehalten (schreibe ist synchron), abgelegt wird nebenher. Der Tresor ist eine Zugabe, er hält nichts auf. */
function tresorAuto() { if (!tr || !Z.rezepte.some(istInhalt)) return Promise.resolve(); const sich = schreibe(Z); return tr.ablegen(sich, 'auto').catch(() => {}); }
async function tresorFenster() {
  const l = await tr.liste().catch(() => []);
  fenster(`<h2>${L('Tresor', 'Vault')}</h2><form data-form="tresor" class="reihe"><input name="name" placeholder="${L('Name, zum Beispiel: vor dem Aufräumen', 'Name, for example: before tidying up')}" style="flex:1;min-width:0"><button class="knopf akz" type="submit">${ic('tresor')}${L('Jetzt sichern', 'Back up now')}</button></form>
   ${l.length ? `<div class="liste tr-liste" style="margin-top:12px">${l.map((x) => `<div class="zeile">${ic(x.art === 'auto' ? 'uhr' : 'tresor')}<span>${esc(tresorName(x))}<small>${esc(datum(x.ts))} · ${fuelle(L('{0} Rezepte', '{0} recipes'), x.anzahl)}</small></span><button class="chip" data-a="tresor-holen" data-id="${esc(x.id)}">${L('Zurückholen', 'Restore')}</button><button class="chip" data-a="tresor-datei" data-id="${esc(x.id)}" aria-label="${L('Als Datei speichern', 'Save as a file')}">${ic('laden')}</button><button class="chip" data-a="tresor-weg" data-id="${esc(x.id)}" aria-label="${L('Diesen Stand löschen', 'Delete this state')}">${ic('muell')}</button></div>`).join('')}</div>` : `<p style="margin-top:12px">${L('Noch kein Stand im Tresor.', 'No state in the vault yet.')}</p>`}
   <div class="reihe" style="margin-top:12px"><button class="knopf" data-a="fenster-zu">${L('Schließen', 'Close')}</button></div>`);
}
/* Eine Datei hinausgeben (Klaus 07.12.2026, Schritt 3.2). Im Browser ein Download wie bisher; in der APK Androids Speichern-Dialog.
   Gemeldet wird, was wirklich geschah: „gespeichert“ nur, wenn eine Datei liegt – vorher meldete die APK es auch ohne Datei. */
async function dateiGeben(name, inhalt, typ, gut) {
  const r = await dateiSpeichern(name, inhalt, typ);
  if (r.art === 'heruntergeladen') melde(gut);
  else if (r.art === 'gespeichert') melde(gut + ' · ' + r.ort);
  else if (r.art === 'abgebrochen') melde(L('Nicht gespeichert', 'Not saved'));
  else melde(fuelle(L('Speichern ging nicht: {0}', 'Saving failed: {0}'), r.text));
  return r;
}
/* Teilen über das Teilen-Menü (APK: Plugin, Browser: navigator.share). Geht beides nicht, wird gespeichert, und das steht da. */
async function dateiTeilenGeben(name, inhalt, typ, gut) {
  const r = await dateiTeilen(name, inhalt, typ, name);
  if (r.art === 'nicht-moeglich') { melde(L('Teilen geht hier nicht, die Datei wird gespeichert.', 'Sharing is not possible here; the file is saved instead.')); return dateiGeben(name, inhalt, typ, gut); }
  if (r.art === 'fehler') melde(fuelle(L('Teilen ging nicht: {0}', 'Sharing failed: {0}'), r.text));
  return r;
}
const kannTeilen = () => !!dateiBruecke() || !!navigator.canShare;
/* Text oder Link teilen (Paket H, Klaus 08.12.2026: „Teilen wird nur in die Zwischenablage kopiert.“): APK über Androids Teilen-Menü
   (Plugin AppDatei), Browser über navigator.share. Landet es doch in der Zwischenablage, steht das da – mit dem Grund. */
async function textTeilenGeben(text, titel) {
  const r = await teileText(text, titel);
  if (r.art === 'kopiert') melde(r.alt ? L('Diese Fassung der App kann noch nicht teilen – in die Zwischenablage kopiert. Bitte die App aktualisieren.', 'This version of the app cannot share yet – copied to the clipboard. Please update the app.') : L('Teilen geht hier nicht – in die Zwischenablage kopiert.', 'Sharing is not possible here – copied to the clipboard.'));
  else if (r.art === 'fehler') melde(fuelle(L('Teilen ging nicht: {0}', 'Sharing failed: {0}'), r.text));
  return r;
}

/* ---------- Tresor-Ordner (Klaus 07.12.2026: „Die Sicherungen können als JSON gemacht werden, aber das Backup der App, und das soll alles
   im Prinzip alles an einem Ort sein. Auch von meinem Mixarium.“). Kern: oberflaeche/tresorordner.mjs. Ein Ordner, einmal gewählt; darin
   <Ordner>/Mein Rezeptbuch/Sicherungen und …/Rezepte. Der In-App-Tresor oben bleibt, wie er ist.
   Der Kern wird erst geladen, wenn er gebraucht wird (Einstellungen, Leiste „Erste Schritte“, oder ein Ordner ist schon gewählt): der Start
   bleibt so schnell wie vorher. E.tresorOrdner = { ort } merkt sich nur, DASS einer gewählt ist; die Erlaubnis hält die Plattform. ---------- */
const TO = { t: null, m: null, stand: null, laedt: null };
const tresorMoeglich = () => { try { return !!window.Capacitor?.isNativePlatform?.() || location.protocol === 'app:' || typeof window.showDirectoryPicker === 'function'; } catch { return false; } };
function tresorOrdnerBereit() {
  return (TO.laedt ||= import('../kern/oberflaeche/tresorordner.mjs').then(async (m) => { TO.m = m; TO.t = m.tresorOrdner({ titel: ausgabe.titel, nativ: await m.tresorNativ(globalThis, ausgabe.name) }); TO.stand = await TO.t.stand(); return TO.t; }));
}
const toSatz = () => (TO.m ? Lk(TO.m.SATZ.de, TO.m.SATZ.en) : '');
async function toStandNeu() { if (!TO.t) return null; TO.stand = await TO.t.stand(); if (TO.stand.gewaehlt) E.tresorOrdner = { ort: TO.stand.ort }; return TO.stand; }
/* Die Zeilen in Einstellungen → Sichern. Bis der Kern geladen ist, steht eine Zeile „wird gesucht“ da; danach wird neu gezeichnet. */
function toZeilen() {
  if (!TO.t) { tresorOrdnerBereit().then(() => { if (s.ansicht === 'werkstatt') zeichne(); }).catch(() => {}); return `<div class="zeile to-zeile" id="to-stand">${ic('ordner')}<span>${L('Tresor-Ordner', 'Vault folder')}<small>…</small></span></div>`; }
  if (!TO.t.kann) return `<div class="zeile to-zeile" id="to-stand" data-to="keiner">${ic('ordner')}<span>${L('Tresor-Ordner', 'Vault folder')}<small>${L('In diesem Browser lässt sich kein fester Ordner wählen; Sicherungen landen im Download-Ordner. In der App und am Computer (Chrome, Edge) geht es.', 'This browser cannot keep a fixed folder; backups go to the downloads folder. It works in the app and on a computer (Chrome, Edge).')}</small></span></div>`;
  const st = TO.stand || {}, auto = E.tresorOrdnerAuto?.tag ? ' · ' + fuelle(L('automatisch zuletzt {0}', 'last automatic {0}'), E.tresorOrdnerAuto.tag) : '';
  if (!st.gewaehlt) return zeile('to-waehlen', 'ordner', L('Tresor-Ordner wählen', 'Choose vault folder'), toSatz(), 'id="to-stand" data-to="frei"');
  return zeile('to-waehlen', 'ordner', L('Tresor-Ordner', 'Vault folder'), `„${st.ort}“ · ${L('ändern', 'change')}${auto}`, 'id="to-stand" data-to="gewaehlt"')
    + (st.erlaubnis === 'fragen' ? zeile('to-bestaetigen', 'schild', L('Zugriff auf den Tresor-Ordner bestätigen', 'Confirm access to the vault folder'), L('nach einem Neustart des Browsers einmal', 'once after the browser restarted'), 'id="to-bestaetigen"') : '')
    + zeile('to-rezepte', 'karte', L('Einzelne Rezepte in den Tresor-Ordner', 'Single recipes to the vault folder'), L('ankreuzen, je Rezept eine Datei', 'tick them, one file per recipe'));
}
const toBereit = () => !!(TO.t?.kann && TO.stand?.gewaehlt && TO.stand.erlaubnis === 'ja');
/* Wählen: vorher der Satz, damit alle Apps denselben Ordner nehmen. Zurück true, wenn danach einer gewählt ist. */
async function toWaehlen() {
  const t = await tresorOrdnerBereit(); if (!t.kann) { melde(L('In diesem Browser lässt sich kein Ordner wählen.', 'This browser cannot choose a folder.')); return false; }
  const ja = await frageP(L('Tresor-Ordner wählen', 'Choose vault folder'), `<p id="to-satz">${esc(toSatz())}</p><p class="ftext">${esc(fuelle(L('Darin legt die App den Ordner „{0}“ an, mit „Sicherungen“ und „Rezepte“. Einmal gewählt, bleibt er gemerkt.', 'The app creates the folder “{0}” in it, with “Sicherungen” and “Rezepte”. Once chosen, it is remembered.'), t.ordner.app))}</p>`, L('Ordner wählen', 'Choose folder'));
  if (!ja) return false;
  try { const r = await t.waehlen(); if (!r) { melde(L('Kein Ordner gewählt', 'No folder chosen')); return false; } }
  catch (f) { melde(/not implemented|UNIMPLEMENTED/i.test(String(f?.message || f?.code || f)) ? L('Diese Fassung der App kennt den Tresor-Ordner noch nicht. Bitte die App aktualisieren.', 'This version of the app does not know the vault folder yet. Please update the app.') : fuelle(L('Der Ordner ließ sich nicht wählen: {0}', 'The folder could not be chosen: {0}'), String(f?.message || f))); return false; }
  const st = await toStandNeu(); E.tresorOrdnerAuto = null; sichern(); if (s.ansicht === 'werkstatt') zeichne();
  melde(fuelle(L('Tresor-Ordner: „{0}“', 'Vault folder: “{0}”'), st?.ort || '')); tresorAutoPlanen(1500);
  return !!st?.gewaehlt;
}
/* Bereit machen für eine Handlung: geladen, gewählt, Zugriff bestätigt. Fragt nur, wenn nötig. */
async function toKlar(wahlAnbieten = true) {
  await tresorOrdnerBereit(); await toStandNeu();
  if (toBereit()) return true;
  if (TO.stand?.gewaehlt && TO.stand.erlaubnis === 'fragen') { if (await TO.t.bestaetigen()) { await toStandNeu(); return toBereit(); } melde(L('Kein Zugriff auf den Tresor-Ordner', 'No access to the vault folder')); return false; }
  return wahlAnbieten && TO.t.kann ? toWaehlen() : false;
}
const groesse = (b) => (b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
/* „Sicherung einlesen“ mit gewähltem Ordner: die Dateien darin, neueste zuerst, Sicherungen und Rezepte getrennt. Der Dateiwähler bleibt. */
async function toListeFenster() {
  const t = TO.t; let l;
  try { l = await W.mit(L('Tresor-Ordner wird gelesen …', 'Reading the vault folder …'), () => t.liste()); } catch (f) { melde(fuelle(L('Der Tresor-Ordner ließ sich nicht lesen: {0}', 'The vault folder could not be read: {0}'), String(f?.message || f))); return; }
  const z = (art, x) => `<button class="zeile" data-a="to-lesen" data-art="${art}" data-name="${esc(x.name)}">${ic(art === 'rezepte' ? 'karte' : x.auto ? 'uhr' : 'tresor')}<span>${esc(x.name.replace(/\.json$/i, ''))}<small>${x.datum ? esc(datum(x.datum)) + ' · ' : ''}${esc(groesse(x.groesse))}${x.auto ? ' · ' + L('automatisch', 'automatic') : ''}</small></span>${ic('rechts', 'pf')}</button>`;
  const teil = (titel, art, liste, leer) => `<h3 class="to-teil">${esc(titel)}</h3>${liste.length ? `<div class="liste to-liste" data-teil="${art}">${liste.map((x) => z(art, x)).join('')}</div>` : `<p class="ftext" data-teil="${art}">${esc(leer)}</p>`}`;
  fenster(`<h2 class="imp-kopf">${ic('ordner')}<span>${L('Sicherung einlesen', 'Read a backup')}<small>${esc(fuelle(L('Tresor-Ordner „{0}“ · {1}', 'Vault folder “{0}” · {1}'), TO.stand?.ort || '', t.ordner.app))}</small></span></h2>
   ${teil(L('Sicherungen', 'Backups'), 'sicherungen', l.sicherungen, L('Noch keine Sicherung im Tresor-Ordner.', 'No backup in the vault folder yet.'))}
   ${teil(L('Einzelne Rezepte', 'Single recipes'), 'rezepte', l.rezepte, L('Noch keine einzelnen Rezepte im Tresor-Ordner.', 'No single recipes in the vault folder yet.'))}
   <div class="reihe" style="margin-top:12px"><button class="knopf" data-a="einlesen-datei">${ic('datei')}${L('Andere Datei wählen …', 'Choose another file …')}</button><button class="knopf" data-a="fenster-zu">${L('Schließen', 'Close')}</button></div>`);
}
async function toLesen(art, name, wiederherstellen = false) {   /* wiederherstellen (Erste Schritte): ausdrücklich gewollt, also die bisherige Frage */
  try { const text = await W.mit(L('Datei wird eingelesen …', 'Reading the file …'), () => TO.t.lies(art, name)); (wiederherstellen ? dateiFrageAlt : dateiFrage)(lies(text), name); }
  catch (f) { melde(fehlerText(f, L('Die Datei konnte nicht gelesen werden.', 'The file could not be read.'))); }
}
/* Komplett-Sicherung von Hand in den Ordner. Ohne Ordner (oder ohne Tür) wie bisher als Datei. */
async function toSichern() {
  const text = JSON.stringify(schreibe(Z));
  try { const r = await TO.t.sicherungSpeichern(text); melde(L('Sicherung gespeichert', 'Backup saved') + ' · ' + r.name); E.tresorOrdnerAuto = { ...(E.tresorOrdnerAuto || {}), pruef: await TO.m.pruefwert(text) }; sichern(); }
  catch (f) { melde(fuelle(L('Speichern ging nicht: {0}', 'Saving failed: {0}'), String(f?.message || f))); }
}
/* Einzelne Rezepte ankreuzen → je Rezept eine Datei unter seinem Namen in „Rezepte“. Vorgewählt: die gezeigte Kategorie. */
const TR = { wahl: new Set() };
function toRezepteFenster() {
  const alle = Z.rezepte.filter(istInhalt), kats = alleKategorien(Z.rezepte, Z.kategorien), katVon = new Map(kats.map((c) => [c.id, c]));
  TR.wahl = new Set((s.kat && s.kat !== 'alle' && !s.kat.startsWith('ordner:') ? alle.filter((r) => katVonRezept(r) === s.kat) : []).map((r) => r.uid));
  const reihe = kats.flatMap((c) => alle.filter((r) => katVonRezept(r) === c.id)), rest = alle.filter((r) => !reihe.includes(r));
  fenster(`<h2 class="imp-kopf">${ic('karte')}<span>${L('Einzelne Rezepte in den Tresor-Ordner', 'Single recipes to the vault folder')}<small>${esc(TO.t.ordner.rezepte)}</small></span></h2>
   <p class="ftext">${L('Je Rezept eine Datei unter seinem Namen, mit Bild. Die App liest sie wieder ein.', 'One file per recipe under its name, with the picture. The app reads them back in.')}</p>
   <div class="reihe"><button class="knopf klein" data-a="to-alle">${L('Alle', 'All')}</button><button class="knopf klein" data-a="to-keine">${L('Keine', 'None')}</button></div>
   <div class="liste pq-liste" id="to-liste">${[...reihe, ...rest].map((r) => `<label class="zeile pq-zeile"><input type="checkbox" class="to-wahl" value="${esc(r.uid)}"${TR.wahl.has(r.uid) ? ' checked' : ''}><span>${esc(r.name)}<small>${katVon.has(katVonRezept(r)) ? esc(katName(katVon.get(katVonRezept(r)))) : ''}</small></span></label>`).join('')}</div>
   <div class="reihe"><button class="knopf akz gross" data-a="to-rezepte-los" id="to-rezepte-los">${ic('laden')}<span id="to-anzahl">${toAnzahl()}</span></button></div>`);
}
const toAnzahl = () => (TR.wahl.size === 1 ? L('1 Rezept speichern', 'Save 1 recipe') : fuelle(L('{0} Rezepte speichern', 'Save {0} recipes'), TR.wahl.size));
async function toRezepteLos() {
  const rz = Z.rezepte.filter((r) => TR.wahl.has(r.uid)); if (!rz.length) { melde(L('Bitte Rezepte ankreuzen.', 'Please tick some recipes.')); return; }
  try { const r = await W.mit(L('Rezepte werden gespeichert …', 'Saving the recipes …'), () => TO.t.rezepteSpeichern(rz.map((x) => ({ name: x.name, text: JSON.stringify(schreibeEinzeln(Z, x)) })))); fensterZu(); melde(r.namen.length === 1 ? fuelle(L('Gespeichert: {0}', 'Saved: {0}'), r.namen[0]) : fuelle(L('{0} Rezepte im Tresor-Ordner gespeichert', '{0} recipes saved in the vault folder'), r.namen.length)); }
  catch (f) { melde(fuelle(L('Speichern ging nicht: {0}', 'Saving failed: {0}'), String(f?.message || f))); }
}
/* Automatische Sicherung: höchstens einmal am Tag, nur nach einer Änderung, die letzten fünf bleiben (Kern; bis 0.44 zehn). Läuft im Leerlauf, frühestens
   einige Sekunden nach dem Start, und beim Verlassen der App – nie auf dem Weg zum ersten Bild. Ohne gewählten Ordner geschieht nichts
   (der Kern wird dann gar nicht erst geladen). */
let toAutoUhr = 0, toAutoLaeuft = false;
function tresorAutoPlanen(ms = 8000) { if (!E.tresorOrdner) return; clearTimeout(toAutoUhr); toAutoUhr = setTimeout(() => (globalThis.requestIdleCallback || ((f) => setTimeout(f, 50)))(() => tresorAutoOrdner(), { timeout: 10000 }), ms); }
/* Quanto costa? (Klaus 07.12.2026): „1 neuer Bon“ – liegt in <Tresor>/Bons/ ein PDF oder .txt, das die App noch nicht gemeldet hat.
   Geprüft im Leerlauf nach dem Start und beim Zurückkommen in die App (höchstens alle 30 s), nur mit gewähltem Tresor-Ordner. */
let bonsZuletzt = 0;
async function bonsPruefen() {
  if (!E.tresorOrdner || Date.now() - bonsZuletzt < 30000) return; bonsZuletzt = Date.now();
  try { const t = await tresorOrdnerBereit(); if (!t.kann || !t.bons || !toBereit()) return; const l = await t.bonListe(), alt = new Set(E.bonsGesehen || []), neu = l.filter((b) => !alt.has(b.name));
    E.bonsGesehen = l.map((b) => b.name).slice(0, 300); if (neu.length || alt.size !== E.bonsGesehen.length) sichern();
    if (neu.length) melde(neu.length === 1 ? L('1 neuer Bon', '1 new receipt') : fuelle(L('{0} neue Bons', '{0} new receipts'), neu.length), L('Ansehen', 'View'), () => kostenUi().then((k) => k.bonsFenster()).catch(() => {}));
  } catch { /* nächstes Mal */ }
}
async function tresorAutoOrdner() {
  bonsPruefen();
  if (toAutoLaeuft || !E.tresorOrdner || !Z.rezepte.some(istInhalt)) return; toAutoLaeuft = true;
  try { const t = await tresorOrdnerBereit(); if (!t.kann) return; const r = await t.autoSichern(JSON.stringify(schreibe(Z)), E.tresorOrdnerAuto); TO.stand = await t.stand();
    if (r.art === 'geschrieben') { E.tresorOrdnerAuto = r.merker; sichern(); } else if (r.art === 'kein-ordner') { E.tresorOrdner = null; sichern(); } }
  catch { /* nächstes Mal wieder; die Sicherung von Hand bleibt */ } finally { toAutoLaeuft = false; }
}
/* Leiste „Erste Schritte“ auf einem frischen Gerät: Ordner wählen und die neueste Komplett-Sicherung einlesen. */
async function toWiederherstellen() {
  if (!(await toKlar())) return;
  if (await bibUi().then((u) => u.angebot()).catch(() => false)) return;   /* Bibliothek (08.12.2026): liegt dort ein Buch, wird es angeboten */
  let l; try { l = await TO.t.liste(); } catch { l = { sicherungen: [] }; }
  const neu = l.sicherungen.find((x) => x.groesse > 0);   /* eine leere Datei (Schreiben unterbrochen) ist keine Sicherung */
  if (!neu) { melde(fuelle(L('Im Tresor-Ordner liegt noch keine Sicherung von {0}.', 'There is no backup of {0} in the vault folder yet.'), TO.t.ordner.app)); return toListeFenster(); }
  await toLesen('sicherungen', neu.name, true);
}
function einfuegen(eingang, beispiel = false) {
  if (beispiel) eingang = { ...eingang, rezepte: eingang.rezepte.map((r) => ({ ...r, beispiel: true })) };
  tresorAuto(); const h = hinweise(eingang), m = fuehreZusammen(Z, eingang);
  const vorher = Z; Z = m.zustand; ergaenze(); sichern(); s.kat = 'alle'; s.frage = '';
  melde((m.neu === 1 ? L('+1 Rezept', '+1 recipe') : fuelle(L('+{0} Rezepte', '+{0} recipes'), m.neu)) + (m.doppelt ? ' · ' + fuelle(L('{0} schon da', '{0} already there'), m.doppelt) : '') + (h.ohneKategorie ? ' · ' + fuelle(L('{0} ohne Kategorie', '{0} without category'), h.ohneKategorie) : ''), m.neu ? L('Rückgängig', 'Undo') : '', () => { Z = vorher; sichern(); zeichne(true); });
  geh('start', {}, s.ansicht === 'start');
  const alt = new Set(vorher.rezepte.map((r) => r.uid)), neuIds = Z.rezepte.filter((r) => !alt.has(r.uid)).map((r) => r.uid); if (neuIds.length) { doppelPruefen(neuIds); setTimeout(() => nachEinlesen(neuIds.filter((u) => rezept(u))), 7200); }   /* R6 Doppel, R23: nach der Meldung mit „Rückgängig“ */
}

/* ---------- R6 Doppelungen (Klaus 25.11.): nach Inhalt und Bild, je Paar „Meins · Bild vom neuen · Text vom neuen · Ganz das neue · Beide“.
   Erkannt wird im Kern (modell/doppel.mjs); hier entsteht nur der Bild-Fingerabdruck (9×8 Graustufen), einmal je Bild und Sitzung. ---------- */
const fpVorrat = new Map();
async function bildFingerabdruck(src) {
  if (!src) return ''; if (fpVorrat.has(src)) return fpVorrat.get(src);
  let h = '';
  try {
    const bm = await createImageBitmap(await (await fetch(src)).blob(), { resizeWidth: 9, resizeHeight: 8, resizeQuality: 'medium' });
    const c = document.createElement('canvas'); c.width = 9; c.height = 8; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bm, 0, 0, 9, 8); bm.close?.();
    const px = g.getImageData(0, 0, 9, 8).data, grau = []; for (let i = 0; i < px.length; i += 4) grau.push(0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]);
    h = dHash(grau);
  } catch { h = ''; }   /* ein Bild, das sich nicht lesen lässt, wird nur an seiner Adresse verglichen */
  fpVorrat.set(src, h); return h;
}
async function fingerabdruecke(rs) { const m = new Map(); for (const r of rs) if (istInhalt(r) && r.img) m.set(r.uid, await bildFingerabdruck(r.img)); return m; }
let dopp = null;
const dpGrund = (p) => [p.name === 1 ? L('Name gleich', 'Same name') : p.name >= 0.5 ? L('Name ähnlich', 'Similar name') : '', p.zutaten ? fuelle(L('Zutaten zu {0} % gleich', 'Ingredients {0} % the same'), Math.round(p.zutaten * 100)) : '', p.bild ? L('gleiches Bild', 'same picture') : '', p.mengen ? fuelle(L('Mengen zu {0} % gleich', 'Amounts {0} % the same'), Math.round(p.mengen * 100)) : '', p.uebersetzt ? fuelle(L('verglichen über die Übersetzung ({0})', 'compared via the translation ({0})'), p.uebersetzt.toUpperCase()) : ''].filter(Boolean).join(' · ');
const dpSeite = (r, titel) => `<figure class="dp-seite"><span class="dp-bild">${r.img ? `<img src="${esc(r.img)}" alt="" loading="lazy">` : ic('karte')}</span><figcaption><small>${esc(titel)}</small><b>${esc(r.name)}</b><small>${fuelle(L('{0} Zutaten', '{0} ingredients'), r.ings.length)} · ${fuelle(L('{0} Schritte', '{0} steps'), r.steps.length)}</small></figcaption></figure>`;
function dpWahlKnoepfe(p, w, akt, extra = '') {
  const neu = rezept(p.neu) || p.neuR, opt = [['meins', L('Meins behalten', 'Keep mine')], ...(neu?.img ? [['bild', L('Bild vom neuen', 'Picture from the new one')]] : []), ['text', L('Text vom neuen', 'Text from the new one')], ['ganz', L('Ganz das neue', 'All of the new one')], ['beide', L('Beide behalten', 'Keep both')]];
  return opt.map(([k, t]) => `<button type="button" class="chip" data-a="${akt}" data-w="${k}" ${extra} aria-pressed="${w === k}">${esc(t)}</button>`).join('');
}
function dpStufe(p) { return `<span class="dp-stufe ${p.stufe}">${p.stufe === 'sicher' ? L('sicher doppelt', 'surely a duplicate') : L('vielleicht doppelt', 'maybe a duplicate')}</span>`; }
async function doppelPruefen(neuIds) {
  if (!neuIds?.length) return;
  const hash = await W.mit(L('Doppelte Rezepte werden gesucht …', 'Looking for duplicate recipes …'), () => fingerabdruecke(Z.rezepte)).catch(() => new Map());
  const paare = findeDoppel(Z.rezepte, neuIds.filter((u) => rezept(u)), { hash });
  if (!paare.length) return;
  doppelFenster(paare);
}
/* Klaus 26.11.: „Wo kann ich Rezeptdoppelungen entfernen?“ – das ganze Buch auf einmal, auch eine deutsche und eine englische Fassung desselben Rezepts. */
async function doppelImBuch() {
  const hash = await W.mit(L('Doppelte Rezepte werden gesucht …', 'Looking for duplicate recipes …'), () => fingerabdruecke(Z.rezepte)).catch(() => new Map());
  const paare = findeDoppelImBuch(Z.rezepte, { hash });
  if (!paare.length) { melde(L('Keine Doppel gefunden', 'No duplicates found')); return; }
  doppelFenster(paare, true);
}
function doppelFenster(paare, imBuch = false) {
  dopp = { paare, wahl: new Map(paare.map((p) => [p.neu, p.stufe === 'sicher' ? 'meins' : 'beide'])) };
  const [li, re] = imBuch ? [L('Früher im Buch', 'Earlier in the book'), L('Später im Buch', 'Later in the book')] : [L('Meins', 'Mine'), L('Neu', 'New')];
  fenster(`<h2>${fuelle(L('Mögliche Doppel ({0})', 'Possible duplicates ({0})'), paare.length)}</h2><p>${imBuch ? L('Je Paar wählst du, was bleibt: „Meins behalten“ behält das linke und löscht das rechte. „Später“ behält beide.', 'For each pair choose what stays: “Keep mine” keeps the left one and deletes the right one. “Later” keeps both.') : L('Links steht dein Rezept, rechts das neue. Wähle je Paar, was bleibt. „Später“ behält beide.', 'Your recipe is on the left, the new one on the right. Choose what stays for each pair. “Later” keeps both.')}</p>
   <div class="dp-liste" id="doppel-liste">${paare.map((p) => `<div class="dp" data-neu="${esc(p.neu)}"><div class="dp-kopf">${dpStufe(p)}<small>${esc(dpGrund(p))}</small></div><div class="dp-paar">${dpSeite(rezept(p.alt), li)}${dpSeite(rezept(p.neu), re)}</div><div class="dp-wahl" role="group" aria-label="${L('Was bleibt', 'What stays')}">${dpWahlKnoepfe(p, dopp.wahl.get(p.neu), 'dp-wahl', `data-neu="${esc(p.neu)}"`)}</div></div>`).join('')}</div>
   <div class="reihe"><button class="knopf akz" data-a="dp-fertig">${ic('haken')}${L('Übernehmen', 'Apply')}</button><button class="knopf" data-a="fenster-zu">${L('Später', 'Later')}</button></div>`);
  zuTun = () => { dopp = null; };
}
function doppelAnwenden() {
  if (!dopp) return; const vorher = standVorher(); let n = 0; const neuUeb = [];
  for (const p of dopp.paare) {
    const w = dopp.wahl.get(p.neu), alt = rezept(p.alt), neu = rezept(p.neu); if (!alt || !neu || w === 'beide') continue;
    const zus = wendeAn(alt, neu, w); if (w !== 'meins') delete zus.beispiel;
    Z.rezepte = Z.rezepte.filter((r) => r.uid !== neu.uid).map((r) => (r.uid === alt.uid ? zus : r)); n++;
    for (const tag of Object.keys(Z.plan)) if (Z.plan[tag].includes(neu.uid)) umhaengen(tag, neu.uid, alt.uid);   /* der Wochenplan zeigt danach auf das bleibende Rezept */
    if (w === 'text' || w === 'ganz') neuUeb.push([alt, zus]);
  }
  dopp = null; fensterZu(); if (!n) return;
  sichern(); zeichne(true); neuUeb.forEach(([a, b]) => neuUebersetzen(a, b));
  melde(n === 1 ? L('1 Doppel zusammengeführt', '1 duplicate merged') : fuelle(L('{0} Doppel zusammengeführt', '{0} duplicates merged'), n), L('Rückgängig', 'Undo'), () => { standZurueck(vorher); sichern(); zeichne(true); });
}
function formDoppelBand(f) {
  const p = f.doppel, alt = p && rezept(p.alt); if (!alt) return '';
  return `<div class="dp-band" id="form-doppel" role="status">${dpSeite(alt, L('Gibt es schon', 'Already there'))}<div class="dp-kopf">${dpStufe(p)}<small>${esc(dpGrund(p))}</small></div><div class="dp-wahl" role="group" aria-label="${L('Was tun', 'What to do')}">${[...(f.img ? [['bild', L('Nur das Bild übernehmen', 'Take only the picture')]] : []), ['text', L('Nur den Text übernehmen', 'Take only the text')], ['ganz', L('Ganz übernehmen', 'Take all of it')], ['eigen', L('Als eigenes Rezept speichern', 'Save as a recipe of its own')]].map(([k, t]) => `<button type="button" class="chip" data-a="form-doppel" data-w="${k}">${esc(t)}</button>`).join('')}</div></div>`;
}
/* ---------- Merkmale einer Variante (Klaus 25.11.): vegan, laktosefrei, glutenfrei – direkt am Rezept umschaltbar.
   Zwei Rezepte mit verschiedenen Merkmalen sind nie ein Doppel: die laktosefreie Variante bleibt neben dem Original. ---------- */
const MERK = { vegan: ['🌱', () => L('vegan', 'vegan')], laktosefrei: ['🥛', () => L('laktosefrei', 'lactose-free')], glutenfrei: ['🌾', () => L('glutenfrei', 'gluten-free')] };
const merkZeichen = (r) => { const m = merkmaleVon(r); return m.length ? ` <span class="merk-z" title="${esc(m.map((x) => MERK[x][1]()).join(', '))}">${m.map((x) => MERK[x][0]).join('')}</span>` : ''; };
const merkLeiste = (r) => `<div class="merkmale" role="group" aria-label="${L('Variante', 'Variant')}">${MERKMALE.map((m) => { const an = merkmaleVon(r).includes(m); return `<button class="chip merk" data-a="merkmal" data-m="${m}" aria-pressed="${an}" title="${esc(an ? fuelle(L('Als {0} markiert. Tippen nimmt es weg.', 'Marked as {0}. Tap to remove.'), MERK[m][1]()) : fuelle(L('Als {0} markieren', 'Mark as {0}'), MERK[m][1]()))}"><span aria-hidden="true">${MERK[m][0]}</span>${an ? '<i class="merk-h" aria-hidden="true">✓</i>' : ''}${esc(MERK[m][1]())}</button>`; }).join('')}</div>`;
/* Klaus 24.11.: nach dem Wählen einer Datei die Wahl „Hinzufügen“ (wie bisher, vorne) oder „Ersetzen“. Beispielpakete fragen nicht. */
let dateiEingang = null;
/* Paket J (Klaus 21.12.2026): eine Komplett-Sicherung kommt herein (Dateiwahl, „Öffnen mit“/Teilen, Tresor-Liste) und ein Tresor-Ordner ist
   gewählt → zuerst die Frage „In die Bibliothek übernehmen“ (ein eigenes Buch, das offene bleibt, wie es ist) oder „Zu <Buch> dazunehmen“.
   „Ersetzen“ steht nur als kleiner Textlink darunter und führt in die Rückfrage – es geht nicht verloren, passiert aber nie aus Versehen.
   Einzelrezept-Dateien, eine Datei ohne Rezepte und Geräte ohne Tresor-Ordner (Handy-Browser) gehen den bisherigen Weg. */
async function dateiFrage(eingang, herkunft = '', datei = herkunft) {
  if (!eingang.einzeln && eingang.rezepte.length && tresorMoeglich()) {   /* der Ordner-Baustein lädt erst hier, nie auf dem Startweg */
    let ja = false; try { const t = await tresorOrdnerBereit(); await toStandNeu(); ja = !!(t.kann && TO.stand?.gewaehlt); } catch { ja = false; }
    if (ja) return einleseFenster(eingang, herkunft, datei);
  }
  dateiFrageAlt(eingang, herkunft);
}
let einEingang = null;
async function einleseFenster(eingang, herkunft, datei) {
  let buecher = []; try { if (toBereit()) buecher = await TO.t.bibliothekListe(); } catch { buecher = []; }
  const wunsch = TO.m.buchNameAusDatei(datei || '', L('Buch', 'Book')), name = TO.m.freierBuchName(wunsch, buecher), n = eingang.rezepte.length, offen = E.buch?.name || '';
  einEingang = { e: eingang, name };
  const nT = n === 1 ? L('1 Rezept', '1 recipe') : fuelle(L('{0} Rezepte', '{0} recipes'), n);
  /* Kopf in EINER Zeile, ohne Dateinamen (Klaus 21.12.2026: nirgends „.json“, nur der Buchname; keine zusätzlichen Zeilen) */
  fenster(`<h2 class="imp-kopf bib-fkopf" id="ein-titel">${ic('bibliothek')}<span><span class="bib-vor">${L('Bibliothek', 'Library')} · </span>${esc(fuelle(L('„{0}“ einlesen – {1}', 'Read in “{0}” – {1}'), wunsch, nT))}</span></h2>
   ${name !== wunsch ? `<p class="ftext" id="ein-da">${esc(fuelle(L('„{0}“ gibt es schon in der Bibliothek. Das neue Buch heißt „{1}“, nichts wird überschrieben.', '“{0}” already exists in the library. The new book is called “{1}”, nothing is overwritten.'), wunsch, name))}</p>` : ''}
   <div class="ein-wahl">
    <button class="knopf akz gross" data-a="ein-bib" id="ein-bib">${ic('bibliothek')}<span>${L('In die Bibliothek übernehmen', 'Add to the library')}</span><small id="ein-bib-hin">${esc(offen ? fuelle(L('Wird ein eigenes Buch „{0}“. „{1}“ bleibt, wie es ist.', 'Becomes a book of its own, “{0}”. “{1}” stays as it is.'), name, offen) : fuelle(L('Wird ein eigenes Buch „{0}“. Deine Rezepte bleiben, wie sie sind.', 'Becomes a book of its own, “{0}”. Your recipes stay as they are.'), name))}</small></button>
    <button class="knopf gross" data-a="ein-dazu" id="ein-dazu">${ic('plus')}<span>${esc(offen ? fuelle(L('Zu „{0}“ dazunehmen', 'Add to “{0}”'), offen) : L('Zu meinen Rezepten dazunehmen', 'Add to my recipes'))}</span><small id="ein-dazu-hin">${esc(n === 1 ? L('Das Rezept kommt zu deinen dazu.', 'The recipe is added to yours.') : fuelle(L('Die {0} Rezepte kommen zu deinen dazu.', 'The {0} recipes are added to yours.'), n))}</small></button>
    <button class="knopf" data-a="fenster-zu" id="ein-ab">${L('Abbrechen', 'Cancel')}</button>
   </div>
   <p class="ein-ersetzen"><button type="button" class="textlink" data-a="ein-ersetzen" id="ein-ersetzen">${L('Stattdessen ersetzen …', 'Replace instead …')}</button></p>`);
  zuTun = () => { einEingang = null; };
}
async function einBib() {
  const w = einEingang; fensterZu(); if (!w) return;
  if (!(await toKlar(false))) return;
  const text = JSON.stringify(schreibe(fuehreZusammen({ ...leererZustand(), kategorien: leereKategorien() }, w.e, 'ersetzen').zustand));
  let name = w.name, r;
  try {
    for (let i = 0; i < 3; i++) { r = await W.mit(L('Buch wird angelegt …', 'Creating the book …'), () => TO.t.buchNeu(name, text)); if (r.art !== 'da') break; name = TO.m.freierBuchName(name, await TO.t.bibliothekListe()); }
  } catch (f) { melde(fuelle(L('Das Buch ließ sich nicht anlegen: {0}', 'The book could not be created: {0}'), String(f?.message || f))); return; }
  if (r?.art === 'da') { melde(fuelle(L('„{0}“ gibt es schon', '“{0}” already exists'), r.name)); return; }
  BIB.ui?.neu(); s.bibAuf = true; kopfZeichnen(); leisteZeichnen();
  melde(fuelle(L('„{0}“ liegt jetzt in der Bibliothek · {1} Rezepte', '“{0}” is now in the library · {1} recipes'), r.name, w.e.rezepte.length), L('Öffnen', 'Open'), () => bibUi().then((u) => u.A['bib-buch']({ dataset: { buch: r.name } })).catch(() => {}));
}
async function einErsetzen() {
  const w = einEingang; if (!w) return;
  const jetzt = Z.rezepte.filter(istInhalt).length, n = w.e.rezepte.length, offen = E.buch?.name || '';
  const ja = await frageP(L('Wirklich ersetzen?', 'Really replace?'), `<p class="ftext" id="ein-rueckfrage">${esc(fuelle(offen ? L('Die {0} Rezepte in „{2}“ werden durch die {1} aus der Datei ersetzt. Vorher kommt ein Stand in den Tresor der App; „Rückgängig“ holt ihn zurück.', 'The {0} recipes in “{2}” are replaced by the {1} from the file. A state goes into the app vault first; “Undo” brings it back.') : L('Die {0} Rezepte, die jetzt da sind, werden durch die {1} aus der Datei ersetzt. Vorher kommt ein Stand in den Tresor der App; „Rückgängig“ holt ihn zurück.', 'The {0} recipes here now are replaced by the {1} from the file. A state goes into the app vault first; “Undo” brings it back.'), jetzt, n, offen))}</p>`, L('Ersetzen', 'Replace'));
  einEingang = null; if (!ja) return; fensterZu();
  ersetze(w.e, L('Ersetzt: {0} Rezepte', 'Replaced: {0} recipes'));
}
function dateiFrageAlt(eingang, herkunft = '') {
  dateiEingang = eingang; const n = eingang.rezepte.length;
  fenster(`<h2>${L('Datei einlesen', 'Read a file')}</h2>${herkunft ? `<p class="ftext" id="datei-name">${esc(herkunft)}</p>` : ''}<p id="datei-inhalt">${n === 1 ? L('1 Rezept in der Datei', '1 recipe in the file') : fuelle(L('{0} Rezepte in der Datei', '{0} recipes in the file'), n)}</p><div class="reihe"><button class="knopf akz" data-a="datei-dazu">${L('Hinzufügen', 'Add')}</button><button class="knopf" data-a="datei-ersetzen">${L('Ersetzen', 'Replace')}</button><button class="knopf" data-a="fenster-zu">${L('Abbrechen', 'Cancel')}</button></div>`);
  zuTun = () => { dateiEingang = null; };
}
/* Ersetzen (Datei und „Zurückholen“ im Tresor, ein Weg): der jetzige Stand kommt vorher in den Tresor; die Datei ersetzt Rezepte, Ordner,
   Kategorien und Wochenplan, Einkauf und Plan nur, wenn sie welche trägt (fuehreZusammen 'ersetzen' des Kerns). Einstellungen und Schlüssel bleiben. */
async function ersetze(eingang, text) {
  await tresorAuto(); const vorher = Z, h = hinweise(eingang), siegel = ABG.siegel.buch, liste = listeMit(); if (siegel !== undefined) ABG.siegel.buch = 'ersetzt';   /* Abgleich: erst fragen, bevor das andere Gerät es übernimmt */
  Z = fuehreZusammen(Z, eingang, 'ersetzen').zustand; if (!eingang.plan && eingang.menu.length) Z.plan = null;   // alter Wochenplan ohne Plan: ergaenze baut ihn aus dem Menü
  if (liste) Z.einkauf = listeBinden(liste, Z.rezepte); if (Z.regal) Z.regal = { ...Z.regal, s: '' };   /* gemeinsames Buch: was die Datei nicht hat, gilt nicht als weggenommen */
  ergaenze(); s.frage = ''; s.kat = 'alle'; sichern(); geh('start', { uid: null }, true);
  melde(fuelle(text, Z.rezepte.filter(istInhalt).length) + (h.ohneKategorie ? ' · ' + fuelle(L('{0} ohne Kategorie', '{0} without category'), h.ohneKategorie) : ''), L('Rückgängig', 'Undo'), () => { Z = vorher; if (siegel !== undefined && ABG.siegel.buch === 'ersetzt') ABG.siegel.buch = siegel; sichern(); geh('start', { uid: null }, true); });
}
function beispielLaden() { return paketLaden(ausgabe.beispiele[0]); }

/* Klaus 23.11.: „Man kann doch schon ein paar kleine Beispielrezepte mit reinnehmen. Man muss ja nicht erst fragen.“
   Nur beim allerersten Start (leerer Speicher, nichts aus der bisherigen App): seit 26.11. die 44 alkoholfreien Rezepte aus Klaus’ Geschenkbuch, als Beispiele markiert
   und damit mit einem Tipp entfernbar. Sie liegen neben der App (neu/start-rezepte.json, im Offline-Vorrat); fehlt die Datei, bleibt die App leer. */
async function startRezepte() {
  try { const a = await (window.__startRezepte || fetch('./start-rezepte.json')); if (!a.ok) return;   /* index.html beginnt den Abruf schon vor den Modulen (Lighthouse 26.11.: er stand sonst ~5 s hinter ihnen) */ const e = lies(await a.text());
    Z = fuehreZusammen(Z, { ...e, rezepte: e.rezepte.map((r) => ({ ...r, beispiel: true })) }).zustand; await lager.schreibe({ fassung: 1, zustand: Z, einstellungen: E }); } catch { /* ohne Startrezepte beginnt die App leer */ }
}

/* Klaus 26.11.: „die App erst laden und dann … die Rezepte nachziehen … die Bilder erst in einer schlechteren Version, ein paar
   Sekunden später sind sie scharf.“ Startrezepte tragen ein 48-px-Vorschaubild und `bildNach` (neu/start-bilder/<uid>.webp, nicht im
   Offline-Vorrat). Nach dem ersten Tipp oder spätestens nach 4 s holt die App die vollen Bilder, eins nach dem anderen, und tauscht sie
   an Ort und Stelle aus (ohne neu zu zeichnen: ein offenes Formular bleibt, wie es ist). Ohne Netz bleibt die Vorschau, beim nächsten
   Start geht es weiter. Ein Bild, das inzwischen ersetzt wurde (größer als eine Vorschau), wird nie überschrieben. */
const istVorschau = (r) => !!r?.bildNach && String(r.img || '').length < 8000;
async function bilderNachladen() {
  if (bilderNachladen.laeuft) return; bilderNachladen.laeuft = true; let neu = 0;
  try {
    for (const uid of Z.rezepte.filter(istVorschau).map((r) => r.uid)) {
      const r = Z.rezepte.find((x) => x.uid === uid); if (!istVorschau(r)) continue;
      let url; try { const a = await fetch('./' + r.bildNach); if (!a.ok) continue; const b = await a.blob(); url = await new Promise((ja, nein) => { const f = new FileReader(); f.onload = () => ja(f.result); f.onerror = nein; f.readAsDataURL(b); }); } catch { break; }   /* ohne Netz: beim nächsten Start */
      const jetzt = Z.rezepte.find((x) => x.uid === uid); if (!istVorschau(jetzt)) continue;
      const alt = jetzt.img; Z = { ...Z, rezepte: Z.rezepte.map((x) => { if (x.uid !== uid) return x; const { bildNach, ...rest } = x; return { ...rest, img: url }; }) }; neu++;
      document.querySelectorAll('img').forEach((im) => { if (im.getAttribute('src') === alt) im.src = url; });
      if (neu % 6 === 0) sichern();
    }
  } finally { bilderNachladen.laeuft = false; if (neu) sichern(); }
}
function bilderNachladenPlanen() {
  if (!Z.rezepte.some(istVorschau)) return; let los = false; const start = () => { if (los) return; los = true; ['pointerdown', 'keydown'].forEach((e) => removeEventListener(e, start, true)); bilderNachladen(); };
  ['pointerdown', 'keydown'].forEach((e) => addEventListener(e, start, { capture: true, passive: true })); setTimeout(start, 4000);
}

/* ---------- Flying Widget ---------- */
function katInSicht() { const a = document.querySelector('.fotokat [aria-pressed="true"]'), l = a?.parentElement; if (l && (a.offsetLeft < l.scrollLeft || a.offsetLeft + a.offsetWidth > l.scrollLeft + l.clientWidth)) l.scrollLeft = a.offsetLeft - (l.clientWidth - a.offsetWidth) / 2; }
function leisteZeichnen() {
  const o = $('leiste'), lage = E.leiste, u = lage.seite === 'u';
  o.className = 'fl ' + lage.seite; document.body.dataset.fl = lage.seite; o.setAttribute('aria-label', L('Bereiche', 'Sections'));
  o.style.top = u ? '' : (s.leisteAuf ? Math.min(70, Math.max(30, lage.pos)) : lage.pos) + '%'; o.style.left = u ? (s.leisteAuf ? 50 : lage.pos) + '%' : '';
  /* Verschieben mit Pfeilen: nur vier Pfeile im Viereck, genau dort, wo die Leiste sitzt – jeder Tipp bewegt sichtbar. Kein Bestätigen (Klaus):
     ein Tipp daneben schließt, die Leiste steht dann als Griff an ihrem neuen Platz. */
  if (s.leisteAuf && s.flPos) { o.style.top = u ? '' : `clamp(110px, ${lage.pos}%, calc(100% - 110px))`; o.style.left = u ? `clamp(110px, ${lage.pos}%, calc(100% - 110px))` : '';
    o.innerHTML = `<div class="fl-knoepfe fl-nur-pos" role="group" aria-label="${L('Leiste verschieben', 'Move the bar')}"><div class="fl-pos">${[['hoch', 'hoch', L('nach oben', 'up')], ['runter', 'hoch', L('nach unten', 'down')], ['links', 'links', L('nach links', 'left')], ['rechts', 'rechts', L('nach rechts', 'right')]].map(([r, i, t]) => `<button data-a="fl-schieb" data-r="${r}" class="${r === 'runter' ? 'dreh' : ''}" aria-label="${esc(t)}" title="${esc(t)}">${ic(i)}</button>`).join('')}</div></div>`; return; }
  if (!s.leisteAuf) { o.innerHTML = `<button class="fl-griff" data-a="leiste-auf" aria-label="${L('Leiste öffnen: Rezepte, Planer, Einkauf, Einstellungen. Ziehen verschiebt den Griff am Rand; lange halten und ziehen legt die Leiste an eine andere Seite.', 'Open bar: recipes, planner, shopping, settings. Drag to move the handle along the edge; hold and drag to put the bar on another side.')}"><span></span></button>`; return; }
  const k = (a, i, t, x = '') => `<button role="menuitem" data-a="${a}" ${x}>${i}${t}</button>`;
  o.innerHTML = `<div class="fl-knoepfe" role="menu"><button class="fl-zu" data-a="leiste-zu" aria-label="${L('Schließen', 'Close')}">${ic('x')}</button>`
    + k('geh', ic('buch'), L('Rezepte', 'Recipes') + zahlPille(rezeptZahl()), `data-zu="start" ${s.ansicht === 'start' ? 'aria-current="page"' : ''}`) + k('geh', ic('ordner'), L('Ordner', 'Folders') + zahlPille(ordnerZahl()), `data-zu="baum" ${s.ansicht === 'baum' ? 'aria-current="page"' : ''}`) + k('geh', ic('plan'), L('Planer', 'Planner'), `data-zu="plan" ${s.ansicht === 'plan' ? 'aria-current="page"' : ''}`)
    + k('geh', ic('einkauf'), L('Einkauf', 'Shopping') + zahlPille(ekOffen()), `data-zu="einkauf" ${s.ansicht === 'einkauf' ? 'aria-current="page"' : ''}`) + k('geh', ic('zine'), L('Kreativbuch', 'Creative book'), `data-zu="kreativ" ${s.ansicht === 'kreativ' || s.ansicht === 'zine' ? 'aria-current="page"' : ''}`) + k('geh', ic('einst'), L('Einstellungen', 'Settings'), `data-zu="werkstatt" ${s.ansicht === 'werkstatt' ? 'aria-current="page"' : ''}`) + druckNavi('fl') + bibNavi('fl')
    + '<hr>' + k('nach-oben', ic('hoch'), L('Nach oben', 'To top')) + k('zurueck', ic('zurueck'), L('Zurück', 'Back'))
    + k('fl-pos', ic('pfeile'), L('Leiste verschieben', 'Move the bar'), `aria-expanded="${!!s.flPos}"`)

    + `<hr><div class="fl-werk" role="group" aria-label="${L('Werkzeuge', 'Tools')}">${k('ton', ic('sonne'), L('Hell', 'Light'), `data-ton="hell" aria-pressed="${!istDunkel(E.farbe, E.ton)}"`)}${k('ton', ic('mond'), L('Dunkel', 'Dark'), `data-ton="dunkel" aria-pressed="${istDunkel(E.farbe, E.ton)}"`)}${k('farbe', '<span class="farbknopf"></span>', L('Farbe', 'Colour'))}${k('schrift', '<span class="aa" aria-hidden="true">A<b>A</b></span>', L('Schrift', 'Text'))}${k('sichern', ic('tresor'), L('Sichern', 'Backup'), `class="breit"
 title="${L('Sicherung als Datei speichern', 'Save a backup file')}"`)}</div></div>`;
}
/* ---------- Griff der fliegenden Leiste, nach dem Vorbild Meine Familienakte (app/fliegend.tsx: useVerschiebbar, useNahGross, useFangzone;
   Klaus 22.12.2026: „Die Leiste lässt sich nicht nach oben ziehen … Vorbild Familienakte … größer wird, wenn man mit der Maus oder mit dem Finger
   drauf geht“). Ersetzt den Nachtrag vom selben Tag („ein Strich über den Griff öffnet“), der „drüberstreichen“ falsch verstanden hatte.
   · Tipp öffnet. Ziehen ab FL_SCHWELLE px (Finger oder Maus) schiebt den Griff SOFORT am Rand entlang (unten: waagrecht); die Lage wird gemerkt.
     Zurück in FL_ANDOCKEN px Nähe des Werksplatzes = angedockt (die Vorgabe gilt wieder).
   · Lange halten (450 ms) ohne Bewegung und dann ziehen legt die Leiste an eine andere Seite (wie bisher; ebenso „Leiste verschieben“ im Menü).
   · Maus oder Stift in FL_NAH px Nähe → data-nah, ein Finger darauf → data-fasst: das CSS macht den Griff ≈ 1,5× so groß, nach dem Loslassen zurück.
   · Fangzone: mindestens FL_FANG px (wächst mit der Schrift) um den Griff, aber nur, wo darunter nichts Bedienbares liegt; dort beginnt ein Zug am
     Griff, der Finger scrollt die Seite nicht, ein Tipp ohne Bewegung öffnet. ---------- */
let zug = null, gezogen = 0, flFangTipp = 0;
const FL_SCHWELLE = 6, FL_ANDOCKEN = 24, FL_NAH = 40, FL_FANG = 44, FL_WERK = { seite: 'r', pos: 64 };
const FL_BEDIENBAR = "button, a[href], input, textarea, select, summary, label, [role=button], [role=menuitem], [role=checkbox], [role=radio], [role=tab], [contenteditable=true], [tabindex]:not([tabindex='-1'])";
const zieht = () => { if (!zug || zug.weit || zug.gleitet) return; zug.weit = true; const o = $('leiste'); o.classList.add('zieht'); const g = o.querySelector('.fl-griff span'); if (g) g.innerHTML = ic('pfeile'); };
const flGriff = () => (breit() || s.leisteAuf ? null : document.querySelector('#leiste .fl-griff'));
function flZugStart(ev, fang) {
  const o = $('leiste'), r = o.getBoundingClientRect(), u = E.leiste.seite === 'u';
  zug = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, weit: false, gleitet: false, fang, mitte: u ? r.left + r.width / 2 : r.top + r.height / 2, halb: (u ? r.width : r.height) / 2, uhr: setTimeout(zieht, 450) };
}
document.addEventListener('pointerdown', (ev) => { const g = ev.target.closest?.('.fl-griff'); if (!g || (ev.pointerType === 'mouse' && ev.button > 0)) return; flZugStart(ev, false); try { g.setPointerCapture(ev.pointerId); } catch { /* geht auch ohne */ } });
document.addEventListener('pointermove', (ev) => {
  if (!zug || ev.pointerId !== zug.id) return; const d = Math.hypot(ev.clientX - zug.x, ev.clientY - zug.y);
  if (!zug.weit && !zug.gleitet) { if (d < FL_SCHWELLE) return; clearTimeout(zug.uhr); zug.gleitet = true; }
  const o = $('leiste');
  if (zug.gleitet) {   /* am Rand entlang: die Seite bleibt, nur die Lage wandert */
    const u = E.leiste.seite === 'u', max = u ? innerWidth : innerHeight, m = Math.min(max - zug.halb - 4, Math.max(zug.halb + 4, zug.mitte + (u ? ev.clientX - zug.x : ev.clientY - zug.y)));
    if (u) o.style.left = m + 'px'; else o.style.top = m + 'px'; zug.jetzt = m; return;
  }
  o.classList.remove('l', 'r', 'u'); o.classList.add('frei'); o.style.top = ev.clientY + 'px'; o.style.left = ev.clientX + 'px';
  const k = (v) => Math.round(Math.min(92, Math.max(8, v * 100)));
  E.leiste = ev.clientY > innerHeight * 0.86 ? { seite: 'u', pos: k(ev.clientX / innerWidth) } : { seite: ev.clientX < innerWidth / 2 ? 'l' : 'r', pos: k(ev.clientY / innerHeight) };
});
/* Wisch vom Rand herein (Nachtrag 22.12.2026, bleibt): ein schmaler Streifen (RAND_STREIFEN px) am Rand der Leistenseite, nahe dem Griff, aber nicht in seiner
   Fangzone (dort wird der Griff gezogen). Nach innen gewischt öffnet sie; wer dort senkrecht (unten: waagrecht) streicht, scrollt wie bisher. Das Wischen
   zwischen den Bildschirmen beginnt nicht in diesem Streifen. Touch-Ereignisse statt Pointer: die laufen weiter, auch wenn der Browser scrollt. */
const RAND_STREIFEN = 16, RAND_NAEHE = 120;
const flFang = () => (FL_FANG * parseFloat(getComputedStyle(document.documentElement).fontSize || '16')) / 16;
const flInZone = (x, y) => { const g = flGriff(); if (!g) return null; const r = g.getBoundingClientRect(), f = flFang(), sz = E.leiste.seite;
  if (sz === 'u') { const w = Math.max(r.width, f), h = Math.max(r.height, f), l = r.left + r.width / 2 - w / 2; return x >= l && x <= l + w && y >= r.bottom - h && y <= r.bottom ? g : null; }
  const w = Math.max(r.width, f), h = Math.max(r.height, f), o = r.top + r.height / 2 - h / 2, l = sz === 'l' ? r.left : r.right - w;
  return x >= l && x <= l + w && y >= o && y <= o + h ? g : null; };
const flFrei = (t, g) => !!t && !g.contains(t) && !t.closest?.(FL_BEDIENBAR) && !t.closest?.('#fensterort, #toast');
document.addEventListener('pointerdown', (ev) => { const g = flInZone(ev.clientX, ev.clientY); if (!g || !flFrei(ev.target, g) || (ev.pointerType === 'mouse' && ev.button > 0)) return;
  g.dataset.fasst = 'ja'; flZugStart(ev, true); }, true);
document.addEventListener('touchstart', (ev) => { const t = ev.touches[0]; if (!t || ev.touches.length > 1) return; const g = flInZone(t.clientX, t.clientY); if (g && flFrei(ev.target, g)) ev.preventDefault(); }, { capture: true, passive: false });   /* in der Fangzone scrollt der Finger nicht, und kein Klick landet auf dem Inhalt darunter */
const amRand = (x, y) => { if (breit() || s.leisteAuf || $('fensterort')?.innerHTML || flInZone(x, y)) return false; const g = document.querySelector('#leiste .fl-griff')?.getBoundingClientRect(); if (!g) return false; const sz = E.leiste.seite;
  if (sz === 'u') return y > innerHeight - RAND_STREIFEN && Math.abs(x - (g.left + g.width / 2)) < RAND_NAEHE;
  const mitte = Math.abs(y - (g.top + g.height / 2)) < RAND_NAEHE; return mitte && (sz === 'l' ? x < RAND_STREIFEN : x > innerWidth - RAND_STREIFEN); };
let rw = null;
document.addEventListener('touchstart', (ev) => { rw = null; if (ev.touches.length !== 1 || ev.target.closest?.('#leiste')) return; const t = ev.touches[0]; if (amRand(t.clientX, t.clientY)) rw = { x: t.clientX, y: t.clientY }; }, { passive: true, capture: true });
document.addEventListener('touchmove', (ev) => { if (!rw) return; const t = ev.touches[0], dx = t.clientX - rw.x, dy = t.clientY - rw.y, sz = E.leiste.seite;
  const hinein = sz === 'l' ? dx : sz === 'r' ? -dx : -dy, quer = Math.abs(sz === 'u' ? dx : dy);
  if (hinein >= 24 && hinein > quer * 1.5) { rw = null; gezogen = Date.now(); s.leisteAuf = true; leisteZeichnen(); } else if (quer > 24 && quer > hinein) rw = null; }, { passive: true });
document.addEventListener('touchend', () => { rw = null; }, { passive: true });
const los = (ev) => { if (!zug || (ev && ev.pointerId !== zug.id)) return; const z = zug; clearTimeout(z.uhr); zug = null; const o = $('leiste'); o.classList.remove('zieht', 'frei');
  if (z.gleitet) {
    const u = E.leiste.seite === 'u', max = u ? innerWidth : innerHeight, m = z.jetzt ?? z.mitte, werk = (FL_WERK.pos / 100) * max;
    E.leiste = E.leiste.seite === FL_WERK.seite && Math.abs(m - werk) < FL_ANDOCKEN ? { ...FL_WERK } : { seite: E.leiste.seite, pos: Math.round(Math.min(92, Math.max(8, (m / max) * 100)) * 10) / 10 };
    gezogen = Date.now(); sichern(); leisteZeichnen();
  } else if (z.weit) { gezogen = Date.now(); sichern(); leisteZeichnen(); }
  else if (z.fang && ev?.type === 'pointerup') { flFangTipp = Date.now(); s.leisteAuf = true; leisteZeichnen(); }   /* Tipp in der Fangzone ohne Bewegung öffnet */
};
document.addEventListener('pointerup', los); document.addEventListener('pointercancel', los);
/* Nah und gefasst (useNahGross): der Griff der fliegenden Leiste und, am breiten Schirm eingeklappt, der Griff ✥ der Seitenleiste. */
/* Eingeklappte Seitenleiste am breiten Schirm (Hauptsitzung 22.12.2026, angeglichen ans Mixarium: „die Navi-Leiste, die im eingezogenen Modus größer wird“):
   die ganze schmale Leiste trägt data-nah/data-fasst, ihre Symbole wachsen im CSS auf 1,25×. Ersetzt den Ring nur um ✥ aus 0.39.1. */
const nahZiele = () => [flGriff(), breit() && E.railZu && !railQuer() ? $('kopf') : null].filter(Boolean);
document.addEventListener('pointermove', (ev) => { if (ev.pointerType === 'touch') return; for (const el of nahZiele()) { const r = el.getBoundingClientRect(), dx = Math.max(r.left - ev.clientX, 0, ev.clientX - r.right), dy = Math.max(r.top - ev.clientY, 0, ev.clientY - r.bottom), nah = Math.hypot(dx, dy) <= FL_NAH;
  if (nah !== (el.dataset.nah === 'ja')) { if (nah) el.dataset.nah = 'ja'; else delete el.dataset.nah; } } }, { passive: true });
document.addEventListener('pointerdown', (ev) => { for (const el of nahZiele()) if (el.contains(ev.target)) el.dataset.fasst = 'ja'; }, { capture: true, passive: true });
const nahLos = () => { document.querySelectorAll('[data-fasst]').forEach((el) => delete el.dataset.fasst); };
document.addEventListener('pointerup', nahLos, true); document.addEventListener('pointercancel', nahLos, true);
document.addEventListener('contextmenu', (ev) => { if (ev.target.closest?.('.fl-griff')) ev.preventDefault(); });

/* ---------- Seitenleiste am breiten Schirm verschieben (Klaus 25.11., R11; erweitert 22.12.2026): lange drücken (oder mit der Maus am Griff ✥
   ziehen) – die Leiste löst sich, vier Ablageziele erscheinen (links, rechts, oben, unten), loslassen rastet ein. Ersetzt die Fassung vom 25.11.
   („Oben und unten gibt es nicht: die Leiste ist eine hohe Spalte mit Namen; quer gelegt bräuchte sie eine zweite Gestalt“): Klaus will sie
   „nach unten, nach rechts oder nach oben hinlegen“ – oben und unten ist sie jetzt eine Zeile (railQuer). Das Ziel wechselt erst, wenn der
   Finger das Gebiet der Seite verlässt, von der sie kommt: wer vom Griff oben links zieht, landet nicht aus Versehen oben; sonst gilt der nächste Rand. Gemerkt in E.railSeite. ---------- */
let rz = null, railGezogen = 0;
const railZone = (x, y, jetzt) => {
  const W = innerWidth, H = innerHeight, in_ = { l: x < W * 0.3, r: x > W * 0.7, o: y < H * 0.2, u: y > H * 0.8 };
  if (in_[jetzt]) return jetzt;
  const kand = Object.keys(in_).filter((k) => in_[k]); if (!kand.length) return jetzt;
  const rand = { l: x / (W * 0.3), r: (W - x) / (W * 0.3), o: y / (H * 0.2), u: (H - y) / (H * 0.2) };
  return kand.sort((a, b) => rand[a] - rand[b])[0];
};
const railZiel = (seite) => {
  if (!document.querySelector('.rail-ort')) document.body.insertAdjacentHTML('beforeend', RAIL_SEITEN.map((k) => `<div class="rail-ort ${k}${E.railZu ? ' zu' : ''}" aria-hidden="true"></div>`).join(''));
  let z = $('rail-ziel'); if (!z) { z = document.createElement('div'); z.id = 'rail-ziel'; z.setAttribute('aria-hidden', 'true'); document.body.appendChild(z); }
  z.className = 'rail-ziel ' + seite + (E.railZu ? ' zu' : ''); document.querySelectorAll('.rail-ort').forEach((o) => o.classList.toggle('an', o.classList.contains(seite)));
};
const railZiehtAn = () => { if (!rz || rz.weit) return; rz.weit = true; document.body.classList.add('rail-zieht'); rz.ziel = railZone(rz.lx ?? rz.x, rz.ly ?? rz.y, railSeite()); railZiel(rz.ziel); navigator.vibrate?.(12); };
document.addEventListener('pointerdown', (ev) => { if (!breit()) return; const k = ev.target.closest?.('#kopf'); if (!k || ev.button > 0 || ev.target.closest('.bib-inhalt, .dr-inhalt')) return;   /* in der Bibliothek zieht man Bücher, nicht die Leiste */ rz = { x: ev.clientX, y: ev.clientY, griff: !!ev.target.closest('.rail-griff'), maus: ev.pointerType === 'mouse', weit: false, uhr: setTimeout(railZiehtAn, 450) }; });
document.addEventListener('pointermove', (ev) => {
  if (!rz) return; rz.lx = ev.clientX; rz.ly = ev.clientY;
  if (!rz.weit) { if (Math.hypot(ev.clientX - rz.x, ev.clientY - rz.y) < 8) return; if (rz.griff && rz.maus) railZiehtAn(); else { clearTimeout(rz.uhr); rz = null; return; } }
  rz.ziel = railZone(ev.clientX, ev.clientY, railSeite()); railZiel(rz.ziel);   /* beharrt wird nur auf der Seite, von der sie kommt: wer oben entlang nach links zieht, landet links, nicht oben */
  ev.preventDefault?.();
}, { passive: false });
/* Am Finger rollt sonst die Seite (oder die Leiste) unter dem Zug weg: nach dem Langdruck gehört die Bewegung der Leiste. */
document.addEventListener('touchmove', (ev) => { if (rz?.weit) ev.preventDefault(); }, { passive: false });
const railSeiteSetzen = (seite) => { if (!RAIL_SEITEN.includes(seite) || seite === railSeite()) return false; E.railSeite = seite; s.bibAuf = s.druckAuf = false; sichern(); zeichne(); return true; };
const railLos = () => { if (!rz) return; const z = rz; rz = null; clearTimeout(z.uhr); if (!z.weit) return; railGezogen = Date.now(); document.body.classList.remove('rail-zieht'); $('rail-ziel')?.remove(); document.querySelectorAll('.rail-ort').forEach((o) => o.remove());
  railSeiteSetzen(z.ziel || railSeite()); };
document.addEventListener('pointerup', railLos); document.addEventListener('pointercancel', railLos);
/* Oben/unten: Drucken und Bibliothek öffnen als Aufklapp-Menü unter (oben) bzw. über (unten) ihrem Knopf. Die Zeile scrollt waagrecht und
   schnitte ein Menü in ihr ab – darum steht es fest im Fenster, an den Knopf gelegt. Die Höhe der Zeile geht als --rail-h an den Inhalt,
   damit Liste und Rezept genau den Platz darunter (darüber) bekommen und nichts verdeckt wird. */
function railQuerLage() {
  const k = $('kopf'); if (!k) return;
  document.documentElement.style.setProperty('--rail-h', railQuer() ? Math.ceil(k.getBoundingClientRect().height) + 'px' : '0px');
  if (!railQuer()) return;
  const kr = k.getBoundingClientRect(), unten = railSeite() === 'u';
  k.querySelectorAll('.druck.auf, .bib.auf').forEach((d) => { const m = d.querySelector('.dr-inhalt, .bib-inhalt'), b = d.querySelector('.dr-kopf, .bib-kopf'); if (!m || !b) return;
    const mi = k.querySelector('.rail-mitte'), mr = mi?.getBoundingClientRect(), b0 = b.getBoundingClientRect();   /* der Knopf zuerst ganz in die Zeile, sonst hinge das Menü an einem unsichtbaren Knopf */
    if (mi && mr && (b0.right > mr.right || b0.left < mr.left)) mi.scrollLeft += b0.right > mr.right ? b0.right - mr.right + 8 : b0.left - mr.left - 8;
    const br = b.getBoundingClientRect(), w = Math.min(m.offsetWidth || 260, innerWidth - 16);
    m.style.left = Math.round(Math.min(Math.max(8, br.left), innerWidth - w - 8)) + 'px';
    if (unten) { m.style.top = 'auto'; m.style.bottom = Math.round(innerHeight - kr.top + 4) + 'px'; m.style.maxHeight = Math.max(120, Math.round(kr.top - 12)) + 'px'; }
    else { m.style.bottom = 'auto'; m.style.top = Math.round(kr.bottom + 4) + 'px'; m.style.maxHeight = Math.max(120, Math.round(innerHeight - kr.bottom - 12)) + 'px'; } });
}
addEventListener('resize', () => { if (breit()) railQuerLage(); });
document.addEventListener('scroll', (ev) => { if (ev.target?.classList?.contains('rail-mitte') && railQuer()) railQuerLage(); }, true);
/* Ein Tipp außerhalb schließt das Menü (in der Zeile; in der Spalte bleibt es aufgeklappt wie bisher), ebenso ein gewählter Druckweg. */
document.addEventListener('pointerdown', (ev) => { if (!railQuer() || !(s.bibAuf || s.druckAuf)) return; if (ev.target.closest?.('.bib, .druck, #fensterort, #toast')) return; s.bibAuf = s.druckAuf = false; kopfZeichnen(); }, true);
document.addEventListener('click', (ev) => { if (railQuer() && s.druckAuf && ev.target.closest?.('.dr-k')) setTimeout(() => { s.druckAuf = false; kopfZeichnen(); }, 0); });
/* Breite der Seitenleiste (Paket G, Klaus 08.12.2026: „rechts und links ziehen, ziemlich weit, so weit wie man möchte“, wie in E-Mail und
   Private Brain). Griff am inneren Rand; Maus und Finger; gemerkt in E.railBreite (in den Einstellungen dieser App). Grenzen: RAIL_MIN bis die
   Hälfte des Fensters; wer unter RAIL_ZU zieht, klappt die Leiste ein. Doppeltipp oder Doppelklick: zurück auf die Vorgabe. */
const RAIL_VORGABE = 204, RAIL_MIN = 150, RAIL_ZU = 120;
/* Klaus 22.12.2026: rechts muss Platz für Liste (240) und Rezept (420) bleiben, gerechnet mit der Schriftgröße der App (zoom auf main). Wie im CSS. */
const RAIL_RAUM = 680, appZoom = () => +getComputedStyle(document.documentElement).getPropertyValue('--z') || 1;
const railMax = () => Math.max(RAIL_MIN, Math.round(Math.min(innerWidth / 2, innerWidth - RAIL_RAUM * appZoom())));
const railBreite = () => Math.min(railMax(), Math.max(RAIL_MIN, Math.round(+E.railBreite || RAIL_VORGABE)));
const railBreiteSetzen = (w) => document.documentElement.style.setProperty('--rail-b', w + 'px');
let rb = null, rbTipp = 0;
document.addEventListener('pointerdown', (ev) => { const g = ev.target.closest?.('.rail-breite'); if (!g || !breit() || ev.button > 0) return; ev.stopPropagation();   /* sonst startete ein ruhiges Halten am Griff den Langdruck, der die Leiste auf die andere Seite schiebt */
  try { g.setPointerCapture(ev.pointerId); } catch { /* ohne Fang geht es über das Dokument */ } rb = { x: ev.clientX, w: $('kopf').getBoundingClientRect().width, id: ev.pointerId, jetzt: null }; document.body.classList.add('rail-breit-zieht'); }, true);
document.addEventListener('pointermove', (ev) => { if (!rb || ev.pointerId !== rb.id) return; const dx = (ev.clientX - rb.x) * (railSeite() === 'r' ? -1 : 1);
  if (rb.jetzt == null && Math.abs(dx) < 3) return; rb.jetzt = Math.min(railMax(), Math.max(RAIL_ZU - 30, Math.round(rb.w + dx))); railBreiteSetzen(Math.max(RAIL_MIN, rb.jetzt)); $('kopf')?.classList.toggle('fast-zu', rb.jetzt < RAIL_ZU); });
const rbLos = (ev) => { if (!rb || ev.pointerId !== rb.id) return; const z = rb; rb = null; document.body.classList.remove('rail-breit-zieht'); $('kopf')?.classList.remove('fast-zu');
  if (z.jetzt == null) { if (Date.now() - rbTipp < 400) { rbTipp = 0; delete E.railBreite; railBreiteSetzen(railBreite()); sichern(true); kopfZeichnen(); } else rbTipp = Date.now(); return; }
  rbTipp = 0;
  if (z.jetzt < RAIL_ZU) { E.railZu = true; railBreiteSetzen(railBreite()); } else E.railBreite = Math.max(RAIL_MIN, z.jetzt);
  sichern(true); kopfZeichnen(); };
document.addEventListener('pointerup', rbLos, true); document.addEventListener('pointercancel', rbLos, true);
document.addEventListener('keydown', (ev) => { if (!ev.target.closest?.('.rail-breite') || !['ArrowLeft', 'ArrowRight', 'Home'].includes(ev.key)) return; ev.preventDefault();
  if (ev.key === 'Home') delete E.railBreite; else E.railBreite = Math.min(railMax(), Math.max(RAIL_MIN, railBreite() + ((ev.key === 'ArrowRight') === (railSeite() !== 'r') ? 16 : -16)));
  railBreiteSetzen(railBreite()); sichern(true); kopfZeichnen(); $('kopf')?.querySelector('.rail-breite')?.focus(); });
document.addEventListener('contextmenu', (ev) => { if (breit() && ev.target.closest?.('#kopf')) ev.preventDefault(); });

/* ---------- Zeichnen ---------- */
/* Klaus 25.11. abends: am breiten Schirm soll ein Rezept ohne Scrollen auf einen Bildschirm passen; reicht die Höhe nicht, verteilen sich
   die Schritte auf eine zweite Spalte. Gemessen wird nach dem Zeichnen (und wenn das Bild geladen ist oder das Fenster sich ändert). Am Handy nicht. */
function spaltenPruefen() {
  const d = document.querySelector('.md-detail'); if (!d) return; d.classList.remove('spalten', 'spalten2', 'spalten3');
  if (!breit() || d.querySelectorAll('.schritte li').length < 2) return;
  const img = d.querySelector('.rezept-held>img'); if (img && !img.complete) img.addEventListener('load', spaltenPruefen, { once: true });
  const ueber = () => d.scrollHeight - d.clientHeight; let best = ['', ueber()];
  if (best[1] <= 4 || d.clientWidth < 900) return;   /* passt schon, oder zu schmal für zwei Spalten je Abschnitt */
  /* Stufe 1: die Schritte in zwei Spalten; Stufe 2: dazu die Zutaten in zwei Spalten (breitere Zutaten-Spalte); Stufe 3: dazu ein kleineres Bild. Die erste, die passt, gilt;
     sonst die mit dem wenigsten Überstand. Ohne Gewinn bleibt es bei einer Spalte. */
  for (const st of ['spalten', 'spalten spalten2', 'spalten spalten2 spalten3']) { d.classList.remove('spalten', 'spalten2', 'spalten3'); d.classList.add(...st.split(' ')); const u = ueber(); if (u < best[1] - 8) best = [st, u]; if (u <= 4) break; }
  d.classList.remove('spalten', 'spalten2', 'spalten3'); if (best[0]) d.classList.add(...best[0].split(' '));
}
addEventListener('resize', () => requestAnimationFrame(spaltenPruefen));
/* Klaus 26.11.: ist ein Bild für die Fläche zu klein, sagt die App es – im Rezept („Bild unscharf“, Tipp öffnet das Bild-Blatt: neues Foto
   oder KI-Bild) und in der Bilder-Übersicht (kleine Marke). Gemessen wird nach dem Laden: Bildpunkte gegen die angezeigte Breite × Pixeldichte. */
function aufloesungPruefen(img) {
  if (!img?.naturalWidth) return;
  if (img.classList.toggle('vorschau', img.naturalWidth <= 64 && /^data:image\//.test(img.getAttribute('src') || ''))) return;   /* nur eingebettete Rezeptbilder; das Logo (64 px, Datei) war in 0.19.14 mit verwischt (Klaus 26.11.) */   /* Vorschaubild der Startrezepte (48 px): weich gezeichnet, kein „Bild unscharf“, das scharfe kommt gleich */ const a = aufloesung(img.naturalWidth, img.getBoundingClientRect().width, devicePixelRatio);
  if (img.matches('.rezept-held>img')) {
    const held = img.parentElement; held.querySelector('.bild-unscharf')?.remove(); if (a.genug) return;
    if (aufloesungPruefen.gezeigt?.has(img.currentSrc || img.src)) return; (aufloesungPruefen.gezeigt ||= new Set()).add(img.currentSrc || img.src);   /* Klaus 26.11.: nur ein kurzer Hinweis, einmal je Bild; er blendet nach 4 s aus (CSS) */
    held.insertAdjacentHTML('beforeend', `<button class="bild-unscharf" data-a="bild-blatt" title="${esc(L('Für diese Größe ein schärferes Foto aufnehmen oder ein KI-Bild erzeugen', 'Take a sharper photo for this size or create an AI picture'))}">${ic('bild')}${esc(fuelle(L('Bild unscharf ({0} px)', 'Picture blurry ({0} px)'), img.naturalWidth))}</button>`);
  } else if (img.matches('.bildkachel>img')) img.parentElement.classList.toggle('klein', img.naturalWidth < 1000);
}
document.addEventListener('load', (ev) => { if (ev.target?.tagName === 'IMG') aufloesungPruefen(ev.target); }, true);
function zeichne(einzug = false) {
  if (RG.fuerAlle && (s.uid !== RG.fuerAlle || !(['rezept', 'kochen', 'form'].includes(s.ansicht) || (s.ansicht === 'start' && breit())))) RG.fuerAlle = null;   /* „Für alle ändern“ gilt nur, solange das Rezept offen ist: danach wird wieder gefragt (0.61.1, Fund HS-NEU) */
  kopfZeichnen(); leisteZeichnen(); ekNeuZeigen();
  const m = $('main'), lesen = ['start', 'rezept', 'kochen'].includes(s.ansicht), formRechts = breit() && s.ansicht === 'form';
  document.body.dataset.rail = railSeite(); railBreiteSetzen(railBreite());
  if (formRechts) {   /* Klaus 25.11.: am breiten Schirm steht das Formular im Rezeptbereich rechts; die Liste (oder der Baum) bleibt links stehen */
    const alt = m.querySelector('.md-liste')?.scrollTop || 0, ausBaum = s.formVon === 'baum';
    m.innerHTML = `<div class="md ${ausBaum ? 'bz-md' : ''}"><div class="md-liste">${ausBaum ? baumHtml() : startHtml()}</div><div class="md-detail"><div class="md-form">${formHtml()}</div></div></div>`;
    const l = m.querySelector('.md-liste'); if (l) l.scrollTop = alt;
  } else if (breit() && s.ansicht === 'baum') {   /* Explorer am breiten Schirm: Baum links, das gewählte Rezept rechts */
    const alt = m.querySelector('.md-liste')?.scrollTop || 0;
    m.innerHTML = `<div class="md bz-md ${s.nurDies && rezept(s.uid) ? 'nur' : ''}"><div class="md-liste">${baumHtml()}</div><div class="md-detail">${rezept(s.uid) ? rezeptHtml() : `<div class="leer bz-hier"><p>${L('Ein Tipp auf ein Rezept im Baum öffnet es hier.', 'Tap a recipe in the tree to open it here.')}</p></div>`}</div></div>`;
    const l = m.querySelector('.md-liste'); if (l) l.scrollTop = alt;
  } else if (breit() && lesen) {
    if (!rezept(s.uid)) s.uid = (rezept(E.zuletzt) || Z.rezepte.find(istInhalt))?.uid || null;
    const alt = m.querySelector('.md-liste')?.scrollTop || 0;
    m.innerHTML = `<div class="md ${s.nurDies ? 'nur' : ''}"><div class="md-liste">${startHtml()}</div><div class="md-detail">${rezept(s.uid) ? rezeptHtml() : ''}</div></div>`;
    const l = m.querySelector('.md-liste'); if (l) l.scrollTop = alt;
  } else m.innerHTML = s.ansicht === 'rezept' || s.ansicht === 'kochen' ? rezeptHtml() : s.ansicht === 'form' ? formHtml() : s.ansicht === 'werkstatt' ? werkstattHtml() : s.ansicht === 'einkauf' ? einkaufHtml() : s.ansicht === 'plan' ? planHtml() : s.ansicht === 'kategorien' ? kategorienHtml() : s.ansicht === 'ordner' ? baumHtml() : s.ansicht === 'baum' ? baumHtml() : s.ansicht === 'kreativ' ? kreativHtml() : s.ansicht === 'zine' ? ZI.html() : s.ansicht === 'bilder' ? bilderHtml() : startHtml();
  requestAnimationFrame(spaltenPruefen); requestAnimationFrame(() => document.querySelectorAll('.rezept-held>img, .bildkachel>img').forEach((i) => { if (i.complete) aufloesungPruefen(i); }));
  katInSicht(); m.classList.toggle('einzug', einzug); document.body.dataset.ansicht = s.ansicht; document.body.classList.toggle('nur', breit() && (lesen || s.ansicht === 'baum') && s.nurDies);
  document.body.classList.toggle('nur-schmal', !breit() && s.ansicht === 'rezept' && s.nurDies);   /* Klaus 22.12.2026, Handy: Vollbild nahm nur die Statusleiste weg – jetzt gehen auch Kopfleiste und fliegende Leiste */
  if (s.ansicht !== 'kochen') { wachAus(); if (K.warKochen) weckerAus(); }   /* wer die Kochansicht verlässt, hält den Schritt-Wecker an wie bisher; ein Neuladen (Start ohne Kochansicht) nicht */
  K.warKochen = s.ansicht === 'kochen';
  kochZeichnen();
  document.title = s.ansicht === 'rezept' && rezept(s.uid) ? `${zeig(rezept(s.uid)).name} · ${ausgabe.titel}` : ausgabe.titel;
  vollAbgleich();
  UHR.m?.nachZeichnen();   /* Kochuhr: die schwebende Pille folgt der Ansicht */
}

/* ---------- Handlungen ---------- */
const A = {
  geh: (e) => geh(e.dataset.zu, { uid: null, form: null }),
  rezept: (e) => { if (Date.now() - kzGezogen < 400) return; E.zuletzt = e.dataset.uid; s.rleiste = false; s.original = null; /* ein anderes Rezept beginnt mit eingeklappten Werkzeugen */ sichern(); if (breit()) { s.ansicht = 'rezept'; s.uid = e.dataset.uid; history.pushState({ ansicht: 'rezept', uid: s.uid }, ''); zeichne(); document.querySelector('.md-detail')?.scrollTo(0, 0); } else geh('rezept', { uid: e.dataset.uid }); },
  zurueck: () => { s.form = null; if (history.state && history.length > 1) history.back(); else geh('start', {}, true); },
  kat: (e) => { const k = e.dataset.kat; if (!e.dataset.geh && k === s.kat && k !== 'alle' && !k.startsWith('ordner:')) { katBearbeiten(k); return; } s.kat = k; if (e.dataset.geh) geh('start'); else zeichne(); },   /* Klaus 27.11.: ein zweiter Tipp auf die gewählte Kategorie öffnet Umbenennen und „alle verschieben“ */
  'ordner-zuordnen': () => ordnerWahlFenster(s.uid),
  'baum-auf': (e) => { if (Date.now() - bzGezogen < 400) return; const k = e.dataset.g; if (s.baum.q.trim()) return; if (s.baum.auf.has(k)) s.baum.auf.delete(k); else s.baum.auf.add(k); zeichne(); },
  'baum-alle': () => { const g = baumGruppen(), keys = [...g.kats, ...g.ords].map((x) => bzKey(x.art, x.id)); if (keys.every((k) => s.baum.auf.has(k))) { s.baum.auf.clear(); s.baum.teilAuf = new Set(); } else { keys.forEach((k) => s.baum.auf.add(k)); s.baum.teilAuf = new Set(['kat', 'ord']); } zeichne(); },
  'baum-rezept': (e) => { if (Date.now() - bzGezogen < 400) return; const u = e.dataset.uid; if (s.baum.wahl && !breit()) { A['baum-haken'](e); return; }   /* Klaus 26.11.: am breiten Schirm zeigt ein Tipp das Rezept rechts, auch beim Auswählen (wie im E-Mail-Programm); der Haken steht links davon */ E.zuletzt = u; s.rleiste = false; s.original = null; sichern();
    if (breit()) { s.uid = u; history.pushState({ ansicht: 'baum', uid: u }, ''); zeichne(); document.querySelector('.md-detail')?.scrollTo(0, 0); } else geh('rezept', { uid: u }); },
  'baum-leere': () => { s.baum.leere = !s.baum.leere; zeichne(); },
  'doppel-buch': () => { doppelImBuch(); },
  /* Klaus 26.11.: „Qualität hoch, aber runterrechnen, wenn es ohne Qualitätsverlust geht.“ Vorher wird eine Sicherung im Tresor abgelegt. */
  'bilder-sparen': async () => {
    const liste = Z.rezepte.filter((r) => istInhalt(r) && /^data:image\//.test(r.img || '')); if (!liste.length) return;
    tresorAuto(); let vor = 0, nach = 0, n = 0; const neu = new Map();
    await W.mit(L('Bilder werden platzsparend gespeichert …', 'Saving pictures to save space …'), async (w) => { for (const [i, r] of liste.entries()) { w?.anteil?.((i + 1) / liste.length); try { const x = await platzSparen(r.img); if (x) { vor += datenGroesse(r.img); nach += datenGroesse(x); neu.set(r.uid, x); n++; } } catch { /* ein Bild, das sich nicht lesen lässt, bleibt */ } } });
    if (!n) { melde(L('Die Bilder sind schon platzsparend gespeichert', 'The pictures are already saved compactly')); return; }
    const vorher = Z.rezepte; Z.rezepte = Z.rezepte.map((r) => (neu.has(r.uid) ? { ...r, img: neu.get(r.uid), modified: new Date().toISOString() } : r)); sichern(); zeichne();
    melde(fuelle(L('{0} Bilder neu gespeichert · {1} MB gespart', '{0} pictures re-saved · {1} MB saved'), n, ((vor - nach) / 1048576).toFixed(1)), L('Rückgängig', 'Undo'), () => { Z.rezepte = vorher; sichern(); zeichne(); });
  },
  'baum-teil': (e) => { const t = e.dataset.teil, m = s.baum.teilAuf || (s.baum.teilAuf = new Set()); if (m.has(t)) m.delete(t); else m.add(t); zeichne(); },
  'baum-wahl': () => { s.baum.wahl = s.baum.wahl ? null : new Set(); zeichne(); },
  /* Klaus 26.11.: ein kleines Viereck „Alle“ neben „Auswählen“ – Haken rein: alle gewählt, Haken raus: keins. Einzeln geht weiter. */
  'baum-alle-haken': () => { const w = s.baum.wahl; if (!w) return; const alle = baumAlleUids(); if (alle.length && alle.every((u) => w.has(u))) w.clear(); else alle.forEach((u) => w.add(u)); zeichne(); },
  'baum-wahl-weg': () => { const w = s.baum.wahl; if (!w?.size) return; const n = w.size, weg = new Set(w); frage(fuelle(L('{0} Rezepte löschen?', 'Delete {0} recipes?'), n), L('Die gewählten Rezepte werden aus dem Buch entfernt. Gleich danach lässt es sich rückgängig machen.', 'The selected recipes are removed from the book. You can undo it right afterwards.'), L('Löschen', 'Delete'), () => { const vorher = standVorher(); Z.rezepte = Z.rezepte.filter((r) => !weg.has(r.uid)); verwaisteWeg(); w.clear(); if (weg.has(s.uid)) s.uid = null; sichern(); zeichne(); melde(fuelle(L('{0} Rezepte gelöscht', '{0} recipes deleted'), n), L('Rückgängig', 'Undo'), () => { standZurueck(vorher); sichern(); zeichne(); }); }); },
  'baum-haken': (e) => { const w = s.baum.wahl; if (!w) return; if (w.has(e.dataset.uid)) w.delete(e.dataset.uid); else w.add(e.dataset.uid); zeichne(); },
  'baum-verschieben': () => { const w = s.baum.wahl; if (w?.size) baumZielFenster([...w]); },
  'baum-ziel': (e) => { const w = [...(s.baum.wahl || [])]; fensterZu(); baumAblegen(w, e.dataset.art, e.dataset.id); },
  'baum-suche-leer': () => { s.baum.q = ''; zeichne(); $('baumfeld')?.focus(); },
  'baum-ordner-neu': () => fenster(`<h2>${L('Neuer Event-Ordner', 'New event folder')}</h2><form class="suche" data-form="baum-ordner-neu">${ic('ordner')}<input name="n" placeholder="${L('Neuer Event-Ordner, z. B. Hochzeit von Jonas und Lisa', 'New event folder, e.g. Jonas and Lisa’s wedding')}" autocomplete="off" aria-label="${L('Name des Event-Ordners', 'Event folder name')}" required></form><div class="reihe" style="margin-top:10px"><button class="knopf akz" data-a="baum-form-ok">${L('Anlegen', 'Create')}</button><button class="knopf" data-a="fenster-zu">${L('Abbrechen', 'Cancel')}</button></div>`) || document.querySelector('#fensterort input[name=n]')?.focus(),
  'baum-form-ok': () => document.querySelector('#fensterort form')?.requestSubmit(),
  'ordner-setzen': (e) => { const o = findeOrdner(Z.ordner, e.dataset.oid); Z.rezepte = legeIn(Z.rezepte, Z.ordner, e.dataset.uid, e.dataset.oid); sichern(); fensterZu(); zeichne(); melde(o ? fuelle(L('Liegt jetzt im Event-Ordner „{0}“', 'Now in the event folder “{0}”'), ordTitel(o)) : L('Rezept aus dem Event-Ordner genommen', 'Recipe taken out of the event folder')); },
  'ev-an': (e) => { const id = e.dataset.oid; Z.ordner = eventSetzen(Z.ordner, id, {}); s.baum.auf.add(bzKey('ord', id)); sichern(); zeichne(); document.querySelector(`.ev-datum[data-oid="${CSS.escape(id)}"]`)?.focus(); },
  'ev-weg': (e) => { const vorher = Z.ordner, o = findeOrdner(Z.ordner, e.dataset.oid); Z.ordner = eventWeg(Z.ordner, e.dataset.oid); sichern(); zeichne();
    melde(fuelle(L('„{0}“ hat kein Datum mehr; der Kalender bleibt', '“{0}” no longer has a date; the calendar stays'), ordTitel(o)), L('Rückgängig', 'Undo'), () => { Z.ordner = vorher; sichern(); zeichne(); }); },
  'ev-kalender': (e) => { const id = e.dataset.oid, o = findeOrdner(Z.ordner, id), k = inKalender(evStand(), id, katFolge());
    if (!k) { melde(o?.event?.datum ? L('Im Event-Ordner ist noch kein Gericht', 'There is no dish in the event folder yet') : L('Erst ein Datum wählen', 'Choose a date first')); return; }
    const vorher = { p: Z.plan, pp: Z.planPortionen, o: Z.ordner }; Z.plan = k.plan; Z.planPortionen = k.portionen; Z.ordner = k.ordner; sichern(); zeichne();
    melde(fuelle(o.event.gaeste ? L('{0} Gerichte am {1} im Kalender, je für {2}', '{0} dishes on {1} in the calendar, each for {2}') : L('{0} Gerichte am {1} im Kalender', '{0} dishes on {1} in the calendar'), k.neu + k.schon, evTag(o.event.datum), o.event.gaeste), L('Rückgängig', 'Undo'), () => { Z.plan = vorher.p; Z.planPortionen = vorher.pp; Z.ordner = vorher.o; sichern(); zeichne(); }); },
  'ev-zum-plan': (e) => { const o = findeOrdner(Z.ordner, e.dataset.oid), t = o?.event?.datum || Object.values(o?.event?.kalender?.gerichte || {}).find(Boolean); if (t) s.planTag = new Date(t + 'T12:00'); geh('plan'); },
  'ev-einkauf': (e) => { const id = e.dataset.oid, o = findeOrdner(Z.ordner, id), k = eventEinkauf(Z.einkauf.posten, Z.rezepte, Z.ordner, id); Z.einkauf = { ...Z.einkauf, posten: k.posten }; sichern(); kopfZeichnen(); leisteZeichnen();
    const g = o?.event?.gaeste; melde(!k.neu && !k.angepasst ? L('Alles steht schon so auf der Einkaufsliste', 'Everything is already on the shopping list like this') : fuelle(g ? L('{0} Gerichte für {1} Gäste auf der Einkaufsliste', '{0} dishes for {1} guests on the shopping list') : L('{0} Gerichte auf der Einkaufsliste', '{0} dishes on the shopping list'), k.neu + k.angepasst, g), L('Zur Liste', 'To the list'), () => geh('einkauf')); },
  'ev-karte': (e) => { const id = e.dataset.oid, o = findeOrdner(Z.ordner, id); if (!o) return; const kats = alleKategorien(Z.rezepte, Z.kategorien);
    const gaengeL = ordGaenge(Z.rezepte, Z.ordner, id, kats.map((c) => c.id)).map((g) => { const c = kats.find((x) => x.id === g.kat); return { titel: c && c.art !== 'ohne' ? katName(c) : '', gerichte: g.rezepte.map((r) => ({ name: zeig(r).name })) }; });
    drucke(druckMenuekarte({ titel: ordTitel(o), datum: o.event?.datum || '', gaenge: gaengeL }, { sprache: spr(), fuss: ausgabe?.titel || '' }), { sprache: spr() }).catch((f) => melde(f.message)); },
  'ev-abgleich': (e) => evAbgleichFenster(e.dataset.oid),
  'ev-abgleich-los': (e) => { const id = e.dataset.oid, wahl = (art) => [...document.querySelectorAll(`#fensterort [data-ab="${art}"]:checked`)].map((x) => x.value);
    const j = abgleichAnwenden(evStand(), id, { neu: wahl('neu'), fehlt: wahl('fehlt'), verschieben: !!wahl('verschieben').length, gaeste: !!wahl('gaeste').length }); if (!j) return;
    const vorher = { p: Z.plan, pp: Z.planPortionen, o: Z.ordner }; Z.plan = j.plan; Z.planPortionen = j.portionen; Z.ordner = j.ordner; sichern(); fensterZu(); zeichne();
    melde(j.geaendert ? fuelle(L('Kalender abgeglichen · {0} Änderungen', 'Calendar updated · {0} changes'), j.geaendert) : L('Abgeglichen · der Kalender bleibt, wie er ist', 'Done · the calendar stays as it is'), L('Rückgängig', 'Undo'), () => { Z.plan = vorher.p; Z.planPortionen = vorher.pp; Z.ordner = vorher.o; sichern(); zeichne(); }); },
  'ordner-weg': (e) => { const vorher = { r: Z.rezepte, o: Z.ordner }, o = findeOrdner(Z.ordner, e.dataset.oid), l = ordLoeschen(Z.rezepte, Z.ordner, e.dataset.oid); Z.rezepte = l.rezepte; Z.ordner = l.ordner; sichern(); zeichne();
    melde(fuelle(l.betroffen ? L('Event-Ordner „{0}“ gelöscht, {1} Rezepte bleiben', 'Event folder “{0}” deleted, {1} recipes stay') : L('Event-Ordner „{0}“ gelöscht', 'Event folder “{0}” deleted'), ordTitel(o), l.betroffen), L('Rückgängig', 'Undo'), () => { Z.rezepte = vorher.r; Z.ordner = vorher.o; sichern(); zeichne(); }); },
  'zur-suche': () => { if (s.ansicht !== 'start') geh('start'); $('suchfeld')?.focus(); },
  sinn: () => { if (E.sinn) { E.sinn = false; sem.ids = []; sem.weniger = []; sem.fuer = ''; sichern(); zeichne(); melde(L('Sinn-Suche aus', 'Meaning search off')); return; }
    frage(L('Sinn-Suche einschalten?', 'Turn on meaning search?'), L('Sie findet Rezepte auch nach Bedeutung, zum Beispiel „etwas Süßes“ oder „Eintopf“. Dafür lädt die App einmalig ein Sprachmodell aus dem Netz (etwa 120 MB). Danach rechnet sie im Gerät; deine Rezepte gehen nirgendwohin.', 'It also finds recipes by meaning, for example “something sweet” or “stew”. For this the app downloads a language model once (about 120 MB). After that it works on the device; your recipes go nowhere.'), L('Einschalten', 'Turn on'), () => { E.sinn = true; sem.status = ''; sichern(); zeichne(); if (s.frage.trim()) semPlanen(); else semVorbereiten(); }, false); },
  'sinn-erneut': () => { sem.erneut = false; sem.nochmal = 0; sem.laeuft = false; const f = s.frage.trim().toLowerCase(); if (f) { semStatus(L('Sinn-Suche wird vorbereitet …', 'Preparing meaning search …')); semLauf(f); } else semVorbereiten(); },
  'suche-leer': () => { s.frage = ''; zeichne(); $('suchfeld')?.focus(); },
  neu: () => { s.ausNotiz = null; neuFenster(); },
  'neu-tab': (e) => { diktatAus(); neuFenster(e.dataset.t); },
  'werk-auf': (e) => { const g = e.dataset.g; if (s.werkAuf.has(g)) s.werkAuf.delete(g); else s.werkAuf.add(g); zeichne(); },
  'neu-form': () => { fensterZu(); s.form = formAus(null); geh('form'); },
  'imp-text': () => { const r = rezeptAusText($('imp-text').value); if (!r) { melde(L('Bitte zuerst einen Text einfügen.', 'Please paste a text first.')); return; } diktatAus(); fensterZu();
    s.form = { ...formAus(null), name: r.name, servings: r.servings || 4, prepTime: r.prepTime ?? '', ings: r.ings.map(zutatZeile).join('\n'), steps: r.steps.map((x) => x.txt).join('\n\n') }; geh('form');
    melde(r.sicher ? fuelle(L('{0} Zutaten und {1} Schritte erkannt. Bitte prüfen.', '{0} ingredients and {1} steps found. Please check.'), r.ings.length, r.steps.length) : L('Ohne Überschriften aufgeteilt. Bitte Zutaten und Schritte prüfen.', 'Split without headings. Please check ingredients and steps.')); },
  diktat: (e) => { const f = document.querySelector(e.dataset.feld); if (!f) return; (async () => { if (!diktatLaeuft() && !(await SR.mikro('diktat'))) { melde(L('Ohne Mikrofon-Erlaubnis geht es nicht.', 'It does not work without microphone permission.')); return; } diktat(f, spr(), (an) => { e.setAttribute('aria-pressed', String(an)); }, { beiFehler: (satz) => melde(satz), ...SR.diktatWahl(spr(), e.dataset.feld) }); f.focus(); })(); },   /* SR: Google oder Whisper auf dem Gerät (Einstellungen › Spracherkennung) */   /* Kern 0.20: schreibt an der Schreibmarke, kennt „Komma“, „Punkt“, „neue Zeile“; Fehler (kein Mikrofon, keine Erlaubnis) werden gesagt */
  installieren: async () => { if (INST.kannFragen()) await INST.fragen(); else melde(istApple() ? L('Teilen → „Zum Home-Bildschirm“', 'Share → “Add to Home Screen”') : L('Browser-Menü ⋮ → „App installieren“', 'Browser menu ⋮ → “Install app”')); kopfZeichnen(); if (s.ansicht === 'werkstatt') zeichne(); },
  'update-laden': () => UPD.laden(),
  aktualisieren: async () => {
    ABG.ui?.nebenbei();   /* Klaus 29.12.2026: „oben drücke ich auf Aktualisieren“ holt auch, was andere Geräte geändert haben */
    /* Gemeinsames Buch offen: Eigenes geht hinaus, Neues kommt herein; was es war, steht kurz da, bevor eine neue Fassung der App geholt wird */
    if (E.regal) { const geteilt = await rgUi().then((u) => u.aktualisieren(true)).catch(() => false); if (geteilt && (UPD.da() || imPaket())) return; if (geteilt) await new Promise((r) => setTimeout(r, 2600)); }
    /* In der APK und unter Windows gibt es keinen Service Worker: eine neue Fassung ist eine neue App-Datei (Klaus 26.11.2026:
       „Update zeigt ‚ohne Netz‘“). Mein Rezeptbuch öffnet die Seite mit der neuesten Fassung; andere Ausgaben haben keine. */
    if (UPD.da()) { await UPD.pruefen(true); if (UPD.text()) UPD.laden(); return; }   /* Android-App mit Update-Weg: Fähnchen statt Release-Seite */
    if (imPaket()) {
      const seite = ausgabe?.name === 'rezeptbuch' ? 'https://github.com/lausiklauskn-png/Mein-Rezeptbuch/releases/latest' : '';
      melde(seite ? L('Neue Fassungen kommen als neue App-Datei – die Seite dazu öffnet sich.', 'New versions come as a new app file – opening the page.') : L('Neue Fassungen kommen als neue App-Datei.', 'New versions come as a new app file.'));
      if (seite) setTimeout(() => { location.href = seite; }, 1200);
      return;
    }
    melde(L('Neueste Fassung wird geholt …', 'Fetching the latest version …')); const e = await aktualisieren({ cachePrefix: 'rezeptbuch-neu-', probe: './sw.js' }); if (e === 'offline') melde(L('Ohne Netz – die App bleibt, wie sie ist', 'Offline – the app stays as it is')); else location.reload(); },
  bearbeiten: () => { const r = rezept(s.uid); if (!r) return; const ueb = uebGezeigt(r); s.form = { ...formAus(ueb ? sicht(r, ueb) : r), ueb, von: r }; geh('form'); },   /* bearbeitet wird, was dasteht (Klaus 25.11.) */
  abschnitt: (e) => { const t = e.dataset.t; s.abschnitt = s.abschnitt?.uid === s.uid && s.abschnitt.teil === t ? null : { uid: s.uid, teil: t, von: rezept(s.uid) }; zeichne(); document.querySelector('.abschnitt textarea')?.focus(); },
  'ab-zu': () => { s.abschnitt = null; zeichne(); },
  'ab-schritt-dazu': () => { const ol = document.querySelector('.ab-schritte'); if (!ol) return; ol.insertAdjacentHTML('beforeend', abSchrittFeld(ol.children.length, '')); ol.lastElementChild.querySelector('textarea').focus(); },
  'fassung-haupt': async () => { const f = fassungOffen, alt = f && rezept(f.uid); if (!alt) return; const quelle = await quellSprache(alt, f.ziel); if (!quelle) return;
    try { const r2 = alsHauptfassung(alt, f.ziel, f.neu, quelle, spr()); fassungOffen = null; rezeptDirekt(r2); s.original = null; fensterZu(); f.fertig(r2); } catch (x) { melde(x.message); } },
  'fassung-ueb': () => { const f = fassungOffen, alt = f && rezept(f.uid); if (!alt) return; try { const r2 = alsUebersetzung(alt, f.ziel, f.neu, spr()); fassungOffen = null; rezeptDirekt(r2); fensterZu(); f.fertig(r2); } catch (x) { melde(x.message); } },
  'quelle-wahl': (e) => { const f = quelleFertig; quelleFertig = null; zuTun = null; f?.(e.dataset.s); },
  'ueb-weg': (e) => { s.uebWeg = e.dataset.w; uebersetzFenster(); },
  /* Klaus 28.11.: vier Ecken auf das Blatt, Perspektive gerade ziehen, Helligkeit, Kontrast, Farbe, Schärfe – ohne Modell (Kern blatt-fenster) */
  'blatt-gerade': (e) => { const uid = e.dataset.uid || s.uid, r = rezept(uid); if (!r?.img) return; fensterZu();
    blattFenster({ ort: $('fensterort'), adresse: r.img, ic, t: blattTexte(), zu: () => vollAbgleich(), fertig: (neu) => { const vorher = Z.rezepte;
      Z.rezepte = Z.rezepte.map((x) => { if (x.uid !== uid) return x; const { imgCrop, ...rest } = x; return { ...rest, img: neu, modified: new Date().toISOString() }; }); sichern(); zeichne(); vollAbgleich();
      melde(L('Bild gerade gezogen und verbessert', 'Picture straightened and enhanced'), L('Rückgängig', 'Undo'), () => { Z.rezepte = vorher; sichern(); zeichne(); }); geteiltesGeaendert(r); } }); },
  'bild-entfernen': (e) => { const uid = e.dataset.uid || s.uid, r = rezept(uid); if (!r?.img) return; const vorher = Z.rezepte; Z.rezepte = Z.rezepte.map((x) => { if (x.uid !== uid) return x; const { imgCrop, ...rest } = x; return { ...rest, img: '' }; }); sichern(); zeichne();
    melde(L('Bild entfernt', 'Picture removed'), L('Rückgängig', 'Undo'), () => { Z.rezepte = vorher; sichern(); zeichne(); }); geteiltesGeaendert(r); },
  /* Bild anpassen im Vollbild: Schließen nimmt den Schritt im Verlauf zurück; ein Werkzeug unten rechts schließt erst und tut dann seins */
  'bv-zu': () => { zs = null; if (history.state?.voll) history.back(); else fensterZu(); },
  'bv-werk': (e) => { const w = e.dataset.w, uid = s.uid; zs = null; if (w === 'bild-dazu') { s.bildZiel = uid; $('datei-bild').click(); } const tun = () => { if (w !== 'bild-dazu' && A[w]) A[w]({ dataset: { uid } }); };
    if (history.state?.voll) { nachZurueck = tun; history.back(); } else { fensterZu(); tun(); } },
  /* Ein Tipp auf ✥: die vier Lagen als Auswahl (für den Vorleser und für alle, die nicht lange drücken wollen). */
  'rail-seite': () => { const t = { l: L('Links', 'Left'), r: L('Rechts', 'Right'), o: L('Oben', 'Top'), u: L('Unten', 'Bottom') }, sz = railSeite();
    fenster(`<h2>${L('Leiste hinlegen', 'Place the bar')}</h2><p class="mut" style="margin:4px 0 12px">${L('Oder lange auf die Leiste drücken und dorthin ziehen.', 'Or long-press the bar and drag it there.')}</p><div class="rail-wahl" role="group" aria-label="${L('Lage der Leiste', 'Position of the bar')}">${['o', 'l', 'r', 'u'].map((k) => `<button class="knopf${k === sz ? ' akz' : ''}" data-a="rail-lage" data-l="${k}" aria-pressed="${k === sz}"><span class="rail-wahl-bild ${k}" aria-hidden="true"></span>${t[k]}</button>`).join('')}</div><div class="reihe" style="margin-top:14px"><button class="knopf" data-a="fenster-zu">${L('Fertig', 'Done')}</button></div>`); },
  'rail-lage': (el) => { fensterZu(); railSeiteSetzen(el.dataset.l); },
  loeschen: () => { const r = rezept(s.uid); if (!r) return; const vorher = standVorher(); Z.rezepte = Z.rezepte.filter((x) => x.uid !== r.uid); verwaisteWeg(); sichern(); geh('start', { uid: null }, true); melde(fuelle(L('„{0}“ gelöscht', '“{0}” deleted'), r.name), L('Rückgängig', 'Undo'), () => { standZurueck(vorher); sichern(); zeichne(true); }); },
  'uhr-gross': (e) => uhrLaden().then(() => A['uhr-gross'](e)).catch(() => melde(L('Die Kochuhr ließ sich nicht laden.', 'The kitchen timer could not be loaded.'))),   /* wird beim Laden durch die Handlung der Kochuhr ersetzt */
  kochen: () => { const w = E.schrittUhr, r = rezept(s.uid); K.i = w && schrittLaeuft() && r && w.uid === r.uid ? Math.min(w.i, r.steps.length - 1) : 0; K.kopf = true; geh('kochen', { uid: s.uid }); wachAn(); },   /* läuft nach einem Neuladen noch ein Schritt-Wecker dieses Rezepts, öffnet die Kochansicht bei seinem Schritt */
  'k-schritt': (e) => { const r = rezept(s.uid); K.i = Math.min(r.steps.length - 1, Math.max(0, K.i + +e.dataset.d)); weckerAus(); kochZeichnen(); $('k-inhalt')?.classList.add('k-neu'); },
  'k-kopf': () => { K.kopf = !K.kopf; kochZeichnen(); },
  wecker: (e) => { const r = rezept(s.uid); if (!r) return; if (schrittHier(r, K.i)) { weckerAus(); kochZeichnen(); return; }
    E.schrittUhr = { ende: Date.now() + +e.dataset.min * 60000, min: +e.dataset.min, uid: r.uid, i: K.i, klingelt: false }; sichern(true); kochZeichnen();
    uhrLaden().then((m) => m.schritt()).catch(() => melde(L('Die Kochuhr ließ sich nicht laden.', 'The kitchen timer could not be loaded.'))); },
  'auf-liste': () => { const r = rezept(s.uid); if (!r) return; const n = s.portion[r.uid] || r.servings, da = Z.einkauf.posten.find((p) => p.uid === r.uid);
    Z.einkauf = { ...Z.einkauf, posten: da ? Z.einkauf.posten.map((p) => (p.uid === r.uid ? { ...p, portionen: n } : p)) : [...Z.einkauf.posten, { uid: r.uid, portionen: n }] }; sichern(); kopfZeichnen(); leisteZeichnen();
    melde(da ? L('Steht schon auf der Liste, Portionen angepasst', 'Already on the list, servings adjusted') : fuelle(L('„{0}“ steht auf der Einkaufsliste', '“{0}” is on the shopping list'), r.name), L('Zur Liste', 'To the list'), () => geh('einkauf')); },
  'ek-haken': (e) => { const k = e.dataset.k, h = { ...Z.einkauf.haken }; if (h[k]) delete h[k]; else { h[k] = true; if (E.ekNeu?.[k]) { delete E.ekNeu[k]; ekNeuZeigen(); } } Z.einkauf = { ...Z.einkauf, haken: h }; sichern(); zeichne(); },
  'ek-rezept-weg': (e) => { Z.einkauf = { ...Z.einkauf, posten: Z.einkauf.posten.filter((p) => p.uid !== e.dataset.uid) }; ekAufraeumen(); sichern(); zeichne(); },
  /* Laden umbenennen oder löschen (Paket K): das Fenster steht im Baustein einkauf-ziehen.mjs, der mit der Einkaufsliste lädt */
  'ek-laden-menue': (e) => { ekZiehen().then((m) => m.menue(e)); },
  'ek-neu-gesehen': () => { delete E.ekNeu; sichern(true); zeichne(); },
  'rg-rezept': () => rgUi().then(() => A['rg-rezept']()).catch(() => melde(L('Das ließ sich gerade nicht laden.', 'That could not be loaded right now.'))),   /* regal.mjs setzt die Aktion selbst ein */
  'rg-auf': () => rgUi().then((u) => u.auf()).catch(() => melde(L('Das ließ sich gerade nicht laden.', 'That could not be loaded right now.'))),
  'abg-auf': () => abgUi().then((u) => u.auf()).catch(() => melde(L('Das ließ sich gerade nicht laden.', 'That could not be loaded right now.'))),
  'abg-jetzt': () => abgUi().then((u) => u.jetzt(true)).catch(() => {}),
  'ek-laden': (e) => { Z.einkauf = { ...Z.einkauf, laden: e.dataset.l }; sichern(); zeichne(); },
  'ek-laden-neu': () => fenster(`<h2>${L('Neuer Laden', 'New shop')}</h2><form class="felder" data-form="laden"><label>${L('Name', 'Name')}<input class="feld" name="n" placeholder="${L('z. B. Wochenmarkt', 'e.g. weekly market')}" required autocomplete="off"></label><div class="reihe"><button class="knopf akz" type="submit">${L('Anlegen', 'Create')}</button><button class="knopf" type="button" data-a="fenster-zu">${L('Abbrechen', 'Cancel')}</button></div></form>`),
  'ek-abgehakt-weg': () => { const vorher = Z.einkauf, l = ohneRaus(Z.einkauf, einkaufsliste(ekPosten())); const offenJe = (p) => l.some((x) => !Z.einkauf.haken[x.schluessel] && x.aus.includes(ekRezept(p)?.name));
    Z.einkauf = { ...Z.einkauf, posten: Z.einkauf.posten.filter((p) => offenJe(p)), eigene: Z.einkauf.eigene.filter((x) => !Z.einkauf.haken['eig:' + x.id]) }; ekAufraeumen(); sichern(); zeichne(); melde(L('Erledigtes entfernt', 'Done items removed'), L('Rückgängig', 'Undo'), () => { Z.einkauf = vorher; sichern(); zeichne(); }); },
  'ek-leeren': () => { const vorher = Z.einkauf; Z.einkauf = { ...Z.einkauf, posten: [], haken: {}, eigene: [] }; ekAufraeumen(); sichern(); zeichne(); melde(L('Liste geleert', 'List cleared'), L('Rückgängig', 'Undo'), () => { Z.einkauf = vorher; sichern(); zeichne(); }); },
  planen: () => planWahlFenster(null, s.uid),
  kosten: () => { const uid = s.uid; kostenUi().then((k) => k.oeffnen(uid)).catch((f) => melde(fehlerText(f, L('Der Rechner lädt gerade nicht.', 'The calculator does not load right now.')))); },
  'plan-waehlen': (e) => planWahlFenster(e.dataset.tag),
  'plan-setzen': (e) => { Z.plan = planen(Z.plan, e.dataset.tag, e.dataset.uid); sichern(); fensterZu(); if (s.ansicht === 'plan') zeichne(); else melde(L('Im Wochenplan eingetragen', 'Added to the week plan'), L('Zum Plan', 'To the plan'), () => { s.planTag = new Date(e.dataset.tag + 'T12:00'); geh('plan'); }); },
  'plan-weg': (e) => { ({ plan: Z.plan, portionen: Z.planPortionen } = entplanenMit(Z.plan, Z.planPortionen, e.dataset.tag, e.dataset.uid)); sichern(); zeichne(); },
  'plan-port': (e) => { const r = rezept(e.dataset.uid); if (!r) return; const tag = e.dataset.tag, n = planPort(tag, r);
    fenster(`<h2 class="imp-kopf"><span>${L('Portionen', 'Servings')}<small>${esc(zeig(r).name)} · ${esc(evTag(tag))}</small></span><button class="rund" data-a="fenster-zu" aria-label="${L('Schließen', 'Close')}">${ic('x')}</button></h2><form class="felder" data-form="plan-port" data-tag="${tag}" data-uid="${esc(r.uid)}"><label>${L('Für wie viele?', 'For how many?')}<input class="feld" name="n" type="number" min="1" max="999" step="1" inputmode="numeric" value="${n}" required></label><div class="reihe"><button class="knopf akz" type="submit">${ic('haken')}${L('Übernehmen', 'Apply')}</button>${portionenIm(Z.planPortionen, tag, r.uid) ? `<button class="knopf" type="button" data-a="plan-port-rezept" data-tag="${tag}" data-uid="${esc(r.uid)}">${esc(fuelle(L('Wie im Rezept ({0})', 'As in the recipe ({0})'), r.servings))}</button>` : ''}</div></form>`);
    document.querySelector('[data-form="plan-port"] input')?.select(); },
  'plan-port-rezept': (e) => { Z.planPortionen = portionenSetzen(Z.planPortionen, e.dataset.tag, e.dataset.uid, 0); sichern(); fensterZu(); zeichne(); },
  'plan-woche': (e) => { const d = new Date(s.planTag); d.setDate(d.getDate() + +e.dataset.d); s.planTag = d; zeichne(); },
  'plan-heute': () => { s.planTag = new Date(); zeichne(); },
  'plan-einkauf': () => { const w = woche(s.planTag); let posten = Z.einkauf.posten, n = 0;
    for (const t of w.tage) for (const uid of Z.plan[tagIso(t)] || []) { const r = rezept(uid); if (r && !posten.some((p) => p.uid === uid)) { posten = [...posten, { uid, portionen: planPort(tagIso(t), r) }]; n++; } }
    Z.einkauf = { ...Z.einkauf, posten }; sichern(); kopfZeichnen(); leisteZeichnen(); melde(n ? fuelle(L('{0} Rezepte auf die Einkaufsliste gesetzt', '{0} recipes put on the shopping list'), n) : L('Alle Gerichte der Woche stehen schon auf der Liste', 'All dishes of the week are already on the list'), L('Zur Liste', 'To the list'), () => geh('einkauf')); },
  'kat-neu': () => { const a = katAnlegen(Z.kategorien, ''); Z.kategorien = a.kat; sichern(); zeichne(); document.querySelector(`.kat-name[data-kid="${a.id}"]`)?.focus(); },
  'kat-emoji': (e) => { const id = e.dataset.kid, bilder = Z.rezepte.filter((r) => istInhalt(r) && r.img && katVonRezept(r) === id), gew = Z.kategorien.namen?.[id]?.bild, jetzt = katBild(Z.rezepte, Z.kategorien, id)?.uid;
    fenster(`<h2>${L('Bild oder Zeichen', 'Picture or symbol')}</h2>${bilder.length ? `<h3>${L('Foto als Sticker', 'Photo as sticker')} ${frag(L('Ein kleines Foto aus dieser Kategorie, wie ein Sticker. Ohne Wahl steht das erste Rezept mit Bild.', 'A small photo from this category, like a sticker. Without a choice, the first recipe with a picture is shown.'))}</h3><div class="sticker-raster">${bilder.map((r) => `<button data-a="kat-bild-setzen" data-kid="${esc(id)}" data-uid="${esc(r.uid)}" aria-pressed="${r.uid === jetzt}" aria-label="${esc(r.name)}"><img src="${esc(r.img)}" alt="" loading="lazy"></button>`).join('')}</div>${gew ? `<div class="reihe" style="margin-top:8px"><button class="knopf" data-a="kat-bild-setzen" data-kid="${esc(id)}" data-uid="">${L('Vorgabe: erstes Bild', 'Default: first picture')}</button></div>` : ''}<h3 style="margin-top:14px">${L('Zeichen, wenn es kein Bild gibt', 'Symbol if there is no picture')}</h3>` : `<p>${L('In dieser Kategorie hat noch kein Rezept ein Bild. Bis dahin steht das Zeichen.', 'No recipe in this category has a picture yet. Until then the symbol is shown.')}</p>`}<div class="emoji-raster">${EMOJI.map((x) => `<button data-a="kat-emoji-setzen" data-kid="${esc(id)}" data-e="${x}">${x}</button>`).join('')}</div><div class="reihe" style="margin-top:10px"><button class="knopf" data-a="kat-emoji-setzen" data-kid="${esc(id)}" data-e="">${L('Vorgabe', 'Default')}</button></div>`); },
  'kat-bild-setzen': (e) => { Z.kategorien = bildWaehlen(Z.kategorien, e.dataset.kid, e.dataset.uid || null); sichern(); fensterZu(); zeichne(); },
  'kat-emoji-setzen': (e) => { const id = e.dataset.kid, namen = { ...(Z.kategorien.namen || {}) }, v = { ...(namen[id] || {}) }; if (e.dataset.e) { v.emoji = e.dataset.e; delete v.bild; } else delete v.emoji; if (Object.keys(v).length) namen[id] = v; else delete namen[id];
    Z.kategorien = { ...Z.kategorien, namen, eigene: Z.kategorien.eigene.map((c) => (c.id === id && !e.dataset.e ? (({ emoji, ...rest }) => rest)(c) : c)) }; sichern(); fensterZu(); zeichne(); },
  'kat-weg': (e) => { const id = e.dataset.kid, n = anzahl(Z.rezepte, id); if (n) { katWahlFenster(fuelle(L('Wohin mit den {0} Rezepten?', 'Where should the {0} recipes go?'), n), id, 'kat-weg-ziel'); return; } A['kat-weg-ziel']({ dataset: { kid: id, ziel: '' } }, null, true); },
  'kat-weg-ziel': (e, ev, leer) => { const vorher = { r: Z.rezepte, k: Z.kategorien }, id = e.dataset.kid, c = alleKategorien(Z.rezepte, Z.kategorien).find((x) => x.id === id), name = c ? katName(c) : id;
    const l = katLoeschen(Z.rezepte, Z.kategorien, id, leer ? null : e.dataset.ziel); Z.rezepte = l.rezepte; Z.kategorien = l.kat; sichern(); fensterZu(); zeichne();
    melde(fuelle(L('„{0}“ gelöscht', '“{0}” deleted'), name) + (l.verschoben ? fuelle(L(', {0} Rezepte umgehängt', ', {0} recipes moved'), l.verschoben) : ''), L('Rückgängig', 'Undo'), () => { Z.rezepte = vorher.r; Z.kategorien = vorher.k; sichern(); zeichne(); }); },
  'kat-zurueck': (e) => { Z.kategorien = { ...Z.kategorien, ausgeblendet: Z.kategorien.ausgeblendet.filter((x) => x !== e.dataset.kid), eigene: Z.kategorien.eigene }; const c = KATEGORIEN_FEST.find((x) => x.id === e.dataset.kid);
    Z.kategorien = { ...Z.kategorien, eigene: [...Z.kategorien.eigene] }; sichern(); zeichne(); if (c) melde(fuelle(L('„{0}“ steht wieder in der Liste', '“{0}” is back in the list'), jeSprache(c))); },
  'kat-alle': (e) => { const id = e.dataset.kid, n = anzahl(Z.rezepte, id); if (n) katWahlFenster(fuelle(L('Wohin mit den {0} Rezepten?', 'Where should the {0} recipes go?'), n), id, 'kat-alle-ziel'); },
  'kat-alle-ziel': (e) => { const vorher = Z.rezepte, id = e.dataset.kid, ziel = e.dataset.ziel; let n = 0;
    Z.rezepte = Z.rezepte.map((r) => (istInhalt(r) && katVonRezept(r) === id ? (n++, { ...r, cat: ziel }) : r));
    if (s.kat === id) s.kat = ziel || alleKategorien(Z.rezepte, Z.kategorien).find((k) => k.art === 'ohne')?.id || 'alle';   /* die Leiste folgt den Rezepten */
    sichern(); fensterZu(); zeichne();
    melde(fuelle(L('{0} Rezepte zugeordnet', '{0} recipes assigned'), n), L('Rückgängig', 'Undo'), () => { Z.rezepte = vorher; sichern(); zeichne(); }); },
  einordnen: () => einordnenFenster(s.uid),
  'ein-kat': (e) => einKat(e.dataset.uid, e.dataset.ziel),
  /* Klaus 25.11.: das Bild einer Kategorie auch hier ändern (wie im Baum: Tipp aufs Bild). Danach zurück zu „Einordnen“ – ob gewählt oder abgebrochen. */
  'ein-bild': (e) => { const uid = e.dataset.uid; A['kat-emoji']({ dataset: { kid: e.dataset.kid } }); zuTun = () => setTimeout(() => { if (!$('fensterort').innerHTML) einordnenFenster(uid); }, 0); },
  'ein-ord': (e) => einOrd(e.dataset.uid, e.dataset.oid),
  'kat-zuordnen': () => { const r = rezept(s.uid); if (r) katWahlFenster(L('Kategorie zuordnen', 'Assign category'), null, 'kat-setzen', r.uid); },
  'kat-setzen': (e) => { Z.rezepte = Z.rezepte.map((r) => (r.uid === e.dataset.uid ? { ...r, cat: e.dataset.ziel } : r)); sichern(); fensterZu(); zeichne(); melde(L('Kategorie geändert', 'Category changed')); },
  'bilder-filter': (e) => { s.bilder.filter = e.dataset.f; zeichne(); },
  'bilder-gross': (e) => { s.bilder.gross = e.dataset.g === '1'; zeichne(); },   /* Klaus 26.11.: zwei Knöpfe, der gedrückte ist der Zustand – kein Knopf, dessen Wort das Gegenteil tut */
  'bild-wahl': (e) => { const w = s.bilder.wahl; if (w.has(e.dataset.uid)) w.delete(e.dataset.uid); else w.add(e.dataset.uid); zeichne(); },
  'bilder-alle-wahl': () => { const w = s.bilder.wahl, alle = [...document.querySelectorAll('.bildkachel')].map((b) => b.dataset.uid); if (w.size === alle.length) w.clear(); else alle.forEach((u) => w.add(u)); zeichne(); },
  'bilder-weg': () => { const w = new Set(s.bilder.wahl), vorher = Z.rezepte; Z.rezepte = Z.rezepte.map((r) => (w.has(r.uid) ? { ...r, img: '' } : r)); s.bilder.wahl.clear(); sichern(); zeichne(); melde(fuelle(L('−{0} Bilder', '−{0} pictures'), w.size), L('Rückgängig', 'Undo'), () => { Z.rezepte = vorher; sichern(); zeichne(); }); },
  'bilder-alle-weg': () => { const n = Z.rezepte.filter((r) => r.img).length; frage(L('Alle Bilder löschen?', 'Delete all pictures?'), fuelle(L('{0} Bilder werden entfernt. Die Rezepte mit ihrem Text bleiben.', '{0} pictures will be removed. The recipes with their text stay.'), n), L('Alle Bilder löschen', 'Delete all pictures'), () => { const vorher = Z.rezepte; Z.rezepte = Z.rezepte.map((r) => (r.img ? { ...r, img: '' } : r)); s.bilder.wahl.clear(); sichern(); zeichne(); melde(fuelle(L('−{0} Bilder', '−{0} pictures'), n), L('Rückgängig', 'Undo'), () => { Z.rezepte = vorher; sichern(); zeichne(); }); }); },
  'bild-dazu': (e) => { s.bildZiel = e.dataset.uid; fensterZu(); $('datei-bild').click(); },
  zuschnitt: () => zuschnittFenster(s.uid),
  rleiste: () => { s.rleiste = !s.rleiste; zeichne(); },
  rmenue: () => rezeptMenue(),
  original: () => { s.original = s.original === s.uid ? null : s.uid; zeichne(); },
  lese: (e) => { const c = e.dataset.s; if (c === 'orig') s.original = s.uid; else { s.original = null; s.lese = { uid: s.uid, s: c }; } zeichne(); },
  uebersetzen: () => uebersetzFenster(),
  uebersetze: (e) => uebersetzeEins(e.dataset.s),
  'alle-uebersetzen': () => alleUebFenster(),
  'alle-ueb-ziel': (e) => alleUebFenster(e.dataset.s),
  'alle-ueb-los': (e) => alleUebersetzen(e.dataset.s),
  sprache: () => sprachFenster(),
  'sprache-wahl': async (e) => { E.sprache = sprKennt(e.dataset.s) ? e.dataset.s : null; sichern(); fensterZu(); await spracheBereit(); zeichne(); },
  drucken: async () => { const r = rezept(s.uid); if (!r) return; fensterZu(); const c = alleKategorien(Z.rezepte, Z.kategorien).find((x) => x.id === katVonRezept(r)), n = s.portion[r.uid] || r.servings;
    if (r.kosten?.verlauf?.length && r.kosten.druck !== false) await kostenKern().catch(() => {});   /* Quanto costa?: im Druck zeigen (abwählbar im Rechner) */
    drucke(druckRezept(inEinheit(zeig(r)), { portionen: n, sprache: spr(), kategorieName: c ? katName(c) : '', kosten: r.kosten?.druck === false ? '' : kostenText(r, n) }), { sprache: spr() }).catch((f) => melde(f.message)); },
  qr: () => qrFenster(),
  'empf-ja': () => empfangUebernehmen(),
  'empf-ansehen': () => empfangAnsehen(),
  'empf-nein': async () => { const e = empfang; empfang = null; fensterZu(); if (e?.leer) await empfangLeerStart(); },
  'qr-kopieren': () => { navigator.clipboard?.writeText(s.teil || '').then(() => melde(L('Link kopiert', 'Link copied')), () => melde(L('Kopieren ging nicht', 'Copying failed'))); },
  'qr-teilen': () => textTeilenGeben(s.teil || '', s.teilTitel || ''),
  'qr-paket': () => paketQrFenster(),
  'pq-zeigen': () => pqZeigen(),
  einheiten: () => { const f = ['', 'us', 'metrisch']; E.einheiten = f[(f.indexOf(E.einheiten || '') + 1) % f.length]; sichern(); zeichne(); if (document.getElementById('rmenue')) rezeptMenue(); },
  naehrwerte: () => kiAmRezept('naehrwerte'),
  rechtschreibung: () => kiAmRezept('rechtschreibung'),
  'bild-blatt': () => bildBlatt(s.uid),
  // Tipp aufs Bild: mit Bild das Vollbild, ohne Bild gleich das Bild-Blatt. Am Monitor steht die Namenszeile UNTER dem Bild
  // (Klaus 23.11.: „der Winkel soll im Monitor stehen, nicht im Bild“); ein Tipp dort öffnet kein Bild.
  held: (e, ev) => { if (breit() && ev?.target?.closest?.('.verlauf')) return; if (rezept(s.uid)?.img) zuschnittFenster(s.uid); else bildBlatt(s.uid); },   /* R10: ein Tipp aufs Bild öffnet gleich „Bild anpassen“ im Vollbild */
  'bild-voll': () => { const r = zeig(rezept(s.uid)); if (!r?.img) return; fensterZu(); $('fensterort').innerHTML = vollbildHtml(r); vollAbgleich(); history.pushState({ ...(history.state || { ansicht: s.ansicht, uid: s.uid }), voll: true }, ''); },
  blatt: (e) => { blaettern(Number(e.dataset.d)); },
  'voll-zu': () => { if (document.querySelector('.vollbild')) { fensterZu(); if (history.state?.voll) history.back(); } },
  // Klaus 23.11.: ein Tipp aufs Bild öffnet das Vollbild, von dort geht es mit einem Tipp zum Bild-Blatt (Ausschnitt, ersetzen, KI-Bild).
  'voll-werk': () => { const uid = s.uid; if (history.state?.voll) { nachZurueck = () => bildBlatt(uid); history.back(); } else { fensterZu(); bildBlatt(uid); } },
  schluessel: (e) => schluesselFenster(e.dataset.anbieter || 'openai'),
  'schluessel-weg': async (e) => { const a = e.dataset.anbieter; await S.weg(a).catch(() => {}); SK[a] = ''; fensterZu(); zeichne(); melde(L('Schlüssel gelöscht', 'Key deleted')); },
  'schluessel-pruefen': async (e) => { const a = e.dataset.anbieter, st = $('schl-stand'), wert = $('schl-feld').value; const p = await W.mit(L('Schlüssel wird geprüft …', 'Checking the key …'), () => pruefeSchluessel(a, wert, { sprache: spr() })); if (st?.isConnected) { st.textContent = p.text; st.dataset.ok = String(p.ok); } },
  'web-holen': () => webHolen(),
  'web-einfuegen': () => { const w = s.web; if (!w) return; w.adresse = $('web-adresse')?.value ?? w.adresse; w.stand = 'einfuegen'; neuFenster('web'); $('web-text')?.focus(); },
  'web-eingefuegt': () => { const w = s.web; if (!w) return; w.adresse = $('web-adresse')?.value ?? w.adresse; w.text = $('web-text')?.value || ''; webAuswerten(w.text); },
  'web-ohne-ki': () => { const w = s.web, r = w && ohneKi(w.seitentext, webAdresse(w.adresse)); if (!r) { melde(L('Ohne KI ließ sich kein Rezept erkennen.', 'No recipe could be recognised without AI.')); return; } webInsFormular({ ...r, cat: '' }, r.sicher ? L('Ohne KI aufgeteilt. Bitte prüfen.', 'Split without AI. Please check.') : L('Ohne Überschriften aufgeteilt. Bitte genau prüfen.', 'Split without headings. Please check carefully.')); },
  'web-mit-ki': () => webMitKi(),
  'scan-kamera': () => { s.tellerWahl = false; $('datei-kamera').click(); },
  'scan-datei': () => { s.tellerWahl = false; $('datei-scan').click(); },
  'scan-teller': () => { s.tellerWahl = true; $('datei-kamera').click(); },
  merkmal: (e) => { const r0 = rezept(s.uid); if (!r0) return; Z.rezepte = Z.rezepte.map((x) => (x.uid === r0.uid ? { ...merkmalUmschalten(x, e.dataset.m), modified: new Date().toISOString() } : x)); sichern(); zeichne(); },
  'dp-wahl': (e) => { if (!dopp) return; dopp.wahl.set(e.dataset.neu, e.dataset.w); e.parentElement.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e))); },
  'dp-fertig': () => doppelAnwenden(),
  'form-doppel': (e) => { const f = document.querySelector('form[data-form="rezept"]'); if (!f || !s.form) return; if (e.dataset.w === 'eigen') s.form.doppelOk = true; formSpeichern(f, e.dataset.w); },
  stern: (e) => { const r0 = rezept(s.uid); if (!r0) return; const n = +e.dataset.n, alt = Math.round(Number(r0.rating?.stars) || 0); Z.rezepte = Z.rezepte.map((x) => (x.uid === r0.uid ? { ...x, rating: { ...(x.rating || {}), stars: n === alt ? 0 : n } } : x)); sichern(); zeichne(); },
  kontrast: () => { E.kontrast = !E.kontrast; farbeSetzen(document.documentElement, E.farbe, E.ton, { kontrast: E.kontrast }); sichern(); zeichne(); },
  'scan-anbieter': (e) => { E.scan = { ...E.scan, anbieter: e.dataset.w }; s.scanMehr = true; sichern(); neuFenster('scan'); },
  'scan-stufe': (e) => { E.scan = { ...E.scan, stufe: e.dataset.w }; s.scanMehr = true; sichern(); neuFenster('scan'); },
  'scan-neu': () => { s.scan = null; neuFenster('scan'); },
  'scan-raus': () => { if (!s.scan) return; s.scan.entschieden = 'raus'; neuFenster('scan'); },
  'scan-rein': async () => { const sc = s.scan; if (!sc) return; try { sc.v = await W.mit(L('Datei wird vorbereitet …', 'Preparing the file …'), () => vorbereiten(sc.dateien[0], { sprache: spr(), zudecken: false })); sc.entschieden = 'rein'; } catch (f) { melde(f.message); } neuFenster('scan'); },
  'fund-gross': () => { if (!s.scan) return; s.scan.gross = !s.scan.gross; neuFenster('scan'); },
  'scan-senden': () => scanSenden(),
  'scan-pruefen': async () => { const d = s.scan?.dateien[0]; if (!d) return; const p = await W.mit(L('Datei wird im Gerät geprüft …', 'Checking the file on this device …'), () => dateiPruefen(d.name, d));
    fenster(`<h2 class="imp-kopf"><button class="rund" data-a="neu-tab" data-t="scan" aria-label="${L('Zurück zum Scan', 'Back to the scan')}">${ic('links')}</button>${ic('schild')}<span>${L('Prüfung', 'Check')}</span></h2>${pruefHtml(p, spr())}`); },
  'ki-bild': (e) => { const uid = e.dataset.uid, r = rezept(uid); if (!SK.openai) { schluesselFenster('openai', uid); return; }
    frage(L('Bild von der KI erzeugen?', 'Create picture with AI?'), fuelle(L('Der Name, die ersten Zutaten und Schritte von „{0}“ gehen an OpenAI. Kosten: {1}.', 'The name, the first ingredients and steps of “{0}” go to OpenAI. Cost: {1}.'), r.name, kostenBild()) + (r.img ? ' ' + L('Das vorhandene Bild wird ersetzt.', 'The existing picture will be replaced.') : ''), L('Erzeugen', 'Create'), () => bildErzeugen(uid, false), false); },
  'gratis-bild': (e) => { const uid = e.dataset.uid, r = rezept(uid); if (!SK.pollinations) { schluesselFenster('pollinations', 'gratis:' + uid); return; }
    frage(L('Foto über Pollinations erzeugen?', 'Create photo via Pollinations?'), fuelle(L('Der Name „{0}“ geht mit deinem Schlüssel an den Dienst Pollinations. Ob es etwas kostet, regelt dein Konto dort.', 'The name “{0}” goes to the Pollinations service with your key. Whether it costs anything depends on your account there.'), r.name) + (r.img ? ' ' + L('Das vorhandene Bild wird ersetzt.', 'The existing picture will be replaced.') : ''), L('Erzeugen', 'Create'), () => bildErzeugen(uid, true), false); },
  tresor: () => tresorFenster(),
  'tresor-holen': (e) => frage(L('Diesen Stand zurückholen?', 'Restore this state?'), L('Das Buch wird durch diesen Stand ersetzt. Der jetzige Stand kommt vorher automatisch in den Tresor.', 'The book is replaced by this state. The current state goes into the vault automatically first.'), L('Zurückholen', 'Restore'), async () => { const sich = await tr.hol(e.dataset.id); if (!sich) { melde(L('Dieser Stand ist nicht mehr da.', 'This state is gone.')); return; } await ersetze(lies(JSON.stringify(sich)), L('Zurückgeholt: {0} Rezepte', 'Restored: {0} recipes')); }, false),
  'tresor-datei': async (e) => { const sich = await tr.hol(e.dataset.id); if (sich) { await dateiGeben(`${ausgabe.name}-tresor-${e.dataset.id.slice(2, 12)}.json`, JSON.stringify(sich), 'application/json', L('Als Datei gespeichert', 'Saved as a file')); } },
  'tresor-weg': async (e) => { await tr.loeschen(e.dataset.id); tresorFenster(); },
  'zs-lage': (e) => { const [x, y] = e.dataset.l.split(','); zs.x = +x; zs.y = +y; zsZeigen(); },
  'zs-null': () => { zs.x = 50; zs.y = 50; zs.z = 1; $('zs-zoom').value = 100; zsZeigen(); },
  'zs-ok': () => { const z = zs; if (!z) return; Z.rezepte = Z.rezepte.map((r) => (r.uid === z.uid ? { ...r, imgCrop: { ...(r.imgCrop || {}), x: Math.round(z.x), y: Math.round(z.y), scale: Math.round(z.z * 100) / 100 } } : r)); sichern(); A['bv-zu'](); zeichne(); },
  vollbild: () => { const an = !(vollAn() || s.nurDies);
    if (!breit() && !an && history.state?.nur) { s.nurDies = false; nurZurueck = true; history.back(); zeichne(); return; }   /* am Handy steht „nur das Rezept“ als eigener Schritt im Verlauf: der Knopf nimmt ihn mit weg, das folgende popstate zählt nicht */
    s.nurDies = an; if (an && !breit()) history.pushState({ ...(history.state || { ansicht: s.ansicht, uid: s.uid }), nur: true }, '');
    zeichne(); if (an && !breit()) scrollTo(0, 0); },   /* zeichne() gleicht das Vollbild ab; ohne Vollbild steht das Rezept trotzdem allein da */
  rail: () => { E.railZu = !E.railZu; sichern(); kopfZeichnen(); },
  schrift: () => fenster(`<h2>${L('Schriftgröße', 'Text size')} ${frag(L('Die Schrift ändert sich, während du schiebst. Sie gilt für die ganze App, auch beim Kochen.', 'The text changes while you slide. It applies to the whole app, also when cooking.'))}</h2>${schriftRegler(E.schrift, spr())}<div class="reihe" style="margin-top:14px"><button class="knopf" data-a="schrift-100">${L('Zurück auf 100 %', 'Back to 100 %')}</button><button class="knopf akz" data-a="fenster-zu">${L('Fertig', 'Done')}</button></div>`),
  'schrift-100': () => { E.schrift = schriftSetzen(document.documentElement, 100); $('schriftregler').value = 100; $('schriftzahl').textContent = '100 %'; schriftZeile(); sichern(); },
  ton: (e) => { E.ton = e.dataset.ton; farbeSetzen(document.documentElement, E.farbe, E.ton, { kontrast: !!E.kontrast }); sichern(); if (e.closest('.fenster')) farbFenster(); kopfZeichnen(); },
  portion: (e) => { const r = rezept(s.uid); const n = Math.min(99, Math.max(1, (s.portion[r.uid] || r.servings) + +e.dataset.d)); s.portion[r.uid] = n; zeichne(); },
  'bild-waehlen': () => { formLesen(document.querySelector('[data-form=rezept]')); $('datei-bild').click(); },
  'bild-weg': () => { formLesen(document.querySelector('[data-form=rezept]')); s.form.img = ''; zeichne(); },
  'sicherung-teilen': async () => { const d = new Date(); await dateiTeilenGeben(`${ausgabe.name}-${d.toISOString().slice(0, 10)}.json`, JSON.stringify(schreibe(Z)), 'application/json', L('Sicherung gespeichert', 'Backup saved')); },
  sichern: async () => { if (E.tresorOrdner && await toKlar(false)) return toSichern(); const d = new Date(); await dateiGeben(`${ausgabe.name}-${d.toISOString().slice(0, 10)}.json`, JSON.stringify(schreibe(Z)), 'application/json', L('Sicherung gespeichert', 'Backup saved')); },
  einlesen: async () => { fensterZu(); if (E.tresorOrdner && await toKlar(false)) return toListeFenster(); $('datei-sicherung').click(); },
  'einlesen-datei': () => { fensterZu(); $('datei-sicherung').click(); },
  'to-waehlen': () => toWaehlen(),
  'to-bestaetigen': async () => { if (await toKlar(false)) { melde(L('Zugriff auf den Tresor-Ordner bestätigt', 'Access to the vault folder confirmed')); tresorAutoPlanen(1500); } if (s.ansicht === 'werkstatt') zeichne(); },
  'to-rezepte': async () => { if (await toKlar()) toRezepteFenster(); },
  'to-rezepte-los': () => toRezepteLos(),
  'to-alle': () => { document.querySelectorAll('.to-wahl').forEach((x) => { x.checked = true; TR.wahl.add(x.value); }); $('to-anzahl').textContent = toAnzahl(); },
  'to-keine': () => { document.querySelectorAll('.to-wahl').forEach((x) => { x.checked = false; }); TR.wahl.clear(); $('to-anzahl').textContent = toAnzahl(); },
  'to-lesen': (e) => toLesen(e.dataset.art, e.dataset.name),
  'erste-tresor': () => toWiederherstellen(),
  'druck-auf': () => { s.druckAuf = !s.druckAuf; if (s.druckAuf) s.bibAuf = railQuer() ? false : s.bibAuf; if (s.druckAuf && E.railZu && breit() && !railQuer()) { E.railZu = false; sichern(true); } kopfZeichnen(); leisteZeichnen(); },
  'bib-auf': () => { s.bibAuf = !s.bibAuf; if (s.bibAuf) s.druckAuf = railQuer() ? false : s.druckAuf; if (s.bibAuf && E.railZu && breit() && !railQuer()) { E.railZu = false; sichern(true); } if (s.bibAuf) BIB.ui?.neu(); kopfZeichnen(); leisteZeichnen(); },   /* aufklappen liest den Ordner neu */
  'to-liste': () => { fensterZu(); toListeFenster(); },
  'datei-dazu': () => { const e = dateiEingang; fensterZu(); if (e) einfuegen(e); },
  'ein-bib': () => einBib(),
  'ein-dazu': () => { const w = einEingang; fensterZu(); if (w) einfuegen(w.e); },
  'ein-ersetzen': () => einErsetzen(),
  'datei-ersetzen': () => { const e = dateiEingang; fensterZu(); if (!e) return; if (!e.rezepte.length) { melde(L('Keine Rezepte in der Datei, nichts ersetzt', 'No recipes in the file, nothing replaced')); return; } ersetze(e, L('Ersetzt: {0} Rezepte', 'Replaced: {0} recipes')); },
  beispiel: () => beispielLaden(),
  pakete: () => paketeFenster(),
  'paket-laden': (e) => paketLaden(e.dataset.paket),
  'erste-paket': (e) => paketLaden(e.dataset.paket),
  'erste-behalten': () => A['beispiele-uebernehmen'](),
  'erste-einlesen': () => A.einlesen(),
  'erste-leer': () => { A['beispiele-weg'](); const t = jaTun; if (t) jaTun = () => { E.erste = 'fertig'; t(); }; },
  'erste-weg': () => { const vorher = E.erste; E.erste = 'weg'; sichern(); zeichne(); melde(L('Ausgeblendet · zurück unter Einstellungen', 'Hidden · bring back in Settings'), L('Rückgängig', 'Undo'), () => { E.erste = vorher; sichern(); zeichne(); }); },
  'erste-zeigen': () => { E.erste = 'zeigen'; sichern(); s.kat = 'alle'; s.frage = ''; geh('start'); },
  /* Klaus 26.11.: gefallen die Beispiele, werden sie zu eigenen Rezepten – die Marke „Beispiel“ fällt weg, „Eigene“ und die Sicherung zeigen sie wie alle anderen. */
  'beispiele-uebernehmen': () => { const n = Z.rezepte.filter((r) => r.beispiel).length; if (!n) return; frage(L('Beispiele übernehmen?', 'Keep the examples?'), fuelle(L('{0} Beispiel-Rezepte werden zu deinen eigenen. Danach lassen sie sich nicht mehr gesammelt als Beispiele entfernen.', '{0} example recipes become your own. Afterwards they can no longer be removed together as examples.'), n), L('Übernehmen', 'Keep'), () => { const vorher = Z.rezepte; Z.rezepte = Z.rezepte.map((r) => { if (!r.beispiel) return r; const { beispiel, ...rest } = r; return rest; }); sichern(); zeichne(); melde(fuelle(L('{0} Beispiele übernommen', '{0} examples kept'), n), L('Rückgängig', 'Undo'), () => { Z.rezepte = vorher; sichern(); zeichne(); });  }, false); },
  'beispiele-weg': () => { const n = Z.rezepte.filter((r) => r.beispiel).length; frage(L('Beispiele entfernen?', 'Remove examples?'), fuelle(L('{0} Beispiel-Rezepte werden entfernt. Deine eigenen Rezepte bleiben.', '{0} example recipes will be removed. Your own recipes stay.'), n), L('Entfernen', 'Remove'), () => { tresorAuto(); const vorher = standVorher(); Z.rezepte = Z.rezepte.filter((r) => !r.beispiel); verwaisteWeg(); sichern(); zeichne(); melde(fuelle(L('−{0} Beispiele', '−{0} examples'), n), L('Rückgängig', 'Undo'), () => { standZurueck(vorher); sichern(); zeichne(); }); }); },
  'alles-weg': () => { const n = Z.rezepte.filter(istInhalt).length; frage(L('Alle Rezepte löschen?', 'Delete all recipes?'), fuelle(L('{0} Rezepte werden gelöscht. Der jetzige Stand kommt vorher in den Tresor.', '{0} recipes will be deleted. The current state goes into the vault first.'), n), L('Alle löschen', 'Delete all'), () => { tresorAuto(); const vorher = Z; const liste = listeMit(); Z = { ...leererZustand(), kategorien: leereKategorien(), ...(liste ? { einkauf: liste } : {}) }; ergaenze(); E.zuletzt = null; sichern(); geh('start', {}, true); melde(L('Alle Rezepte gelöscht', 'All recipes deleted'), L('Rückgängig', 'Undo'), () => { Z = vorher; sichern(); zeichne(true); }); }); },
  farbe: () => farbFenster(),
  hinweise: () => { E.hinweiseAus = !E.hinweiseAus; sichern(); zeichne(); melde(E.hinweiseAus ? L('Hinweis-Blasen aus', 'Tooltips off') : L('Hinweis-Blasen an', 'Tooltips on')); },
  'farbe-wahl': (e) => { E.farbe = e.dataset.farbe; farbeSetzen(document.documentElement, E.farbe, E.ton, { kontrast: !!E.kontrast }); sichern(); fensterZu(); zeichne(); },
  ja: () => { const t = jaTun; jaTun = null; zuTun = null; fensterZu(); t?.(); },
  'fenster-zu': (e, ev) => { if (ev.target.closest('.fenster') && !ev.target.closest('[data-a="fenster-zu"]:not(.schleier)')) return; fensterZu(); },
  'toast-tun': () => { const t = toastTun; toastTun = null; $('toast').innerHTML = ''; t?.(); },
  'leiste-auf': () => { if (Date.now() - gezogen < 500) return; s.leisteAuf = true; leisteZeichnen(); },
  'leiste-zu': () => { s.leisteAuf = false; s.flPos = false; leisteZeichnen(); },
  /* Klaus 25.11.: am Handy ist der Griff schwer zu fassen – die Leiste lässt sich auch mit Pfeilen verschieben (ein Schritt je Tipp, Menü bleibt offen) */
  'fl-pos': () => { s.flPos = true; leisteZeichnen(); },
  'fl-schieb': (e) => { const r = e.dataset.r, l = { ...E.leiste }, k = (v) => Math.min(88, Math.max(12, v)), SCHRITT = 15;
    if (l.seite === 'u') { if (r === 'links') l.pos = k(l.pos - SCHRITT); else if (r === 'rechts') l.pos = k(l.pos + SCHRITT); else if (r === 'hoch') { l.seite = l.pos < 50 ? 'l' : 'r'; l.pos = 75; } }
    else { if (r === 'hoch') l.pos = k(l.pos - SCHRITT); else if (r === 'runter') { if (l.pos >= 85) { l.pos = l.seite === 'l' ? 15 : 85; l.seite = 'u'; } else l.pos = k(l.pos + SCHRITT); } else if (r === 'links') l.seite = 'l'; else if (r === 'rechts') l.seite = 'r'; }
    E.leiste = l; sichern(); leisteZeichnen(); },
  'nach-oben': () => { s.leisteAuf = false; leisteZeichnen(); scrollTo({ top: 0, behavior: 'smooth' }); },
};
/* Zusätze (neu/zusatz.mjs): KI-Richter der Suche, KI-Bilder für alle, Prüfung des Bildauftrags, alte Tresor-Stände, Wochenplan-Vorschlag, Buch, Handbuch. */
const ZU = zusatz({ L, spr, dateiGeben, dateiTeilenGeben, esc, ic, A, s, SK, W, Z: () => Z, setzeZ: (z) => { Z = z; }, E: () => E, fenster, fensterZu, beiZu: (f) => { zuTun = f; }, melde, sichern, zeichne, rezept, istInhalt, schluesselFenster, bildAusDatei, tresorAuto, sinnTreffer,
  zeichneStart: () => { if (s.ansicht === 'start' && $('start-rest')) $('start-rest').innerHTML = startRest(); }, katNamen: () => new Map(alleKategorien(Z.rezepte, Z.kategorien).map((c) => [c.id, katName(c)])), katVon: katVonRezept,
  tr: () => tr, ausgabe: () => ausgabe, planTage: () => woche(s.planTag).tage, einkaufZeilen: () => ekZiehen().then((m) => m.druckZeilen()) });
/* Drehende Punkte mit laufender Zeit an einem Feld, solange ein Modell lädt, erkennt oder sucht (Klaus 01.12.2026, wie Mein Mixarium:
   „damit jeder sieht, das Modell arbeitet“). anker: Feld eines Mikrofons ('#suchfeld') oder ein Selektor. Ohne Neuzeichnen: der Takt
   hängt die Anzeige nach einem zeichne() von selbst wieder an. */
const DENK = new Map(); let denkUhr = null;
function denkt(anker, text) {
  if (!anker) return;
  if (!text) DENK.delete(anker); else DENK.set(anker, { text, seit: (DENK.get(anker) || {}).seit || Date.now() });
  denkTakt(); if (DENK.size && !denkUhr) denkUhr = setInterval(denkTakt, 500); if (!DENK.size && denkUhr) { clearInterval(denkUhr); denkUhr = null; }
}
function denkTakt() {
  document.querySelectorAll('.denkt').forEach((el) => { if (!DENK.has(el.dataset.anker)) el.remove(); });
  for (const [anker, d] of DENK) {
    const m = document.querySelector(`.mik[data-feld="${anker}"]`), ort = m ? (m.closest('form,label') || m.parentElement) : document.querySelector(anker); if (!ort) continue;
    let el = [...document.querySelectorAll('.denkt')].find((x) => x.dataset.anker === anker);
    if (!el || el.previousElementSibling !== ort) { el?.remove(); el = document.createElement('div'); el.className = 'denkt'; el.dataset.anker = anker; el.setAttribute('role', 'status'); el.innerHTML = '<i class="punkte" aria-hidden="true"><b></b><b></b><b></b></i><span></span>'; ort.after(el); }
    el.lastChild.textContent = d.text + ' ' + Math.floor((Date.now() - d.seit) / 1000) + ' s';
  }
}
const SR = spracherkennung({ L, denkt, name: 'Mein Rezeptbuch', spr, esc, ic, A, E: () => E, sichern, zeichne, melde, frageP, frag, W, art: 'kueche' });   /* Einstellungen › Spracherkennung (Klaus 30.11.2026) */
/* Rezepte gruppiert wie in der alten App (Schritt 1 des KI-Kreativbuchs, Lieblingsrezept des Food-Zines): je Kategorie die Rezepte ohne
   Ordner, dann je Ordner seine Rezepte, der Rest unter „Sonstiges“. Jede Gruppe trägt Zeichen und Namen. */
function rezeptGruppen() {
  const alle = Z.rezepte.filter(istInhalt).sort((a, b) => zeig(a).name.localeCompare(zeig(b).name, spr())), gruppen = [], drin = new Set();
  for (const c of alleKategorien(Z.rezepte, Z.kategorien)) { const rs = alle.filter((r) => !ordnerVonRezept(r, Z.ordner) && katVonRezept(r) === c.id); if (rs.length) { gruppen.push({ titel: [katSymbol(c), katName(c)].filter(Boolean).join(' '), rezepte: rs }); rs.forEach((r) => drin.add(r.uid)); } }
  for (const o of Z.ordner) { const rs = alle.filter((r) => String(ordnerVonRezept(r, Z.ordner) || '') === String(o.id)); if (rs.length) { gruppen.push({ titel: '📁 ' + ordTitel(o), rezepte: rs }); rs.forEach((r) => drin.add(r.uid)); } }
  const rest = alle.filter((r) => !drin.has(r.uid)); if (rest.length) gruppen.push({ titel: '📝 ' + L('Sonstiges', 'Other'), rezepte: rest });
  return gruppen;
}
const katSymbol = (c) => Z.kategorien.namen?.[c.id]?.emoji || c.emoji || c.emojiAlt || '';
/** Kategorie eines Rezepts für den Food-Zine-Auftrag: Kennung, Name und Zeichen, wie die App sie zeigt. */
const katInfo = (r) => { const c = alleKategorien(Z.rezepte, Z.kategorien).find((x) => x.id === katVonRezept(r)); return c ? { id: c.id, name: c.art === 'ohne' ? '' : katName(c), symbol: katSymbol(c) } : null; };
/* Food-Zine (neu/zine.mjs): der Poster-Auftrag der alten App als eigene Ansicht, die Sammlung „Meine Food-Zine-Bilder“, Beispiel-Sätze. */
const ZI = zine({ L, spr, dateiGeben, dateiTeilenGeben, esc, ic, A, s, W, Z: () => Z, setzeZ: (z) => { Z = z; }, fenster, fensterZu, melde, sichern, zeichne, rezept, zeig, geh, lager: () => lager, istInhalt,
  gruppen: rezeptGruppen, katInfo, bildAusDatei, frag, katalog: () => katalog, ausgabe: () => ausgabe, tresorAuto });
/* Notizbuch (neu/notizbuch.mjs): unterwegs Foto oder Notiz festhalten; später lesen, vorschlagen, planen, in den Kalender. Knopf im Kopf. */
const NB = notizbuch({ L, spr, dateiGeben, dateiTeilenGeben, esc, ic, A, s, W, SK, Z: () => Z, setzeZ: (z) => { Z = z; }, E: () => E, fenster, fensterZu, melde, sichern, zeichne, kopfZeichnen: () => { kopfZeichnen(); leisteZeichnen(); }, rezept, istInhalt, geh,
  geb, mik, bildAusDatei, schluesselFenster, befehlFrage, scanGewaehlt, scanKats, formAus, titel: () => ausgabe?.titel || '', diktatAus });
/* Kreativbuch (neu/kreativbuch.mjs): aus den Rezepten ein gestaltetes Buch, Texte von Claude im gewählten Stil; Einstellungen → Buch. */
const KB = kreativbuch({ L, spr, dateiGeben, dateiTeilenGeben, esc, ic, A, W, SK, Z: () => Z, setzeZ: (z) => { Z = z; }, E: () => E, lager: () => lager, fenster, fensterZu, beiZu: (f) => { zuTun = f; }, melde, sichern, zeichne, zeig, istInhalt, schluesselFenster,
  katNamen: () => new Map(alleKategorien(Z.rezepte, Z.kategorien).map((c) => [c.id, katName(c)])), katVon: katVonRezept, gruppen: rezeptGruppen, wahl: ZU.wahl, stellenHtml: ZU.stellenHtml, ausgabe: () => ausgabe });
/* Klaus 25.11.: die Erklärung hinter „?“ war nur teilweise zu lesen – sie hing rechtsbündig am Knopf und das Fenster schnitt sie
   ab. Jetzt steht sie als eigene Blase am Seitenkörper (#frag-blase), ganz im Bild, unter oder über dem „?“; nur eine ist offen. */
function fragLegen(d) {
  document.getElementById('frag-blase')?.remove(); const p = d.querySelector('p'), k = d.querySelector('summary'); if (!p || !k) return;
  const r = k.getBoundingClientRect(), b = Math.min(300, innerWidth - 16), x = document.createElement('div');
  x.id = 'frag-blase'; x.className = 'frag-blase'; x.setAttribute('role', 'note'); x.innerHTML = p.innerHTML; x.style.width = b + 'px'; x.style.maxHeight = Math.round(innerHeight * 0.6) + 'px'; document.body.appendChild(x);
  const h = x.getBoundingClientRect().height;
  x.style.left = Math.round(Math.max(8, Math.min(r.right - b, innerWidth - b - 8))) + 'px';
  x.style.top = Math.round(r.bottom + 6 + h > innerHeight - 8 ? Math.max(8, r.top - 6 - h) : r.bottom + 6) + 'px';
}
const fragZu = () => { document.getElementById('frag-blase')?.remove(); document.querySelectorAll('details.frag[open]').forEach((x) => { x.open = false; }); };
document.addEventListener('toggle', (ev) => { const d = ev.target; if (!d.classList?.contains('frag')) return; if (d.open) { document.querySelectorAll('details.frag[open]').forEach((x) => { if (x !== d) x.open = false; }); fragLegen(d); } else if (!document.querySelector('details.frag[open]')) document.getElementById('frag-blase')?.remove(); }, true);
document.addEventListener('pointerdown', (ev) => { if (document.getElementById('frag-blase') && !ev.target.closest?.('.frag, #frag-blase')) fragZu(); }, true);
addEventListener('resize', fragZu); document.addEventListener('scroll', (ev) => { if (ev.target.closest?.('#frag-blase')) return; const d = document.querySelector('details.frag[open]'); if (!d) return; const r = d.querySelector('summary').getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) fragZu(); else fragLegen(d); }, true);   /* die Blase wandert mit dem „?“ */
document.addEventListener('click', (ev) => {
  if (Date.now() - railGezogen < 400 && ev.target.closest?.('#kopf')) return;   /* der Zug an der Seitenleiste ist kein Tipp */
  const e = ev.target.closest('[data-a]');
  if (s.leisteAuf && !ev.target.closest('#leiste') && Date.now() - flFangTipp > 400) { s.leisteAuf = false; s.flPos = false; leisteZeichnen(); }   /* der Klick nach einem Tipp in der Fangzone schließt nicht gleich wieder */
  if (e && A[e.dataset.a]) A[e.dataset.a](e, ev);
  if (e && s.leisteAuf && e.closest('.fl-werk')) { s.leisteAuf = false; leisteZeichnen(); }   /* ein Werkzeug aus der Leiste gewählt: Leiste zu */
});
document.addEventListener('submit', (ev) => { ev.preventDefault(); const f = ev.target.dataset.form;
  if (f === 'rezept') formSpeichern(ev.target);
  else if (f === 'abschnitt') abschnittSpeichern(ev.target);
  else if (f === 'web-holen') webHolen();
  else if (f === 'recht') { const r = rezept(s.uid), wahl = new FormData(ev.target).getAll('n').map(Number), e = s.recht; if (!r || !e) return; rezeptSetzen(rechtschreibungAnwenden(r, e.aenderungen.filter((_, i) => wahl.includes(i)))); s.recht = null; fensterZu(); zeichne(); melde(fuelle(L('{0} übernommen', '{0} applied'), wahl.length)); }
  else if (f === 'schluessel') { const a = ev.target.dataset.anbieter, k = $('schl-feld').value.trim(), danach = ev.target.dataset.danach;
    (k ? S.setz(a, k) : S.weg(a)).then(() => { SK[a] = k; fensterZu(); zeichne(); melde(!k ? L('Schlüssel gelöscht', 'Key deleted') : formPasst(a, k) ? L('Schlüssel gespeichert', 'Key saved') : L('Gespeichert. Der Schlüssel sieht ungewohnt aus, bitte prüfen.', 'Saved. The key looks unusual, please check it.')); if (k && danach === 'scan') neuFenster('scan'); else if (k && danach === 'web') neuFenster('web'); else if (k && danach === 'rmenue') rezeptMenue(); else if (k && danach === 'alle-ueb') alleUebFenster(); else if (k && A[danach]) A[danach]({ dataset: {} }); else if (k && danach.startsWith('gratis:')) A['gratis-bild']({ dataset: { uid: danach.slice(7) } }); else if (k && danach) A['ki-bild']({ dataset: { uid: danach } }); }).catch(() => melde(L('Der Schlüssel ließ sich nicht speichern.', 'The key could not be saved.'))); }
  else if (f === 'tresor') { const n = String(new FormData(ev.target).get('name') || '').trim(); tr.ablegen(schreibe(Z), 'benannt', n).then(() => { tresorFenster(); melde(L('Stand im Tresor gesichert', 'State saved in the vault')); }).catch(() => melde(L('Der Tresor ließ sich nicht beschreiben.', 'The vault could not be written.'))); }
  else if (f === 'plan-port') { const n = +new FormData(ev.target).get('n'); const r = rezept(ev.target.dataset.uid); if (!r || !(n > 0)) return; Z.planPortionen = portionenSetzen(Z.planPortionen, ev.target.dataset.tag, r.uid, n === r.servings ? 0 : n); sichern(); fensterZu(); zeichne(); }
  else if (f === 'baum-suche') { $('baumfeld')?.blur(); }
  else if (f === 'baum-ordner-neu') { const n = String(new FormData(ev.target).get('n') || '').trim(); if (!n) return; const a = ordNeu(n); s.baum.auf.add(bzKey('ord', a.id)); (s.baum.teilAuf || (s.baum.teilAuf = new Set())).add('ord');   /* sein Ast ist offen */ sichern(); fensterZu(); zeichne(); melde(a.neu ? fuelle(L('Event-Ordner „{0}“ angelegt – zieh Rezepte hinein', 'Event folder “{0}” created – drag recipes into it'), n) : fuelle(L('Den Event-Ordner „{0}“ gibt es schon', 'The event folder “{0}” already exists'), n)); }
  else if (f === 'ordner-neu-zu') { const n = String(new FormData(ev.target).get('n') || '').trim(), uid = ev.target.dataset.uid; if (!n || !uid) return; const a = ordNeu(n); A['ordner-setzen']({ dataset: { uid, oid: a.id } }); }
  else if (f === 'ein-kat-neu') { const n = String(new FormData(ev.target).get('n') || '').trim(), uid = ev.target.dataset.uid; if (!n || !uid) return; const a = katAnlegen(Z.kategorien, n); Z.kategorien = a.kat; einKat(uid, a.id); document.querySelector('#ein-kat [aria-pressed=true]')?.scrollIntoView({ block: 'center' }); }
  else if (f === 'ein-ord-neu') { const n = String(new FormData(ev.target).get('n') || '').trim(), uid = ev.target.dataset.uid; if (!n || !uid) return; const a = ordNeu(n); einOrd(uid, a.id); document.querySelector('#ein-ord [aria-pressed=true]')?.scrollIntoView({ block: 'center' }); }
  else if (f === 'kat-umbenennen') { const n = String(new FormData(ev.target).get('n') || '').trim(), id = ev.target.dataset.kid; if (!n) return; katNameSetzen(id, n); sichern(); fensterZu(); zeichne(); melde(L('Kategorie umbenannt', 'Category renamed')); }
  else if (f === 'kat-alle-neu') { const n = String(new FormData(ev.target).get('n') || '').trim(), id = ev.target.dataset.kid; if (!n) return; const a = katAnlegen(Z.kategorien, n); Z.kategorien = a.kat; A['kat-alle-ziel']({ dataset: { kid: id, ziel: a.id } }); }
  else if (f === 'kat-neu-zu') { const n = String(new FormData(ev.target).get('n') || '').trim(), uid = document.querySelector('[data-a="kat-setzen"]')?.dataset.uid; if (!n || !uid) return; const a = katAnlegen(Z.kategorien, n); Z.kategorien = a.kat; A['kat-setzen']({ dataset: { uid, ziel: a.id } }); }

});
const scrollStand = () => { const sc = document.scrollingElement || document.documentElement; return sc.scrollTop; };
/* Warengruppe verschieben: lange drücken (350 ms) oder mit der Maus ziehen; die Reihenfolge gilt für den Laden, in dem die Gruppe steht */
let gz = null;
const gzAn = () => { if (!gz || gz.weit) return; gz.weit = true; gz.gr.classList.add('zieht'); const lauf = () => { if (!gz?.weit) return; if (EKZ.m?.randScroll(gz.x, gz.cy, gz.gr)) gzZiel(); gz.raf = requestAnimationFrame(lauf); }; gz.raf = requestAnimationFrame(lauf); };
const gzRahmenTop = () => { let t = 0; for (let e = gz.gr.parentElement; e && e !== document.body; e = e.parentElement) t += e.scrollTop || 0; return t + scrollStand(); };
function gzZiel() {
  gz.gr.style.transform = `translate(${gz.art === 'ek' ? gz.x - gz.x0 : 0}px,${gz.cy - gz.y + gzRahmenTop() - gz.s0}px)`; document.querySelectorAll('.ek-laden.ek-ziel-in').forEach((l) => l.classList.remove('ek-ziel-in'));
  const andere = [...(gz.art === 'ek' ? gz.gr.closest('.ek-laden').querySelectorAll('.ek-gruppe') : document.querySelectorAll('.kat-zeile'))].filter((g) => g !== gz.gr); andere.forEach((g) => g.classList.remove('ziel-vor', 'ziel-nach')); let ziel = null, vor = true;
  if (gz.art === 'ek') { const l = [...document.querySelectorAll('.ek-laden')].find((x) => { const r = x.getBoundingClientRect(); return gz.x >= r.left && gz.x <= r.right && gz.cy >= r.top && gz.cy <= r.bottom; }); if (l && l !== gz.gr.closest('.ek-laden')) { l.classList.add('ek-ziel-in'); gz.ziel = { laden: l.dataset.l }; return; } }   /* über einem anderen Laden: die ganze Abteilung zieht dorthin um */
  for (const g of andere) { const r = g.getBoundingClientRect(); ziel = g; if (gz.cy < r.top + r.height / 2) { vor = true; break; } vor = false; }
  if (ziel) { ziel.classList.add(vor ? 'ziel-vor' : 'ziel-nach'); gz.ziel = { id: ziel.dataset.g || ziel.dataset.kid || ziel.dataset.oid, vor, nach: ziel.nextElementSibling === gz.gr ? ziel.nextElementSibling?.nextElementSibling : ziel.nextElementSibling }; }
}
document.addEventListener('pointerdown', (ev) => { const h = ev.target.closest?.('.ek-gruppe h3, .kat-zeile .griff'); if (!h || ev.target.closest('.mik')) return;   /* das Mikrofon der Abteilung ist kein Griff: mit der Maus hielte das Verschieben sonst den Klick fest */ ekZiehen(); const gr = h.closest('.ek-gruppe, .kat-zeile'); gz = { gr, art: gr.classList.contains('ord-zeile') ? 'ord' : gr.classList.contains('kat-zeile') ? 'kat' : 'ek', y: ev.clientY, cy: ev.clientY, x: ev.clientX, x0: ev.clientX, weit: false, ziel: null, uhr: setTimeout(gzAn, 350) }; gz.s0 = gzRahmenTop(); try { h.setPointerCapture(ev.pointerId); } catch { /* ohne */ } });
document.addEventListener('pointermove', (ev) => { if (!gz) return; gz.cy = ev.clientY; gz.x = ev.clientX; if (!gz.weit && Math.max(Math.abs(ev.clientY - gz.y), gz.art === 'ek' ? Math.abs(ev.clientX - gz.x0) : 0) < 8) return; gzAn(); gzZiel(); });
const gzLos = () => { if (!gz) return; const g = gz; gz = null; clearTimeout(g.uhr); cancelAnimationFrame(g.raf); if (!g.weit) return;
  if (g.ziel?.laden) { EKZ.m.abtUmziehen(g.gr.closest('.ek-laden').dataset.l, g.gr.dataset.g, g.ziel.laden); return; }
  if (g.ziel) { const vorId = g.ziel.vor ? g.ziel.id : (g.ziel.nach?.dataset.g || g.ziel.nach?.dataset.kid || g.ziel.nach?.dataset.oid || null);
    if (g.art === 'ord') Z.ordner = ordUmsortieren(Z.ordner, g.gr.dataset.oid, vorId);
    else if (g.art === 'kat') Z.kategorien = katUmsortieren(Z.rezepte, Z.kategorien, g.gr.dataset.kid, vorId);
    else { const l = g.gr.closest('.ek-laden')?.dataset.l || ladenListe(Z.einkauf)[0]; Z.einkauf = { ...Z.einkauf, laeden: { ...Z.einkauf.laeden, [l]: gruppeVerschieben(Z.einkauf.laeden[l], g.gr.dataset.g, vorId, EKZ.m?.abteilungen()) } }; }
    sichern(); }
  zeichne(); };
document.addEventListener('pointerup', gzLos); document.addEventListener('pointercancel', gzLos);
document.addEventListener('change', (ev) => { if (ev.target.classList?.contains('to-wahl')) { if (ev.target.checked) TR.wahl.add(ev.target.value); else TR.wahl.delete(ev.target.value); const a = $('to-anzahl'); if (a) a.textContent = toAnzahl(); return; } if (ev.target.classList?.contains('pq-wahl')) { if (ev.target.checked) PQ.wahl.add(ev.target.value); else PQ.wahl.delete(ev.target.value); pqPruefen(); return; } const evf = ev.target.closest?.('.ev-datum, .ev-gaeste'); if (evf) { evFeld(evf); return; } const o = ev.target.closest?.('.ord-name'); if (o) { Z.ordner = ordUmbenennen(Z.ordner, o.dataset.oid, o.value); sichern(); return; } const f = ev.target.closest?.('.kat-name'); if (!f) return; katNameSetzen(f.dataset.kid, f.value);
  sichern(); });
document.addEventListener('input', (ev) => { if (ev.target.id === 'schriftregler') { E.schrift = schriftSetzen(document.documentElement, ev.target.value); $('schriftzahl').textContent = E.schrift + ' %'; schriftZeile(); sichern(); return; } if (ev.target.id === 'zs-zoom' && zs) { zs.z = +ev.target.value / 100; zsZeigen(); } });
document.addEventListener('input', (ev) => {
  if (ev.target.id === 'baumfeld') { s.baum.q = ev.target.value; $('baum-rest').innerHTML = baumRest(); $('baum-x').hidden = !s.baum.q; return; }
  if (ev.target.id !== 'suchfeld') return;
  s.frage = ev.target.value; $('start-rest').innerHTML = startRest(); $('suche-x').hidden = !s.frage; semPlanen();   // das Feld selbst bleibt stehen (Tastatur, Diktat)
});
document.addEventListener('keydown', (ev) => {
  if (s.ansicht !== 'kochen' || $('fensterort').innerHTML) return;
  if (ev.key === 'ArrowRight') A['k-schritt']({ dataset: { d: 1 } }); else if (ev.key === 'ArrowLeft') A['k-schritt']({ dataset: { d: -1 } }); else if (ev.key === 'Escape') A.zurueck();
});
let wischX = null;
document.addEventListener('touchstart', (ev) => { wischX = ev.target.closest?.('.koch') && !ev.target.closest('button') ? ev.touches[0].clientX : null; }, { passive: true });
document.addEventListener('touchend', (ev) => { if (wischX == null) return; const d = ev.changedTouches[0].clientX - wischX; wischX = null; if (Math.abs(d) > 60) A['k-schritt']({ dataset: { d: d < 0 ? 1 : -1 } }); }, { passive: true });
matchMedia('(min-width:1000px)').addEventListener('change', () => zeichne());
document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && s.ansicht !== 'kochen') { if (document.querySelector('.vollbild')) A['voll-zu'](); else if (s.nurDies && !breit() && !$('fensterort').innerHTML) A.vollbild(); else if (document.querySelector('.bildvoll')) A['bv-zu'](); else if ($('fensterort').innerHTML) fensterZu(); else if (s.leisteAuf) { s.leisteAuf = false; leisteZeichnen(); } } });
$('datei-sicherung').addEventListener('change', async (ev) => { const d = ev.target.files[0]; ev.target.value = ''; if (!d) return; try { dateiFrage(lies(await W.mit(L('Datei wird eingelesen …', 'Reading the file …'), () => d.text())), '', d.name); } catch (f) { melde(fehlerText(f, L('Die Datei konnte nicht gelesen werden.', 'The file could not be read.'))); } });
$('datei-bild').addEventListener('change', async (ev) => { const d = ev.target.files[0]; ev.target.value = ''; if (!d) return; if (s.bildZiel) { const uid = s.bildZiel; s.bildZiel = null; try { const img = await W.mit(L('Foto wird aufbereitet …', 'Preparing the photo …'), () => bildAusDatei(d)); Z.rezepte = Z.rezepte.map((r) => (r.uid === uid ? { ...r, img, imgCrop: { x: 50, y: 50, scale: 1 } } : r)); sichern(); zeichne(); melde(L('Bild eingefügt', 'Picture added'), L('Gerade ziehen', 'Straighten'), () => A['blatt-gerade']({ dataset: { uid } })); } catch { melde(L('Das Bild konnte nicht gelesen werden.', 'The picture could not be read.')); } return; }
  if (!s.form) return; try { s.form.img = await W.mit(L('Foto wird aufbereitet …', 'Preparing the photo …'), () => bildAusDatei(d)); zeichne(); } catch { melde(L('Das Bild konnte nicht gelesen werden.', 'The picture could not be read.')); } });
for (const id of ['datei-scan', 'datei-kamera']) $(id).addEventListener('change', (ev) => { const d = [...ev.target.files]; ev.target.value = ''; if (d.length) scanGewaehlt(d); });
let altY = 0; addEventListener('scroll', () => { if (breit()) return; const y = scrollY; $('kopf').classList.toggle('weg', y > altY + 4 && y > 80 ? true : y < altY - 4 || y < 40 ? false : $('kopf').classList.contains('weg')); altY = y; }, { passive: true });



/* ---------- Start ---------- */
/* Was die alte App im Gerät hat: Rezepte (localStorage, sonst die Kopie in ihrer Datenbank) und Bilder (nur in der Datenbank). Nur lesen. */
async function altesLesen() {
  const e = ausgabe.speicher.endung, ab = await alteBilder(ausgabe.speicher.indexedDb, e).catch(() => ({ bilder: {}, rezepteText: '' }));
  let alt = null; try { const leer = localStorage.getItem('mrz' + e) == null; alt = ausAltemSpeicher(leer && ab.rezepteText ? { getItem: (k) => (k === 'mrz' + e ? ab.rezepteText : localStorage.getItem(k)) } : localStorage, e); } catch { /* kein Zugriff */ }
  return { alt, bilder: ab.bilder };
}
/* Einmal: wer vor Fassung 0.14.2 übernommen hat, bekam die Rezepte ohne Bilder. Nachgetragen wird nur, wo Nummer und Name (oder Kennung) noch zum alten Rezept passen. */
async function altBilderNachtragen() {
  if (E.altBilder) return; const { alt, bilder } = await altesLesen(); if (!alt || !alt.rezepte.length) return;
  const von = new Map(alt.rezepte.map((r) => [String(r.id), r])), e = bilderAnhaengen(Z.rezepte, bilder, (r) => { const a = von.get(String(r.id)); return !!a && (a.uid === r.uid || a.name === r.name); });
  E.altBilder = true; if (e.dazu) { Z.rezepte = e.rezepte; zeichne(); setTimeout(() => melde(e.dazu === 1 ? L('+1 Bild übernommen', '+1 picture taken over') : fuelle(L('+{0} Bilder übernommen', '+{0} pictures taken over'), e.dazu)), 600); } sichern();
}
/* index.html holt die Ausgabe der Web-Fassung schon vor den Modulen (window.__ausgabe, fest „rezeptbuch“). Im Paket nutzen alle Ausgaben
   diese eine Seite, und das Bauwerkzeug ersetzt nur den Abruf unten (die „Weiche“). Der Vorab-Abruf zählt deshalb nur, wenn die Weiche
   noch auf „rezeptbuch“ steht – sonst hätte sich eine Muttis-App als Mein Rezeptbuch ausgegeben (gefunden von der Paket-Probe, 26.11.). */
const ausgabeAbruf = () => fetch('../ausgaben/rezeptbuch/ausgabe.json');
const ausgabeVorab = () => (String(ausgabeAbruf).includes('/rezeptbuch/') ? window.__ausgabe : null);
async function start() {
  const andere = document.documentElement.dataset.ausgabe || '';   /* eine Einstiegsseite kann eine andere Ausgabe nennen (neu/muttis.html) */
  ausgabe = await (await (/^[a-z-]+$/.test(andere) ? fetch('../ausgaben/' + andere + '/ausgabe.json') : (ausgabeVorab() || ausgabeAbruf()))).json();   /* index.html stößt den Abruf schon vor den Modulen an */
  lager = speicher('KuechenKern-' + ausgabe.name); tr = tresor(lager);
  { const e = ausgabe.speicher.endung; S = schluesselLager(lager, { altNamen: { anthropic: ['claudeKey' + e], openai: ['openaiImgKey' + e, 'openaiKey' + e], mistral: ['mistralKey' + e] } }); await schlLaden(); }
  SR.stand().then(() => { if (s.ansicht === 'werkstatt') zeichne(); }).catch(() => {});   /* welche Stufen liegen schon im Speicher */
  const weiter = weiterNachStart({ schluessel: WEITER_SCHLUESSEL });   /* die App ging bei der Mikrofon-Erlaubnis zu: dort weitermachen */
  if (weiter) { SR.weiter(weiter); if (weiter.wo === 'testfeld') { s.ansicht = 'werkstatt'; s.werkAuf.add('spracherkennung'); } setTimeout(() => melde(L('Das Mikrofon ist erlaubt. Bitte noch einmal tippen.', 'The microphone is allowed. Please tap again.')), 600); }
  const suche = new URLSearchParams(location.search);
  const teilAdresse = /^#(?:share|paket)=/.test(location.hash) ? location.href : (['url', 'text', 'title'].map((k) => teilLinkIn(suche.get(k))).find(Boolean) || await appStartLink());   /* QR-Code, „Teilen“ an die App, Start der APK über ihr Schema */
  const regalLink = /^#buecher=/.test(location.hash) ? location.href : '';   /* Einladung in eine gemeinsame Bibliothek */
  let leerFuerTeil = false;
  const da = await lager.lies().catch(() => null);
  try { localStorage.setItem('rb-neu-da', '1'); } catch { /* ohne localStorage holt index.html die Startrezepte eben jedes Mal vorab */ }
  Object.assign(ABG.siegel, da?.siegel || {});
  if (da?.zustand) { Z = { ...leererZustand(), ...da.zustand, rezepte: (da.zustand.rezepte || []).map(normalisiere) }; E = { ...E, ...(da.einstellungen || {}) }; altBilderNachtragen().catch(() => {}); }
  else {
    E.farbe = FARBEN[ausgabe.farbe] ? ausgabe.farbe : 'braun';
    const ab = await altesLesen(), alt = ab.alt;
    if (alt && alt.rezepte.length) { Z = { rezepte: bilderAnhaengen(alt.rezepte, ab.bilder).rezepte, menu: alt.menu, ordner: alt.ordner, kategorien: alt.kategorien }; E.altBilder = true;   /* die Bilder liegen in der Datenbank der alten App, nicht im localStorage */ if (sprKennt(alt.sprache)) E.sprache = alt.sprache; /* dort eigens gewählt */ await lager.schreibe({ fassung: 1, zustand: Z, einstellungen: E }); setTimeout(() => melde(fuelle(L('{0} Rezepte übernommen', '{0} recipes taken over'), alt.rezepte.length)), 300); }
    else if (teilAdresse && !suche.has('leer')) leerFuerTeil = true;   /* Klaus 07.12.2026: kommt die App mit einem geteilten Rezept, beginnt sie nur mit diesem (ohne Startrezepte) */
    else if (!suche.has('leer')) await startRezepte();   /* …/neu/?leer beginnt ohne Startrezepte (für Proben und für alle, die leer anfangen wollen) */
  }
  if (ergaenze() && da?.zustand) sichern();   /* alte Waisen im Wochenplan: aufgeräumt wird beim Start, gespeichert gleich mit */
  E.scan = { anbieter: 'anthropic', stufe: 'schnell', ...(E.scan || {}) };
  if (!sprKennt(E.sprache)) E.sprache = null;   /* leer heißt „wie das Gerät“ */
  if (E.ton !== 'hell' && E.ton !== 'dunkel') E.ton = matchMedia('(prefers-color-scheme: dark)').matches ? 'dunkel' : 'hell';   /* „wie das Gerät“ gibt es als Wahl nicht mehr (Klaus 23.11.): beim ersten Start gilt einmal das Gerät, danach Sonne oder Mond */
  farbeSetzen(document.documentElement, E.farbe, E.ton, { kontrast: !!E.kontrast }); E.schrift = schriftSetzen(document.documentElement, E.schrift);
  hinweiseEinrichten(document, { aus: () => !!E.hinweiseAus });   // Hinweis-Blasen wie in der alten App (Kern), ausschaltbar
  await spracheBereit();   /* vor dem ersten Zeichnen: die Tabelle der Sprache, wenn es eine gibt; fehlt sie, geht es gleich weiter */
  const geteilteAdresse = teilAdresse ? '' : webAdresse(suche.get('url') || '') || webAdresse(suche.get('text') || '');   /* über „Teilen“ an die installierte App geschickt; ein Teil-Link ist keine Webseite */
  history.replaceState({ ansicht: 'start' }, '', location.pathname);
  zeichne(true);
  if (uhrAktiv() || schrittLaeuft()) uhrLaden().catch(() => {});   /* Kochuhr oder Schritt-Wecker läuft schon: sie zählt aus dem gemerkten Startzeitpunkt weiter und schwebt */
  /* Aus dem Portemonnaie der Privaten Akte auf demselben Handy („Auf diesem Handy verbinden“): nur das Fenster geht auf, übergeben wird nach einem Tipp hier. */
  if (globalThis.Capacitor?.isNativePlatform?.()) try { globalThis.Capacitor.Plugins?.Portemonnaie?.addListener?.('bitte', () => A['abg-auf']()); } catch { /* ohne Portemonnaie-Teil */ }
  if (E.abgleich) (globalThis.requestIdleCallback || ((f) => setTimeout(f, 300)))(() => abgUi().then((u) => u.start()).catch(() => {}), { timeout: 4000 });
  if (E.regal) (globalThis.requestIdleCallback || ((f) => setTimeout(f, 300)))(() => rgUi().then((u) => u.aktualisieren(false, true)).catch(() => {}), { timeout: 5000 });
  if (regalLink) rgUi().then((u) => u.link(regalLink)).catch(() => {});
  if (geteilteAdresse) { s.web = { adresse: geteilteAdresse, text: '', stand: '', seitentext: '' }; neuFenster('web'); }
  if (teilAdresse) await empfangen(teilAdresse, { leer: leerFuerTeil, keineApp: suche.has('keine-app') });
  appLinksHoeren();
  /* Klaus 07.12.: eine Sicherung aus WhatsApp, Mail oder dem Dateimanager mit „Öffnen mit“ an die APK → dieselbe Frage wie „Sicherung einlesen“. */
  dateiEingangHoeren((e) => {
    /* Quanto costa? (Klaus 07.12.2026): ein Bon vom Scanner über „Teilen“/„Öffnen mit“ – PDF oder Text, keine Sicherung */
    const text = typeof e.text === 'string' ? e.text : '', link = text && teilLinkIn(text);
    if (link && !empfangGesehen.has(link)) { empfangen(link); return; }
    if (e.bytes || (text && !/^\s*[{[]/.test(text) && (/\.txt$/i.test(e.name || '') || /^text\/plain/.test(e.typ || '')))) { kostenUi().then((k) => k.bonEingang(e)).catch((f) => melde(fehlerText(f, L('Der Bon konnte nicht gelesen werden.', 'The receipt could not be read.')))); return; }
    try { dateiFrage(lies(text), '', e.name || ''); } catch (f) { melde(fehlerText(f, L('Die Datei konnte nicht gelesen werden.', 'The file could not be read.'))); } });
  NB.beimStart();   /* heute fällige Notizen: eine Meldung beim Öffnen */
  KB.beimStart();   /* kam die App aus einer abgebrochenen Bildwahl im Kreativbuch zurück? */
  ZI.laden(); ZI.nachziehen();   /* die Sammlung „Meine Food-Zine-Bilder“; alte Seiten am Rezept wandern einmal hinein */
  lager.dauerhaft();
  ZU.altTresor().catch(() => {});   /* Tresor-Stände der bisherigen App, einmal */
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});   // Offline-Vorrat; ohne ihn läuft die App genauso, nur nicht ohne Netz
  bilderNachladenPlanen();
  if (E.sinn) setTimeout(() => (globalThis.requestIdleCallback || ((f) => setTimeout(f, 50)))(() => semBeimStart(), { timeout: 10000 }), 2500);   /* Sinn-Suche an: im Leerlauf lesen */
  tresorAutoPlanen();   /* Tresor-Ordner: höchstens einmal am Tag, im Leerlauf nach dem Start – nur wenn einer gewählt ist */
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { tresorAutoOrdner(); if (E.buch) bibUi().then((u) => u.speichern()).catch(() => {}); } else if (E.tresorOrdner) setTimeout(bonsPruefen, 1500); });
  addEventListener('pagehide', () => { if (E.buch && BIB.ui) BIB.ui.speichern(); });   /* Bibliothek: das offene Buch beim Verlassen in seine Datei */
  if (E.buch) (globalThis.requestIdleCallback || ((f) => setTimeout(f, 3000)))(() => bibUi().catch(() => {}), { timeout: 15000 });   /* ein Buch ist offen: Baustein im Leerlauf bereitlegen */   /* und beim Verlassen der App; zurück: neue Bons? */
  (globalThis.requestIdleCallback || ((f) => setTimeout(f, 1500)))(() => katalogHolen().then((k) => { if (!k) return; katalog = katalog || k; if (s.ansicht === 'start' || s.ansicht === 'werkstatt') zeichne(); }).catch(() => {}));   /* erst nach dem Start: der Katalog nennt nur die Größe des Beispielbuchs (PageSpeed 26.11.: er stand am Ende der Ladekette) */
}
/* Bis der Bestand gelesen ist, steht der Wartesatz der Seite da (index.html, deutsch); er folgt gleich der Sprache des Geräts. */
{ const warte = document.querySelector('#main .laden'); document.documentElement.lang = spr(); if (warte) warte.textContent = L('Rezeptbuch wird geöffnet …', 'Opening the recipe book …'); }
start().catch((f) => { $('main').innerHTML = `<div class="leer"><p>${fuelle(L('Das Rezeptbuch konnte nicht starten: {0}', 'The recipe book could not start: {0}'), esc(f.message))}</p></div>`; });

