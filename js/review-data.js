// What is still to decide on NOVA, one problem at a time (review.html; the layout is review/review.js, the same in
// every project of David's). What is decided goes to the archive of the boards, mocks.html. The screens are the
// game's own, drawn by the same functions as the game and the archive (js/mocks.js); where a proposal changes only a
// text, the screen of today is drawn and that text is changed on it (fix()).
import { mountReview } from '../review/review.js';
import { generateCase } from './generator.js';
import { BRIEFING_DONE } from './texts.js';
import { phone, laptop, chosen, liveState, BASE, HELD, ARCH2, LOG1, LOG2 } from './mocks.js';
import { shutWindow } from './winfx.js';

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

// a case left open when a new one was accepted, in the archive (the word is the proposal of this round)
const ABANDONED = { code: 'K9-QT3N', ending: 'abandoned', sent: null, asked: 1, left: 4 * 60000 + 18000, log: [] };
const ARCH3 = [ARCH2[0], ABANDONED, ...ARCH2.slice(1)];

// the console during a case, as the game is today
const live = (s = {}, extra = {}) => game({ flow: 'live', stage: BRIEFING_DONE, state: liveState(BRIEFING_DONE, s), ...extra });
// the empty console with the case left open; cases: what is on it (the archive, or not)
const empty = (cases = { style: 'key', archive: ARCH2 }, extra = {}) => home({ saved: HELD, cases, ...extra });
const statusV = (status, extra = {}) => home({ cases: { style: 'link', tab: 'archive', archive: ARCH3, fileC: generateCase(extra.expand || ABANDONED.code), status, ...extra } });

// the panel at the page's opening: its glass lights up as a window opens, with its flash, inside its bezel, and its words
// light up one after the other (2026-11-30: «il flash che ha lo schermo [...] ce lo vedo al caricamento della pagina,
// come di accensione»)
const powerOn = (el, together = false) => {
  const glass = el.querySelector('.cs-panel-in');
  if (!glass || glass.dataset.busy) return;
  glass.dataset.busy = '1';
  glass.classList.remove('win-arrive'); void glass.offsetWidth;
  glass.classList.add('win-arrive');
  glass.querySelectorAll('.cs-pi').forEach((p, i) => { p.classList.remove('btn-in'); void p.offsetWidth; p.style.animationDelay = `${380 + (together ? 0 : i * 120)}ms`; p.classList.add('btn-in'); });
  setTimeout(() => { glass.classList.remove('win-arrive'); delete glass.dataset.busy; }, 1600);
};
// a case closes: the windows go one after the other, last come first out, in the way of the proposal (kind a, b, c);
// the words of the panel go at once, and those of the empty console light up; then all is as before
const MENU_EMPTY = ['CASES', 'ARCHIVE'];
const shutAll = (el, kind) => {
  const frame = el.querySelector('.mock-frame');
  if (!frame || frame.dataset.busy) return;
  frame.dataset.busy = '1';
  const q = (s) => [...frame.querySelectorAll(s)];
  const wins = [...q('.win-oxygen'), ...q('.win-questions'), ...q('.live-left > .win'), ...q('.live-right .win').reverse(), ...q('.live-right .hint, .live-right .rw-title'), ...q('.win-term')];
  const glass = frame.querySelector('.cs-panel-in');
  const before = glass?.innerHTML;
  const GAP = 70;
  // (what is not a window, the title and the hint of the reports column, simply goes)
  wins.forEach((w, i) => setTimeout(() => { if (kind === 'real' && w.matches('.win')) shutWindow(w); else w.classList.add(w.matches('.win') ? `shut-${kind}` : 'shut-b'); }, i * GAP));
  const after = wins.length * GAP + 160;
  setTimeout(() => {
    if (!glass) return;
    glass.innerHTML = MENU_EMPTY.map((l, i) => `<button type="button" class="cs-pi ${i === 0 ? 'is-on' : ''}">${l}</button>`).join('');
    glass.querySelectorAll('.cs-pi').forEach((p) => { p.style.animationDelay = '120ms'; p.classList.add('btn-in'); });
  }, after);
  setTimeout(() => {
    wins.forEach((w) => { w.classList.remove(`shut-${kind}`, 'shut-b'); w.style.visibility = ''; });
    if (glass) glass.innerHTML = before;
    delete frame.dataset.busy;
  }, after + 2200);
};
const shotPlay = (html, caption, play) => ({ html, caption, play });
const PANEL = { ledPanel: 'screen', barTilt: true, panelPlace: 'left', ledsBy: 'power' };
const LONG = { ...PANEL, panelPlace: 'long' };
const TRAP = { ...LONG, panelCells: 'start' };
const E = { ...LONG, panelCells: 'start', keepGrille: 'left' };

const problems = [
  {
    id: 'istruzioni',
    title: 'Le istruzioni di una domanda le dà la console, non NOVA',
    text: `<p><q>secondo me se pigio question, poi è l'interfaccia che mi guida a fare la domanda a nova, non è nova che mi guida a fare a nova la domanda, non avrebbe senso. quindi tap a hatch ecc. non è neva che lo dice.</q></p>
      <p>Vale per le due righe che guidano una domanda: «Tap a hatch to ask if it opened, or a module to ask about motion.» e «Which 10 minutes?». Le parole restano quelle; cambia chi le dice. A: una riga della console, senza nome davanti, grigia e in corsivo. B: la riga di Mission Control ancora vuota la mostra in grigio, come un campo da riempire, finché non scegli. «Life Support cannot be selected…» resta di NOVA, come avevi detto. La mia posizione: B, perché le istruzioni stanno dove stai scrivendo la domanda, e la conversazione resta di due voci sole.</p>`,
    screens: [
      shot(L(live({ tab: 'map', askStep: 1 }, { ...E, barMeters: 'glass', noLinkLed: true, hintAs: 'sys' })), 'A · Toccato QUESTION'),
      shot(L(live({ tab: 'map', askStep: 2, draft: { kind: 'hatch', what: 'N-K', a: null, b: null } }, { ...E, barMeters: 'glass', noLinkLed: true, hintAs: 'sys' })), 'A · Scelto il portello'),
      shot(L(live({ tab: 'map', askStep: 1 }, { ...E, barMeters: 'glass', noLinkLed: true, hintAs: 'draft' })), 'B · Toccato QUESTION'),
      shot(L(live({ tab: 'map', askStep: 2, draft: { kind: 'hatch', what: 'N-K', a: null, b: null } }, { ...E, barMeters: 'glass', noLinkLed: true, hintAs: 'draft' })), 'B · Scelto il portello'),
      shot(P(live({ tab: 'ask', askStep: 1 }, { ...E, noLinkLed: true, hintAs: 'draft' }), { scroll: 'bottom' }), 'B · Telefono'),
      shot(L(live({ tab: 'map', askStep: 1 }, { ...E, barMeters: 'glass', noLinkLed: true })), 'Oggi: le dice NOVA'),
    ],
    options: [
      { key: 'A', label: 'A · Una riga della console, senza nome' },
      { key: 'B', label: 'B · Nella riga vuota di Mission Control', rec: true },
      { key: 'C', label: 'C · NOVA, come oggi' },
    ],
  },
  {
    id: 'tasti-pannello',
    title: 'QUESTION e CODE nel pannello, dopo l\'ossigeno',
    text: `<p><q>altro cambiamento drastico: e se question e code finissero a destra della barra d'ossigeno? e il numero di domande rimaste lo omettiamo? anche perché nova ci ricorda già quante domande possiamo fare. altrimenti pensa a dove sarebbe meglio metterlo, nel terminale? in quale forma? lo vorrei piuttosto minimale</q></p>
      <p>Sviluppo la tua idea, sul laptop: durante un caso il pannello ha BRIEFING e MAP, poi l'ossigeno, poi <b>QUESTION</b> e <b>CODE</b> (rosso, come era il tasto). Nella conversazione non ci sono più pulsanti: la riga di Mission Control resta vuota finché non tocchi QUESTION o CODE, poi la domanda o il codice si scrivono lì come oggi. QUESTION si spegne quando le domande sono finite, CODE quando il codice è partito. Le domande rimaste: A, non ci sono (NOVA lo dice dopo ogni risposta); B, due segni piccoli dentro QUESTION, gli stessi della finestra QUESTIONS. Sul telefono non cambia niente: il pannello ha già i quattro canali, e QUESTION e CODE restano nella conversazione. La mia posizione: B. Il numero è un'informazione che serve mentre ragioni, e dentro il tasto che lo consuma non occupa altro posto; NOVA lo dice solo dopo ogni risposta.</p>`,
    screens: [
      shot(L(live({ tab: 'map' }, { ...E, barMeters: 'glass', noLinkLed: true, panelKeys: 'plain' })), 'A · Durante un caso'),
      shot(L(live({ tab: 'map', log: LOG1 }, { ...E, barMeters: 'glass', noLinkLed: true, panelKeys: 'plain' })), 'A · Dopo una domanda'),
      shot(L(live({ tab: 'map' }, { ...E, barMeters: 'glass', noLinkLed: true, panelKeys: 'pips' })), 'B · Durante un caso'),
      shot(L(live({ tab: 'map', log: LOG1 }, { ...E, barMeters: 'glass', noLinkLed: true, panelKeys: 'pips' })), 'B · Dopo una domanda: un segno spento'),
      shot(L(live({ tab: 'map', log: LOG2 }, { ...E, barMeters: 'glass', noLinkLed: true, panelKeys: 'pips' })), 'B · Domande finite: QUESTION spento'),
      shot(L(live({ tab: 'map', askStep: 1 }, { ...E, barMeters: 'glass', noLinkLed: true, panelKeys: 'pips' })), 'B · Toccato QUESTION'),
      shot(L(live({ tab: 'map' }, { ...E, barMeters: 'glass', noLinkLed: true })), 'Oggi'),
    ],
    options: [
      { key: 'A', label: 'A · Senza il numero delle domande' },
      { key: 'B', label: 'B · Due segni dentro QUESTION', rec: true },
      { key: 'C', label: 'C · No, restano nella conversazione' },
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
  id: 'kepler-9-2026-11-30m', title: 'NOVA // Kepler-9 Sabotage · da decidere, 2026-11-30 (tredicesimo giro)', problems, onScreen,
}));
