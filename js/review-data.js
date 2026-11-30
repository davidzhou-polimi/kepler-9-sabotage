// What is still to decide on NOVA, one problem at a time (review.html; the layout is review/review.js, the same in
// every project of David's). What is decided goes to the archive of the boards, mocks.html. The screens are the
// game's own, drawn by the same functions as the game and the archive (js/mocks.js); where a proposal changes only a
// text, the screen of today is drawn and that text is changed on it (fix()).
import { mountReview } from '../review/review.js';
import { generateCase } from './generator.js';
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

// the four drawings of the window with two tabs, as they were (2026-11-28; the first one, two low bumps with a notch,
// is only in the frozen image docs/design/2026-11-28-tabs/02-inbox2.webp)
const TABS = [['cut', 'Una linguetta tagliata da una diagonale'], ['trap', 'Due trapezi adiacenti'], ['norm', 'Due linguette del gioco'], ['tall', 'La linguetta del gioco, alta quanto il nome']];
const tabsK = (tabs, tab = 'cases') => ({ style: 'tabs2', tabs, tab, open: OPENCASE, incoming: CALL, archive: ARCH2 });
// a case left open when a new one was accepted, in the archive (the word is the proposal of this round)
const ABANDONED = { code: 'K9-QT3N', ending: 'abandoned', sent: null, asked: 1, left: 0, log: [] };
const ARCH3 = [ARCH2[0], ABANDONED, ...ARCH2.slice(1)];
const abandonedV = (extra = {}) => home({ cases: { style: 'link', tab: 'archive', archive: ARCH3, fileC: generateCase(ABANDONED.code), ...extra } });
const wordB = [['MISSION ABANDONED', 'CASE ABANDONED']];

const problems = [
  {
    id: 'caso-sotto',
    title: 'Il caso aperto sotto la chiamata di NOVA',
    text: `<p><q>forse il caso esistente in corso lo imagino sotto quello Nova on Kepler-9</q></p>
      <p>Sviluppo la tua idea: la chiamata di NOVA in alto, il caso lasciato aperto sotto, ridotto alla striscia di oggi. Oggi è il contrario. La mia posizione: A, la tua. La chiamata è la cosa nuova a cui rispondere, e il caso aperto resta lì per chi ricarica la pagina per sbaglio.</p>`,
    screens: [
      shot(L(home({ saved: HELD, heldBelow: true })), 'A · Laptop: la chiamata sopra, il caso aperto sotto'),
      shot(P(home({ saved: HELD, heldBelow: true })), 'A · Telefono'),
      shot(L(home({ saved: HELD })), 'B · Oggi: il caso aperto sopra'),
      shot(P(home({ saved: HELD })), 'B · Oggi, telefono'),
    ],
    options: [
      { key: 'A', label: 'A · Il caso aperto sotto la chiamata', rec: true, note: 'La tua idea.' },
      { key: 'B', label: 'B · Sopra, come oggi' },
    ],
  },
  {
    id: 'linguette',
    title: 'Le linguette: quale si avvicina di più',
    text: `<p><q>quella cosa delle linguette perché non è più stata fatta?</q></p>
      <p>Perché il 2026-11-28 hai scritto <q>le linguette bocciamo, orrende</q>, e l'ho letto come un no all'idea, non a quel disegno. Ne ho fatti quattro, tutti bocciati: prima di un quinto mi serve sapere cosa non andava. Qui ci sono i quattro disegni, ognuno con CASES e con ARCHIVE. Scegli quello che si avvicina di più e scrivi nei commenti cosa cambieresti; se non va nessuno, scegli «Nessuna». Non ho una posizione: è il brief che mi manca.</p>`,
    screens: TABS.flatMap(([k, name], i) => [
      shot(L(home({ cases: tabsK(k) })), `${'ABCD'[i]} · ${name}: CASES`),
      shot(P(home({ cases: tabsK(k, 'archive') })), `${'ABCD'[i]} · ${name}: ARCHIVE, telefono`),
    ]),
    options: [
      ...TABS.map(([k, name], i) => ({ key: 'ABCD'[i], label: `${'ABCD'[i]} · ${name}` })),
      { key: 'E', label: 'E · Nessuna: le linguette no' },
    ],
  },
  {
    id: 'archivio',
    title: 'Come si arriva all\'archivio, senza tasti',
    text: `<p><q>B no, perché aggiunge troppe finestre</q></p>
      <p>Restano A e C, e le linguette se dal problema prima ne esce un disegno che va. Qui A è disegnata con il caso aperto sotto la chiamata, come nella tua idea. La mia posizione: A.</p>`,
    screens: [
      shot(L(home({ saved: HELD, heldBelow: true, cases: { style: 'link', archive: ARCH2 } })), 'A · Laptop: «ARCHIVE · 4» a destra del titolo della chiamata'),
      shot(L(home({ saved: HELD, heldBelow: true, cases: { style: 'link', tab: 'archive', archive: ARCH2 } })), 'A · Toccato: l\'archivio al posto della chiamata, «CASES» per tornare'),
      shot(P(home({ saved: HELD, heldBelow: true, cases: { style: 'link', archive: ARCH2 } })), 'A · Telefono'),
      shot(L(home({ saved: HELD, heldBelow: true })), 'C · La console vuota senza archivio'),
    ],
    options: [
      { key: 'A', label: 'A · Una riga, «ARCHIVE · 4», nella finestra della chiamata', rec: true, note: 'Solo a console vuota. L\'archivio prende il posto della chiamata; «CASES» torna indietro.' },
      { key: 'C', label: 'C · Solo negli strumenti di sviluppo', note: 'Chi gioca non lo vede mai.' },
      { key: 'L', label: 'L · Le linguette, con il disegno del problema prima' },
    ],
  },
  {
    id: 'abbandonato',
    title: 'La parola per un caso abbandonato',
    text: `<p><q>bah terrei abbandonato come stato nuovo, e ci sta</q></p>
      <p>Un caso lasciato aperto quando ne accetti uno nuovo entra nell'archivio come abbandonato. Nella riga e in cima alla scheda, la parola accanto a MISSION SUCCESSFUL e MISSION FAILED; nella scheda <b>OUTCOME_ Abandoned</b>, accanto a «Right code», «Wrong code», «Time up», e poi solo le domande, come per il tempo scaduto. Il colore è l'ambra, perché il caso non è finito né bene né male. La mia posizione: A, perché sta nella stessa colonna degli altri esiti e si legge come loro.</p>`,
    screens: [
      shot(L(abandonedV()), 'A · L\'archivio'),
      shot(L(abandonedV({ expand: ABANDONED.code, docs: [] })), 'A · La riga aperta'),
      shot(L(abandonedV()), 'B · L\'archivio', wordB),
      shot(L(abandonedV({ expand: ABANDONED.code, docs: [] })), 'B · La riga aperta', wordB),
    ],
    options: [
      { key: 'A', label: 'A · «MISSION ABANDONED»', rec: true, note: 'Come MISSION SUCCESSFUL e MISSION FAILED.' },
      { key: 'B', label: 'B · «CASE ABANDONED»', note: 'Come il segno CASE CLOSED.' },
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
  id: 'kepler-9-2026-11-30c', title: 'NOVA // Kepler-9 Sabotage · da decidere, 2026-11-30 (terzo giro)', problems, onScreen,
}));
