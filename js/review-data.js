// What is still to decide on NOVA, one problem at a time (review.html; the layout is review/review.js, the same in
// every project of David's). What is decided goes to the archive of the boards, mocks.html. The screens are the
// game's own, drawn by the same functions as the game and the archive (js/mocks.js); where a proposal changes only a
// text, the screen of today is drawn and that text is changed on it (fix()).
import { mountReview } from '../review/review.js';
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

const problems = [
  {
    id: 'archivio',
    title: 'Come si arriva all\'archivio, senza tasti',
    text: `<p><q>non mi piace nessuno dei due, ho paura che aggiungere tasti interferisca poi col gioco vero, perché archivio è una cosa estra, fuori dal gioco. map e reports sono funzioni primarie.</q></p>
      <p>Il brief è il tuo: niente tasti, e l'archivio fuori dal gioco, solo a console vuota, mai durante un caso. Tre modi, dal più visibile al meno. La mia posizione: A, una riga sola, che chi gioca nota solo se la cerca. Le linguette e i tasti sono nell'archivio delle tavole.</p>`,
    screens: [
      shot(L(home({ saved: HELD, cases: { style: 'link', archive: ARCH2 } })), 'A · Laptop: «ARCHIVE · 4» a destra del titolo della chiamata'),
      shot(L(home({ saved: HELD, cases: { style: 'link', tab: 'archive', archive: ARCH2 } })), 'A · Toccato: l\'archivio al posto della chiamata, «CASES» per tornare'),
      shot(P(home({ saved: HELD, cases: { style: 'link', archive: ARCH2 } })), 'A · Telefono'),
      shot(L(home({ saved: HELD, cases: { style: 'stack', archive: ARCH2 } })), 'B · Laptop: l\'archivio chiuso, sotto la chiamata'),
      shot(L(home({ saved: HELD, cases: { style: 'stack', archive: ARCH2, fold: true } })), 'B · L\'archivio aperto sul posto (la colonna scorre)'),
      shot(P(home({ saved: HELD, cases: { style: 'stack', archive: ARCH2 } })), 'B · Telefono'),
      shot(L(home({ saved: HELD })), 'C · La console vuota come oggi: l\'archivio non c\'è'),
    ],
    options: [
      { key: 'A', label: 'A · Una riga, «ARCHIVE · 4», nella finestra della chiamata', rec: true, note: 'Solo a console vuota. L\'archivio prende il posto della chiamata; «CASES» torna indietro.' },
      { key: 'B', label: 'B · L\'archivio come striscia chiusa sotto la chiamata', note: 'Si apre sul posto, come un rapporto. Una finestra in più sulla console vuota.' },
      { key: 'C', label: 'C · Solo negli strumenti di sviluppo', note: 'Chi gioca non lo vede mai; lo apre chi gestisce la console, accanto a «Export CSV».' },
    ],
  },
  {
    id: 'caso-aperto',
    title: 'Il caso aperto, quando ne accetti uno nuovo',
    text: `<p><q>considerando che teniamo un caso aperto solo per permettere a ricariche della pagina accidentali, di riprendere il gioco, se avvii un gioco nuovo, il caso vecchio non lo puoi più riprendere, cosa cambia tra entrare nell'archivio o solo nell'export?</q></p>
      <p>Alla tua domanda: per chi gioca, solo se il caso abbandonato compare nell'elenco dell'archivio. Nell'export c'è comunque, come «Not finished». Nell'archivio comparirebbe con un esito che non ha avuto, oppure con un esito nuovo, «Not finished», da scrivere anche nella scheda del caso.</p>
      <p>La mia posizione: B. Con la tua lettura (il caso aperto serve solo a riprendere dopo una ricarica) non c'è niente da archiviare: si perde, come oggi, e resta solo nell'export.</p>`,
    screens: [
      shot(L(home({ saved: HELD })), 'Laptop: il caso aperto e la chiamata nuova'),
      shot(P(home({ saved: HELD })), 'Telefono'),
    ],
    options: [
      { key: 'A', label: 'A · Entra nell\'archivio, come «Not finished»', note: 'Un esito in più nell\'elenco e nella scheda del caso.' },
      { key: 'B', label: 'B · Si perde, come oggi, e resta nell\'export', rec: true, note: 'Nell\'archivio solo i casi chiusi da un codice o dal tempo.' },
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
  id: 'kepler-9-2026-11-30b', title: 'NOVA // Kepler-9 Sabotage · da decidere, 2026-11-30 (secondo giro)', problems, onScreen,
}));
