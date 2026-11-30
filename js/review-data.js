// What is still to decide on NOVA, one problem at a time (review.html; the layout is review/review.js, the same in
// every project of David's). What is decided goes to the archive of the boards, mocks.html. The screens are the
// game's own, drawn by the same functions as the game and the archive (js/mocks.js); where a proposal changes only a
// text, the screen of today is drawn and that text is changed on it (fix()).
import { mountReview } from '../review/review.js';
import { generateCase } from './generator.js';
import { BRIEFING_DONE } from './texts.js';
import { phone, laptop, chosen, liveState, BASE, HELD, ARCH2, OPENCASE, CALL } from './mocks.js';

// the console as the game is today (js/app.js): the code from NOVA's conversation, asked about in a window, no red key
const game = (extra = {}) => chosen({ codeAlt: 'nova', noCodeKey: true, codeAsk: 'modal', ...extra });
const home = (extra = {}) => game({ flow: 'live', stage: -1, state: liveState(-1), ...extra });
const L = (view, opts = {}) => laptop(view, { cls: BASE, big: true, ...opts });
const P = (view, opts = {}) => phone(view, { cls: BASE, ...opts });

// a frame of a board of the archive, as a screen: its picture and its caption
const fromFig = (fig, prefix = '') => {
  const m = fig.match(/^<figure class="mock-fig">([\s\S]*)<figcaption>([\s\S]*?)<\/figcaption><\/figure>$/);
  return m ? { html: m[1], caption: prefix + m[2] } : { html: fig, caption: prefix };
};

// what a proposal changes on a screen of today: [text found, HTML put in its place] or [selector, HTML]
const norm = (t) => t.replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
function fix(el, changes) {
  for (const [what, html] of changes) {
    if (what.startsWith('@')) { el.querySelectorAll(what.slice(1)).forEach((n) => { n.innerHTML = html; }); continue; }
    const all = [...el.querySelectorAll('.tl-txt, .win-title, p, dd, dt, span, b')].filter((n) => norm(n.textContent) === what);
    all.filter((n) => !all.some((o) => o !== n && n.contains(o))).forEach((n) => { n.innerHTML = html; });
  }
}
// a line of the conversation brought into sight, in the middle of NOVA's window
function reveal(el, text) {
  const row = [...el.querySelectorAll('.win-term .tl')].find((r) => norm(r.textContent).includes(text));
  const body = row?.closest('.win-body');
  if (!body) return;
  const k = body.getBoundingClientRect().height / body.offsetHeight || 1;
  body.scrollTop += (row.getBoundingClientRect().top - body.getBoundingClientRect().top) / k - body.clientHeight / 3;
}
const shot = (html, caption, changes = [], then = null) => ({ html, caption, after: (el) => { fix(el, changes); then?.(el); } });

const tabsK = (tabs, tab = 'cases') => ({ style: 'tabs2', tabs, tab, open: OPENCASE, incoming: CALL, archive: ARCH2 });
// a case left open when a new one was accepted, in the archive (the word is the proposal of this round)
const ABANDONED = { code: 'K9-QT3N', ending: 'abandoned', sent: null, asked: 1, left: 0, log: [] };
const ARCH3 = [ARCH2[0], ABANDONED, ...ARCH2.slice(1)];

// the console during a case, as the game is today
const live = (s = {}, extra = {}) => game({ flow: 'live', stage: BRIEFING_DONE, state: liveState(BRIEFING_DONE, s), ...extra });
// the empty console with the case left open; cases: what is on it (the archive, or not)
const empty = (cases = { style: 'key', archive: ARCH2 }, extra = {}) => home({ saved: HELD, cases, ...extra });
const panelFrames = (kind) => [
  shot(L(live({ tab: 'map' }, { ledPanel: kind })), 'Laptop, durante un caso: BRIEFING e MAP'),
  shot(P(live({ tab: 'ask' }, { ledPanel: kind })), 'Telefono, durante un caso: i quattro canali'),
  shot(L(empty(undefined, { ledPanel: kind })), 'Laptop, console vuota: CASES e ARCHIVE'),
  shot(L(empty({ style: 'key', tab: 'archive', archive: ARCH2 }, { ledPanel: kind })), 'Laptop, toccato ARCHIVE'),
  shot(P(empty({ style: 'key', tab: 'archive', archive: ARCH2 }, { ledPanel: kind })), 'Telefono, toccato ARCHIVE'),
];
const statusV = (status, extra = {}) => home({ cases: { style: 'link', tab: 'archive', archive: ARCH3, fileC: generateCase(extra.expand || ABANDONED.code), status, ...extra } });

const problems = [
  {
    id: 'pannello',
    title: 'Un pannello di luce, touch, al posto dei tasti',
    text: `<p><q>se invece dei pulsanti fisici "briefing e map" avessimo un piccolo pannello led lì, touch, che cambia il menu, così risolviamo i problemi una volta per tutti?</q></p>
      <p>Sviluppo la tua idea. Dove c'erano i tasti c'è un vetro scuro incassato nella barra, e le voci sono scritte con la luce dei LED. Il menu cambia con quello che fa la console: durante un caso i canali (BRIEFING e MAP sul laptop, i quattro sul telefono), a console vuota CASES e ARCHIVE. Così l'archivio ha il suo posto solo quando la console è vuota, e non c'è un tasto in più. Due modi di disegnarlo. La mia posizione: A, perché si legge come il menu di un piccolo display, non come tasti.</p>`,
    screens: [
      ...panelFrames('row').map((s) => ({ ...s, caption: `A · ${s.caption}` })),
      ...panelFrames('cells').map((s) => ({ ...s, caption: `B · ${s.caption}` })),
    ],
    options: [
      { key: 'A', label: 'A · Una riga di voci, quella scelta accesa piena', rec: true },
      { key: 'B', label: 'B · Ogni voce nella sua cella di luce' },
      { key: 'C', label: 'C · No, restano i tasti' },
    ],
  },
  {
    id: 'caso-aperto',
    title: 'Dove sta il caso aperto',
    text: `<p><q>comunque il caso aperto meglio sopra, se lo teniamo così, se invece roviamo il modo di compattarlo a una riga, potrebbe stare bene anche sotto?</q></p>
      <p>Sviluppo la seconda parte: il caso aperto su una riga sola, come un rapporto chiuso (il numero, l'ossigeno, CONTINUE), sotto la chiamata. La mia posizione: B. Su una riga non fa concorrenza alla chiamata, che è la cosa nuova a cui rispondere, e resta in vista.</p>`,
    screens: [
      shot(L(home({ saved: HELD })), 'A · Sopra, come oggi'),
      shot(P(home({ saved: HELD })), 'A · Telefono'),
      shot(L(home({ saved: HELD, heldBelow: true, heldRow: true })), 'B · Una riga, sotto la chiamata'),
      shot(P(home({ saved: HELD, heldBelow: true, heldRow: true })), 'B · Telefono'),
    ],
    options: [
      { key: 'A', label: 'A · Sopra, come oggi' },
      { key: 'B', label: 'B · Una riga, sotto la chiamata', rec: true },
    ],
  },
  {
    id: 'linguette',
    title: 'Le linguette, con la forma di quella del gioco',
    text: `<p><q>sicuramente non queste linguette, non hai ripreso la forma della linguetta che abbiamo</q></p>
      <p>Ho rimisurato la linguetta del gioco: sporge di 14 px, ha l'angolo smussato a sinistra, scende a 45 gradi a destra, ed è lunga 214 px fino a dove scende. Le mie erano alte e smussate uguali, ma corte quanto il nome: sembravano gobbe. Qui ognuna è lunga come quella del gioco. Sul telefono due da 214 px non ci stanno, quindi si dividono la larghezza della finestra: lì sono più corte, ed è l'unica cosa diversa. Le linguette servono solo se non scegli il pannello del problema #1; non ho una posizione.</p>`,
    screens: [
      shot(L(home({ cases: tabsK('game') })), 'Laptop: CASES'),
      shot(L(home({ cases: tabsK('game', 'archive') })), 'Laptop: ARCHIVE'),
      shot(P(home({ cases: tabsK('game') })), 'Telefono: CASES'),
      shot(P(home({ cases: tabsK('game', 'archive') })), 'Telefono: ARCHIVE'),
      shot(L(home({ cases: { style: 'tabs', open: OPENCASE, incoming: CALL, archive: ARCH2 } })), 'Per confronto: la linguetta del gioco, sola'),
    ],
    options: [
      { key: 'A', label: 'A · Così: la forma è quella giusta' },
      { key: 'B', label: 'B · Nessuna: le linguette no' },
    ],
  },
  {
    id: 'archivio',
    title: 'Come si arriva all\'archivio',
    text: `<p>Restano la riga «ARCHIVE · 4» (A) e gli strumenti di sviluppo (C), e ora il pannello del problema #1 (P) e le linguette del #3 (L). La mia posizione: P, se il pannello va; altrimenti A.</p>`,
    screens: [
      shot(L(empty(undefined, { ledPanel: 'row' })), 'P · Il pannello, a console vuota'),
      shot(L(empty({ style: 'link', archive: ARCH2 })), 'A · Una riga, «ARCHIVE · 4», nella finestra della chiamata'),
      shot(L(home({ cases: tabsK('game') })), 'L · Le linguette lunghe'),
      shot(L(home({ saved: HELD })), 'C · Nessun accesso sulla console: solo negli strumenti di sviluppo'),
    ],
    options: [
      { key: 'P', label: 'P · Il pannello di luce', rec: true },
      { key: 'A', label: 'A · Una riga, «ARCHIVE · 4», nella chiamata' },
      { key: 'L', label: 'L · Le linguette' },
      { key: 'C', label: 'C · Solo negli strumenti di sviluppo' },
    ],
  },
  {
    id: 'stato',
    title: 'Lo stato di un caso, nell\'archivio',
    text: `<p><q>se tanto lo stato è scritto nel caso, non lo mostrerei già fuori, cioè prima di aprire il caso, o quantomeno non ripeterei mission ogni volta, anche perché sono casi, non missioni: la schermata finale quando si perde, o si vince, deve riferirsi alla missione di kepler-9, ma per la console, è caso chiuso con successo o fallito.</q></p>
      <p>La schermata finale resta com'è (MISSION SUCCESSFUL o MISSION FAILED). Nell'archivio lo stato si dice da caso: <b>Closed · Successful</b>, <b>Closed · Failed</b>, <b>Abandoned</b>. A: fuori niente, e lo stato è la prima riga della scheda, STATUS_. B: fuori una parola sola, SUCCESSFUL, FAILED o ABANDONED, senza MISSION. La mia posizione: A, la tua prima scelta: l'elenco resta un elenco di numeri, e lo stato si legge aprendo il caso.</p>`,
    screens: [
      shot(L(statusV('inside')), 'A · L\'archivio'),
      shot(L(statusV('inside', { expand: ARCH2[1].code, docs: [] })), 'A · Un caso fallito, aperto'),
      shot(L(statusV('inside', { expand: ABANDONED.code, docs: [] })), 'A · Il caso abbandonato, aperto'),
      shot(L(statusV('short')), 'B · L\'archivio'),
      shot(L(statusV('short', { expand: ABANDONED.code, docs: [] })), 'B · Il caso abbandonato, aperto'),
    ],
    options: [
      { key: 'A', label: 'A · Fuori niente, STATUS_ dentro', rec: true },
      { key: 'B', label: 'B · Fuori una parola, senza MISSION' },
    ],
  },
];

// in the console NOVA's conversation rests at its last line, and a frame starts where its board asked
const onScreen = (el) => {
  el.querySelectorAll('.screen-live .win-term .win-body').forEach((b) => { b.scrollTop = b.scrollHeight; });
  el.querySelectorAll('[data-scroll]').forEach((frame) => {
    const f = frame.querySelector('.cs-screen > .cs-scroll, .cs-mon-main .cs-scroll') || frame;
    f.scrollTop = frame.dataset.scroll === 'bottom' ? f.scrollHeight : Number(frame.dataset.scroll);
  });
};

document.fonts.ready.then(() => mountReview(document.getElementById('review'), {
  id: 'kepler-9-2026-11-30d', title: 'NOVA // Kepler-9 Sabotage · da decidere, 2026-11-30 (quarto giro)', problems, onScreen,
}));
