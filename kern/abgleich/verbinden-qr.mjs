// Aus lausiklauskn-png/Meine-Familienakte lib/verbinden-qr.ts, nur die Typangaben fehlen. Nie von Hand ändern, nur über tools/verbinden-qr-nachziehen.mjs.
/** Geräte verbinden mit einem QR-Code (2.28.164, Klaus 01.01.2027: „egal, welches zeigt und welches scannt“). Ein Gerät zeigt das Bild, das andere liest es; wer schon verbunden ist, gibt dem anderen den Zugang.
 * Reine Rechnung und Ablauf, ohne Oberfläche und Speicher: für alle Apps gleich. Serverteil: Datei-Post `treffen.mjs`.
 *
 * ⛔ Regeln: Im Bild steht nur ein gewürfelter Schlüssel, nie ein Zugang, Code oder Name. Es gilt einmal und drei Minuten, danach ist für das Treffen zehn Minuten Zeit. Wer das Bild nur abfotografiert, bekommt nichts: übergeben wird erst nach dem Ja am GEBENDEN Gerät, auf
 * beiden steht dieselbe Prüfzahl (am gebenden wird sie ABGETIPPT, am nehmenden bestätigt: wer keine Zahl sieht, darf nicht zufällig richtig liegen; und wer schneller war als das eigene Gerät, fällt am nehmenden auf), und das Übergebene ist zusätzlich mit einem Schlüssel verschlossen, den nur diese beiden Geräte rechnen können. Sind beide verbunden, aber nicht miteinander, wird nie etwas ersetzt. */
const FORMAT = "fp-verbinden-1", enc = new TextEncoder(), dec = new TextDecoder();
/** Wofür das Bild gilt. Akten, eigene Koch-Geräte und die gemeinsame Bibliothek vermischen sich nie. */
const ARTEN = ["akten", "kueche", "buecher", "notizblock"];



export class Abbruch extends Error { art ; constructor(art , text ) { super(text); this.art = art; } }
const SAETZE = {
  vorbei: "Der QR-Code ist abgelaufen. Bitte einen neuen zeigen.", benutzt: "Diesen QR-Code hat schon ein anderes Gerät benutzt. Warst du das nicht selbst, tippe dort auf „Nein“ und zeig einen neuen.", viele: "Gerade verbinden sich zu viele Geräte. Bitte in ein paar Minuten noch einmal.",
  gesperrt: "Zu viele Versuche. Bitte in ein paar Minuten noch einmal.", netz: "Der Server ist gerade nicht zu erreichen.", weg: "Dieser Server kann das noch nicht. Er braucht zuerst ein Update.", sicher: "Die Verbindung war nicht sicher und wurde abgebrochen.", ende: "Auf dem anderen Gerät wurde abgebrochen.",
};
const abbruch = (art ) => new Abbruch(art, SAETZE[art] || "Das hat nicht geklappt. Bitte noch einmal.");

const b64 = (b ) => { let s = ""; for (const x of b) s += String.fromCharCode(x); return btoa(s); }, unb64 = (t ) => Uint8Array.from(atob(t), (z) => z.charCodeAt(0));
const hex = (b ) => [...new Uint8Array(b )].map((x) => x.toString(16).padStart(2, "0")).join(""), zufall = (n ) => crypto.getRandomValues(new Uint8Array(n));
const sha = async (t ) => hex(await crypto.subtle.digest("SHA-256", enc.encode(t)));
const hkdf = async (geheim , wozu , bytes = 32) => new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: enc.encode(FORMAT), info: enc.encode(wozu) }, await crypto.subtle.importKey("raw", geheim , "HKDF", false, ["deriveBits"]), bytes * 8));
const aes = async (roh ) => crypto.subtle.importKey("raw", roh , "AES-GCM", false, ["encrypt", "decrypt"]);

/** Der Text im QR-Code: kurz, nur Großbuchstaben, Ziffern und wenige Zeichen, damit das Bild grob und gut lesbar bleibt. */
export const bildNeu = (art , server = "") => ({ art, server: server.replace(/\/+$/, ""), k: zufall(32) });
export const bildText = (b ) => `FPV1:${b.art.toUpperCase()}:${hex(b.k).toUpperCase()}${b.server ? `:${b.server}` : ""}`;
export function bildLesen(text ) {
  const m = /^FPV1:([A-Z]+):([0-9A-F]{64})(?::((?:https:\/\/|http:\/\/(?:localhost|127\.0\.0\.1)[:/])[^\s#?]{3,120}))?$/i.exec(String(text || "").trim()), art = m?.[1] .toLowerCase() ; if (!m || !ARTEN.includes(art)) return null;
  const server = (m[3] || "").replace(/\/+$/, ""); if (server) try { const u = new URL(server); if (u.username || u.password || u.origin.toLowerCase() !== server.toLowerCase()) return null; } catch { return null; } // „https://bekannt@fremd“ und Pfade gelten nicht
  return { art, server, k: Uint8Array.from(m[2] .match(/../g) , (x) => parseInt(x, 16)) };
}
/** Was beide Seiten aus dem Bild rechnen: Name des Treffpunkts und der erste Schlüssel. Die Art steckt mit darin: ein Bild der Küche öffnet nie ein Treffen der Akten. */
export async function ausBild(b ) { return { name: hex(await hkdf(b.k, `${b.art}|name`, 16)), schluessel: await aes(await hkdf(b.k, `${b.art}|inhalt`)) }; }
/** Schon miteinander verbunden, es geht nur noch um die Briefe: gibt dieses Gerät seinen Code? Beide rechnen dasselbe, und dasselbe wie die Karte. */
export function gibtBriefe(ich , du ) { if (!ich.briefe || ich.app !== du.app || ich.briefe === du.briefe) return false; if (!du.briefe) return true; return !!ich.andererGilt === !!du.andererGilt ? ich.briefe < du.briefe : !ich.andererGilt; }
/** Wer gibt, wer nimmt? Beide Seiten rechnen dasselbe, jede aus ihrer Sicht. */
export function rolle(ich , du ) { return ich.verbunden && du.verbunden ? ich.buch && ich.buch === du.buch ? "schon" : "verschieden" : ich.verbunden ? "geben" : du.verbunden ? "nehmen" : "beide-neu"; }



/** Trifft das andere Gerät. `zeigt`: dieses hier zeigt das Bild (`gezeigt` meldet, wie lange es gilt), sonst hat es gescannt. Danach sind beide allein und kennen sich; übergeben wird in der App, nach dem Ja. */
export async function treffen(b , ich , zeigt , ruf , o = {}) {
  const { name, schluessel } = await ausBild(b), w = `/treffen/${name}`, pause = o.pause ?? 1200; let ausweis = "", nr = 0, gelesen = 0, bis = Date.now() + 600_000, riegel = schluessel;
  const frage = async (pfad , x = {}) => {
    for (let i = 0; ; i++) { if (o.ende?.aborted) throw new Abbruch("selbst", ""); let r ; try { r = await ruf(pfad, { ...x, ausweis }); } catch (e) { if ((e )?.art === "aus") throw new Abbruch("aus", (e ).message); if (i < 4) { await new Promise((f) => setTimeout(f, pause)); continue; } throw abbruch("netz"); }
      if (r.ok) return await r.json() ; const d = await r.json().catch(() => ({})) ; throw abbruch(d.fehler || (r.status === 404 ? "weg" : "")); } };
  const ende = async () => { if (ausweis) await ruf(w, { method: "DELETE", ausweis }).catch(() => undefined); };
  o.ende?.addEventListener("abort", () => void ende(), { once: true }); // zu heißt zu: das Bild gilt sofort nicht mehr
  /* Name und Lage gehören zum Geheimtext: niemand kann eine Nachricht an eine andere Stelle setzen oder der anderen Seite zurückspielen */
  const marke = (vonZeigend , n ) => enc.encode(`${FORMAT}|${name}|${vonZeigend ? "a" : "b"}|${n}`);
  const sagen = async (x ) => { const iv = zufall(12), ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv , additionalData: marke(zeigt, nr) }, riegel, enc.encode(JSON.stringify(x)))), paket = b64(new Uint8Array([...iv, ...ct])); await frage(`${w}/sagen`, { method: "POST", json: { nr, paket } }); nr++; };
  const hoeren = async (frist = 600_000) => { const spaet = Math.min(bis, Date.now() + frist); for (;;) {
    const d = await frage (w).catch((e) => { throw e instanceof Abbruch && e.art === "vorbei" && Date.now() < bis - 2000 ? abbruch("ende") : e; }); if (d.sagt.length > gelesen) { const roh = unb64(d.sagt[gelesen] ); let t ;
      try { t = dec.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: roh.slice(0, 12) , additionalData: marke(!zeigt, gelesen) }, riegel, roh.slice(12) )); } catch { throw abbruch("sicher"); } gelesen++; return JSON.parse(t) ; }
    if (Date.now() > spaet) throw abbruch("vorbei"); await new Promise((f) => setTimeout(f, pause)); } };
  try {
    const t = await frage (zeigt ? w : `${w}/dazu`, { method: "POST", json: {} }); ausweis = t.ausweis; bis = Date.now() + t.sekunden * 1000; if (zeigt) o.gezeigt?.(t.sekunden);
    // Erst die Zusage, dann die Schlüssel: auch wer Bild UND Server hätte, kann sich keine passende Prüfzahl ausrechnen
    const paar = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]), pk = b64(new Uint8Array(await crypto.subtle.exportKey("raw", paar.publicKey))), zusage = (p , z ) => sha(`${FORMAT}|zusage|${p}|${z}`);
    let a , z , bPk ;
    if (zeigt) { z = hex(zufall(32)); a = pk; for (;;) { const d = await frage (w); if (d.da) { bis = Date.now() + 600_000; break; } if (Date.now() > bis) throw abbruch("vorbei"); await new Promise((f) => setTimeout(f, pause)); } await sagen({ zusage: await zusage(pk, z) }); bPk = (await hoeren ()).pk; await sagen({ pk, z }); }
    else { const v = (await hoeren ()).zusage; await sagen({ pk }); const d = await hoeren (); if (await zusage(d.pk, d.z) !== v) throw abbruch("sicher"); a = d.pk; z = d.z; bPk = pk; }
    const s = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: await crypto.subtle.importKey("raw", unb64(zeigt ? bPk : a) , { name: "ECDH", namedCurve: "P-256" }, false, []) }, paar.privateKey, 256)), beide = new Uint8Array([...s, ...b.k]);
    riegel = await aes(await hkdf(beide, `${b.art}|uebergabe|${a}|${bPk}`)); /* aus dem ganzen Ablauf: Art, Treffpunkt, beide Schlüssel in ihrer Rolle, das gemeinsame Geheimnis */ const zahl = String(parseInt(hex(await hkdf(beide, `${b.art}|pruefzahl|${name}|a:${a}|${z}|b:${bPk}`, 6)), 16) % 10000).padStart(4, "0");
    // Erst grüßt das scannende Gerät, dann das zeigende: so ist klar, wer zuletzt hört
    let du ; if (zeigt) { du = await hoeren (); await sagen(ich); } else { await sagen(ich); du = await hoeren (); } return { du: { name: String(du.name || "Gerät").slice(0, 40), app: String(du.app || ""), verbunden: !!du.verbunden, buch: String(du.buch || ""), briefe: String(du.briefe || ""), andererGilt: du.andererGilt === true }, rolle: rolle(ich, du), zahl, sagen, hoeren, ende, zuletzt: !zeigt };
  } catch (e) { await ende(); throw e; }
}
