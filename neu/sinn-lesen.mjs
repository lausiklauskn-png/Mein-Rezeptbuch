// Sinn-Suche: Lesen des Inhalts (Auftrag R8, Klaus 26.12.2026, Rezeptbuch-APK 0.43.0: „kein Lesen zu sehen, neue Rezepte nur nach Wort“).
// Lädt erst, wenn die Sinn-Suche gebraucht wird (Einschalten, Suche, Lesen beim Start mit eingeschalteter Sinn-Suche): der Start bleibt, wie er war.
//  · kein stilles Scheitern: einige gescheitert → „n von m Rezepten konnten nicht gelesen werden“ mit Grund und „Erneut versuchen“; alle → Fehler, kein „bereit“
//  · Selbstheilung: kam das Modell aus dem Ordner „KI-Modelle“ (SBKIM_MODEL_ROOT), einmal ohne den Ordner frisch laden – nie beim Lesen nach dem Start
//  · Lesen beim Start: nur mit Modell in der Ablage (liegtDa) oder im Cache (modellImCache), nie ein Download
import { ladeBausteine, korpus, passage, frischLaden, mitWaechter, korpusVergessen, modellImCache } from '../kern/suche/bedeutung.mjs';
import { fuelle } from '../kern/oberflaeche/sprache.mjs';
import { modellFortschritt } from '../kern/oberflaeche/warten.mjs';
/** c: { sem, W, SR, L, melde, semStatus, an(), rezepte(), katNamen(), katVon(r), frist(), erneut(), frischNachFehler(f) } */
export function sinnLesen(c) {
  const { L, sem, W, SR, melde, semStatus } = c;
  const ausOrdner = () => !sem.ohneOrdner && !!globalThis.SBKIM_MODEL_ROOT && window.SbkimEmbedding?.getModelSource?.() !== 'remote';
  const semGrund = (k) => String(k.fehlerText || '').slice(0, 160);
  const semTeilText = (k) => fuelle(L('{0} von {1} Rezepten konnten nicht gelesen werden', '{0} of {1} recipes could not be read'), k.fehler, k.gesamt) + (semGrund(k) ? ' (' + semGrund(k) + ')' : '');
  function semLesenFehler(k, ordner = false) {
    const t = (ordner ? L('Das Sprachmodell im Ordner „KI-Modelle“ ging nicht. „Erneut versuchen“ lädt es neu aus dem Netz.', 'The language model in the “KI-Modelle” folder did not work. “Try again” downloads it again.') + ' · ' : '')
      + fuelle(L('Keines von {0} Rezepten konnte gelesen werden', 'None of {0} recipes could be read'), k.gesamt) + (semGrund(k) ? ' (' + semGrund(k) + ')' : '');
    return Object.assign(new Error(t), { lesen: true, ordner });
  }
  async function semInit() { await ladeBausteine('../sbkim/'); sem.laden = mitWaechter(window.SbkimEmbedding.init(), { frist: c.frist() }); try { await sem.laden.zusage; } finally { sem.laden = null; } }
  function semBereit({ heilen = true } = {}) {
    return W.mit(L('Sinn-Suche: Sprachmodell wird geladen …', 'Meaning search: loading the language model …'), async (w) => {
      const ab = modellFortschritt((a, g, t) => { w.anteil(a); if (t) w.text(fuelle(L('Sprachmodell wird geladen: {0} von {1} MB', 'Loading the language model: {0} of {1} MB'), g, t)); });
      try {
        if (!window.SbkimEmbedding?.isReady?.()) {   /* einmal je Ladung (bis 0.43 bei jeder Suche) */
          if (sem.ohneOrdner) { try { delete globalThis.SBKIM_MODEL_ROOT; } catch { globalThis.SBKIM_MODEL_ROOT = undefined; } }
          else { try { await SR.bedeutungBereit((a, g, t) => { w.anteil(a); w.text(fuelle(L('Sprachmodell wird geladen: {0} von {1} MB', 'Loading the language model: {0} of {1} MB'), Math.round(g / 1e6), Math.round(t / 1e6))); }); }
            catch (e) { console.warn('Ablage der Sinn-Suche:', (e && e.message) || e); } }   /* APK mit Ablage: Bedeutungsmodell aus KI-Modelle/Bedeutungsmodelle; ohne Ablage lädt Modul 03 wie bisher */
          await semInit();
        }
      } finally { ab(); }
      w.anteil(null); w.text(L('Sinn-Suche wird vorbereitet …', 'Preparing meaning search …'));
      const rs = c.rezepte(), namen = c.katNamen(), sig = rs.map((r) => r.uid + '\u0001' + passage(r, namen.get(c.katVon(r)) || '')).join('\u0002');   /* ändert sich ein Rezept (oder kommt eine andere Sammlung herein), wird neu gerechnet; unveränderte Rezepte behält der Kern */
      if (sem.korpus && sem.sig === sig) return sem.korpus;
      const lesen = () => korpus(rs, (r) => namen.get(c.katVon(r)) || '', { einbetten: (t) => window.SbkimEmbedding.embedPassage(t), fortschritt: (i, n, o) => { const t = fuelle(L('Sinn-Suche liest: {0} von {1} Rezepten', 'Meaning search is reading: {0} of {1} recipes'), i, n) + (o?.fehler ? ' · ' + fuelle(L('{0} nicht lesbar', '{0} unreadable'), o.fehler) : ''); semStatus(t); w.text(t); w.anteil(n ? i / n : null); } });
      let k = await lesen();
      if (k.fehler && ausOrdner()) {
        if (!heilen || sem.geheilt) { sem.korpus = null; sem.sig = ''; if (k.fehler >= k.gesamt) throw semLesenFehler(k, !sem.geheilt); }
        else {
          sem.geheilt = true; sem.ohneOrdner = true;
          melde(L('Das Sprachmodell im Ordner „KI-Modelle“ ging nicht. Es wird neu aus dem Netz geladen; der Ordner bleibt, wie er ist.', 'The language model in the “KI-Modelle” folder did not work. It is downloaded again; the folder stays as it is.'));
          try { delete globalThis.SBKIM_MODEL_ROOT; } catch { globalThis.SBKIM_MODEL_ROOT = undefined; }
          korpusVergessen(); await frischLaden('../sbkim/');
          const ab2 = modellFortschritt((a, g, t) => { w.anteil(a); if (t) w.text(fuelle(L('Sprachmodell wird neu geladen: {0} von {1} MB', 'Downloading the language model again: {0} of {1} MB'), g, t)); });
          try { await semInit(); } finally { ab2(); }
          k = await lesen();
        }
      }
      if (k.gesamt && k.fehler >= k.gesamt) { sem.korpus = null; sem.sig = ''; throw semLesenFehler(k); }
      sem.korpus = k; sem.teil = k.fehler ? semTeilText(k) : ''; sem.sig = k.fehler ? '' : sig;   /* mit Fehlschlägen: die nächste Suche versucht sie noch einmal */
      return sem.korpus;
    });
  }
  const semNochmal = () => c.erneut();
  function semFertigMelden() {   /* immer mit Zahl, nie nur „bereit“ (Klaus 26.12.2026) */
    if (sem.teil) { semStatus(sem.teil, true); melde(sem.teil, L('Erneut versuchen', 'Try again'), semNochmal); return; }
    semStatus(''); melde(fuelle(L('Sinn-Suche bereit · {0} Rezepte gelesen', 'Meaning search ready · {0} recipes read'), sem.korpus?.length || 0));
  }
  function semFehlerMelden(f) { const t = f?.lesen ? f.message : L('Die Sinn-Suche ließ sich nicht laden.', 'The meaning search could not be loaded.'); semStatus(t, true); melde(t, L('Erneut versuchen', 'Try again'), semNochmal); }
  function semVorbereiten() { semBereit().then(() => semFertigMelden()).catch(async (f) => { await c.frischNachFehler(f); semFehlerMelden(f); }); }
  /* Lesen beim Start: nur mit Modell in der Ablage oder im Cache, nie ein Download. */
  async function semModellDa() { try { if (await SR.bedeutungLiegtDa()) return true; } catch { /* weiter */ } return modellImCache(); }
  async function semBeimStart() {
    if (!c.an() || sem.korpus?.length || sem.laeuft) return;
    if (!(await semModellDa())) return;
    if (!c.an() || sem.korpus?.length || sem.laeuft) return;
    sem.laeuft = true;
    try { await semBereit({ heilen: false }); semFertigMelden(); }
    catch (f) { console.warn('Sinn-Suche beim Start:', f?.message || f); await c.frischNachFehler(f); semFehlerMelden(f); }
    finally { sem.laeuft = false; }
  }
  return { bereit: semBereit, vorbereiten: semVorbereiten, beimStart: semBeimStart };
}
