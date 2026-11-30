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
  wins.forEach((w, i) => setTimeout(() => w.classList.add(w.matches('.win') ? `shut-${kind}` : 'shut-b'), i * GAP));
  const after = wins.length * GAP + 160;
  setTimeout(() => {
    if (!glass) return;
    glass.innerHTML = MENU_EMPTY.map((l, i) => `<button type="button" class="cs-pi ${i === 0 ? 'is-on' : ''}">${l}</button>`).join('');
    glass.querySelectorAll('.cs-pi').forEach((p) => { p.style.animationDelay = '120ms'; p.classList.add('btn-in'); });
  }, after);
  setTimeout(() => {
    wins.forEach((w) => w.classList.remove(`shut-${kind}`, 'shut-b'));
    if (glass) glass.innerHTML = before;
    delete frame.dataset.busy;
  }, after + 2200);
};
const shotPlay = (html, caption, play) => ({ html, caption, play });
const PANEL = { ledPanel: 'screen', barTilt: true, panelPlace: 'left' };
const archV = (extra = {}) => statusV('closed', extra);

const problems = [
  {
    id: 'led',
    title: 'Sul laptop: il pannello a sinistra, e i LED',
    text: `<p><q>su desktop, tienei pannello extra a sinistra. la targhetta non ricordo per cosa era stata aggiunta... i led teniamo vicino al poweronoff o come prima?</q></p>
      <p>Il pannello torna a sinistra, dove c'erano i tasti. La targhetta: il 2026-11-24 hai scelto la barra <q>B, le spie con la griglia e la targhetta</q>; era una scritta MISSION CONTROL sulla barra, e il 2026-11-25 l'ho rifatta come una targhetta avvitata, dopo <q>questa parte della macchina non mi convince</q>. Non fa niente: è il nome della console, come su un apparecchio vero. Sui LED la mia posizione è B, vicino all'accensione: PWR è la spia di quel pulsante, e a destra restano insieme le cose accese. Gli angoli smussati ora hanno il contorno anche sulla voce scelta: la regola della voce scelta ridisegnava lo sfondo e perdeva le diagonali (l'ho misurato ingrandito 5 volte).</p>`,
    screens: [
      shot(L(live({ tab: 'map' }, PANEL)), 'A · Come prima: griglia e LED dopo il pannello, targhetta e accensione a destra'),
      shot(L(live({ tab: 'map' }, { ...PANEL, ledsBy: 'power' })), 'B · I LED vicino all\'accensione'),
      shot(L(empty(undefined, { ...PANEL, ledsBy: 'power' })), 'B · Console vuota'),
      shot(P(live({ tab: 'ask' }, PANEL)), 'Telefono, com\'è deciso: il pannello sotto lo schermo'),
    ],
    options: [
      { key: 'A', label: 'A · LED come prima' },
      { key: 'B', label: 'B · LED vicino all\'accensione', rec: true },
    ],
  },
  {
    id: 'accensione',
    title: 'Come si accendono le voci del pannello',
    text: `<p><q>per la comparsa dei pulsanti prova anche a far comparire tutti insieme, altrimenti troppa roba</q></p>
      <p>All'apertura della pagina il vetro del pannello si accende con il suo lampo, dentro la cornice; poi le voci. A: una dopo l'altra, com'era. B: tutte insieme. La mia posizione: B, perché il pannello è un oggetto solo e così si accende in un gesto.</p>`,
    screens: [
      shotPlay(L(live({ tab: 'map' }, { ...PANEL, ledsBy: 'power' })), 'A · Una dopo l\'altra', (el) => powerOn(el, false)),
      shotPlay(L(live({ tab: 'map' }, { ...PANEL, ledsBy: 'power' })), 'B · Tutte insieme', (el) => powerOn(el, true)),
      shotPlay(P(live({ tab: 'ask' }, PANEL)), 'B · Telefono', (el) => powerOn(el, true)),
    ],
    options: [
      { key: 'A', label: 'A · Una dopo l\'altra' },
      { key: 'B', label: 'B · Tutte insieme', rec: true },
    ],
  },
  {
    id: 'chiusura',
    title: 'La chiusura A, con la cornice intera',
    text: `<p><q>chiusura è meglio A, ma rimane il fatto che si vede solo il bordo destro e sinistro, top e bottom sono tagliati</q></p>
      <p>Prima la cornice veniva tagliata dall'alto e dal basso, quindi restavano solo i lati. Ora è la cornice stessa che si abbassa verso la sua riga, con i quattro lati sempre disegnati; il contenuto sparisce di colpo come prima, e le voci del pannello spariscono e si accendono quelle nuove, tutte insieme.</p>`,
    screens: [shotPlay(L(live({ tab: 'map' }, { ...PANEL, ledsBy: 'power' })), 'A · Un caso si chiude', (el) => shutAll(el, 'a'))],
    options: [
      { key: 'A', label: 'A · Così', rec: true },
      { key: 'B', label: 'B · Da correggere (scrivi cosa nei commenti)' },
    ],
  },
  {
    id: 'scheda',
    title: 'La scheda: i colori, e il caso abbandonato',
    text: `<p><q>closed magari rosso se missione fallita, e successful del colore di successo, non ricordo qual è</q> · <q>se ho abbandonato un caso, quasi sicuramente è failed la missione... c'era un timer dell'ossigeno voglio dire</q></p>
      <p>Il colore del successo nella console è il ciano: è quello di MISSION SUCCESSFUL. Quindi CLOSED è ciano se la missione è riuscita e rosso se è fallita; ABANDONED è rosso, perché la missione di un caso abbandonato è fallita, e dentro MISSION OUTCOME_ dice Failed. Anche il pulsante INCIDENT REPORT è rosso quando la missione è fallita.</p>`,
    screens: [
      shot(L(archV()), 'L\'archivio'),
      shot(L(archV({ expand: ABANDONED.code, docs: [] })), 'Il caso abbandonato, aperto'),
    ],
    options: [
      { key: 'A', label: 'A · Così', rec: true },
      { key: 'B', label: 'B · Da correggere (scrivi cosa nei commenti)' },
    ],
  },
  {
    id: 'rapporto',
    title: 'Il rapporto sull\'incidente, nell\'archivio',
    text: `<p><q>sul pulsante incident report dell'archivio, io ricordavo in realtà che non c'era più e che si mostrava il report direttamente?</q></p>
      <p>Nelle fonti non c'è: il 2026-11-30 hai scelto <q>A · La riga si apre sul posto, la finestra si allunga</q>, dove sotto la riga c'erano la scheda, i quattro rapporti e il pulsante INCIDENT REPORT. Sviluppo la tua idea: aprendo un caso, il rapporto sull'incidente è già scritto sotto i quattro rapporti, senza pulsante. La mia posizione: A. Nell'archivio si apre un caso proprio per rileggere cosa è successo; costa che la finestra diventa lunga e scorre subito.</p>`,
    screens: [
      shot(L(archV({ expand: ARCH2[1].code, docs: [], reportDirect: true })), 'A · Il rapporto già scritto (la finestra scorre)'),
      shot(L(archV({ expand: ARCH2[1].code, docs: [] })), 'B · Con il pulsante, com\'era'),
    ],
    options: [
      { key: 'A', label: 'A · Il rapporto già scritto, senza pulsante', rec: true },
      { key: 'B', label: 'B · Dietro il pulsante INCIDENT REPORT' },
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
  id: 'kepler-9-2026-11-30h', title: 'NOVA // Kepler-9 Sabotage · da decidere, 2026-11-30 (ottavo giro)', problems, onScreen,
}));
