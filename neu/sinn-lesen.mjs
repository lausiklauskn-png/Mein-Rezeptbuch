// Sinn-Suche: Lesen des Inhalts (Auftrag R8, Klaus 26.12.2026, Rezeptbuch-APK 0.43.0: „kein Lesen zu sehen, neue Rezepte nur nach Wort“).
// Lädt erst, wenn die Sinn-Suche gebraucht wird (Einschalten, Suche, Lesen beim Start mit eingeschalteter Sinn-Suche): der Start bleibt, wie er war.
//  · kein stilles Scheitern: einige gescheitert → „n von m Rezepten konnten nicht gelesen werden“ mit Grund und „Erneut versuchen“; alle → Fehler, kein „bereit“
//  · Selbstheilung: kam das Modell aus dem Ordner „KI-Modelle“ (SBKIM_MODEL_ROOT), einmal ohne den Ordner frisch laden – nie beim Lesen nach dem Start
//  · Lesen beim Start: nur mit Modell in der Ablage (liegtDa) oder im Cache (modellImCache), nie ein Download
import { ladeBausteine, passage, frischLaden, mitWaechter, mitWachfrist, korpusVergessen, modellImCache } from '../kern/suche/bedeutung.mjs';
import { vektorspeicher, abgleichVorbereiten, korpusAbgleichen, MODELL_KENNUNG } from '../kern/suche/vektorspeicher.mjs';
import { fuelle } from '../kern/oberflaeche/sprache.mjs';
import { modellFortschritt } from '../kern/oberflaeche/warten.mjs';
/** c: { L, sem, W, SR, melde, semStatus, an(), rezepte(), katNamen(), katVon(r), frist(), erneut(), frischNachFehler(f), vektorDb, frage(titel, text, ja) → Promise<bool> } */
export function sinnLesen(c) {
  const { L, sem, W, SR, melde, semStatus } = c;
  /* Frist je Einbettung (Klaus 26.12.2026: „Es muss funktionieren“): ein Wächter gegen Hängen, gezählt in Wachzeit, keine Grenze für die Dauer.
     Für das Lesen des ganzen Bestands gibt es nie eine Gesamtfrist. globalThis.__semEinbettFrist: kürzer nur für Proben. */
  const EINBETT_FRIST = 20000, einbettFrist = () => +globalThis.__semEinbettFrist || EINBETT_FRIST;
  const haengt = () => Object.assign(new Error(L('Das Sprachmodell antwortet nicht.', 'The language model does not respond.')), { abbruch: true, haengt: true });
  const einbetten = (t) => mitWachfrist(window.SbkimEmbedding.embedPassage(t), einbettFrist(), { fehler: haengt });
  const semGrund = (k) => String(k.fehlerText || '').slice(0, 160);
  const semTeilText = (k) => fuelle(L('{0} von {1} Rezepten konnten nicht gelesen werden', '{0} of {1} recipes could not be read'), k.fehler, k.gesamt) + (semGrund(k) ? ' (' + semGrund(k) + ')' : '');
  function semLesenFehler(k, geraet = false) {
    const t = (geraet ? L('Das Sprachmodell auf dem Gerät antwortet nicht. „Erneut versuchen“ fragt, ob es neu aus dem Netz geladen wird.', 'The language model on the device does not respond. “Try again” asks whether to download it again.') + ' · ' : '')
      + fuelle(L('Keines von {0} Rezepten konnte gelesen werden', 'None of {0} recipes could be read'), k.gesamt) + (semGrund(k) ? ' (' + semGrund(k) + ')' : '');
    return Object.assign(new Error(t), { lesen: true, geraet });
  }
  async function semInit() { await ladeBausteine('../sbkim/'); sem.laden = mitWaechter(window.SbkimEmbedding.init(), { frist: c.frist() }); try { await sem.laden.zusage; } finally { sem.laden = null; } }
  /* Vektorspeicher (Klaus 26.12.2026: „Es muss funktionieren“): die Vektoren überleben den Neustart, gelesen wird nur der Unterschied. */
  const vs = vektorspeicher(c.vektorDb);
  const daten = () => { const rs = c.rezepte(), namen = c.katNamen(), kat = (r) => namen.get(c.katVon(r)) || ''; return { rs, kat, sig: rs.map((r) => r.uid + '\u0001' + passage(r, kat(r))).join('\u0002') }; };
  async function modellLaden(w) {
    const ab = modellFortschritt((a, g, t) => { w.anteil(a); if (t) w.text(fuelle(L('Sprachmodell wird geladen: {0} von {1} MB', 'Loading the language model: {0} of {1} MB'), g, t)); });
    try {
      if (window.SbkimEmbedding?.isReady?.()) return;   /* einmal je Ladung (bis 0.43 bei jeder Suche) */
      if (sem.ohneOrdner) { try { delete globalThis.SBKIM_MODEL_ROOT; } catch { globalThis.SBKIM_MODEL_ROOT = undefined; } }
      else { try { await SR.bedeutungBereit((a, g, t) => { w.anteil(a); w.text(fuelle(L('Sprachmodell wird geladen: {0} von {1} MB', 'Loading the language model: {0} of {1} MB'), Math.round(g / 1e6), Math.round(t / 1e6))); }); }
        catch (e) { console.warn('Ablage der Sinn-Suche:', (e && e.message) || e); } }   /* APK mit Ablage: Bedeutungsmodell aus KI-Modelle/Bedeutungsmodelle; ohne Ablage lädt Modul 03 wie bisher */
      await semInit();
    } finally { ab(); }
  }
  /** o.heilen: darf mit dem Modell aus dem Ordner einmal neu aus dem Netz laden. o.suche: das Modell muss bereit sein (für den Fragevektor).
   *  o.vorbereitet: Abgleich schon vorbereitet (Start). Ist alles aktuell und wird nicht gesucht, lädt kein Modell und kein Ladebalken erscheint. */
  async function semBereit({ heilen = true, suche = false, vorbereitet = null } = {}) {
    const { rs, kat, sig } = daten();
    if (sem.korpus?.length && sem.sig === sig && (!suche || window.SbkimEmbedding?.isReady?.())) return sem.korpus;
    const vor = vorbereitet || await abgleichVorbereiten(rs, kat, vs, MODELL_KENNUNG);
    if (vor.stand.neuesModell) melde(L('Neues Sprachmodell – alle Rezepte werden einmal neu gelesen', 'New language model – all recipes are read once more'));
    const lesen = (w, v = vor) => korpusAbgleichen(rs, kat, vs, MODELL_KENNUNG, { vorbereitet: v, einbetten, fortschritt: (i, n, o) => {
      if (!o.zuLesen) return;   /* alles aus dem Speicher: kein Fortschritt zu zeigen */
      const t = (o.zuLesen < n ? fuelle(L('{0} neue/geänderte Rezepte werden gelesen: {1}', '{0} new/changed recipes are being read: {1}'), o.zuLesen, o.gelesen + (o.fehler || 0)) : fuelle(L('Sinn-Suche liest: {0} von {1} Rezepten', 'Meaning search is reading: {0} of {1} recipes'), i, n)) + (o.fehler ? ' · ' + fuelle(L('{0} nicht lesbar', '{0} unreadable'), o.fehler) : '');
      semStatus(t); w?.text(t); w?.anteil(o.zuLesen < n ? (o.gelesen + (o.fehler || 0)) / o.zuLesen : (n ? i / n : null)); } });
    let k;
    if (!vor.zuLesen && !suche) k = await lesen(null);   /* alles aktuell: ohne Modell, ohne Ladebalken */
    else k = await W.mit(L('Sinn-Suche: Sprachmodell wird geladen …', 'Meaning search: loading the language model …'), async (w) => {
      await modellLaden(w);
      w.anteil(null); w.text(L('Sinn-Suche wird vorbereitet …', 'Preparing meaning search …'));
      /* Hängt das Modell (Frist je Einbettung) oder scheitern alle: 1. alten Worker beenden und Modul 03 VOM GERÄT frisch laden, gleiche Quelle;
         2. scheitert es wieder: fragen, ob aus dem Netz geladen werden soll (ca. 120 MB) – nie ungefragt, nie beim Start oder im Hintergrund (heilen false).
         (Fund Workflow PDF, 26.12.2026; ersetzt „einmal ohne den Ordner aus dem Netz“ vom selben Tag.) */
      const versuch = async (v) => { try { const k = await lesen(w, v); return k.gesamt && k.fehler >= k.gesamt ? { k, kaputt: true } : { k }; } catch (f) { if (f?.haengt) return { haengt: true }; throw f; } };
      const neuVom = async (netz) => {
        korpusVergessen(); await frischLaden('../sbkim/');
        if (netz) { sem.ohneOrdner = true; try { delete globalThis.SBKIM_MODEL_ROOT; } catch { globalThis.SBKIM_MODEL_ROOT = undefined; } }
        const ab2 = modellFortschritt((a, g, t) => { w.anteil(a); if (t) w.text(fuelle(L('Sprachmodell wird neu geladen: {0} von {1} MB', 'Downloading the language model again: {0} of {1} MB'), g, t)); });
        try { await modellLaden(w); } finally { ab2(); }
        return versuch(await abgleichVorbereiten(rs, kat, vs, MODELL_KENNUNG));
      };
      let r = await versuch(vor);
      if (r.haengt || r.kaputt) {
        melde(L('Das Sprachmodell antwortet nicht – es wird vom Gerät neu geladen.', 'The language model does not respond – it is reloaded from the device.'));
        r = await neuVom(false);
      }
      if (r.haengt || r.kaputt) {
        const ausOrdner = !!globalThis.SBKIM_MODEL_ROOT && !sem.ohneOrdner;   /* ohne Ordner kommt das Modell ohnehin aus dem Netz: dann nichts zu fragen */
        const netz = heilen && ausOrdner && !sem.geheilt && await c.frage(L('Sprachmodell antwortet nicht', 'Language model does not respond'), L('Das Modell auf dem Gerät antwortet nicht. Neu aus dem Netz laden (ca. 120 MB)?', 'The model on the device does not respond. Download it again (about 120 MB)?'), L('Neu aus dem Netz laden', 'Download again'));
        if (netz) { sem.geheilt = true; r = await neuVom(true); }
        if (r.haengt || r.kaputt) { sem.korpus = null; sem.sig = ''; throw semLesenFehler(r.k || { gesamt: rs.length, fehler: rs.length, fehlerText: L('Das Sprachmodell antwortet nicht.', 'The language model does not respond.') }, true); }
      }
      const k1 = r.k;
      return k1;
    });
    if (vs.nurArbeitsspeicher && !sem.speicherGesagt) { sem.speicherGesagt = true; sem.hinweis = L('Der Speicher des Geräts nimmt die Sinn-Suche nicht auf – sie merkt sich das Gelesene nur bis zum Schließen der App.', 'The device storage does not take the meaning search – it keeps what it read only until the app is closed.'); }
    if (k.gesamt && k.fehler >= k.gesamt) { sem.korpus = null; sem.sig = ''; throw semLesenFehler(k); }
    sem.korpus = k; sem.teil = k.fehler ? semTeilText(k) : ''; sem.sig = k.fehler ? '' : sig;   /* mit Fehlschlägen: die nächste Suche versucht sie noch einmal */
    return sem.korpus;
  }
  const semNochmal = () => c.erneut();
  function semFertigMelden() {   /* immer mit Zahl, nie nur „bereit“ (Klaus 26.12.2026) */
    if (sem.teil) { semStatus(sem.teil, true); melde(sem.teil, L('Erneut versuchen', 'Try again'), semNochmal); return; }
    if (sem.hinweis) { const h = sem.hinweis; sem.hinweis = ''; semStatus(''); melde(h); return; }   /* „Speicher voll“: einmal */
    semStatus(''); melde(fuelle(L('Sinn-Suche bereit · {0} Rezepte gelesen', 'Meaning search ready · {0} recipes read'), sem.korpus?.length || 0));
  }
  function semFehlerMelden(f) { const t = f?.lesen ? f.message : L('Die Sinn-Suche ließ sich nicht laden.', 'The meaning search could not be loaded.'); semStatus(t, true); melde(t, L('Erneut versuchen', 'Try again'), semNochmal); }
  function semVorbereiten() { semBereit().then(() => semFertigMelden()).catch(async (f) => { await c.frischNachFehler(f); semFehlerMelden(f); }); }
  /* Lesen beim Start: ist alles im Vektorspeicher, ohne Modell; sonst nur mit Modell in der Ablage oder im Cache – nie ein Download. */
  async function semModellDa() { try { if (await SR.bedeutungLiegtDa()) return true; } catch { /* weiter */ } return modellImCache(); }
  async function semBeimStart() {
    if (!c.an() || sem.korpus?.length || sem.laeuft) return;
    sem.laeuft = true;
    try {
      const { rs, kat } = daten(), vor = await abgleichVorbereiten(rs, kat, vs, MODELL_KENNUNG);
      if (vor.zuLesen && !(await semModellDa())) return;
      if (!c.an() || sem.korpus?.length) return;
      await semBereit({ heilen: false, vorbereitet: vor }); semFertigMelden();
    } catch (f) { console.warn('Sinn-Suche beim Start:', f?.message || f); await c.frischNachFehler(f); semFehlerMelden(f); }
    finally { sem.laeuft = false; }
  }
  return { bereit: semBereit, vorbereiten: semVorbereiten, beimStart: semBeimStart };
}
