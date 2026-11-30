// Küchen-Kern · Spracherkennung auf dem Gerät (Whisper) neben der Erkennung des Browsers (Google). Klaus 30.11.2026.
// Oben die Rechnungen ohne Browser (in Node prüfbar): Stufen mit Pin, Speicher-Urteil, Stille, Umrechnung auf 16 kHz, Trefferquote,
// Probesätze. Unten der Browser-Teil: Modell laden (transformers.js, Whisper ONNX, wasm), Pin prüfen, Aufnahme vom Mikrofon und eine
// Erkennung mit der Schnittstelle der Browser-Erkennung, die diktat.mjs als Option `Erkennung` einsteckt.
//
// Gemessen am 30.11.2026 in Node (Rechner der Sitzung, nicht am Tablet): Whisper base und small (int8) erkennen einen englischen,
// russischen und französischen Probesatz; base macht im Russischen deutlich mehr Fehler. Auf 3 s STILLE schreiben beide einen
// erfundenen Satz („und das ist ein sehr guter Punkt.“) – deshalb geht Stille nie an das Modell (istStille).
// Benannte Grenzen: gerechnet wird mit wasm (WebGPU noch nicht), auf GitHub Pages ohne mehrere Threads (kein crossOriginIsolated);
// ein abgebrochenes Laden fängt je Datei neu an (fertige Dateien bleiben); Geräusche wie Bellen sind keine Stille und können Wörter
// ergeben; die Schwellen fürs Gerät (BRAUCHT_GB) sind gesetzt, nicht gemessen – das Testfeld misst.
import { text, fuelle } from './sprache.mjs';

/* ---------- Stufen ---------- */
/** transformers.js, fest auf eine Fassung. Die Rechen-Bibliothek (onnxruntime) holt sie selbst vom selben Ort. */
export const TRANSFORMERS_URL = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js';
/** Die drei Stufen. `revision` ist der Stand des Modells (fest), `dateien` die beiden großen Dateien mit SHA-256 und Größe in Byte
 *  (aus der Dateiliste von Hugging Face, am 30.11.2026 gegen die geladenen Dateien nachgerechnet: gleich). Die kleinen Dateien
 *  (config, tokenizer) hängen an derselben `revision`. */
export const STUFEN = {
  klein: { modell: 'onnx-community/whisper-base', revision: '27a07b4b52b3a4c5886134bb4320e93e1a4bbc7c', dateien: {
    'onnx/encoder_model_int8.onnx': ['ca6177401f86a2c6b4dc5f7fc02fbca680678906bd0c22f6d89f0b80f124253f', 23201297],
    'onnx/decoder_model_merged_int8.onnx': ['fa3ef9902734ce5ae6f9ef2bdb2ba9a6c4b5785b09f4f420ce036573dc9d090b', 53693315] } },
  mittel: { modell: 'onnx-community/whisper-small', revision: '36050c46d777d46dc4b5f43f6d90574fc38f8732', dateien: {
    'onnx/encoder_model_int8.onnx': ['2601c9eb2d345c5916d4576d36f663a7c96589740fb2273828c48c3fc2c7db75', 92326127],
    'onnx/decoder_model_merged_int8.onnx': ['ec07c3cbb64172c39791e26ee870a65ac22b458c36722bfe2776b3dbf741e0c9', 156750845] } },
  gross: { modell: 'onnx-community/whisper-large-v3-turbo', revision: '360ebcde2559d60bb474678be3c1de9ef347d01a', dateien: {
    'onnx/encoder_model_int8.onnx': ['e44c0d5cfcc6ad283011602a738fa28dfa1ad7f7540c9503205479072a9cc1ef', 644822094],
    'onnx/decoder_model_merged_int8.onnx': ['61481bd3be3a445d5a4b9070e8f8b2c6cc4fbbbbdc9f0e7ed048a132b8b84e0d', 439936716] } },
};
export const STUFEN_FOLGE = ['klein', 'mittel', 'gross'];
/** Name der Stufe in der Sprache der Oberfläche (wörtliche Texte, damit das Werkzeug der Tabellen sie lesen kann). */
export const stufenName = (stufe, sprache = 'de') => (stufe === 'klein' ? text(sprache, 'Klein', 'Small') : stufe === 'gross' ? text(sprache, 'Groß', 'Large') : text(sprache, 'Mittel', 'Medium'));
/** Größe der großen Dateien einer Stufe in Byte (das, was beim Laden hauptsächlich übers Netz geht). */
export const ladeGroesse = (stufe) => Object.values((STUFEN[stufe] || {}).dateien || {}).reduce((s, [, n]) => s + n, 0);
export const mb = (byte) => Math.round(byte / 1e6);

/** Gerätespeicher (GB laut Browser, `navigator.deviceMemory`), ab dem eine Stufe als passend gilt. GESETZT, nicht gemessen:
 *  in Node belegte der ganze Vorgang mit base gut 0,7 GB, mit small gut 1,3 GB. Unter der Hälfte gilt „zu wenig“. */
export const BRAUCHT_GB = { klein: 2, mittel: 4, gross: 8 };
/** 'passt' | 'knapp' | 'zu-wenig' | 'unbekannt' (der Browser nennt keinen Wert, z. B. Firefox, Safari). */
export function speicherUrteil(stufe, gb) {
  const n = Number(gb), b = BRAUCHT_GB[stufe] || BRAUCHT_GB.mittel;
  if (!Number.isFinite(n) || n <= 0) return 'unbekannt';
  return n >= b ? 'passt' : n >= b / 2 ? 'knapp' : 'zu-wenig';
}

/* ---------- Sprachen ---------- */
const kuerzel = (code) => String(code ?? '').trim().split(/[-_]/)[0].toLowerCase();
/** Whisper kennt alle 14 Sprachen des Diktats. Gesagt wird ihm die gewählte Sprache (es rät dann nicht). */
export const whisperSprache = (code) => kuerzel(code) || 'de';
/** Sprachen, in denen von Haus aus Google gilt: Paschtu erkennt Whisper laut Veröffentlichung schwach, auch in der großen Stufe. */
export const GOOGLE_VORZUG = new Set(['ps']);
/** Welcher Weg gilt für diese Sprache? wahl: { weg: 'google'|'geraet', jeSprache: { ru: 'google', … } }. Ohne geladene Stufe: Google. */
export function wegFuer(sprache, wahl = {}, geladen = true) {
  const k = kuerzel(sprache), eigen = wahl.jeSprache && wahl.jeSprache[k];
  if (!geladen || wahl.weg !== 'geraet') return 'google';
  if (eigen === 'google' || eigen === 'geraet') return eigen;
  return GOOGLE_VORZUG.has(k) ? 'google' : 'geraet';
}

/* ---------- Ton ---------- */
/** Der lauteste Abschnitt (30 ms) als Effektivwert, 0 … 1. */
export function pegel(audio, rate = 16000) {
  const n = Math.max(1, Math.round(rate * 0.03)); let max = 0;
  for (let a = 0; a < audio.length; a += n) { let s = 0; const e = Math.min(audio.length, a + n); for (let i = a; i < e; i++) s += audio[i] * audio[i]; max = Math.max(max, Math.sqrt(s / Math.max(1, e - a))); }
  return max;
}
/** Stille: nichts ist lauter als `schwelle`. Dann geht nichts an das Modell (Whisper erfindet sonst Sätze, gemessen). */
export const STILLE_SCHWELLE = 0.015;
export const istStille = (audio, rate = 16000, schwelle = STILLE_SCHWELLE) => !audio || !audio.length || pegel(audio, rate) < schwelle;
/** Auf 16 kHz (was Whisper braucht). Beim Verkleinern wird über das Fenster gemittelt, damit keine Störtöne entstehen. */
export function auf16k(audio, rate) {
  if (!audio || !audio.length) return new Float32Array(0);
  if (rate === 16000) return Float32Array.from(audio);
  const f = rate / 16000, aus = new Float32Array(Math.floor(audio.length / f));
  for (let i = 0; i < aus.length; i++) {
    const a = i * f, b = Math.min(audio.length, a + f);
    if (f <= 1) { const j = Math.floor(a), t = a - j; aus[i] = audio[j] + ((audio[j + 1] ?? audio[j]) - audio[j]) * t; continue; }
    let s = 0, n = 0; for (let j = Math.floor(a); j < b; j++) { s += audio[j]; n++; } aus[i] = n ? s / n : 0;
  }
  return aus;
}

/* ---------- Trefferquote ---------- */
const OHNE_LEER = new Set(['zh', 'ja']);
/** Wörter zum Vergleichen: klein, ohne Satzzeichen; Chinesisch Zeichen für Zeichen. */
export function woerter(t, sprache = 'de') {
  const s = String(t ?? '').normalize('NFKC').toLocaleLowerCase().replace(/[\p{P}\p{S}]+/gu, ' ').trim();
  if (!s) return [];
  return OHNE_LEER.has(kuerzel(sprache)) ? [...s.replace(/\s+/g, '')] : s.split(/\s+/);
}
/** Wie viel vom Satz ist richtig angekommen? quote = 1 − (Fehler ÷ Wörter des Satzes), nicht unter 0. Fehler = vertauschte, fehlende
 *  und zusätzliche Wörter (Levenshtein über Wörter). Zurück: { quote, fehler, woerter }. */
export function trefferquote(soll, ist, sprache = 'de') {
  const a = woerter(soll, sprache), b = woerter(ist, sprache);
  if (!a.length) return { quote: b.length ? 0 : 1, fehler: b.length, woerter: 0 };
  let vor = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) { const jetzt = [i]; for (let j = 1; j <= b.length; j++) jetzt[j] = Math.min(vor[j] + 1, jetzt[j - 1] + 1, vor[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); vor = jetzt; }
  const fehler = vor[b.length];
  return { quote: Math.max(0, 1 - fehler / a.length), fehler, woerter: a.length };
}

/* ---------- Probesätze fürs Testfeld ---------- */
/** Je Sprache zwei feste Sätze mit Mengen, Zutaten und Zeiten. art: 'kueche' (Rezeptbuch) oder 'bar' (Mixarium). Zahlen als Ziffern,
 *  weil Whisper Zahlen meist als Ziffern schreibt. */
export const PROBESAETZE = {
  kueche: {
    de: ['Für 4 Personen 250 Gramm Mehl, 2 Eier und eine Prise Salz verrühren und 20 Minuten bei 180 Grad backen.', 'Die Zwiebeln in einem Esslöffel Butter glasig dünsten und dann 400 Milliliter Brühe angießen.'],
    en: ['For 4 people, mix 250 grams of flour, 2 eggs and a pinch of salt and bake for 20 minutes at 180 degrees.', 'Sweat the onions in a tablespoon of butter until soft, then add 400 millilitres of stock.'],
    ru: ['На 4 человека смешайте 250 грамм муки, 2 яйца и щепотку соли и выпекайте 20 минут при 180 градусах.', 'Обжарьте лук в столовой ложке сливочного масла, затем влейте 400 миллилитров бульона.'],
    ar: ['لأربعة أشخاص اخلط 250 غرام دقيق وبيضتين ورشة ملح واخبز 20 دقيقة على 180 درجة.', 'قلّب البصل في ملعقة زبدة حتى يذبل ثم أضف 400 مليلتر من المرق.'],
    tr: ['4 kişilik 250 gram un, 2 yumurta ve bir tutam tuzu karıştırıp 180 derecede 20 dakika pişirin.', 'Soğanları bir yemek kaşığı tereyağında kavurun, sonra 400 mililitre et suyu ekleyin.'],
    pl: ['Na 4 osoby wymieszaj 250 gramów mąki, 2 jajka i szczyptę soli i piecz 20 minut w 180 stopniach.', 'Zeszklij cebulę na łyżce masła, a potem wlej 400 mililitrów bulionu.'],
    uk: ['На 4 особи змішайте 250 грамів борошна, 2 яйця і дрібку солі та випікайте 20 хвилин при 180 градусах.', 'Обсмажте цибулю на столовій ложці масла, потім влийте 400 мілілітрів бульйону.'],
    fr: ['Pour 4 personnes, mélangez 250 grammes de farine, 2 œufs et une pincée de sel, puis faites cuire 20 minutes à 180 degrés.', 'Faites suer les oignons dans une cuillère à soupe de beurre, puis versez 400 millilitres de bouillon.'],
    es: ['Para 4 personas, mezcla 250 gramos de harina, 2 huevos y una pizca de sal y hornea 20 minutos a 180 grados.', 'Sofríe las cebollas en una cucharada de mantequilla y añade 400 mililitros de caldo.'],
    it: ['Per 4 persone mescola 250 grammi di farina, 2 uova e un pizzico di sale e cuoci 20 minuti a 180 gradi.', 'Fai appassire le cipolle in un cucchiaio di burro e poi aggiungi 400 millilitri di brodo.'],
    ps: ['د 4 کسانو لپاره 250 ګرامه اوړه، 2 هګۍ او لږ مالګه ګډ کړئ او 20 دقیقې پخ کړئ.', 'پیاز په یوه کاشوغه کوچ کې سره کړئ او بیا 400 ملي لیتره ښوروا ورزیات کړئ.'],
    fa: ['برای 4 نفر 250 گرم آرد، 2 تخم مرغ و کمی نمک را مخلوط کنید و 20 دقیقه در 180 درجه بپزید.', 'پیاز را در یک قاشق کره تفت دهید و سپس 400 میلی لیتر آب مرغ اضافه کنید.'],
    pt: ['Para 4 pessoas, misture 250 gramas de farinha, 2 ovos e uma pitada de sal e asse 20 minutos a 180 graus.', 'Refogue as cebolas numa colher de sopa de manteiga e junte 400 mililitros de caldo.'],
    zh: ['四人份，把250克面粉、2个鸡蛋和一小撮盐搅匀，用180度烤20分钟。', '用一汤匙黄油把洋葱炒软，然后加入400毫升高汤。'],
  },
  bar: {
    de: ['Für 4 Gläser 200 Milliliter Ananassaft, 2 Zentiliter Limettensaft und 6 Minzblätter 30 Sekunden shaken.', 'Zwei Barlöffel Holunderblütensirup mit Eiswürfeln ins Glas geben und mit Sodawasser auffüllen.'],
    en: ['For 4 glasses, shake 200 millilitres of pineapple juice, 2 centilitres of lime juice and 6 mint leaves for 30 seconds.', 'Put two bar spoons of elderflower syrup over ice and top up with soda water.'],
    ru: ['На 4 бокала встряхните 200 миллилитров ананасового сока, 2 сантилитра сока лайма и 6 листиков мяты 30 секунд.', 'Налейте две барные ложки сиропа бузины на лёд и долейте содовой.'],
    ar: ['لأربعة أكواب اخفق 200 مليلتر عصير أناناس و2 سنتيلتر عصير ليمون و6 أوراق نعناع لمدة 30 ثانية.', 'ضع ملعقتين من شراب زهر البلسان على الثلج وأكمل بالماء الفوار.'],
    tr: ['4 bardak için 200 mililitre ananas suyu, 2 santilitre misket limonu suyu ve 6 nane yaprağını 30 saniye çalkalayın.', 'İki bar kaşığı mürver çiçeği şurubunu buzun üzerine koyup soda ile tamamlayın.'],
    pl: ['Na 4 szklanki wstrząśnij 200 mililitrów soku ananasowego, 2 centylitry soku z limonki i 6 listków mięty przez 30 sekund.', 'Wlej dwie łyżki barowe syropu z kwiatów bzu na lód i dopełnij wodą gazowaną.'],
    uk: ['На 4 склянки струсніть 200 мілілітрів ананасового соку, 2 сантилітри соку лайма і 6 листочків м’яти 30 секунд.', 'Налийте дві барні ложки сиропу з бузини на лід і долийте содовою.'],
    fr: ['Pour 4 verres, secouez 200 millilitres de jus d’ananas, 2 centilitres de jus de citron vert et 6 feuilles de menthe pendant 30 secondes.', 'Versez deux cuillères de bar de sirop de sureau sur la glace et complétez avec de l’eau gazeuse.'],
    es: ['Para 4 vasos, agita 200 mililitros de zumo de piña, 2 centilitros de zumo de lima y 6 hojas de menta durante 30 segundos.', 'Pon dos cucharas de bar de sirope de flor de saúco sobre hielo y completa con soda.'],
    it: ['Per 4 bicchieri shakera 200 millilitri di succo d’ananas, 2 centilitri di succo di lime e 6 foglie di menta per 30 secondi.', 'Versa due cucchiai da bar di sciroppo di sambuco sul ghiaccio e completa con acqua frizzante.'],
    ps: ['د 4 ګیلاسونو لپاره 200 ملي لیتره د انناسو جوس، 2 سانتي لیتره د لیمو جوس او 6 پودینې پاڼې 30 ثانیې وښوروئ.', 'دوه کاشوغې د ګلانو شربت په یخ واچوئ او په سوډا یې ډک کړئ.'],
    fa: ['برای 4 لیوان 200 میلی لیتر آب آناناس، 2 سانتی لیتر آب لیمو و 6 برگ نعنا را 30 ثانیه شیک کنید.', 'دو قاشق شربت گل اقطی روی یخ بریزید و با آب گازدار پر کنید.'],
    pt: ['Para 4 copos, agite 200 mililitros de sumo de ananás, 2 centilitros de sumo de lima e 6 folhas de hortelã durante 30 segundos.', 'Deite duas colheres de bar de xarope de sabugueiro sobre gelo e complete com água com gás.'],
    zh: ['四杯的量，把200毫升菠萝汁、2厘升青柠汁和6片薄荷叶摇30秒。', '在冰块上倒两吧勺接骨木花糖浆，再加满苏打水。'],
  },
};
/** Probesatz Nummer `n` (läuft im Kreis) in dieser Sprache; fehlt die Sprache, Deutsch. */
export function probesatz(sprache = 'de', n = 0, art = 'kueche') {
  const s = (PROBESAETZE[art] || PROBESAETZE.kueche), l = s[kuerzel(sprache)] || s.de;
  return l[((n % l.length) + l.length) % l.length];
}

/** Ein Satz für die Oberfläche: Speicher-Urteil in Klartext. */
export function urteilText(urteil, gb, sprache = 'de') {
  if (urteil === 'unbekannt') return text(sprache, 'Gerätespeicher: der Browser nennt keinen Wert', 'Device memory: the browser does not tell');
  const w = fuelle(text(sprache, 'Gerätespeicher laut Browser: {0} GB', 'Device memory according to the browser: {0} GB'), String(gb));
  return w + ' · ' + (urteil === 'passt' ? text(sprache, 'passt', 'fits') : urteil === 'knapp' ? text(sprache, 'knapp', 'tight') : text(sprache, 'zu wenig', 'too little'));
}

/* ---------- Browser: Modell laden, prüfen, freigeben ---------- */
const CACHE = 'transformers-cache';            /* Name, unter dem transformers.js 4.3.2 seine Dateien ablegt (env.cacheKey) */
let bib = null;                                /* Zusage auf das Modul transformers.js */
let geladen = { stufe: null, asr: null, ladung: null };
/** Woher die Modelle kommen. Ab Werk Hugging Face; eine Probe (oder später ein Spiegel) setzt einen anderen Ort mit gleichem Aufbau
 *  (<host><modell>/resolve/<revision>/<datei>). Der Pin gilt unabhängig vom Ort. */
export const QUELLE = { host: 'https://huggingface.co/' };
const dateiUrl = (stufe, datei) => `${QUELLE.host}${STUFEN[stufe].modell}/resolve/${STUFEN[stufe].revision}/${datei}`;

/** transformers.js holen (einmal). `url` ist für Proben austauschbar. */
export function bibliothek(url = TRANSFORMERS_URL) {
  if (!bib) bib = import(/* @vite-ignore */ url).then((m) => { m.env.allowLocalModels = false; m.env.useBrowserCache = true; return m; }).catch((f) => { bib = null; throw f; });
  return bib;
}
async function ablage(cs = globalThis.caches) { if (!cs || typeof cs.open !== 'function') throw new Error('Kein Zwischenspeicher im Browser'); return cs.open(CACHE); }
/** Liegen die beiden großen Dateien der Stufe im Speicher? (Prüft nicht die Prüfsumme; das tut pruefePin nach dem Laden.) */
export async function stufeDa(stufe, cs) {
  if (!STUFEN[stufe]) return false;
  try { const c = await ablage(cs); for (const d of Object.keys(STUFEN[stufe].dateien)) if (!(await c.match(dateiUrl(stufe, d)))) return false; return true; } catch { return false; }
}
/** Gemessen: so viele Byte belegen die Dateien der Stufe im Speicher (alle, auch die kleinen). 0, wenn nichts da ist. */
export async function belegt(stufe, cs) {
  if (!STUFEN[stufe]) return 0;
  try { const c = await ablage(cs), teil = `/${STUFEN[stufe].modell}/resolve/${STUFEN[stufe].revision}/`; let s = 0;
    for (const r of await c.keys()) if (r.url.includes(teil)) { const a = await c.match(r); const l = Number(a && a.headers.get('content-length')); s += Number.isFinite(l) && l > 0 ? l : (await a.blob()).size; }
    return s; } catch { return 0; }
}
async function sha256hex(puffer, subtle = globalThis.crypto && globalThis.crypto.subtle) {
  const h = new Uint8Array(await subtle.digest('SHA-256', puffer)); return [...h].map((b) => b.toString(16).padStart(2, '0')).join('');
}
/** Prüft die beiden großen Dateien gegen den Pin. Stimmt eine nicht, wird die ganze Stufe gelöscht und ein Fehler geworfen. */
export async function pruefePin(stufe, cs) {
  const c = await ablage(cs);
  for (const [d, [soll]] of Object.entries(STUFEN[stufe].dateien)) {
    const a = await c.match(dateiUrl(stufe, d)); const ist = a ? await sha256hex(await a.arrayBuffer()) : '';
    if (ist !== soll) { await stufeLoeschen(stufe, cs); throw Object.assign(new Error(`Prüfsumme stimmt nicht: ${d}`), { name: 'PinFehler' }); }
  }
  return true;
}
/** Nimmt die Dateien der Stufe aus dem Speicher (und aus dem Arbeitsspeicher, falls sie gerade geladen ist). */
export async function stufeLoeschen(stufe, cs) {
  if (geladen.stufe === stufe) freigeben();
  const c = await ablage(cs), teil = `/${STUFEN[stufe].modell}/`;
  for (const r of await c.keys()) if (r.url.includes(teil)) await c.delete(r);
}
/** Gibt das Modell im Arbeitsspeicher frei (die Dateien bleiben). */
export function freigeben() {
  const a = geladen.asr; geladen = { stufe: null, asr: null, ladung: null };
  if (a && typeof a.dispose === 'function') a.dispose().catch?.(() => {});
}
export const geladeneStufe = () => geladen.stufe;
/** Lädt die Stufe in den Arbeitsspeicher (beim ersten Mal auch übers Netz) und prüft danach den Pin.
 *  fortschritt(anteil 0…1, geladenByte, gesamtByte) meldet den Stand der großen Dateien. */
export async function stufeLaden(stufe, { fortschritt = () => {}, url, cs, geraet = 'wasm' } = {}) {
  if (!STUFEN[stufe]) throw new Error('Unbekannte Stufe: ' + stufe);
  if (geladen.stufe === stufe && geladen.asr) return geladen.asr;
  if (geladen.stufe === stufe && geladen.ladung) return geladen.ladung;
  freigeben();
  const S = STUFEN[stufe], gesamt = ladeGroesse(stufe), stand = {};
  const ladung = (async () => {
    const m = await bibliothek(url);
    /* Die feste Fassung steht in der Adresse selbst: transformers.js 4.3.2 gibt `revision` nicht an jede Datei weiter (gemessen:
       config.json kam von „main“). So gilt sie für alle Dateien der Stufe, auch die kleinen. */
    m.env.remoteHost = QUELLE.host; m.env.remotePathTemplate = '{model}/resolve/' + S.revision + '/';
    const asr = await m.pipeline('automatic-speech-recognition', S.modell, { revision: S.revision, device: geraet, dtype: { encoder_model: 'int8', decoder_model_merged: 'int8' },
      progress_callback: (p) => { if (!p || !p.file || !S.dateien[p.file] || !Number.isFinite(p.loaded)) return; stand[p.file] = p.loaded;
        const g = Object.values(stand).reduce((a, b) => a + b, 0); try { fortschritt(Math.min(1, g / gesamt), g, gesamt); } catch { /* Anzeige darf nicht stören */ } } });
    await pruefePin(stufe, cs);
    return asr;
  })();
  geladen = { stufe, asr: null, ladung };
  try { const asr = await ladung; if (geladen.ladung === ladung) geladen = { stufe, asr, ladung: null }; else asr.dispose?.(); return asr; }
  catch (f) { if (geladen.ladung === ladung) geladen = { stufe: null, asr: null, ladung: null }; throw f; }
}
/** Erkennt 16-kHz-Ton mit der Stufe. Stille geht nicht ans Modell. Zurück: { text, ms, stille }. ms = reine Rechenzeit. */
export async function erkenne(audio16k, { stufe = 'mittel', sprache = 'de', url, cs } = {}) {
  if (istStille(audio16k)) return { text: '', ms: 0, stille: true };
  const asr = await stufeLaden(stufe, { url, cs }), t = Date.now();
  const r = await asr(audio16k, { language: whisperSprache(sprache), task: 'transcribe', chunk_length_s: 30, stride_length_s: 5 });
  return { text: String((r && r.text) || '').trim(), ms: Date.now() - t, stille: false };
}
/** Im Hintergrund wird der Arbeitsspeicher freigegeben (Brief: nur vorne laden). Gibt eine Funktion zum Abmelden zurück. */
export function freigebenImHintergrund(doc = globalThis.document) {
  if (!doc || typeof doc.addEventListener !== 'function') return () => {};
  const h = () => { if (doc.visibilityState === 'hidden') freigeben(); };
  doc.addEventListener('visibilitychange', h); return () => doc.removeEventListener('visibilitychange', h);
}

/* ---------- Browser: Aufnahme ---------- */
/** Nimmt vom Mikrofon auf, bis stopp() kommt, nach Sprechen `stilleEnde` Sekunden Ruhe ist, oder `maxSek` erreicht sind.
 *  Zurück: { fertig: Zusage auf { audio (16 kHz), rate: 16000, sek }, stopp() }. beiPegel(0…1) meldet die Lautstärke. */
export function aufnehmen({ maxSek = 30, stilleEnde = 1.4, beiPegel = () => {}, medien = globalThis.navigator && globalThis.navigator.mediaDevices, AC = globalThis.AudioContext || globalThis.webkitAudioContext } = {}) {
  let stoppen = () => {}, gestoppt = false;
  const fertig = (async () => {
    if (!medien || typeof medien.getUserMedia !== 'function' || !AC) throw Object.assign(new Error('Kein Mikrofon-Zugang'), { name: 'NotFoundError' });
    const strom = await medien.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    const ctx = new AC(), quelle = ctx.createMediaStreamSource(strom), knoten = ctx.createScriptProcessor(4096, 1, 1), stuecke = [];
    let gehoert = false, ruhig = 0, laenge = 0;
    return await new Promise((gut) => {
      const ende = () => { if (knoten.onaudioprocess === null) return; knoten.onaudioprocess = null; try { quelle.disconnect(); knoten.disconnect(); } catch { /* schon getrennt */ }
        strom.getTracks().forEach((t) => t.stop()); const rate = ctx.sampleRate; ctx.close().catch(() => {});
        const alles = new Float32Array(laenge); let o = 0; for (const s of stuecke) { alles.set(s, o); o += s.length; }
        const audio = auf16k(alles, rate); gut({ audio, rate: 16000, sek: audio.length / 16000 }); };
      stoppen = ende; if (gestoppt) { ende(); return; }
      knoten.onaudioprocess = (e) => {
        const d = Float32Array.from(e.inputBuffer.getChannelData(0)), p = pegel(d, ctx.sampleRate); stuecke.push(d); laenge += d.length;
        try { beiPegel(p); } catch { /* Anzeige */ }
        if (p >= STILLE_SCHWELLE) { gehoert = true; ruhig = 0; } else if (gehoert) ruhig += d.length / ctx.sampleRate;
        if ((gehoert && ruhig >= stilleEnde) || laenge / ctx.sampleRate >= maxSek) ende();
      };
      quelle.connect(knoten); knoten.connect(ctx.destination);
    });
  })();
  return { fertig, stopp: () => { gestoppt = true; stoppen(); } };
}

/* ---------- Browser: Erkennung zum Einstecken in diktat.mjs ---------- */
/** Eine Klasse mit der Schnittstelle der Browser-Erkennung (lang, onresult, onerror, onend, start, stop, abort), die mit Whisper
 *  auf dem Gerät erkennt. Jeder Lauf: aufnehmen bis Ruhe → Stille? → erkennen → ein fertiges Ergebnis → Ende. Das Dauer-Diktat
 *  startet danach den nächsten Lauf. Benannte Grenze: während gerechnet wird, hört niemand zu.
 *  wahl: { stufe, beiArbeit(an) – rechnet gerade, url, aufnahme } */
export function geraetErkennung({ stufe = 'mittel', beiArbeit = () => {}, url, aufnahme = aufnehmen } = {}) {
  return class GeraetErkennung {
    constructor() { this.lang = 'de-DE'; this.continuous = false; this.interimResults = false; this.maxAlternatives = 1; this.onresult = this.onerror = this.onend = this.onstart = null; this._aus = false; this._a = null; }
    start() {
      (async () => {
        const melde = (n, ev) => { try { if (typeof this[n] === 'function') this[n](ev); } catch { /* Rückruf */ } };
        let arbeit = false;
        try {
          this._a = aufnahme({}); melde('onstart');
          const { audio } = await this._a.fertig;
          if (this._aus) return;
          if (istStille(audio)) { melde('onerror', { error: 'no-speech' }); return; }
          arbeit = true; try { beiArbeit(true); } catch { /* Anzeige */ }
          const r = await erkenne(audio, { stufe, sprache: this.lang, url });
          if (!this._aus && r.text) { const e = [{ transcript: r.text, confidence: 1 }]; e.isFinal = true; melde('onresult', { results: [e] }); }
        } catch (f) {
          const n = f && f.name;
          melde('onerror', { error: n === 'NotAllowedError' || n === 'SecurityError' ? 'not-allowed' : n === 'NotFoundError' ? 'audio-capture' : 'geraet', message: String((f && f.message) || f) });
        } finally { if (arbeit) try { beiArbeit(false); } catch { /* Anzeige */ } melde('onend'); }
      })();
    }
    stop() { if (this._a) this._a.stopp(); }
    abort() { this._aus = true; if (this._a) this._a.stopp(); }
  };
}
