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
const MOVE = { duration: 360, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }; // a window that moves (js/app.js)
const SHUT = { duration: 160, easing: 'cubic-bezier(0.55, 0, 0.9, 0.4)' }; // a window that shuts (js/winfx.js)
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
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
    await g.animate([{ transform: 'none', filter: 'none' }, { transform: 'scaleY(0.04)', filter: 'brightness(2.2)' }], SHUT).finished;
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
  if (grow === 'reopen') await shutWindow(win);
  const next = document.createElement('template');
  next.innerHTML = L(archV(ARCH_OPEN));
  frame.querySelector('main.screen').replaceWith(next.content.querySelector('main.screen'));
  win = frame.querySelector('.win-archive');
  const body = win.querySelector('.win-body');
  const dy = y0 - inScreen(win, scr).y;
  if (ghost && title === 'fade') ghost.animate([{ opacity: 1 }, { opacity: 0, offset: 0.75 }, { opacity: 0 }], { duration: 360, fill: 'forwards' }).finished.then(() => ghost.remove());
  if (ghost && title === 'push') ghost.animate([{ transform: 'none' }, { transform: `translateY(${-dy}px)` }], { ...MOVE, fill: 'forwards' }).finished.then(() => ghost.remove());
  if (grow === 'reopen') { win.classList.add('win-arrive'); typeWindow(win); return; }
  if (grow === 'jump') { if (title === 'push') win.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], MOVE); return; }
  // the window rises to its place with the height it had, then gets longer
  if (grow === 'stretch') {
    const h1 = win.offsetHeight;
    body.style.visibility = 'hidden';
    win.style.height = `${h0}px`;
    await win.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], MOVE).finished;
    await win.animate([{ height: `${h0}px` }, { height: `${h1}px` }], { duration: 420, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }).finished;
    win.style.height = '';
    body.style.visibility = '';
    typeNodes([body.querySelector('.arch-open')]);
    return;
  }
  // 'type': each part of the case is there only when it is written, and the window grows with it
  const parts = [...win.querySelectorAll('.arch-open .file-sum > div, .arch-open .docs > .doc-row, .arch-open .file-report > .sol-sec')];
  const boxes = [...new Set(parts.map((p) => p.parentElement))];
  parts.forEach((p) => { p.style.display = 'none'; });
  boxes.forEach((b) => { b.style.display = 'none'; });
  await win.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], MOVE).finished;
  for (const p of parts) {
    p.parentElement.style.display = '';
    p.style.display = '';
    await wait(typeNodes([p], { max: 420 }).ms + 40);
  }
}
// the console switched off on the empty console ('off': its windows shut, the screen goes out as an old screen does, to
// a line and a point, the panel and the LEDs go dark; touched again, it lights up as when the page opens) or touched
// as a key that is off ('buzz')
async function powerKey(frame, way) {
  const key = frame.querySelector('.cs-power');
  key.animate([{ transform: 'translateY(3px)' }, { transform: 'translateY(3px)', offset: 0.7 }, { transform: 'none' }], 260);
  if (way === 'buzz') {
    key.animate([0, -4, 4, -3, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })), 300);
    const scr = frame.querySelector('.cs-screen');
    const t = document.createElement('div'); t.className = 'cs-toast'; t.setAttribute('role', 'status'); t.textContent = 'POWER: no case open.';
    scr.append(t);
    await wait(2000); t.remove();
    return;
  }
  const wins = [...frame.querySelectorAll('.screen-live .win')];
  await titleGoes(frame, 'shut');
  await Promise.all(wins.map((w, i) => wait(i * 70).then(() => shutWindow(w))));
  // the glass goes out as an old screen does: dark closes in from above and below to a bright line, the line to a point
  const scr = frame.querySelector('.cs-screen');
  const off = document.createElement('div');
  off.style.cssText = 'position:absolute;inset:0;z-index:5;pointer-events:none';
  const lid = (edge) => { const d = document.createElement('div'); d.style.cssText = `position:absolute;left:0;right:0;${edge}:0;height:0;background:#020406`; off.append(d); return d; };
  const top = lid('top'), bottom = lid('bottom');
  const line = document.createElement('div');
  line.style.cssText = 'position:absolute;left:0;right:0;top:calc(50% - 1px);height:2px;background:#dffcff;box-shadow:0 0 10px 2px rgba(67,217,210,.8);opacity:0';
  off.append(line);
  scr.append(off);
  await Promise.all([top, bottom].map((d) => d.animate([{ height: '0' }, { height: 'calc(50% - 1px)' }], { duration: 170, easing: 'ease-in', fill: 'forwards' }).finished));
  line.style.opacity = '1';
  await line.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0.004)' }], { duration: 160, easing: 'ease-in', fill: 'forwards' }).finished;
  await line.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }).finished;
  const dark = [...frame.querySelectorAll('.cs-panel-in, .cs-led, .cs-power svg')];
  dark.forEach((d) => d.animate([{ opacity: 1, filter: 'none' }, { opacity: 0.2, filter: 'grayscale(1) brightness(0.5)' }], { duration: 200, fill: 'forwards' }));
  await wait(1600);
  // touched again: on, as at the page's opening
  key.animate([{ transform: 'translateY(3px)' }, { transform: 'translateY(3px)', offset: 0.7 }, { transform: 'none' }], 260);
  dark.forEach((d) => d.getAnimations().forEach((a) => a.cancel()));
  off.remove();
  const t = frame.querySelector('.home-title'); if (t) t.style.visibility = '';
  powerOn(frame);
  frame.querySelectorAll('.screen-live .win').forEach((w) => { w.style.visibility = ''; w.classList.remove('win-arrive'); void w.offsetWidth; w.classList.add('win-arrive'); typeWindow(w); });
  if (t) typeNodes([t]);
  await wait(1200);
}
// the oxygen with more cells: n cells, the same share of them lit
const cells = (n, gap) => (el) => el.querySelectorAll('[data-meter]').forEach((m) => {
  const share = m.querySelectorAll('.on').length / m.children.length;
  m.innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i < Math.ceil(share * n) ? 'on' : ''}"></i>`).join('');
  m.style.gap = gap;
});
// notches of a fixed width (w px, gap px between them), as many as the bar holds
const fit = (w, gap) => (el) => el.querySelectorAll('[data-meter]').forEach((m) => {
  const n = Math.max(1, Math.floor((m.offsetWidth + gap) / (w + gap)));
  cells(n, `${gap}px`)(el);
  m.querySelectorAll('i').forEach((i) => { i.style.flex = `0 0 ${w}px`; });
  m.style.justifyContent = 'space-between';
});
const O2 = 7 * 60000 + 42000; // the oxygen left in these frames
const o2L = () => L(live({ tab: 'map', log: LOG1 }, { ...G, remainingMs: O2 }));
const o2P = () => P(live({ tab: 'ask', log: LOG1 }, { ...G, remainingMs: O2 }));
const problems = [
  {
    id: 'titolo',
    title: 'Aprendo un caso dell\'archivio, il titolo se ne va',
    text: `<p><q>mi dà fastidio che Mission Control, quando io apro un caso nell'archivio, mi scompare lentamente sopra la finestra dell'archivio. Trova un altro modo di far sparire questa dannata scritta.</q></p>
      <p>Oggi la finestra sale in cima e il titolo sfuma sul posto, sopra di lei. Qui la finestra si allunga come oggi, di colpo: cambia solo il titolo (la finestra è il problema #2). A: il titolo si chiude in una riga, come una finestra, e poi la finestra sale. B: il titolo si cancella dall'ultima lettera, come in un terminale, e poi la finestra sale. C: il titolo sale insieme alla finestra ed esce dallo schermo, senza sfumare. La mia posizione: C, perché è un solo movimento e i due non si sovrappongono mai.</p>`,
    screens: [
      shotPlay(L(archV()), 'Oggi · Sfuma sopra la finestra', (el) => playOnce(el, (f) => openCase(f, 'fade', 'jump'))),
      shotPlay(L(archV()), 'A · Si chiude in una riga, poi la finestra sale', (el) => playOnce(el, (f) => openCase(f, 'shut', 'jump'))),
      shotPlay(L(archV()), 'B · Si cancella dall\'ultima lettera, poi la finestra sale', (el) => playOnce(el, (f) => openCase(f, 'erase', 'jump'))),
      shotPlay(L(archV()), 'C · Sale con la finestra ed esce dallo schermo', (el) => playOnce(el, (f) => openCase(f, 'push', 'jump'))),
      shotPlay(P(archV()), 'C · Telefono', (el) => playOnce(el, (f) => openCase(f, 'push', 'jump'))),
    ],
    options: [
      { key: 'A', label: 'A · Si chiude in una riga' },
      { key: 'B', label: 'B · Si cancella lettera per lettera' },
      { key: 'C', label: 'C · Sale con la finestra ed esce', rec: true },
    ],
  },
  {
    id: 'apertura',
    title: 'Aprendo un caso dell\'archivio, la finestra si allunga',
    text: `<p><q>quando apro un caso, questa si allunga super velocemente ed è brutto. Molto, molto brutto.</q></p>
      <p>Oggi la finestra prende tutta la sua altezza in un solo fotogramma. Qui il titolo se ne va come in C del problema #1. A: la finestra sale con l'altezza che aveva, poi si allunga una riga alla volta mentre il caso viene scritto, come gli appunti del caso (<q>si deve allungare solo quando scrive</q>). B: la finestra si chiude in una riga e si riapre in cima già lunga, come una finestra che arriva. C: la cornice vuota si allunga in un tempo che si vede, poi il caso viene scritto. La mia posizione: A, perché la finestra si allunga per quello che ci viene scritto, come già fanno gli appunti.</p>`,
    screens: [
      shotPlay(L(archV()), 'Oggi · Tutta l\'altezza di colpo', (el) => playOnce(el, (f) => openCase(f, 'fade', 'jump'))),
      shotPlay(L(archV()), 'A · Si allunga mentre il caso viene scritto', (el) => playOnce(el, (f) => openCase(f, 'push', 'type'), 2200)),
      shotPlay(L(archV()), 'B · Si chiude e si riapre già lunga', (el) => playOnce(el, (f) => openCase(f, 'push', 'reopen'))),
      shotPlay(L(archV()), 'C · La cornice vuota si allunga, poi il caso viene scritto', (el) => playOnce(el, (f) => openCase(f, 'push', 'stretch'))),
      shotPlay(P(archV()), 'A · Telefono', (el) => playOnce(el, (f) => openCase(f, 'push', 'type'), 2200)),
    ],
    options: [
      { key: 'A', label: 'A · Si allunga mentre scrive', rec: true },
      { key: 'B', label: 'B · Si chiude e si riapre lunga' },
      { key: 'C', label: 'C · La cornice si allunga, poi scrive' },
    ],
  },
  {
    id: 'spegnimento',
    title: 'Il pulsante di spegnimento a console vuota',
    text: `<p><q>Quando premo il pulsante di spegnimento non accade niente. Non so cosa dovrebbe accadere, però qualcosa.</q> · <q>Funziona quando un caso è aperto.</q></p>
      <p>Durante un caso chiede conferma e chiude il caso; a console vuota oggi è spento. A: la console si spegne: le finestre si chiudono, lo schermo si spegne come un vecchio schermo (una riga, poi un punto), il pannello e le spie si scuriscono; toccato di nuovo, si riaccende come all'apertura della pagina. B: fa come un tasto spento: vibra e un messaggio dice <b>«POWER: no case open.»</b>, sul modello di «ARCHIVE: no closed cases yet.». La mia posizione: A, perché un pulsante di accensione che si comporta da tasto rotto non convince; il costo è uno stato nuovo, la console spenta, e la chiamata di NOVA che riparte quando si riaccende.</p>`,
    screens: [
      shotPlay(L(archV()), 'A · Si spegne, poi si riaccende', (el) => playOnce(el, (f) => powerKey(f, 'off'), 400)),
      shotPlay(P(archV()), 'A · Telefono', (el) => playOnce(el, (f) => powerKey(f, 'off'), 400)),
      shotPlay(L(archV()), 'B · Vibra, e un messaggio dice perché', (el) => playOnce(el, (f) => powerKey(f, 'buzz'), 200)),
    ],
    options: [
      { key: 'A', label: 'A · Si spegne e si riaccende', rec: true },
      { key: 'B', label: 'B · Vibra con un messaggio' },
    ],
  },
  {
    id: 'ossigeno',
    title: 'Tacche più fitte nella barra dell\'ossigeno',
    text: `<p><q>Le tacche dell'ossigeno, secondo me, dovrebbero essere di più. Mi sembra poco fitto, nel senso... Sono troppo blocchi grandi questi.</q></p>
      <p>Oggi sono 20 tacche, una ogni 30 secondi, ma la barra è larga quanto lo spazio che trova: misurate nel gioco, una tacca è larga 42 px su uno schermo di 1920, 10 px a 1280, 3 px su un telefono, 2 px a 1024. Un numero fisso di tacche va bene su uno schermo e non su un altro. A: 40 tacche, una ogni 15 secondi, ma sul telefono restano 20 perché 40 non ci stanno. B: tacche sottili sempre della stessa larghezza (4 px, distanti 2 px), tante quante ne stanno: circa 42 a 1280, 149 a 1920, 17 sul telefono. C: come B ma ancora più sottili (2 px, distanti 1 px), quasi una riga continua. La mia posizione: B, perché è fitta uguale su ogni schermo; il costo è che una tacca non vale più un numero fisso di secondi (il tempo esatto resta scritto accanto).</p>`,
    screens: [
      shot(o2L(), 'Oggi · 20 tacche'),
      shot(o2L(), 'A · 40 tacche', [], cells(40, '2px')),
      shot(o2L(), 'B · Larghe 4 px, tante quante ne stanno', [], fit(4, 2)),
      shot(o2L(), 'C · Larghe 2 px', [], fit(2, 1)),
      shot(o2P(), 'Telefono · Oggi'),
      shot(o2P(), 'Telefono · A · Restano 20'),
      shot(o2P(), 'Telefono · B', [], fit(4, 2)),
      shot(o2P(), 'Telefono · C', [], fit(2, 1)),
    ],
    options: [
      { key: 'A', label: 'A · 40 tacche (20 sul telefono)' },
      { key: 'B', label: 'B · Larghe 4 px, tante quante ne stanno', rec: true },
      { key: 'C', label: 'C · Larghe 2 px, quasi una riga' },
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
  id: 'kepler-9-2026-11-30w', title: 'NOVA // Kepler-9 Sabotage · da decidere, 2026-11-30', problems, onScreen, archive: 'mocks.html',
}));
