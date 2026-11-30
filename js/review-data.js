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
    id: 'question-code',
    title: 'QUESTION e CODE nel terminale, senza aspetto di pulsanti',
    text: `<p><q>allora sicuro question e code non vanno nel pannello sotto, non sono pannelli che si aprono ma funzioni, rimangono nel terminale, ma non con quell'aspetto da pulsanti</q> · <q>interessanti, ma non capisco come funzionano</q></p>
      <p>Funzionano come i pulsanti di oggi: si toccano. Quando NOVA aspetta, la riga di Mission Control offre le due cose che puoi mandarle, <b>question</b> e <b>code</b>; sotto il puntatore la parola si sottolinea. Toccando <b>question</b>, la stessa riga diventa la domanda da comporre: dice in grigio «Tap a hatch…» e sotto compare la mappa; poi i 10 minuti, poi SEND QUESTION. Toccando <b>code</b>, la riga diventa quella del codice, con le tre cifre da scrivere e SEND CODE. Le due parole non vengono mandate a NOVA e non restano nella conversazione: scompaiono appena ne scegli una. Ogni direzione ha tre schermate: in attesa, toccato question, toccato code. Cambia solo come sono scritte le due parole: A sulla riga, dopo «MC>»; B in un menu numerato sotto; C come le righe dei rapporti allegati. La mia posizione: A.</p>`,
    screens: [
      shot(L(live({ tab: 'map', log: LOG1 }, { ...E, barMeters: 'glass', noLinkLed: true, sendStyle: 'cmd' })), 'A · 1 · NOVA aspetta: «question / code» sulla riga'),
      shot(L(live({ tab: 'map', log: LOG1, askStep: 1 }, { ...E, barMeters: 'glass', noLinkLed: true, sendStyle: 'cmd' })), 'A · 2 · Toccato «question»: la riga diventa la domanda'),
      shot(L(live({ tab: 'map', log: LOG1, codeStep: 1, codeInput: '' }, { ...E, barMeters: 'glass', noLinkLed: true, sendStyle: 'cmd' })), 'A · 3 · Toccato «code»: la riga diventa il codice'),
      shot(P(live({ tab: 'ask', log: LOG1 }, { ...E, noLinkLed: true, sendStyle: 'cmd' }), { scroll: 'bottom' }), 'A · Telefono, in attesa'),
      shot(L(live({ tab: 'map', log: LOG1 }, { ...E, barMeters: 'glass', noLinkLed: true, sendStyle: 'menu' })), 'B · 1 · NOVA aspetta: il menu'),
      shot(L(live({ tab: 'map', log: LOG1, askStep: 1 }, { ...E, barMeters: 'glass', noLinkLed: true, sendStyle: 'menu' })), 'B · 2 · Toccato «[1] QUESTION»'),
      shot(L(live({ tab: 'map', log: LOG1 }, { ...E, barMeters: 'glass', noLinkLed: true, sendStyle: 'att' })), 'C · 1 · NOVA aspetta: le due righe'),
      shot(L(live({ tab: 'map', log: LOG1, askStep: 1 }, { ...E, barMeters: 'glass', noLinkLed: true, sendStyle: 'att' })), 'C · 2 · Toccato «> QUESTION»'),
      shot(L(live({ tab: 'map', log: LOG2 }, { ...E, barMeters: 'glass', noLinkLed: true, sendStyle: 'cmd' })), 'A · Domande finite: resta solo «code»'),
      shot(L(live({ tab: 'map', log: LOG1 }, { ...E, barMeters: 'glass', noLinkLed: true })), 'Oggi: i pulsanti'),
    ],
    options: [
      { key: 'A', label: 'A · Comandi sulla riga di MC', rec: true },
      { key: 'B', label: 'B · Menu numerato' },
      { key: 'C', label: 'C · Come le righe dei rapporti' },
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
  id: 'kepler-9-2026-11-30o', title: 'NOVA // Kepler-9 Sabotage · da decidere, 2026-11-30 (quindicesimo giro)', problems, onScreen,
}));
