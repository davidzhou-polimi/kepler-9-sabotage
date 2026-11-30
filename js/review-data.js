// What is still to decide on NOVA, one problem at a time (review.html; the layout is review/review.js, the same in
// every project of David's). What is decided goes to the archive of the boards, mocks.html. The screens are the
// game's own, drawn by the same functions as the game and the archive (js/mocks.js); where a proposal changes only a
// text, the screen of today is drawn and that text is changed on it (fix()).
import { mountReview } from '../review/review.js';
import { generateCase } from './generator.js';
import { BRIEFING_DONE, endingBeats } from './texts.js';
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

// the console as js/app.js draws it today
const G = { ...E, barMeters: 'glass', noLinkLed: true, pwrLast: true, noCritStrip: true };
// NOVA has said her last line about the code (or the oxygen); proposal endKey: the key that closes the case
const endV = (ending, endKey, wide = true) => {
  const sent = ending === 'right' ? '171' : '214';
  const [a, b] = endingBeats(ending, sent);
  return game({ flow: 'live', endLive: true, stage: BRIEFING_DONE, state: { ...liveState(BRIEFING_DONE, { tab: wide ? 'map' : 'ask', log: LOG1, openReports: [] }), phase: 'ending', ending, endBeat: 2, codeStep: ending === 'timeout' ? 0 : 3, sentCode: sent, codeInput: sent }, reply: [...a, ...b], ...G, endKey });
};
const problems = [
  {
    id: 'domanda',
    title: 'Costruire una domanda su una riga sola',
    text: `<p><q>nella costruzione della domanda non ha senso questa roba orrenda, come semplifichiamo, certo vorrei poter tornare indietro, ma non così</q></p>
      <p>Rifatta con le tue note (<q>terrei già prima di selezionare sulla mappa la frase da completare. e sotto l'indicazione tap a hatch or a module</q>): in A la frase da completare c'è già prima di toccare la mappa, con sotto «Tap a hatch or a module.»; «Uses 1 of 2. 2 left.» non c'è più; le caselle dei 10 minuti tengono la larghezza del loro testo e vanno a capo, mai schiacciate (verificato a 1280, 1000, 390 e 320 px, anche nel gioco), e il terminale non scorre più di lato.</p>
      <p>Oggi ogni scelta lascia una riga «MC>» con una linea di separazione, e la domanda si legge solo alla fine. Qui c'è una riga sola di Mission Control che diventa la domanda mentre la costruisci; per tornare indietro si tocca la parte da cambiare (il luogo o i 10 minuti), sottolineata. Le caselle dei 10 minuti sono più basse. A: la riga è già la frase dall'inizio, con le parti vuote in grigio. B: la riga mostra prima il luogo, poi i 10 minuti, e la frase solo quando sono scelti tutti e due. La mia posizione: A, perché si vede subito cosa si sta chiedendo.</p>`,
    screens: [
      shot(L(live({ tab: 'map', askStep: 1 }, { ...G, askForm: 'line' })), 'A · 1 · Toccato QUESTION'),
      shot(L(live({ tab: 'map', askStep: 2, draft: { kind: 'hatch', what: 'N-K', a: null, b: null } }, { ...G, askForm: 'line' })), 'A · 2 · Scelto il portello: la frase, i 10 minuti da scegliere'),
      shot(L(live({ tab: 'map', askStep: 3, draft: { kind: 'hatch', what: 'N-K', a: 15, b: 25 } }, { ...G, askForm: 'line' })), 'A · 3 · Scelti i 10 minuti: SEND QUESTION; luogo e orario si toccano per cambiarli'),
      shot(P(live({ tab: 'ask', askStep: 2, draft: { kind: 'motion', what: 'B', a: null, b: null } }, { ...G, askForm: 'line' }), { scroll: 'bottom' }), 'A · Telefono, passo 2'),
      shot(L(live({ tab: 'map', askStep: 2, draft: { kind: 'hatch', what: 'N-K', a: null, b: null } }, { ...G, askForm: 'compact' })), 'B · 2 · Il luogo, poi «Which 10 minutes?»'),
      shot(L(live({ tab: 'map', askStep: 3, draft: { kind: 'hatch', what: 'N-K', a: 15, b: 25 } }, { ...G, askForm: 'compact' })), 'B · 3 · La frase'),
      shot(L(live({ tab: 'map', askStep: 3, draft: { kind: 'hatch', what: 'N-K', a: 15, b: 25 } }, G)), 'Oggi'),
    ],
    options: [
      { key: 'A', label: 'A · La frase dall\'inizio', rec: true },
      { key: 'B', label: 'B · Prima il luogo e i 10 minuti, poi la frase' },
      { key: 'C', label: 'C · Come oggi' },
    ],
  },
  {
    id: 'fine-caso',
    title: 'Dopo l\'ultima riga di NOVA: un tasto, poi si chiude',
    text: `<p><q>dopo che nova dice che il recycler è stato spento di nuovo, vorrei un pulsante al posto di question e code, tipo incident report, altrimenti non faccio in tempo a leggere che va alla schermata mission failed? ok però in quella finestra c'è incident report, cosa mettiamo nel terminale? come sistemiamo sto user flow? tipo un press any key to conitnue, ma a livello di console di mission control non ha senso</q></p>
      <p>Oggi la console si chiude da sola due secondi dopo l'ultima riga di NOVA. Qui aspetta: al posto di QUESTION e CODE c'è un tasto, e solo premendolo le finestre si chiudono e arriva il fascicolo del caso. A: <b>CLOSE CASE</b>, la parola che c'era sul rapporto finché i finali avevano la loro schermata; il fascicolo arriva chiuso, con INCIDENT REPORT dentro. B: <b>INCIDENT REPORT</b>, come dici tu; il fascicolo arriva con il rapporto già aperto, e dentro non serve più il tasto. Vale per tutti i finali; rosso se la missione è fallita. La mia posizione: A, perché la console chiude il caso, e il rapporto è dentro il fascicolo, dove si rilegge anche dall'archivio.</p>`,
    screens: [
      shot(L(endV('wrong', 'close'), { cls: `${BASE} emergency` }), 'A · Codice sbagliato: CLOSE CASE'),
      shot(L(endV('right', 'close')), 'A · Codice giusto'),
      shot(L(endV('wrong', 'report'), { cls: `${BASE} emergency` }), 'B · INCIDENT REPORT'),
      shot(P(endV('wrong', 'close', false), { cls: `${BASE} emergency`, scroll: 'bottom' }), 'A · Telefono'),
    ],
    options: [
      { key: 'A', label: 'A · CLOSE CASE', rec: true },
      { key: 'B', label: 'B · INCIDENT REPORT' },
      { key: 'C', label: 'C · Come oggi, si chiude da sola' },
    ],
  },
  {
    id: 'toast',
    title: 'Un tasto spento, toccato: un messaggio breve',
    text: `<p><q>se clicco sul pulsante mi aspetto un popup molto minimal, tipo toast, che dice che la funzione non è disponibile</q></p>
      <p>Ora squadrato (<q>io lo farei squadrato</q>).</p>
      <p>Leggo che parli dei tasti spenti del pannello: ARCHIVE quando non c'è ancora un caso chiuso, e i canali prima che NOVA li nomini nel briefing. Toccandoli compare in basso al centro dello schermo un messaggio della console, piccolo, con gli angoli smussati, che dopo due secondi sparisce. Le frasi sono nuove: <b>«No closed cases yet.»</b> per ARCHIVE, <b>«Not available yet.»</b> per un canale. Se intendevi un altro tasto, dimmelo nei commenti.</p>`,
    screens: [
      shot(L(home({ toast: 'No closed cases yet.', ...G, archiveCount: 0 })), 'Console vuota: toccato ARCHIVE'),
      shot(L(game({ flow: 'live', stage: 3, state: liveState(3), ...G, toast: 'Not available yet.' })), 'Durante il briefing: toccato MAP'),
      shot(P(home({ toast: 'No closed cases yet.', ...G, archiveCount: 0 })), 'Telefono'),
    ],
    options: [
      { key: 'A', label: 'A · Così, con queste frasi', rec: true },
      { key: 'B', label: 'B · Altre frasi (scrivile nei commenti)' },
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
  id: 'kepler-9-2026-11-30s', title: 'NOVA // Kepler-9 Sabotage · da decidere, 2026-11-30 (note da Preziosina, secondo giro)', problems, onScreen, archive: 'mocks.html',
}));
