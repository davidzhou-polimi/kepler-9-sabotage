import { generateCase, normalizeCode, answer, checkCode, PEOPLE, HATCH_NAME } from './generator.js';
import { dealCase, SHAPES } from './shapes.js';
import { BRIEFING_PARTS, BRIEFING_DONE, codeFlagText, endingBeats } from './texts.js';
import { screen, newState, liveSide, fmtClock, MAX_QUESTIONS, OXYGEN_MS, esc, codeShow, accessModal, GHOST } from './ui.js';
import { initFontSwitch } from './fonts.js';
import { typeIn } from './typing.js';
import { typeNodes, typeWindow, shutWindow, still, hush, stopTyping } from './winfx.js';
import { HISTORY_STORE, gameRecord, withRecord, historyCsv } from './history.js';

const STORE = 'k9-nova-state-v2';
const params = new URLSearchParams(location.search);
const DEV = params.get('dev') === '1';
const DEMO = params.has('demo');
const root = document.getElementById('app');
const wideQuery = matchMedia('(min-width: 760px), (min-width: 640px) and (max-height: 599.98px)');

let state = load() || newState();
let theCase = state.code ? generateCase(state.code, state.shape) : null;


function load() {
  if (DEMO) return null;
  try {
    localStorage.removeItem('k9-nova-state-v1');
    const s = JSON.parse(localStorage.getItem(STORE));
    return s && s.v === 2 ? s : null;
  } catch { return null; }
}
function save() {
  if (DEMO || access || idle) return;
  try { localStorage.setItem(STORE, JSON.stringify(state)); } catch {   }
  const rec = gameRecord(state, remaining());
  if (rec) { try { localStorage.setItem(HISTORY_STORE, JSON.stringify(withRecord(loadGames(), rec))); } catch {   } }
}
function loadGames() {
  if (DEMO) return [];
  try { const g = JSON.parse(localStorage.getItem(HISTORY_STORE)); return Array.isArray(g) ? g : []; } catch { return []; }
}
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


let access = null;
let idle = false;
const TAKEN = 'k9-console-taken';
const me = `${Date.now()}-${Math.random()}`;
let mineSince = 0;
const line = !DEMO && 'BroadcastChannel' in window ? new BroadcastChannel('k9-console') : null;
const take = () => { mineSince = Date.now(); line?.postMessage({ type: 'take', from: me, at: mineSince }); };
let answered = null;
if (line) line.onmessage = ({ data }) => {
  if (!data || data.from === me) return;
  if (data.type === 'who' && mineSince) line.postMessage({ type: 'here', from: me });
  if (data.type === 'here') answered?.(true);
  if (data.type === 'take' && mineSince && (data.at > mineSince || (data.at === mineSince && data.from > me))) {
    save();
    mineSince = 0;
    access = 'old';
    state.quitOpen = false; state.profile = null; state.confirming = false;
    if (!consoleOff) again(); else { access = null; idle = true; }
  }
};
const taken = () => (!line ? Promise.resolve(false) : new Promise((r) => {
  answered = r;
  line.postMessage({ type: 'who', from: me });
  setTimeout(() => r(false), 180);
}));
function accessHere() {
  try { sessionStorage.setItem(TAKEN, '1'); } catch {   }
  location.reload();
}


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

const OXYGEN_STAGE = BRIEFING_PARTS.findIndex((p) => p.id === 'oxygen');
function startClock() {
  if (state.phase !== 'play' || state.clock || state.stage < OXYGEN_STAGE) return;
  state.clock = true;
  resumeTimer();
}


function archiveList() {
  const live = state.phase === 'play' || state.phase === 'ending' || state.resume;
  return loadGames()
    .filter((g) => !(live && g.at === state.startedAt && g.code === state.code))
    .map((g) => ({ code: g.code, ending: g.ending || 'abandoned', sent: g.sent, asked: (g.log || []).length, left: g.left, log: g.log || [], at: g.at }))
    .sort((x, y) => y.at - x.at);
}
function dealtGames() {
  const kept = loadGames().filter((g) => !(g.at === state.startedAt && g.code === state.code)).sort((x, y) => x.at - y.at);
  return state.code ? [...kept, { code: state.code, shape: state.shape, ending: state.ending || null }] : kept;
}
const shapeOfKept = (code) => (loadGames().find((g) => g.code === code) || {}).shape;
function view() {
  const closed = state.phase === 'closed';
  const archive = state.phase === 'home' || closed ? archiveList() : [];
  const onArchive = (state.phase === 'home' || closed) && state.homeTab === 'archive' && archive.length > 0;
  return {
    state, c: theCase, wide: wideQuery.matches, remainingMs: remaining(), dev: DEV,
    shell: 'deck', deck: 'retro', fx: ['crt'], deckBar: 'leds', ledStyle: 'b',
    barTilt: true,
    ledPanel: 'screen', panelPlace: 'long', panelCells: 'start', keepGrille: 'left', ledsBy: 'power', noLinkLed: true, pwrLast: true,
    barMeters: 'glass', noCritStrip: true, archiveCount: archive.length,
    powerAct: true,
    notesNext: true,
    noting: state.phase === 'play' && notesFree > performance.now(),
    off: consoleOff,
    flow: 'live', endLive: true,
    stage: state.phase === 'play' || state.phase === 'ending' ? state.stage : -1,
    nextCode: state.nextCode,
    reportStyle: 'crewwin', askUi: 'thread', mapDetail: { holo: 4, info: 'fields', plan: PLAN },
    codeAlt: 'nova', noCodeKey: true, codeAsk: 'modal',
    reply: state.phase === 'ending' ? replyLines() : null,
    askForm: 'line',
    endKey: state.phase === 'ending' && !beatOne() ? 'close' : null,
    keysWhite: true, panelHalf: true, novaFirst: true, twoCols: true, mapInChat: true, hintUnder: true, heldBig: true,
    cases: onArchive ? {
      style: 'key', tab: 'archive', archive, expand: state.archOpen, docs: state.archOpen ? state.archDocs || [] : null,
      docStyle: 'rows', reportDirect: true, filed: true, status: 'closed', fileC: state.archOpen ? generateCase(state.archOpen, shapeOfKept(state.archOpen)) : null,
    } : closed ? { style: 'key', only: true, last: closedCase(), fileC: theCase, close: true, filed: true, docs: state.archDocs || [], docStyle: 'rows' } : null,
    quitOpen: state.quitOpen,
    saved: state.resume ? { code: state.code, phase: state.resume, remainingMs: remaining(), asked: state.log.length } : null,
    ack: PACE.ack ? { hold: Boolean(state.hold) } : null,
    homeTitle: closed ? '' : HOME_TITLE,
  };
}
const twoBeats = () => endingBeats(state.ending, '')[1].length > 0;
const beatOne = () => twoBeats() && state.endBeat === 1;
const replyLines = () => { const [first, then] = endingBeats(state.ending, state.sentCode); return state.endBeat === 1 ? first : [...first, ...then]; };
const closedCase = () => ({ code: state.code, ending: state.ending, sent: state.sentCode, asked: state.log.length, left: remaining(), log: state.log });
const PLAN = params.get('plan') === 'a' ? 'a' : 'b';
const HOME_TITLE = params.get('title') === 'one' ? 'one' : 'two';
const TITLE_OUT = params.get('out') || 'fade';
if (['a', 'b', 'c'].includes(params.get('btnin'))) document.body.classList.add(`btnin-${params.get('btnin')}`);
const enlarged = () => { const s = root.querySelector('.cs-screen > .cs-scroll'); return s && s.offsetWidth ? s.getBoundingClientRect().width / s.offsetWidth : 1; };
function leaveTitle(old, box, before) {
  const host = root.querySelector('.cs-screen');
  if (!old || !host || root.querySelector('.home-title') || still()) return;
  const hb = host.getBoundingClientRect();
  const g = old.cloneNode(true);
  const k = enlarged();
  Object.assign(g.style, { position: 'absolute', zoom: String(k), left: `${(box.left - hb.left) / k}px`, top: `${(box.top - hb.top) / k}px`, width: `${box.width / k}px`, margin: '0', pointerEvents: 'none' });
  host.insertBefore(g, host.querySelector('.cs-fx'));
  if (TITLE_OUT !== 'fade') {
    g.classList.add('is-leaving', `to-${TITLE_OUT}`);
    g.addEventListener('animationend', (e) => { if (e.target === g) g.remove(); });
    return;
  }
  const [key, win] = liveWins().find(([n]) => (n === 'nova' || n === 'cases') && before.has(n)) || [];
  const dy = win ? (win.getBoundingClientRect().top - before.get(key).top) / k : 0;
  if (key !== 'cases') g.animate([{ opacity: 1 }, { opacity: 0, offset: 0.75 }, { opacity: 0 }], { duration: MOVE_MS, easing: 'linear', fill: 'forwards' });
  g.animate([{ transform: 'none' }, { transform: `translateY(${dy}px)` }], { duration: MOVE_MS, easing: MOVE_EASE, fill: 'forwards' })
    .finished.then(() => g.remove(), () => g.remove());
}

function slideTitle(box) {
  const t = root.querySelector('.home-title');
  if (!t || !box || still()) return;
  const dy = (box.top - t.getBoundingClientRect().top) / enlarged();
  if (Math.abs(dy) < 1) return;
  t.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: MOVE_MS, easing: MOVE_EASE });
}

const SCROLLERS = ['.cs-scroll', '.live-right', '.live-left > .win:last-child > .win-body', '.modal-inner', '.win-archive > .win-body'];
const markScrolled = (el) => el.classList.toggle('is-scrolled', el.scrollTop > 2);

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
  if (switching) return;
  const keep = render.keepScroll;
  const quiet = render.quiet;
  render.keepScroll = false;
  render.quiet = false;
  root.classList.remove('is-booting');
  const tops = SCROLLERS.map((s) => root.querySelector(s)?.scrollTop ?? 0);
  const chat0 = root.querySelector('.win-term .win-body');
  const was = chat0 ? { top: chat0.scrollTop, end: chat0.scrollHeight - chat0.clientHeight - chat0.scrollTop < 4, h: chat0.scrollHeight } : null;
  const before = places();
  const typing = document.activeElement?.dataset?.field === 'code';
  root.classList.add('is-drawing');
  const title0 = root.querySelector('.home-title');
  const words0 = [...root.querySelectorAll('.cs-panel .cs-pi')].filter((p) => getComputedStyle(p).visibility !== 'hidden' && getComputedStyle(p).opacity !== '0')
    .map((p) => ({ copy: p.cloneNode(true), box: p.getBoundingClientRect() }));
  const read0 = root.querySelector('.cs-panel .cs-read');
  const readGone = read0 && getComputedStyle(read0).visibility !== 'hidden' ? { copy: read0.cloneNode(true), box: read0.getBoundingClientRect(), cells: [...read0.querySelectorAll('.cs-rcell, [data-meter]')].map((c) => c.getBoundingClientRect().width) } : null;
  const titleBox = title0?.getBoundingClientRect();
  startClock();
  if (!state.nextCode) { const next = dealCase(dealtGames()); state.nextCode = next.code; state.nextShape = next.shape; }
  root.style.setProperty('--holo-t', `${-Math.round((((performance.now() + swayShift) % 10000) + 10000) % 10000)}ms`);
  root.innerHTML = screen(view());
  layFlat();
  fitMeters();
  document.body.classList.toggle('emergency', isRed());
  document.body.classList.toggle('alarm', state.phase === 'play' && remaining() <= 60000);
  lastCritical = remaining() <= 60000;
  if (keep) SCROLLERS.forEach((s, i) => { const el = root.querySelector(s); if (el) el.scrollTop = tops[i]; });
  const chat = root.querySelector('.win-term .win-body');
  if (chat) chat.scrollTop = keep && was && !was.end && chat.scrollHeight === was.h ? was.top : chat.scrollHeight;
  root.querySelectorAll('.win-body').forEach(markScrolled);
  void root.offsetHeight;
  root.classList.remove('is-drawing');
  if (consoleOff) paintOff();
  const resumed = render.resumed; render.resumed = false;
  arrive(quiet, resumed);
  waitForReports();
  reopen(before, quiet);
  lightPanel(quiet, words0);
  lightReadout(quiet, readGone);
  leaveTitle(title0, titleBox, before);
  if (access) root.querySelector('main.screen')?.insertAdjacentHTML('beforeend', accessModal(access));
  openModal();
  slideTitle(titleBox);
  glide(before);
  speak(quiet || resumed);
  speakEnd();
  typeIn(root);
  if (typing) focusCode();
  if (DEV) renderDev();
  clearTimeout(notesTimer);
  if (state.phase === 'play' && state.stage >= BRIEFING_DONE && notesFree > performance.now()) {
    notesTimer = setTimeout(() => { if (state.phase === 'play' && !swapping) swapTo(() => {}); }, notesFree - performance.now() + 400);
  }
  save();
}

function isRed() {
  if (state.phase === 'play') return remaining() <= 60000;
  if (state.phase === 'ending') return state.ending !== 'right' && state.endBeat !== 1;
  if (state.phase === 'closed') return state.ending !== 'right';
  return false;
}
function focusCode() {
  const i = root.querySelector('[data-field="code"]');
  if (!i) return;
  i.focus();
  try { i.setSelectionRange(i.value.length, i.value.length); } catch {   }
}


const OPEN_MS = 380;
const NOTE_CPS = 10;
const NEWLINE_MS = [350, 800];
let notesFree = 0;
let notesTimer = 0;
const noteNamed = new Map();
const seen = new Set();
const arrivals = new Map();
let pickedUp = null;
const winKey = (w) => (w.matches('.win-term') ? 'nova' : w.matches('.win-call') ? 'call' : w.matches('.win-held') ? 'held' : w.matches('.win-file') ? 'file' : w.matches('.win-notes') ? 'notes' : w.matches('.win-map') ? 'map'
  : w.matches('.win-cases, .win-archive') ? 'cases' : w.matches('.win-code') ? 'code' : w.matches('.win-questions') ? 'questions' : w.matches('.win-oxygen') ? 'oxygen'
    : w.matches('.win-report') ? `report-${w.querySelector('[data-p]')?.dataset.p}` : null);

function arrive(quiet, resumed = false) {
  const live = root.querySelector('.screen-live');
  if (!live) return;
  const now = performance.now();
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
  const said = state.phase === 'play' && state.stage < BRIEFING_DONE ? BRIEFING_PARTS[state.stage] : null;
  const writing = said && (!speech || speech.key !== `${state.code}:b${state.stage}`) ? lineMs(state.stage) : 0;
  let nth = 0;
  const repKey = root.querySelector('.cs-panel [data-act="tab"][data-v="reports"]');
  if (repKey && (state.phase === 'play' || state.phase === 'ending')) {
    come('key-reports', (into) => { repKey.classList.add('btn-in'); repKey.style.animationDelay = `${-Math.round(into)}ms`; return 300; },
      !resumed && said?.id === 'reports' && writing ? PACE.lead + ((4 + said.text.length) / NOVA_CPS) * 1000 : 0);
  }
  live.querySelectorAll('.win').forEach((w) => {
    const key = w.closest('.modal') ? null : winKey(w);
    if (!key) return;
    const fresh = !seen.has(key);
    let wait = 0;
    if (fresh && resumed) wait = key === 'nova' ? 0 : key.startsWith('report-') ? 300 + (nth++) * 240 : ['questions', 'oxygen'].includes(key) ? 1300 : 150;
    else if (fresh && key.startsWith('report-')) {
      wait = said?.id === 'reports' && writing ? PACE.lead + ((4 + said.text.length + nth * 20) / NOVA_CPS) * 1000 : nth * 240;
      nth += 1;
    }
    const took = come(key, (into) => {
      w.classList.add('win-arrive');
      w.style.animationDelay = `${-Math.round(into)}ms`;
      if (key === 'nova' && (resumed || pickedUp === state.code)) {
        const own = said ? [...w.querySelectorAll('.term > .tl-nova')].pop() : null;
        const parts = [w.querySelector(':scope > .win-bar .win-title'), ...w.querySelectorAll(':scope > .win-body .term > *, :scope > .win-body > :not(.term)')].filter((n) => n && n !== own && !own?.contains(n));
        const opening = w.getAnimations().filter((a) => a.animationName === 'win-in-a').map((a) => a.finished.catch(() => {}));
        return OPEN_MS + typeNodes(parts, { after: opening, offset: Math.max(0, into - OPEN_MS) }).ms;
      }
      const speech = key === 'nova' ? { cps: NOVA_CPS, max: 0, cursor: true } : {};
      return OPEN_MS + typeWindow(w, { ...speech, titleOnly: key === 'notes', offset: Math.max(0, into - OPEN_MS) }).ms;
    }, wait);
    if (key !== 'notes') return;
    if (took) notesFree = now + wait + took;
    const lineKey = `${state.code}:b${state.stage}`;
    const gone = speech && speech.key === lineKey ? now - speech.t0 : 0;
    let row0 = fresh ? OPEN_MS + 120 : 0;
    w.querySelectorAll('[data-note]').forEach((row) => {
      const id = row.dataset.note;
      const pending = row.hasAttribute('data-pending');
      if (said?.id !== id && !pending && !seen.has(`note-${id}`)) {
        row.querySelectorAll('dd > span').forEach((f, j) => seen.add(`note-${id}-${j}`));
        row0 += come(`note-${id}`, (into) => typeNodes([...row.children], { offset: into }).ms, row0);
        return;
      }
      const dt = row.querySelector('dt');
      const dd = row.querySelector('dd');
      const facts = [...dd.querySelectorAll(':scope > span')];
      const free = () => Math.max(0, notesFree - now);
      const named = come(`note-${id}`, (into) => {
        if (into < 0) { row.classList.add('note-wait'); setTimeout(() => row.classList.remove('note-wait'), -into); }
        return typeNodes([dt], { offset: into }).ms;
      }, free());
      if (named) { notesFree = now + free() + named; noteNamed.set(id, notesFree); }
      const read = said ? lineMs(state.stage) - gone : 0;
      facts.forEach((f, j) => {
        const begin = Math.max(0, read, free() + (j > 0 && said ? NEWLINE_MS[0] + Math.random() * (NEWLINE_MS[1] - NEWLINE_MS[0]) : 0));
        const took = come(`note-${id}-${j}`, (into) => {
          const go = () => { f.classList.remove('note-wait'); if (j === 0) dd.querySelector(':scope > .note-cur')?.remove(); };
          if (into < 0) { f.classList.add('note-wait'); setTimeout(go, -into); } else go();
          return typeNodes([f], said ? { cps: NOTE_CPS, max: 0, offset: into, cursor: true, human: true } : { offset: into }).ms;
        }, begin);
        if (took) notesFree = now + begin + took;
      });
      const first = facts.length ? arrivals.get(`note-${id}-0`)?.t0 ?? -Infinity : Infinity;
      if (first > now) {
        const cur = Object.assign(document.createElement('span'), { className: 'tl-cur note-cur' });
        const at = Math.min((noteNamed.get(id) ?? 0) + 60, first - 1) - now;
        const put = () => { if (row.isConnected && performance.now() < first && !dd.querySelector(':scope > .note-cur')) dd.prepend(cur); };
        if (at > 0) setTimeout(put, at); else put();
      }
    });
    notesFree = Math.max(notesFree, now + row0);
  });
}

function reopen(before, quiet) {
  if (quiet || still() || !before.size) return;
  for (const [k, w] of liveWins()) {
    if (before.has(k) || !seen.has(k) || arrivals.has(k) || w.classList.contains('win-arrive')) continue;
    w.classList.add('win-arrive');
  }
}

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

function growCase() {
  const win = root.querySelector('.win-archive');
  if (!win || still()) return;
  const parts = [...win.querySelectorAll('.arch-open > .file-head, .arch-open .cf-stats > div, .arch-open .file-report > :is(.sol-sec, .cf-two), .arch-open .docs > .doc-row')];
  const boxes = [...new Set(parts.map((p) => p.parentElement))];
  parts.forEach((p) => { p.style.display = 'none'; });
  boxes.forEach((b) => { b.style.display = 'none'; });
  const body = win.querySelector(':scope > .win-body');
  const row = win.querySelector('.arch-row[aria-expanded="true"]');
  const follow = () => {
    const z = enlarged(), top = body.getBoundingClientRect().top;
    const under = (win.querySelector('.arch-open').getBoundingClientRect().bottom - top) / z - body.clientHeight;
    const by = Math.min(under, (row.getBoundingClientRect().top - top) / z);
    if (by > 1) body.scrollTo({ top: body.scrollTop + by, behavior: 'smooth' });
  };
  const show = (i) => {
    const p = parts[i];
    if (!p || !p.isConnected) return;
    p.parentElement.style.display = '';
    p.style.display = '';
    follow();
    setTimeout(() => show(i + 1), typeNodes([p], { max: 420 }).ms + 40);
  };
  setTimeout(() => show(0), MOVE_MS);
}

let consoleOff = false;
let switching = false;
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
const DARK_MS = 550;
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
    seen.clear(); arrivals.clear(); lastMenu = null;
    render();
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
  root.querySelector('.cs-led2.led-pwr')?.classList.remove('is-on');
  if (!still()) {
    const wins = liveWins().map(([, w]) => w);
    const read = root.querySelector('.cs-panel .cs-read');
    await Promise.all([read ? shutReadout(read) : null, ...wins.map((w, i) => new Promise((r) => setTimeout(r, (i + (read ? 1 : 0)) * OUT_GAP)).then(() => shutWindow(w)))]);
    const { off, darks } = paintOff();
    if (off) {
      off.classList.add('is-going');
      darks.forEach((d) => d.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DARK_MS, easing: 'ease-in', fill: 'forwards' }));
      const content = root.querySelector('.cs-screen > .cs-scroll');
      if (content) await content.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(50% 0 50% 0)' }], { duration: 170, easing: 'ease-in', fill: 'forwards' }).finished;
      const line = off.querySelector('.cs-off-line');
      line.style.opacity = '1';
      root.querySelectorAll('.cs-pi').forEach((w) => w.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }));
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

const ASK_CPS = 42;
const DRAFT_MAP = '.win-term .tl-draft .holo', DRAFT_KEYS = '.win-term .tw-keys';
const KEYS_OUT = [{ opacity: 1, filter: 'none' }, { opacity: 1, filter: 'brightness(1.7)', offset: 0.22 }, { opacity: 0.35, filter: 'none', offset: 0.44 }, { opacity: 1, filter: 'brightness(2.4)', offset: 0.66 }, { opacity: 0, filter: 'none', offset: 0.88 }, { opacity: 0 }];
function draftSwap(change) {
  if (swapping) return;
  const had = { map: root.querySelector(DRAFT_MAP), keys: root.querySelector(DRAFT_KEYS) };
  const from = state.askStep || 0;
  change();
  const next = document.createElement('template');
  next.innerHTML = screen(view());
  const will = { map: Boolean(next.content.querySelector(DRAFT_MAP)), keys: Boolean(next.content.querySelector(DRAFT_KEYS)) };
  const draw = () => {
    again();
    if (still()) return;
    const map = !had.map && will.map && root.querySelector(DRAFT_MAP);
    const asked = from === 1 && state.askStep === 2 && root.querySelector('.win-term .tl-draft .tl-txt');
    const ms = asked ? typeNodes([asked], { cps: ASK_CPS, max: 0, cursor: true }).ms : 0;
    const show = () => { map.style.visibility = ''; map.classList.remove('holo-in'); void map.offsetWidth; map.classList.add('holo-in'); };
    if (map && ms) { map.style.visibility = 'hidden'; setTimeout(show, ms); } else if (map) show();
    const rule = from === 0 && state.askStep === 1 && root.querySelector('.win-term .tl-draft .code-rule');
    if (rule) typeNodes([rule], { cps: NOVA_CPS * 2, max: 0 });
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


let lastMenu = null;
function lightReadout(quiet, gone) {
  const panel = root.querySelector('.cs-panel');
  const read = panel?.querySelector('.cs-read');
  if (!panel || consoleOff || still()) return;
  if (read && !gone && !quiet) {
    const opening = read.animate(WIN_IN, { duration: OPEN_MS, fill: 'backwards' });
    typeNodes([...read.querySelectorAll('.cs-rcell > *')], { after: [opening.finished.catch(() => {})] });
  }
  if (gone && !read) {
    const pb = panel.getBoundingClientRect();
    const { copy, box, cells } = gone;
    copy.querySelectorAll('.cs-rcell, [data-meter]').forEach((c, i) => { c.style.flex = 'none'; c.style.width = `${cells[i]}px`; c.style.minWidth = '0'; c.style.maxWidth = 'none'; });
    Object.assign(copy.style, { position: 'absolute', left: `${box.left - pb.left}px`, top: `${box.top - pb.top}px`, width: `${box.width}px`, height: `${box.height}px`, margin: '0', pointerEvents: 'none' });
    copy.setAttribute('aria-hidden', 'true');
    copy.querySelectorAll('[data-timer], [data-meter]').forEach((n) => { n.removeAttribute('data-timer'); n.removeAttribute('data-meter'); });
    panel.append(copy);
    shutReadout(copy).then(() => copy.remove());
  }
}
const WIN_EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
const WIN_IN = [{ clipPath: 'inset(50% 0 50% 0)', filter: 'brightness(3.5) saturate(0.3)', easing: WIN_EASE }, { clipPath: 'inset(0 0 0 0)', filter: 'brightness(1.8)', offset: 0.45, easing: WIN_EASE }, { clipPath: 'inset(0 0 0 0)', filter: 'none' }];
function shutReadout(read) {
  stopTyping(read);
  if (still()) { read.style.visibility = 'hidden'; return Promise.resolve(); }
  read.querySelectorAll('.cs-rcell > *').forEach((n) => { n.style.visibility = 'hidden'; });
  return read.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(50% 0 50% 0)' }], { duration: 160, easing: 'cubic-bezier(0.55, 0, 0.9, 0.4)', fill: 'forwards' }).finished
    .then(() => { read.style.visibility = 'hidden'; }, () => { read.style.visibility = 'hidden'; });
}
const WORDS_OUT = 220, WORDS_GAP = 120, WORDS_IN = 260;
let wordsIn = null;
function lightPanel(quiet, gone = []) {
  const panel = root.querySelector('.cs-panel');
  const menu = panel?.dataset.menu || null;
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
  if (wordsIn && (wordsIn.menu !== menu || document.timeline.currentTime > wordsIn.start + WORDS_IN)) wordsIn = null;
  if (panel && wordsIn) panel.querySelectorAll('.cs-pi:not([aria-hidden])').forEach((p) => {
    const a = p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: WORDS_IN, easing: 'ease-out', fill: 'backwards' });
    a.startTime = wordsIn.start;
  });
  lastMenu = menu;
}


const MOVE_MS = 360;
const MOVE_EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
const liveWins = () => [...root.querySelectorAll('.screen-live .win')].map((w) => [w.closest('.modal') ? null : winKey(w), w]).filter(([k]) => k);
const places = () => new Map(liveWins().map(([k, w]) => [k, w.getBoundingClientRect()]));
let colTimer = 0;
const COLS_FIRST = 450;
function waitForReports() {
  clearTimeout(colTimer);
  const main = root.querySelector('.live-two');
  if (!main) return;
  const starts = [...main.querySelectorAll('.live-right .win')].map((w) => arrivals.get(winKey(w))?.t0 ?? 0);
  const left = Math.min(...starts) - COLS_FIRST - performance.now();
  if (!starts.length || left <= 0) return;
  main.classList.replace('live-two', 'live-wait');
  colTimer = setTimeout(() => { const from = places(); main.classList.replace('live-wait', 'live-two'); glide(from); }, left);
}
function glide(before) {
  if (still() || !before.size) return;
  const z = enlarged();
  for (const [k, w] of liveWins()) {
    const a = before.get(k);
    if (!a || w.classList.contains('win-arrive') || (folding && k.startsWith('report-'))) continue;
    const b = w.getBoundingClientRect();
    const dx = (a.left + a.width / 2 - (b.left + b.width / 2)) / z;
    const dy = (a.top - b.top) / z;
    const dw = (a.width - b.width) / z;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(dw) < 1) continue;
    const side = Math.abs(dw) < 1 ? {} : { marginLeft: `${-dw / 2}px`, marginRight: `${-dw / 2}px` };
    const rest = Math.abs(dw) < 1 ? {} : { marginLeft: '0px', marginRight: '0px' };
    const body = w.querySelector(':scope > .win-body');
    const atEnd = body && body.scrollHeight - body.clientHeight - body.scrollTop < 4;
    const move = w.animate([{ transform: `translate(${dx}px, ${dy}px)`, ...side }, { transform: 'none', ...rest }], { duration: MOVE_MS, easing: MOVE_EASE });
    if (side.marginLeft && atEnd) move.finished.then(() => { body.scrollTop = body.scrollHeight; }, () => {});
  }
}

let folding = false;
const reportWins = () => [...root.querySelectorAll('.screen-live .win-report')];
const frameOf = (w) => ['::before', '::after'].map((e) => getComputedStyle(w, e).clipPath);
const fold = (el, frames, more = {}) => el.animate(frames, { duration: MOVE_MS, easing: MOVE_EASE, ...more });
function foldReports(change) {
  const z = enlarged();
  const was = new Map(still() ? [] : reportWins().map((w) => {
    const box = w.getBoundingClientRect();
    return [winKey(w), { h: box.height / z, frame: frameOf(w), title: (w.querySelector('.win-title').getBoundingClientRect().top - box.top) / z,
      open: !w.classList.contains('is-closed'), body: w.querySelector(':scope > .win-body'), top: (w.querySelector(':scope > .win-body').getBoundingClientRect().top - box.top) / z }];
  }));
  change();
  folding = true; again(); folding = false;
  const moves = reportWins().map((w) => ({ w, a: was.get(winKey(w)), h: w.offsetHeight, open: !w.classList.contains('is-closed') }))
    .filter(({ w, a, h }) => a && !w.classList.contains('win-arrive') && Math.abs(a.h - h) >= 1);
  moves.forEach((m) => { m.frame = frameOf(m.w); m.title = (m.w.querySelector('.win-title').getBoundingClientRect().top - m.w.getBoundingClientRect().top) / z; });
  for (const { w, a, h, open, frame, title } of moves) {
    w.classList.add('is-folding');
    const run = fold(w, [{ height: `${a.h}px` }, { height: `${h}px` }]);
    ['::before', '::after'].forEach((pseudoElement, i) => fold(w, [{ clipPath: a.frame[i] }, { clipPath: frame[i] }], { pseudoElement }));
    const name = w.querySelector('.win-title');
    if (open) {
      fold(name, [{ transform: `translateY(${a.title - title}px)` }, { transform: 'none' }]);
      fold(w.querySelector('.rep-foot'), [{ transform: `translateY(${a.h - h}px)` }, { transform: 'none' }]);
      w.querySelectorAll('.crew-id, .rep-body').forEach((e) => fold(e, [{ opacity: 0 }, { opacity: 1 }], { easing: 'ease-out' }));
    } else {
      w.style.setProperty('--title-top', `${title}px`);
      fold(name, [{ transform: `translateY(${a.title - title}px)` }, { transform: 'none' }]);
      if (a.open && a.body) {
        const gone = a.body;
        gone.classList.add('rep-leaving'); gone.inert = true; gone.style.top = `${a.top}px`;
        gone.querySelector('.rep-foot')?.remove();
        w.insertBefore(gone, w.querySelector(':scope > .win-body'));
        fold(gone, [{ opacity: 1 }, { opacity: 0 }], { easing: 'linear', fill: 'forwards', duration: MOVE_MS / 3 });
      }
    }
    const end = () => { w.classList.remove('is-folding'); w.style.removeProperty('--title-top'); w.querySelector('.rep-leaving')?.remove(); };
    run.finished.then(end, end);
  }
}


let flatHolo = null;
const holoKey = (h) => (h.closest('.win-map') ? 'map' : 'pick');
function layFlat() {
  root.querySelectorAll('.holo').forEach((h) => {
    h.classList.toggle('is-flat', h.classList.contains('is-laid') || holoKey(h) === flatHolo);
    holdModel(h);
  });
}
root.addEventListener('pointerover', (e) => {
  if (e.pointerType !== 'mouse' || SIM || fingerDown) return;
  const h = e.target.closest?.('.holo');
  const key = h ? holoKey(h) : null;
  if (key !== flatHolo) { flatHolo = key; layFlat(); }
});
root.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !SIM && flatHolo) { flatHolo = null; layFlat(); } });


const TOUCH = params.get('touch') === 'off' ? null : params.get('touch') === 'swipe' ? 'swipe' : 'flat';
const SIM = params.get('sim') === '1';
if (TOUCH) document.body.classList.add(`touch-${TOUCH}`);
const REST_MS = 4000;
const TILT = 50, SWAY = 5;
const isFinger = (e) => e.pointerType === 'touch' || e.pointerType === 'pen' || (SIM && e.pointerType === 'mouse');
let restTimer = 0;
const restLater = (fn) => { clearTimeout(restTimer); restTimer = setTimeout(fn, REST_MS); };
let fingerDown = false;
let swallow = false;
let held = null;
let drag = null;

function holdModel(h) {
  const on = Boolean(held && holoKey(h) === held.key);
  h.classList.toggle('is-held', on);
  if (!on) return;
  h.style.setProperty('--held-tilt', `${held.tilt}deg`);
  h.style.setProperty('--held-sway', `${held.sway}deg`);
  h.style.setProperty('--held-hs', String(1 - 0.14 * (1 - held.tilt / TILT)));
  h.style.setProperty('--held-hh', `${(26 * held.tilt) / TILT}px`);
  h.style.setProperty('--held-beam', String(held.tilt / TILT));
}
function swayPhaseMs(deg) {
  const bez = (a, b, s) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3;
  const ease = (x) => { let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (bez(0.42, 0.58, m) < x) lo = m; else hi = m; } return bez(0, 1, lo); };
  const want = (deg + SWAY) / (2 * SWAY);
  let lo = 0, hi = 1;
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (ease(m) < want) lo = m; else hi = m; }
  return lo * 5000;
}
let swayShift = 0;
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
  if (!drag.moved && Math.hypot(dx, dy) < 8) return;
  drag.moved = true;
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


const PACES = {
  now: { cps: 90, lead: 0, beat: 350 },
  a: { cps: 45, lead: 0, beat: 700, wait: true },
  b: { cps: 60, lead: 900, beat: 300, wait: true, read: 14 },
  c: { cps: 45, lead: 0, beat: 300, wait: true, ack: true },
};
const PACE = PACES[params.get('pace')] || PACES.b;
const NOVA_CPS = PACE.cps;
const BEAT = PACE.beat;
let speech = null;
let offT0 = null;
let nextTimer = 0;
const lineMs = (stage) => {
  if (stage === 0) return 150;
  const attached = BRIEFING_PARTS[stage].id === 'reports' ? 4 * 20 : 0;
  return PACE.lead + ((4 + BRIEFING_PARTS[stage].text.length + attached) / NOVA_CPS) * 1000;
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
    if (state.hold) return;
    const go = () => {
      if (state.phase !== 'play' || state.stage !== stage) return;
      const busy = PACE.wait ? Math.max(0, ...[...arrivals.entries()].filter(([k]) => !k.startsWith('note-')).map(([, a]) => a.t0 + a.ms - performance.now())) : 0;
      if (busy > 0) { nextTimer = setTimeout(go, busy + BEAT); return; }
      if (PACE.ack && stage > 0 && stage < OXYGEN_STAGE) state.hold = true; else state.stage = stage + 1;
      render.keepScroll = true;
      render();
    };
    const read = stage > 0 && PACE.read ? BRIEFING_PARTS[stage].text.length * PACE.read : 0;
    nextTimer = setTimeout(go, Math.max(0, lineMs(stage) + read + BEAT - into));
    const row = stage > 0 && rows.findLast((r) => r.matches('.tl-nova'));
    if (row && PACE.lead) {
      row.classList.toggle('tl-lead', into < PACE.lead);
      if (into < PACE.lead) setTimeout(() => row.classList.remove('tl-lead'), PACE.lead - into);
      typeNodes([row.querySelector('.tl-txt'), row.querySelector('.tl-wide')], { cps: NOVA_CPS, max: 0, cursor: true, offset: into - PACE.lead, ...growing() });
    } else if (row) typeNodes([row], { cps: NOVA_CPS, max: 0, cursor: true, offset: into, ...growing() });
    return;
  }
  const base = `${state.code}:q${state.log.length}`;
  const key = `${base}:c${state.codeStep ? 1 : 0}`;
  const asked = state.log.length > 0 && speech?.key?.startsWith(`${state.code}:q${state.log.length - 1}:`);
  if (!speech || speech.key !== key) speech = { key, t0: quiet || (!state.codeStep && speech?.key === `${base}:c1`) ? -Infinity : asked ? now + replyWait() : now };
  if (state.offTap) {
    offT0 ??= now + replyWait();
    const off = term?.querySelector(':scope > .tl-off .tl-txt');
    if (off) typeNodes([off], { cps: NOVA_CPS, max: 0, cursor: true, offset: now - offT0, ...growing() });
  } else offT0 = null;
  if (!rows.length || (state.askStep || 0) !== 0) { speech.t0 = -Infinity; return; }
  const lastQ = rows.findLastIndex((r) => r.matches('.tl-mc:not(.tl-draft)'));
  const mine = lastQ >= 0 ? rows.slice(lastQ + 1) : rows.slice(-2);
  if (state.codeStep) { const rule = term?.querySelector('.code-rule'); if (rule) typeNodes([rule], { cps: NOVA_CPS * 2, max: 0, offset: now - speech.t0 }); return; }
  if (fast && (fast.key ??= speech.key) !== speech.key) fast = null;
  if (fast) { typeNodes(rows.slice(fast.from), { cps: NOVA_CPS * SKIP_CPS, max: SKIP_MS, cursor: true, offset: now - speech.t0, ...growing() }); return; }
  typeNodes(mine, { cps: NOVA_CPS, max: 0, cursor: true, offset: now - speech.t0, pause: readPause, ...growing() });
}


const END_PAUSE = 2500;
const OUT_GAP = 70;
let endSpeech = null;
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
  if (!endSpeech || endSpeech.key !== key) endSpeech = { key, t0: performance.now() + (state.sentCode && state.endBeat !== 2 || (state.sentCode && !twoBeats()) ? replyWait() : 0) };
  const into = performance.now() - endSpeech.t0;
  const second = twoBeats() && state.endBeat === 2;
  const mine = second ? rows.slice(endingBeats(state.ending, state.sentCode)[0].length) : rows;
  const { ms } = typeNodes(mine, { cps: NOVA_CPS, max: 0, cursor: true, offset: into, pause: readPause, ...growing() });
  const keyRow = root.querySelector('.win-term .term > .tl-keys');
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
  const out = [...root.querySelectorAll('.cs-panel .cs-read'), ...q('.win-oxygen'), ...q('.win-questions'), ...q('.live-left > .win'), ...q('.live-right .win').reverse(), ...q('.live-right .hint'), ...q('.live-right .rw-title')]
    .filter((w) => w !== term && !w.closest('.modal'));
  const shut = (w) => (w.matches('.win') ? shutWindow(w) : w.matches('.cs-read') ? shutReadout(w) : Promise.resolve(void (w.style.visibility = 'hidden')));
  out.forEach((w, i) => setTimeout(() => shut(w), i * OUT_GAP));
  setTimeout(() => (term ? shut(term) : Promise.resolve()).then(() => {
    root.querySelectorAll('.cs-pi').forEach((p) => { p.style.visibility = 'hidden'; });
    closing = false;
    if (state.phase !== 'ending') return;
    state.phase = 'closed';
    state.archDocs = [];
    state.closedAt = Date.now();
    state.profile = null;
    seen.clear(); arrivals.clear();
    render();
  }), out.length * OUT_GAP + 200);
}

function tick() {
  if (access || idle) return;
  if (state.phase === 'play') {
    const ms = remaining();
    if (ms <= 0) {
      pauseTimer();
      endGame('timeout');
      return;
    }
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
  if (state.phase === 'home' && state.resume === 'play' && remaining() <= 0) { expireHeld(); return; }
  if (state.phase === 'home' && state.resume === 'play') {
    const el = root.querySelector('[data-timer]');
    if (el && !el.closest('.fx-root')) el.textContent = fmtClock(remaining());
    const bar = root.querySelector('[data-meter]');
    if (bar && !bar.closest('.fx-root')) { const on = Math.ceil((remaining() / OXYGEN_MS) * bar.children.length); [...bar.children].forEach((m, i) => m.classList.toggle('on', i < on)); }
  }
  if (DEV) updateDevClock();
}
setInterval(tick, 250);


const freshDraft = () => ({ kind: 'hatch', what: null, a: null, b: null });

function newGame(code, shape, alone = false) {
  const keepFont = state.font;
  const calling = state.nextCode && { code: state.nextCode, shape: state.nextShape };
  const next = code ? { code, shape } : calling || dealCase(dealtGames());
  state = newState();
  state.font = keepFont;
  state.code = next.code;
  state.shape = next.shape;
  pickedUp = null;
  state.startedAt = Date.now();
  theCase = generateCase(state.code, state.shape);
  state.phase = 'play';
  state.tab = 'ask';
  state.stage = 0;
  state.askStep = 0;
  state.openReports = [theCase.order[0]];
  state.draft = freshDraft();
  seen.clear(); arrivals.clear(); noteNamed.clear(); if (!alone) seen.add('nova');
  speech = null;
  render();
}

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
  state.nextCode = null;
  state.nextShape = null;
  state.phase = 'ending';
  state.stage = BRIEFING_DONE;
  state.confirming = false;
  state.codeFlag = null;
  state.quitOpen = false;
  state.askStep = 0;
  state.codeStep = kind === 'timeout' ? 0 : 3;
  if (!wideQuery.matches) state.tab = 'ask';
  state.endBeat = endingBeats(kind, '')[1].length ? 1 : 2;
  endSpeech = null;
  render.keepScroll = true;
  render();
}

const again = () => { render.keepScroll = true; render(); };
function shutAll(then) {
  if (swapping) return;
  const wins = liveWins().map(([, w]) => w);
  if (still() || !wins.length) { then(); return; }
  swapping = true;
  Promise.all(wins.map((w, i) => new Promise((r) => setTimeout(r, i * OUT_GAP)).then(() => shutWindow(w)))).then(() => { swapping = false; then(); });
}

const ACTIONS = {
  accept: () => { if (root.querySelector('.win-call')) shutAll(() => newGame(undefined, undefined, true)); else newGame(); },
  'close-file': () => { if (state.phase === 'closed') shutAll(goHome); },
  access: accessHere,
  'access-off': () => closeModal(() => { access = null; idle = true; togglePower(); }),
  ack: () => { state.hold = false; state.stage += 1; again(); },
  skip: () => cutBriefing(),
  home: goHome,
  continue: () => {
    if (swapping) return;
    const go = () => {
      swapping = false; state.phase = state.resume; state.resume = null; seen.clear(); arrivals.clear(); render.resumed = true; pickedUp = state.code;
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
    foldReports(() => { state.openReports = state.openReports.includes(p) ? [] : [p]; });
  },
  'open-report': (el) => {
    const p = el.dataset.p;
    if (!wideQuery.matches) { state.openReports = [p]; swapTo(() => { state.tab = 'reports'; }); } else foldReports(() => { state.openReports = [p]; });
  },
  profile: (el) => { state.profile = el.dataset.p; again(); },
  'close-modal': () => closeModal(() => { state.profile = null; again(); }),
  'map-sel': (el) => { state.mapSel = el.dataset.id; again(); },
  'ask-step': (el) => draftSwap(() => { state.askStep = Number(el.dataset.v); state.codeStep = 0; state.offTap = false; }),
  'draft-kind': (el) => {
    const kind = el.dataset.v;
    if (state.draft.kind !== kind) state.draft.what = null;
    state.draft.kind = kind;
    draftSwap(() => { state.askStep = 2; state.offTap = false; });
  },
  'draft-off': () => { if (state.offTap) return; state.offTap = true; again(); },
  'code-step': (el) => {
    state.codeStep = Number(el.dataset.v);
    state.askStep = 0;
    state.confirming = false;
    state.codeFlag = null;
    if (!state.codeStep) state.codeInput = '';
    again();
    focusCode();
  },
  'draft-place': (el) => {
    const id = el.dataset.id;
    state.draft.what = id;
    state.draft.kind = HATCH_NAME[id] ? 'hatch' : 'motion';
    draftSwap(() => { state.askStep = state.draft.a == null ? 3 : 4; state.codeStep = 0; state.offTap = false; });
  },
  'draft-time': (el) => {
    state.draft.a = Number(el.dataset.v);
    state.draft.b = state.draft.a + 10;
    draftSwap(() => { state.askStep = 4; });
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
  'send-code': () => {
    if (!/^\d{3}$/.test(state.codeInput)) return;
    const r = checkCode(theCase, state.codeInput);
    state.codeFlag = r.flag ? codeFlagText(r) : null;
    state.confirming = !r.flag;
    save(); again();
  },
  'cancel-code': () => closeModal(() => { state.confirming = false; state.codeFlag = null; again(); focusCode(); }),
  'confirm-code': () => {
    const r = checkCode(theCase, state.codeInput);
    if (r.flag) return;
    closeModal(() => {
      state.sentCode = state.codeInput;
      endGame(r.right ? 'right' : 'wrong');
    });
  },
  'home-tab': (el) => swapTo(() => { state.homeTab = el.dataset.v; state.archOpen = null; state.archDocs = []; }),
  'archive-case': (el) => { const k = el.dataset.code; state.archOpen = state.archOpen === k ? null : k; state.archDocs = []; render.keepScroll = true; render(); if (state.archOpen) growCase(); },
  power: async () => {
    if (idle && consoleOff) { if (await taken()) access = 'new'; else take(); idle = false; }
    togglePower();
  },
  'file-doc': (el) => { const p = el.dataset.p; const d = state.archDocs || []; state.archDocs = d.includes(p) ? d.filter((x) => x !== p) : [...d, p]; again(); },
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
  'file-report': () => {
    if (state.phase !== 'closed') return;
    state.fileReport = !state.fileReport;
    again();
  },
};

const replyWait = () => 700 + Math.random() * 900;
const growing = () => ({ grow: true, follow: root.querySelector('.win-term .win-body') });
const readPause = (row) => (row.matches('.tl-nova, .tl-reply') ? (row.querySelector('.tl-txt')?.textContent.length || 0) * (PACE.read || 14) + BEAT : 0);
const SKIP_CPS = 10, SKIP_MS = 1200;
let fast = null;
function cutBriefing() {
  for (const k of [...arrivals.keys()]) if (k.startsWith('note-')) arrivals.delete(k);
  notesFree = performance.now() + 1;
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
  if (!el || !root.contains(el)) {
    if (e.target.closest('.win-term') && root.querySelector('.win-term [data-field="code"]')) focusCode();
    return;
  }
  if (access && !el.dataset.act.startsWith('access')) return;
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
  if (/^[12]$/.test(e.key) && !e.target.matches('input, textarea')) { const k = root.querySelector(`.tl-keysmenu [data-key="${e.key}"]`); if (k) { e.preventDefault(); ACTIONS[k.dataset.act](k); } }
});
root.addEventListener('input', (e) => {
  if (e.target.dataset.field !== 'code') return;
  const clean = e.target.value.replace(/\D/g, '').slice(0, 3);
  if (clean !== e.target.value) e.target.value = clean;
  state.codeInput = clean;
  const show = e.target.closest('.code-type')?.querySelector('.code-show');
  if (show) show.innerHTML = codeShow(clean);
  if (state.codeFlag) { state.codeFlag = null; root.querySelectorAll('.code-flag').forEach((n) => n.remove()); }
  const b = root.querySelector('[data-act="send-code"]');
  if (b) b.disabled = !/^\d{3}$/.test(clean);
  save();
});
root.addEventListener('scroll', (e) => { if (e.target.matches?.('.win-body')) markScrolled(e.target); }, true);
wideQuery.addEventListener('change', again);
const ghost = (e, on) => {
  const key = e.pointerType === 'mouse' && e.target.closest?.('.kind-keys .chip');
  const g = key && root.querySelector('.tl-ghost');
  if (!g) return;
  if (on) g.textContent = GHOST[key.dataset.v];
  g.classList.toggle('is-on', on);
};
root.addEventListener('pointerover', (e) => ghost(e, true));
root.addEventListener('pointerout', (e) => ghost(e, false));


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
      ${c ? `<p>CASE <b>${esc(c.code)}</b> · shape ${esc(c.shape || `old ${c.style}`)}${c.visit ? '+visit' : ''} · suspects ${c.suspects.length} · liar ${esc(c.sab)}</p>
        <p class="dev-sol">${state.devShow ? `Saboteur <b>${esc(PEOPLE[c.sab].short)}</b> (report ${c.order.indexOf(c.sab) + 1}), left ${String(c.t)}′ · suspects ${c.suspects.map((p) => esc(PEOPLE[p].short)).join(' / ')} · code <b>${c.emergencyCode}</b>` : '<i>Solution hidden</i>'}</p>
        <div class="dev-row"><button type="button" data-dev="show">${state.devShow ? 'Hide' : 'Show'} solution</button>
        <button type="button" data-dev="skip">Skip briefing</button></div>
        <div class="dev-row">Timer <span data-dev-clock>${fmtClock(remaining())}</span> ×${t.speed}
          <button type="button" data-dev="pause">${t.since ? 'Pause' : 'Resume'}</button>
          <button type="button" data-dev="speed" data-v="1">×1</button><button type="button" data-dev="speed" data-v="10">×10</button><button type="button" data-dev="speed" data-v="60">×60</button>
          <button type="button" data-dev="minus">−1 min</button></div>` : '<p>No case loaded.</p>'}
      <div class="dev-row"><input name="seed" placeholder="K9-XXXX or K9-XXXX C4" value=""><button type="button" data-dev="load">Load seed</button>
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
  if (k === 'clear') {
    if (!confirm('Delete every case kept on this computer? Export them first.')) return;
    try { localStorage.removeItem(HISTORY_STORE); } catch {   }
    state.homeTab = 'cases'; state.archOpen = null;
  }
  if (k === 'new') { newGame(); return; }
  if (k === 'load') {
    const [typed, shape] = devEl.querySelector('input[name=seed]').value.trim().split(/\s+/);
    const code = normalizeCode(typed);
    if (!code || (shape && !SHAPES.includes(shape))) { devEl.querySelector('input[name=seed]').value = 'Invalid code'; return; }
    newGame(code, shape);
    return;
  }
  again();
}


initFontSwitch();
if (state.code && state.phase !== 'home') {
  state.resume = state.phase;
  state.phase = 'home';
  state.quitOpen = false;
  state.profile = null;
}
const SHELL_KEY = (wide) => `k9-shell-2-${wide ? 'wide' : 'narrow'}`;
if (!root.firstElementChild) { root.innerHTML = screen(view()); root.classList.add('is-booting'); }
function keepShell() {
  if (state.phase !== 'home' || consoleOff || !root.querySelector('.cs-deck')) return;
  const copy = root.cloneNode(true);
  copy.querySelectorAll('.cs-screen > :not(.cs-fx)').forEach((n) => n.remove());
  copy.querySelector('.cs-panel-in')?.replaceChildren();
  try { localStorage.setItem(SHELL_KEY(wideQuery.matches), copy.innerHTML); } catch {   }
}
const fd = getComputedStyle(document.documentElement).getPropertyValue('--fd').trim() || '"Jersey 10"';
Promise.race([
  Promise.all([`400 16px ${fd}`, '400 14px "IBM Plex Mono"', '500 14px "IBM Plex Mono"', '600 14px "IBM Plex Mono"'].map((x) => document.fonts.load(x))),
  new Promise((r) => { setTimeout(r, 1500); }),
]).catch(() => {}).then(async () => {
  let here = false;
  try { here = sessionStorage.getItem(TAKEN) === '1'; sessionStorage.removeItem(TAKEN); } catch {   }
  if (!here && await taken()) access = 'new'; else take();
  render();
  keepShell();
  if (DEMO && params.has('auto')) newGame();
});

if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !DEV && !DEMO) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
