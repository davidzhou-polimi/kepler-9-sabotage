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

// the panel at the page's opening: it lights up as a window opens, with its flash, and its words light up one after the
// other (2026-11-30: «il flash che ha lo schermo [...] ce lo vedo al caricamento della pagina, come di accensione»)
const powerOn = (el) => {
  const panel = el.querySelector('.cs-panel');
  if (!panel || panel.dataset.busy) return;
  panel.dataset.busy = '1';
  panel.classList.remove('win-arrive'); void panel.offsetWidth;
  panel.classList.add('win-arrive');
  panel.querySelectorAll('.cs-pi').forEach((p, i) => { p.classList.remove('btn-in'); void p.offsetWidth; p.style.animationDelay = `${380 + i * 120}ms`; p.classList.add('btn-in'); });
  setTimeout(() => { panel.classList.remove('win-arrive'); delete panel.dataset.busy; }, 1600);
};
// a case closes: the windows go out one after the other, last come first out, in the way of the proposal (kind: a, b,
// c); the words of the panel go out the same way, and the menu of the empty console lights up; then all is as before
const MENU_EMPTY = ['CASES', 'ARCHIVE'];
const closeAll = (el, kind) => {
  const frame = el.querySelector('.mock-frame');
  if (!frame || frame.dataset.busy) return;
  frame.dataset.busy = '1';
  const q = (s) => [...frame.querySelectorAll(s)];
  const wins = [...q('.win-oxygen'), ...q('.win-questions'), ...q('.live-left > .win'), ...q('.live-right .win').reverse(), ...q('.live-right .hint'), ...q('.live-right .rw-title'), ...q('.win-term')];
  const panel = frame.querySelector('.cs-panel');
  const before = panel?.innerHTML;
  const GAP = 110;
  wins.forEach((w, i) => setTimeout(() => w.classList.add(`leave-${kind}`), i * GAP));
  panel?.querySelectorAll('.cs-pi').forEach((p, i) => setTimeout(() => p.classList.add(`leave-${kind}`), wins.length * GAP + i * 90));
  setTimeout(() => {
    if (panel) {
      panel.innerHTML = MENU_EMPTY.map((l, i) => `<button type="button" class="cs-pi ${i === 0 ? 'is-on' : ''}">${l}</button>`).join('');
      panel.querySelectorAll('.cs-pi').forEach((p, i) => { p.style.animationDelay = `${i * 120}ms`; p.classList.add('btn-in'); });
    }
  }, wins.length * GAP + 500);
  setTimeout(() => {
    wins.forEach((w) => w.classList.remove(`leave-${kind}`));
    if (panel) panel.innerHTML = before;
    delete frame.dataset.busy;
  }, wins.length * GAP + 2600);
};
const shotPlay = (html, caption, play) => ({ html, caption, play });
const PANEL = { ledPanel: 'screen', barTilt: true };
const CLOSE = { a: 'Si richiude nella sua riga, al buio', b: 'Si spegne come un tubo: una riga, poi un punto', c: 'Si spegne come un pulsante si accende, al contrario' };

const problems = [
  {
    id: 'pannello',
    title: 'Il pannello: smusso, quadretti, e il suo posto',
    text: `<p><q>per gli angoli dei pulsanti, e se aggiungessi quello smusso?</q> · <q>i quadretti dello schermo piccolo dovrebbero essere grandi come quelli dello schermo grande</q> · <q>poi proverei a spostare los chermo sopra le altre cose, quindi appena sotto lo schermo. attenzione che tocca altri elementi</q></p>
      <p>Le voci hanno gli angoli smussati dei pulsanti dello schermo, e i quadretti sono di 32 px come sullo schermo grande. Il pannello sta su una riga sua, appena sotto lo schermo; sotto di lui restano griglia, LED, targhetta e accensione. Sul laptop lo schermo grande perde l'altezza di quella riga, 62 px (da 672 a 610), e nessuna finestra in più deve scorrere; sul telefono il pannello aveva già una riga sua, e passa solo sopra le spie. Due modi: A, il pannello attraversa tutta la barra; B, sta nel mezzo, largo quanto le sue voci. Il lampo l'ho tenuto solo per l'accensione della pagina, come hai detto: guardalo nel primo riquadro. La mia posizione: B, perché il pannello resta un pezzo della console e non una seconda barra.</p>`,
    screens: [
      shotPlay(L(live({ tab: 'map' }, { ...PANEL, panelPlace: 'mid' })), 'B · Laptop: all\'apertura della pagina il pannello si accende', powerOn),
      shot(L(empty(undefined, { ...PANEL, panelPlace: 'mid' })), 'B · Laptop: console vuota'),
      shot(P(live({ tab: 'ask' }, { ...PANEL, panelPlace: 'mid' })), 'B · Telefono'),
      shot(L(live({ tab: 'map' }, { ...PANEL, panelPlace: 'wide' })), 'A · Laptop: tutta la barra'),
      shot(L(empty(undefined, { ...PANEL, panelPlace: 'wide' })), 'A · Laptop: console vuota'),
      shot(P(empty(undefined, { ...PANEL, panelPlace: 'wide' })), 'A · Telefono: console vuota'),
      shot(L(live({ tab: 'map' }, PANEL)), 'Il giro prima: il pannello nella barra'),
    ],
    options: [
      { key: 'A', label: 'A · Su tutta la barra' },
      { key: 'B', label: 'B · Nel mezzo, largo quanto le voci', rec: true },
    ],
  },
  {
    id: 'chiusura',
    title: 'Come si chiude una finestra, e come cambia il menu',
    text: `<p><q>quando cambiano i pulsanti invece non lo metterei, quindi per la chiusura delle finestre devi trovare un altro modo: il che mi ricorda che non abbiamo più deciso l'animazione di chiusura delle finestre.</q></p>
      <p>Tre chiusure senza il lampo di luce dell'apertura. Ogni riquadro chiude un caso: le finestre vanno via una dopo l'altra, l'ultima arrivata per prima, poi le voci del pannello vanno via nello stesso modo e si accendono quelle della console vuota. Partono da sole; «Guarda» le ripete. La mia posizione: C, perché fa al contrario quello che hai scelto per i pulsanti (<q>A · Si accende</q>), e così entrata e uscita sono lo stesso gesto.</p>`,
    screens: ['a', 'b', 'c'].map((k) => shotPlay(L(live({ tab: 'map' }, { ...PANEL, panelPlace: 'mid' })), `${k.toUpperCase()} · ${CLOSE[k]}`, (el) => closeAll(el, k))),
    options: [
      { key: 'A', label: `A · ${CLOSE.a}` },
      { key: 'B', label: `B · ${CLOSE.b}` },
      { key: 'C', label: `C · ${CLOSE.c}`, rec: true },
    ],
  },
  {
    id: 'barra',
    title: 'La barra vista dall\'alto, come i suoi LED',
    text: `<p><q>il pannello sotto fisico, lo percepisco leggermente inclinato, infatti le lucine sono rivolte verso l'alto e pure il pulsante di accensione, secondo me il display, la targhetta, le viti, che seguono invece una logica 2d, vanno aggiornate.</q></p>
      <p>Ripresa dal giro prima, senza risposta. Vista dalla stessa altezza dei LED: quello che sporge mostra il suo fianco sotto di sé (la targhetta e le sue viti, le viti agli angoli), quello che è incassato mostra la parete in fondo sopra di sé (la griglia, il pannello). La mia posizione: A.</p>`,
    screens: [
      shot(L(live({ tab: 'map' }, { ledPanel: 'screen' })), 'Oggi: la targhetta, le viti e la griglia piatte'),
      shot(L(live({ tab: 'map' }, { ledPanel: 'screen', barTilt: true })), 'A · Tutto visto dall\'alto'),
    ],
    options: [
      { key: 'A', label: 'A · Tutto visto dall\'alto', rec: true },
      { key: 'B', label: 'B · Da correggere (scrivi cosa nei commenti)' },
    ],
  },
  {
    id: 'scheda',
    title: 'La scheda di un caso nell\'archivio, con MISSION OUTCOME_',
    text: `<p><q>dov'è mission outcome? in cima? io prima intendevo che sulla riga case, c'è l'outcome del caso, dentro, mission outcome, riferito alla missione in sé. altrimenti era outcome e outcome, ridondante</q></p>
      <p>Sulla riga, l'esito del caso: SUCCESSFUL, FAILED, ABANDONED. Dentro, in cima, <b>MISSION OUTCOME_</b>: <b>Successful</b> o <b>Failed</b>, poi CODE SENT_, QUESTIONS SENT_, OXYGEN LEFT_. Per un caso abbandonato la console non sa come è finita la missione: ho scritto <b>Unknown</b>, ed è una parola mia, da approvare.</p>`,
    screens: [
      shot(L(statusV('mission', { expand: ARCH2[0].code, docs: [] })), 'Un caso riuscito, aperto'),
      shot(L(statusV('mission', { expand: ARCH2[1].code, docs: [] })), 'Un caso fallito, aperto'),
      shot(L(statusV('mission', { expand: ABANDONED.code, docs: [] })), 'Il caso abbandonato, aperto'),
      shot(L(statusV('mission', { expand: ARCH2[2].code, docs: [] })), 'Tempo scaduto, aperto'),
    ],
    options: [
      { key: 'A', label: 'A · Così, con «Unknown» per l\'abbandonato', rec: true },
      { key: 'B', label: 'B · Così, ma un\'altra parola per l\'abbandonato (scrivila)' },
    ],
  },
  {
    id: 'life-support',
    title: 'Quando tocchi Life Support in una domanda',
    text: `<p><q>semplicemente rendiamo il live support non selezionabile e quando provi a selezionarlo, Nova ti dice: guarda, è offline, i sensori sono offline. Però se Nova ti scrive la mappa come compare? Ok, penso che la mappa può rimanere sotto e compare quindi la scritta di Nova. Va bene, va bene.</q></p>
      <p>Nel gioco da adesso, in locale: Life Support e il suo portello non si scelgono, e toccandoli NOVA scrive una riga; la mappa passa sotto la sua riga, e la riga resta nella conversazione finché la domanda non parte. Non conta come lettura. La frase la ricavo dal briefing (<q>The Life Support sensors were cut from inside.</q>) e dalla scritta sulla mappa (SENSORS OFFLINE): <b>«The Life Support sensors are offline.»</b> È nuova, da approvare.</p>`,
    screens: [
      shot(L(live({ tab: 'map', askStep: 1, offTap: true })), 'Laptop: toccato Life Support'),
      shot(P(live({ tab: 'ask', askStep: 1, offTap: true }), { scroll: 'bottom' }), 'Telefono'),
      shot(L(live({ tab: 'map', askStep: 2, offTap: true, draft: { kind: 'hatch', what: 'N-K', a: null, b: null } })), 'Poi scelto un portello: la riga resta'),
    ],
    options: [
      { key: 'A', label: 'A · «The Life Support sensors are offline.»', rec: true },
      { key: 'B', label: 'B · Un\'altra frase (scrivila nei commenti)' },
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
  id: 'kepler-9-2026-11-30f', title: 'NOVA // Kepler-9 Sabotage · da decidere, 2026-11-30 (sesto giro)', problems, onScreen,
}));
