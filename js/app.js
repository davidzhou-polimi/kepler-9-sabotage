// NOVA: game state, events, timer, persistence, developer tools.
import { generateCase, nextCode, normalizeCode, answer, checkCode, PEOPLE, HATCH_NAME } from './generator.js';
import { BRIEFING_PARTS, BRIEFING_DONE, codeFlagText, endingBeats } from './texts.js';
import { screen, newState, liveSide, fmtClock, MAX_QUESTIONS, OXYGEN_MS, esc, codeShow } from './ui.js';
import { initFontSwitch } from './fonts.js';
import { typeIn } from './typing.js';
import { typeNodes, typeWindow, shutWindow, still, hush, stopTyping } from './winfx.js';
import { HISTORY_STORE, gameRecord, withRecord, historyCsv } from './history.js';

const STORE = 'k9-nova-state-v2'; // v1: the interface with tabs and a status bar; its saved games are not carried over
const params = new URLSearchParams(location.search);
const DEV = params.get('dev') === '1';
// ?demo=1: a game that leaves no trace. Nothing is read from the browser and nothing is saved in it, so that several
// can run side by side in the frames of a board (mocks.html plays the proposals for NOVA's pace this way)
const DEMO = params.has('demo');
const root = document.getElementById('app');
const wideQuery = matchMedia('(min-width: 1000px)');

let state = load() || newState();
let theCase = state.code ? generateCase(state.code) : null;

// ---------- persistence ----------

function load() {
  if (DEMO) return null;
  try {
    localStorage.removeItem('k9-nova-state-v1');
    const s = JSON.parse(localStorage.getItem(STORE));
    return s && s.v === 2 ? s : null;
  } catch { return null; }
}
function save() {
  if (DEMO) return;
  try { localStorage.setItem(STORE, JSON.stringify(state)); } catch { /* private mode: play without saving */ }
  // every game played here is kept, for the export at the end of the day (history.js); read again each time, so a
  // second tab of the console doesn't write over the games of the first
  const rec = gameRecord(state, remaining());
  if (rec) { try { localStorage.setItem(HISTORY_STORE, JSON.stringify(withRecord(loadGames(), rec))); } catch { /* ignore */ } }
}
function loadGames() {
  if (DEMO) return [];
  try { const g = JSON.parse(localStorage.getItem(HISTORY_STORE)); return Array.isArray(g) ? g : []; } catch { return []; }
}
// the CSV of every game kept on this console, to the browser's downloads
function exportGames() {
  const d = new Date();
  const name = `kepler-9-cases-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.csv`;
  const url = URL.createObjectURL(new Blob([historyCsv(loadGames())], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ---------- timer ----------

function elapsed() {
  const t = state.timer;
  return t.elapsed + (t.since ? (Date.now() - t.since) * t.speed : 0);
}
const remaining = () => Math.max(0, OXYGEN_MS - elapsed());
function pauseTimer() {
  if (!state.timer.since) return;
  state.timer.elapsed = elapsed();
  state.timer.since = null;
}
function resumeTimer() {
  if (state.timer.since) return;
  state.timer.since = Date.now();
}
function setSpeed(speed) {
  const running = Boolean(state.timer.since);
  pauseTimer();
  state.timer.speed = speed;
  if (running) resumeTimer();
}

// The oxygen runs from the line in which NOVA says it does («Oxygen: 10 minutes. The countdown has already started.»),
// not from ACCEPT (2026-11-25: «il timer di 10 min deve partire da quando nova scrive "the timer has already
// started"»; from 2026-11-23 it ran from her first message). A briefing cut short starts it at once.
const OXYGEN_STAGE = BRIEFING_PARTS.findIndex((p) => p.id === 'oxygen');
function startClock() {
  if (state.phase !== 'play' || state.clock || state.stage < OXYGEN_STAGE) return;
  state.clock = true;
  resumeTimer();
}

// ---------- render ----------

// The whole app is Mission Control's console (the boards and David's answers are in mocks.html and docs/design):
// one screen with the video effect and the physical bar under it (2026-11-24: the physical console, the CRT glass
// always and only on the screen, retro-futuristic with dark keys; the bar with LEDs pushed out like the keys, the
// grille and the nameplate). The console is empty until NOVA's request is accepted, then fills up while she writes
// (view.flow 'live', view.stage; 2026-11-25). Reports as windows after the crew cards, closed as a strip; NOVA's
// channel holds the whole conversation; the station model as a hologram with walls of light and a console readout.
// The code is sent to NOVA from her conversation, where CODE stands beside NEW QUESTION, and the console asks before
// it sends in a window over the screen; the bar has no red key. She answers there, the windows go out, and the file of
// the case comes alone; the next call comes once its incident report has been opened (decided 2026-11-28, boards
// "codeflow" and "codeask": «per il codice, propongo che sia un'opzione vicino a new question, code, così si invia a
// nova il codice che procede a bloccare [...] infine si chiude tutto e arriva case closed, poi arriva nuovo caso»).
// The cases closed on this console, newest first, from the ones kept for the export (history.js). A case left open when
// a new one was accepted is ABANDONED (decided 2026-11-30); the case still open or being played is not in it
function archiveList() {
  const live = state.phase === 'play' || state.phase === 'ending' || state.resume;
  return loadGames()
    .filter((g) => !(live && g.at === state.startedAt && g.code === state.code))
    .map((g) => ({ code: g.code, ending: g.ending || 'abandoned', sent: g.sent, asked: (g.log || []).length, left: g.left, log: g.log || [], at: g.at }))
    .sort((x, y) => y.at - x.at);
}
// the codes of the last cases on this console, newest first: the one being played, then the archive (for nextCode)
function recentCodes() {
  const kept = loadGames().sort((x, y) => y.at - x.at).map((g) => g.code);
  return state.code && kept[0] !== state.code ? [state.code, ...kept] : kept;
}
function view() {
  const closed = state.phase === 'closed';
  const archive = state.phase === 'home' || closed ? archiveList() : [];
  const onArchive = (state.phase === 'home' || closed) && state.homeTab === 'archive' && archive.length > 0;
  return {
    state, c: theCase, wide: wideQuery.matches, remainingMs: remaining(), dev: DEV,
    shell: 'deck', deck: 'retro', fx: ['crt'], deckBar: 'leds', ledStyle: 'b',
    barTilt: true, // (the bar seen from above, as its LEDs: «A · Tutto visto dall'alto», review of 2026-11-30)
    // The bar, decided in the review of 2026-11-30: the keys are a small touch panel of light whose menu changes with the
    // console (a case: its channels; the empty console: CASES and ARCHIVE), drawn as a little screen with the words in
    // cells; on a laptop it runs along the bar, its words on the left, the ventilation grille on its left as wide as the
    // LEDs and the power button on its right, so it stands in the middle; no plate, no LINK LED; on a laptop the
    // questions and the oxygen are in it, after the words; on a phone it has its row under the screen and the questions
    // and the oxygen stay on the screen. No strip in the last minute
    ledPanel: 'screen', panelPlace: 'long', panelCells: 'start', keepGrille: 'left', ledsBy: 'power', noLinkLed: true, pwrLast: true,
    barMeters: 'glass', noCritStrip: true, archiveCount: archive.length,
    powerAct: true, // the power key works on the empty console too: off, and on again
    notesNext: true, // the next note's name, written as soon as the one before is finished
    noting: state.phase === 'play' && notesFree > performance.now(), // (the map waits for the notes to be written)
    off: consoleOff, // (the PWR lamp out)
    flow: 'live', endLive: true,
    stage: state.phase === 'play' || state.phase === 'ending' ? state.stage : -1,
    nextCode: state.nextCode,
    reportStyle: 'crewwin', askUi: 'thread', mapDetail: { holo: 4, info: 'fields', plan: PLAN },
    codeAlt: 'nova', noCodeKey: true, codeAsk: 'modal',
    reply: state.phase === 'ending' ? replyLines() : null,
    // a question is built on one line of Mission Control's, the sentence from the start, the part being filled lit
    // (decided 2026-11-30, «A · La frase dall'inizio»)
    askForm: 'line',
    endKey: state.phase === 'ending' && !beatOne() ? 'close' : null,
    // the file of the case that has just closed, alone; then NOVA's next call under it
    cases: onArchive ? {
      // the archive of the cases closed on this console (decided 2026-11-30): a row each, CLOSED or ABANDONED; a row
      // opens in place, with the sheet (MISSION OUTCOME_), the four reports as lines and the incident report written
      style: 'key', tab: 'archive', archive, expand: state.archOpen, docs: state.archOpen ? state.archDocs || [] : null,
      docStyle: 'rows', reportDirect: true, status: 'closed', fileC: state.archOpen ? generateCase(state.archOpen) : null,
    } : closed ? { style: 'key', only: !state.callNext, last: closedCase(), fileC: theCase, report: Boolean(state.fileReport) } : null,
    quitOpen: state.quitOpen,
    saved: state.resume ? { code: state.code, phase: state.resume, remainingMs: remaining() } : null,
    ack: PACE.ack ? { hold: Boolean(state.hold) } : null,
    homeTitle: closed ? '' : HOME_TITLE,
  };
}
// NOVA's lines after the code, or when the oxygen is over (texts.js): a wrong code comes in two beats
// a code sent comes in two beats, with a wait after «Restarting the oxygen recycler…»; the oxygen over, in one
const twoBeats = () => endingBeats(state.ending, '')[1].length > 0;
const beatOne = () => twoBeats() && state.endBeat === 1;
const replyLines = () => { const [first, then] = endingBeats(state.ending, state.sentCode); return state.endBeat === 1 ? first : [...first, ...then]; };
// the case that has just closed, as its file writes it
const closedCase = () => ({ code: state.code, ending: state.ending, sent: state.sentCode, asked: state.log.length, left: remaining(), log: state.log });
// Proposals played in the frames of the boards "hometitle" and "titleout2" (mocks.html), not in the game:
//   ?title=one|two  the title MISSION CONTROL on the empty console (2026-11-25: «come questo titolo serve all'inizio
//                   nella home, MISSION CONTROL, magari su due righe, responsive, quando si preme accept, il titolo
//                   fades away (coerentemente con uno schermo)»)
//   ?out=fade|glow|scan  how it leaves when the transmission is accepted (CSS: .home-title.is-leaving.to-…)
//   ?btnin=a|b|c    how a button comes (board "btnin"; CSS: .btnin-… .btn-in)
// The station plan of the group's map with the hull and the solar arrays (board "mapplan", chosen 2026-11-27);
// ?plan=a plays the plan alone, as it was shown on the board.
const PLAN = params.get('plan') === 'a' ? 'a' : 'b';
// Decided 2026-11-28: the title is on the empty console, always on two lines («B · Sempre su due righe, riduci un po'
// su desktop»), and leaves by fading («A · Dissolvenza»); ?title=one and ?out=glow|scan keep the other proposals.
const HOME_TITLE = params.get('title') === 'one' ? 'one' : 'two';
const TITLE_OUT = params.get('out') || 'fade';
if (['a', 'b', 'c'].includes(params.get('btnin'))) document.body.classList.add(`btnin-${params.get('btnin')}`);
// The title is not on the next screen: a copy of it stays where it was for as long as it takes to leave
// It leaves with NOVA's window: the window rises to its place and the title goes up with it, by as much, in the same
// time and with the same easing, fading on the way (2026-11-28: «la finestra che va su fa movimenti strani, e non è in
// sinergia col titolo che se ne va»). before: where the windows were (called before they start to slide).
function leaveTitle(old, box, before) {
  const host = root.querySelector('.cs-screen');
  if (!old || !host || root.querySelector('.home-title') || still()) return;
  const hb = host.getBoundingClientRect();
  const g = old.cloneNode(true);
  Object.assign(g.style, { position: 'absolute', left: `${box.left - hb.left}px`, top: `${box.top - hb.top}px`, width: `${box.width}px`, margin: '0', pointerEvents: 'none' });
  host.insertBefore(g, host.querySelector('.cs-fx'));
  if (TITLE_OUT !== 'fade') {
    g.classList.add('is-leaving', `to-${TITLE_OUT}`);
    g.addEventListener('animationend', (e) => { if (e.target === g) g.remove(); });
    return;
  }
  // the window that rises: NOVA's when a case is accepted, the archive's when one of its cases opens
  const [key, win] = liveWins().find(([k]) => (k === 'nova' || k === 'cases') && before.has(k)) || [];
  const dy = win ? win.getBoundingClientRect().top - before.get(key).top : 0;
  // (the light goes out evenly over most of the movement; the movement itself is the window's, quick at first)
  // A case of the archive opening: the title goes up with the window and out of the screen, without fading (decided
  // 2026-11-30, review: «C · Sale con la finestra ed esce», after «mi scompare lentamente sopra la finestra
  // dell'archivio. Trova un altro modo di far sparire questa dannata scritta»)
  if (key !== 'cases') g.animate([{ opacity: 1 }, { opacity: 0, offset: 0.75 }, { opacity: 0 }], { duration: MOVE_MS, easing: 'linear', fill: 'forwards' });
  g.animate([{ transform: 'none' }, { transform: `translateY(${dy}px)` }], { duration: MOVE_MS, easing: MOVE_EASE, fill: 'forwards' })
    .finished.then(() => g.remove(), () => g.remove());
}

// The title stays and its place changes (the window under it is taller or shorter, CASES and ARCHIVE): it slides there as
// the windows do, instead of jumping (2026-11-30: «quando apro cases o archive, il titolo scatta su e giù invece di
// muoversi smoothly»; measured, 13 px in one frame)
function slideTitle(box) {
  const t = root.querySelector('.home-title');
  if (!t || !box || still()) return;
  const dy = box.top - t.getBoundingClientRect().top;
  if (Math.abs(dy) < 1) return;
  t.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: MOVE_MS, easing: MOVE_EASE });
}

// what scrolls inside the screen, besides NOVA's conversation
const SCROLLERS = ['.cs-scroll', '.live-right', '.live-left > .win:last-child > .win-body', '.modal-inner'];
const markScrolled = (el) => el.classList.toggle('is-scrolled', el.scrollTop > 2);

// The oxygen bar: notches 4 px wide, 2 px apart, as many as it holds, lit for the share of oxygen left (decided
// 2026-11-30, review: «B · Larghe 4 px, tante quante ne stanno», after «Sono troppo blocchi grandi questi»: 20 notches
// were 42 px wide each on a screen of 1920, 3 px on a phone). Drawn again when the bar changes width.
const NOTCH = 4, NOTCH_GAP = 2;
function fitMeters() {
  root.querySelectorAll('[data-meter]').forEach((m) => {
    m.classList.add('is-fit');
    const n = Math.max(1, Math.floor((m.clientWidth + NOTCH_GAP) / (NOTCH + NOTCH_GAP)));
    if (m.children.length === n) return;
    const on = Math.ceil(Math.max(0, remaining() / OXYGEN_MS) * n);
    m.innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i < on ? 'on' : ''}"></i>`).join('');
  });
}
addEventListener('resize', fitMeters);

let lastCritical = null;
function render() {
  // (while the console goes off nothing is drawn again: her next line, the second beat of the end or the clock drew the
  // windows again over the closing glass; 2026-12-01, «prima ho spento e di nuovo il glitch di finestre sopra»)
  if (switching) return;
  const keep = render.keepScroll;
  const quiet = render.quiet; // nothing arrives with its effect: a game taken up again, a briefing cut short
  render.keepScroll = false;
  render.quiet = false;
  root.classList.remove('is-booting');
  const tops = SCROLLERS.map((s) => root.querySelector(s)?.scrollTop ?? 0);
  const chat0 = root.querySelector('.win-term .win-body');
  const was = chat0 ? { top: chat0.scrollTop, end: chat0.scrollHeight - chat0.clientHeight - chat0.scrollTop < 4, h: chat0.scrollHeight } : null;
  const before = places();
  const typing = document.activeElement?.dataset?.field === 'code'; // the code was being typed: the new line keeps the focus
  // nothing fades in while the page is drawn again: the windows that scroll are drawn already faded under their title
  // (2026-11-30: «quando seleziono una zona sulla mappa [...] l'intestazione, dove c'è la sfumatura, che flasha?»:
  // measured, the new conversation was laid out once without its fade, which then ran in over 0.15 s at every tap)
  root.classList.add('is-drawing');
  const title0 = root.querySelector('.home-title');
  // the words of the panel as they were, to fade out if its menu changes (lightPanel)
  const words0 = [...root.querySelectorAll('.cs-panel .cs-pi')].filter((p) => getComputedStyle(p).visibility !== 'hidden' && getComputedStyle(p).opacity !== '0')
    .map((p) => ({ copy: p.cloneNode(true), box: p.getBoundingClientRect() }));
  // the readout of the questions and the oxygen in the panel, as it was (lightReadout)
  const read0 = root.querySelector('.cs-panel .cs-read');
  const readGone = read0 && getComputedStyle(read0).visibility !== 'hidden' ? { copy: read0.cloneNode(true), box: read0.getBoundingClientRect(), cells: [...read0.querySelectorAll('.cs-rcell, [data-meter]')].map((c) => c.getBoundingClientRect().width) } : null;
  const titleBox = title0?.getBoundingClientRect();
  startClock();
  // the case that is calling has its number before ACCEPT: NOVA names her station with it (2026-11-30)
  if (!state.nextCode) state.nextCode = nextCode(recentCodes());
  // the model sways on the page's clock, not from the moment it was drawn: drawing it again leaves it where it was
  root.style.setProperty('--holo-t', `${-Math.round((((performance.now() + swayShift) % 10000) + 10000) % 10000)}ms`);
  root.innerHTML = screen(view());
  layFlat(); // (before anything reads the layout, so the new model is flat from its first frame and does not tip over)
  fitMeters();
  document.body.classList.toggle('emergency', isRed());
  // last minute: alarm frame and hazard stripes; the windows keep their colours
  document.body.classList.toggle('alarm', state.phase === 'play' && remaining() <= 60000);
  lastCritical = remaining() <= 60000;
  if (keep) SCROLLERS.forEach((s, i) => { const el = root.querySelector(s); if (el) el.scrollTop = tops[i]; });
  const chat = root.querySelector('.win-term .win-body');
  // the conversation rests at its last line; it stays where the player left it only if nothing was added to it
  if (chat) chat.scrollTop = keep && was && !was.end && chat.scrollHeight === was.h ? was.top : chat.scrollHeight;
  root.querySelectorAll('.win-body').forEach(markScrolled);
  void root.offsetHeight; // (the styles with the fade in place, before transitions are allowed again)
  root.classList.remove('is-drawing');
  if (consoleOff) paintOff();
  const resumed = render.resumed; render.resumed = false;
  arrive(quiet, resumed);
  reopen(before, quiet);
  lightPanel(quiet, words0);
  lightReadout(quiet, readGone);
  leaveTitle(title0, titleBox, before);
  openModal();
  slideTitle(titleBox);
  glide(before);
  speak(quiet || resumed);
  speakEnd();
  typeIn(root);
  if (typing) focusCode();
  if (DEV) renderDev();
  // the briefing over and the notes still being written: when they are, the map takes their place, as a window goes
  // and another comes
  clearTimeout(notesTimer);
  if (state.phase === 'play' && state.stage >= BRIEFING_DONE && notesFree > performance.now()) {
    notesTimer = setTimeout(() => { if (state.phase === 'play' && !swapping) swapTo(() => {}); }, notesFree - performance.now() + 400);
  }
  save();
}

function isRed() {
  if (state.phase === 'play') return remaining() <= 60000;
  if (state.phase === 'ending') return state.ending !== 'right' && state.endBeat !== 1;
  if (state.phase === 'closed') return state.ending !== 'right'; // the file of a failed case is red
  return false;
}
// the line on which the code is typed takes the focus, with the cursor after the last digit
function focusCode() {
  const i = root.querySelector('[data-field="code"]');
  if (!i) return;
  i.focus();
  try { i.setSelectionRange(i.value.length, i.value.length); } catch { /* not a text field for this browser */ }
}

// ---------- what arrives on the console ----------

// A window comes once: the first time it is on the screen it opens from a line and what is inside is typed in
// (decided 2026-11-25, board "winfx"). NOVA's own window comes with her request; the others when she names them, or
// on a phone when their key first shows them. The windows opened over the screen (a profile, the confirmation of
// the power button) are not part of it: they are asked for, and are there at once.
const OPEN_MS = 380;
// Mission Control's typing: a very fast typist's, about 100 words a minute once its unevenness is counted (10 keys a
// second at its average word; 2026-12-01, «sì 100 dai», after about 71; an average typist does 40)
const NOTE_CPS = 10;
const NEWLINE_MS = [350, 800]; // the pause after going to a new line, never the same
let notesFree = 0; // when Mission Control has finished writing what is already under way in the notes
let notesTimer = 0;
const noteNamed = new Map(); // note → when the console has finished writing its name (the cursor waits there after)
const seen = new Set();       // what has already come in this game
const arrivals = new Map();   // key → { t0, ms }: what is still arriving, so that drawing the page again takes it up
// The case whose conversation is taken up again (CONTINUE, or the page loaded again during it): her window, whenever it
// comes, has what she had already said written fast, not again at her pace; on a phone it comes when its key is touched
// (2026-12-01: «ho ricaricato la pagina, [...] continuavo a cambiare tra nova e brief, e noto che la chat stava venendo
// scritta a velocità lenta (di solito quando riprendi una chat la scrittura è rapida)»)
let pickedUp = null;
const winKey = (w) => (w.matches('.win-term') ? 'nova' : w.matches('.win-held') ? 'held' : w.matches('.win-file') ? 'file' : w.matches('.win-notes') ? 'notes' : w.matches('.win-map') ? 'map'
  : w.matches('.win-cases, .win-archive') ? 'cases' : w.matches('.win-code') ? 'code' : w.matches('.win-questions') ? 'questions' : w.matches('.win-oxygen') ? 'oxygen'
    : w.matches('.win-report') ? `report-${w.querySelector('[data-p]')?.dataset.p}` : null);

function arrive(quiet, resumed = false) {
  const live = root.querySelector('.screen-live');
  if (!live) return;
  const now = performance.now();
  // start(into): begins the effect `into` ms after its start (before it, when negative), and returns how long the
  // whole takes; wait: ms before it begins
  // Returns how long a thing that has just come takes (0 for one that was already there).
  const come = (key, start, wait = 0) => {
    if (!seen.has(key)) {
      seen.add(key);
      if (quiet) return 0;
      const ms = start(-wait);
      arrivals.set(key, { t0: now + wait, ms });
      return ms;
    }
    const a = arrivals.get(key);
    if (a && now - a.t0 < a.ms) start(now - a.t0); else arrivals.delete(key);
    return 0;
  };
  const said = state.phase === 'play' && state.stage < BRIEFING_DONE ? BRIEFING_PARTS[state.stage] : null; // the line she is writing
  const writing = said && (!speech || speech.key !== `${state.code}:b${state.stage}`) ? lineMs(state.stage) : 0; // (just begun)
  let nth = 0; // the reports that come in this drawing, counted
  live.querySelectorAll('.win').forEach((w) => {
    const key = w.closest('.modal') ? null : winKey(w);
    if (!key) return;
    const fresh = !seen.has(key);
    // The reports come one at a time (2026-11-25: «i report vorrei che compaiano uno alla volta»): while NOVA attaches
    // them, each when she starts writing its name; otherwise (a phone, the first time REPORTS shows them) in a row
    let wait = 0;
    // (a case taken up again: her window first, then what she names in her briefing, in its order: the case notes and
    // the map, the reports one after the other, the questions and the oxygen)
    if (fresh && resumed) wait = key === 'nova' ? 0 : key.startsWith('report-') ? 300 + (nth++) * 240 : ['questions', 'oxygen'].includes(key) ? 1300 : 150;
    else if (fresh && key.startsWith('report-')) {
      wait = said?.id === 'reports' && writing ? PACE.lead + ((4 + said.text.length + nth * 20) / NOVA_CPS) * 1000 : nth * 240;
      nth += 1;
    }
    const took = come(key, (into) => {
      w.classList.add('win-arrive');
      w.style.animationDelay = `${-Math.round(into)}ms`;
      // her request is written at the speed of her writing, not filled in like a file
      // (a case taken up again: her conversation is there already, written fast with the rest; the line she is on, if
      // she is in her briefing, is left to her, who writes it at her pace: written twice at once, it stayed empty)
      if (key === 'nova' && (resumed || pickedUp === state.code)) {
        const own = said ? [...w.querySelectorAll('.term > .tl-nova')].pop() : null;
        const parts = [w.querySelector(':scope > .win-bar .win-title'), ...w.querySelectorAll(':scope > .win-body .term > *, :scope > .win-body > :not(.term)')].filter((n) => n && n !== own && !own?.contains(n));
        const opening = w.getAnimations().filter((a) => a.animationName === 'win-in-a').map((a) => a.finished.catch(() => {}));
        return OPEN_MS + typeNodes(parts, { after: opening, offset: Math.max(0, into - OPEN_MS) }).ms;
      }
      const speech = key === 'nova' ? { cps: NOVA_CPS, max: 0, cursor: true } : {};
      // the case notes are Mission Control's: the window opens with its title, each note is written on its own (below)
      return OPEN_MS + typeWindow(w, { ...speech, titleOnly: key === 'notes', offset: Math.max(0, into - OPEN_MS) }).ms;
    }, wait);
    if (key !== 'notes') return;
    if (took) notesFree = now + wait + took; // (the first name waits for the title)
    // The case notes are taken while NOVA speaks: each fact is written a moment after she has written the words it
    // comes from, and the window grows only then, one line at a time (2026-11-28: «la finestra si allunga prima, e
    // dopo delay appare il testo, secondo me si deve allungare solo quando scrive [...] e deve scrivere con leggero
    // delay rispetto a nova»; from 2026-11-25 the whole note was written when she had finished its line, in a place
    // kept empty for it). The notes of lines already said (a phone, the first time BRIEFING shows them) come with
    // the window, one after the other.
    const lineKey = `${state.code}:b${state.stage}`;
    const gone = speech && speech.key === lineKey ? now - speech.t0 : 0; // how long she has been on this line
    let row0 = fresh ? OPEN_MS + 120 : 0;
    w.querySelectorAll('[data-note]').forEach((row) => {
      const id = row.dataset.note;
      const pending = row.hasAttribute('data-pending');
      // (written fast, all at once, only a note not begun that is not the one she is on: the window opening late, after
      // SKIP BRIEFING; a note under way, even if she has gone on, goes on being written as it was)
      if (said?.id !== id && !pending && !seen.has(`note-${id}`)) {
        row.querySelectorAll('dd > span').forEach((f, j) => seen.add(`note-${id}-${j}`));
        row0 += come(`note-${id}`, (into) => typeNodes([...row.children], { offset: into }).ms, row0);
        return;
      }
      // The console writes the names (and the title), at its speed; Mission Control writes the facts, at a person's pace,
      // one thing at a time (2026-11-30: «la velocità di scrittura degli appunti più lenta, più umana» · «CASE K9-TUSK
      // SITUATION_ lo scrive la console, deve avere battitura classica. il cursore non compare finché la sua riga non è
      // stata scritta dalla console. la riga es. "code_" non serve aspettare che nova abbia scritto, ma può esserci già
      // prima, dopo che l'operatore ha finito la sezione precedente»): the name of a note comes as soon as the one before
      // is finished, the cursor waits beside it, and each fact comes when NOVA has written its words
      const dt = row.querySelector('dt');
      const dd = row.querySelector('dd');
      const facts = [...dd.querySelectorAll(':scope > span')];
      const free = () => Math.max(0, notesFree - now);
      const named = come(`note-${id}`, (into) => {
        if (into < 0) { row.classList.add('note-wait'); setTimeout(() => row.classList.remove('note-wait'), -into); }
        return typeNodes([dt], { offset: into }).ms;
      }, free());
      if (named) { notesFree = now + free() + named; noteNamed.set(id, notesFree); }
      // (the facts as soon as she has finished writing her line: Mission Control reads it while she writes; 2026-11-30,
      // «l'operatore scrive gli appunti APPENA nova finisce di scrivere il suo messaggio, invece ora c'è un delay oltre il
      // tempo che ha finito di scrivere»; for a moment they waited for her reading time too, and before that came 0.8 s
      // after each of her words)
      const read = said ? lineMs(state.stage) - gone : 0;
      facts.forEach((f, j) => {
        // (a new line after the fact before: a moment before the next one begins, as a person takes; 2026-12-01, «dopo
        // essere andato a capo serve un delay, normalmente una persona fa così»)
        const begin = Math.max(0, read, free() + (j > 0 && said ? NEWLINE_MS[0] + Math.random() * (NEWLINE_MS[1] - NEWLINE_MS[0]) : 0));
        const took = come(`note-${id}-${j}`, (into) => {
          // (until its turn a fact takes no room; the waiting cursor goes when the first one begins)
          const go = () => { f.classList.remove('note-wait'); if (j === 0) dd.querySelector(':scope > .note-cur')?.remove(); };
          if (into < 0) { f.classList.add('note-wait'); setTimeout(go, -into); } else go();
          // (the briefing cut short: what is left of a note is written fast, as a window is)
          return typeNodes([f], said ? { cps: NOTE_CPS, max: 0, offset: into, cursor: true, human: true } : { offset: into }).ms;
        }, begin);
        if (took) notesFree = now + begin + took;
      });
      // the cursor beside the name, once the console has written it, until the first fact begins
      const first = facts.length ? arrivals.get(`note-${id}-0`)?.t0 ?? -Infinity : Infinity;
      if (first > now) {
        const cur = Object.assign(document.createElement('span'), { className: 'tl-cur note-cur' });
        const at = Math.min((noteNamed.get(id) ?? 0) + 60, first - 1) - now; // (a moment after the last letter of the name, never during it)
        // (not if the first fact has begun meanwhile: two cursors would stand in the note)
        const put = () => { if (row.isConnected && performance.now() < first && !dd.querySelector(':scope > .note-cur')) dd.prepend(cur); };
        if (at > 0) setTimeout(put, at); else put();
      }
    });
    // (the notes written fast, with the window or after SKIP BRIEFING, are Mission Control's work too: the map waits)
    notesFree = Math.max(notesFree, now + row0);
  });
}

// A window that comes back on the screen (a key of the panel changed the channel: on a laptop the map or the case
// notes under the meters, on a phone the whole channel) opens again from its line, as when it first came, without
// typing its text again (2026-11-30: «quando cambio schermata almeno su pc, non c'è effetto di animazione, su mobile non
// ho controllato, ma dovrebbe esserci anche lì»)
function reopen(before, quiet) {
  if (quiet || still() || !before.size) return;
  for (const [k, w] of liveWins()) {
    if (before.has(k) || !seen.has(k) || arrivals.has(k) || w.classList.contains('win-arrive')) continue;
    w.classList.add('win-arrive');
  }
}

// A key of the panel changes what is on the screen: the windows that are not on the next screen shut first (as a
// closing case shuts them), then the new ones open (2026-11-30: «Quando io cambio una finestra tramite le voci del
// menu, deve esserci l'effetto di uscita di una e l'effetto di entrata dell'altra finestra»; until then only the new
// one opened). change: what the key does to the state; then: what to set just before the page is drawn again.
let swapping = false;
function swapTo(change, then = () => {}) {
  if (swapping) return;
  const now = liveWins();
  change();
  const draw = () => { then(); render(); };
  if (still() || !now.length) { draw(); return; }
  const next = document.createElement('template');
  next.innerHTML = screen(view());
  const keys = new Set([...next.content.querySelectorAll('.screen-live .win')].map((w) => (w.closest('.modal') ? null : winKey(w))).filter(Boolean));
  const out = now.filter(([k]) => !keys.has(k)).map(([, w]) => w);
  if (!out.length) { draw(); return; }
  swapping = true;
  Promise.all(out.map((w) => shutWindow(w))).then(() => { swapping = false; draw(); });
}

// A case of the archive opens: the window rises with the height it had, the list of the cases, and then gets longer a
// part at a time as the case is written in it (decided 2026-11-30, review: «A · Si allunga mentre scrive», after «quando
// apro un caso, questa si allunga super velocemente ed è brutto»). Each part takes no room until its turn.
function growCase() {
  const win = root.querySelector('.win-archive');
  if (!win || still()) return;
  const parts = [...win.querySelectorAll('.arch-open .file-sum > div, .arch-open .docs > .doc-row, .arch-open .file-report > .sol-sec')];
  const boxes = [...new Set(parts.map((p) => p.parentElement))];
  parts.forEach((p) => { p.style.display = 'none'; });
  boxes.forEach((b) => { b.style.display = 'none'; });
  const show = (i) => {
    const p = parts[i];
    if (!p || !p.isConnected) return; // (the page was drawn again: the case is there whole)
    p.parentElement.style.display = '';
    p.style.display = '';
    setTimeout(() => show(i + 1), typeNodes([p], { max: 420 }).ms + 40);
  };
  setTimeout(() => show(0), MOVE_MS);
}

// The power key on the empty console (decided 2026-11-30, review: «A · Così», after «Quando premo il pulsante di
// spegnimento non accade niente. Non so cosa dovrebbe accadere, però qualcosa»): the windows shut, then what is on the
// glass, the title still on it, goes out as on an old screen, closing in from above and below to a bright line, the line
// to a point; the glass is left with its grid, off; the words of the panel go out with it and the LEDs turn off («rimane una riga sottile
// al centro e rimane un fantasma dei pulsanti» corrected). Touched again, the console lights up as when the page opens.
let consoleOff = false;
let switching = false;
// The dark of the switched-off glass, over the screen and over the panel: a layer each, so that it can come in while the
// line closes and go when the console lights up again («lo schermo si scurisce di botto, non sembra connesso alla linea
// che si restringe. idem all'accensione si illumina di botto»)
function paintOff() {
  const scr = root.querySelector('.cs-screen');
  const pane = root.querySelector('.cs-panel-screen');
  let off = scr?.querySelector(':scope > .cs-off');
  if (scr && !off) {
    off = Object.assign(document.createElement('div'), { className: 'cs-off' });
    off.setAttribute('aria-hidden', 'true');
    off.innerHTML = '<i class="cs-off-glass"></i><i class="cs-off-line"></i>';
    scr.append(off);
  }
  let dim = pane?.querySelector(':scope > .cs-panel-off');
  if (pane && !dim) {
    dim = Object.assign(document.createElement('i'), { className: 'cs-panel-off' });
    dim.setAttribute('aria-hidden', 'true');
    pane.append(dim);
  }
  return { off, darks: [off?.querySelector('.cs-off-glass'), dim].filter(Boolean) };
}
const DARK_MS = 550; // the dark comes in as long as the line takes to close and go out
// Switched on again, the console is always at its start, the empty console (2026-11-30: «durante un caso se faccio power
// off dovrebbe fare power off e quando riaccendo sono nella schermata iniziale. idem se faccio poweroff in altre
// schermate, si deve riaccendere nella home»): a case being played, or closing, or the file of one just closed, is left
// when the console goes off; on the empty console a case left open stays as it was, to take up again
// A case being played is kept, as when the page is closed: on the empty console with CONTINUE, its oxygen running
// (2026-11-30: «power off forse dovrebbe tenere il caso finché non scade?», then «piuttosto mostra conferma, tipo guarda
// sei nel mezzo di un caso aperto, sei sicuro di voler spegnere?»); a case closing, or the file of one closed, is left
function expireHeld() {
  state.ending = 'timeout';
  save();
  const keepFont = state.font;
  state = newState();
  state.font = keepFont;
  theCase = null;
  save();
  if (!consoleOff) again();
}
function toStart() {
  if (state.phase === 'home') return;
  if (state.phase === 'play') {
    state.resume = 'play';
    state.phase = 'home';
    state.quitOpen = false;
    state.profile = null;
    seen.clear(); arrivals.clear();
    speech = null;
    save();
    return;
  }
  const keepFont = state.font;
  state = newState();
  state.font = keepFont;
  theCase = null;
  seen.clear(); arrivals.clear();
  speech = null;
}
async function togglePower() {
  if (switching || closing) return;
  if (consoleOff) {
    consoleOff = false;
    document.body.classList.remove('console-off');
    seen.clear(); arrivals.clear(); lastMenu = null; // (everything comes again, as at the page's opening)
    render();
    // the dark goes as the panel's glass flashes on and the windows open
    if (!still()) {
      const { off, darks } = paintOff();
      off?.classList.add('is-waking');
      darks.forEach((d) => d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: OPEN_MS, easing: 'ease-out', fill: 'forwards' }).finished.then(() => d.remove(), () => d.remove()));
      setTimeout(() => off?.remove(), OPEN_MS);
    }
    return;
  }
  switching = true;
  hush(true);
  [nextTimer, endTimer, endKeyTimer, notesTimer].forEach(clearTimeout);
  // the power lamp goes out at once, as it comes on at once (2026-11-30: «sul led quando si accende, si accende veloce,
  // mentre quando si spegne, c'è un fade lungo, io farei accensione rapida del led»)
  root.querySelector('.cs-led2.led-pwr')?.classList.remove('is-on');
  if (!still()) {
    const wins = liveWins().map(([, w]) => w);
    // (the readout in the panel shuts first, as when the case is closed)
    const read = root.querySelector('.cs-panel .cs-read');
    await Promise.all([read ? shutReadout(read) : null, ...wins.map((w, i) => new Promise((r) => setTimeout(r, (i + (read ? 1 : 0)) * OUT_GAP)).then(() => shutWindow(w)))]);
    const { off, darks } = paintOff();
    if (off) {
      off.classList.add('is-going');
      // the dark comes in over the screen and the panel for as long as the line closes and goes out
      darks.forEach((d) => d.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DARK_MS, easing: 'ease-in', fill: 'forwards' }));
      // what is on the glass closes in from above and below to the middle («i due schermi sono uguali quindi se il
      // pannello sotto è con griglia ma spento, anche sopra deve avere griglia ma spento»)
      const content = root.querySelector('.cs-screen > .cs-scroll');
      if (content) await content.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(50% 0 50% 0)' }], { duration: 170, easing: 'ease-in', fill: 'forwards' }).finished;
      const line = off.querySelector('.cs-off-line');
      line.style.opacity = '1';
      root.querySelectorAll('.cs-pi').forEach((w) => w.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }));
      // (from the look they have, the glow of the key under the mouse included, not from none)
      root.querySelectorAll('.cs-led, .cs-power svg').forEach((d) => d.animate([{ stroke: 'var(--cyan)', filter: 'grayscale(1) brightness(0.35)' }], { duration: 160, fill: 'forwards' }));
      await line.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0.004)' }], { duration: 160, easing: 'ease-in', fill: 'forwards' }).finished;
      await line.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }).finished;
    }
  }
  toStart();
  consoleOff = true;
  switching = false;
  hush(false);
  document.body.classList.add('console-off');
  render();
}

// A question being built: the map and the 10-minute keys under Mission Control's line do not appear and go at once
// (2026-11-30: «la mappa appare e scompare di botto» · «gli orari appaiono e scompaiono di botto»). They come as they
// come elsewhere: the map as a hologram (decided 2026-11-25), the keys lighting up, all together (2026-11-30: «per gli
// orari non farei comparire ciascuno sequenziale ma tutto insieme»); and both go out the same way, with the flicker of a
// key lighting up, backwards (the map no longer sinking into its base: «non mi piace come la mappa nel terminale si
// chiude, si appiattisce verso il basso»; its building played backwards did not show: its parts come in steps).
const DRAFT_MAP = '.win-term .tl-draft .holo', DRAFT_KEYS = '.win-term .tw-keys';
const KEYS_OUT = [{ opacity: 1, filter: 'none' }, { opacity: 1, filter: 'brightness(1.7)', offset: 0.22 }, { opacity: 0.35, filter: 'none', offset: 0.44 }, { opacity: 1, filter: 'brightness(2.4)', offset: 0.66 }, { opacity: 0, filter: 'none', offset: 0.88 }, { opacity: 0 }];
function draftSwap(change) {
  if (swapping) return;
  const had = { map: root.querySelector(DRAFT_MAP), keys: root.querySelector(DRAFT_KEYS) };
  change();
  const next = document.createElement('template');
  next.innerHTML = screen(view());
  const will = { map: Boolean(next.content.querySelector(DRAFT_MAP)), keys: Boolean(next.content.querySelector(DRAFT_KEYS)) };
  const draw = () => {
    again();
    if (still()) return;
    const map = !had.map && will.map && root.querySelector(DRAFT_MAP);
    if (map) { map.classList.remove('holo-in'); void map.offsetWidth; map.classList.add('holo-in'); }
    const keys = !had.keys && will.keys && root.querySelector(DRAFT_KEYS);
    if (keys) keys.querySelectorAll('.chip').forEach((c) => c.classList.add('btn-in'));
  };
  const outs = [];
  if (!still()) {
    if (had.map && !will.map) outs.push(had.map.animate(KEYS_OUT, { duration: 240, easing: 'steps(1, end)', fill: 'forwards' }).finished);
    if (had.keys && !will.keys) had.keys.querySelectorAll('.chip').forEach((c) => outs.push(c.animate(KEYS_OUT, { duration: 240, easing: 'steps(1, end)', fill: 'forwards' }).finished));
  }
  if (!outs.length) { draw(); return; }
  swapping = true;
  Promise.all(outs).catch(() => {}).then(() => { swapping = false; draw(); });
}

// A window over the screen (the code to confirm, a member's profile, the power button's question) opens as the other
// windows do, from its line, and is written; it shuts to its line before it goes, and the dark under it comes and goes
// with it (2026-11-30: «popup di conferma di invio del codice appare di scatto, non ha effetti di transizione»; until
// then they were there at once, as asked-for windows)
let modalShown = false;
let modalClosing = false;
function openModal() {
  const m = root.querySelector('.screen-live .modal, .modal');
  const was = modalShown;
  modalShown = Boolean(m);
  if (!m || was || still()) return;
  m.animate([{ opacity: 0 }, { opacity: 1 }], { duration: OPEN_MS, easing: 'ease-out' });
  const w = m.querySelector('.modal-inner > .win');
  if (w) { w.classList.add('win-arrive'); typeWindow(w); }
}
function closeModal(then) {
  const m = root.querySelector('.modal');
  if (modalClosing) return;
  if (!m || still()) { then(); return; }
  modalClosing = true;
  const w = m.querySelector('.modal-inner > .win');
  (w ? shutWindow(w) : Promise.resolve())
    .then(() => m.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: 'forwards' }).finished)
    .catch(() => {})
    .then(() => { modalClosing = false; then(); });
}

// ---------- the panel of the bar ----------

// The menu panel lights up when the page opens, its glass with the flash of a window opening and its words all together;
// when its menu changes (a case is accepted, a case closes) the new words light up together, without the flash
// (decided 2026-11-30: «il flash che ha lo schermo [...] ce lo vedo al caricamento della pagina, come di accensione [...]
// quando cambiano i pulsanti invece non lo metterei» · «B · Tutte insieme»)
let lastMenu = null;
// The readout of the questions and the oxygen in the panel (a laptop) comes as the panel's words do, fading in, and its
// bars fill from left to right as the bars do; it goes fading out (2026-12-01: «la barra dell'ossigeno scompare e compare
// all'improvviso»)
function lightReadout(quiet, gone) {
  const panel = root.querySelector('.cs-panel');
  const read = panel?.querySelector('.cs-read');
  if (!panel || consoleOff || still()) return;
  // (as a window comes: it opens from its line of light, then what is in it is written and its bars fill from left to
  // right; «non compare come le voci del menu o le finestre»)
  if (read && !gone && !quiet) {
    // (its cells are its frame, seen while it opens; only what is in them waits to be written, as in a window)
    const opening = read.animate(WIN_IN, { duration: OPEN_MS, fill: 'backwards' });
    typeNodes([...read.querySelectorAll('.cs-rcell > *')], { after: [opening.finished.catch(() => {})] });
  }
  if (gone && !read) {
    const pb = panel.getBoundingClientRect();
    const { copy, box, cells } = gone;
    // (each cell keeps its width: out of the panel they stretched to the right while they went; 2026-12-01, «spariva in
    // modo strano perché si allungava verso destra mentre faceva fade out»)
    copy.querySelectorAll('.cs-rcell, [data-meter]').forEach((c, i) => { c.style.flex = 'none'; c.style.width = `${cells[i]}px`; c.style.minWidth = '0'; c.style.maxWidth = 'none'; });
    Object.assign(copy.style, { position: 'absolute', left: `${box.left - pb.left}px`, top: `${box.top - pb.top}px`, width: `${box.width}px`, height: `${box.height}px`, margin: '0', pointerEvents: 'none' });
    copy.setAttribute('aria-hidden', 'true');
    copy.querySelectorAll('[data-timer], [data-meter]').forEach((n) => { n.removeAttribute('data-timer'); n.removeAttribute('data-meter'); });
    panel.append(copy);
    shutReadout(copy).then(() => copy.remove());
  }
}
// the window opening from its line (css/style.css, win-in-a), and its shutting: what is in it goes at once, the cells
// close to their line
// (the easing on each step, as CSS keyframes have it: on the whole opening it was at full height in 50 ms instead of 170,
// and could not be seen; 2026-12-01, «LA BARRA D'OSSIGENO non sta ancora comparendo come una finestra»)
const WIN_EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
const WIN_IN = [{ clipPath: 'inset(50% 0 50% 0)', filter: 'brightness(3.5) saturate(0.3)', easing: WIN_EASE }, { clipPath: 'inset(0 0 0 0)', filter: 'brightness(1.8)', offset: 0.45, easing: WIN_EASE }, { clipPath: 'inset(0 0 0 0)', filter: 'none' }];
function shutReadout(read) {
  stopTyping(read);
  if (still()) { read.style.visibility = 'hidden'; return Promise.resolve(); }
  read.querySelectorAll('.cs-rcell > *').forEach((n) => { n.style.visibility = 'hidden'; });
  return read.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(50% 0 50% 0)' }], { duration: 160, easing: 'cubic-bezier(0.55, 0, 0.9, 0.4)', fill: 'forwards' }).finished
    .then(() => { read.style.visibility = 'hidden'; }, () => { read.style.visibility = 'hidden'; });
}
// A menu that changes (a case is accepted, a case closes) no longer flickers in: the words that were there fade out, then
// the new ones fade in (2026-11-30: «quando si accetta un caso, i pulsanti nella barra secondaria, transizionano
// glitchando, io vorrei che scompaiano e poi ricompaiano»). gone: the words that were lit, with their places.
const WORDS_OUT = 220, WORDS_GAP = 120, WORDS_IN = 260;
let wordsIn = null; // { start, menu }: when the new words began to come in, so that drawing the page again goes on with it
function lightPanel(quiet, gone = []) {
  const panel = root.querySelector('.cs-panel');
  const menu = panel?.dataset.menu || null;
  // (switched off, nothing on the panel lights up: its menu changes in the dark, unseen)
  if (consoleOff) { lastMenu = menu; wordsIn = null; return; }
  if (panel && menu !== lastMenu && !still()) {
    const first = lastMenu === null;
    if (first) {
      panel.querySelector('.cs-panel-in')?.classList.add('win-arrive');
      panel.querySelectorAll('.cs-pi').forEach((p) => { p.style.animationDelay = '380ms'; p.classList.add('btn-in'); });
    } else if (!quiet) {
      const pb = panel.getBoundingClientRect();
      gone.forEach(({ copy, box }) => {
        Object.assign(copy.style, { position: 'absolute', left: `${box.left - pb.left}px`, top: `${box.top - pb.top}px`, width: `${box.width}px`, height: `${box.height}px`, margin: '0', pointerEvents: 'none', animation: 'none' });
        copy.removeAttribute('data-act');
        copy.setAttribute('aria-hidden', 'true');
        panel.append(copy);
        copy.animate([{ opacity: 1 }, { opacity: 0 }], { duration: WORDS_OUT, fill: 'forwards' }).finished.then(() => copy.remove(), () => copy.remove());
      });
      wordsIn = { start: document.timeline.currentTime + (gone.length ? WORDS_OUT + WORDS_GAP : 0), menu };
    }
  }
  // (the new words coming in, the page drawn again meanwhile: they go on from where they were)
  if (wordsIn && (wordsIn.menu !== menu || document.timeline.currentTime > wordsIn.start + WORDS_IN)) wordsIn = null;
  if (panel && wordsIn) panel.querySelectorAll('.cs-pi:not([aria-hidden])').forEach((p) => {
    const a = p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: WORDS_IN, easing: 'ease-out', fill: 'backwards' });
    a.startTime = wordsIn.start;
  });
  lastMenu = menu;
}

// ---------- windows that move ----------

// A window that changes place slides there instead of jumping (2026-11-25: «La finestra di Nova dal centro scatta
// in cima, serve una transizione per le finestre se si spostano»): its place is read before the page is drawn again
// and after, and it is carried from one to the other. Its height changes at once.
const MOVE_MS = 360;
const MOVE_EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
const liveWins = () => [...root.querySelectorAll('.screen-live .win')].map((w) => [w.closest('.modal') ? null : winKey(w), w]).filter(([k]) => k);
const places = () => new Map(liveWins().map(([k, w]) => [k, w.getBoundingClientRect()]));
function glide(before) {
  if (still() || !before.size) return;
  for (const [k, w] of liveWins()) {
    const a = before.get(k);
    if (!a || w.classList.contains('win-arrive')) continue;
    const b = w.getBoundingClientRect();
    const dx = a.left + a.width / 2 - (b.left + b.width / 2);
    const dy = a.top - b.top;
    const dw = a.width - b.width;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(dw) < 1) continue;
    // a window that also changes width (NOVA's, from her request to her column) is let out of its column by as much
    // on each side, and brought back in: a real width, so her lines never look stretched
    const side = Math.abs(dw) < 1 ? {} : { marginLeft: `${-dw / 2}px`, marginRight: `${-dw / 2}px` };
    const rest = Math.abs(dw) < 1 ? {} : { marginLeft: '0px', marginRight: '0px' };
    const body = w.querySelector(':scope > .win-body');
    const atEnd = body && body.scrollHeight - body.clientHeight - body.scrollTop < 4;
    const move = w.animate([{ transform: `translate(${dx}px, ${dy}px)`, ...side }, { transform: 'none', ...rest }], { duration: MOVE_MS, easing: MOVE_EASE });
    // (wider, her lines break in fewer rows and the conversation loses its place: it is put back at its last line)
    if (side.marginLeft && atEnd) move.finished.then(() => { body.scrollTop = body.scrollHeight; }, () => {});
  }
}

// ---------- the station model under the pointer ----------

// Under the mouse the model lies flat, seen from above, and what the pointer is on lights up; when the pointer leaves
// it goes back to swaying (CSS: .is-flat; 2026-11-25: «mouse hover, la mappa si raddrizza, effetto hover tipo si
// illuminano la zona o i corridoi che hovero, poi appena mouse leave torna a ruotare»). The page is drawn again at
// every tap, so which model is flat is kept here and given to the new one before it is first painted.
let flatHolo = null; // 'map' (the one in its window) or 'pick' (the one NOVA shows for a question)
const holoKey = (h) => (h.closest('.win-map') ? 'map' : 'pick');
function layFlat() {
  root.querySelectorAll('.holo').forEach((h) => {
    h.classList.toggle('is-flat', h.classList.contains('is-laid') || holoKey(h) === flatHolo); // (is-laid: always flat, ui.js)
    holdModel(h); // (the model a finger is turning keeps its position when the screen is drawn again)
  });
}
root.addEventListener('pointerover', (e) => {
  // (after a finger, the browser may report a mouse over whatever is drawn again under its last place: only a mouse
  // that really moves takes the model back)
  if (e.pointerType !== 'mouse' || SIM || fingerDown) return;
  const h = e.target.closest?.('.holo');
  const key = h ? holoKey(h) : null;
  if (key !== flatHolo) { flatHolo = key; layFlat(); }
});
// (only the mouse: a finger also "leaves" the page each time it is lifted)
root.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !SIM && flatHolo) { flatHolo = null; layFlat(); } });

// ---------- the station model under a finger (board "maptouch") ----------

// 2026-11-27, on a phone the places of the new plan are small targets: «sul telefono, non possiamo che quando focus
// sulla mappa la appiattisce? o lo rendiamo interattivo quindi se swipo con dito si gira la mappa come voglio, non ha
// senso andare sotto alla mappa né dietro, quindi con lo swipe il movimento è limitato a quello che già farebbe. poi
// quando dopo qualche secondo che non si tocca la mappa, torna a girare come suo consueto»
// Chosen 2026-11-27, the first tap: the first tap on the swaying model lays it flat and selects nothing, the next taps
// select, and REST_MS after the last touch on it the model goes back to swaying («teniamo quella con tocco dai»; just
// before, the swipe: «i think interactive is better, and you can move with the finger, but movement is limited to how
// the map usually swings»). Kept for the record of the board:
//   ?touch=swipe  a finger dragged on the model turns it: up and down between flat and its usual tilt, sideways within
//                 its sway; a tap still selects; at rest it goes on swaying from where it was left
//   ?touch=off    the model as it was before: a finger only taps
//   ?sim=1        the mouse acts as a finger (the board plays them in a frame on a laptop)
const TOUCH = params.get('touch') === 'off' ? null : params.get('touch') === 'swipe' ? 'swipe' : 'flat';
const SIM = params.get('sim') === '1';
if (TOUCH) document.body.classList.add(`touch-${TOUCH}`);
const REST_MS = 4000;
const TILT = 50, SWAY = 5; // the model's usual tilt and the reach of its sway (CSS: .holo-4, holo-sway-p)
const isFinger = (e) => e.pointerType === 'touch' || e.pointerType === 'pen' || (SIM && e.pointerType === 'mouse');
let restTimer = 0;
const restLater = (fn) => { clearTimeout(restTimer); restTimer = setTimeout(fn, REST_MS); };
let fingerDown = false; // the click that follows comes from a finger
let swallow = false; // the click that ends a swipe selects nothing
let held = null; // { key, tilt, sway }: the model a finger has turned, until it rests
let drag = null;

function holdModel(h) {
  const on = Boolean(held && holoKey(h) === held.key);
  h.classList.toggle('is-held', on);
  if (!on) return;
  h.style.setProperty('--held-tilt', `${held.tilt}deg`);
  h.style.setProperty('--held-sway', `${held.sway}deg`);
  h.style.setProperty('--held-hs', String(1 - 0.14 * (1 - held.tilt / TILT))); // as small as the flat model when flat
  h.style.setProperty('--held-hh', `${(26 * held.tilt) / TILT}px`); // the walls go down as it lies flat
  h.style.setProperty('--held-beam', String(held.tilt / TILT));
}
// The sway is ease-in-out from -SWAY to +SWAY in 5 s and back: the moment of the 10 s cycle where it is at `deg`,
// on the way up, so that a model let go goes on swaying from where the finger left it.
function swayPhaseMs(deg) {
  const bez = (a, b, s) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3;
  const ease = (x) => { let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (bez(0.42, 0.58, m) < x) lo = m; else hi = m; } return bez(0, 1, lo); };
  const want = (deg + SWAY) / (2 * SWAY);
  let lo = 0, hi = 1;
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (ease(m) < want) lo = m; else hi = m; }
  return lo * 5000;
}
let swayShift = 0; // added to the page's clock for the sway (render(): --holo-t)
function letGo() {
  if (!held) return;
  swayShift = swayPhaseMs(held.sway) - (performance.now() % 10000);
  held = null;
  root.style.setProperty('--holo-t', `${-Math.round((((performance.now() + swayShift) % 10000) + 10000) % 10000)}ms`);
  layFlat();
}

root.addEventListener('pointerdown', (e) => {
  fingerDown = isFinger(e);
  const h = e.target.closest?.('.holo');
  if (!TOUCH || !fingerDown || !h) return;
  if (TOUCH === 'flat') { if (flatHolo === holoKey(h)) restLater(() => { flatHolo = null; layFlat(); }); return; }
  const stage = h.querySelector('.holo-stage');
  const cs = getComputedStyle(stage);
  const from = held && held.key === holoKey(h) ? held : { tilt: parseFloat(cs.getPropertyValue('--tilt')) || TILT, sway: parseFloat(cs.getPropertyValue('--sway')) || 0 };
  drag = { key: holoKey(h), x: e.clientX, y: e.clientY, tilt: from.tilt, sway: from.sway, moved: false, id: e.pointerId };
  clearTimeout(restTimer);
}, true);
root.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse' && !SIM && (e.movementX || e.movementY)) fingerDown = false;
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.moved && Math.hypot(dx, dy) < 8) return; // a tap, not a swipe
  drag.moved = true;
  // down pulls the far edge towards you, as on a sheet lying on a table: 120 px from tilted to flat; 150 px sideways
  // cover the whole sway
  held = {
    key: drag.key,
    tilt: Math.min(TILT, Math.max(0, drag.tilt - (dy * TILT) / 120)),
    sway: Math.min(SWAY, Math.max(-SWAY, drag.sway + (dx * 2 * SWAY) / 150)),
  };
  root.querySelectorAll('.holo').forEach(holdModel);
}, true);
const endDrag = (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  swallow = drag.moved;
  drag = null;
  restLater(letGo);
};
root.addEventListener('pointerup', endDrag, true);
root.addEventListener('pointercancel', endDrag, true);
root.addEventListener('click', (e) => {
  if (!TOUCH || !fingerDown) return;
  const h = e.target.closest?.('.holo');
  if (TOUCH === 'swipe') {
    if (swallow) { swallow = false; e.stopImmediatePropagation(); e.preventDefault(); }
    return;
  }
  if (!h) return;
  if (!h.classList.contains('is-flat')) { e.stopImmediatePropagation(); e.preventDefault(); flatHolo = holoKey(h); layFlat(); }
  restLater(() => { flatHolo = null; layFlat(); });
}, true);

// ---------- NOVA writes ----------

// After the transmission is accepted NOVA writes her briefing one line at a time, and each thing comes onto the
// console when she names it (state.stage: the line she is on, BRIEFING_DONE when she has finished). Her clock is the page's, not
// the screen's: she goes on writing while the player looks at another channel on a phone. Only SKIP BRIEFING shows the
// rest at once (until 2026-11-30 a tap on her conversation did too).
// Her pace. 'now' is the game: with the pauses, the briefing takes about ten seconds. The others are proposals, played
// with ?pace= in the frames of the board "pace" (2026-11-25: «siccome nova scrive tanto testo tutto in un colpo, come
// scadenziamo e diamo tempo ai giocatori di seguire la console, anche in modo più realistico?»):
//   cps   letters per second
//   lead  before each line her prompt stands alone with the cursor, as long as the link takes to receive it (ms)
//   beat  the pause between two lines (ms)
//   wait  she goes on only when what she has brought has finished coming onto the console
//   read  time to read a line once it is written (ms per letter)
//   ack   she waits for Mission Control to answer COPY after each line
const PACES = {
  now: { cps: 90, lead: 0, beat: 350 },
  a: { cps: 45, lead: 0, beat: 700, wait: true },
  b: { cps: 60, lead: 900, beat: 300, wait: true, read: 14 },
  c: { cps: 45, lead: 0, beat: 300, wait: true, ack: true },
};
// Decided 2026-11-28: b («B · A trasmissioni: l'attesa prima, il tempo di leggere dopo, io più o meno riesco a leggere
// mentre scrive»). 'now' is how it was until then.
const PACE = PACES[params.get('pace')] || PACES.b;
const NOVA_CPS = PACE.cps;
const BEAT = PACE.beat;
let speech = null;     // { key, t0 }: what she is writing now and when she started
let offT0 = null;      // when she started her line about Life Support's offline sensors
let nextTimer = 0;
const lineMs = (stage) => {
  if (stage === 0) return 150; // her first line is the request, already written: a beat, then she goes on
  const attached = BRIEFING_PARTS[stage].id === 'reports' ? 4 * 20 : 0; // the reports she attaches are typed too
  return PACE.lead + ((4 + BRIEFING_PARTS[stage].text.length + attached) / NOVA_CPS) * 1000; // 4: her name before the line
};

function speak(quiet) {
  clearTimeout(nextTimer);
  if (state.phase !== 'play') { speech = null; return; }
  const now = performance.now();
  const term = root.querySelector('.win-term .term');
  const rows = term ? [...term.querySelectorAll(':scope > .tl')] : [];
  const stage = state.stage;
  if (stage < BRIEFING_DONE) {
    const key = `${state.code}:b${stage}`;
    if (!speech || speech.key !== key) speech = { key, t0: now };
    const into = now - speech.t0;
    if (state.hold) return; // her line is written and she waits for COPY
    const go = () => {
      if (state.phase !== 'play' || state.stage !== stage) return;
      // (she waits for the windows she has named to arrive, not for Mission Control's notes: written at a person's pace,
      // they would hold her back at each line)
      const busy = PACE.wait ? Math.max(0, ...[...arrivals.entries()].filter(([k]) => !k.startsWith('note-')).map(([, a]) => a.t0 + a.ms - performance.now())) : 0;
      if (busy > 0) { nextTimer = setTimeout(go, busy + BEAT); return; }
      // (the request and the oxygen line are not answered: the first is, with ACCEPT, and after the last the clock runs)
      if (PACE.ack && stage > 0 && stage < OXYGEN_STAGE) state.hold = true; else state.stage = stage + 1;
      render.keepScroll = true;
      render();
    };
    const read = stage > 0 && PACE.read ? BRIEFING_PARTS[stage].text.length * PACE.read : 0;
    nextTimer = setTimeout(go, Math.max(0, lineMs(stage) + read + BEAT - into));
    const row = stage > 0 && rows.findLast((r) => r.matches('.tl-nova')); // (under it stands Mission Control's line, with SKIP BRIEFING)
    if (row && PACE.lead) {
      row.classList.toggle('tl-lead', into < PACE.lead);
      if (into < PACE.lead) setTimeout(() => row.classList.remove('tl-lead'), PACE.lead - into);
      typeNodes([row.querySelector('.tl-txt'), row.querySelector('.tl-wide')], { cps: NOVA_CPS, max: 0, cursor: true, offset: into - PACE.lead, ...growing() });
    } else if (row) typeNodes([row], { cps: NOVA_CPS, max: 0, cursor: true, offset: into, ...growing() });
    return;
  }
  // she has finished: her last line and Mission Control's prompt are written once; after a question, her answer is
  // (when CODE is tapped she says how the code is made; back from it with CANCEL, what was there is not written again)
  const base = `${state.code}:q${state.log.length}`;
  const key = `${base}:c${state.codeStep ? 1 : 0}`;
  // (after a question NOVA waits a moment before answering, so that the question can be read: 2026-11-30, «nova risponde
  // troppo velocemente non faccio in tempo a vedere che ha scritto, cioè dopo che ho fatto la domanda serve un breve delay»)
  const asked = state.log.length > 0 && speech?.key?.startsWith(`${state.code}:q${state.log.length - 1}:`);
  if (!speech || speech.key !== key) speech = { key, t0: quiet || (!state.codeStep && speech?.key === `${base}:c1`) ? -Infinity : asked ? now + replyWait() : now };
  // her line about Life Support's offline sensors is written as she writes, once
  if (state.offTap) {
    offT0 ??= now + replyWait();
    const off = term?.querySelector(':scope > .tl-off .tl-txt');
    if (off) typeNodes([off], { cps: NOVA_CPS, max: 0, cursor: true, offset: now - offT0, ...growing() });
  } else offT0 = null;
  if (!rows.length || (state.askStep || 0) !== 0) { speech.t0 = -Infinity; return; }
  const lastQ = rows.findLastIndex((r) => r.matches('.tl-mc:not(.tl-draft)'));
  const mine = lastQ >= 0 ? rows.slice(lastQ + 1) : rows.slice(-2);
  // (the line the code is typed on is Mission Control's: it is there at once, with the focus, and is not typed in)
  // (CODE: what is typed is the new line of the code, its rule, not her last line again; 2026-11-30: «quando premo code,
  // mi riscrive l'ultimo messaggio di nova anziché mettere l'effetto di scrittura a quello che sto per scrivere»)
  if (state.codeStep) { const rule = term?.querySelector('.code-rule'); if (rule) typeNodes([rule], { cps: NOVA_CPS * 2, max: 0, offset: now - speech.t0 }); return; }
  // (after SKIP BRIEFING: the rest of the briefing, fast, until the conversation goes on)
  if (fast && (fast.key ??= speech.key) !== speech.key) fast = null;
  if (fast) { typeNodes(rows.slice(fast.from), { cps: NOVA_CPS * SKIP_CPS, max: SKIP_MS, cursor: true, offset: now - speech.t0, ...growing() }); return; }
  typeNodes(mine, { cps: NOVA_CPS, max: 0, cursor: true, offset: now - speech.t0, pause: readPause, ...growing() });
}

// ---------- NOVA closes the case ----------

// She answers the code in her conversation, or says that the oxygen is over, at her pace. A wrong code comes in two
// beats (update 3): the code carried out, a pause, then the warning, in the red emergency state. When her last line
// has been read the windows go out one after the other, last come first out, each closing into its line of light
// (winfx.js), and the file of the case comes alone.
// between the two beats of a code sent, after «Restarting the oxygen recycler…» (1500 ms for a wrong code only until
// 2026-11-30: «serve un po' di attesa dopo, un po' di suspence»)
const END_PAUSE = 2500;
const OUT_GAP = 70;      // between one window going out and the next
// NOVA's next call comes a moment after the file of the closed case has been written, whether or not the incident report
// is opened (2026-11-30: «il nuovo nova che scrive, lo facciamo poco dopo che è comparso la scheda mission successful,
// anziché aprirsi dopo aver aperto l'incident report»; until then it came when the report was opened, or after a minute)
const CALL_AFTER = 3000;
let endSpeech = null;    // { key, t0 }: the beat she is writing and when she started
let endTimer = 0;
let endKeyTimer = 0;
let toastTimer = 0;
let closing = false;
function speakEnd() {
  clearTimeout(endTimer);
  clearTimeout(endKeyTimer);
  if (state.phase !== 'ending') { endSpeech = null; return; }
  if (closing) return;
  const rows = [...root.querySelectorAll('.win-term .term > .tl-reply')];
  const key = `${state.code}:e${state.endBeat}`;
  // (her first lines after a code sent come after her wait, as her other replies do)
  if (!endSpeech || endSpeech.key !== key) endSpeech = { key, t0: performance.now() + (state.sentCode && state.endBeat !== 2 || (state.sentCode && !twoBeats()) ? replyWait() : 0) };
  const into = performance.now() - endSpeech.t0;
  const second = twoBeats() && state.endBeat === 2;
  const mine = second ? rows.slice(endingBeats(state.ending, state.sentCode)[0].length) : rows;
  const { ms } = typeNodes(mine, { cps: NOVA_CPS, max: 0, cursor: true, offset: into, pause: readPause, ...growing() });
  // (CLOSE CASE comes when she has written her last line, lighting up as the buttons do)
  const keyRow = root.querySelector('.win-term .term > .tl-keys');
  // (until then it takes no room: the conversation gets longer only with what she writes)
  if (keyRow && ms - into > 0) {
    keyRow.style.display = 'none';
    endKeyTimer = setTimeout(() => {
      keyRow.style.display = '';
      keyRow.querySelectorAll('.btn').forEach((b) => b.classList.add('btn-in'));
      const body = root.querySelector('.win-term .win-body');
      if (body) body.scrollTop = body.scrollHeight;
    }, ms - into);
  }
  const first = beatOne();
  // (after her last line the console waits for CLOSE CASE, in the place of QUESTION and CODE: decided 2026-11-30, «A ·
  // CLOSE CASE», after «altrimenti non faccio in tempo a leggere»; it used to close by itself 2.2 s later)
  if (!first) return;
  endTimer = setTimeout(() => {
    if (state.phase !== 'ending') return;
    state.endBeat = 2; again();
  }, Math.max(0, ms + END_PAUSE - into));
}
function closeConsole() {
  if (state.phase !== 'ending' || closing) return;
  closing = true;
  const q = (s) => [...root.querySelectorAll(`.screen-live ${s}`)];
  const term = q('.win-term')[0];
  // the order they came in, backwards: the oxygen, the questions, the map, the reports from the last, their title
  const out = [...root.querySelectorAll('.cs-panel .cs-read'), ...q('.win-oxygen'), ...q('.win-questions'), ...q('.live-left > .win'), ...q('.live-right .win').reverse(), ...q('.live-right .hint'), ...q('.live-right .rw-title')]
    .filter((w) => w !== term && !w.closest('.modal'));
  // each window shuts sharp: what is in it goes at once, its empty frame gets lower to its line (decided 2026-11-30,
  // review: «A · Così», after «io voglio una chiusura netta, non glitch» and «spero che tu non stia solo schiacciando le
  // finestre»); what is not a window (the title and the hint of the reports) simply goes
  const shut = (w) => (w.matches('.win') ? shutWindow(w) : w.matches('.cs-read') ? shutReadout(w) : Promise.resolve(void (w.style.visibility = 'hidden')));
  out.forEach((w, i) => setTimeout(() => shut(w), i * OUT_GAP));
  setTimeout(() => (term ? shut(term) : Promise.resolve()).then(() => {
    root.querySelectorAll('.cs-pi').forEach((p) => { p.style.visibility = 'hidden'; }); // (the words of the case go at once)
    closing = false;
    if (state.phase !== 'ending') return;
    state.phase = 'closed';
    state.closedAt = Date.now();
    state.profile = null;
    seen.clear(); arrivals.clear(); // the file comes as a window does, and after it NOVA's next call
    render();
  }), out.length * OUT_GAP + 200);
}

function tick() {
  if (state.phase === 'play') {
    const ms = remaining();
    if (ms <= 0) {
      pauseTimer();
      endGame('timeout');
      return;
    }
    // (not while the clock and its bar are being typed in: they hold their place until the typing reaches them)
    const el = root.querySelector('[data-timer]');
    if (el && !el.closest('.fx-root')) el.textContent = fmtClock(ms);
    const bar = root.querySelector('[data-meter]');
    if (bar && !bar.closest('.fx-root')) {
      const cells = bar.querySelectorAll('i');
      const on = Math.ceil((ms / OXYGEN_MS) * cells.length);
      cells.forEach((m, i) => m.classList.toggle('on', i < on));
    }
    if ((ms <= 60000) !== lastCritical) { render.keepScroll = true; render(); }
  }
  // the next call, a moment after the file
  if (state.phase === 'closed' && !state.callNext && Date.now() - (state.closedAt || 0) > CALL_AFTER) { state.callNext = true; again(); }
  // a case left open whose oxygen runs out closes as the time up, into the archive (2026-11-30: «tenere il caso finché non
  // scade»)
  if (state.phase === 'home' && state.resume === 'play' && remaining() <= 0) { expireHeld(); return; }
  if (state.phase === 'home' && state.resume === 'play') {
    // the request shows the oxygen of the case left open: it keeps running
    const el = root.querySelector('[data-timer]');
    if (el && !el.closest('.fx-root')) el.textContent = fmtClock(remaining());
  }
  if (DEV) updateDevClock();
}
setInterval(tick, 250);

// ---------- actions ----------

const freshDraft = () => ({ kind: 'hatch', what: null, a: null, b: null }); // no place and no time chosen: the app never points anywhere

function newGame(code) {
  const keepFont = state.font;
  const calling = state.nextCode;
  state = newState();
  state.font = keepFont;
  state.code = code || calling || nextCode(recentCodes());
  pickedUp = null;
  state.startedAt = Date.now(); // (the date and time of the game in the export)
  theCase = generateCase(state.code);
  // (the oxygen does not run yet: it starts with the line in which NOVA says it does, see startClock)
  state.phase = 'play';
  state.tab = 'ask';
  state.stage = 0;
  state.askStep = 0;
  state.openReports = [];
  state.draft = freshDraft();
  seen.clear(); arrivals.clear(); noteNamed.clear(); seen.add('nova'); // her window is already there
  speech = null;
  render();
}

// the empty console, with NOVA's next request waiting
function goHome() {
  const keepFont = state.font;
  state = newState();
  state.font = keepFont;
  theCase = null;
  seen.clear(); arrivals.clear();
  speech = null;
  render();
}

function endGame(kind) {
  pauseTimer();
  state.ending = kind;
  state.phase = 'ending';
  state.stage = BRIEFING_DONE;
  state.confirming = false;
  state.codeFlag = null;
  state.quitOpen = false;
  state.askStep = 0;
  state.codeStep = kind === 'timeout' ? 0 : 3; // (3: the code is in the conversation, sent; when the time is up none was)
  if (!wideQuery.matches) state.tab = 'ask';   // on a phone her channel is the one on the screen
  state.endBeat = endingBeats(kind, '')[1].length ? 1 : 2;
  endSpeech = null;
  render.keepScroll = true;
  render();
}

const again = () => { render.keepScroll = true; render(); };

const ACTIONS = {
  accept: () => newGame(), // ACCEPT on NOVA's request
  ack: () => { state.hold = false; state.stage += 1; again(); }, // COPY after one of her lines (?pace=c)
  skip: () => cutBriefing(), // SKIP BRIEFING, on Mission Control's line while she writes
  home: goHome,
  // CONTINUE: the case comes back as a case that starts, its windows opening one after the other and written, her
  // conversation written fast, not again at her pace (2026-11-30: «se riprendo un caso aperto, le finestre esistono già, non
  // compaiono come quando avvio un caso nuovo»; until then it was there at once)
  // (the windows of the empty console, the new call among them, shut as windows do before the case comes: «la
  // finestra del caso nuovo vola via verso l'alto, penso sia meglio farla sparire come le finestre normali»)
  continue: () => {
    if (swapping) return;
    const go = () => {
      swapping = false; state.phase = state.resume; state.resume = null; seen.clear(); arrivals.clear(); render.resumed = true; pickedUp = state.code;
      // (a case taken up while NOVA was closing it: the lines of the end she had begun are written fast with the rest,
      // not twice at once)
      if (state.phase === 'ending') endSpeech = { key: `${state.code}:e${state.endBeat}`, t0: -Infinity };
      render();
    };
    const wins = liveWins().map(([, w]) => w);
    if (still() || !wins.length) { go(); return; }
    swapping = true;
    Promise.all(wins.map((w, i) => new Promise((r) => setTimeout(r, i * OUT_GAP)).then(() => shutWindow(w)))).then(go);
  },
  quit: () => { state.quitOpen = true; again(); },
  'cancel-quit': () => closeModal(() => { state.quitOpen = false; again(); }),
  'confirm-quit': () => closeModal(() => { state.quitOpen = false; togglePower(); }),
  // On a laptop NOVA and the reports are always on the screen: the keys change what stands under the meters, and
  // the key that is lit gives the place back to what rests there (the case while she writes, then the map)
  tab: (el) => {
    const v = el.dataset.v;
    const wide = wideQuery.matches;
    swapTo(() => {
      state.tab = wide && liveSide(state.tab, state.stage, notesFree > performance.now()) === v ? 'ask' : v;
      state.confirming = false;
    }, () => { render.keepScroll = wide; });
  },
  'toggle-report': (el) => {
    const p = el.dataset.p;
    state.openReports = state.openReports.includes(p) ? state.openReports.filter((x) => x !== p) : [...state.openReports, p];
    again();
  },
  // a report NOVA attached, tapped in her conversation: it opens (on a phone, in the REPORTS channel)
  'open-report': (el) => {
    const p = el.dataset.p;
    if (!state.openReports.includes(p)) state.openReports.push(p);
    if (!wideQuery.matches) swapTo(() => { state.tab = 'reports'; }); else again();
  },
  profile: (el) => { state.profile = el.dataset.p; again(); },
  'close-modal': () => closeModal(() => { state.profile = null; again(); }),
  'map-sel': (el) => { state.mapSel = el.dataset.id; again(); },
  // a question to NOVA: the place, the 10 minutes, then it is sent (state.askStep: 0 none started, 1, 2, 3)
  'ask-step': (el) => draftSwap(() => { state.askStep = Number(el.dataset.v); state.codeStep = 0; state.offTap = false; }),
  // Life Support (or its hatch) tapped on the map of a question: NOVA says its sensors are offline; nothing is chosen
  'draft-off': () => { if (state.offTap) return; state.offTap = true; again(); },
  // CODE, beside NEW QUESTION: the code is typed on Mission Control's line (1); CANCEL goes back to the questions (0)
  'code-step': (el) => {
    state.codeStep = Number(el.dataset.v);
    state.askStep = 0;
    state.confirming = false;
    state.codeFlag = null;
    if (!state.codeStep) state.codeInput = '';
    again();
    focusCode();
  },
  // the place tapped on the map decides the sensor: a hatch asks about openings, a module about motion
  'draft-place': (el) => {
    const id = el.dataset.id;
    state.draft.what = id;
    state.draft.kind = HATCH_NAME[id] ? 'hatch' : 'motion';
    draftSwap(() => { state.askStep = state.draft.a == null ? 2 : 3; });
  },
  'draft-time': (el) => {
    state.draft.a = Number(el.dataset.v);
    state.draft.b = state.draft.a + 10; // a question covers 10 minutes (decided 2026-11-24)
    draftSwap(() => { state.askStep = 3; });
  },
  'send-question': () => {
    if (state.log.length >= MAX_QUESTIONS) return;
    const d = state.draft;
    if (!d.what || d.a == null) return;
    const q = { kind: d.kind, what: d.what, a: d.a, b: d.b };
    state.log.push({ q, ans: answer(theCase, q) });
    state.offTap = false;
    state.draft = freshDraft();
    state.askStep = 0;
    again();
  },
  // The console checks the code before it goes on the link, which carries few transmissions (2026-11-27): a report
  // number or an ID that doesn't exist, or a report not written by that ID, is not sent, and the attempt is not used
  'send-code': () => {
    if (!/^\d{3}$/.test(state.codeInput)) return;
    const r = checkCode(theCase, state.codeInput);
    state.codeFlag = r.flag ? codeFlagText(r) : null;
    state.confirming = !r.flag;
    save(); again();
  },
  // CANCEL in the window that asks before sending, CLOSE in the one that says why a code is not sent
  'cancel-code': () => closeModal(() => { state.confirming = false; state.codeFlag = null; again(); focusCode(); }),
  'confirm-code': () => {
    const r = checkCode(theCase, state.codeInput);
    if (r.flag) return; // the console sends only a code it has checked (send-code)
    closeModal(() => {
      state.sentCode = state.codeInput;
      endGame(r.right ? 'right' : 'wrong');
    });
  },
  // CASES and ARCHIVE on the panel of the empty console; a row of the archive opens and closes; a report inside it too
  'home-tab': (el) => swapTo(() => { state.homeTab = el.dataset.v; state.archOpen = null; state.archDocs = []; }),
  'archive-case': (el) => { const k = el.dataset.code; state.archOpen = state.archOpen === k ? null : k; state.archDocs = []; render.keepScroll = true; render(); if (state.archOpen) growCase(); },
  power: () => togglePower(),
  'file-doc': (el) => { const p = el.dataset.p; const d = state.archDocs || []; state.archDocs = d.includes(p) ? d.filter((x) => x !== p) : [...d, p]; again(); },
  // a key of the panel that is off, touched: it shakes, and a short message low on the screen says which and why
  'off-key': (el) => {
    el.classList.remove('is-buzz'); void el.offsetWidth; el.classList.add('is-buzz');
    el.addEventListener('animationend', () => el.classList.remove('is-buzz'), { once: true });
    const scr = root.querySelector('.cs-screen');
    if (!scr) return;
    scr.querySelector('.cs-toast')?.remove();
    clearTimeout(toastTimer);
    const t = Object.assign(document.createElement('div'), { className: 'cs-toast', textContent: el.dataset.say });
    t.setAttribute('role', 'status');
    scr.append(t);
    toastTimer = setTimeout(() => { t.classList.add('is-going'); setTimeout(() => t.remove(), 220); }, 2000);
  },
  'close-case': () => { if (state.phase === 'ending' && !beatOne()) closeConsole(); },
  // INCIDENT REPORT in the file of the closed case, and the − that closes it again
  'file-report': () => {
    if (state.phase !== 'closed') return;
    state.fileReport = !state.fileReport;
    again();
  },
};

// NOVA stops writing and everything she had still to bring is there
// SKIP BRIEFING: what she had still to say is written fast, from the line she was on, and the windows she had still to
// name come with their usual opening (2026-11-30: «skip briefing magari non fa scattare tutto che compare all'improvviso,
// ma fa comparire i testi scritti veloci, le finestre con la loro consueta transizione»; until then everything was there at
// once)
// Before each of her replies to what Mission Control does (a question, the code, a tap on Life Support) she waits a moment,
// never the same (2026-11-30: «quel tempo di attesa mettilo per ogni risposta che mi dà dopo mio input: magari un range
// così ogni volta aspetto un breve delay che non è fisso»)
const replyWait = () => 700 + Math.random() * 900;
// her conversation gets longer as she writes, and stays at its last line (2026-11-30: «si dovrebbe allungare lo scroll man
// mano che scrive, invece ora prepara subito lo spazio in cui ci andrà il testo»)
const growing = () => ({ grow: true, follow: root.querySelector('.win-term .win-body') });
// after each of her lines in a reply, the time to read it before the next one comes, as in her briefing (2026-11-30: «per
// ogni risposta di nova, potresti applicare quella cosa che fai nel briefing? quindi delay della durata della frase per
// leggere?»); what follows a line of hers, the keys under it included, waits as long
const readPause = (row) => (row.matches('.tl-nova, .tl-reply') ? (row.querySelector('.tl-txt')?.textContent.length || 0) * (PACE.read || 14) + BEAT : 0);
const SKIP_CPS = 10, SKIP_MS = 1200; // times her speed, and never longer than this however much is left
let fast = null; // { from: the first row written fast, key: the moment of the conversation it belongs to }
function cutBriefing() {
  // (Mission Control's notes under way are there at once, as written; those not begun are written fast with the window:
  // 2026-12-01, «dopo skip briefing si mette a riscrivere alcune cose. il cursore era rimasto in cima»)
  for (const k of [...arrivals.keys()]) if (k.startsWith('note-')) arrivals.delete(k);
  notesFree = performance.now() + 1; // (still writing: the map waits for what is left to be written)
  const rows = [...root.querySelectorAll('.win-term .term > .tl')];
  const at = rows.findLastIndex((r) => r.matches('.tl-nova'));
  fast = { from: Math.max(0, at), key: null };
  state.stage = BRIEFING_DONE;
  state.hold = false;
  render.keepScroll = true;
  render();
}

root.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  // (the briefing is cut only by SKIP BRIEFING, not by a tap that lands on her conversation: 2026-11-30, «skip briefing
  // deve essere possibile solo trmaite pulsante, non tramite click accidentale nel terminale»)
  if (!el || !root.contains(el)) {
    // a tap on NOVA's conversation while the code is being typed gives the keys back to the code, wherever it lands
    // («se clicco sul terminale, e premo backspace, non cancella ma devo cliccare preciso preciso sul piccolo box»)
    if (e.target.closest('.win-term') && root.querySelector('.win-term [data-field="code"]')) focusCode();
    return;
  }
  // clicks inside a modal window don't close it, except on its own buttons
  if (el.classList.contains('modal') && e.target.closest('[data-stop]')) return;
  if (el.disabled) return;
  const f = ACTIONS[el.dataset.act];
  if (f) { e.preventDefault(); f(el); }
});
root.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('g[data-act]')) { e.preventDefault(); ACTIONS[e.target.dataset.act]?.(e.target); }
  if (e.key === 'Escape' && state.profile) ACTIONS['close-modal']();
  if (e.key === 'Escape' && state.quitOpen) ACTIONS['cancel-quit']();
  if (e.key === 'Escape' && (state.confirming || state.codeFlag)) ACTIONS['cancel-code']();
  if (e.key === 'Enter' && e.target.matches('[data-field="code"]')) ACTIONS['send-code']();
  // the terminal menu of QUESTION and CODE answered with the keyboard (proposal 'keys'): 1, 2
  if (/^[12]$/.test(e.key) && !e.target.matches('input, textarea')) { const k = root.querySelector(`.tl-keysmenu [data-key="${e.key}"]`); if (k) { e.preventDefault(); ACTIONS[k.dataset.act](k); } }
});
root.addEventListener('input', (e) => {
  if (e.target.dataset.field !== 'code') return;
  const clean = e.target.value.replace(/\D/g, '').slice(0, 3);
  if (clean !== e.target.value) e.target.value = clean;
  state.codeInput = clean;
  const show = e.target.closest('.code-type')?.querySelector('.code-show');
  if (show) show.innerHTML = codeShow(clean);
  // the console's flag about the last code stays until the code is changed
  if (state.codeFlag) { state.codeFlag = null; root.querySelectorAll('.code-flag').forEach((n) => n.remove()); }
  // update the button without a re-render, so the field keeps focus
  const b = root.querySelector('[data-act="send-code"]');
  if (b) b.disabled = !/^\d{3}$/.test(clean);
  save();
});
// what scrolls under the title of a window fades out, once the window has left its first line (scroll does not bubble)
root.addEventListener('scroll', (e) => { if (e.target.matches?.('.win-body')) markScrolled(e.target); }, true);
wideQuery.addEventListener('change', again);

// ---------- developer tools (?dev=1) ----------

let devEl = null;
function renderDev() {
  if (!devEl) {
    devEl = document.createElement('aside');
    devEl.className = 'dev';
    document.body.appendChild(devEl);
    devEl.addEventListener('click', onDevClick);
    devEl.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.name === 'seed') onDevClick({ target: devEl.querySelector('[data-dev="load"]') }); });
  }
  const c = theCase;
  const t = state.timer;
  devEl.innerHTML = `
    <header class="dev-bar"><b>DEV</b><button type="button" data-dev="fold">${devEl.classList.contains('is-folded') ? '+' : '–'}</button></header>
    <div class="dev-body">
      ${c ? `<p>CASE <b>${esc(c.code)}</b> · shape ${esc(c.style)}${c.witness ? '+witness' : ''}${c.passage ? '+passage' : ''}${c.visit ? '+visit' : ''}</p>
        <p class="dev-sol">${state.devShow ? `Saboteur <b>${esc(PEOPLE[c.sab].short)}</b> (report ${c.order.indexOf(c.sab) + 1}), left ${String(c.t)}′ · suspects ${c.suspects.map((p) => esc(PEOPLE[p].short)).join(' / ')} · code <b>${c.emergencyCode}</b>` : '<i>Solution hidden</i>'}</p>
        <div class="dev-row"><button type="button" data-dev="show">${state.devShow ? 'Hide' : 'Show'} solution</button>
        <button type="button" data-dev="skip">Skip briefing</button></div>
        <div class="dev-row">Timer <span data-dev-clock>${fmtClock(remaining())}</span> ×${t.speed}
          <button type="button" data-dev="pause">${t.since ? 'Pause' : 'Resume'}</button>
          <button type="button" data-dev="speed" data-v="1">×1</button><button type="button" data-dev="speed" data-v="10">×10</button><button type="button" data-dev="speed" data-v="60">×60</button>
          <button type="button" data-dev="minus">−1 min</button></div>` : '<p>No case loaded.</p>'}
      <div class="dev-row"><input name="seed" placeholder="K9-XXXX" value=""><button type="button" data-dev="load">Load seed</button>
        <button type="button" data-dev="new">New case</button></div>
      <div class="dev-row">Cases kept on this computer: ${loadGames().length}<button type="button" data-dev="export">Export CSV</button><button type="button" data-dev="clear">Clear</button></div>
      <p class="dev-note">Font: key F or ?font=1–4</p>
    </div>`;
}
function updateDevClock() {
  const el = devEl && devEl.querySelector('[data-dev-clock]');
  if (el) el.textContent = fmtClock(remaining());
}
function onDevClick(e) {
  const b = e.target.closest && e.target.closest('[data-dev]');
  if (!b) return;
  const k = b.dataset.dev;
  if (k === 'fold') { devEl.classList.toggle('is-folded'); renderDev(); return; }
  if (k === 'show') state.devShow = !state.devShow;
  if (k === 'skip' && theCase && state.phase === 'play' && state.stage < BRIEFING_DONE) { cutBriefing(); return; }
  if (k === 'pause') { if (state.timer.since) pauseTimer(); else if (state.phase === 'play' && state.clock) resumeTimer(); }
  if (k === 'speed') setSpeed(Number(b.dataset.v));
  if (k === 'minus') { state.timer.elapsed += 60000; }
  if (k === 'export') { exportGames(); return; }
  // the archive of a shared console is emptied here, not by the players (decided 2026-11-30, «B · Si svuota dagli
  // strumenti di sviluppo»); it is the same list as the export, so export first
  if (k === 'clear') {
    if (!confirm('Delete every case kept on this computer? Export them first.')) return;
    try { localStorage.removeItem(HISTORY_STORE); } catch { /* ignore */ }
    state.homeTab = 'cases'; state.archOpen = null;
  }
  if (k === 'new') { newGame(); return; }
  if (k === 'load') {
    const code = normalizeCode(devEl.querySelector('input[name=seed]').value);
    if (!code) { devEl.querySelector('input[name=seed]').value = 'Invalid code'; return; }
    newGame(code);
    return;
  }
  again();
}

// ---------- start ----------

initFontSwitch();
// Opening the page always shows the empty console with NOVA's request (reset, chosen 2026-11-23: A + B). A case left
// open is offered above it with CONTINUE. The oxygen clock is wall-clock based: it kept running while the page was closed.
if (state.code && state.phase !== 'home') {
  state.resume = state.phase;
  state.phase = 'home';
  state.quitOpen = false;
  state.profile = null;
}
// The console is drawn when its fonts are there: no text is first seen in another font, and no window is measured
// with one (2026-11-26: «c'è fout quando carico la pagina»). They start loading with the page (index.html); if the
// link is too slow the console comes anyway after a second and a half, and the text waits for its font, unseen.
// The frame of the monitor and the bar with its keys are there at once, with the page's first paint; what is on the
// screen and the words of the panel come after, with their entrances (2026-11-30: «quando ricarico la pagina, trovo lo
// sfondo a rete, poi compare la roba sopra [...] a me importa che ci sia subito il frame del monitor e la barra sotto
// fisica con i pulsanti "fisici". il resto può comparire dopo»). index.html draws the copy of the empty console kept by
// the last visit, before any code has loaded; on a first visit it is drawn here, before the fonts are waited for.
const SHELL_KEY = (wide) => `k9-shell-1-${wide ? 'wide' : 'narrow'}`;
if (!root.firstElementChild) { root.innerHTML = screen(view()); root.classList.add('is-booting'); }
function keepShell() {
  if (state.phase !== 'home' || consoleOff || !root.querySelector('.cs-deck')) return;
  const copy = root.cloneNode(true);
  copy.querySelectorAll('.cs-screen > :not(.cs-fx)').forEach((n) => n.remove());
  copy.querySelector('.cs-panel-in')?.replaceChildren();
  try { localStorage.setItem(SHELL_KEY(wideQuery.matches), copy.innerHTML); } catch { /* full or blocked: the next visit draws it itself */ }
}
const fd = getComputedStyle(document.documentElement).getPropertyValue('--fd').trim() || '"Jersey 10"';
Promise.race([
  Promise.all([`400 16px ${fd}`, '400 14px "IBM Plex Mono"', '500 14px "IBM Plex Mono"', '600 14px "IBM Plex Mono"'].map((x) => document.fonts.load(x))),
  new Promise((r) => { setTimeout(r, 1500); }),
]).catch(() => {}).then(() => {
  render();
  keepShell();
  if (DEMO && params.has('auto')) newGame(); // a board plays the briefing without a tap (mocks.html, board "pace")
});

if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !DEV && !DEMO) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
