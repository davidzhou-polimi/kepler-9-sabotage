// What is still to decide on NOVA, one problem at a time (review.html; the layout is review/review.js, the same in
// every project of David's). What is decided goes to the archive of the boards, mocks.html. The screens are the
// game's own, drawn by the same functions as the game and the archive (js/mocks.js); where a proposal changes only a
// text, the screen of today is drawn and that text is changed on it (fix()).
import { mountReview } from '../review/review.js';
import { generateCase } from './generator.js';
import { BRIEFING_DONE } from './texts.js';
import { phone, laptop, chosen, liveState, BASE, HELD, ARCH2 } from './mocks.js';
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

const problems = [
  {
    id: 'pannello-lungo',
    title: 'Il pannello lungo tutta la barra, senza la targhetta',
    text: `<p><q>e se il secondo pannello fosse lungo tutta la barra? la targhetta magari la togliamo?</q></p>
      <p>Sviluppo la tua idea, sul laptop: il pannello va dal bordo sinistro fino ai LED, la targhetta non c'è più e nemmeno la griglia, che non avrebbe più posto; a destra restano i LED e l'accensione (B, come hai scelto). Due modi per le voci: A, si dividono tutta la lunghezza; B, restano larghe come oggi, a sinistra, e il resto del vetro è vuoto. La mia posizione: B. Con due sole voci, A le fa lunghe mezzo schermo, e con B il pannello resta uno schermo con il suo menu. Sul telefono non cambia niente.</p>`,
    screens: [
      shot(L(live({ tab: 'map' }, { ...LONG, panelCells: 'fill' })), 'A · Le voci si dividono la lunghezza'),
      shot(L(empty(undefined, { ...LONG, panelCells: 'fill' })), 'A · Console vuota'),
      shot(L(live({ tab: 'map' }, { ...LONG, panelCells: 'start' })), 'B · Le voci a sinistra, il resto del vetro vuoto'),
      shot(L(empty(undefined, { ...LONG, panelCells: 'start' })), 'B · Console vuota'),
      shot(L(live({ tab: 'map' }, { ...LONG, panelCells: 'start', keepGrille: true })), 'D · Come B, con la griglia di ventilazione'),
      shot(L(empty(undefined, { ...LONG, panelCells: 'start', keepGrille: true })), 'D · Console vuota'),
      shot(L(live({ tab: 'map' }, PANEL)), 'Com\'è deciso adesso: il pannello a sinistra, la targhetta, i LED vicino all\'accensione'),
    ],
    options: [
      { key: 'A', label: 'A · Le voci su tutta la lunghezza' },
      { key: 'B', label: 'B · Le voci a sinistra', rec: true },
      { key: 'D', label: 'D · Le voci a sinistra, e la griglia di ventilazione prima dei LED' },
      { key: 'C', label: 'C · No, come è deciso adesso' },
    ],
  },
  {
    id: 'barra-trapezio',
    title: 'La barra a trapezio, vista dall\'alto',
    text: `<p><q>poi vorrei facessi una prova anche di rendere la barra sotto un trapezoidale, infatti lo schermo ha angoli arrotondati, ha poco senso come la barra si attacca, e la prospettiva, che le cose sono viste dall'alto, ma la barra rimane rettangolare</q></p>
      <p>Sviluppo la tua idea. Vista dall'alto, la barra è un piano che viene verso di te: il bordo lontano, in alto, è largo quanto la cornice dello schermo e si attacca lì sotto; il bordo vicino, in basso, è largo tutta la pagina. Perché si allarghi, lo schermo si stringe un poco ai lati. Le viti in alto seguono gli angoli. Due inclinazioni: A leggera (18 px per lato sul laptop, 10 sul telefono), B più forte (38 e 18). La mia posizione: A, perché si legge come prospettiva senza rubare schermo. I riquadri sono con il pannello lungo (prova B del problema #1); vale uguale con le altre.</p>`,
    screens: [
      shot(L(live({ tab: 'map' }, { ...TRAP, barTrap: 'slight' })), 'A · Leggera'),
      shot(L(empty(undefined, { ...TRAP, barTrap: 'slight' })), 'A · Console vuota'),
      shot(P(live({ tab: 'ask' }, { ...TRAP, barTrap: 'slight' })), 'A · Telefono'),
      shot(L(live({ tab: 'map' }, { ...TRAP, barTrap: 'strong' })), 'B · Più forte'),
      shot(P(live({ tab: 'ask' }, { ...TRAP, barTrap: 'strong' })), 'B · Telefono'),
      shot(L(live({ tab: 'map' }, TRAP)), 'Oggi: la barra rettangolare'),
    ],
    options: [
      { key: 'A', label: 'A · Leggera', rec: true },
      { key: 'B', label: 'B · Più forte' },
      { key: 'C', label: 'C · No, rettangolare' },
    ],
  },
  {
    id: 'chiusura',
    title: 'La chiusura A: la cornice che si abbassa davvero',
    text: `<p><q>spero che tu non stia solo schiacciando le finestre, perché l'impressione è quela</q></p>
      <p>Sì, le schiacciavo: tutta la finestra veniva ridotta in altezza, e così anche le sue linee diventavano sottili. Ora no. Il contenuto sparisce di colpo; al suo posto resta la cornice vuota, che viene ridisegnata a ogni altezza come una finestra di quell'altezza: la linguetta, gli angoli smussati e le linee dello stesso spessore, mentre si abbassa verso il centro fino alla sua riga, in 0,16 s. Guardala qui; parte da sola e «Guarda» la ripete.</p>`,
    screens: [
      shotPlay(L(live({ tab: 'map' }, PANEL)), 'Laptop: un caso si chiude', (el) => shutAll(el, 'real')),
      shotPlay(P(live({ tab: 'ask' }, PANEL)), 'Telefono: un caso si chiude', (el) => shutAll(el, 'real')),
    ],
    options: [
      { key: 'A', label: 'A · Così', rec: true },
      { key: 'B', label: 'B · Da correggere (scrivi cosa nei commenti)' },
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
  id: 'kepler-9-2026-11-30i', title: 'NOVA // Kepler-9 Sabotage · da decidere, 2026-11-30 (nono giro)', problems, onScreen,
}));
