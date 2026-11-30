// What is still to decide on NOVA, one problem at a time (review.html; the layout is review/review.js, the same in
// every project of David's). What is decided goes to the archive of the boards, mocks.html. The screens are the
// game's own, drawn by the same functions as the game and the archive (js/mocks.js); where a proposal changes only a
// text, the screen of today is drawn and that text is changed on it (fix()).
import { mountReview } from '../review/review.js';
import { BRIEFING_DONE } from './texts.js';
import { c, SAMPLE, phone, laptop, cap, chosen, liveState, BASE, HELD, LOG1, LOG2, INBOX2, ARCHREP } from './mocks.js';

// the console as the game is today (js/app.js): the code from NOVA's conversation, asked about in a window, no red key
const game = (extra = {}) => chosen({ codeAlt: 'nova', noCodeKey: true, codeAsk: 'modal', ...extra });
const home = (extra = {}) => game({ flow: 'live', stage: -1, state: liveState(-1), ...extra });
const live = (stage, s = {}, extra = {}) => game({ flow: 'live', stage, state: liveState(stage, s), ...extra });
const L = (view, opts = {}) => laptop(view, { cls: BASE, big: true, ...opts });
const P = (view, opts = {}) => phone(view, { cls: BASE, ...opts });

// a frame of a board of the archive, as a screen: its picture and its caption
const fromFig = (fig, prefix = '') => {
  const m = fig.match(/^<figure class="mock-fig">([\s\S]*)<figcaption>([\s\S]*?)<\/figcaption><\/figure>$/);
  return m ? { html: m[1], caption: prefix + m[2] } : { html: fig, caption: prefix };
};
const dir = (board, key) => board.dirs.find((d) => d.key === key);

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

// ---------- the Kepler-9 that calls ----------
const HELLO = 'Mission Control, this is NOVA on Kepler-9.';
const helloA = [[HELLO, `Mission Control, this is station&nbsp;${SAMPLE}.`]];
const titleB = [['NOVA ON KEPLER-9', `NOVA // ${SAMPLE}`]];

// ---------- the 2 questions: the link, or the sensor logs ----------
const OLD = {
  line: 'The saboteur also damaged our link. It will carry only 2 questions and the lockout code.',
  one: 'The link will carry 1 question and the lockout code.',
  full: 'Link capacity reached. Only the lockout code can still be sent.',
};
const NEW = {
  line: 'The saboteur tried to destroy the sensor logs. They are failing: I can read them only <b class="key">2&nbsp;more times</b>.',
  note: '<dt>SENSOR LOGS_</dt><dd><span>Damaged</span><span>2&nbsp;questions</span></dd>',
  one: 'I can read the sensor logs 1&nbsp;more&nbsp;time.',
  full: 'I can\'t read the sensor logs any more. Only the lockout code can still be&nbsp;sent.',
};
const sensors = (changes, text) => (el) => reveal(el, text);

const problems = [
  {
    id: 'archivio',
    title: 'Come si apre l\'archivio, e come si torna ai casi',
    text: `<p>Le linguette sono bocciate (<q>le linguette bocciamo, orrende</q>). Restano le due prove con un tasto sulla barra, che ora non ha più il tasto rosso CODE.</p>
      <p>La mia posizione: B. Sul telefono la barra resta su una fila (REPORTS, MAP, NOVA, BRIEFING, ARCHIVE), e il ritorno è scritto nella finestra dell'archivio.</p>`,
    screens: [
      ...dir(INBOX2, 'keys2').frames.map((f) => fromFig(f, 'A · ')),
      ...dir(INBOX2, 'toggle').frames.map((f) => fromFig(f, 'B · ')),
    ],
    options: [
      { key: 'A', label: 'A · Due tasti, CASES e ARCHIVE', note: 'Il tasto acceso dice dove sei; si torna premendo CASES. Sul telefono i tasti diventano sei, su due file.' },
      { key: 'B', label: 'B · Un tasto ARCHIVE, e «CASES» nella sua finestra', rec: true, note: 'Si torna toccando «CASES» in alto a destra, o ripremendo ARCHIVE. Sul telefono cinque tasti, su una fila.' },
    ],
  },
  {
    id: 'rapporto',
    title: 'Un rapporto riletto dentro un caso d\'archivio',
    text: `<p><q>nei casi dell'archivio, siccome è già tutto molto schematico, ha senso che la scheda dei report sia diversa, matching lo stile dell'archivio</q></p>
      <p>La carta dell'equipaggio (ritratto, nome in grande, ID in un riquadro) diventa righe di testo, come la scheda del caso sopra. La mia posizione: A, perché l'ID, che serve per il codice, ha la sua riga. In tutte e due non si apre più la scheda personale (PERSONNEL FILE): se la vuoi, è una riga in più.</p>`,
    screens: [
      fromFig(ARCHREP.common[0], 'Oggi · '),
      ...dir(ARCHREP, 'rows').frames.map((f) => fromFig(f, 'A · ')),
      ...dir(ARCHREP, 'line').frames.map((f) => fromFig(f, 'B · ')),
    ],
    options: [
      { key: 'A', label: 'A · Chi l\'ha scritto in tre campi', rec: true, note: 'NAME_, ROLE_ e ID_, uno per riga come OUTCOME_ e CODE SENT_; sotto, il testo.' },
      { key: 'B', label: 'B · Chi l\'ha scritto su una riga', note: 'Nome, ruolo e ID separati da un punto, poi il testo. L\'ID è in mezzo alla riga.' },
    ],
  },
  {
    id: 'kepler-9',
    title: 'Quale Kepler-9 sta chiamando',
    text: `<p><q>differenziamo i kepler-9, è possibile? altrimenti nova dice "Mission Control, this is NOVA on Kepler-9." ma quale dei tanti lol</q> · <q>NOVA ON KEPLER-9 / NOVA > Mission Control, this is NOVA on Kepler-9. > ripetitivo</q></p>
      <p>Nella storia ogni stazione è un caso con il suo numero. La mia posizione: A, perché toglie anche la ripetizione. In tutte e due il numero del caso esiste già prima di ACCEPT.</p>`,
    screens: [
      shot(L(home()), 'Oggi · Laptop'),
      shot(L(home()), 'A · Laptop: la prima frase dice la stazione', helloA),
      shot(P(home()), 'A · Telefono', helloA),
      shot(L(live(3)), 'A · Mentre NOVA scrive il briefing', helloA),
      shot(L(home()), 'B · Laptop: il titolo dice la stazione', titleB),
      shot(P(home()), 'B · Telefono', titleB),
    ],
    options: [
      { key: 'A', label: 'A · La prima frase dice la stazione', rec: true, note: `«Mission Control, this is station ${SAMPLE}.» Il titolo resta «NOVA ON KEPLER-9».` },
      { key: 'B', label: 'B · Il titolo dice la stazione', note: `Il titolo diventa «NOVA // ${SAMPLE}», la frase resta quella di oggi; NOVA si ripete ancora.` },
    ],
  },
  {
    id: 'sensori',
    title: 'Perché NOVA risponde solo a 2 domande',
    text: `<p><q>nova è troppo talkative per avere una connessione limitata lol</q> · <q>ok ci sta, ma perché?</q></p>
      <p>Il perché viene dalla storia: i registri dei sensori sono scritti una volta sola, come una scatola nera, e chi sabota lavora a mano. Prova a distruggerli, ma restano danneggiati: NOVA può leggerli ancora 2 volte. Sono quattro frasi, a sinistra oggi e la proposta; cambia anche il paragrafo «The damaged link» di docs/story.md. Le istruzioni non servono altro: le tue modifiche suggerite tolgono già il collegamento.</p>`,
    screens: [
      shot(L(live(BRIEFING_DONE)), 'Oggi · Il briefing', [], (el) => reveal(el, OLD.line)),
      shot(L(live(BRIEFING_DONE)), 'Proposta · Il briefing', [[OLD.line, NEW.line]], (el) => reveal(el, 'sensor logs')),
      shot(L(live(BRIEFING_DONE, { tab: 'briefing' })), 'Oggi · Gli appunti del caso (tasto BRIEFING)'),
      shot(L(live(BRIEFING_DONE, { tab: 'briefing' })), 'Proposta · Gli appunti del caso', [['@[data-note="link"]', NEW.note]]),
      shot(L(live(BRIEFING_DONE, { log: LOG1, openReports: [] })), 'Oggi · Dopo la prima risposta'),
      shot(L(live(BRIEFING_DONE, { log: LOG1, openReports: [] })), 'Proposta · Dopo la prima risposta', [[OLD.one, NEW.one]]),
      shot(L(live(BRIEFING_DONE, { log: LOG2, openReports: [] })), 'Oggi · Finite le domande'),
      shot(L(live(BRIEFING_DONE, { log: LOG2, openReports: [] })), 'Proposta · Finite le domande', [[OLD.full, NEW.full]]),
    ],
    options: [
      { key: 'A', label: 'A · I registri dei sensori', rec: true, note: 'Le quattro frasi nuove nel gioco, e il paragrafo nella storia.' },
      { key: 'B', label: 'B · Il collegamento, come oggi' },
    ],
  },
  {
    id: 'caso-aperto',
    title: 'Il caso aperto, quando ne accetti uno nuovo',
    text: `<p>Riaprendo la pagina con un caso lasciato aperto, la console mostra il caso aperto (CONTINUE) e la chiamata nuova (ACCEPT). Oggi nel gioco ACCEPT fa perdere il caso aperto: non entra nell'archivio, perché non ha un esito, e nell'export resta «Not finished».</p>
      <p>La mia posizione: B, com'è oggi. A vuol dire due casi vivi insieme, con l'ossigeno del primo che scende mentre giochi il secondo.</p>`,
    screens: [
      shot(L(home({ saved: HELD })), 'Laptop: il caso aperto e la chiamata nuova'),
      shot(P(home({ saved: HELD })), 'Telefono'),
    ],
    options: [
      { key: 'A', label: 'A · Resta aperto, con l\'ossigeno che scende', note: 'Si riprende con CONTINUE; se l\'ossigeno finisce si chiude da solo («Time up») ed entra nell\'archivio.' },
      { key: 'B', label: 'B · Si perde, come oggi', rec: true, note: 'Non entra nell\'archivio; nell\'export resta «Not finished».' },
    ],
  },
  {
    id: 'svuotare',
    title: 'Svuotare l\'archivio di una console condivisa',
    text: `<p>Al festival la stessa console passa da un gruppo all'altro, e l'archivio tiene i casi di tutti. Ogni caso ha un numero suo, quindi rileggere il caso di un altro gruppo non svela il proprio.</p>
      <p>La mia posizione: B. Chi gioca non vede niente di nuovo; a fine giornata si esporta, poi si svuota.</p>`,
    screens: dir(INBOX2, 'toggle').frames.slice(1).map((f) => fromFig(f, 'L\'archivio · ')),
    options: [
      { key: 'A', label: 'A · Non si svuota', note: 'I casi restano su quel computer finché non si cancellano i dati del browser.' },
      { key: 'B', label: 'B · Si svuota dagli strumenti di sviluppo', rec: true, note: 'Un pulsante accanto a «Export CSV» (?dev=1), che chi gioca non vede.' },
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
  id: 'kepler-9-2026-11-30', title: 'NOVA // Kepler-9 Sabotage · da decidere, 2026-11-30', problems, onScreen,
}));
