// What is still to decide on NOVA, one problem at a time (review.html; the layout is review/review.js, the same in
// every project of David's). What is decided goes to the archive of the boards, mocks.html. The screens are the
// game's own, drawn by the same functions as the game and the archive (js/mocks.js); where a proposal changes only a
// text, the screen of today is drawn and that text is changed on it (fix()).
import { mountReview } from '../review/review.js';
import { generateCase } from './generator.js';
import { BRIEFING_DONE } from './texts.js';
import { phone, laptop, chosen, liveState, BASE, HELD, ARCH2 } from './mocks.js';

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
const powerOn = (el) => {
  const glass = el.querySelector('.cs-panel-in');
  if (!glass || glass.dataset.busy) return;
  glass.dataset.busy = '1';
  glass.classList.remove('win-arrive'); void glass.offsetWidth;
  glass.classList.add('win-arrive');
  glass.querySelectorAll('.cs-pi').forEach((p, i) => { p.classList.remove('btn-in'); void p.offsetWidth; p.style.animationDelay = `${380 + i * 120}ms`; p.classList.add('btn-in'); });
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
  wins.forEach((w, i) => setTimeout(() => w.classList.add(w.matches('.win') ? `shut-${kind}` : 'shut-b'), i * GAP));
  const after = wins.length * GAP + 160;
  setTimeout(() => {
    if (!glass) return;
    glass.innerHTML = MENU_EMPTY.map((l, i) => `<button type="button" class="cs-pi ${i === 0 ? 'is-on' : ''}">${l}</button>`).join('');
    glass.querySelectorAll('.cs-pi').forEach((p, i) => { p.style.animationDelay = `${120 + i * 120}ms`; p.classList.add('btn-in'); });
  }, after);
  setTimeout(() => {
    wins.forEach((w) => w.classList.remove(`shut-${kind}`, 'shut-b'));
    if (glass) glass.innerHTML = before;
    delete frame.dataset.busy;
  }, after + 2200);
};
const shotPlay = (html, caption, play) => ({ html, caption, play });
const PANEL = { ledPanel: 'screen', barTilt: true, panelPlace: 'center' };
const SHUT = { a: 'Il contenuto sparisce, poi la cornice si chiude nella sua riga', b: 'Sparisce tutto insieme, di colpo', c: 'Il contenuto sparisce, poi la cornice si arrotola fino al titolo' };

const problems = [
  {
    id: 'pannello',
    title: 'Il pannello: nella barra sul laptop, sotto lo schermo sul telefono',
    text: `<p><q>io intendevo solo su mobile, su desktop rimane inline, magari centrato? prova a mettere a destra della targhetta i led, al centro il display menu, targhetta e le righe a sinistra, non ti so dire l'ordine, fai come ha più senso</q> · <q>nell'animazione del pannello non c'è il bordo del pannello</q> · <q>sui pulsanti, lo smusso, non riprende l'outline?</q> · <q>il display su tutta la barra, in mobile, invece, fa scomparire gli altri elementi.</q></p>
      <p>Sul laptop: a sinistra la griglia e la targhetta, al centro il pannello, a destra i LED e l'accensione. Così la targhetta, il pezzo fisso, sta con la griglia, e le spie con il pulsante che accende. Sul telefono il pannello ha la sua riga sotto lo schermo, e sotto restano griglia, LED e accensione (il difetto era mio: la riga del pannello si prendeva tutta l'altezza). Ora il bordo resta durante l'accensione, perché si accende solo il vetro dentro, e gli angoli smussati hanno il loro contorno. Guarda l'accensione nel primo riquadro.</p>`,
    screens: [
      shotPlay(L(live({ tab: 'map' }, PANEL)), 'Laptop: all\'apertura della pagina il pannello si accende', powerOn),
      shot(L(empty(undefined, PANEL)), 'Laptop: console vuota'),
      shotPlay(P(live({ tab: 'ask' }, PANEL)), 'Telefono: all\'apertura della pagina', powerOn),
      shot(P(empty(undefined, PANEL)), 'Telefono: console vuota'),
    ],
    options: [
      { key: 'A', label: 'A · Così', rec: true },
      { key: 'B', label: 'B · Da correggere (scrivi cosa nei commenti)' },
    ],
  },
  {
    id: 'chiusura',
    title: 'Una chiusura netta',
    text: `<p><q>un po' lento, poi sembra che ci sia qualcosa di invisibile che li nasconde, non è il contenuto che sparisce, e poi la finestra si restringe. poi non ha senso sui testi... impegnati a fare questa cosa bene</q> · <q>B orrendo</q> · <q>C carino ma non ha senso, io voglio una chiusura netta, non glitch.</q></p>
      <p>Il brief, dalle tue frasi: netta, veloce, il contenuto che sparisce davvero (non coperto), niente lampi e niente sfarfallii. In tutte e tre il contenuto di una finestra sparisce in un colpo solo, e le finestre vanno via una ogni 70 millesimi, l'ultima arrivata per prima; nel pannello le voci spariscono di colpo e si accendono quelle nuove. Cambia solo la cornice: A si chiude nella sua riga in 0,14 s; B sparisce con il contenuto; C si arrotola fino al titolo in 0,14 s. Prima le sei chiusure duravano quasi il doppio. La mia posizione: A, perché è l'apertura al contrario senza il lampo, e il testo non viene mai tagliato.</p>`,
    screens: ['a', 'b', 'c'].map((k) => shotPlay(L(live({ tab: 'map' }, PANEL)), `${k.toUpperCase()} · ${SHUT[k]}`, (el) => shutAll(el, k))),
    options: [
      { key: 'A', label: `A · ${SHUT.a}`, rec: true },
      { key: 'B', label: `B · ${SHUT.b}` },
      { key: 'C', label: `C · ${SHUT.c}` },
    ],
  },
  {
    id: 'scheda',
    title: 'La scheda: CLOSED o ABANDONED sulla riga',
    text: `<p><q>c'è ancora ripetizione tra case e mission, dicono la stessa cosa: come risolviamo. diciamo che se vogliamo la linea del case, può essere solo closed o abandoned no?</q></p>
      <p>Sviluppo la tua: sulla riga del caso solo CLOSED o ABANDONED, che è lo stato del caso; dentro, MISSION OUTCOME_ dice com'è andata la missione: Successful o Failed. Per l'abbandonato «Unknown» resta una parola mia, da approvare. La mia posizione: A.</p>`,
    screens: [
      shot(L(statusV('closed')), 'L\'archivio'),
      shot(L(statusV('closed', { expand: ARCH2[0].code, docs: [] })), 'Un caso riuscito, aperto'),
      shot(L(statusV('closed', { expand: ARCH2[1].code, docs: [] })), 'Un caso fallito, aperto'),
      shot(L(statusV('closed', { expand: ABANDONED.code, docs: [] })), 'Il caso abbandonato, aperto'),
    ],
    options: [
      { key: 'A', label: 'A · CLOSED o ABANDONED fuori, MISSION OUTCOME_ dentro', rec: true },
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
  id: 'kepler-9-2026-11-30g', title: 'NOVA // Kepler-9 Sabotage · da decidere, 2026-11-30 (settimo giro)', problems, onScreen,
}));
