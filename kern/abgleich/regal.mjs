// Küchen-Kern · Regal: Bücher auf dem Server, gemeinsam mit Freunden (Klaus 29.12.2026: „feste Rezepte, die in der Bibliothek sind … über das Plus … jeder fügt etwas hinzu, dann sind beide drin“).
// Etwas anderes als der Abgleich eigener Geräte (abgleich.mjs): diese Bücher bleiben auf dem Server liegen, und hinaus geht nur, was jemand mit „Aktualisieren“ hinausschickt.
//  - EIN Fach je Kreis (`bleibt` auf dem Server). Darin ein Verzeichnis (Teil `regal`) und je Buch dieselben Teile wie beim Abgleich (`kern`, `r0`…`r31`, je Bild einer), jedes Buch mit eigenem
//    Schlüssel aus dem Schlüssel des Kreises. Erkannt wird ein Buch an seiner Kennung, nie am Namen.
//  - Zusammengeführt wird mit gleich.mjs: Neues von beiden bleibt, haben zwei denselben Rezepttext geändert, bleiben beide Fassungen.
//  - ⛔ Was hier fehlt, löscht auf dem Server nie etwas: es wird nur hier nicht mehr gezeigt (`weg`). Für alle gelöscht wird nur ausdrücklich (`fuerAlleWeg`), und wer es hatte, kann es 30 Tage zurückholen (`korb`).
//    Kürzt jemand sein Buch von zehn Rezepten auf eines, bleiben im gemeinsamen zehn.
//  - ⛔ Ein älterer Stand (eine zurückgeholte Sicherung) gilt nie als Änderung: ist ein Rezept hier älter als beim letzten Mal (`mod`), kommt sein Text höchstens als zweite Fassung dazu.
//  - Persönliches geht nie hinaus (`app.privat`: Sterne, Kosten, Wochenplan, Notizen).
//  - Zustand und Merker werden in EINEM Schreiben gespeichert; nach jedem Warten gilt der Zustand als neu (`bereit`), und ist inzwischen ein anderes Buch offen, fasst die Runde nichts mehr an.
import { fest, mischen, nachholen, wegNehmen, schlank, lebt, wert, offenAus, merken } from './gleich.mjs';
import { buch, teilVon, bilderIn, markenIn, grundAus } from './kueche.mjs';
import { AbgleichFehler, SERVER, netz, bund, unterBund, einschliessen, aufschliessen, teilName, verpacken, auspacken, bildVerpacken, bildAuspacken, codeKennung, zugangLesen, serverForm, zufall, hex, unhex, sha } from './briefkasten.mjs';

const REGAL = 'regal', LINK = (id) => 'regal:b:' + id, LISTE = 'regal:buecher', TAG = 86400000, BILD_MAX = 4000000, NAME_MAX = 80;
const nein = (art) => { throw new AbgleichFehler(art); };
const b64url = (t) => btoa(String.fromCharCode(...new TextEncoder().encode(t))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64url = (t) => new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));
async function gleichzeitig(l, n, tun) { const r = [...l]; let fehler = null; await Promise.all(Array.from({ length: Math.min(n, r.length) }, async () => { while (r.length && !fehler) try { await tun(r.shift()); } catch (e) { fehler = e; } })); if (fehler) throw fehler; }

/** Eine Einladung aus einem Text lesen: { geheim, server, titel } oder null. */
export function einladungLesen(t) {
  const m = /buecher=([A-Za-z0-9_-]{40,})/.exec(String(t || '')); if (!m) return null;
  try { const d = JSON.parse(unb64url(m[1])), server = d.s ? serverForm(d.s) : SERVER; return d.v === 1 && /^[0-9a-f]{64}$/.test(d.k) && server ? { geheim: d.k, server, titel: String(d.t || '').slice(0, NAME_MAX) } : null; } catch { return null; }
}

/** app: { lager, zustand(), setze(z, info), schreibe(dazu), buchName(), kopieName(name, von), adresse (Seite der App, für den Einladungslink), art? (Datenform, sonst Rezepte), privat: { dinge: RegExp, felder: [] }, server?, sperre? } */
export function regal(app) {
  const B = app.art || buch, netze = {}, netzVon = (s) => (netze[s] ||= netz(s)), privat = { dinge: app.privat?.dinge || /^[tn]:/, felder: new Set(app.privat?.felder || ['rating', 'kosten']) };
  const hashVon = new Map(), bildVon = new Map(), hash = (t) => hashVon.get(t);
  let R = null, links = {}, geladen = null;   /* R: der Kreis; links: { kennung: buchname } der Bücher, die es hier gibt */

  const bilderVon = (z) => bilderIn([z.rezepte, z.notizen, z.kategorien?.namen]);
  async function bereit() { for (;;) { const neu = [...bilderVon(app.zustand())].filter((t) => !hashVon.has(t)); if (!neu.length) return; for (const t of neu) { const h = (await sha(t)).slice(0, 32); hashVon.set(t, h); bildVon.set(h, t); } } }
  function aufraeumen() { const da = bilderVon(app.zustand()); for (const [t, h] of hashVon) if (!da.has(t)) { hashVon.delete(t); if (bildVon.get(h) === t) bildVon.delete(h); } }
  const laden = () => (geladen ||= (async () => { R = await app.lager.hol(REGAL); links = (await app.lager.hol(LISTE)) || {}; })());
  const allein = (tun) => { const l = globalThis.navigator?.locks, k = 'kueche-regal-' + (app.sperre || ''), los = async () => { geladen = null; await laden(); return tun(); }; return l ? l.request(k, los) : (allein.kette = (allein.kette || Promise.resolve()).then(los, los)); };
  const linkVon = (name) => Object.keys(links).find((id) => links[id].toLowerCase() === String(name || '').toLowerCase()) || null;
  let buende = {}; const kreis = async () => (buende[R.fach] ||= { geheim: await aufschliessen(R), oben: null, je: {} }), oben = async () => { const k = await kreis(); return (k.oben ||= await bund(k.geheim)); }, je = async (id) => { const k = await kreis(); return (k.je[id] ||= await unterBund(k.geheim, 'buch:' + id)); };

  // ---------- Hier ↔ Heft ----------
  const ohnePrivat = (flach) => { const aus = {}; for (const [id, d] of Object.entries(flach)) if (!privat.dinge.test(id)) aus[id] = Object.fromEntries(Object.entries(d).filter(([f]) => !privat.felder.has(f))); return aus; };
  const flachRoh = (l, z) => B.flach(z, l.heft, l.geraet, { hash, roh: true });
  const alt = (r, l) => { const m = Date.parse(l.mod[r.uid]), n = Date.parse(r.modified); return Number.isFinite(m) && Number.isFinite(n) && n < m; };
  /** Was hier geändert wurde, kommt ins Heft. Ohne Warten. */
  function lokal(l) {
    const z = app.zustand(), flach = ohnePrivat(flachRoh(l, z)), grund = grundAus(l), hier = new Set(l.hier);
    for (const id of Object.keys(flach)) if (!hier.has(id) && lebt(l.heft[id])) grund.flach[id] = {};   /* hier (wieder) da, ohne den gemeinsamen Stand zu kennen: unterscheidet sich der Text, bleiben beide */
    for (const r of z.rezepte || []) { const id = `r:${r.uid}`; if (flach[id] && grund.flach[id] && lebt(l.heft[id]) && alt(r, l)) { delete grund.fas[id]; flach[id] = { ...grund.flach[id], ...offenAus(l.heft[id]), i: flach[id].i }; } }
    l.weg = [...new Set([...l.weg, ...l.hier.filter((id) => B.loeschbar.test(id))])].filter((id) => !flach[id] && lebt(l.heft[id]));
    const m = nachholen(l.heft, grund, flach, l.geraet, Date.now(), { loeschbar: null, kopieName: (n, g) => app.kopieName(n, wert(l.heft[`g:${g}`], 'name') || '') });
    if (wert(l.heft[`g:${l.geraet}`], 'name') !== R.name) merken(l.heft, { [`g:${l.geraet}`]: { name: R.name } }, l.geraet, () => Date.now());
    return m;
  }
  /** Das Heft gilt, bis auf das, was hier weggenommen wurde, und das Persönliche, das nur hier steht. */
  function anwenden(l, kopien) {
    const z = app.zustand(), roh = flachRoh(l, z), weg = new Set(l.weg), h = {};
    for (const [id, d] of Object.entries(l.heft)) if (!weg.has(id)) h[id] = d;
    for (const [id, d] of Object.entries(roh)) { if (privat.dinge.test(id)) h[id] = Object.fromEntries(Object.entries(d).map(([f, w]) => [f, [w, 1, '']])); else if (h[id] && lebt(h[id])) for (const f of privat.felder) if (d[f] !== undefined) h[id] = { ...h[id], [f]: [d[f], 1, ''] }; }
    const r = B.anwenden(z, h, { hash, bild: (x) => bildVon.get(x) }), vor = new Map((z.rezepte || []).map((x) => [x.uid, x])), neu = [], anders = [];
    if (r.zustand !== z) { for (const x of r.zustand.rezepte) { const a = vor.get(x.uid); if (!a) neu.push(x.name); else if (a !== x && fest(B.flach({ rezepte: [a] }, {}, '', { hash, roh: true })[`r:${x.uid}`]?.i) !== fest(l.heft[`r:${x.uid}`]?.i?.[0])) anders.push(x.name); } app.setze(r.zustand, { kopien, weg: r.weg }); }
    l.halb = r.halb; l.fehlt = [...r.fehlt]; const z2 = app.zustand(); l.hier = Object.keys(ohnePrivat(flachRoh(l, z2))); l.mod = Object.fromEntries((z2.rezepte || []).filter((x) => x.modified).map((x) => [x.uid, x.modified]));
    if (r.weg.length) l.korb = [...r.weg.map((x) => ({ zeit: Date.now(), rezept: x })), ...(l.korb || [])];
    l.korb = (l.korb || []).filter((x) => x.zeit > Date.now() - 30 * TAG);
    return { neu, anders, weg: r.weg.map((x) => x.name) };
  }

  // ---------- Verzeichnis ----------
  const eintraege = () => Object.entries(R.heft).filter(([id, d]) => id.startsWith('b:') && lebt(d)).map(([id, d]) => ({ id: id.slice(2), ...offenAus(d) })).filter((x) => x.n).map((x) => ({ id: x.id, name: String(x.n), anzahl: Number(x.a) || 0, von: String(x.v || ''), zeit: Number(x.z) || 0, hier: links[x.id] || null, neu: R.gesehen[x.id] !== x.z })).sort((a, b) => a.name.localeCompare(b.name));
  async function verzeichnisHolen(da) {
    const o = await oben(), n = await teilName(o, 'regal'); if (!da[n] || R.teil?.stand === da[n]) { if (!da[n]) R.teil = null; return n; }
    const r = await netzVon(R.server).holen(o, n); if (!r) return n; const t = await auspacken(o, n, r.bytes); mischen(R.heft, JSON.parse(t)); if (R.heft.r) R.titel = String(wert(R.heft.r, 'n') || R.titel); R.teil = { stand: r.stand, inhalt: await sha(t) }; await app.lager.setz(REGAL, R); return n;
  }
  /** Das Verzeichnis ändern und hinlegen; war jemand schneller, erst lesen. */
  async function verzeichnis(tun) {
    const o = await oben(), N = netzVon(R.server);
    for (let i = 0; i < 8; i++) { const da = await N.liste(o), n = await verzeichnisHolen(da); tun(); const t = fest(R.heft), s = await sha(t); if (R.teil?.inhalt === s) return; const st = await N.legen(o, n, R.teil?.stand || 0, await verpacken(o, n, t)); if (st !== null) { R.teil = { stand: st, inhalt: s }; await app.lager.setz(REGAL, R); return; } R.teil = null; await new Promise((r) => setTimeout(r, 100 + Math.random() * 300)); }
    nein('streit');
  }

  // ---------- Ein Buch ----------
  const TEILE = ['kern', ...Array.from({ length: 32 }, (_, i) => `r${i}`)];
  async function festhalten(id, l) { await app.schreibe({ [LINK(id)]: l }); }
  /** Das offene Buch: Neues hereinholen, mit `hinaus` auch das Eigene hinausschicken. */
  async function runde(id, hinaus) {
    const l = await app.lager.hol(LINK(id)); if (!l) return null; const name = links[id], anderes = () => app.buchName().toLowerCase() !== name.toLowerCase(), aus = { neu: [], anders: [], weg: [], kopien: [], hinaus: 0, name };
    const sammle = (x) => { for (const k of ['neu', 'anders', 'weg']) for (const n of x[k]) if (!aus[k].includes(n)) aus[k].push(n); };
    const N = netzVon(R.server), b = await je(id), namen = new Map(); for (const t of TEILE) namen.set(await teilName(b, t), t);
    for (let versuch = 0; ; versuch++) {
      const da = await N.liste(b); await verzeichnisHolen(da); const e = R.heft[`b:${id}`];
      if (e && !lebt(e)) return { ...aus, entfernt: true };
      const fern = [], geholt = {}, fremdNeu = (n) => da[n] !== undefined && l.teile[n]?.stand !== da[n];
      for (const n of Object.keys(l.teile)) if (da[n] === undefined) delete l.teile[n];
      await gleichzeitig([...namen.keys()].filter(fremdNeu), 4, async (n) => { const r = await N.holen(b, n); if (!r) return; const t = await auspacken(b, n, r.bytes).catch(() => nein('unlesbar')); geholt[n] = { stand: r.stand, inhalt: await sha(t) }; fern.push(JSON.parse(t)); });   /* unlesbar heißt aufhören, nie überschreiben */
      await bereit(); if (anderes()) return { ...aus, gewechselt: true };
      const eigen = lokal(l), kopien = [...eigen.kopien], kn = (n, g) => app.kopieName(n, [l.heft, ...fern].map((x) => wert(x[`g:${g}`], 'name')).find(Boolean) || '');
      for (const h of fern) kopien.push(...mischen(l.heft, h, { kopieName: kn, beleben: B.beleben }).kopien);
      schlank(l.heft, Date.now()); aus.kopien.push(...kopien.map((k) => k.name)); sammle(anwenden(l, kopien)); Object.assign(l.teile, geholt); await festhalten(id, l);
      // Bilder herein, dann noch einmal einsetzen (inzwischen kann hier jemand weitergearbeitet haben)
      const zeigen = new Set(l.fehlt), neueBilder = []; await gleichzeitig([...zeigen], 3, async (h) => { const n = await teilName(b, 'b:' + h); if (da[n] === undefined) return; const r = await N.holen(b, n); if (!r) return; try { const t = await bildAuspacken(b, n, r.bytes); if ((await sha(t)).slice(0, 32) === h) { bildVon.set(h, t); hashVon.set(t, h); neueBilder.push(h); } } catch { /* kaputt angekommen: das Bild fehlt eben */ } });
      if (neueBilder.length) { await bereit(); if (anderes()) return { ...aus, gewechselt: true }; const k = lokal(l).kopien; sammle(anwenden(l, k)); await festhalten(id, l); }
      const teile = {}; for (const t of TEILE) teile[t] = {}; for (const [ding, d] of Object.entries(l.heft)) teile[teilVon('buch', ding)][ding] = d;
      const offen = []; for (const [n, t] of namen) { const inhalt = fest(teile[t]), s = await sha(inhalt); if (l.teile[n]?.inhalt !== s && !(inhalt === '{}' && da[n] === undefined)) offen.push([n, inhalt, s]); }
      l.offen = offen.length > 0; let streit = false, hin = 0;
      if (hinaus && offen.length) {
        const bilder = []; for (const h of markenIn(l.heft)) if (bildVon.has(h)) { const n = await teilName(b, 'b:' + h); if (da[n] === undefined) bilder.push([n, bildVon.get(h)]); }
        aus.zuGross = bilder.filter(([, t]) => t.length * 0.75 >= BILD_MAX).length;
        await gleichzeitig(bilder.filter(([, t]) => t.length * 0.75 < BILD_MAX), 3, async ([n, t]) => { await N.legen(b, n, 0, await bildVerpacken(b, n, t)); });   /* erst die Bilder, dann der Text: sonst sähen andere ein Rezept ohne Bild */
        await gleichzeitig(offen, 3, async ([n, inhalt, s]) => { const st = await N.legen(b, n, l.teile[n]?.stand || 0, await verpacken(b, n, inhalt)); if (st === null) { streit = true; delete l.teile[n]; return; } l.teile[n] = { stand: st, inhalt: s }; hin++; });
        aus.hinaus += hin; if (!streit) l.offen = false;
      }
      await app.lager.setz(LINK(id), l);
      if (streit) { if (versuch > 6) nein('streit'); await new Promise((r) => setTimeout(r, 150 + Math.random() * 400)); continue; }
      if (hin || (hinaus && !e)) { const z = Date.now(), a = Object.entries(l.heft).filter(([d, x]) => d.startsWith('r:') && lebt(x)).length; await verzeichnis(() => { const alt2 = offenAus(R.heft[`b:${id}`] || {}); if (R.heft[`b:${id}`] && !lebt(R.heft[`b:${id}`])) return; merken(R.heft, { [`b:${id}`]: { n: alt2.n || l.titel || name, a, v: R.name, z } }, R.geraet, () => z); }); }
      R.gesehen[id] = wert(R.heft[`b:${id}`], 'z'); await app.lager.setz(REGAL, R); aus.offen = l.offen; aus.versteckt = l.weg.filter((x) => x.startsWith('r:')).length; aufraeumen(); return aus;
    }
  }
  const linkNeu = (titel) => ({ titel, geraet: hex(zufall(8)), heft: {}, hier: [], halb: {}, fehlt: [], weg: [], mod: {}, teile: {}, korb: [], offen: true });
  async function aufnehmen(geheim, server, titel, name, besitz) { R = { v: 1, server, fach: (await bund(geheim)).fach, ...(await einschliessen(geheim)), geraet: hex(zufall(8)), name: String(name || '').trim().slice(0, 40) || '?', titel, heft: {}, gesehen: {}, teil: null, ...(besitz ? { besitz } : {}) }; links = {}; buende = {}; await app.lager.setz(REGAL, R); await app.lager.setz(LISTE, links); }
  const muss = () => R || nein('keinregal');
  const einBuch = async (name, tun) => { const id = linkVon(name); if (!id) return null; const l = await app.lager.hol(LINK(id)); return l ? tun(l, id) : null; };
  async function loesen(name) { const id = linkVon(name); if (!id) return false; delete links[id]; await app.lager.setz(LISTE, links); await app.lager.weg(LINK(id)); return true; }

  return {
    laden: async () => { await laden(); return !!R; }, an: () => !!R, lage: () => (R ? { titel: R.titel, name: R.name, server: R.server, mein: !!R.besitz, buecher: eintraege() } : null),
    /** Gehört dieses Buch der Bibliothek zu einem auf dem Server? */
    verbunden: (name) => !!linkVon(name),
    /** Ein Regal anlegen: mit dem Zugangscode (oder der Einladung) von der Datei-Post. */
    anlegen: (eingabe, titel, name, server) => allein(async () => { if (R) nein('schonda'); const g = zugangLesen(eingabe) || nein('codeform'), s = g.server || server || app.server || SERVER, geheim = zufall(32), besitz = hex(zufall(32)), b = await bund(geheim), N = netzVon(s); await N.anlegenBleibt(await codeKennung(g.code), b, besitz); await aufnehmen(geheim, s, String(titel || '').trim().slice(0, NAME_MAX), name, besitz); await verzeichnis(() => merken(R.heft, { r: { n: R.titel } }, R.geraet, () => Date.now())); }),
    /** Der Link für Freunde. Er trägt den Schlüssel hinter dem `#`: den bekommt kein Server zu sehen. */
    async einladung() { await laden(); muss(); const k = await kreis(); return `${app.adresse}#buecher=${b64url(JSON.stringify({ v: 1, k: hex(k.geheim), ...(R.server === SERVER ? {} : { s: R.server }), t: R.titel }))}`; },
    beitreten: (text, name) => allein(async () => { const e = einladungLesen(text) || nein('einladung'), geheim = unhex(e.geheim), b = await bund(geheim); if (R && R.fach === b.fach) return; if (R) nein('schonda'); await netzVon(e.server).liste(b); await aufnehmen(geheim, e.server, e.titel, name); await verzeichnisHolen(await netzVon(R.server).liste(await oben())); }),
    /** Nachsehen, was auf dem Server liegt. */
    buecher: () => allein(async () => { muss(); await verzeichnisHolen(await netzVon(R.server).liste(await oben())); return eintraege(); }),
    /** Das offene Buch auf den Server legen. */
    hinauf: (titel) => allein(async () => { muss(); const name = app.buchName() || nein('keinbuch'); if (linkVon(name)) nein('schonda'); const id = hex(zufall(8)); await app.lager.setz(LINK(id), linkNeu(String(titel || name).slice(0, NAME_MAX))); links[id] = name; await app.lager.setz(LISTE, links); return runde(id, true); }),
    /** Ein Buch vom Server gehört ab jetzt zum offenen (leeren) Buch `name` und füllt es. */
    herein: (id) => allein(async () => { muss(); const name = app.buchName() || nein('keinbuch'), e = eintraege().find((x) => x.id === id) || nein('buchweg'); if (linkVon(name) || links[id]) nein('schonda'); await app.lager.setz(LINK(id), linkNeu(e.name)); links[id] = name; await app.lager.setz(LISTE, links); return runde(id, false); }),
    /** „Aktualisieren“ (hinaus: auch das Eigene) oder beim Öffnen (nur herein). null = das offene Buch liegt nicht auf dem Server. */
    aktualisieren: (hinaus) => allein(async () => { if (!R) return null; const id = linkVon(app.buchName()); if (!id) { await verzeichnisHolen(await netzVon(R.server).liste(await oben())); return null; } const r = await runde(id, hinaus); if (r?.entfernt) await loesen(r.name); return r; }),
    /** Umbenannt: ein eigenes Buch, ohne Verbindung zum gemeinsamen. */
    loesen: (name) => allein(() => loesen(name)),
    /** Was hier weggenommen wurde, im gemeinsamen Buch aber steht; und was für alle gelöscht wurde und hier noch zurückzuholen ist. */
    entfernt: async (name) => { await laden(); return (await einBuch(name, (l) => ({ versteckt: l.weg.filter((id) => id.startsWith('r:')).map((id) => ({ uid: id.slice(2), name: String(wert(l.heft[id], 'i')?.name || '') })), korb: l.korb.map((x) => ({ uid: x.rezept.uid, name: x.rezept.name, zeit: x.zeit })) }))) || { versteckt: [], korb: [] }; },
    /** Wieder zeigen, was hier weggenommen war. */
    zeigen: (uids) => allein(async () => { const id = linkVon(app.buchName()); if (!id) return null; const l = await app.lager.hol(LINK(id)); await bereit(); lokal(l); l.weg = l.weg.filter((x) => !uids.includes(x.slice(2))); const r = anwenden(l, []); await festhalten(id, l); return r; }),
    /** Aus dem Korb: für alle gelöscht, hier wieder da. Mit dem nächsten „Aktualisieren“ ist es auch für die anderen wieder da. */
    ausDemKorb: (uid) => allein(async () => { const id = linkVon(app.buchName()); if (!id) return null; const l = await app.lager.hol(LINK(id)), x = l.korb.find((y) => y.rezept.uid === uid); if (!x) return null; l.korb = l.korb.filter((y) => y !== x); const z = app.zustand(); if (!z.rezepte.some((r) => r.uid === uid)) app.setze({ ...z, rezepte: [...z.rezepte, x.rezept] }, { kopien: [], weg: [] }); await festhalten(id, l); return x.rezept; }),
    /** Ausdrücklich für alle löschen (nur, was hier schon weggenommen ist). */
    fuerAlleWeg: (uids) => allein(async () => { const id = linkVon(app.buchName()); if (!id) return null; const l = await app.lager.hol(LINK(id)); await bereit(); lokal(l); const ids = uids.map((u) => `r:${u}`).filter((x) => l.weg.includes(x)); wegNehmen(l.heft, ids, l.geraet, Date.now()); l.weg = l.weg.filter((x) => !ids.includes(x)); l.hier = l.hier.filter((x) => !ids.includes(x)); await app.lager.setz(LINK(id), l); return runde(id, true); }),
    /** Ein Buch vom Server nehmen: für alle, die Bücher auf den Geräten bleiben. 30 Tage lang lässt es sich zurücklegen. */
    vomServer: (id) => allein(async () => { muss(); await verzeichnis(() => wegNehmen(R.heft, [`b:${id}`], R.geraet, Date.now())); if (links[id]) await loesen(links[id]); }),
    /** Nur hier abmelden, oder (wer es angelegt hat) für alle beenden. Die Bücher in der Bibliothek bleiben. */
    beenden: (alle) => allein(async () => { muss(); if (alle) { if (!R.besitz) nein('besitz'); await netzVon(R.server).beenden(await oben(), R.besitz); } for (const id of Object.keys(links)) await app.lager.weg(LINK(id)); await app.lager.weg(REGAL); await app.lager.weg(LISTE); R = null; links = {}; buende = {}; }),
  };
}
