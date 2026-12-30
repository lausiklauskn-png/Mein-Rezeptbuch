// Mein Rezeptbuch · Abgleich mit anderen Geräten (Klaus 29.12.2026): Einkaufsliste und Rezepte auf Tablet und Handy gleich, über den eigenen Server. Fenster und Takt;
// der Ablauf steht im Kern (kern/abgleich/abgleich.mjs). Lädt erst, wenn der Abgleich an ist oder das Fenster geöffnet wird.
//  - Zwei Wege zum anderen Gerät: „Alles“ (das eigene Handy) oder „Nur die Einkaufsliste“ (jemand zu Hause). Wer nur die Liste bekommt, bekommt den Schlüssel der Rezepte nie.
//  - Was ein anderes Gerät auf die Liste setzt, steht hier rot, bis es abgehakt oder gesehen ist (E.ekNeu, nur auf diesem Gerät).
//  - Das Portemonnaie der Privaten Akte auf demselben Handy bekommt die Einkaufsliste ohne Ziffern: ein Tipp hier, dort ein „Ja“ (nur in der Android-App, Plugin „Portemonnaie“; Rezepte nie). Ohne Server und ohne Code (0.55.0,
//    Klaus 30.12.2026: „innerhalb des Handys“): der Briefkasten liegt dann in dieser App. Kommt später ein Server dazu, zieht die Liste dorthin um, und das Portemonnaie wird noch einmal gefragt.
//  - Solange die Liste zu sehen ist, wird alle 15 s nachgesehen, sonst jede Minute; dazu beim Öffnen, beim Zurückkehren und nach jeder Änderung. Bei geschlossener App läuft nichts.
import { abgleich } from '../kern/abgleich/abgleich.mjs';
import { handySetzen } from '../kern/abgleich/briefkasten.mjs';
import { dazugekommen } from '../kern/abgleich/kueche.mjs';
import { nachtragen } from '../kern/abgleich/gleich.mjs';
import { fuelle } from '../kern/oberflaeche/sprache.mjs';

export function abgleichUi(app) {
  const { L, esc, ic, frag, A, s, E, fenster, fensterZu, melde, frage } = app, $ = (id) => document.getElementById(id);
  const kasse = (m, o = {}) => { const c = globalThis.Capacitor; return c?.isNativePlatform?.() && typeof c.nativePromise === 'function' ? c.nativePromise('Portemonnaie', m, o) : Promise.reject(new Error('ohne Hülle')); };
  handySetzen((adresse, q) => kasse('fach', q));   /* der Briefkasten liegt hier selbst */
  let kasseDa = [], hierApp = '', kasseLauf = false, an = false, uhr = 0, bald = 0, fehlerSeit = 0, zahlFrage = null, imFenster = false, dreht = false, gefragt = false, fremdes = [];

  // ---------- Verbindung zum Kern ----------
  const x = abgleich({
    lager: app.lager(), zustand: app.Z, siegel: app.siegel, buchName: () => E().buch?.name || '', sperre: 'rezeptbuch', server: globalThis.__abgleichServer, teilTage: 15 /* Klaus 29.12.2026; steht so in der Datenschutzerklärung, Abschnitt 3a */, takt: globalThis.__abgleichTakt,
    schreibe: (dazu) => app.lager().schreibeMit({ fassung: 1, zustand: app.Z(), einstellungen: E(), siegel: app.siegel }, dazu),
    kopieName: (name, geraet) => `${name} (${geraet || L('anderes Gerät', 'other device')})`,
    setze(z, { art, kopien = [], weg = [], still, erst, vorher }) {
      const zeit = Date.now(); fremdes = [...fremdes.filter((y) => y.zeit > zeit - 60000), { zeit, vor: { ...vorher }, nach: { ...z } }];   /* Kopien: die App ändert ihren Zustand an Ort und Stelle */   /* für „Rückgängig“: was in dieser Zeit von anderen kam */
      if (art !== 'liste') { app.setzeZ(z); if (still) return; if (kopien.length) spaeterSagen(fuelle(L('„{0}“ wurde auf zwei Geräten geändert. Beide Fassungen stehen im Buch.', '“{0}” was changed on two devices. Both versions are in the book.'), kopien[0].name)); else if (weg.length) spaeterSagen(weg.length === 1 ? fuelle(L('„{0}“ wurde auf einem anderen Gerät gelöscht', '“{0}” was deleted on another device'), weg[0].name) : fuelle(L('{0} Rezepte wurden auf einem anderen Gerät gelöscht', '{0} recipes were deleted on another device'), weg.length)); return; }
      const blick = () => ({ posten: app.ekPosten().map((p) => ({ name: p.rezept.name, portionen: p.portionen })), zeilen: app.ekZeilen() }), vor = blick(); app.setzeZ(z); if (erst) return;
      const neu = dazugekommen(vor, blick()), haken = { ...app.Z().einkauf.haken }; let auf = false;
      for (const k of Object.keys(neu)) if (haken[k]) { if (neu[k] === 'mehr' || neu[k] === 'anders') { delete haken[k]; auf = true; } else delete neu[k]; }   /* schon abgehakt, jetzt wird mehr oder etwas anderes gebraucht: wieder offen, sonst vergisst man es */
      if (auf) { app.setzeZ({ ...app.Z(), einkauf: { ...app.Z().einkauf, haken } }); x.geaendert(); setTimeout(() => jetzt(), 50); }
      const da = new Set(app.ekZeilen().map((y) => y.schluessel)), alt = Object.fromEntries(Object.entries(E().ekNeu || {}).filter(([k]) => da.has(k))); E().ekNeu = { ...alt, ...neu };
    },
    gemeldet(l) { dreht = !!l.laeuft; document.body.classList.toggle('abg-laeuft', dreht); if (l.beendet) { if (x.an()) melde(LISTE_AUS()); else { ende(); melde(L('Der Abgleich wurde auf einem anderen Gerät beendet. Deine Rezepte bleiben.', 'Syncing was ended on another device. Your recipes stay.')); } }
      if (!l.buch?.frage) gefragt = false; else if (!gefragt && !dreht) { gefragt = true; fragenZeigen(); }
      if (l.anders || l.bilder || l.beendet) neuZeichnen(); else if (!dreht) standZeigen(); if (imFenster && !zahlFrage) fensterNeu(); },
  });
  const LISTE_AUS = () => L('Die Einkaufsliste wird nicht mehr abgeglichen. Bitte den Abgleich hier beenden und neu verbinden.', 'The shopping list is no longer synced. Please end syncing here and connect again.');
  /** Eine offene Frage hält den Abgleich der Rezepte an: sie kommt von selbst auf den Schirm, sobald nichts anderes offen ist. */
  function fragenZeigen() { if (!x.lage().buch?.frage || document.querySelector('#fensterort .abg-frage')) return; if (document.querySelector('#fensterort .fenster, .zieht, .ek-geist, .vollbild, .bildvoll') || ['form', 'kochen'].includes(s.ansicht) || app.diktatLaeuft()) { setTimeout(fragenZeigen, 900); return; } void auf(); }
  let sagen = null; const spaeterSagen = (t) => { sagen = t; };

  /** Getipptes, das sich nach dem Zeichnen nicht zurückholen ließe (nur das Feld mit der Schreibmarke und mit Kennung geht mit). */
  const angefangen = () => [...document.querySelectorAll('#main textarea, #main input:not([type=checkbox], [type=radio], [type=file], [type=range], [type=hidden])')].some((f) => f.value !== f.defaultValue && !(f.id && f === document.activeElement));
  /** Nach einer Änderung von außen neu zeichnen, ohne jemandem das Feld unter den Fingern wegzunehmen. */
  function neuZeichnen() {
    clearTimeout(neuZeichnen.uhr); if (['form', 'kochen'].includes(s.ansicht) || document.querySelector('#main .abschnitt')) { app.kopf(); return; }   /* hier wird gerade geschrieben: gezeichnet wird nach dem Speichern oder Abbrechen */
    if (app.diktatLaeuft() || document.querySelector('.zieht, .ek-geist, .vollbild, .bildvoll') || angefangen()) { neuZeichnen.uhr = setTimeout(neuZeichnen, 900); return; }
    const f = document.activeElement, id = f?.closest?.('main') && 'value' in f ? f.id : '', wert = id && f.value, m = id && [f.selectionStart, f.selectionEnd];
    if (s.ansicht === 'rezept' && !app.rezept(s.uid)) app.geh('start', { uid: null }, true); else app.zeichne();
    const n = id && $(id); if (n) { n.value = wert; n.focus({ preventScroll: true }); try { n.setSelectionRange(...m); } catch { /* Feld ohne Schreibmarke */ } }
    if (sagen) { melde(sagen); sagen = null; }
  }
  function standZeigen() { const e = $('ek-abg-stand'); if (e) { e.textContent = kurzStand(); e.classList.toggle('abg-fehler', schlecht()); } }

  // ---------- Takt ----------
  const jetzt = (e) => x.jetzt(e).catch(() => null);
  function start() { if (an) return; an = true; takt(); void jetzt(); }
  function ende() { an = false; clearTimeout(uhr); clearTimeout(bald); E().abgleich = false; delete E().ekNeu; app.sichern(true); }
  function takt() { clearTimeout(uhr); if (!an) return; uhr = setTimeout(() => { if (document.visibilityState === 'visible' && navigator.onLine !== false) jetzt().then(takt); else takt(); }, globalThis.__abgleichTakt ? 400 : s.ansicht === 'einkauf' ? 15000 : 60000); }
  document.addEventListener('visibilitychange', () => { if (an) { void jetzt(); takt(); } }); addEventListener('online', () => { if (an) void jetzt(); });
  function geaendert() { if (!an) return; x.geaendert(); clearTimeout(bald); bald = setTimeout(jetzt, globalThis.__abgleichTakt ? 100 : 1500); }

  // ---------- Texte ----------
  const FEHLER = () => ({
    netz: L('Der Server ist gerade nicht zu erreichen.', 'The server cannot be reached right now.'), gesperrt: L('Zu viele Versuche. Bitte in einer Viertelstunde noch einmal.', 'Too many attempts. Please try again in a quarter of an hour.'), code: L('Dieser Zugangscode gilt nicht.', 'This access code is not valid.'),
    codeform: L('Der Zugangscode hat zwölf Zeichen, zum Beispiel 7K4M-P2QX-9TRB.', 'The access code has twelve characters, for example 7K4M-P2QX-9TRB.'), zu_viele: L('Mit diesem Zugangscode sind schon zu viele Abgleiche eingerichtet.', 'Too many syncs are already set up with this access code.'), voll: L('Auf dem Server ist kein Platz mehr.', 'There is no space left on the server.'),
    ziffern: L('Bitte die vier Ziffern vom anderen Gerät eingeben.', 'Please enter the four digits from the other device.'), raum: L('Diese Zahl gilt nicht (mehr). Bitte auf dem anderen Gerät eine neue holen.', 'This number is not valid (any more). Please get a new one on the other device.'), abgebrochen: L('Auf dem anderen Gerät wurde abgebrochen.', 'It was cancelled on the other device.'), unsicher: L('Die Verbindung war nicht sicher und wurde abgebrochen.', 'The connection was not secure and was cancelled.'),
    fach: L('Auf dem Server liegt dieser Abgleich nicht mehr. Bitte hier beenden und neu verbinden.', 'This sync is no longer on the server. Please end it here and connect again.'), listeaus: LISTE_AUS(), aktealt: L('Das Portemonnaie hat es nicht angenommen. Bitte die Private Akte aktualisieren.', 'The wallet did not accept it. Please update Private Akte.'), fassung: L('Das andere Gerät hat eine neuere Fassung. Bitte beide aktualisieren.', 'The other device has a newer version. Please update both.') });
  const fehlerSatz = (f) => FEHLER()[f?.art || f] || L('Das hat nicht geklappt. Bitte noch einmal.', 'That did not work. Please try again.');
  const zeit = (t) => { if (!t) return ''; const d = new Date(t), h = new Date(); return d.toDateString() === h.toDateString() ? d.toLocaleTimeString(app.geb(), { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString(app.geb(), { day: '2-digit', month: '2-digit' }); };
  const schlecht = () => { const l = x.lage(); return !!(l.liste?.fehler || l.buch?.frage || (l.buch && !l.liste)); };
  const kurzStand = () => { const { liste: l, buch: b } = x.lage(); return b?.frage ? L('Frage offen', 'Question open') : !l ? (b ? L('nicht abgeglichen', 'not synced') : '') : l.fehler ? L('nicht abgeglichen', 'not synced') : l.zuletzt ? fuelle(L('abgeglichen {0}', 'synced {0}'), zeit(l.zuletzt)) : ''; };
  const geraetName = () => (/iPad|Tablet/i.test(navigator.userAgent) || (/Android/i.test(navigator.userAgent) && !/Mobile/i.test(navigator.userAgent)) ? 'Tablet' : /Android|iPhone|Mobile/i.test(navigator.userAgent) ? L('Handy', 'Phone') : 'PC');

  // ---------- Fenster ----------
  const kopf = `<h2 class="imp-kopf">${ic('geraete')}<span>${L('Mit anderen Geräten abgleichen', 'Sync with other devices')}</span>`;
  const zeige = (html) => { fenster(html); imFenster = true; app.beiZu(() => { imFenster = false; x.abbrechen(); if (zahlFrage) { const f = zahlFrage; zahlFrage = null; f(false); } }); };
  const zu = `<button class="knopf" type="button" data-a="fenster-zu">${L('Schließen', 'Close')}</button>`;
  const KASSE = () => kasseDa.map((a) => zeile('abg-kasse', 'einkauf', L('Portemonnaie auf diesem Handy', 'Wallet on this phone'), L('Private Akte: hakt ab, was auf dem Bon steht', 'Private Akte: ticks off what is on the receipt').replace('Private Akte', a.name), a.app)).join('');
  function hauptHtml(andere = false) {
    const l = x.lage(), hier = !!l.liste?.hier && !l.buch;
    if ((!l.liste && !l.buch) || andere) return `${kopf}${frag(L('Einkaufsliste und Rezepte sind auf allen verbundenen Geräten gleich. Sie gehen verschlüsselt über den eigenen Server, lesen kann er sie nicht. Abgeglichen wird, solange die App offen ist.', 'Shopping list and recipes are the same on all connected devices. They travel encrypted via your own server, which cannot read them. Syncing runs while the app is open.'))}</h2>
     <div class="liste">${andere ? '' : KASSE()}${zeile('abg-neu', 'plus', L('Hier beginnen', 'Start here'), L('erstes Gerät, mit Zugangscode', 'first device, with access code'))}${zeile('abg-dazu', 'geraete', L('Mit einem Gerät verbinden, das schon abgleicht', 'Connect to a device that already syncs'), L('mit vier Ziffern', 'with four digits'))}</div><div class="reihe" style="margin-top:10px">${zu}</div>`;
    const b = l.buch, h = l.liste || b, f = l.liste ? h.fehler || b?.fehler : 'listeaus', bi = b?.bilder, n = (bi?.hoch || 0) + (bi?.runter || 0), korb = x.korb();
    return `${kopf}</h2>
     ${b?.frage ? fragenHtml(b.frage) : ''}
     <div class="abg-stand">${l.liste ? `<p>${ic('einkauf')}<span>${L('Einkaufsliste', 'Shopping list')}</span></p>` : ''}${b ? `<p>${ic('buch')}<span>${b.ruht ? esc(fuelle(L('Rezepte ruhen: abgeglichen wird „{0}“', 'Recipes paused: “{0}” is synced'), b.buch || L('Ohne Buch', 'No book'))) : esc(L('Rezepte', 'Recipes') + (b.buch ? ` · ${b.buch}` : ''))}</span>${b.ruht ? `<button class="chip" data-a="abg-dieses">${L('Dieses Buch abgleichen', 'Sync this book')}</button>` : ''}</p>` : ''}
     <p>${ic('geraete')}<span>${h.geraete.map((g) => esc(g.name) + (g.ich ? ` (${L('dieses', 'this one')})` : '')).join(' · ')}</span></p>
     <p class="${f ? 'abg-fehler' : ''}">${ic('abgleich')}<span>${esc(f ? fehlerSatz(f) : h.zuletzt ? fuelle(L('abgeglichen {0}', 'synced {0}'), zeit(h.zuletzt)) : '…')}${n ? ' · ' + esc(fuelle(bi.wartet ? L('{0} Bilder warten auf WLAN', '{0} pictures wait for Wi-Fi') : L('noch {0} Bilder', '{0} pictures to go'), n)) : ''}${bi?.zuGross ? ' · ' + esc(fuelle(L('{0} Bilder sind zu groß zum Abgleichen', '{0} pictures are too large to sync'), bi.zuGross)) : ''}${bi?.voll ? ' · ' + esc(fehlerSatz('voll')) : ''}</span></p></div>
     <div class="reihe"><button class="knopf akz" data-a="abg-jetzt">${ic('abgleich')}${L('Jetzt', 'Now')}</button>${hier ? '' : `<button class="knopf" data-a="abg-weiteres">${ic('plus')}${L('Weiteres Gerät', 'Another device')}</button>`}${zu}</div>
     <div class="liste" style="margin-top:12px">${korb.length ? zeile('abg-korb', 'zurueck', L('Anderswo gelöscht', 'Deleted elsewhere'), String(korb.length)) : ''}${l.liste && !h.fehler ? KASSE() : ''}${hier ? zeile('abg-andere', 'geraete', L('Mit anderen Geräten abgleichen', 'Sync with other devices'), L('über den eigenen Server', 'via your own server')) : ''}${zeile('abg-ende', 'x', L('Abgleich beenden', 'End syncing'), '')}</div>`;
  }
  const zeile = (a, i, t, u, app = '') => `<button class="zeile" data-a="${a}"${app ? ` data-app="${esc(app)}"` : ''}>${ic(i)}<span>${esc(t)}${u ? `<small>${esc(u)}</small>` : ''}</span>${ic('rechts', 'pf')}</button>`;
  const fragenHtml = (f) => `<div class="abg-frage" role="alert"><p>${esc(f.art === 'viele' ? fuelle(L('{0} Rezepte sind hier nicht mehr da. Auch auf den anderen Geräten löschen?', '{0} recipes are no longer here. Delete them on the other devices too?'), f.zahl) : L('Dieses Buch wurde ersetzt. Soll es so auf allen Geräten gelten?', 'This book was replaced. Should it be like this on all devices?'))}</p><div class="reihe"><button class="knopf akz" data-a="abg-dort">${L('Nein, zurückholen', 'No, bring back')}</button><button class="knopf rot" data-a="abg-hier">${f.art === 'viele' ? L('Überall löschen', 'Delete everywhere') : L('Ja, überall', 'Yes, everywhere')}</button></div></div>`;
  let ansicht = 'haupt';
  const fensterNeu = () => { if (ansicht === 'haupt' && document.querySelector('.abg-stand')) { const f = document.querySelector('#fensterort .fenster'); if (f) f.innerHTML = hauptHtml(); } };
  const auf = async () => { await x.laden(); [kasseDa, hierApp] = await kasse('da').then((r) => [r?.apps || [], r?.hier || ''], () => [[], '']); ansicht = 'haupt'; zeige(hauptHtml()); };
  const codeHtml = (warum = '') => `${kopf}${frag(L('Den Zugangscode erzeugst du auf dateien.family-projekt.de nach der Anmeldung mit dem Hauptcode. Es darf derselbe sein wie für das Portemonnaie.', 'You create the access code at dateien.family-projekt.de after signing in with the main code. It may be the same as for the wallet.'))}</h2><form class="felder" data-form="abg-code"><label>${L('Zugangscode', 'Access code')}<input class="feld" name="c" placeholder="7K4M-P2QX-9TRB" autocomplete="off" autocapitalize="characters" spellcheck="false" required></label><label>${L('Name dieses Geräts', 'Name of this device')}<input class="feld" name="n" maxlength="40" value="${esc(geraetName())}" required autocomplete="off"></label><p class="abg-fehler" role="alert">${esc(warum)}</p><div class="reihe"><button class="knopf akz" type="submit">${L('Beginnen', 'Start')}</button>${zu}</div></form>`;
  const dazuHtml = (warum = '') => `${kopf}</h2><form class="felder" data-form="abg-zahl"><label>${L('Vier Ziffern vom anderen Gerät', 'Four digits from the other device')}<input class="feld abg-zahlfeld" name="z" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off" required></label><label>${L('Name dieses Geräts', 'Name of this device')}<input class="feld" name="n" maxlength="40" value="${esc(geraetName())}" required autocomplete="off"></label><p class="ftext">${L('Deine Rezepte und deine Liste bleiben. Die vom anderen Gerät kommen dazu.', 'Your recipes and your list stay. Those from the other device are added.')}</p><p class="abg-fehler" role="alert">${esc(warum)}</p><div class="reihe"><button class="knopf akz" type="submit">${L('Verbinden', 'Connect')}</button>${zu}</div></form>`;
  /** Prüfzahl auf beiden Geräten vergleichen. */
  const vergleiche = (z) => new Promise((fertig) => { ansicht = 'zahl'; const f = document.querySelector('#fensterort .fenster'); if (!f) { fertig(false); return; } zahlFrage = fertig; f.innerHTML = `${kopf}</h2><p class="ftext">${L('Steht auf dem anderen Gerät dieselbe Zahl?', 'Does the other device show the same number?')}</p><p class="abg-zahl" data-abg-pruef>${esc(z)}</p><div class="reihe"><button class="knopf akz" data-a="abg-gleich">${L('Ja, dieselbe', 'Yes, the same')}</button><button class="knopf" data-a="abg-ungleich">${L('Nein', 'No')}</button></div>`; });
  const antwort = (ja) => { const f = zahlFrage; zahlFrage = null; if (!f) return; const w = document.querySelector('#fensterort .fenster'); if (ja && w) w.innerHTML = `${kopf}</h2><p class="ftext" data-abg-warten>${L('Wird verbunden …', 'Connecting …')}</p>`; f(ja); };
  const eingeschaltet = () => { E().abgleich = true; app.sichern(true); an = false; start(); };
  async function weiteres(nur) {
    ansicht = 'einladen'; zeige(`${kopf}</h2><p class="ftext" data-abg-warten>…</p>`);
    try { const ok = await x.einladen(nur, (n) => { const f = document.querySelector('#fensterort .fenster'); if (f) f.innerHTML = `${kopf}</h2><p class="ftext">${L('Auf dem anderen Gerät: Einstellungen › Sichern › „Mit anderen Geräten abgleichen“ › „Mit einem Gerät verbinden, das schon abgleicht“. Dort diese Zahl eingeben:', 'On the other device: Settings › Backup › “Sync with other devices” › “Connect to a device that already syncs”. Enter this number there:')}</p><p class="abg-zahl" data-abg-nummer>${esc(n)}</p><p class="ftext">${L('Sie gilt fünf Minuten.', 'It is valid for five minutes.')}</p><div class="reihe">${zu}</div>`; }, vergleiche); if (ok) { melde(L('Verbunden', 'Connected')); await jetzt(); if (imFenster) auf(); } else if (imFenster) auf(); }
    catch (f) { if (imFenster) { ansicht = 'fehler'; document.querySelector('#fensterort .fenster').innerHTML = `${kopf}</h2><p class="abg-fehler" role="alert">${esc(fehlerSatz(f))}</p><div class="reihe"><button class="knopf akz" data-a="abg-weiteres">${L('Noch einmal', 'Try again')}</button>${zu}</div>`; } }
  }
  Object.assign(A, {
    'abg-neu': () => { ansicht = 'code'; zeige(codeHtml()); }, 'abg-dazu': () => { ansicht = 'dazu'; zeige(dazuHtml()); },
    'abg-weiteres': () => { ansicht = 'wahl'; zeige(x.lage().buch ? `${kopf}</h2><p class="ftext">${L('Was soll das andere Gerät bekommen?', 'What should the other device get?')}</p><div class="liste">${zeile('abg-alles', 'buch', L('Einkaufsliste und Rezepte', 'Shopping list and recipes'), L('dein eigenes anderes Gerät', 'your own other device'))}${zeile('abg-nur-liste', 'einkauf', L('Nur die Einkaufsliste', 'Only the shopping list'), L('zum Beispiel für jemanden zu Hause', 'for example for someone at home'))}</div><div class="reihe" style="margin-top:10px">${zu}</div>` : ''); if (!x.lage().buch) void weiteres('liste'); },
    'abg-alles': () => void weiteres(), 'abg-nur-liste': () => void weiteres('liste'), 'abg-gleich': () => antwort(true), 'abg-ungleich': () => antwort(false),
    'abg-kasse': async (e) => { const ziel = kasseDa.find((a) => a.app === e?.dataset?.app) || kasseDa[0]; if (kasseLauf || !ziel) return; kasseLauf = true; let neu = false; try { if (!x.lage().liste && !x.lage().buch) { if (!hierApp) throw new Error('ohne App'); await x.beginnenHier(geraetName(), 'handy:' + hierApp); neu = true; } const hier = x.lage().liste?.hier, { liste, server } = await x.uebergeben(); if (!(await kasse('uebergeben', { liste, server, app: ziel.app }))?.ok) throw Object.assign(new Error('nicht angenommen'), hier ? { art: 'aktealt' } : {}); E().ekKasse = ziel.app; app.sichern(true); if (neu) { eingeschaltet(); app.zeichne(); if (imFenster) await auf(); } melde(L('An das Portemonnaie übergeben', 'Passed on to the wallet')); } catch (f) { if (neu) await x.beenden(true).catch(() => {}); melde(fehlerSatz(f).replace('Private Akte', ziel.name)); } finally { kasseLauf = false; } },
    'abg-andere': () => { ansicht = 'andere'; zeige(hauptHtml(true)); },
    'abg-hier': () => { void jetzt({ buch: 'hier' }); }, 'abg-dort': () => { void jetzt({ buch: 'dort' }); }, 'abg-dieses': () => { x.diesesBuch().catch(() => {}); },
    'abg-korb': () => { ansicht = 'korb'; zeige(`${kopf}</h2><p class="ftext">${L('Auf einem anderen Gerät gelöscht, hier noch 30 Tage zurückzuholen:', 'Deleted on another device, can be brought back here for 30 days:')}</p><div class="liste">${x.korb().map((r) => `<div class="zeile abg-korbzeile"><span>${esc(r.name)}<small>${esc(zeit(r.zeit))}</small></span><button class="chip" data-a="abg-zurueck" data-uid="${esc(r.uid)}">${L('Zurückholen', 'Restore')}</button></div>`).join('')}</div><div class="reihe" style="margin-top:10px">${zu}</div>`); },
    'abg-zurueck': async (e) => { const r = await x.zurueck(e.dataset.uid); if (!r) return; const z = app.Z(); if (!z.rezepte.some((y) => y.uid === r.uid)) app.setzeZ({ ...z, rezepte: [...z.rezepte, r] }); app.sichern(); app.zeichne(); melde(fuelle(L('„{0}“ ist wieder da', '“{0}” is back'), r.name)); if (x.korb().length) A['abg-korb'](); else auf(); },
    'abg-ende': () => { ansicht = 'ende'; zeige(`${kopf}</h2><p class="ftext">${L('Rezepte und Liste bleiben auf jedem Gerät.', 'Recipes and list stay on every device.')}</p><div class="reihe"><button class="knopf" data-a="abg-ende-hier">${L('Nur dieses Gerät abmelden', 'Sign off only this device')}</button>${x.lage().liste?.nurGast ? '' : `<button class="knopf rot" data-a="abg-ende-alle">${L('Für alle beenden', 'End for all')}</button>`}${zu}</div>`); },
    'abg-ende-hier': () => void beenden(false), 'abg-ende-alle': () => void beenden(true),
  });
  async function beenden(alle) { try { await x.beenden(alle); ende(); fensterZu(); app.zeichne(); melde(L('Abgleich beendet', 'Syncing ended')); } catch (f) { melde(fehlerSatz(f)); } }
  document.addEventListener('submit', async (ev) => {
    const f = ev.target.dataset?.form; if (f !== 'abg-code' && f !== 'abg-zahl') return; ev.preventDefault();
    const d = new FormData(ev.target), knopf = ev.target.querySelector('[type=submit]'), sag = ev.target.querySelector('.abg-fehler'); if (knopf.disabled) return; knopf.disabled = true; knopf.textContent = L('Einen Moment …', 'One moment …'); if (sag) sag.textContent = '';
    try {
      const kasseNeu = !!x.lage().liste?.hier && kasseDa.find((a) => a.app === E().ekKasse);   /* die Liste zieht auf den Server um: dem Portemonnaie gleich mitgeben */
      if (f === 'abg-code') { await x.beginnen(d.get('c'), d.get('n')); eingeschaltet(); await auf(); app.zeichne(); if (kasseNeu) void A['abg-kasse']({ dataset: kasseNeu }); }
      else { const l = await x.beitreten(String(d.get('z')).trim(), d.get('n'), vergleiche); if (!l) { if (imFenster) zeige(dazuHtml()); return; } eingeschaltet(); app.zeichne(); melde(L('Verbunden', 'Connected')); if (imFenster) await auf(); if (kasseNeu) void A['abg-kasse']({ dataset: kasseNeu }); }
    } catch (e) { if (imFenster) zeige(f === 'abg-code' ? codeHtml(fehlerSatz(e)) : dazuHtml(fehlerSatz(e))); if (f === 'abg-code' && imFenster) { document.querySelector('[data-form=abg-code] [name=c]').value = d.get('c'); } }
  });

  return { auf, start, geaendert, vorWechsel: x.vorWechsel, geoeffnet: x.geoeffnet, umbenannt: x.umbenannt, lage: () => ({ ...x.lage(), stand: kurzStand(), schlecht: schlecht(), dreht }),
    /** Für „Rückgängig“ (`seit`: wann die Meldung kam): trägt danach ein, was seitdem von anderen Geräten kam (true = es war etwas dabei). Der alte Stand kann etwas älter sein als die Meldung: was bis zu fünf Sekunden davor kam, zählt mit, aber nur wo hier seitdem nichts geändert wurde. */
    nachtragen(seit) { let z = app.Z(); for (const y of fremdes) if (y.zeit >= seit - 5000) z = nachtragen(z, y.vor, y.nach, false, y.zeit < seit); if (z === app.Z()) return false; app.setzeZ(z); return true; },
    /** „Aktualisieren“ oben: gleicht mit ab, ohne etwas zu sagen. */
    nebenbei() { if (an) void jetzt(); },
    /** Von Hand (⟳): sagt danach, was war. */
    async jetzt() { const l = await jetzt(), f = l?.liste ? l.liste.fehler : 'listeaus'; if (l?.buch?.frage && !document.querySelector('#fensterort .abg-frage')) auf(); else if (f) melde(fehlerSatz(f)); else if (!imFenster && l?.liste) { const n = Object.keys(E().ekNeu || {}).length; melde(n ? fuelle(L('Abgeglichen · {0} neu auf der Liste', 'Synced · {0} new on the list'), n) : L('Abgeglichen', 'Synced')); } } };
}
