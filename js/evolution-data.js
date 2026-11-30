// How the console's bar came to be, step by step (evolution.html; asked 2026-11-30: «vorrei un before after con le
// principali modifiche grosse che abbiamo fatto, come siamo arrivati ad avere la barra sotto, dai pulsanti nella
// barra»). Each step is drawn with the game's own code and the options of that day, so the screens are real; a few
// texts changed since (the reports' title, NOVA's lines) are drawn as they are today.
import { mountReview } from '../review/review.js';
import { BRIEFING_DONE } from './texts.js';
import { phone, laptop, chosen, liveState, BASE } from './mocks.js';

const S = (extra = {}) => ({ flow: 'live', stage: BRIEFING_DONE, state: liveState(BRIEFING_DONE, { tab: 'map', openReports: [] }), remainingMs: 6 * 60000 + 12000, ...extra });
const Sp = (extra = {}) => S({ state: liveState(BRIEFING_DONE, { tab: 'ask', openReports: [] }), ...extra });
const L = (view) => laptop(chosen(view), { cls: BASE, big: true });
const Z = (view) => `<div class="mock-barzoom">${laptop(chosen(view), { cls: BASE, big: true })}</div>`;
const P = (view) => phone(chosen(view), { cls: BASE });

// what each step adds to the one before
const STEP = [
  { codeAlt: '' },
  { codeAlt: 'nova', noCodeKey: true, codeAsk: 'modal' },
  { codeAlt: 'nova', noCodeKey: true, codeAsk: 'modal', barTilt: true },
  { codeAlt: 'nova', noCodeKey: true, codeAsk: 'modal', barTilt: true, ledPanel: 'screen', panelPlace: 'left', ledsBy: 'power' },
  // today, as js/app.js draws it
  { codeAlt: 'nova', noCodeKey: true, codeAsk: 'modal', barTilt: true, ledPanel: 'screen', panelPlace: 'long', panelCells: 'start', keepGrille: 'left', ledsBy: 'power', noLinkLed: true, pwrLast: true, barMeters: 'glass', noCritStrip: true },
];
const shots = (i) => [
  { html: L(S(STEP[i])), caption: 'Laptop, durante un caso' },
  { html: Z(S(STEP[i])), caption: 'La barra, a grandezza vera' },
  { html: P(Sp(STEP[i])), caption: 'Telefono' },
  ...(i > 0 ? [{ html: Z(S(STEP[i - 1])), caption: 'Prima: la barra del passo precedente' }] : []),
];

const problems = [
  {
    id: 'tasti', kicker: '24–25 novembre', title: 'Una barra fisica con i tasti',
    screens: shots(0),
    side: `<p class="rv-date">2026-11-24 · 2026-11-25</p>
      <p><q>io per console intendo TUTTA LA WEBAPP da trattare come console della mission control</q></p>
      <p>L'app diventa la console: uno schermo con le finestre e, sotto, una barra fisica. Scelte: <q>A, retro-futuristica, tasti scuri</q>; sulla barra <q>B, le spie con la griglia e la targhetta</q>; i LED <q>B, sporgente come i tasti</q>.</p>
      <p>I canali sono <b>tasti fisici</b> con la loro spia (BRIEFING e MAP sul laptop, quattro sul telefono), il <b>tasto rosso CODE</b> sotto la protezione a strisce, la griglia, tre LED (PWR, LINK, ALARM), la targhetta MISSION CONTROL e l'accensione. Domande e ossigeno sono finestre sullo schermo.</p>`,
  },
  {
    id: 'codice', kicker: '28 novembre', title: 'Il tasto rosso CODE se ne va',
    screens: shots(1),
    side: `<p class="rv-date">2026-11-28</p>
      <p><q>per il codice, propongo che sia un'opzione vicino a new question, code [...] quello che non mi convince è che per il codice abbiamo pulsante rosso, per le domande un pulsante nel terminale con nova... è strano e incoerente</q></p>
      <p>Scelta: <q>A · Il tasto rosso CODE si toglie dalla barra</q>. Il codice si manda a NOVA dalla conversazione, accanto alle domande, con la conferma in una finestra sopra lo schermo. Sul telefono gli altri tasti prendono tutta la fila (<q>se togliamo code, devi riadattare lo spazio degli altri pulsanti</q>).</p>`,
  },
  {
    id: 'dall-alto', kicker: '30 novembre', title: 'La barra vista dall\'alto',
    screens: shots(2),
    side: `<p class="rv-date">2026-11-30</p>
      <p><q>il pannello sotto fisico, lo percepisco leggermente inclinato, infatti le lucine sono rivolte verso l'alto e pure il pulsante di accensione, secondo me il display, la targhetta, le viti, che seguono invece una logica 2d, vanno aggiornate.</q></p>
      <p>Scelta: <q>A · Tutto visto dall'alto</q>. Quello che sporge (la targhetta e le sue viti, le viti agli angoli) mostra il fianco sotto di sé; quello che è incassato (la griglia) mostra la parete in fondo. Provata anche la barra a trapezio, bocciata: <q>C · No, rettangolare</q>.</p>`,
  },
  {
    id: 'pannello', kicker: '30 novembre', title: 'Dai tasti a un pannello di luce',
    screens: shots(3),
    side: `<p class="rv-date">2026-11-30</p>
      <p><q>se invece dei pulsanti fisici "briefing e map" avessimo un piccolo pannello led lì, touch, che cambia il menu, così risolviamo i problemi una volta per tutti?</q></p>
      <p>I tasti diventano un piccolo schermo touch nella barra, con lo sfondo e la griglia dello schermo (<q>il pannello display con le opzioni, me lo immagino con lo stesso sfondo dello schermo</q>), le voci in celle smussate. Il menu cambia con la console: i canali durante un caso, <b>CASES e ARCHIVE</b> a console vuota; così l'archivio ha un posto senza un tasto in più. Si accende con il lampo all'apertura della pagina, cambia menu senza lampo, le voci tutte insieme. I LED vanno accanto all'accensione (<q>B · LED vicino all'accensione</q>). Sul telefono il pannello ha la sua riga sotto lo schermo (<q>su mobile va bene il nuovo layout</q>).</p>`,
  },
  {
    id: 'oggi', kicker: '30 novembre · oggi', title: 'Il pannello lungo, con domande e ossigeno',
    screens: shots(4),
    side: `<p class="rv-date">2026-11-30, com'è nel gioco</p>
      <p><q>e se il secondo pannello fosse lungo tutta la barra? la targhetta magari la togliamo?</q> · <q>Per favore fammi una prova in cui la barra di ventilazione è a sinistra ed è larga quanto i LED e il pulsante di accensione [...] così poi c'è il margine e c'è la barra che dovrebbe essere perfettamente centrata.</q></p>
      <p>Il pannello corre lungo la barra, al centro; la griglia a sinistra è larga quanto LED e accensione. Niente targhetta, niente LED LINK (<q>il led link va tolto</q>): la storia non ha più il collegamento danneggiato. Sul laptop domande e ossigeno entrano nel pannello, l'ossigeno grande in tutto lo spazio che resta, le domande in fondo (<q>quella barra di ossigeno la voglio più imponente</q>); sul telefono restano sullo schermo (<q>oppure meglio, su mobile stanno sullo schermo principale</q>). Niente striscia nell'ultimo minuto. ALARM prima, PWR accanto all'accensione (<q>segui come se fosse un macchinario vero</q>).</p>`,
  },
];

const onScreen = (el) => {
  el.querySelectorAll('.screen-live .win-term .win-body').forEach((b) => { b.scrollTop = b.scrollHeight; });
};
document.fonts.ready.then(() => mountReview(document.getElementById('review'), {
  id: 'kepler-9-evolution', title: 'NOVA // Kepler-9 Sabotage · come è nata la barra', problems, onScreen, story: true,
}));
