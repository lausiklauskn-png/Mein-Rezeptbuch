// Küchen-Kern · Abgleich: der Ablauf (Klaus 29.12.2026). Hält Einkaufsliste und Rezepte auf mehreren Geräten gleich, über den Briefkasten auf dem eigenen Server.
// Ab Werk aus. Läuft nur, solange die App offen ist.
//  - Zwei Fächer: `liste` und `buch`. Wer nur die Liste teilt, bekommt den Schlüssel des Buchs nie.
//  - Zustand und Merker werden in EINEM Schreiben gespeichert (`schreibe`); beide tragen dasselbe Siegel. Passt es nicht (zweites Fenster, Absturz, altes Buch geöffnet), gilt, was im Heft steht:
//    dann wird hier nichts als gelöscht verstanden. Sonst löschte ein veralteter Stand auf allen Geräten.
//  - Fehlen auf einmal viele Rezepte, fragt die App, bevor es woanders verschwindet (`frage: 'viele'`), ebenso nach „Ersetzen“ (`frage: 'ersetzt'`).
//  - Der Abgleich gehört zu EINEM Buch der Bibliothek. Ist ein anderes offen, ruht er für die Rezepte; die Liste läuft weiter.
import { fest, merken, mischen, wegNehmen, schlank, wert, lebt } from './gleich.mjs';
import { liste, buch, geloescht, teilVon, bilderIn, markenIn } from './kueche.mjs';
import { AbgleichFehler, SERVER, netz, bund, einschliessen, aufschliessen, teilName, verpacken, auspacken, bildVerpacken, bildAuspacken, codeForm, codeKennung, einladen as ladeEin, beitreten as trittBei, zufall, hex, unhex, sha } from './briefkasten.mjs';

const SCHL = (art) => 'abgleich:' + art, TAG = 86400000, WAISE_TAGE = 14, BILD_MAX = 4000000;
export const VIELE_AB = 5;

/** app: { lager, zustand(), setze(z, { art, kopien, weg }), schreibe(dazu) → Zusage (Zustand und `dazu` in einem Schreiben), siegel { liste, buch }, buchName(), kopieName(name, geraet), gemeldet(lage), arten?: { liste, buch } einer App mit anderer Datenform (Mixarium), server?: Vorgabe-Adresse, sperre?: Name } */
export function abgleich(app) {
  const ARTEN = app.arten || { liste, buch };
  const netze = {}, netzVon = (server) => (netze[server] ||= netz(server)), VORGABE = app.server || SERVER, abl = { liste: null, buch: null }, buende = {}, frage = {}, offen = { liste: 1, buch: 1 };   /* nach dem Start einmal nachsehen, was sich hier geändert hat */
  let geladen = false, laeuft = null, nochmal = false, verbindung = null, bilderLauf = null, bilderStand = null;

  // ---------- Bilder: Text ↔ Fingerabdruck ----------
  const hashVon = new Map(), bildVon = new Map();   /* Text → Hash, Hash → Text. Die Texte liegen ohnehin im Zustand; der Browser vergleicht gleiche Texte sofort. */
  const hash = (t) => hashVon.get(t);
  async function hashen() { for (;;) { const z = app.zustand(), neu = [...bilderIn([z.rezepte, z.notizen, z.kategorien?.namen])].filter((t) => !hashVon.has(t)); if (!neu.length) return; for (const t of neu) { const h = (await sha(t)).slice(0, 32); hashVon.set(t, h); bildVon.set(h, t); } } }
  const alleGehasht = () => { const z = app.zustand(); for (const t of bilderIn([z.rezepte, z.notizen, z.kategorien?.namen])) if (!hashVon.has(t)) return false; return true; };
  function aufraeumen() { const z = app.zustand(), da = bilderIn([z.rezepte, z.notizen, z.kategorien?.namen]); for (const [t, h] of hashVon) if (!da.has(t)) { hashVon.delete(t); if (bildVon.get(h) === t) bildVon.delete(h); } }

  // ---------- Ablage ----------
  async function laden() { if (!geladen) { for (const art of Object.keys(ARTEN)) abl[art] = await app.lager.hol(SCHL(art)); geladen = true; } }
  async function frisch(art) { abl[art] = await app.lager.hol(SCHL(art)); return abl[art]; }   /* ein zweites Fenster kann weitergearbeitet haben */
  const bundVon = async (a) => (buende[a.fach] ||= await bund(await aufschliessen(a)));
  /** Zustand, Merker und Siegel zusammen. */
  async function festhalten(...arten) { const alt = { ...app.siegel }, dazu = {}; for (const art of arten) { const s = hex(zufall(6)); abl[art].siegel = s; app.siegel[art] = s; dazu[SCHL(art)] = abl[art]; } try { await app.schreibe(dazu); } catch (e) { Object.assign(app.siegel, alt); throw e; } }

  /** Was hier geändert wurde, bekommt seine Zeit. Läuft ohne Warten, damit niemand dazwischen etwas ändert. Rückgabe: true, wenn etwas neu ist. */
  function lokal(art, a, entscheidung) {
    const A = ARTEN[art], z = app.zustand(), jetzt = Date.now(), flach = A.flach(z, a.heft, a.geraet, { hash, halb: a.halb }), s = app.siegel[art]; let n = 0, gilt = a.siegel === s;
    if (s === 'ersetzt') { if (!entscheidung) { frage[art] = { art: 'ersetzt' }; return null; } gilt = entscheidung === 'hier'; if (!gilt) app.siegel[art] = ''; }
    if (!gilt) for (const id of Object.keys(flach)) if (a.heft[id]) delete flach[id];
    if (gilt) {
      const weg = geloescht(A, flach, a.heft, a.hier), rw = weg.filter((id) => id.startsWith('r:'));
      if (art === 'buch' && rw.length > VIELE_AB && rw.length * 3 > (a.hier || []).filter((id) => id.startsWith('r:')).length && s !== 'ersetzt') {
        if (!entscheidung) { frage[art] = { art: 'viele', zahl: rw.length }; return null; }
        if (entscheidung === 'dort') { a.siegel = ''; delete frage[art]; return lokal(art, a); }
      }
      n += wegNehmen(a.heft, weg, a.geraet, jetzt);
    }
    delete frage[art];
    const zeit = A.zeit(z, jetzt, a.heft, a.erst && a.gast); n += merken(a.heft, flach, a.geraet, zeit);
    const ich = `g:${a.geraet}`; if (wert(a.heft[ich], 'name') !== a.name) n += merken(a.heft, { [ich]: { name: a.name } }, a.geraet, () => jetzt);
    return n > 0;
  }
  /** Das Heft gilt: was darin anders ist als hier, kommt in den Zustand. */
  function anwenden(art, a, kopien) {
    const z = app.zustand(), A = ARTEN[art]; let r;
    if (art === 'liste') r = { zustand: A.anwenden(z, a.heft), halb: {}, fehlt: new Set(), weg: [] }; else r = A.anwenden(z, a.heft, { hash, bild: (h) => bildVon.get(h) });
    const anders = r.zustand !== z; if (anders) app.setze(r.zustand, { art, kopien, weg: r.weg, vorher: z, erst: !!a.erst });
    a.halb = r.halb; a.hier = Object.keys(A.flach(app.zustand(), a.heft, a.geraet, { hash, roh: true })); a.fehlt = r.fehlt.size;
    if (r.weg.length) a.korb = [...r.weg.map((x) => ({ zeit: Date.now(), rezept: x })), ...(a.korb || [])].filter((x) => x.zeit > Date.now() - 30 * TAG).slice(0, 60);
    return anders;
  }
  /** Ein anderes Buch offen? Umbenannt (gleicher Inhalt, passendes Siegel) zählt nicht. */
  function ruht(a) { const n = app.buchName(); if (a.buch === n) return false; if (app.siegel.buch === a.siegel) { a.buch = n; return false; } return true; }

  async function runde(art, entscheidung) {
    const a = await frisch(art); if (!a) return null; const b = await bundVon(a), N = netzVon(a.server);
    if (art === 'buch' && ruht(a)) { a.ruht = true; return a; } a.ruht = false;
    let anders = false, eigenes = false; const v0 = offen[art];
    try {
      if (offen[art] || entscheidung || a.erst || a.siegel !== app.siegel[art]) { await hashen(); eigenes = lokal(art, a, entscheidung); if (eigenes === null) return a; }
      const erzwungen = a.siegel !== app.siegel[art]; if (eigenes || erzwungen) { anders = anwenden(art, a, []) || anders; await festhalten(art); }   /* Änderungen von hier bekommen ihre Zeit, auch ohne Netz */
      for (let versuch = 0; ; versuch++) {
        const da = await N.liste(b), bekannt = a.teile, fern = [], geholt = {}, kaputt = [], meine = new Map(), bildNamen = new Map();
        for (const id of Object.keys(a.heft)) meine.set(teilVon(art, id), 0); meine.set('kern', 0); if (art === 'buch') for (let i = 0; i < 32; i++) meine.set(`r${i}`, 0);
        const namen = new Map(); for (const t of meine.keys()) namen.set(await teilName(b, t), t);
        for (const n of Object.keys(bekannt)) if (!da[n]) delete bekannt[n];   /* fehlt dort etwas, geht es noch einmal hin */
        await gleichzeitig(Object.entries(da).filter(([n, s]) => namen.has(n) && bekannt[n]?.stand !== s), 4, async ([n]) => { const r = await N.holen(b, n); if (!r) return; try { const t = await auspacken(b, n, r.bytes), h = JSON.parse(t); if (!h || typeof h !== 'object') throw 0; geholt[n] = { stand: r.stand, inhalt: await sha(t) }; fern.push(h); } catch { geholt[n] = { stand: r.stand, inhalt: '' }; kaputt.push(n); } });
        if (fern.length) {
          do await hashen(); while (!alleGehasht());
          if (a.erst && art === 'buch') { const z = app.zustand(), g = ARTEN.buch.angleichen(z, Object.assign({}, ...fern)); if (g !== z) { app.setze(g, { art, kopien: [], weg: [], still: true, vorher: z }); a.heft = {}; a.hier = []; } }
          if (lokal(art, a, entscheidung) === null) return a;
          const kopien = [], wer = (g) => [a.heft, ...fern].map((h) => wert(h[`g:${g}`], 'name')).find(Boolean) || ''; for (const h of fern) kopien.push(...mischen(a.heft, h, { kopieName: (n, g) => app.kopieName(n, wer(g)) }).kopien);
          anders = anwenden(art, a, kopien) || anders;
        }
        schlank(a.heft, Date.now()); Object.assign(bekannt, geholt); a.erst = false; if (fern.length || kaputt.length) await festhalten(art);
        const teile = {}; for (const [id, d] of Object.entries(a.heft)) (teile[teilVon(art, id)] ||= {})[id] = d; let streit = false;
        const hinaus = []; for (const [n, t] of namen) if (teile[t] || kaputt.includes(n)) { const inhalt = fest(teile[t] || {}), s = await sha(inhalt); if (bekannt[n]?.inhalt !== s) hinaus.push([n, inhalt, s]); }
        await gleichzeitig(hinaus, 3, async ([n, inhalt, s]) => { const st = await N.legen(b, n, bekannt[n]?.stand || 0, await verpacken(b, n, inhalt)); if (st === null) { streit = true; if (bekannt[n]) bekannt[n].stand = -1; return; } bekannt[n] = { stand: st, inhalt: s }; });
        if (hinaus.length) await app.lager.setz(SCHL(art), a);
        if (!streit) { if (art === 'buch') bilderPlanen(a, b, da, new Set(namen.keys())); break; }
        if (versuch > 6) throw new AbgleichFehler('streit'); await new Promise((r) => setTimeout(r, 150 + Math.random() * 500));
      }
      a.zuletzt = Date.now(); a.fehler = ''; if (offen[art] === v0) offen[art] = 0;
    } catch (e) {
      const f = e instanceof AbgleichFehler ? e.art : (globalThis.console?.warn?.('Abgleich', e), 'unbekannt');
      if (f === 'beendet') { await vergessen(art); return { beendet: true }; } a.fehler = f;
    }
    await app.lager.setz(SCHL(art), a).catch(() => {}); a.neuGeschrieben = anders; return a;
  }

  // ---------- Bilder: nach den Texten, höchstens drei zugleich, nie über mobile Daten ----------
  const mobil = () => { try { return navigator.connection?.type === 'cellular'; } catch { return false; } };
  function bilderPlanen(a, b, da, teile) { bilderLauf ||= bilderRunde(a, b, da, teile).catch(() => {}).finally(() => { bilderLauf = null; melden(); }); }
  async function bilderRunde(a, b, da, teile) {
    const N = netzVon(a.server);
    const soll = markenIn(a.heft), name = new Map(); for (const h of soll) name.set(h, await teilName(b, 'b:' + h)); const alle = new Set(name.values());
    const hoch = [...soll].filter((h) => bildVon.has(h) && !da[name.get(h)] && bildVon.get(h).length * 0.75 < BILD_MAX), runter = [...soll].filter((h) => !bildVon.has(h) && da[name.get(h)]);
    const B = (bilderStand = { hoch: hoch.length, runter: runter.length, wartet: mobil() && hoch.length + runter.length > 0, neu: 0 }); if (hoch.length + runter.length) melden(); if (B.wartet) return;
    await gleichzeitig(runter, 3, async (h) => { const r = await N.holen(b, name.get(h)); if (r) try { const t = await bildAuspacken(b, name.get(h), r.bytes); if ((await sha(t)).slice(0, 32) === h) { bildVon.set(h, t); hashVon.set(t, h); B.neu++; } } catch { /* unlesbar: bleibt offen */ } B.runter--; if (B.neu >= 8) await einsetzen(); melden(); });
    await einsetzen();
    await gleichzeitig(hoch, 3, async (h) => { const t = bildVon.get(h); if (t) await N.legen(b, name.get(h), 0, await bildVerpacken(b, name.get(h), t)); B.hoch--; melden(); });
    /* Bilder, die niemand mehr braucht, räumt erst nach zwei Wochen jemand weg; braucht sie doch wieder einer, schickt er sie neu. */
    const jetzt = Date.now(), w = a.waisen || {}, neu = {}; for (const n of Object.keys(da)) if (!teile.has(n) && !alle.has(n)) { neu[n] = w[n] || jetzt; if (jetzt - neu[n] > WAISE_TAGE * TAG && await N.teilWeg(b, n, da[n]).catch(() => false)) delete neu[n]; } if (fest(neu) !== fest(w)) await allein(async () => { const x = await frisch('buch'); if (x) { x.waisen = neu; await app.lager.setz(SCHL('buch'), x); } }); aufraeumen();
    async function einsetzen() { if (!B.neu) return; B.neu = 0; await allein(async () => { const x = await frisch('buch'); if (!x || ruht(x)) return; do await hashen(); while (!alleGehasht()); if (lokal('buch', x) === null) return; const an = anwenden('buch', x, []); await festhalten('buch'); if (an) melden({ bilder: true }); }); }
  }

  // ---------- Takt ----------
  /** Nie zwei Runden zugleich, auch nicht aus zwei Fenstern. */
  const allein = (tun) => { const l = globalThis.navigator?.locks; return l ? l.request('kueche-abgleich-' + (app.sperre || ''), tun) : (allein.kette = (allein.kette || Promise.resolve()).then(tun, tun)); };
  const lage = () => { const L = (a, art) => (a ? { an: true, name: a.name, zuletzt: a.zuletzt || 0, fehler: a.fehler || '', ruht: !!a.ruht, buch: a.buch || '', frage: frage[art] || null, bilder: art === 'buch' ? bilderStand : null, fehlt: a.fehlt || 0, korb: (a.korb || []).length, geraete: Object.keys(a.heft).filter((id) => id.startsWith('g:') && lebt(a.heft[id])).map((id) => ({ name: String(wert(a.heft[id], 'name') || ''), ich: id === `g:${a.geraet}` })) } : null); return { liste: L(abl.liste, 'liste'), buch: L(abl.buch, 'buch'), laeuft: !!laeuft }; };
  const melden = (mehr = {}) => { try { app.gemeldet({ ...lage(), ...mehr }); } catch { /* eine Anzeige hält den Abgleich nicht an */ } };
  async function eineRunde(entscheidungen = {}) { return allein(async () => { let anders = false, beendet = ''; for (const art of Object.keys(ARTEN)) { if (!(await frisch(art))) continue; const a = await runde(art, entscheidungen[art]); if (a?.beendet) beendet = art; else if (a) { abl[art] = a; anders = anders || a.neuGeschrieben; delete a.neuGeschrieben; } } return { anders, beendet }; }); }
  function jetzt(entscheidungen) {
    if (laeuft) { nochmal = nochmal || entscheidungen || true; return laeuft; }
    laeuft = laden().then(() => { melden({ laeuft: true }); return eineRunde(entscheidungen); }).then((r) => { laeuft = null; melden(r); const n = nochmal; nochmal = false; if (n) void jetzt(n === true ? undefined : n); return lage(); }, (e) => { laeuft = null; nochmal = false; throw e; });
    return laeuft;
  }

  // ---------- Einrichten ----------
  async function vergessen(art) { abl[art] = null; delete frage[art]; delete app.siegel[art]; await app.lager.weg(SCHL(art)); }
  const neueAblage = async (art, geheim, name, server) => ({ server, fach: (await bund(geheim)).fach, ...(await einschliessen(geheim)), geraet: hex(zufall(8)), name: String(name || '').trim().slice(0, 40) || '?', heft: {}, teile: {}, hier: [], halb: {}, erst: true, siegel: '', zuletzt: 0, fehler: '', ...(art === 'buch' ? { buch: app.buchName(), korb: [] } : {}) });
  async function annehmen(geheimnisse, name, server, gast = false) { for (const art of Object.keys(ARTEN)) if (geheimnisse[art]) { const a = await neueAblage(art, geheimnisse[art], name, server); a.gast = gast; offen[art]++; abl[art] = a; app.siegel[art] = ''; await festhalten(art); } }

  return {
    jetzt, lage, laden: async () => { await laden(); return lage(); }, codeForm,
    an: () => !!(abl.liste || abl.buch),
    /** Hier wurde etwas geändert (die App ruft es beim Speichern). */
    geaendert() { offen.liste++; offen.buch++; },
    /** Vor dem Wechsel auf ein anderes Buch: was hier zuletzt geändert wurde, bekommt noch seine Zeit. */
    vorWechsel: () => allein(async () => { const a = await frisch('buch'); if (!a || ruht(a)) return; do await hashen(); while (!alleGehasht()); if (lokal('buch', a)) await festhalten('buch'); }),
    /** Erstes Gerät: mit dem Zugangscode beide Fächer anlegen. */
    async beginnen(code, name, server = VORGABE) {
      const N = netzVon(server);
      const c = codeForm(code); if (!c) nein('codeform'); const k = await codeKennung(c), g = { liste: zufall(32), buch: zufall(32) }, bl = await bund(g.liste); await N.anlegen(k, bl);
      try { await N.anlegen(k, await bund(g.buch)); } catch (e) { await N.beenden(bl).catch(() => {}); throw e; }
      await allein(() => annehmen(g, name, server)); return jetzt();
    },
    /** Weiteres Gerät dazuholen. nur: 'liste' gibt nur die Einkaufsliste weiter. */
    async einladen(nur, zeige, fragen) {
      await jetzt(); const l = abl.liste; if (!l) nein('aus'); if (l.fehler) nein(l.fehler); if (nur !== 'liste' && !abl.buch) nein('aus');
      const v = (verbindung = { ende: false }), paket = { v: 1, liste: hex(await aufschliessen(l)), ...(nur !== 'liste' ? { buch: hex(await aufschliessen(abl.buch)) } : {}) };
      return ladeEin(netzVon(l.server), await bundVon(l), paket, { zeige, frage: fragen, v, takt: app.takt });
    },
    async beitreten(nummer, name, fragen, server = VORGABE) {
      const N = netzVon(server), v = (verbindung = { ende: false }), d = await trittBei(N, nummer, { frage: fragen, v, takt: app.takt }); if (!d) return null;
      if (d.v !== 1 || !/^[0-9a-f]{64}$/.test(d.liste) || (d.buch && !/^[0-9a-f]{64}$/.test(d.buch))) nein('fassung');
      await allein(() => annehmen({ liste: unhex(d.liste), ...(d.buch ? { buch: unhex(d.buch) } : {}) }, name, server, true)); return jetzt();
    },
    abbrechen() { if (verbindung) verbindung.ende = true; },
    /** Antwort auf „viele gelöscht“ oder „Buch ersetzt“: 'hier' = so gilt es überall, 'dort' = zurückholen. */
    entscheiden: (was) => jetzt({ buch: was }),
    /** Das gerade offene Buch abgleichen statt des bisherigen: seine Rezepte kommen dazu, gelöscht wird nichts. */
    diesesBuch: () => allein(async () => { const a = await frisch('buch'); if (a) { a.buch = app.buchName(); app.siegel.buch = ''; a.siegel = '-'; await app.lager.setz(SCHL('buch'), a); } }).then(() => jetzt()),
    korb: () => (abl.buch?.korb || []).map((x) => ({ zeit: x.zeit, uid: x.rezept.uid, name: x.rezept.name })),
    /** Ein anderswo gelöschtes Rezept zurückholen: es ist dann überall wieder da. */
    async zurueck(uid) { const r = await allein(async () => { const a = await frisch('buch'), x = a?.korb?.find((y) => y.rezept.uid === uid); if (!x) return null; a.korb = a.korb.filter((y) => y !== x); await app.lager.setz(SCHL('buch'), a); return x.rezept; }); return r; },
    /** Nur dieses Gerät abmelden, oder für alle beenden (dann ist auf dem Server nichts mehr). Rezepte und Liste bleiben überall. */
    async beenden(alle) {
      if (!alle) await jetzt().catch(() => {});
      await allein(async () => { for (const art of Object.keys(ARTEN)) { const a = await frisch(art); if (!a) continue; const b = await bundVon(a), N = netzVon(a.server);
        if (alle) await N.beenden(b);
        else if (!a.fehler) { const n = await teilName(b, 'kern'), kern = Object.fromEntries(Object.entries(a.heft).filter(([id]) => teilVon(art, id) === 'kern')); wegNehmen(kern, [`g:${a.geraet}`], a.geraet, Date.now()); await N.legen(b, n, a.teile[n]?.stand || 0, await verpacken(b, n, fest(kern))).catch(() => {}); }
        await vergessen(art); } });
      melden();
    },
    /** Für die App: steht etwas aus, das noch nicht hinaus ist? */
    offen: () => offen.liste + offen.buch,
    /** Wartet, bis die Bilder dieser Runde durch sind. */
    bilder: async () => { while (bilderLauf) await bilderLauf; },
  };
}
const nein = (art) => { throw new AbgleichFehler(art); };
async function gleichzeitig(l, n, tun) { const r = [...l]; let fehler = null; await Promise.all(Array.from({ length: Math.min(n, r.length) }, async () => { while (r.length && !fehler) try { await tun(r.shift()); } catch (e) { fehler = e; } })); if (fehler) throw fehler; }
