// Küchen-Kern · Ein selbst notierter Posten in zwei Teilen: Zahl und Rest (Klaus 30.12.2026: „die Zahl und die Zutat getrennt … und separat manuell änderbar“).
// Gespeichert bleibt EIN Text („10 Eier“) – ältere Fassungen, die Sprache, der Druck und das Portemonnaie lesen ihn wie bisher. Geteilt wird nur zum Zeigen und Ändern.
// `teilen` und `fuegen` gehören zusammen: fuegen(teilen(t)) ist immer t.

/* Vorn eine Zahl („10“, „1,5“, „½“, „1 ½“, „1/2“, „3-4“), danach Abstand, ein „x“ oder eine angeklebte Einheit („500g“). Kein Teil der Zahl: „3,5 % Milch“, „7up“, „1. Wahl“, „10er Eier“. */
const EINZELN = '(?:\\d+\\s*[½¼¾⅓⅔⅛⅜⅝⅞]|\\d+\\s+\\d+/\\d+|\\d+/\\d+|\\d+(?:[.,]\\d+)?|[½¼¾⅓⅔⅛⅜⅝⅞])';
const VORN = new RegExp(`^(${EINZELN}(?:\\s*(?:-|–|bis)\\s*${EINZELN})?)(\\s*[x×]\\s+|\\s+|(?=(?:kg|g|ml|cl|dl|l)\\s))(?![%°])(\\S.*)$`, 'iu');

/** „10 Eier“ → { zahl: '10', fuge: ' ', name: 'Eier' } · „Küchenrolle“ → { zahl: '', fuge: ' ', name: 'Küchenrolle' } */
export function teilen(text) { const t = String(text ?? ''), m = VORN.exec(t); return m ? { zahl: m[1], fuge: m[2], name: m[3] } : { zahl: '', fuge: ' ', name: t }; }
const MASS = /^((?:kg|g|gramm|kilo|kilogramm|ml|cl|dl|l|liter|litre|el|tl|stück|dosen?|packungen|packung|päckchen|pck\.?|gläser|glas|flaschen?|becher|bund|beutel|tüten?|tafeln?|köpfe|kopf|kisten?|kästen|kasten|rollen?|netze?|scheiben?|cans?|bottles?|packs?|jars?|bunch(?:es)?|bags?|boxe?s?))\s+(\S.*)$/iu;
/** Zum Zeigen: die Menge steht für sich („2 Liter“ · „Milch“), so wie bei den Zutaten aus einem Rezept. */
export function zeigen(text) { const { zahl, name } = teilen(text), m = zahl && MASS.exec(name); return { menge: m ? `${zahl} ${m[1]}` : zahl, name: m ? m[2] : name }; }
/** Wieder ein Text. Ohne Zahl steht nur der Name da; wird aus „eier“ ein Posten ohne Zahl, bleibt er, wie er ist. */
export function fuegen({ zahl, fuge = ' ', name }) { return zahl ? `${zahl}${fuge}${name}` : name; }
/** Eingetippte Zahl: nur, was `teilen` danach wieder als Zahl liest; sonst null. Leer heißt: keine Zahl. */
export function zahlLesen(eingabe) { const z = String(eingabe ?? '').replace(/\s+/g, ' ').trim(); if (!z) return ''; const t = teilen(`${z} a`); return t.zahl === z && t.name === 'a' ? z : null; }

/** Ein Posten wird geändert. `jetzt`: der Text, der gerade gespeichert ist (vielleicht hat ihn ein anderes Gerät inzwischen geändert), `von`: der Text, den der Mensch vor sich hatte,
 *  `neu`: { zahl, name } aus den Feldern. Nur was er angefasst hat, gilt. Zurück kommt der neue Text, oder null: nichts zu ändern (auch ein geleerter Name oder keine lesbare Zahl). */
export function aendern(jetzt, von, neu) {
  const a = teilen(von), b = teilen(jetzt), zahl = zahlLesen(neu.zahl), name = String(neu.name ?? '').replace(/\s+/g, ' ').trim(); if (zahl === null || !name) return null;
  const z = zahl === a.zahl ? b.zahl : zahl, n = name === a.name.trim() ? b.name : name, t = fuegen({ zahl: z, fuge: b.zahl && z ? b.fuge || ' ' : ' ', name: n });
  return t === jetzt ? null : t;
}
/** Menge einer Zutat aus einem Rezept („200 g“, „3“, „2 + 100 ml“) → { zahl, einheit }; Zusammengesetztes bleibt ganz im Zahlfeld. */
export function mengeTeilen(menge) { const t = String(menge ?? '').trim(); if (/\+/.test(t)) return { zahl: t, einheit: '' }; const r = teilen(t); return r.zahl ? { zahl: r.zahl, einheit: r.name } : { zahl: t, einheit: '' }; }
/** Von Hand gesetzt. Zurück kommt die neue Menge, '' (wieder rechnen lassen) oder null (keine lesbare Zahl). `gerechnet`: was aus den Rezepten kommt. */
export function mengeSetzen(gerechnet, alt, zahl) { const e = mengeTeilen(alt), z = String(zahl ?? '').replace(/\s+/g, ' ').trim(); if (!z) return ''; if (z !== e.zahl && zahlLesen(z) === null) return null; const m = e.einheit ? `${z} ${e.einheit}` : z; return m === gerechnet ? '' : m; }

/** Was ein anderes Gerät an einem Posten geändert hat: 'mehr' oder 'weniger' (dieselbe Sache, andere Zahl), 'anders' (etwas anderes) oder ''. */
export function unterschied(vorher, nachher, zahlAus) {
  if (vorher === nachher) return ''; const a = teilen(vorher), b = teilen(nachher); if (a.name.trim().toLowerCase() !== b.name.trim().toLowerCase()) return 'anders';
  const x = zahlAus(a.zahl) ?? 1, y = zahlAus(b.zahl) ?? 1; return y > x ? 'mehr' : y < x ? 'weniger' : '';
}
