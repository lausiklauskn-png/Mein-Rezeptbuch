// Küchen-Kern · Update-Fähnchen in der Android-App (Klaus 01.12.2026, Brief Sage BRIEF_SITZUNG_2026-12-02_UPDATE-FAEHNCHEN-ALLE-PRO-APPS,
// Muster Private Akte 0.9.1). Das Plugin „DoUpdates“ (byte-gleich aus dem Datei-Organizer, Ziel per Meta-Daten im Manifest) fragt
// family-projekt.de/updates/<app>/, prüft Unterschrift, Größe, SHA-256, Paket, Zertifikat und versionCode und öffnet Androids
// Installieren-Fenster. Hier nur die Seite: still prüfen beim Start, beim Zurückholen und höchstens alle 15 Minuten (nach einem
// Fehler 2 Minuten); ein rotes Fähnchen „Update X.Y.Z“ neben der Fassung; ein Tipp lädt. Ohne Plugin (PWA, Windows) tut es nichts.
// Ohne eingetragenen öffentlichen Schlüssel meldet das Plugin UPDATE_NICHT_EINGERICHTET – dann bleibt das Fähnchen still weg.

export const RUHE_OK = 15 * 60000, RUHE_FEHLER = 2 * 60000;
const fehlerCode = (e) => String((e && (e.code || e.message)) || e || '');

/** beiAenderung(): die App zeichnet das Fähnchen neu. melde(text): kurze Meldung. L(de, en): Sprache der Oberfläche.
 *  Zurück: { da() – gibt es den Update-Weg?, text() – Beschriftung des Fähnchens ('' = keines), pruefen(laut), laden() }. */
export function updateFahne({ beiAenderung = () => {}, melde = () => {}, L = (de) => de, fassung = '', w = globalThis, jetzt = () => Date.now(), start = true } = {}) {
  const plugin = () => { try { const c = w.Capacitor; return (c?.isNativePlatform?.() && c.Plugins?.DoUpdates) || null; } catch { return null; } };
  const z = { neu: '', stand: '', ruhe: 0, laeuft: false };
  const text = () => z.stand || (z.neu ? 'Update ' + z.neu : '');
  async function pruefen(laut = false) {
    const u = plugin(); if (!u || z.laeuft || (!laut && jetzt() < z.ruhe)) return null;
    z.laeuft = true;
    try {
      const r = await u.pruefen(); z.ruhe = jetzt() + RUHE_OK; const vorher = z.neu; z.neu = (r && r.neu) || '';
      if (z.neu !== vorher) beiAenderung();
      if (laut && !z.neu) melde(L(`${fassung || 'Die App'} ist aktuell.`, `${fassung || 'The app'} is up to date.`));
      return r;
    } catch (e) {
      z.ruhe = jetzt() + RUHE_FEHLER;
      if (laut) melde(fehlerCode(e) === 'UPDATE_NICHT_EINGERICHTET' ? L('Updates sind noch nicht eingerichtet.', 'Updates are not set up yet.') : L('Update-Server gerade nicht erreichbar.', 'Update server not reachable right now.'));
      return null;
    } finally { z.laeuft = false; }
  }
  async function laden() {
    const u = plugin(); if (!u) return;
    if (!z.neu) { await pruefen(true); if (!z.neu) return; }
    z.stand = L('Lädt …', 'Loading …'); beiAenderung();
    const h = u.addListener ? await u.addListener('stand', (s) => { if (s && s.groesse) { z.stand = Math.round((s.geladen * 100) / s.groesse) + ' %'; beiAenderung(); } }) : null;
    try { const r = await u.installieren(); if (r && r.erlaubnis) melde(L('Bitte „Apps installieren“ erlauben, dann noch einmal auf das Fähnchen tippen.', 'Please allow “Install apps”, then tap the flag again.')); }
    catch { z.neu = ''; z.ruhe = 0; melde(L('Update nicht geladen – die Datei bestand die Prüfung nicht oder der Server war nicht erreichbar.', 'Update not loaded – the file failed the check or the server was not reachable.')); }
    finally { if (h && h.remove) h.remove(); z.stand = ''; beiAenderung(); }
  }
  if (start && plugin()) {
    setTimeout(() => pruefen(false), 4000);
    w.document?.addEventListener?.('visibilitychange', () => { if (!w.document.hidden) pruefen(false); });
    setInterval(() => pruefen(false), RUHE_OK);
  }
  return { da: () => !!plugin(), text, pruefen, laden };
}
