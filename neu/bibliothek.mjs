// Mein Rezeptbuch · Bibliothek (Klaus 08.12.2026: „aha, das sind meine Rezepte, ich muss nicht lange suchen“).
// Die Rezeptbücher liegen als JSON im Tresor-Ordner, immer an derselben Stelle: <Tresor>/<App>/Bibliothek/<Buch>.json.
// In der Navi (Seitenleiste und fliegende Leiste) steht ein aufklappbarer Eintrag „Bibliothek“; darin schmale Knöpfe je Buch.
//  - Ein Tipp auf ein anderes Buch fragt JEDES Mal: „Wechseln“ (das offene Buch wird in seine Datei gespeichert, dann öffnet das
//    andere an seiner Stelle) · „Dazunehmen“ (die Rezepte kommen zum offenen Buch, Doppel nur einmal) · „Abbrechen“.
//  - Das offene Buch wird automatisch in SEINE Datei geschrieben – überschrieben, nie „ (2)“ und nie „(1)“ –, gebündelt im Leerlauf
//    und beim Verlassen der App. Sicherheitskopien macht der Kern (vor der ersten Änderung nach dem Öffnen, dann höchstens alle 30 min,
//    je Buch bleiben die 5 neuesten – Klaus 21.12.2026, vorher 5 über alle Bücher).
//  - Ziehen sortiert um (am Griff sofort, an der Zeile nach langem Drücken); die Folge steht in E.bibFolge (app-eigener Speicher).
//  - Umbenennen (Paket H): im Fenster nach einem Tipp, mit der Maus auch per Rechtsklick; Folge und offenes Buch ziehen mit.
// Wird erst geladen, wenn die Bibliothek aufgeklappt wird oder ein Buch offen ist – nichts davon liegt auf dem Startweg.
import { fuelle } from '../kern/oberflaeche/sprache.mjs';

/** app: { L, esc, ic, s, E(), t() (Tresor-Ordner des Kerns oder null), m() (Kern-Modul tresorordner), tresor() → Promise<t>, bereit(), stand(),
 *         klar(wahlAnbieten), waehlen(), vorWechsel() (Abgleich: letzte Änderungen festhalten), umbenannt(alt, neu) (Abgleich), satz(), navNeu(), fenster, fensterZu, melde, sichern(ohneBuch), W, text(), leerText(), lies(text), regal() (Bücher auf dem Server oder null), regalAuf(),
 *         ersetzeBuch(eingang), dazu(eingang), tresorAuto(), anzahl() } */
export function bibliothek(app) {
  const { L, esc, ic, melde } = app;
  const E = () => app.E();
  const $ = (id) => document.getElementById(id);
  /* Kopf der Fenster in EINER Zeile (Klaus 21.12.2026: „keine zusätzlichen Zeilen erfinden“): „Bibliothek · …“; am Handy nur „…“ (CSS .bib-vor). */
  const kopf = (sym, text) => `<h2 class="imp-kopf bib-fkopf">${ic(sym)}<span><span class="bib-vor">${L('Bibliothek', 'Library')} · </span>${text}</span></h2>`;
  /* Namensfeld ohne Beschriftung davor, volle Breite, mit Mikrofon wie die Suchfelder (Spracheingabe des Geräts, Google oder Whisper). */
  const namensFeld = (id, wert, platzhalter = '') => `<span class="mitmik bib-feld"><input class="feld" id="${id}" maxlength="80" value="${esc(wert)}"${platzhalter ? ` placeholder="${esc(platzhalter)}"` : ''} aria-label="${L('Name des Buches', 'Name of the book')}" autocomplete="off">${app.mik ? app.mik('#' + id) : ''}</span>`;
  let liste = null, gelesen = false, kette = Promise.resolve(), gezogenZeit = 0;
  /* Alle Arbeiten an Buch-Dateien laufen nacheinander: ein Wechsel wartet, bis ein Speichern fertig ist. */
  const reihe = (f) => (kette = kette.then(f, f));

  async function neuLesen() {
    try { const t = await app.tresor(); liste = t.kann && app.bereit() ? await t.bibliothekListe() : null; }
    catch { liste = []; }
    app.navNeu();
  }
  const neu = () => { gelesen = false; liste = null; app.navNeu(); };
  const geordnet = () => app.m().folgeOrdnen(liste || [], E().bibFolge || []);

  /** Der Inhalt unter „Bibliothek“ (aufgeklappt). */
  function html() {
    const t = app.t();
    if (!t) return `<p class="bib-satz">…</p>`;
    if (!t.kann) return `<p class="bib-satz" data-bib="keiner">${L('In diesem Browser gibt es keinen festen Ordner. In der App und am Computer (Chrome, Edge) liegen hier deine Rezeptbücher.', 'This browser has no fixed folder. In the app and on a computer (Chrome, Edge) your recipe books are here.')}</p>`;
    const st = app.stand() || {};
    if (!st.gewaehlt) return `<p class="bib-satz" data-bib="frei">${esc(app.satz())}</p><button class="bib-k" data-a="bib-ordner">${ic('ordner')}<span>${L('Tresor-Ordner wählen', 'Choose vault folder')}</span></button>`;
    if (st.erlaubnis === 'fragen') return `<button class="bib-k" data-a="bib-bestaetigen">${ic('schild')}<span>${L('Zugriff auf den Tresor-Ordner bestätigen', 'Confirm access to the vault folder')}</span></button>`;
    if (!gelesen) { gelesen = true; neuLesen(); }
    const offen = E().buch?.name || '', mk = app.regal?.()?.marken?.() || { hier: {}, neue: 0 }, zeichen = (n) => { const k = Object.keys(mk.hier).find((x) => x.toLowerCase() === n.toLowerCase()); return k === undefined ? '' : `<span class="bib-server${mk.hier[k] ? ' neu' : ''}" title="${mk.hier[k] ? L('Auf dem Server ist Neues', 'Something new on the server') : L('Liegt auch auf dem Server', 'Also on the server')}">${ic('leute')}</span>`; };
    const b = liste == null ? `<p class="bib-satz">…</p>`
      : liste.length ? `<div class="bib-liste" role="list" aria-label="${L('Rezeptbücher', 'Recipe books')}">${geordnet().map((x) => `<div class="bib-buch" role="listitem" data-buch="${esc(x.name)}"><span class="bib-griff" aria-hidden="true" title="${L('Ziehen zum Umsortieren', 'Drag to reorder')}"></span><button class="bib-b" data-a="bib-buch" data-buch="${esc(x.name)}"${x.name === offen ? ' aria-current="true"' : ''} title="${esc(x.name)}">${esc(x.name)}</button>${zeichen(x.name)}</div>`).join('')}</div>`
        : `<p class="bib-satz" data-bib="leer">${L('Noch kein Buch. „＋ Neues Buch“ legt eines an.', 'No book yet. “＋ New book” creates one.')}</p>`;
    return b + `<div class="bib-fuss"><button class="bib-k" data-a="bib-neu">${ic('plus')}<span>${L('Neues Buch', 'New book')}</span></button><button class="bib-k" data-a="rg-auf">${ic('leute')}<span>${L('Vom Server', 'From the server')}${mk.neue ? ` <b class="bib-neuzahl">${mk.neue}</b>` : ''}</span></button><button class="bib-k" data-a="bib-ordner" title="${esc(fuelle(L('Tresor-Ordner „{0}“', 'Vault folder “{0}”'), st.ort || ''))}">${ic('ordner')}<span>${L('Ordner ändern', 'Change folder')}</span></button></div>`;
  }

  /* ---------- ein Buch antippen: jedes Mal fragen ---------- */
  function buchTipp(name) {
    if (Date.now() - gezogenZeit < 400) return;   /* das Loslassen nach dem Ziehen ist kein Tipp */
    const offen = E().buch?.name || '';
    if (offen === name) {   /* das offene Buch: nichts zu wechseln, aber umbenennen (Paket H) */
      app.fenster(`${kopf('bibliothek', esc(name))}
       <p class="ftext" id="bib-frage">${esc(fuelle(L('„{0}“ ist schon offen', '“{0}” is already open'), name))}</p>
       <div class="reihe">${app.regal?.()?.buchKnoepfe?.(name) || ''}<button class="knopf" data-a="bib-umbenennen" data-buch="${esc(name)}">${ic('stift')}${L('Umbenennen', 'Rename')}</button><button class="knopf" data-a="fenster-zu">${L('Schließen', 'Close')}</button></div>`);
      return;
    }
    app.fenster(`${kopf('bibliothek', esc(name))}
     <p class="ftext" id="bib-frage">${esc(offen
      ? fuelle(L('Offen ist „{0}“. Wechseln: „{0}“ wird in seine Datei gespeichert, dann öffnet „{1}“ an seiner Stelle. Dazunehmen: die Rezepte aus „{1}“ kommen zu „{0}“ dazu, doppelte nur einmal.', '“{0}” is open. Switch: “{0}” is saved to its file, then “{1}” opens in its place. Add: the recipes from “{1}” are added to “{0}”, duplicates only once.'), offen, name)
      : fuelle(L('Die Rezepte, die jetzt da sind, gehören zu keinem Buch. Öffnen: „{0}“ tritt an ihre Stelle (vorher kommt ein Stand in den Tresor der App). Dazunehmen: die Rezepte aus „{0}“ kommen dazu, doppelte nur einmal.', 'The recipes here now belong to no book. Open: “{0}” takes their place (a state goes into the app’s vault first). Add: the recipes from “{0}” are added, duplicates only once.'), name))}</p>
     <div class="reihe"><button class="knopf akz" data-a="bib-wechseln" data-buch="${esc(name)}">${offen ? L('Wechseln', 'Switch') : L('Öffnen', 'Open')}</button><button class="knopf" data-a="bib-dazu" data-buch="${esc(name)}">${L('Dazunehmen', 'Add')}</button><button class="knopf" data-a="bib-umbenennen" data-buch="${esc(name)}">${ic('stift')}${L('Umbenennen', 'Rename')}</button><button class="knopf" data-a="fenster-zu">${L('Abbrechen', 'Cancel')}</button></div>`);
  }

  /* ---------- umbenennen (Klaus 08.12.2026: „es sollte per Rechtsklick, wie auch immer, oder wenigstens per Klick der Name geändert
     werden können“). Ein Tipp → im Fenster „Umbenennen“; mit der Maus auch der Rechtsklick. Langdruck mit dem Finger bleibt Ziehen.
     Die Datei wird verschoben, nicht neu geschrieben; Folge und Merker des offenen Buchs ziehen mit; ein vergebener Name wird nie überschrieben. ---------- */
  function umbenennenFenster(name, vorschlag = name) {
    app.fenster(`${kopf('stift', esc(fuelle(L('„{0}“ umbenennen', 'Rename “{0}”'), name)))}
     ${namensFeld('bib-umname', vorschlag)}
     ${app.regal?.()?.verbunden?.(name) ? `<p class="ftext" id="bib-loest">${L('Dieses Buch liegt auch auf dem Server. Mit einem anderen Namen wird es dein eigenes Buch, ohne Verbindung zum gemeinsamen.', 'This book is also on the server. With another name it becomes your own book, no longer connected to the shared one.')}</p>` : ''}
     <div class="reihe" style="margin-top:12px"><button class="knopf akz" data-a="bib-umbenennen-los" data-buch="${esc(name)}">${L('Umbenennen', 'Rename')}</button><button class="knopf" data-a="fenster-zu">${L('Abbrechen', 'Cancel')}</button></div>`);
    setTimeout(() => { const f = $('bib-umname'); if (f) { f.focus(); f.select(); } }, 30);
  }
  async function umbenennenLos(alt) {
    const name = ($('bib-umname')?.value || '').trim();
    if (!name) { melde(L('Bitte einen Namen eingeben.', 'Please enter a name.')); return; }
    app.fensterZu(); if (!(await app.klar(false))) return;
    return reihe(async () => {
      let r;
      try { r = await app.t().buchUmbenennen(alt, name); }
      catch (f) { melde(fuelle(L('Das Buch ließ sich nicht umbenennen: {0}', 'The book could not be renamed: {0}'), fehlerText(f))); neu(); return; }
      if (r.art === 'kann-nicht') { melde(L('Diese Fassung der App kann Bücher noch nicht umbenennen. Bitte die App aktualisieren.', 'This version of the app cannot rename books yet. Please update the app.')); return; }
      if (r.art === 'gleich') { melde(fuelle(L('„{0}“ heißt schon so', '“{0}” already has this name'), r.name)); return; }
      if (r.art === 'da') {
        app.fenster(`<h2>${esc(fuelle(L('„{0}“ gibt es schon', '“{0}” already exists'), r.name))}</h2><p class="ftext" id="bib-da">${L('Ein Buch mit diesem Namen liegt schon in der Bibliothek. Es wird nicht überschrieben.', 'A book with this name is already in the library. It is not overwritten.')}</p>
         <div class="reihe"><button class="knopf akz" data-a="bib-umbenennen" data-buch="${esc(alt)}" data-vorschlag="${esc(name)}">${L('Anderer Name', 'Other name')}</button><button class="knopf" data-a="fenster-zu">${L('Abbrechen', 'Cancel')}</button></div>`);
        return;
      }
      if (String(E().buch?.name || '').toLowerCase() === r.alt.toLowerCase()) { E().buch = { ...E().buch, name: r.name }; app.ohneMarke?.(); }   /* das offene Buch speichert ab jetzt in die neue Datei */
      void app.umbenannt?.(r.alt, r.name)?.catch?.(() => {});   /* wartet nicht auf einen Server, der gerade hängt */ E().bibFolge = app.m().folgeUmbenennen(E().bibFolge, r.alt, r.name);
      void app.regal?.()?.loesen?.(r.alt)?.catch?.(() => {});
      app.sichern(true); neu();
      melde(fuelle(L('„{0}“ heißt jetzt „{1}“', '“{0}” is now called “{1}”'), r.alt, r.name));
    });
  }

  const fehlerText = (f) => String(f?.message || f || '');
  async function wechseln(name) {
    app.fensterZu(); if (!(await app.klar(false))) return;
    return reihe(async () => {
      const t = app.t(), offen = E().buch?.name || null;
      if (!offen) await app.tresorAuto(); await app.vorWechsel?.();
      let r, eingang;
      try { r = await app.W.mit(L('Buch wird geöffnet …', 'Opening the book …'), () => t.buchWechseln(offen, offen ? app.text() : '', E().buch, name)); eingang = app.lies(r.text); }
      catch (f) { melde(fuelle(L('Das Buch ließ sich nicht öffnen: {0}', 'The book could not be opened: {0}'), fehlerText(f))); return; }
      E().buch = r.merker;   /* VOR dem Ersetzen: was danach gespeichert wird, gehört zum neuen Buch */
      app.ersetzeBuch(eingang);
      E().buch = { ...E().buch, pruef: await app.m().inhaltPruef(app.text()) };
      app.sichern(true); app.navNeu();
      melde(fuelle(L('Buch „{0}“ · {1} Rezepte', 'Book “{0}” · {1} recipes'), r.merker.name, app.anzahl()));
      void app.regal?.()?.aktualisieren?.(false, true);   /* gemeinsames Buch: Neues vom Server kommt beim Öffnen herein, hinaus geht nichts */
    });
  }
  async function dazu(name) {
    app.fensterZu(); if (!(await app.klar(false))) return;
    let eingang;
    try { eingang = app.lies(await app.W.mit(L('Buch wird gelesen …', 'Reading the book …'), () => app.t().buchLies(name))); }
    catch (f) { melde(fuelle(L('Das Buch ließ sich nicht lesen: {0}', 'The book could not be read: {0}'), fehlerText(f))); return; }
    app.dazu(eingang);   /* der Zusammenführen-Weg der App: Doppel-Erkennung, „Rückgängig“; gespeichert wird ins offene Buch */
  }

  /* ---------- neues Buch ---------- */
  function neuFenster(vorschlag = '') {
    const n = app.anzahl();
    app.fenster(`${kopf('bibliothek', L('Neues Buch', 'New book'))}
     <div class="liste bib-woher"><button class="zeile" data-a="einlesen-datei">${ic('datei')}<span>${L('Von diesem Gerät holen', 'Get from this device')}<small>${L('eine Datei mit Rezepten', 'a file with recipes')}</small></span>${ic('rechts', 'pf')}</button><button class="zeile" data-a="rg-auf">${ic('leute')}<span>${L('Vom Server holen', 'Get from the server')}<small>${L('gemeinsame Bücher mit Freunden', 'shared books with friends')}</small></span>${ic('rechts', 'pf')}</button></div>
     <p class="ftext bib-oder">${L('oder neu anlegen:', 'or create a new one:')}</p>
     ${namensFeld('bib-name', vorschlag, L('zum Beispiel: Torten & Backwaren', 'for example: Cakes & baking'))}
     <div class="liste" style="margin-top:8px"><label class="zeile"><input type="radio" name="bib-inhalt" value="jetzt" checked><span>${L('mit den Rezepten, die jetzt da sind', 'with the recipes that are here now')}<small>${esc(n === 1 ? L('1 Rezept', '1 recipe') : fuelle(L('{0} Rezepte', '{0} recipes'), n))}</small></span></label>
     <label class="zeile"><input type="radio" name="bib-inhalt" value="leer"><span>${L('leer', 'empty')}<small>${L('das offene Buch wird vorher gespeichert', 'the open book is saved first')}</small></span></label></div>
     <div class="reihe" style="margin-top:12px"><button class="knopf akz" data-a="bib-neu-los">${L('Anlegen', 'Create')}</button><button class="knopf" data-a="fenster-zu">${L('Abbrechen', 'Cancel')}</button></div>`);
    setTimeout(() => $('bib-name')?.focus(), 30);
  }
  async function neuLos() {
    const name = ($('bib-name')?.value || '').trim(), leer = document.querySelector('input[name="bib-inhalt"]:checked')?.value === 'leer';
    if (!name) { melde(L('Bitte einen Namen eingeben.', 'Please enter a name.')); return; }
    app.fensterZu(); if (!(await app.klar())) return;
    return reihe(async () => {
      const t = app.t(), offen = E().buch; await app.vorWechsel?.();
      try {
        if (offen) { const r0 = await t.buchSpeichern(offen.name, app.text(), offen); E().buch = r0.merker; }
        else await app.tresorAuto();
        const r = await t.buchNeu(name, leer ? app.leerText() : app.text(true));   /* eine Abschrift gehört zu keinem gemeinsamen Buch */
        if (r.art === 'da') {
          app.fenster(`<h2>${esc(fuelle(L('„{0}“ gibt es schon', '“{0}” already exists'), r.name))}</h2><p class="ftext" id="bib-da">${L('Ein Buch mit diesem Namen liegt schon in der Bibliothek. Es wird nicht überschrieben.', 'A book with this name is already in the library. It is not overwritten.')}</p>
           <div class="reihe"><button class="knopf akz" data-a="bib-buch" data-buch="${esc(r.name)}">${L('Dieses Buch öffnen …', 'Open this book …')}</button><button class="knopf" data-a="bib-neu" data-vorschlag="${esc(name)}">${L('Anderer Name', 'Other name')}</button><button class="knopf" data-a="fenster-zu">${L('Abbrechen', 'Cancel')}</button></div>`);
          return;
        }
        E().buch = r.merker;
        if (leer) app.ersetzeBuch(app.lies(app.leerText())); else if (offen) app.eigenesBuch?.();   /* Abgleich: eine Abschrift ist ein eigenes Buch, der Abgleich bleibt beim bisherigen */
        E().buch = { ...E().buch, pruef: await app.m().inhaltPruef(app.text()) };
        app.sichern(true); neu();
        melde(fuelle(L('Neues Buch „{0}“ angelegt und geöffnet', 'New book “{0}” created and opened'), r.name));
      } catch (f) { melde(fuelle(L('Das Buch ließ sich nicht anlegen: {0}', 'The book could not be created: {0}'), fehlerText(f))); }
    });
  }

  /** Ein leeres Buch anlegen und öffnen (für ein Buch vom Server). Ist der Name vergeben, bekommt es eine Zahl. Rückgabe: der Name, oder null. */
  async function leeresBuch(name) {
    if (!(await app.klar())) { melde(L('Dafür braucht die Bibliothek einen Ordner.', 'The library needs a folder for this.')); return null; }
    return reihe(async () => {
      const t = app.t(), offen = E().buch; await app.vorWechsel?.();
      try {
        if (offen) { const r0 = await t.buchSpeichern(offen.name, app.text(), offen); E().buch = r0.merker; } else await app.tresorAuto();
        let r = null; for (let i = 1; i < 50; i++) { r = await t.buchNeu(i === 1 ? name : `${name} ${i}`, app.leerText()); if (r.art !== 'da') break; } if (!r || r.art === 'da') return null;
        E().buch = r.merker; app.ersetzeBuch(app.lies(app.leerText())); E().buch = { ...E().buch, pruef: await app.m().inhaltPruef(app.text()) }; app.sichern(true); neu(); return r.merker.name;
      } catch (f) { melde(fuelle(L('Das Buch ließ sich nicht anlegen: {0}', 'The book could not be created: {0}'), fehlerText(f))); return null; }
    });
  }

  /* ---------- das offene Buch speichern (Leerlauf, Verlassen der App) ---------- */
  let gemeldet = false;
  function speichern() {
    return reihe(async () => {
      const b = E().buch; if (!b) return;
      const t = await app.tresor(); if (!t.kann) return;
      if (!app.bereit()) return;   /* Browser nach einem Neustart: erst nach einem Tipp „Zugriff bestätigen“ */
      try {
        const r = await t.buchSpeichern(b.name, app.text(), b);
        if (r.art === 'geschrieben' && E().buch?.name === b.name) { E().buch = r.merker; app.sichern(true); }
        gemeldet = false;
      } catch (f) { if (!gemeldet) { gemeldet = true; melde(fuelle(L('Das Buch „{0}“ ließ sich nicht speichern: {1}', 'The book “{0}” could not be saved: {1}'), b.name, fehlerText(f))); } }
    });
  }

  /* „Erste Schritte → Tresor-Ordner wählen und wiederherstellen“: liegt ein Buch in der Bibliothek, wird es angeboten. Zurück true, wenn ja. */
  async function angebot() {
    const t = app.t(); let l = []; try { l = await t.bibliothekListe(); } catch { l = []; }
    if (!l.length) return false;
    liste = l; gelesen = true; app.s.bibAuf = true; app.navNeu();
    const g = geordnet();
    app.fenster(`<h2 class="imp-kopf">${ic('bibliothek')}<span>${L('Bibliothek', 'Library')}<small>${esc(t.ordner.bibliothek)}</small></span></h2><p class="ftext">${L('Welches Buch soll offen sein?', 'Which book should be open?')}</p>
     <div class="liste" id="bib-angebot">${g.map((x) => `<button class="zeile" data-a="bib-buch" data-buch="${esc(x.name)}">${ic('buch')}<span>${esc(x.name)}<small>${esc(app.groesse(x.groesse))}</small></span>${ic('rechts', 'pf')}</button>`).join('')}</div>
     <div class="reihe" style="margin-top:12px"><button class="knopf" data-a="to-liste">${L('Lieber eine Sicherung einlesen …', 'Rather read a backup …')}</button><button class="knopf" data-a="fenster-zu">${L('Schließen', 'Close')}</button></div>`);
    return true;
  }

  /* ---------- Ziehen zum Umsortieren: am Griff sofort (Maus und Finger), an der Zeile nach langem Drücken ---------- */
  let zug = null;
  const zeileUnter = (x, y) => document.elementFromPoint(x, y)?.closest?.('.bib-buch');
  const markenWeg = () => document.querySelectorAll('.bib-buch.davor, .bib-buch.dahinter, .bib-buch.zieht').forEach((el) => el.classList.remove('davor', 'dahinter', 'zieht'));
  const losZiehen = () => { if (!zug || zug.an) return; zug.an = true; zug.el.classList.add('zieht'); try { navigator.vibrate?.(15); } catch { /* ohne */ } };
  let zeiger = '';
  document.addEventListener('pointerdown', (ev) => {
    const el = ev.target.closest?.('.bib-buch'); if (!el) return;
    zeiger = ev.pointerType || ''; if (ev.button > 0) return;
    const griff = !!ev.target.closest('.bib-griff');
    zug = { el, von: el.dataset.buch, x: ev.clientX, y: ev.clientY, an: false, uhr: griff ? 0 : setTimeout(losZiehen, 450) };
    if (griff) { losZiehen(); ev.preventDefault(); try { ev.target.setPointerCapture(ev.pointerId); } catch { /* geht auch ohne */ } }
  });
  document.addEventListener('pointermove', (ev) => {
    if (!zug) return;
    if (!zug.an) { if (Math.hypot(ev.clientX - zug.x, ev.clientY - zug.y) > 10) { clearTimeout(zug.uhr); zug = null; } return; }
    ev.preventDefault();
    document.querySelectorAll('.bib-buch.davor, .bib-buch.dahinter').forEach((el) => el.classList.remove('davor', 'dahinter'));
    const z = zeileUnter(ev.clientX, ev.clientY); if (!z || z === zug.el) return;
    const r = z.getBoundingClientRect(); z.classList.add(ev.clientY > r.top + r.height / 2 ? 'dahinter' : 'davor');
  }, { passive: false });
  const loslassen = (ev) => {
    if (!zug) return; const z0 = zug; zug = null; clearTimeout(z0.uhr); if (!z0.an) return;
    gezogenZeit = Date.now();
    const z = ev && ev.type !== 'pointercancel' ? zeileUnter(ev.clientX, ev.clientY) : null; markenWeg();
    if (!z || z.dataset.buch === z0.von) return;
    const r = z.getBoundingClientRect(), nach = ev.clientY > r.top + r.height / 2;
    E().bibFolge = app.m().folgeVerschieben(geordnet().map((x) => x.name), z0.von, z.dataset.buch, nach);   /* die ganze Folge, nicht nur ein Stück */
    app.sichern(true); app.navNeu();
  };
  document.addEventListener('pointerup', loslassen); document.addEventListener('pointercancel', loslassen);
  /* Rechtsklick (Maus) auf ein Buch: umbenennen. Mit dem Finger ist der Langdruck das Ziehen – dort öffnet sich nichts. */
  document.addEventListener('contextmenu', (ev) => {
    const el = ev.target.closest?.('.bib-buch'); if (!el) return;
    ev.preventDefault();
    if (zeiger === 'touch' || zeiger === 'pen' || zug?.an) return;
    umbenennenFenster(el.dataset.buch);
  });

  const A = {
    'bib-buch': (e) => buchTipp(e.dataset.buch),
    'bib-wechseln': (e) => wechseln(e.dataset.buch),
    'bib-dazu': (e) => dazu(e.dataset.buch),
    'bib-neu': (e) => neuFenster(e?.dataset?.vorschlag || ''),
    'bib-neu-los': () => neuLos(),
    'bib-umbenennen': (e) => umbenennenFenster(e.dataset.buch, e.dataset.vorschlag || e.dataset.buch),
    'bib-umbenennen-los': (e) => umbenennenLos(e.dataset.buch),
    'bib-ordner': async () => { if (await app.waehlen()) neu(); },
    'bib-bestaetigen': async () => { await app.klar(false); neu(); },
  };
  return { html, A, speichern, angebot, neu, leeresBuch, da: (n) => liste == null || liste.some((x) => x.name.toLowerCase() === String(n).toLowerCase()) };
}
