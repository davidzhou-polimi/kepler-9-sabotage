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

// the panel changes its menu: what is on it goes out as a window does, closing into its line of light, and the new
// menu comes in the same way, its words lighting up one after the other, as the buttons of the screen do
const MENU_CASE = (wide) => (wide ? ['BRIEFING', 'MAP'] : ['REPORTS', 'MAP', 'NOVA', 'BRIEFING']);
const swapMenu = (el, wide) => {
  const panel = el.querySelector('.cs-panel');
  if (!panel || panel.dataset.busy) return;
  panel.dataset.busy = '1';
  const before = panel.innerHTML;
  panel.classList.remove('win-arrive', 'win-leave'); void panel.offsetWidth;
  panel.classList.add('win-leave');
  setTimeout(() => {
    panel.innerHTML = MENU_CASE(wide).map((l, i) => `<button type="button" class="cs-pi ${i === (wide ? 1 : 2) ? 'is-on' : ''}">${l}</button>`).join('');
    panel.classList.remove('win-leave'); void panel.offsetWidth;
    panel.classList.add('win-arrive');
    panel.querySelectorAll('.cs-pi').forEach((p, i) => { p.style.animationDelay = `${380 + i * 120}ms`; p.classList.add('btn-in'); });
    setTimeout(() => { panel.classList.remove('win-arrive'); panel.innerHTML = before; delete panel.dataset.busy; }, 3200);
  }, 320);
};
const shotPlay = (html, caption, wide) => ({ html, caption, play: (el) => swapMenu(el, wide) });

const problems = [
  {
    id: 'pannello',
    title: 'Il pannello del menu, come un piccolo schermo',
    text: `<p><q>il pannello display con le opzioni, me lo immagino con lo stesso sfondo dello schermo, i pulsanti devono essere come quelli dello schermo principale.</q> · <q>comunque per il pulsante direi che vanno bene quelli della proposta B. poi ricordi di applicare effetti di transizione di entrata e uscita anche a questo pannello di schermo</q></p>
      <p>Il pannello ha lo sfondo dello schermo (il fondo scuro e la griglia) e una cornice come la sua, in piccolo; le voci sono le celle di luce della B. Quando il menu cambia (accetti un caso, il caso si chiude) il pannello fa come le finestre: si richiude in una riga di luce, si riapre con il menu nuovo, e le voci si accendono una dopo l'altra come i pulsanti. Guardalo nei riquadri con «Guarda»: partono anche da soli. Qui sotto la barra è già vista dall'alto come nel problema #2.</p>`,
    screens: [
      shotPlay(L(empty(undefined, { ledPanel: 'screen', barTilt: true })), 'Laptop: console vuota, poi il menu di un caso', true),
      shot(L(live({ tab: 'map' }, { ledPanel: 'screen', barTilt: true })), 'Laptop, durante un caso'),
      shot(L(empty({ style: 'key', tab: 'archive', archive: ARCH2 }, { ledPanel: 'screen', barTilt: true })), 'Laptop: toccato ARCHIVE'),
      shotPlay(P(empty(undefined, { ledPanel: 'screen', barTilt: true })), 'Telefono: console vuota, poi il menu di un caso', false),
      shot(P(live({ tab: 'ask' }, { ledPanel: 'screen', barTilt: true })), 'Telefono, durante un caso'),
    ],
    options: [
      { key: 'A', label: 'A · Così', rec: true },
      { key: 'B', label: 'B · Da correggere (scrivi cosa nei commenti)' },
    ],
  },
  {
    id: 'barra',
    title: 'La barra vista dall\'alto, come i suoi LED',
    text: `<p><q>il pannello sotto fisico, lo percepisco leggermente inclinato, infatti le lucine sono rivolte verso l'alto e pure il pulsante di accensione, secondo me il display, la targhetta, le viti, che seguono invece una logica 2d, vanno aggiornate.</q></p>
      <p>Vista dalla stessa altezza dei LED: quello che sporge mostra il suo fianco sotto di sé (la targhetta e le sue viti, le viti agli angoli), quello che è incassato mostra la parete in fondo sopra di sé (la griglia, il pannello). La mia posizione: A. Confronta i due riquadri: il primo è oggi.</p>`,
    screens: [
      shot(L(live({ tab: 'map' }, { ledPanel: 'screen' })), 'Oggi: la targhetta, le viti e la griglia piatte'),
      shot(L(live({ tab: 'map' }, { ledPanel: 'screen', barTilt: true })), 'A · Tutto visto dall\'alto'),
      shot(P(live({ tab: 'ask' }, { ledPanel: 'screen', barTilt: true })), 'A · Telefono'),
    ],
    options: [
      { key: 'A', label: 'A · Tutto visto dall\'alto', rec: true },
      { key: 'B', label: 'B · Da correggere (scrivi cosa nei commenti)' },
    ],
  },
  {
    id: 'scheda',
    title: 'La scheda di un caso nell\'archivio',
    text: `<p><q>outcome > mission outcome: successful | failed, l'outcome del caso è già fuori, non serve ripetere</q> · <q>il tempo non lo includiamo più? era importante</q></p>
      <p>Come le leggo: fuori, accanto al numero, una parola sola (SUCCESSFUL, FAILED, ABANDONED); dentro, la scheda non la ripete, quindi la riga OUTCOME_ non c'è, e restano CODE SENT_, QUESTIONS SENT_ e OXYGEN LEFT_. L'ossigeno torna anche per il caso abbandonato (quello che restava quando è stato lasciato); manca solo a tempo scaduto, dove sarebbe 00:00, come avevi detto. La schermata alla fine di un caso resta com'è. Se ho letto male la prima frase (forse volevi la riga «MISSION OUTCOME_» dentro la scheda), dimmelo nei commenti.</p>`,
    screens: [
      shot(L(statusV('short')), 'L\'archivio'),
      shot(L(statusV('short', { expand: ARCH2[1].code, docs: [] })), 'Un caso fallito, aperto'),
      shot(L(statusV('short', { expand: ABANDONED.code, docs: [] })), 'Il caso abbandonato, aperto'),
      shot(L(statusV('short', { expand: ARCH2[2].code, docs: [] })), 'Tempo scaduto, aperto'),
    ],
    options: [
      { key: 'A', label: 'A · Così', rec: true },
      { key: 'B', label: 'B · Dentro la riga «MISSION OUTCOME_»' },
    ],
  },
  {
    id: 'interroga',
    title: 'NOVA non fa domande ai sensori: li legge',
    text: `<p><q>poi non so se ha senso che nova dica "ho comunque fatto la domanda ai sensori", noi per domanda intendiamo a nova, ma nova interroga i sensori, non domanda.</q></p>
      <p>Non ho trovato una frase che dica proprio così: NOVA parla di domande ai sensori in due punti, e cambio tutti e due. Se intendevi un'altra frase, scrivila nei commenti. Le proposte usano «check», perché dalla storia NOVA legge i registri.</p>
      <p>1. Briefing: <b>«I can answer yes/no questions on every other sensor: hatch openings and motion.»</b> → <b>«I can check every other sensor, yes or no: hatch openings and motion.»</b><br>
      2. Quando tocchi NEW QUESTION: <b>«Tap a hatch to ask if it opened, or a module to ask about motion.»</b> → <b>«Tap a hatch to check if it opened, or a module to check for motion.»</b></p>`,
    screens: [
      shot(L(live({ tab: 'map' })), 'Oggi · Il briefing', [], (el) => reveal(el, 'yes/no questions')),
      shot(L(live({ tab: 'map' })), 'Proposta · Il briefing', [['The Life Support sensors were cut from inside. I can answer yes/no questions on every other sensor: hatch openings and motion. No sensor records names.', 'The Life Support sensors were cut from inside. I can check every other sensor, yes or no: <b class="key">hatch openings</b> and <b class="key">motion</b>. <b class="key">No sensor records&nbsp;names.</b>']], (el) => reveal(el, 'check every other sensor')),
      shot(L(live({ tab: 'map', askStep: 1 })), 'Oggi · NEW QUESTION'),
      shot(L(live({ tab: 'map', askStep: 1 })), 'Proposta · NEW QUESTION', [['Tap a hatch to ask if it opened, or a module to ask about motion.', 'Tap a hatch to check if it opened, or a module to check for&nbsp;motion.']]),
    ],
    options: [
      { key: 'A', label: 'A · Le due frasi con «check»', rec: true },
      { key: 'B', label: 'B · Un\'altra frase (scrivi quale nei commenti)' },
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
  id: 'kepler-9-2026-11-30e', title: 'NOVA // Kepler-9 Sabotage · da decidere, 2026-11-30 (quinto giro)', problems, onScreen,
}));
