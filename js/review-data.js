// What is still to decide on NOVA, one problem at a time (review.html; the layout is review/review.js, the same in
// every project of David's). What is decided goes to the archive of the boards, mocks.html. The screens are the
// game's own, drawn by the same functions as the game and the archive (js/mocks.js); where a proposal changes only a
// text, the screen of today is drawn and that text is changed on it (fix()).
import { mountReview } from '../review/review.js';
import { generateCase } from './generator.js';
import { BRIEFING_DONE, endingBeats } from './texts.js';
import { phone, laptop, chosen, liveState, BASE, HELD, ARCH2, LOG1, LOG2 } from './mocks.js';
import { shutWindow, typeNodes, typeWindow } from './winfx.js';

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
// a key that is off, touched: it buzzes and the console says which (proposal)
const buzz = (el, v, text) => {
  const k = [...el.querySelectorAll('.cs-pi')].find((p) => p.dataset.v === v || p.textContent.trim().toLowerCase() === v);
  if (!k) return;
  k.classList.remove('is-buzz'); void k.offsetWidth; k.classList.add('is-buzz');
  k.addEventListener('animationend', () => k.classList.remove('is-buzz'), { once: true });
  const scr = el.querySelector('.cs-screen');
  scr.querySelector('.cs-toast')?.remove();
  const t = document.createElement('div'); t.className = 'cs-toast'; t.setAttribute('role', 'status'); t.textContent = text;
  scr.append(t);
  setTimeout(() => t.remove(), 2000);
};

// ---------- round of 2026-11-30, his notes after playing again ----------

// The archive of the empty console, as the game draws it; open: the case opened in it
const ARCH_OPEN = ARCH2[1].code;
const archV = (open = null) => home({ ...G, cases: { style: 'key', tab: 'archive', archive: ARCH2, expand: open, docs: open ? [] : null, docStyle: 'rows', reportDirect: true, status: 'closed', fileC: open ? generateCase(open) : null } });
// K: how many times slower a play runs (a screen in slow motion shows how the steps follow each other)
let K = 1;
const slowly = (k, run) => (f) => { K = k; return run(f).finally(() => { K = 1; }); };
const MOVE = () => ({ duration: 360 * K, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }); // a window that moves (js/app.js)
const SHUT = () => ({ duration: 160 * K, easing: 'cubic-bezier(0.55, 0, 0.9, 0.4)' }); // a window that shuts (js/winfx.js)
const wait = (ms) => new Promise((r) => setTimeout(r, ms * K));
// where an element stands inside the screen, in the screen's own pixels (the frame is scaled in the review)
const inScreen = (e, scr) => { let x = 0, y = 0; for (let n = e; n && n !== scr; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; } return { x, y }; };
// a frame plays once, then is put back as it was
function playOnce(el, run, back = 2600) {
  const frame = el.querySelector('.mock-frame');
  if (!frame || frame.dataset.busy) return;
  frame.dataset.busy = '1';
  const before = frame.innerHTML;
  run(frame).then(() => wait(back)).then(() => { frame.innerHTML = before; delete frame.dataset.busy; });
}
// the title goes: 'fade' (today: it fades where it is, over the window), 'shut' (it closes to a line, as a window does),
// 'erase' (it is deleted from its last letter), 'push' (it goes up with the window and out of the screen, unfaded)
async function titleGoes(frame, way, dy = 0) {
  const scr = frame.querySelector('.cs-screen');
  const t = frame.querySelector('.home-title');
  if (!t) return null;
  const at = inScreen(t, scr);
  const g = t.cloneNode(true);
  Object.assign(g.style, { position: 'absolute', left: `${at.x}px`, top: `${at.y}px`, width: `${t.offsetWidth}px`, margin: '0', pointerEvents: 'none', zIndex: '3' });
  scr.append(g);
  t.style.visibility = 'hidden';
  if (way === 'shut') {
    await g.animate([{ transform: 'none', filter: 'none' }, { transform: 'scaleY(0.04)', filter: 'brightness(2.2)' }], SHUT()).finished;
    g.remove();
  } else if (way === 'erase') {
    const texts = []; const walk = (n) => n.childNodes.forEach((c) => (c.nodeType === 3 ? texts.push(c) : walk(c))); walk(g);
    for (let i = texts.length - 1; i >= 0; i--) {
      while (texts[i].nodeValue.trim().length) { texts[i].nodeValue = texts[i].nodeValue.replace(/\S\s*$/, ''); await wait(24); }
    }
    g.remove();
  } else return g; // 'fade' and 'push' go with the window: moved by whoever moves it
  return null;
}
// a case of the archive opens. title: how the title goes; grow: how the window gets its new height —
// 'jump' (today: at once), 'type' (it grows a line at a time as the case is written), 'reopen' (it shuts to its line and
// opens again at its new height, as a window that comes), 'stretch' (its empty frame gets longer, then it is written)
async function openCase(frame, title, grow) {
  const scr = frame.querySelector('.cs-screen');
  let win = frame.querySelector('.win-archive');
  const y0 = inScreen(win, scr).y, h0 = win.offsetHeight;
  if (title === 'shut' || title === 'erase') await titleGoes(frame, title);
  const ghost = title === 'fade' || title === 'push' ? await titleGoes(frame, title) : null;
  if (grow === 'reopen') await shutWindow(win, { ms: 160 * K });
  const next = document.createElement('template');
  next.innerHTML = L(archV(ARCH_OPEN));
  frame.querySelector('main.screen').replaceWith(next.content.querySelector('main.screen'));
  win = frame.querySelector('.win-archive');
  const body = win.querySelector('.win-body');
  const dy = y0 - inScreen(win, scr).y;
  if (ghost && title === 'fade') ghost.animate([{ opacity: 1 }, { opacity: 0, offset: 0.75 }, { opacity: 0 }], { duration: 360 * K, fill: 'forwards' }).finished.then(() => ghost.remove());
  if (ghost && title === 'push') ghost.animate([{ transform: 'none' }, { transform: `translateY(${-dy}px)` }], { ...MOVE(), fill: 'forwards' }).finished.then(() => ghost.remove());
  if (grow === 'reopen') { win.style.animationDuration = `${0.38 * K}s`; win.classList.add('win-arrive'); const ms = typeWindow(win, { cps: 150 / K, max: 1100 * K }).ms; await wait(380); await new Promise((r) => setTimeout(r, ms)); return; }
  if (grow === 'jump') { if (title === 'push') win.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], MOVE()); return; }
  // the window rises to its place with the height it had, then gets longer
  if (grow === 'stretch') {
    const h1 = win.offsetHeight;
    const part = body.querySelector('.arch-open');
    part.style.visibility = 'hidden'; // (the list stays; the room of the case is empty until it is written)
    Object.assign(win.style, { height: `${h0}px`, overflow: 'hidden' });
    await win.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], MOVE()).finished;
    await win.animate([{ height: `${h0}px` }, { height: `${h1}px` }], { duration: 420 * K, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }).finished;
    Object.assign(win.style, { height: '', overflow: '' });
    part.style.visibility = '';
    await new Promise((r) => setTimeout(r, typeNodes([part], { cps: 150 / K, max: 1100 * K }).ms));
    return;
  }
  // 'type': each part of the case is there only when it is written, and the window grows with it
  const parts = [...win.querySelectorAll('.arch-open .file-sum > div, .arch-open .docs > .doc-row, .arch-open .file-report > .sol-sec')];
  const boxes = [...new Set(parts.map((p) => p.parentElement))];
  parts.forEach((p) => { p.style.display = 'none'; });
  boxes.forEach((b) => { b.style.display = 'none'; });
  await win.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], MOVE()).finished;
  for (const p of parts) {
    p.parentElement.style.display = '';
    p.style.display = '';
    await wait(typeNodes([p], { cps: 150 / K, max: 420 * K }).ms + 40);
  }
}
// The console switched off on the empty console (second round, «A · Si spegne e si riaccende» corrected after «quando si
// spegne lo schermo rimane una riga sottile al centro e rimane un fantasma dei pulsanti. poi la scritta MISSION CONTROL
// non è stato approvato che scompare come riga»): its windows shut; the glass, with the title still on it, goes out as an
// old screen does, dark closing in from above and below to a bright line, the line to a point, then nothing; the words
// of the panel go out with it and the LEDs turn off. Touched again, it lights up as when the page opens.
async function powerOff(frame) {
  const key = frame.querySelector('.cs-power');
  const press = () => key.animate([{ transform: 'translateY(3px)' }, { transform: 'translateY(3px)', offset: 0.7 }, { transform: 'none' }], 260);
  press();
  await Promise.all([...frame.querySelectorAll('.screen-live .win')].map((w, i) => wait(i * 70).then(() => shutWindow(w, { ms: 160 * K }))));
  const scr = frame.querySelector('.cs-screen');
  const off = document.createElement('div');
  off.style.cssText = 'position:absolute;inset:0;z-index:5;pointer-events:none';
  const lid = (edge) => { const d = document.createElement('div'); d.style.cssText = `position:absolute;left:0;right:0;${edge}:0;height:0;background:#020406`; off.append(d); return d; };
  const top = lid('top'), bottom = lid('bottom');
  const line = document.createElement('div');
  line.style.cssText = 'position:absolute;left:0;right:0;top:calc(50% - 1px);height:2px;background:#dffcff;box-shadow:0 0 10px 2px rgba(67,217,210,.8);opacity:0';
  off.append(line);
  scr.append(off);
  await Promise.all([top, bottom].map((d) => d.animate([{ height: '0' }, { height: '50%' }], { duration: 170 * K, easing: 'ease-in', fill: 'forwards' }).finished));
  line.style.opacity = '1';
  // the words and the LEDs go out with the glass, nothing of them is left
  const words = [...frame.querySelectorAll('.cs-pi')];
  const leds = [...frame.querySelectorAll('.cs-led, .cs-power svg')];
  words.forEach((w) => w.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160 * K, fill: 'forwards' }));
  leds.forEach((d) => d.animate([{ filter: 'none' }, { filter: 'grayscale(1) brightness(0.35)' }], { duration: 160 * K, fill: 'forwards' }));
  await line.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0.004)' }], { duration: 160 * K, easing: 'ease-in', fill: 'forwards' }).finished;
  await line.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220 * K, fill: 'forwards' }).finished;
  await wait(1600);
  // touched again: on, as at the page's opening
  press();
  [...words, ...leds].forEach((d) => d.getAnimations().forEach((a) => a.cancel()));
  off.remove();
  frame.querySelectorAll('.home-title').forEach((h) => typeNodes([h], { cps: 150 / K, max: 1100 * K }));
  powerOn(frame);
  frame.querySelectorAll('.screen-live .win').forEach((w) => { w.style.visibility = ''; w.classList.remove('win-arrive'); void w.offsetWidth; w.style.animationDuration = `${0.38 * K}s`; w.classList.add('win-arrive'); typeWindow(w, { cps: 150 / K, max: 1100 * K }); });
  await wait(1200);
}
const problems = [
  {
    id: 'apertura',
    title: 'Aprendo un caso dell\'archivio, la finestra si allunga',
    text: `<p><q>quando apro un caso, questa si allunga super velocemente ed è brutto. Molto, molto brutto.</q> · <q>boh come interagisce la decisione prcedente con questa?</q></p>
      <p>Con il titolo deciso (sale con la finestra ed esce), in A e in C la finestra sale con l'altezza che ha, la lista dei casi, e porta fuori il titolo; arrivata in cima, in A si allunga una riga alla volta mentre il caso viene scritto, in C la cornice vuota si allunga fino in fondo e poi il caso viene scritto. In B la finestra non sale: si chiude dove sta e si riapre in cima già lunga, quindi il titolo sale da solo, senza una finestra che lo porti. Ogni proposta c'è due volte, la seconda tre volte più lenta per vedere i passi. La mia posizione resta A; C regge allo stesso modo con il titolo.</p>`,
    screens: [
      shotPlay(L(archV()), 'A · Sale, porta fuori il titolo, poi si allunga mentre scrive', (el) => playOnce(el, (f) => openCase(f, 'push', 'type'), 2200)),
      shotPlay(L(archV()), 'A · Tre volte più lento', (el) => playOnce(el, slowly(3, (f) => openCase(f, 'push', 'type')), 700)),
      shotPlay(L(archV()), 'B · Si chiude dove sta, il titolo sale da solo, si riapre in cima', (el) => playOnce(el, (f) => openCase(f, 'push', 'reopen'))),
      shotPlay(L(archV()), 'B · Tre volte più lento', (el) => playOnce(el, slowly(3, (f) => openCase(f, 'push', 'reopen')), 700)),
      shotPlay(L(archV()), 'C · Sale, porta fuori il titolo, la cornice si allunga, poi scrive', (el) => playOnce(el, (f) => openCase(f, 'push', 'stretch'))),
      shotPlay(L(archV()), 'C · Tre volte più lento', (el) => playOnce(el, slowly(3, (f) => openCase(f, 'push', 'stretch')), 700)),
      shotPlay(P(archV()), 'A · Telefono', (el) => playOnce(el, (f) => openCase(f, 'push', 'type'), 2200)),
      shotPlay(P(archV()), 'C · Telefono', (el) => playOnce(el, (f) => openCase(f, 'push', 'stretch'))),
    ],
    options: [
      { key: 'A', label: 'A · Si allunga mentre scrive', rec: true },
      { key: 'B', label: 'B · Si chiude e si riapre lunga' },
      { key: 'C', label: 'C · La cornice si allunga, poi scrive' },
    ],
  },
  {
    id: 'spegnimento',
    title: 'Lo spegnimento a console vuota, corretto',
    text: `<p><q>quando si spegne lo schermo rimane una riga sottile al centro e rimane un fantasma dei pulsanti. poi la scritta MISSION CONTROL non è stato approvato che scompare come riga.</q></p>
      <p>Corretto: alla fine lo schermo è tutto scuro, senza la riga al centro; le voci del pannello si spengono del tutto con lo schermo, e si spengono le spie; il titolo non ha più un'uscita sua, resta sullo schermo e si spegne con lui, nella riga e poi nel punto. Le finestre si chiudono prima, come al primo giro. Toccato di nuovo, il pulsante riaccende la console come all'apertura della pagina.</p>`,
    screens: [
      shotPlay(L(archV()), 'Si spegne, poi si riaccende', (el) => playOnce(el, (f) => powerOff(f), 400)),
      shotPlay(L(archV()), 'Tre volte più lento', (el) => playOnce(el, slowly(3, (f) => powerOff(f)), 400)),
      shotPlay(P(archV()), 'Telefono', (el) => playOnce(el, (f) => powerOff(f), 400)),
    ],
    options: [
      { key: 'A', label: 'A · Così', rec: true },
      { key: 'B', label: 'B · Da correggere ancora (scrivi nei commenti)' },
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
  id: 'kepler-9-2026-11-30x', title: 'NOVA // Kepler-9 Sabotage · da decidere, 2026-11-30', problems, onScreen, archive: 'mocks.html',
}));
