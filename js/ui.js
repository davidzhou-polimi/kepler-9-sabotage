// Screens as pure functions: (view) -> HTML string. Used by the game (app.js) and by mocks.html.
// view = { state, c (case), wide, remainingMs, dev }

import { CREW, PEOPLE, MOD_NAME, HATCH_NAME, HATCHES, MODULES, GRID, fmtTime } from './generator.js';
import { BRIEFING, BRIEFING_PARTS, BRIEFING_DONE, briefingAt, ENDINGS, endingBeats, ANSWERS, PROFILES, renderReport, questionText, solutionText } from './texts.js';
import { portrait } from './portraits.js';
import { consoleScreen } from './console.js';

export const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

export const MAX_QUESTIONS = 2;
export const OXYGEN_MS = 10 * 60 * 1000;

// ---------- building blocks ----------

// bar: what stands at the right of the title (the way to the other view of a window, proposals)
export function win(title, body, { cls = '', tone = '', id = '', bar = '' } = {}) {
  return `<section class="win ${tone ? `win-${tone}` : ''} ${cls}" ${id ? `id="${id}"` : ''}>
    <header class="win-bar"><h2 class="win-title">${title}</h2>${bar}
      <span class="win-ctl" aria-hidden="true"><i class="ctl ctl-min"></i><i class="ctl ctl-max"></i><i class="ctl ctl-close"></i></span>
    </header>
    <div class="win-body">${body}</div>
  </section>`;
}

export const btn = (label, act, { cls = '', attrs = '', disabled = false } = {}) =>
  `<button type="button" class="btn ${cls}" data-act="${act}" ${attrs} ${disabled ? 'disabled' : ''}><span>${label}</span></button>`;

// a line that starts with the prompt mark gets class "pl": when it wraps, the next lines start under its text
const log = (lines, cls = '') => `<div class="log ${cls}">${lines.map((l) => `<p${/^(&gt;|<span class="prompt">)/.test(l) ? ' class="pl"' : ''}>${l}</p>`).join('')}</div>`;

export function fmtClock(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function warningIcon() {
  // pixel warning triangle
  const rows = [
    '.......kk.......', '......kkkk......', '......k..k......', '.....kk..kk.....', '.....k.kk.k.....',
    '....kk.kk.kk....', '....k..kk..k....', '...kk..kk..kk...', '...k...kk...k...', '..kk........kk..',
    '..k....kk....k..', '.kk....kk....kk.', '.kkkkkkkkkkkkkk.',
  ];
  let r = '';
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'k') r += `<rect x="${x}" y="${y}" width="1.02" height="1.02"/>`; }));
  return `<svg class="warn-icon" viewBox="0 0 16 13" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`;
}

// ---------- crew ----------

export function crewCard(c, p, { asButton = true } = {}) {
  const P = PEOPLE[p];
  const num = c.order.indexOf(p) + 1;
  const tagName = asButton ? 'button' : 'div';
  const attrs = asButton ? `type="button" data-act="profile" data-p="${p}" aria-label="Profile of ${esc(P.name)}"` : '';
  return `<${tagName} class="idcard" ${attrs}>
    <div class="idcard-left">
      <div class="idcard-photo">${portrait(p)}</div>
      <div class="idcard-name">${P.short.toUpperCase()}</div>
    </div>
    <div class="idcard-right">
      <div class="idcard-role"><span aria-hidden="true">{</span><span>${esc(P.role)}</span><span aria-hidden="true">}</span></div>
      <dl class="idcard-list">
        <div><dt>NAME_</dt><dd>${esc(P.name)}</dd></div>
        <div><dt>ROLE_</dt><dd>${esc(P.role)}</dd></div>
        <div><dt>ID_</dt><dd>${P.id}</dd></div>
      </dl>
      <div class="idcard-num">REPORT <b>${String(num).padStart(2, '0')}</b></div>
    </div>
  </${tagName}>`;
}

export function reportBlock(c, p) {
  const num = c.order.indexOf(p) + 1;
  const machine = !PEOPLE[p].human;
  return `<article class="report">
    ${crewCard(c, p)}
    <div class="report-text ${machine ? 'is-machine' : ''}"><span class="report-num">${num}.</span> ${esc(renderReport(c, p))}</div>
  </article>`;
}

// Report block proposals (mocks only until one is chosen): the report text leads, the data follows.
//   lead:  number, small portrait and name in one row above the text
//   sheet: the report as a light document; who wrote it comes after the text, as a signature
//   tag:   a small ID-card fragment (portrait + name bar) beside the text
// After the group's printed crew cards (proposals, mocks only until one is chosen):
//   crew:     the report on a crew card: dark, cyan frame with cut corners; the text first, then who wrote it as on
//             the card (portrait, name, role, ID), with the card's PERSONNEL FILE line as the way to the profile
//   crewsign: today's light sheet, signed with a small crew card
//   crewtop:  the crew card first, as printed, then the text
//   crewwin:  no frame inside a frame: each report is a window of its own, titled REPORT 01, with the crew card
//             first and then the text; there is no CREW REPORTS window around them
const reportName = (c, p) => `REPORT ${String(c.order.indexOf(p) + 1).padStart(2, '0')}: ${esc(PEOPLE[p].short.toUpperCase())}`;
function reportAlt(c, p, style, { open = null, closed = '' } = {}) {
  const P = PEOPLE[p];
  const n = String(c.order.indexOf(p) + 1).padStart(2, '0');
  const body = `<p class="rep-body ${P.human ? '' : 'is-machine'}">${esc(renderReport(c, p))}</p>`;
  // role, separator and ID never break apart: a line never ends up holding only "ID 55"
  const meta = `${esc(P.role.toUpperCase()).replace(/ /g, '&nbsp;')}&nbsp;·&nbsp;ID&nbsp;${P.id}`;
  const who = `<span class="rep-who"><b class="rep-name">${esc(P.name.toUpperCase())}</b><span class="rep-meta">${meta}</span></span>`;
  const prof = `type="button" data-act="profile" data-p="${p}" aria-label="Profile of ${esc(P.name)}"`;
  // A report read again inside an archived case, in the archive's own style: no card and no portrait (2026-11-28, on
  // the crew card shown there: «nei casi dell'archivio, siccome è già tutto molto schematico, ha senso che la scheda
  // dei report sia diversa, matching lo stile dell'archivio»). Proposals, mocks only until one is chosen:
  //   rows: who wrote it as the fields of the crew card (NAME_, ROLE_, ID_), as the sheet of the case is written
  //   line: who wrote it on one line, as under the reports written as a document
  if (style === 'rows') return `<div class="rep rep-file"><dl class="notes file-who"><div><dt>NAME_</dt><dd>${esc(P.name)}</dd></div><div><dt>ROLE_</dt><dd>${esc(P.role)}</dd></div><div><dt>ID_</dt><dd>${P.id}</dd></div></dl>${body}</div>`;
  if (style === 'line') return `<div class="rep rep-file"><p class="file-by"><b>${esc(P.name.toUpperCase())}</b> · ${meta}</p>${body}</div>`;
  if (style === 'crew' || style === 'crewsign' || style === 'crewtop' || style === 'crewwin' || style === 'doc') {
    const id = `<button class="crew-id" ${prof}>
        <span class="crew-photo">${portrait(p)}</span>
        <span class="crew-who"><b class="crew-name">${esc(P.short.toUpperCase())}</b><span class="crew-role">${esc(P.role)}</span><span class="crew-chip">ID ${P.id}</span></span>
        <span class="crew-file">PERSONNEL FILE</span>
      </button>`;
    if (style === 'crewsign') return `<article class="rep rep-sheet"><div class="sheet-top">REPORT <b>${n}</b></div>${body}${id}</article>`;
    // doc: no frame at all, for a report opened inside the file of a closed case: who wrote it, then the text
    if (style === 'doc') return `<div class="rep rep-doc">${id}${body}</div>`;
    if (style === 'crewwin') {
      // a report is a small window that opens and closes (open: the list of the open ones; null = all open)
      const isOpen = !open || open.includes(p);
      // its name, the same in its title and where NOVA attaches it (2026-11-25: «REPORT 01 · MIRA> "REPORT 01: MIRA",
      // e "REPORT 01" > "REPORT 01: MIRA"»)
      const name = reportName(c, p);
      const toggle = `<button type="button" class="rep-toggle" data-act="toggle-report" data-p="${p}" aria-expanded="${isOpen}" aria-label="${isOpen ? 'Close' : 'Open'} report ${n}">${isOpen ? '&minus;' : '+'}</button>`;
      // the mark that opens and closes stands at the bottom right: beside who wrote it when the report is
      // closed, after the text when it is open (2026-11-25: «il più ad esempio lo terrei in basso»)
      if (isOpen) return win(name, `${id}${body}<div class="rep-foot">${toggle}</div>`, { cls: 'win-report rep' });
      // closed, a report is only its name and the mark that opens it; the whole strip opens it
      // (2026-11-25: «immaginavo una cosa molto più compatta, con meno dettagli, es. solo report 1, report 2»)
      const opens = `type="button" data-act="toggle-report" data-p="${p}" aria-expanded="false" aria-label="Open report ${n}"`;
      // closed, a report is a plain strip with cut corners and no tab (decided 2026-11-25, after «per i report
      // compressi è orrenda quella roba lì»). The drawings it was chosen among stay for the record: tab = the window's
      // tab squeezed into one line; line = a line of text, as an attachment in NOVA's channel; chip = the tab alone
      if (closed === 'line') return `<button class="rep-line" ${opens}><i>+</i> ${name}</button>`;
      if (closed === 'chip') return `<button class="rep-chip" ${opens}><b class="win-title">${name}</b><i>+</i></button>`;
      return win(name, `<button class="rep-cover" ${opens}><i>+</i></button>`, { cls: `win-report rep is-closed ${closed === 'tab' ? '' : 'is-bar'}` });
    }
    const top = `<div class="crew-top"><span>REPORT ${n}</span><i></i><span class="crew-dot"></span></div>`;
    return `<article class="rep rep-crew ${style === 'crewtop' ? 'is-top' : ''}">${top}${style === 'crewtop' ? id + body : body + id}</article>`;
  }
  if (style === 'lead') {
    return `<article class="rep rep-lead">
      <button class="rep-head" ${prof}><span class="rep-n">${n}</span><span class="rep-face">${portrait(p)}</span>${who}</button>
      ${body}
    </article>`;
  }
  if (style === 'sheet') {
    return `<article class="rep rep-sheet">
      <div class="sheet-top">REPORT <b>${n}</b></div>
      ${body}
      <button class="sheet-sign" ${prof}><span class="rep-face">${portrait(p)}</span>${who}</button>
    </article>`;
  }
  return `<article class="rep rep-tag">
    <button class="tag" ${prof}><span class="tag-photo">${portrait(p)}</span><span class="tag-name">${esc(P.short.toUpperCase())}</span></button>
    <div class="tag-main"><div class="rep-meta">REPORT&nbsp;<b>${n}</b> · ${meta}</div>${body}</div>
  </article>`;
}

const REPORT_HINT = {
  card: 'Tap a card for the profile.', lead: 'Tap a name for the profile.', sheet: 'Tap a signature for the profile.', tag: 'Tap a card for the profile.',
  crew: 'Tap a card for the profile.', crewsign: 'Tap a signature for the profile.', crewtop: 'Tap a card for the profile.',
  crewwin: 'Tap a card for the profile.',
};

// bare (proposal, mocks): no window around the reports; the cards stand on the screen under the title
export function reportsPanel(c, style = 'card', { bare = false, open = null, closed = '' } = {}) {
  const block = (p) => (style === 'card' ? reportBlock(c, p) : reportAlt(c, p, style, { open, closed }));
  // (no title and no hint over the reports since 2026-11-30: «CREW REPORTS / Tap a card for the profile. ometterei a sto
  // punto»; each report says whose it is, and its crew card is a button)
  if (style === 'crewwin') return `<div class="reports-wins" role="region" aria-label="Crew reports">${c.order.map(block).join('')}</div>`;
  return win('CREW REPORTS', `
    <p class="hint">${REPORT_HINT[style]}</p>
    <div class="reports reports-${style}">${c.order.map(block).join('')}</div>`, { cls: `win-reports ${bare ? 'win-bare' : ''}` });
}

export function profileModal(c, p) {
  const P = PEOPLE[p];
  return `<div class="modal" data-act="close-modal">
    <div class="modal-inner" data-stop>
      ${win(`PROFILE // ${P.short.toUpperCase()}`, `
        ${crewCard(c, p, { asButton: false })}
        <div class="profile">${PROFILES[p].map((l) => `<p>${esc(l)}</p>`).join('')}</div>
        <div class="actions">${btn('CLOSE', 'close-modal')}</div>`)}
    </div>
  </div>`;
}

// ---------- map ----------

// Layout in a 360×270 box.
const ROOMS = {
  C: [12, 14, 100, 62], B: [140, 14, 100, 62], N: [12, 110, 100, 62], K: [140, 110, 100, 62],
  M: [268, 110, 80, 62], L: [140, 206, 100, 52],
};
const HATCH_POS = { 'C-B': [126, 45, 'h'], 'B-K': [190, 93, 'v'], 'N-K': [126, 141, 'h'], 'M-K': [254, 141, 'h'], 'L-K': [190, 189, 'v'] };

// Map detail proposals (mocks only until one is chosen): interior objects and hull; numbered hatches.
const r = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${c}"/>`;
const DECO = {
  C: r(20, 52, 14, 14, 'd-crate') + r(35, 52, 14, 14, 'd-crate') + r(27, 38, 14, 13, 'd-crate') + r(52, 58, 10, 8, 'd-crate')
    + r(26, 58, 2, 2, 'd-dot') + r(41, 58, 2, 2, 'd-dot') + r(33, 43, 2, 2, 'd-dot'),
  B: r(170, 14, 40, 3, 'd-glass') + r(152, 44, 56, 7, 'd-obj') + [155, 167, 179, 191].map((x) => r(x, 45, 9, 3, 'd-screen')).join('')
    + r(162, 58, 8, 8, 'd-obj') + r(186, 58, 8, 8, 'd-obj'),
  N: r(20, 132, 16, 22, 'd-obj') + r(42, 132, 16, 22, 'd-obj') + r(20, 138, 16, 2, 'd-band') + r(42, 138, 16, 2, 'd-band')
    + r(20, 146, 16, 2, 'd-band') + r(42, 146, 16, 2, 'd-band') + r(36, 141, 6, 4, 'd-obj') + r(26, 126, 4, 6, 'd-obj')
    + r(64, 138, 12, 12, 'd-obj') + r(68, 142, 4, 4, 'd-screen'),
  K: [148, 158, 168, 178, 188, 198, 208].map((x) => r(x, 152, 4, 3, 'd-light')).join(''),
  M: r(274, 140, 36, 12, 'd-obj') + r(274, 140, 9, 12, 'd-soft') + r(324, 128, 4, 12, 'd-screen') + r(320, 132, 12, 4, 'd-screen')
    + r(290, 130, 14, 6, 'd-obj'),
  L: r(146, 243, 9, 12, 'd-obj') + r(158, 243, 9, 12, 'd-obj') + r(170, 243, 9, 12, 'd-obj')
    + r(146, 243, 9, 3, 'd-soft') + r(158, 243, 9, 3, 'd-soft') + r(170, 243, 9, 3, 'd-soft')
    + r(200, 242, 32, 12, 'd-broken') + `<line x1="202" y1="244" x2="230" y2="252" class="d-x"/><line x1="230" y1="244" x2="202" y2="252" class="d-x"/>`,
};
const HATCH_NUM = Object.fromEntries(HATCHES.map((h, i) => [h, i + 1]));
const NUM_POS = { 'C-B': [126, 31], 'B-K': [206, 93], 'N-K': [126, 127], 'M-K': [254, 127], 'L-K': [206, 189] };
export const hatchLegend = () => `<ol class="hatch-legend">${HATCHES.map((h) => `<li><b>${HATCH_NUM[h]}</b> ${HATCH_NAME[h]}</li>`).join('')}</ol>`;

// ---------- the station plan of the group's map (proposal, mocks only until one is chosen) ----------
// 2026-11-27: «la mappa va aggiornata per riflettere questa», with the group's STATION MAP, sent in the chat
// (not in the repository: it is the group's work).
// The same six places and five hatches as today; the drawing follows the group's map: rooms with cut corners, the
// Corridor as a cross, the Cargo Bay beside the Bridge, the hatches as bars on the walls. Coordinates are the pixels of
// that picture (1771 × 1246); planGeo() scales them into a box 360 wide.
//   detail.plan 'a': the plan alone; 'b': with the hull and the two solar arrays of the picture (chosen 2026-11-27:
//   «usiamo con scafo e pennelli»). No motion sensor squares: without the legend nothing said what they were, and the
//   readout under the map names the sensor of the place tapped (2026-11-27, asked what the squares were: «sì togliamo»).
const oct = (x1, y1, x2, y2, k = 38) => [[x1 + k, y1], [x2 - k, y1], [x2, y1 + k], [x2, y2 - k], [x2 - k, y2], [x1 + k, y2], [x1, y2 - k], [x1, y1 + k]];
const PLAN_ROOMS = {
  C: oct(335, 295, 650, 430), B: oct(678, 208, 1138, 430), N: oct(180, 507, 638, 727),
  M: oct(1197, 507, 1657, 727), L: oct(678, 803, 1138, 1023),
  K: [[880, 432], [935, 432], [960, 458], [960, 535], [990, 565], [1165, 565], [1195, 592], [1195, 643], [1165, 670], [990, 670],
    [960, 700], [960, 775], [935, 800], [880, 800], [855, 775], [855, 700], [830, 670], [670, 670], [640, 643], [640, 592],
    [670, 565], [830, 565], [855, 535], [855, 458]],
};
// hatch: centre and the direction of the wall it sits on
const PLAN_HATCH = { 'C-B': [678, 362, 'v'], 'B-K': [907, 432, 'h'], 'N-K': [638, 618, 'v'], 'M-K': [1197, 618, 'v'], 'L-K': [907, 802, 'h'] };
const PLAN_HULL = [[360, 265], [565, 265], [597, 253], [680, 172], [710, 160], [1075, 160], [1105, 172], [1190, 253], [1203, 285],
  [1203, 455], [1220, 472], [1610, 472], [1640, 485], [1695, 537], [1707, 567], [1707, 673], [1695, 703], [1640, 755], [1610, 768],
  [1220, 768], [1203, 785], [1203, 958], [1190, 988], [1105, 1068], [1075, 1080], [710, 1080], [680, 1068], [597, 987], [565, 975],
  [360, 975], [330, 960], [120, 705], [110, 675], [110, 565], [120, 535], [330, 280]];
// the solar arrays: the mast, its mount on the hull, two columns of four panels
const PLAN_ARRAYS = [
  { mast: [1427, 240, 470], mount: [1400, 385, 1455, 472, 'up'], bars: [245, 337], cols: [[1265, 1415], [1440, 1588]], rows: [[205, 243], [248, 287], [297, 335], [340, 378]] },
  { mast: [1432, 768, 1000], mount: [1405, 768, 1460, 858, 'down'], bars: [902, 995], cols: [[1270, 1418], [1445, 1592]], rows: [[860, 898], [903, 941], [952, 990], [995, 1033]] },
];
const PLAN_BOX = { a: [168, 196, 1669, 1035], b: [100, 150, 1717, 1090] };
function planGeo(plan) {
  const [x0, y0, x1, y1] = PLAN_BOX[plan] || PLAN_BOX.a;
  const s = 360 / (x1 - x0);
  const P = ([x, y]) => [+((x - x0) * s).toFixed(1), +((y - y0) * s).toFixed(1)];
  return { s, P, H: Math.round((y1 - y0) * s), pts: (ps) => ps.map((p) => P(p).join(',')).join(' ') };
}
const bboxOf = (ps) => { const xs = ps.map((p) => p[0]), ys = ps.map((p) => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };

function planSvgParts(sel, { tap, plan, withHull }) {
  const g = planGeo(plan);
  const room = (m) => {
    const ps = PLAN_ROOMS[m].map(g.P);
    const [x1, y1, x2, y2] = bboxOf(ps);
    const off = m === 'L';
    const t = tap('room', m, MOD_NAME[m]);
    const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
    return `<g class="room ${off ? 'is-off' : ''} ${sel === m ? 'is-sel' : ''} ${t === 'class-dim' ? 'is-dim' : ''}" ${t === 'class-dim' ? '' : t}>
      <polygon points="${ps.map((p) => p.join(',')).join(' ')}" class="shape"/>
      <text x="${cx}" y="${cy + 4}" class="room-name" text-anchor="middle">${MOD_NAME[m].toUpperCase()}</text>
      ${off ? `<text x="${cx}" y="${cy + 16}" class="room-off" text-anchor="middle">SENSORS OFFLINE</text>` : ''}
    </g>`;
  };
  const hatch = (h) => {
    const [x, y] = g.P(PLAN_HATCH[h]);
    const o = PLAN_HATCH[h][2];
    const off = h === 'L-K';
    const w = o === 'h' ? 14 : 5, hh = o === 'h' ? 5 : 14;
    // the touch area: long along the wall, shallow into the two rooms, so a tap near a room's edge stays the room's
    // (the rooms are wide and shallow: a hatch on a side wall can reach further into them than one on a floor wall)
    const hw = o === 'h' ? 36 : 28, hd = o === 'h' ? 24 : 36;
    const t = tap('hatch', h, `${HATCH_NAME[h]} hatch`);
    return `<g class="hatch hatch-bar ${off ? 'is-off' : ''} ${sel === h ? 'is-sel' : ''} ${t === 'class-dim' ? 'is-dim' : ''}" ${t === 'class-dim' ? '' : t}>
      <rect x="${x - w / 2}" y="${y - hh / 2}" width="${w}" height="${hh}" rx="1"/>
      <rect x="${x - hw / 2}" y="${y - hd / 2}" width="${hw}" height="${hd}" class="hit"/>
    </g>`;
  };
  // the Cargo Bay reaches the Bridge through a short neck
  const [nx1, ny] = g.P([650, 362]), [nx2] = g.P([678, 362]);
  const neck = `<line x1="${nx1}" y1="${ny}" x2="${nx2}" y2="${ny}" class="conn plan-neck"/>`;
  let hull = '';
  if (withHull) {
    const arr = (a) => {
      const [mx, mt, mb] = a.mast;
      const [p1, p2] = [g.P([mx, mt]), g.P([mx, mb])];
      const [qx1, qy1] = g.P([a.mount[0], a.mount[1]]), [qx2, qy2] = g.P([a.mount[2], a.mount[3]]);
      const r = (qx2 - qx1) / 2;
      const mount = a.mount[4] === 'up'
        ? `M${qx1},${qy2} V${qy1 + r} A${r},${r} 0 0 1 ${qx2},${qy1 + r} V${qy2} Z`
        : `M${qx1},${qy1} V${qy2 - r} A${r},${r} 0 0 0 ${qx2},${qy2 - r} V${qy1} Z`;
      const panels = a.cols.flatMap(([cx1, cx2]) => a.rows.map(([ry1, ry2]) => {
        const [ax, ay] = g.P([cx1, ry1]), [bx, by] = g.P([cx2, ry2]);
        const cells = Array.from({ length: 7 }, (_, i) => ax + ((bx - ax) * (i + 1)) / 8)
          .map((lx) => `<line x1="${lx.toFixed(1)}" y1="${ay}" x2="${lx.toFixed(1)}" y2="${by}" class="p-cell"/>`).join('');
        return `<rect x="${ax}" y="${ay}" width="${(bx - ax).toFixed(1)}" height="${(by - ay).toFixed(1)}" class="p-panel"/>${cells}`;
      })).join('');
      const bars = a.bars.map((y) => { const [b1x, b1y] = g.P([mx - 15, y]), [b2x] = g.P([mx + 15, y]); return `<line x1="${b1x}" y1="${b1y}" x2="${b2x}" y2="${b1y}" class="p-mast"/>`; }).join('');
      return `<line x1="${p1[0]}" y1="${p1[1]}" x2="${p2[0]}" y2="${p2[1]}" class="p-mast"/>${bars}<path d="${mount}" class="p-mount"/>${panels}`;
    };
    hull = `<g class="plan-hull" aria-hidden="true"><polygon points="${g.pts(PLAN_HULL)}" class="p-hull"/>${PLAN_ARRAYS.map(arr).join('')}</g>`;
  }
  return { g, body: `${hull}${neck}${['C', 'B', 'N', 'K', 'M', 'L'].map(room).join('')}${HATCHES.map(hatch).join('')}` };
}

// the hologram's walls for a room of the plan: one wall per side of its outline, and the outline again on top
function planBox(m, sel, g, pc) {
  const ps = PLAN_ROOMS[m].map(g.P);
  const [x1, y1, x2, y2] = bboxOf(ps);
  const bw = x2 - x1, bh = y2 - y1;
  const walls = ps.map((p, i) => {
    const q = ps[(i + 1) % ps.length];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const ang = (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI;
    return `<i class="h-w h-edge" style="left:${pc(p[0] - x1, bw)};top:${pc(p[1] - y1, bh)};width:${pc(len, bw)};transform:rotateZ(${ang.toFixed(2)}deg) rotateX(90deg)"></i>`;
  }).join('');
  const top = `<svg class="h-top h-top-poly" viewBox="0 0 ${bw.toFixed(1)} ${bh.toFixed(1)}" preserveAspectRatio="none"><polygon points="${ps.map((p) => `${(p[0] - x1).toFixed(1)},${(p[1] - y1).toFixed(1)}`).join(' ')}"/></svg>`;
  return `<div class="h-box h-plan ${m === 'L' ? 'is-off' : ''} ${sel === m ? 'is-sel' : ''}" style="left:${pc(x1, 360)};top:${pc(y1, g.H)};width:${pc(bw, 360)};height:${pc(bh, g.H)}">
    ${walls}${top}
    <b class="h-label">${esc(MOD_NAME[m].toUpperCase())}${m === 'L' ? '<small>SENSORS OFFLINE</small>' : ''}</b>
  </div>`;
}

// opts.act: action of a tap; opts.only: 'hatch' or 'room' keeps only those tappable (the others are dimmed)
// opts.detail: { interior, numbers, holo: 1 | 2 | 3 } (holo: hologram proposals, mocks only until one is chosen)
//   1 tilted hologram, 2 + walls in layers, 3 + projector beam and a slow sway
export function mapSvg(sel, { act = 'map-sel', only = null, cls = '', detail = {} } = {}) {
  // In the map of a question Life Support and its hatch can't be chosen: their sensors are offline, so the console
  // doesn't put the question on the link (2026-11-28: «non rendiamo life support selezionabile, è offline per diamine»;
  // before, NOVA refused it and the question counted). In the map window they are still tapped for their readout.
  const offline = (id) => act !== 'map-sel' && (id === 'L' || id === 'L-K');
  // (2026-11-30: «rendiamo il live support non selezionabile e quando provi a selezionarlo, Nova ti dice: guarda, è
  // offline, i sensori sono offline»: in her conversation a tap on them is answered, and chooses nothing)
  const offTap = (id, label) => (act === 'draft-place' ? `data-act="draft-off" data-id="${id}" tabindex="0" role="button" aria-label="${label}: sensors offline"` : '');
  const tap = (kind, id, label) => (only && only !== kind ? 'class-dim' : offline(id) ? offTap(id, label) : `data-act="${act}" data-id="${id}" tabindex="0" role="button" aria-label="${label}"`);
  const room = (m) => {
    const [x, y, w, h] = ROOMS[m];
    const off = m === 'L';
    const isSel = sel === m;
    const t = tap('room', m, MOD_NAME[m]);
    return `<g class="room ${off ? 'is-off' : ''} ${isSel ? 'is-sel' : ''} ${t === 'class-dim' ? 'is-dim' : ''}" ${t === 'class-dim' ? '' : t}>
      <rect x="${x}" y="${y}" width="${w}" height="${h}"/>
      <text x="${x + 6}" y="${y + 15}" class="room-name">${MOD_NAME[m].toUpperCase()}</text>
      ${off ? `<text x="${x + 6}" y="${y + 32}" class="room-off">SENSORS OFFLINE</text>`
        : `<g class="sensor"><rect x="${x + w - 14}" y="${y + h - 14}" width="8" height="8"/><rect x="${x + w - 12}" y="${y + h - 12}" width="4" height="4" class="sensor-core"/></g>`}
    </g>`;
  };
  const hatch = (h) => {
    const [x, y, o] = HATCH_POS[h];
    const off = h === 'L-K';
    const w = o === 'h' ? 28 : 12, hh = o === 'h' ? 12 : 28;
    const t = tap('hatch', h, `${HATCH_NAME[h]} hatch`);
    return `<g class="hatch ${off ? 'is-off' : ''} ${sel === h ? 'is-sel' : ''} ${t === 'class-dim' ? 'is-dim' : ''}" ${t === 'class-dim' ? '' : t}>
      <rect x="${x - w / 2}" y="${y - hh / 2}" width="${w}" height="${hh}"/>
      <rect x="${x - 2}" y="${y - 2}" width="4" height="4" class="hatch-core"/>
      <rect x="${x - 20}" y="${y - 20}" width="40" height="40" class="hit"/>
    </g>`;
  };
  const conn = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="conn"/>`;
  const hull = detail.interior ? '<rect x="4" y="6" width="352" height="258" class="d-hull"/>' : '';
  const deco = detail.interior ? `<g class="deco">${Object.values(DECO).join('')}</g>` : '';
  const nums = detail.numbers ? `<g class="nums">${HATCHES.map((h) => { const [x, y] = NUM_POS[h]; return `<rect x="${x - 6}" y="${y - 6}" width="12" height="12" class="n-box"/><text x="${x}" y="${y + 3}" class="n-txt">${HATCH_NUM[h]}</text>`; }).join('')}</g>` : '';
  const plan = detail.plan ? planSvgParts(sel, { tap, plan: detail.plan, withHull: detail.plan === 'b' }) : null;
  const svg = plan
    ? `<svg class="map map-plan ${cls}" viewBox="0 0 360 ${plan.g.H}">${plan.body}</svg>`
    : `<svg class="map ${cls} ${detail.interior ? 'map-interior' : ''}" viewBox="0 0 360 270" shape-rendering="crispEdges">
    ${hull}
    ${conn(112, 45, 140, 45)}${conn(190, 76, 190, 110)}${conn(112, 141, 140, 141)}${conn(240, 141, 268, 141)}${conn(190, 172, 190, 206)}
    ${['C', 'B', 'N', 'K', 'M', 'L'].map(room).join('')}
    ${deco}
    ${HATCHES.map(hatch).join('')}
    ${nums}
  </svg>`;
  if (!detail.holo) return svg;
  // hologram, second round (proposals, mocks): rooms as volumes of light (four walls that fade upwards and a rim),
  // names standing upright above each room so they read straight, a ring for the projector.
  //   4: the same view as today; 5: the model turned three quarters, like a scale model
  if (detail.holo >= 4) {
    const pc = (v, of) => `${(v / of * 100).toFixed(3)}%`;
    const box = (m) => {
      const [x, y, w, h] = ROOMS[m];
      return `<div class="h-box ${m === 'L' ? 'is-off' : ''} ${sel === m ? 'is-sel' : ''}" style="left:${pc(x, 360)};top:${pc(y, 270)};width:${pc(w, 360)};height:${pc(h, 270)}">
        <i class="h-w h-n"></i><i class="h-w h-s"></i><i class="h-w h-e"></i><i class="h-w h-wst"></i><i class="h-top"></i>
        <b class="h-label">${esc(MOD_NAME[m].toUpperCase())}${m === 'L' ? '<small>SENSORS OFFLINE</small>' : ''}</b>
      </div>`;
    };
    // detail.noproj: the same model without the ring and the beam of the projector (inside NOVA's conversation)
    return `<div class="holo holo-3 holo-x holo-${detail.holo} ${detail.noproj ? 'holo-noproj' : ''} ${detail.flat ? 'is-flat is-laid' : ''} ${plan ? `holo-plan holo-plan-${detail.plan}` : ''}">
      <div class="holo-stage">${svg}<div class="h-boxes" aria-hidden="true">${['C', 'B', 'N', 'K', 'M', 'L'].map((m) => (plan ? planBox(m, sel, plan.g, pc) : box(m))).join('')}</div></div>
      ${detail.noproj ? '' : '<div class="holo-beam" aria-hidden="true"></div>'}
      <div class="holo-scan" aria-hidden="true"></div>
    </div>`;
  }
  // hologram: the same map, tilted in 3D; walls are outline copies raised in layers (not tappable)
  const wall = (z) => `<svg class="map holo-layer ${z === 30 ? 'holo-rim' : ''}" style="--z:${z}px" viewBox="0 0 360 270" shape-rendering="crispEdges" aria-hidden="true">
    ${['C', 'B', 'N', 'K', 'M', 'L'].map((m) => { const [x, y, w, h] = ROOMS[m]; return `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${m === 'L' ? 'is-off' : ''}"/>`; }).join('')}
  </svg>`;
  return `<div class="holo holo-${detail.holo}">
    <div class="holo-stage">${svg}${detail.holo >= 2 ? [6, 12, 18, 24, 30].map(wall).join('') : ''}</div>
    ${detail.holo >= 3 ? '<div class="holo-beam" aria-hidden="true"></div>' : ''}
    <div class="holo-scan" aria-hidden="true"></div>
  </div>`;
}

function mapInfo(sel) {
  if (!sel) return '> Tap a module or a hatch.';
  if (sel === 'L') return '> LIFE SUPPORT: motion sensor offline. Disconnected by hand, from inside.';
  if (sel === 'L-K') return '> LIFE SUPPORT–CORRIDOR HATCH: log offline. Disconnected from inside Life Support.';
  if (HATCH_NAME[sel]) return `> ${HATCH_NAME[sel].toUpperCase()} HATCH: logs every opening, with the time. Never who opened it.`;
  return `> ${MOD_NAME[sel].toUpperCase()}: motion sensor online. Logs whether anything moved, never who.`;
}

// The place tapped, as a name and its sentences (the same words as mapInfo).
function mapInfoParts(sel) {
  const s = mapInfo(sel).slice(2);
  const i = s.indexOf(': ');
  const text = i < 0 ? s : s[i + 2].toUpperCase() + s.slice(i + 3);
  const kind = !sel ? '' : sel === 'L' || sel === 'L-K' ? 'off' : HATCH_NAME[sel] ? 'hatch' : 'sensor';
  return { name: i < 0 ? '' : s.slice(0, i), sentences: text.match(/[^.]+\./g) || [text], kind };
}

// detail.info (what stands under the map; proposals, mocks only until one is chosen; default: the legend and one line):
//   'card':    a small card: the sign of the legend, the name of the place, its sentences in the reading font
//   'readout': a terminal readout: the name on the prompt line, one sentence per line under it
//   'fields':  the readout in the words of a console: one line per reading, label and value (chosen layout
//              2026-11-25; the sentences were found unnatural, these wordings are a proposal)
const MAP_FIELDS = (sel) => (sel === 'L' ? [['Motion sensor', 'Offline'], ['Cause', 'Manual disconnection, inside the module']]
  : sel === 'L-K' ? [['Hatch log', 'Offline'], ['Cause', 'Manual disconnection, inside Life Support']]
    : HATCH_NAME[sel] ? [['Hatch log', 'Online'], ['Records', 'Each opening, with its time'], ['Identity', 'Not recorded']]
      : [['Motion sensor', 'Online'], ['Records', 'Movement, with its time'], ['Identity', 'Not recorded']]);
export function mapPanel(sel, { title = 'STATION MAP', detail = {} } = {}) {
  // no legend with the console readout: Mission Control's own map wouldn't carry one, and the readout names
  // what is tapped (2026-11-25: «è poco realistico avere la legenda sulla mappa di mission control»)
  const legend = detail.info === 'fields' ? '' : `<div class="legend ${detail.info ? 'legend-row' : ''}"><span><i class="lg lg-hatch"></i>Hatch</span><span><i class="lg lg-sensor"></i>Motion sensor</span><span><i class="lg lg-off"></i>Offline</span></div>`;
  const { name, sentences, kind } = mapInfoParts(sel);
  const info = detail.info === 'card'
    ? `<div class="minfo ${kind ? `minfo-${kind}` : ''}">${kind ? `<i class="lg lg-${kind}"></i>` : ''}<div>${name ? `<b class="minfo-name">${esc(name)}</b>` : ''}<p>${esc(sentences.join(' '))}</p></div></div>`
    : detail.info === 'fields'
      ? `<div class="log map-info mread ${kind === 'off' ? 'is-off' : ''}">${name ? `<p class="pl">&gt; <b>${esc(name)}</b></p><dl class="mfields">${MAP_FIELDS(sel).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>` : `<p class="pl">&gt; ${esc(sentences.join(' '))}</p>`}</div>`
    : detail.info === 'readout'
      ? `<div class="log map-info mread ${kind === 'off' ? 'is-off' : ''}">${name ? `<p class="pl">&gt; <b>${esc(name)}</b></p>${sentences.map((x) => `<p class="mread-s">${esc(x.trim())}</p>`).join('')}` : `<p class="pl">&gt; ${esc(sentences.join(' '))}</p>`}</div>`
      : log([esc(mapInfo(sel))], 'map-info');
  return win(title, `
    ${mapSvg(sel, { detail })}
    ${detail.numbers ? hatchLegend() : ''}
    ${legend}
    ${info}`, { cls: 'win-map' });
}

// ---------- briefing ----------

// ---------- NOVA and Mission Control ----------

const pixels = (rows, fills, cls) => {
  let r = '';
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (fills[ch]) r += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${fills[ch]}"/>`; }));
  return `<svg class="${cls}" viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`;
};
// NOVA: the station's eye. Mission Control: a dish on Earth.
export const novaIcon = () => pixels([
  '....kkkk....', '..kk....kk..', '.k..cccc..k.', '.k.cc..cc.k.', 'k.cc.cc.cc.k', 'k.c.cccc.c.k',
  'k.c.cccc.c.k', 'k.cc.cc.cc.k', '.k.cc..cc.k.', '.k..cccc..k.', '..kk....kk..', '....kkkk....',
], { k: 'var(--star)', c: 'var(--cyan)' }, 'who-icon');
export const mcIcon = () => pixels([
  '.........aa.', '.......aa...', '..aaa.a.....', '.a...aa.....', 'a...a.a.....', 'a..a...a....',
  'a.a.....a...', '.a.......a..', '..a.....a...', '...aaaaa....', '.....a......', '...aaaaa....',
], { a: 'var(--amber)' }, 'who-icon');

// her first line, with the station named by its case number (texts.js: {code})
const hello = (code) => ({ ...BRIEFING_PARTS[0], text: BRIEFING_PARTS[0].text.replace('{code}', code || 'K9-????'), keys: [] });
const keyed = (part) => {
  // "Kepler-9" never breaks at its hyphen, and the last two words of a part stay together. The words are tied before
  // any tag is written: tied afterwards, the space inside a tag that ends the line was taken for the last one, and
  // her first line lost both rules (seen 2026-11-26: «Kepler-» at the end of a row and «9.» alone on the next)
  const tie = (x) => x.replace(/ (\S+)$/, '&nbsp;$1');
  let s = tie(esc(part.text));
  for (const k of part.keys) {
    const e = s.includes(esc(k)) ? esc(k) : tie(esc(k));
    s = s.replace(e, `<b class="key">${e}</b>`);
  }
  return s.replace(/Kepler-9/g, '<span class="nw">Kepler-9</span>');
};
const BPARTS = Object.fromEntries(BRIEFING_PARTS.map((p) => [p.id, p]));

// small visuals for the rules
const linkVisual = () => `<div class="viz viz-link"><span><i class="pip"></i>Q1</span><span><i class="pip"></i>Q2</span><span><i class="pip pip-code"></i>CODE</span></div>`;
const codeVisual = () => `<div class="viz viz-code"><span class="box">#</span><span class="box">#</span><span class="box">#</span>
  <span class="viz-cap"><b>REPORT</b> <b>ID</b></span></div>`;
const oxygenVisual = () => `<div class="viz viz-o2"><span class="o2">10:00</span><span class="meter">${'<i class="on"></i>'.repeat(20)}</span></div>`;
const sensorVisual = () => `<div class="viz viz-sensors"><span><i class="lg lg-hatch"></i>HATCH OPENING</span><span><i class="lg lg-sensor"></i>MOTION</span></div>`;

const whoNova = `<span class="who who-nova">${novaIcon()}<b>NOVA</b><span>STATION AI</span></span>`;
const whoMc = `<span class="who who-mc"><b>MISSION CONTROL</b>${mcIcon()}</span>`;

// style (proposals, mocks only until one is chosen):
//   'now':  today, one log of eight lines
//   'tx':   a transmission: NOVA's messages, Mission Control answers with START MISSION
//   'file': a file from NOVA to Mission Control, one labelled row per rule
//   'mix':  NOVA tells what happened; the rules become four cards; Mission Control starts
//   'txmix' chosen 2026-11-23 (A + C): NOVA tells what happened in A's messages, the rules are C's cards,
//           no start button: the oxygen runs from NOVA's first message
export function briefingPanel({ typed = true, style = 'now', start = false } = {}) {
  const BP = BPARTS;
  if (style === 'txmix') {
    const msg = (ids) => `<div class="msg msg-nova"><div class="bubble">${ids.map((id) => `<p>${keyed(BP[id])}</p>`).join('')}</div></div>`;
    const card = (title, id, viz) => `<div class="rule"><h3 class="sub">${title}</h3>${viz()}<p>${keyed(BP[id])}</p></div>`;
    return win('NOVA // BRIEFING', `
      <div class="tx">
        ${whoNova}
        <div class="tx-voice ${typed ? 'type-me' : ''}" data-type-key="briefing">${msg(['hello', 'situation'])}${msg(['saboteur', 'reports'])}</div>
      </div>
      <div class="rules">
        ${card('SENSORS', 'sensors', sensorVisual)}${card('QUESTIONS', 'link', linkVisual)}
        ${card('LOCKOUT CODE', 'code', codeVisual)}${card('OXYGEN', 'oxygen', oxygenVisual)}
      </div>`, { cls: 'win-briefing win-mix' });
  }
  if (style === 'tx') {
    const msg = (ids) => `<div class="msg msg-nova"><div class="bubble">${ids.map((id) => `<p>${keyed(BP[id])}</p>`).join('')}</div></div>`;
    return win('NOVA // BRIEFING', `
      <div class="tx">
        ${whoNova}
        ${msg(['hello', 'situation'])}${msg(['saboteur', 'reports'])}${msg(['sensors'])}${msg(['link'])}${msg(['code'])}${msg(['oxygen'])}
        ${start ? `<div class="msg msg-mc">${whoMc}<div class="bubble">${btn('START MISSION', 'start-mission', { cls: 'btn-primary' })}</div></div>` : ''}
      </div>`, { cls: 'win-briefing win-tx' });
  }
  if (style === 'file') {
    const rows = ['situation', 'saboteur', 'reports', 'sensors', 'link', 'code', 'oxygen'];
    const extra = { link: linkVisual, code: codeVisual, oxygen: oxygenVisual };
    return win('NOVA // BRIEFING', `
      <div class="file-head">${whoNova}<span class="file-to">TO_ ${whoMc}</span></div>
      <p class="file-hello">${keyed(BP.hello)}</p>
      <dl class="file-rows">${rows.map((id) => `<div><dt>${BP[id].label}</dt><dd><p>${keyed(BP[id])}</p>${extra[id] ? extra[id]() : ''}</dd></div>`).join('')}</dl>`,
    { cls: 'win-briefing win-file' });
  }
  if (style === 'mix') {
    const card = (title, id, viz) => `<div class="rule"><h3 class="sub">${title}</h3>${viz()}<p>${keyed(BP[id])}</p></div>`;
    return win('NOVA // BRIEFING', `
      ${whoNova}
      <div class="log nova mix-voice ${typed ? 'type-me' : ''}">${['hello', 'situation', 'saboteur', 'reports'].map((id) => `<p class="pl">&gt; ${keyed(BP[id])}</p>`).join('')}</div>
      <div class="rules">
        ${card('SENSORS', 'sensors', sensorVisual)}${card('QUESTIONS', 'link', linkVisual)}
        ${card('LOCKOUT CODE', 'code', codeVisual)}${card('OXYGEN', 'oxygen', oxygenVisual)}
      </div>
      ${start ? `<div class="mc-strip">${whoMc}${btn('START MISSION', 'start-mission', { cls: 'btn-primary' })}</div>` : ''}`,
    { cls: 'win-briefing win-mix' });
  }
  return win('NOVA // BRIEFING', log(BRIEFING.map((l) => `&gt; ${esc(l)}`), typed ? 'nova type-me' : 'nova'), { cls: 'win-briefing' });
}

// ---------- ask NOVA ----------

// where (proposals for asking from the map, mocks only until one is chosen):
//   'chips' today: sensor toggle + list of names
//   'map':  sensor toggle + map, only the places of that sensor tappable
//   'both': sensor toggle + map + list, kept in sync
//   'tap':  no toggle: tap a hatch to ask if it opened, a module to ask about motion
// timeUi (how the time window is chosen; proposals, mocks only until one is chosen; default: two select menus):
//   'track': a time line from 02:00 to 03:00 with a mark every 5 minutes; the window is lit between its two ends
//   'step':  two displays, each with a minus and a plus key
//   'box':   today's two menus, drawn as console displays
//   'fixed10', 'fixed15': the time line with a window of fixed length (10 or 15 minutes) that is only moved
// The 10-minute window is decided (2026-11-24), the slider is not («non mi piace lo slider»). Other ways to move it:
//   'cells10':  the hour as twelve marks, like the oxygen bar; the two lit ones are the window
//   'step10':   one display with the window, between a minus and a plus key
//   'around10': the times a report can state, as keys; the window is the 5 minutes before and after
export function askPanel(state, c, where = 'chips', detail = {}, timeUi = 'select', askUi = null) {
  if (askUi) return askTerm(state, askUi, detail);
  const used = state.log.length;
  const left = MAX_QUESTIONS - used;
  const d = state.draft;
  const choices = d.kind === 'hatch' ? HATCHES.map((h) => [h, HATCH_NAME[h]]) : MODULES.map((m) => [m, MOD_NAME[m]]);
  const opt = (v, sel) => `<option value="${v}" ${v === sel ? 'selected' : ''}>${fmtTime(v)}</option>`;
  const valid = d.b > d.a && Boolean(d.what);
  const q = { kind: d.kind, what: d.what, a: d.a, b: d.b };

  const kindField = `
    <div class="field"><span class="label">SENSOR_</span>
      <div class="seg">
        ${btn('HATCH OPENING', 'draft-kind', { cls: d.kind === 'hatch' ? 'is-on' : '', attrs: 'data-v="hatch"' })}
        ${btn('MOTION', 'draft-kind', { cls: d.kind === 'motion' ? 'is-on' : '', attrs: 'data-v="motion"' })}
      </div>
    </div>`;
  const chipsField = `
    <div class="field"><span class="label">WHERE_</span>
      <div class="chips">${choices.map(([v, label]) => `<button type="button" class="chip ${v === d.what ? 'is-on' : ''} ${v === 'L' || v === 'L-K' ? 'is-off' : ''}" data-act="draft-what" data-v="${v}">${esc(label)}</button>`).join('')}</div>
    </div>`;
  const mapField = (only, hint) => `
    <div class="field"><span class="label">WHERE_</span>
      ${mapSvg(d.what, { act: where === 'tap' ? 'draft-place' : 'draft-what', only, cls: 'map-pick', detail })}
      ${detail.numbers ? hatchLegend() : ''}
      ${hint ? `<p class="hint map-hint">${hint}</p>` : ''}
    </div>`;
  const placeFields = {
    chips: () => kindField + chipsField,
    map: () => kindField + mapField(d.kind === 'hatch' ? 'hatch' : 'room'),
    both: () => kindField + mapField(d.kind === 'hatch' ? 'hatch' : 'room') + chipsField.replace('<span class="label">WHERE_</span>', ''),
    tap: () => mapField(null, 'Tap a hatch to ask if it opened, or a module to ask about motion.'),
  }[where]();

  const selA = `<select data-field="a">${GRID.slice(0, -1).map((v) => opt(v, d.a)).join('')}</select>`;
  const selB = `<select data-field="b">${GRID.slice(1).map((v) => opt(v, d.b)).join('')}</select>`;
  const stepper = (label, f, v) => `<div class="ts-box"><span class="ts-l">${label}</span>
      <button type="button" class="ts-k" data-act="draft-step" data-f="${f}" data-d="-5" aria-label="${label}: 5 minutes earlier">&minus;</button>
      <b class="ts-v">${fmtTime(v)}</b>
      <button type="button" class="ts-k" data-act="draft-step" data-f="${f}" data-d="5" aria-label="${label}: 5 minutes later">+</button></div>`;
  const fixed = timeUi.startsWith('fixed') ? Number(timeUi.slice(5)) : 0;
  const fixedTrack = () => `<div class="field tt tt-fixed"><span class="label">TIME_</span>
      <div class="tt-read"><span class="ts-l">From</span><b>${fmtTime(d.a)}</b><span class="ts-l">To</span><b>${fmtTime(d.b)}</b><span class="tt-len">${fixed} MIN</span></div>
      <div class="tt-track" role="group" aria-label="Time window">${GRID.map((v) => `<button type="button" class="tt-tick ${v >= d.a && v <= d.b ? 'is-in' : ''} ${v === d.a ? 'is-a' : ''} ${v === d.b ? 'is-b' : ''}" data-act="draft-time" data-v="${v}" aria-label="${fmtTime(v)}"><i></i>${v % 15 === 0 ? `<span>${fmtTime(v)}</span>` : ''}</button>`).join('')}
        <span class="tt-win" style="left:${((d.a / 5 + 0.5) / 13 * 100).toFixed(3)}%;width:${((d.b - d.a) / 5 / 13 * 100).toFixed(3)}%" aria-hidden="true"><i></i></span></div>
      <p class="hint map-hint">Drag the window, or tap a time to move it there.</p>
    </div>`;
  const ten = {
    cells10: () => `<div class="field tc"><span class="label">TIME_</span>
      <div class="tt-read"><span class="ts-l">From</span><b>${fmtTime(d.a)}</b><span class="ts-l">To</span><b>${fmtTime(d.b)}</b><span class="tt-len">10 MIN</span></div>
      <div class="tc-cells" role="group" aria-label="Time window">${GRID.slice(0, -1).map((v) => `<button type="button" class="tc-cell ${v >= d.a && v < d.b ? 'is-on' : ''}" data-act="draft-time" data-v="${v}" aria-label="${fmtTime(v)}"><i></i></button>`).join('')}</div>
      <div class="tc-scale" aria-hidden="true">${[0, 15, 30, 45, 60].map((v) => `<span>${fmtTime(v)}</span>`).join('')}</div>
      <p class="hint map-hint">Tap a mark to move the window there.</p>
    </div>`,
    step10: () => `<div class="field field-time ts ts-one"><span class="label">TIME_</span>
      <div class="ts-box"><span class="ts-l">Window<span class="tt-len">10 MIN</span></span>
        <button type="button" class="ts-k" data-act="draft-step" data-d="-5" aria-label="5 minutes earlier">&minus;</button>
        <b class="ts-v">${fmtTime(d.a)}<i>&ndash;</i>${fmtTime(d.b)}</b>
        <button type="button" class="ts-k" data-act="draft-step" data-d="5" aria-label="5 minutes later">+</button></div>
    </div>`,
    around10: () => `<div class="field ta"><span class="label">TIME_</span>
      <div class="tt-read"><span class="ts-l">From</span><b>${fmtTime(d.a)}</b><span class="ts-l">To</span><b>${fmtTime(d.b)}</b><span class="tt-len">10 MIN</span></div>
      <div class="ta-keys" role="group" aria-label="Time window">${GRID.slice(1, -1).map((v) => `<button type="button" class="chip ${v === d.a + 5 ? 'is-on' : ''}" data-act="draft-time" data-v="${v}">${fmtTime(v)}</button>`).join('')}</div>
      <p class="hint map-hint">Tap a time: the question covers the 5 minutes before and after it.</p>
    </div>`,
  }[timeUi];
  const timeField = ten ? ten() : fixed ? fixedTrack() : {
    select: () => `<div class="field field-time"><span class="label">TIME_</span>
      <label>From ${selA}</label>
      <label>To ${selB}</label>
    </div>`,
    box: () => `<div class="field field-time tb"><span class="label">TIME_</span>
      <label class="tb-box"><span class="ts-l">From</span>${selA}</label>
      <label class="tb-box"><span class="ts-l">To</span>${selB}</label>
    </div>`,
    step: () => `<div class="field field-time ts"><span class="label">TIME_</span>${stepper('From', 'a', d.a)}${stepper('To', 'b', d.b)}</div>`,
    track: () => `<div class="field tt"><span class="label">TIME_</span>
      <div class="tt-read"><span class="ts-l">From</span><b>${fmtTime(d.a)}</b><span class="ts-l">To</span><b>${fmtTime(d.b)}</b></div>
      <div class="tt-track" role="group" aria-label="Time window">${GRID.map((v) => `<button type="button" class="tt-tick ${v >= d.a && v <= d.b ? 'is-in' : ''} ${v === d.a ? 'is-a' : ''} ${v === d.b ? 'is-b' : ''}" data-act="draft-time" data-v="${v}" aria-label="${fmtTime(v)}"><i></i>${v % 15 === 0 ? `<span>${fmtTime(v)}</span>` : ''}</button>`).join('')}</div>
      <p class="hint map-hint">Tap a time to move the nearest end of the window.</p>
    </div>`,
  }[timeUi]();

  const builder = left > 0 ? `
    ${placeFields}
    ${timeField}
    <div class="preview">&gt; ${!d.what ? (where === 'tap' ? 'Tap a hatch or a module.' : `Choose ${d.kind === 'hatch' ? 'a hatch' : 'a module'}.`) : d.b <= d.a ? 'The end of the window must come after the start.' : esc(questionText(q))}</div>
    <div class="actions">${btn(`SEND QUESTION`, 'send-question', { cls: 'btn-primary', disabled: !valid })}
      <span class="note">Uses 1 of ${MAX_QUESTIONS}. ${left} left.</span></div>`
    : log(['&gt; I can\'t read the sensor logs any more.'], 'nova');

  const history = state.log.length ? state.log.map((e, i) => `
      <div class="qa">
        <p class="q pl">&gt; Q${i + 1}: ${esc(questionText(e.q))}</p>
        <p class="a a-${e.ans} ${i === state.log.length - 1 ? 'type-me' : ''}" data-type-key="ans-${i}">NOVA: ${esc(ANSWERS[e.ans])}</p>
      </div>`).join('') : '<p class="muted pl">&gt; No questions sent yet.</p>';

  return win('NOVA ON KEPLER-9', `
    ${builder}
    <div class="sub">TRANSMISSION LOG</div>
    <div class="log qa-log">${history}</div>`, { cls: 'win-ask' });
}

// ASK NOVA as a chat in a terminal (proposals, mocks only until one is chosen). The window is always 10 minutes.
//   'cmd':  the station model, then one command line: the place tapped and the 10 minutes are its two slots
//   'chat': NOVA asks one thing at a time (state.askStep: 1 the place, 2 the 10 minutes, 3 send)
// After «non mi convince che mostra fin da subito la mappa, e mi chiede subito se voglio interagire, come se nova
// fosse ridotto a quello» (2026-11-25), the channel no longer opens on the map, and the map has no projector:
//   'open':   the channel is open and quiet; a question starts with a command (askStep 0), then as 'chat'
//   'thread': the same, with NOVA's own messages (the briefing) at the top: the whole conversation in one place
// intro (the console fills up, storyboard): { stage, c } with stage -1 NOVA's request, 0.. the briefing line
// she is writing, BRIEFING_DONE finished. Until she has finished there is nothing to send; the reports come as attachments.
function askTerm(state, mode, detail, intro = null) {
  const left = MAX_QUESTIONS - state.log.length;
  const d = state.draft;
  const opens = mode === 'open' || mode === 'thread';
  const step = state.askStep ?? (d.what ? 3 : opens ? 0 : 1);
  const q = { kind: d.kind, what: d.what, a: d.a, b: d.b };
  const row = (who, html, wide = '', cls = '') => `<div class="tl tl-${who} ${cls}"><span class="tl-who">${who === 'nova' ? 'NOVA' : 'MC'}</span><div class="tl-txt">${html}</div>${wide ? `<div class="tl-wide">${wide}</div>` : ''}</div>`;
  const past = state.log.map((e, i) => row('mc', esc(questionText(e.q)))
    + row('nova', `<span class="a a-${e.ans} ${i === state.log.length - 1 ? 'type-me' : ''}" data-type-key="ans-${i}">${esc(ANSWERS[e.ans])}</span>`)).join('');
  const place = d.what ? (HATCH_NAME[d.what] ? `${HATCH_NAME[d.what]} hatch` : MOD_NAME[d.what]) : '';
  // (in her conversation the model lies flat, always: 2026-11-30, «quando faccio una domanda, la mappa compare in chat,
  // secondo me lì dovrebbe stare piatta e basta»)
  const model = mapSvg(d.what, { act: 'draft-place', cls: 'map-pick', detail: opens ? { ...detail, noproj: true, flat: true } : detail });
  const send = `<div class="actions">${btn('SEND QUESTION', 'send-question', { cls: 'btn-primary', disabled: !d.what })}<span class="note">Uses 1 of ${MAX_QUESTIONS}. ${left} left.</span></div>`;
  // (her first line names the station by the number of its case: the one calling, or the one open)
  const station = intro?.stage < 0 ? intro?.next || intro?.c?.code : intro?.c?.code || intro?.next;
  let briefing = mode === 'thread' ? ['hello', 'situation', 'saboteur', 'reports'].map((id) => row('nova', keyed(id === 'hello' ? hello(station) : BPARTS[id]))).join('') : '';
  if (intro) {
    const n = Math.min(intro.stage, BRIEFING_PARTS.length - 1);
    // the reports she attaches are lines of text, as a terminal lists files, not boxes
    // (tapping one opens that report; before a case is accepted there is none to list)
    const files = intro.c ? `<div class="atts">${intro.c.order.map((p, i) => `<button type="button" class="att" data-act="open-report" data-p="${p}">+ ${reportName(intro.c, p)}</button>`).join('')}</div>` : '';
    // intro.ack (proposal for her pace, ?pace=c and the board "pace"): Mission Control answers each line with COPY;
    // { hold }: she has written the line she is on and waits for it
    const ack = intro.ack && intro.stage >= 0 ? intro.ack : null;
    const last = BRIEFING_PARTS.length - 1;
    briefing = BRIEFING_PARTS.slice(0, Math.max(0, n) + 1).map((part, i) => row('nova', `${keyed(part.id === 'hello' ? hello(station) : part)}${i === n && intro.stage < BRIEFING_DONE && intro.stage >= 0 && !ack?.hold ? '<span class="tl-cur"></span>' : ''}`, part.id === 'reports' ? files : '')
      + (ack && i > 0 && i < last && (i < n || intro.stage >= BRIEFING_DONE) ? row('mc', 'Copy.') : '')
      + (ack?.hold && i === n ? row('mc', '<span class="tl-cur"></span>', `<div class="actions">${btn('COPY', 'ack', { cls: 'btn-primary' })}</div>`, 'tl-draft') : '')).join('');
    if (intro.stage < 0) {
      // the request: her first line, then the words on the left and the button at the far right.
      // intro.saved: a case left open is offered again above the new transmission (reset A, 2026-11-23: opening the
      // page always shows the home, with CONTINUE if a game is open). Made of pieces already decided: the case
      // number and the oxygen clock as on the old home, CONTINUE, and the row of the request
      const s = intro.saved && intro.saved.phase === 'play' ? intro.saved : null;
      const openTag = s ? `<span class="hc-tag hc-tag-still">CASE ${esc(s.code)} · OXYGEN&nbsp;<span data-timer>${fmtClock(s.remainingMs)}</span></span>` : '';
      const cont = btn('CONTINUE', 'continue', { cls: 'btn-primary' });
      // intro.homeAlt (proposals, mocks only until one is chosen; 2026-11-25: «quando c'è una partita in corso, e
      // ricarico, non è molto convincing come hai fatto, forse addirittura farei due finestre, ma come differenziamo
      // i due kepler-9? magari ci sono più test e stanno venendo tutti sabotati allo stesso tempo?»):
      //   'two':   two links, two windows: the one left open, with the last thing NOVA said on it, and the new call;
      //            each carries its case number (intro.next: the number of the case that is calling)
      //   'strip': the case left open is a window closed to a strip, as a closed report is, above the new call
      // Decided 2026-11-26: the strip («B · Il caso aperto ridotto a striscia > perfetto»). 'row' is how it was until
      // then, a row inside the window of the new call, for the record
      const homeAlt = intro.homeAlt || 'strip';
      if (s && homeAlt !== 'row') {
        const call = (tag) => win('NOVA ON KEPLER-9', `<div class="term">${briefing}<div class="tl-accept"><span class="hc-tag">${tag}</span>${btn('ACCEPT', 'accept')}</div></div>`, { cls: 'win-ask win-term' });
        if (homeAlt === 'two') {
          return `<div class="req-two">${win('NOVA ON KEPLER-9', `<div class="term">${row('nova', esc(s.last || hello(intro.next).text))}<div class="tl-accept">${openTag}${cont}</div></div>`, { cls: 'win-ask win-term' })}
            ${call(`CASE ${esc(intro.next)} · INCOMING TRANSMISSION`)}</div>`;
        }
        // intro.heldRow (proposal, review of 2026-11-30: «se invece troviamo il modo di compattarlo a una riga, potrebbe
        // stare bene anche sotto?»): the case left open on one row, as a closed report is: the case, its oxygen, CONTINUE
        const held = intro.heldRow
          ? win(`CASE ${esc(s.code)}`, `<span class="hc-tag hc-tag-still">OXYGEN&nbsp;<span data-timer>${fmtClock(s.remainingMs)}</span></span>${cont}`, { cls: 'win-held win-report rep is-closed is-bar held-bar' })
          : win(`CASE ${esc(s.code)}`, `<div class="held-row"><span class="hc-tag hc-tag-still">OXYGEN&nbsp;<span data-timer>${fmtClock(s.remainingMs)}</span></span>${cont}</div>`, { cls: 'win-held' });
        // intro.heldBelow (proposal, review of 2026-11-30: «forse il caso esistente in corso lo imagino sotto quello Nova
        // on Kepler-9»): the case left open stands under NOVA's call, not above it
        return intro.heldBelow ? `${call('INCOMING TRANSMISSION')}${held}` : `${held}${call('INCOMING TRANSMISSION')}`;
      }
      const open = s ? `<div class="tl-accept tl-open">${openTag}${cont}</div>` : '';
      return win('NOVA ON KEPLER-9', `<div class="term">${briefing}${open}
        <div class="tl-accept"><span class="hc-tag">INCOMING TRANSMISSION</span>${btn('ACCEPT', 'accept', { cls: s ? '' : 'btn-primary' })}</div></div>`, { cls: 'win-ask win-term' });
    }
    // While she writes, Mission Control's line offers to cut the briefing short (2026-11-28: «permettere di skippare
    // nova che scrive»; a tap on her conversation already did it, but nothing said so). The row of NEW QUESTION.
    // (no «MC>» before it either: it is a button, not a line to write on)
    const skip = ack ? '' : `<div class="tl tl-keys tl-skip"><div class="tl-wide"><div class="actions">${btn('SKIP BRIEFING', 'skip')}</div></div></div>`;
    if (intro.stage < BRIEFING_DONE) return win('NOVA ON KEPLER-9', `<div class="term">${briefing}${skip}</div>`, { cls: 'win-ask win-term' });
  }
  // intro.codeNova (proposal, mocks only until chosen; 2026-11-26: «per il codice, propongo che sia un'opzione vicino a
  // new question, code, così si invia a nova il codice che procede a bloccare [...] sarebbe utile che nova riceve il
  // codice e dice ok procedo a bloccare l'accesso di x [...] infine si chiude tutto e arriva case closed»): the code
  // is sent from her conversation, as a question is. state.codeStep: 1 it is being typed (2 with state.confirming),
  // 3 it is sent and she answers (intro.reply: her lines); a draft can be left with CANCEL
  const codeNova = Boolean(intro?.codeNova);
  const codeBtn = codeNova ? btn('CODE', 'code-step', { cls: 'btn-danger', attrs: 'data-v="1"' }) : '';
  // (an ID never breaks from its number, and the last two words of a line stay together)
  // (her warning in red, so that it stands out among her lines after the code; 2026-11-30: «warning di nova, lo metterei
  // colorato, così salta all'occhio»)
  const reply = (intro?.reply || []).map((l) => row('nova', esc(l).replace(/ID (\d+)/g, 'ID&nbsp;$1').replace(/ (\S+)$/, '&nbsp;$1').replace(/^WARNING:/, '<span class="t-red">WARNING:</span>').replace(/FAILED\./, '<span class="t-red">FAILED</span>.'), '', 'tl-reply')).join('');
  // (2026-11-30: «Dopo la prima lettura ci sta dire 1 more time»; the 2 questions are readings of the sensor logs)
  // (before the first reading there is nothing to add: her briefing has just said «I can read them only 2 times»)
  // (QUESTION, decided 2026-11-30, review: «A · QUESTION, e «Question» nella conversazione»; it was NEW QUESTION)
  // intro.keysOnBar (proposal): QUESTION and CODE are on the panel of the bar, so her conversation has no keys
  // intro.sendStyle (proposals, review of 2026-11-30: «question e code non vanno nel pannello sotto, non sono pannelli
  // che si aprono ma funzioni, rimangono nel terminale, ma non con quell'aspetto da pulsanti»): how QUESTION and CODE
  // stand in her conversation. 'cmd': two words on Mission Control's line, as commands; 'menu': a terminal menu under it,
  // numbered; 'att': two lines as the ones that attach the reports. Otherwise the buttons of today
  const keysRow = (html) => `<div class="tl tl-keys"><div class="tl-wide"><div class="actions">${html}</div></div></div>`;
  const sendRow = (q) => {
    const st = intro?.sendStyle;
    // the buttons of today, without Mission Control's prompt: «MC>» and the cursor come only once a button is chosen,
    // to write the question or the code (decided 2026-11-30: «tenere i pulsanti che avevamo all'inizio, però non c'è
    // subito MC e il segno di maggiore, perché altrimenti mi sembra che io possa digitare»)
    if (!st) return keysRow(`${q ? btn('QUESTION', 'ask-step', { cls: 'btn-primary', attrs: 'data-v="1"' }) : ''}${codeBtn}`);
    const items = [q && ['question', 'ask-step', 'QUESTION'], codeNova && ['code', 'code-step', 'CODE']].filter(Boolean);
    if (st === 'cmd') return row('mc', `<span class="tl-cmds">${items.map(([k, a, l]) => `<button type="button" class="tl-cmd tl-cmd-${k}" data-act="${a}" data-v="1">${l.toLowerCase()}</button>`).join('<span class="tl-cmd-sep">/</span>')}</span><span class="tl-cur"></span>`, '', 'tl-draft');
    if (st === 'menu') return row('mc', '<span class="tl-cur"></span>', `<div class="tl-menu">${items.map(([k, a, l], i) => `<button type="button" class="tl-cmd tl-cmd-${k}" data-act="${a}" data-v="1"><b>[${i + 1}]</b> ${l}</button>`).join('')}</div>`, 'tl-draft');
    if (st === 'att') return row('mc', '<span class="tl-cur"></span>', `<div class="atts">${items.map(([k, a, l]) => `<button type="button" class="att tl-cmd-${k}" data-act="${a}" data-v="1">&gt; ${l}</button>`).join('')}</div>`, 'tl-draft');
    // (second round, after «sono troppo grossi, e stanno in un terminale, stona»: still keys, small, in the terminal's size)
    //   'mini': today's buttons, as high as a line of the terminal; 'chip': the keys of the 10 minutes; 'tag': two small
    //   framed words on Mission Control's line; 'keys': a terminal menu answered with the keyboard (1, 2), whose numbers
    //   are drawn as keycaps, and which can also be tapped («2 si possiamo vedere»)
    if (st === 'mini') return row('mc', '<span class="tl-cur"></span>', `<div class="actions tl-mini">${items.map(([k, a, l]) => btn(l, a, { cls: `btn-mini ${k === 'code' ? 'btn-danger' : 'btn-primary'}`, attrs: 'data-v="1"' })).join('')}</div>`, 'tl-draft');
    if (st === 'chip') return row('mc', '<span class="tl-cur"></span>', `<div class="tl-chips">${items.map(([k, a, l]) => `<button type="button" class="chip tl-chip-${k}" data-act="${a}" data-v="1">${l}</button>`).join('')}</div>`, 'tl-draft');
    if (st === 'tag') return row('mc', `<span class="tl-tags">${items.map(([k, a, l]) => `<button type="button" class="tl-tag tl-tag-${k}" data-act="${a}" data-v="1">${l}</button>`).join('')}</span><span class="tl-cur"></span>`, '', 'tl-draft');
    return row('mc', '<span class="tl-cur"></span>', `<div class="tl-keysmenu">${items.map(([k, a, l], i) => `<button type="button" class="tl-keyitem tl-keyitem-${k}" data-act="${a}" data-v="1" data-key="${i + 1}"><kbd>${i + 1}</kbd>${l}</button>`).join('')}</div>`, 'tl-draft');
  };
  const keys = intro?.keysOnBar ? '' : null;
  const quiet = (left < MAX_QUESTIONS ? row('nova', left === 1 ? 'I can read the sensor logs 1&nbsp;more&nbsp;time.' : `I can read the sensor logs ${left}&nbsp;more&nbsp;times.`) : '')
    + (keys === '' ? row('mc', '<span class="tl-cur"></span>', '', 'tl-draft') : sendRow(true));
  const hint = 'Tap a hatch to ask if it opened, or a module to ask about motion.';
  // intro.hintAs (proposal, review of 2026-11-30: «se pigio question, poi è l'interfaccia che mi guida a fare la domanda
  // a nova, non è nova che mi guida [...] quindi tap a hatch ecc. non è nova che lo dice»): who gives the instructions
  // of a question. 'sys': a line of the console, without a speaker, dim; 'draft': the empty line Mission Control writes
  // on says it, dim, until it is filled; otherwise NOVA, as until now
  // (decided 2026-11-30: 'draft', the empty line of Mission Control, once the «MC> Question» row was gone)
  const hintAs = intro?.hintAs || 'draft';
  const guide = (text, wide = '') => (hintAs === 'sys'
    ? `<div class="tl tl-sys"><span class="tl-who"></span><div class="tl-txt">${text}</div>${wide ? `<div class="tl-wide">${wide}</div>` : ''}</div>`
    : hintAs === 'draft' ? row('mc', `<span class="tl-ph">${text}</span><span class="tl-cur"></span>`, wide, 'tl-draft') : row('nova', text, wide));
  let live;
  // intro.codeHere (proposal, mocks only until chosen): the CODE key starts the code in her conversation
  if (intro?.codeHere) live = row('nova', 'The number of the false report, followed by the saboteur\'s ID. One attempt.') + codeLine(state);
  else if (codeNova && state.codeStep) {
    // (no «MC> Code» row and no line of NOVA's: the rule of the code is the console's, dim under the line it is typed on)
    const endKey0 = intro?.endKey && reply ? keysRow(btn(intro.endKey === 'report' ? 'INCIDENT REPORT' : 'CLOSE CASE', 'close-case', { cls: intro.failed ? 'btn-danger' : 'btn-primary' })) : '';
    live = (state.codeStep >= 3 ? row('mc', `<b class="code-sent">${esc(state.sentCode)}</b>`) + reply + endKey0 : codeLine(state, { cancel: true, out: Boolean(intro.codeAsk) }));
  } else if (intro?.archived || (codeNova && reply)) {
    // intro.endKey (proposal, 2026-11-30: «dopo che nova dice che il recycler è stato spento di nuovo, vorrei un pulsante al
    // posto di question e code, tipo incident report, altrimenti non faccio in tempo a leggere»): once she has said her
    // last line the console waits for a key, in the place of QUESTION and CODE
    const endKey = intro?.endKey ? keysRow(btn(intro.endKey === 'report' ? 'INCIDENT REPORT' : 'CLOSE CASE', 'close-case', { cls: intro.failed ? 'btn-danger' : 'btn-primary' })) : '';
    live = reply + endKey; // the oxygen ran out, or a closed case read again: nothing more to send
  }
  // («"Only the lockout code can still be sent." Non ha senso dirlo, tanto non è più il link il problema»)
  else if (left <= 0) live = row('nova', 'I can\'t read the sensor logs any&nbsp;more.') + (codeNova && !intro?.keysOnBar ? sendRow(false) : '');
  else if (mode === 'cmd') {
    const line = d.what
      ? esc(questionText(q)).replace(esc(place), (m) => `<b class="slot">${m}</b>`)
        .replace(`between ${fmtTime(d.a)} and ${fmtTime(d.b)}`, `between <span class="slot slot-time"><button type="button" data-act="draft-step" data-d="-5" aria-label="5 minutes earlier">&#9664;</button>${fmtTime(d.a)} and ${fmtTime(d.b)}<button type="button" data-act="draft-step" data-d="5" aria-label="5 minutes later">&#9654;</button></span>`)
      : 'Tap a hatch or a module.';
    live = row('nova', hint, model) + row('mc', `${line}<span class="tl-cur"></span>`, send, 'tl-draft');
  } else {
    const times = GRID.slice(0, -2).map((a) => `<button type="button" class="chip ${a === d.a ? 'is-on' : ''}" data-act="draft-time" data-v="${a}">${fmtTime(a)}&ndash;${fmtTime(a + 10)}</button>`).join('');
    const edit = (v, label) => `<button type="button" class="tl-edit" data-act="ask-step" data-v="${v}">${label}</button>`;
    // (state.offTap: Life Support was tapped; she says its sensors are offline, and the model stays under her last line;
  // the line is David's, review of 2026-11-30: «"Life Support cannot be selected: its sensors are offline." qualcosa del genere»)
    // (once said, her line stays in the conversation while the question is being built)
    const offline = state.offTap ? (hintAs === 'draft' && step === 1 ? '' : guide(hint)) + row('nova', 'Life Support cannot be selected: its sensors are offline.', step === 1 ? model : '', 'tl-off') + (hintAs === 'draft' && step === 1 ? guide(hint) : '') : '';
    // (no «MC> Question» row: it read as if Mission Control had sent NOVA the word «question»; 2026-11-30, «non va
    // comunque bene perché mc> question sembra che abbia mandato a nova "question"»)
    // intro.askForm (proposals, 2026-11-30: «nella costruzione della domanda non ha senso questa roba orrenda, come
    // semplifichiamo, certo vorrei poter tornare indietro, ma non così»): one line of Mission Control's that becomes the
    // question as it is built; what is chosen is a part of it to tap to change it.
    //   'line':    from the start the line is the sentence, its empty parts dim until chosen
    //   'compact': the place, then the 10 minutes, on one line; the sentence once both are chosen
    const form = intro?.askForm;
    if (form && step > 0) {
      const placeBtn = d.what ? `<button type="button" class="tl-edit" data-act="ask-step" data-v="1">${esc(place)}</button>` : '';
      const timeBtn = d.a != null ? `<button type="button" class="tl-edit" data-act="ask-step" data-v="2">${fmtTime(d.a)}&ndash;${fmtTime(d.b)}</button>` : '';
      const keysT = `<div class="tw-keys tw-keys-compact">${times}</div>`;
      const sentence = (withBtns) => {
        const s = esc(questionText({ ...q, a: d.a ?? 0, b: d.b ?? 10 }));
        const span = `between ${fmtTime(d.a ?? 0)} and ${fmtTime(d.b ?? 10)}`;
        // (the part being filled holds the cursor and is lit: 2026-11-30, «il cursore sta fuori dalla domanda, non capisco
        // per quale campo compila selezionando dalla mappa»)
        const t = d.a != null ? `between ${timeBtn.replace('&ndash;', ' and ')}` : `between <span class="tl-slot is-active"><span class="tl-cur"></span>__:__ and __:__</span>`;
        return withBtns ? s.replace(esc(place), placeBtn).replace(span, t) : s;
      };
      let line;
      // (2026-11-30: «terrei già prima di selezionare sulla mappa la frase da completare. e sotto l'indicazione tap a hatch
      // or a module»: the empty parts dim, the instruction under the line, then the model)
      if (step === 1) line = form === 'line'
        // (going back to the place keeps the 10 minutes already chosen, and shows the place being changed)
        // (with the cursor after its name, where one types: 2026-11-30, «quando modifico un luogo il cursore dovrebbe stare
        // dopo il nome»)
        ? row('mc', `<span class="tl-slot is-active">${d.what ? `${esc(place)}<span class="tl-cur"></span>` : '<span class="tl-cur"></span>________'}</span> between ${d.a != null ? `${fmtTime(d.a)} and ${fmtTime(d.b)}` : '<span class="tl-slot">__:__ and __:__</span>'}?`, `<p class="tl-ph tl-under">Tap a hatch or a module.</p>${model}`, 'tl-draft')
        : row('mc', `<span class="tl-ph">${hint}</span><span class="tl-cur"></span>`, model, 'tl-draft');
      else if (step === 2) line = form === 'line'
        ? row('mc', `${sentence(true)}`, `<p class="tl-ph tl-under">Which 10 minutes?</p>${keysT}`, 'tl-draft')
        : row('mc', `${placeBtn} <span class="tl-dot">·</span> <span class="tl-ph">Which 10 minutes?</span><span class="tl-cur"></span>`, keysT, 'tl-draft');
      // (without «Uses 1 of 2. 2 left.»: «lo metterei sotto il pulsante? per ora omettiamo?»)
      else line = row('mc', `${sentence(true)}`, `<div class="actions">${btn('SEND QUESTION', 'send-question', { cls: 'btn-primary', disabled: !d.what })}</div>`, 'tl-draft');
      live = (state.offTap ? row('nova', 'Life Support cannot be selected: its sensors are offline.', '', 'tl-off') : '') + line;
    } else
    live = step === 0 ? quiet : (offline || guide(hint, step === 1 ? model : ''))
      + (step > 1 ? row('mc', edit(1, esc(place))) + guide('Which 10 minutes?', step === 2 ? `<div class="tw-keys">${times}</div>` : '') : '')
      + (step > 2 ? row('mc', edit(2, `${fmtTime(d.a)}&ndash;${fmtTime(d.b)}`)) + row('mc', `${esc(questionText(q))}<span class="tl-cur"></span>`, send, 'tl-draft') : '');
  }
  return win('NOVA ON KEPLER-9', `<div class="term">${briefing}${past}${live}</div>`, { cls: 'win-ask win-term' });
}

// ---------- lockout code (named 2026-11-27; before, emergency code) ----------

// ui 'term' (proposal, mocks only until chosen; 2026-11-25: «al posto di una casella di input, secondo me ha senso un
// formato da terminale, come se noi lo stessimo inviando via terminale»): the code is typed on Mission Control's
// line, as a command; the words are today's
//   out: the question before sending and the console's refusal are not written here (2026-11-28: «stai buttando
//        informazioni in spazi per cui non è progettato avere quelle info, es. send code 427? lì ci vedo un banner, un
//        popup, sicuramente non testi dove ti pare e piace»): the conversation holds only what Mission Control and
//        NOVA write; codeAsk() draws the rest
// The code as it is typed on Mission Control's line: the digits, the cursor after the last one, and a dash for each digit
// still to type (2026-11-30: «quando scrivo il codice non rimangono i trattini, il cursore rimane fisso»). The field that
// takes the keys is over the whole line, unseen; a tap anywhere on NOVA's conversation gives it the keys (app.js).
// (the cursor stands on the slot to fill, in the place of its dash, as decided: «4█_»; after the third digit, after it)
export const codeShow = (v) => `<b>${esc(v)}</b><span class="tl-cur"></span><span class="code-rest">${'_'.repeat(Math.max(0, 2 - v.length))}</span>`;
const codeField = (v) => `<label class="code-type"><input class="code-line" data-field="code" inputmode="numeric" autocomplete="off" maxlength="3" pattern="[0-9]*" value="${esc(v)}" aria-label="Lockout code"><span class="code-show" aria-hidden="true">${codeShow(v)}</span></label>`;
export const codeLine = (state, { cancel = false, out = false } = {}) => {
  const v = state.codeInput || '';
  const ok = /^\d{3}$/.test(v);
  if (out) {
    const row = (html, wide) => `<div class="tl tl-mc tl-draft"><span class="tl-who">MC</span><div class="tl-txt">${html}</div>${wide ? `<div class="tl-wide">${wide}</div>` : ''}</div>`;
    return state.confirming && ok
      ? row(`<b class="code-sent">${esc(v)}</b><span class="tl-cur"></span>`, '')
      : row(`${codeField(v)}`,
        `<p class="tl-ph code-rule">The number of the false report, followed by the saboteur's ID. One attempt.</p><div class="actions">${cancel ? btn('CANCEL', 'code-step', { attrs: 'data-v="0"' }) : ''}${btn('SEND CODE', 'send-code', { cls: 'btn-primary', disabled: !ok })}</div>`);
  }
  // the console's answer when it doesn't send a code (app.js, send-code)
  const flag = state.codeFlag ? `<p class="code-flag">${esc(state.codeFlag)}</p>` : '';
  const mc = (html, wide) => `<div class="tl tl-mc tl-draft"><span class="tl-who">MC</span><div class="tl-txt">${html}</div><div class="tl-wide">${wide}</div></div>`;
  return state.confirming && ok
    ? mc(`<b class="code-sent">${esc(v)}</b>`, `<p class="code-ask">Send code <b>${esc(v)}</b>? There is only one attempt.</p><div class="actions">${btn('CONFIRM', 'confirm-code', { cls: 'btn-danger' })}${btn('CANCEL', 'cancel-code')}</div>`)
    : mc(`${codeField(v)}`,
      `${flag}<div class="actions">${cancel ? btn('CANCEL', 'code-step', { attrs: 'data-v="0"' }) : ''}${btn('SEND CODE', 'send-code', { cls: 'btn-primary', disabled: !ok })}<span class="note">${v && !ok ? 'The code has 3 digits.' : 'One attempt.'}</span></div>`);
};
// What the console asks and says about a code, outside NOVA's conversation (proposals, mocks only until chosen):
//   'modal':  a window over the screen, as POWER OFF CONSOLE is
//   'banner': a strip across the top of the screen, where the oxygen alarm is
// The words are today's: «Send code …? There is only one attempt.», CONFIRM, CANCEL, and the console's refusals
export function codeAsk(state, how) {
  const v = state.codeInput || '';
  const asking = state.confirming && /^\d{3}$/.test(v);
  if (!asking && !state.codeFlag) return '';
  const text = asking ? `Send code <b>${esc(v)}</b>? There&nbsp;is only one&nbsp;attempt.` : esc(state.codeFlag);
  const keys = asking ? `${btn('CONFIRM', 'confirm-code', { cls: 'btn-danger' })}${btn('CANCEL', 'cancel-code')}` : btn('CLOSE', 'cancel-code');
  if (how === 'banner') return `<div class="alarm-strip ask-strip" role="alertdialog" aria-label="Lockout code">${warningIcon()}<span>${text}</span><div class="actions">${keys}</div></div>`;
  return `<div class="modal" data-act="cancel-code"><div class="modal-inner" data-stop>${win('LOCKOUT CODE', `<p>${text}</p><div class="actions">${keys}</div>`, { tone: 'amber', cls: 'win-codeask' })}</div></div>`;
}
export function codePanel(state, { ui = '' } = {}) {
  if (ui === 'term') {
    return win('LOCKOUT CODE', `<div class="term code-term"><p class="pl">&gt; The number of the false report, followed by the saboteur's ID.</p>${codeLine(state)}</div>`, { cls: 'win-code', tone: state.confirming ? 'amber' : '' });
  }
  const v = state.codeInput || '';
  const ok = /^\d{3}$/.test(v);
  const body = state.confirming && ok ? `
      <div class="confirm">
        <p class="big-code">${esc(v)}</p>
        <p>Send code <b>${esc(v)}</b>? There is only one attempt.</p>
        <div class="actions">${btn('CONFIRM', 'confirm-code', { cls: 'btn-danger' })}${btn('CANCEL', 'cancel-code')}</div>
      </div>` : `
      <p>The number of the false report, followed by the saboteur's ID.</p>
      <input class="code-input" data-field="code" inputmode="numeric" autocomplete="off" maxlength="3" pattern="[0-9]*" placeholder="___" value="${esc(v)}" aria-label="Lockout code">
      ${state.codeFlag ? `<p class="code-flag">${esc(state.codeFlag)}</p>` : ''}
      <div class="actions">${btn('SEND CODE', 'send-code', { cls: 'btn-primary', disabled: !ok })}<span class="note">One attempt.</span></div>
      ${v && !ok ? '<p class="note">The code has 3 digits.</p>' : ''}`;
  return win('LOCKOUT CODE', body, { cls: 'win-code', tone: state.confirming ? 'amber' : '' });
}

// ---------- screens ----------

// view.saved: { code, phase, remainingMs } of a saved game, offered on the home (reset A)
// view.homeStyle (proposals for the grey texts, mocks only until one is chosen):
//   'now' today; 'bright' brighter lines, cyan prompt; 'window' the lines in a NOVA status window; 'data' label/value pairs
export function screenHome(view = {}) {
  const s = view.saved;
  const style = view.homeStyle || 'now';
  const open = s && (s.phase === 'briefing' || s.phase === 'play');
  const oxygen = s && s.phase === 'play' ? `<span data-timer>${fmtClock(s.remainingMs)}</span>` : null;
  // [label for 'data', value for 'data', line for the log]
  const rows = [
    ['RECYCLER TEST_', 'In progress', 'Oxygen recycler test: in progress'],
    ['CREW ABOARD_', '4', 'Crew aboard: 4'],
    ...(!s ? [['STATUS_', 'Awaiting Mission Control', 'Awaiting Mission Control']]
      : open ? [[`CASE_`, `${esc(s.code)} · in progress`, `Case ${esc(s.code)}: in progress`], ...(oxygen ? [['OXYGEN_', oxygen, `Oxygen: ${oxygen}`]] : [])]
      : [['CASE_', `${esc(s.code)} · closed`, `Case ${esc(s.code)}: closed`]]),
  ];
  const lines = rows.map((r) => r[2]);
  if (style === 'console' || style === 'terminal' || style === 'plain') return consoleHome({ rows, lines, open, style });
  let info;
  if (style === 'bright') info = `<div class="log home-log home-log-bright">${lines.map((l) => `<p class="pl"><span class="prompt">&gt;</span> ${l}</p>`).join('')}</div>`;
  else if (style === 'window') info = `<div class="home-status">${win('NOVA // STATUS', `${whoNova}<div class="log nova home-status-log">${lines.map((l) => `<p class="pl"><span class="prompt">&gt;</span> ${l}</p>`).join('')}</div>`)}</div>`;
  else if (style === 'data') info = `<dl class="home-data">${rows.map((r) => `<div><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join('')}</dl>`;
  else info = log(lines.map((l) => `&gt; ${l}`), 'home-log');
  const top = style === 'now'
    ? '<div class="home-top"><span>NOVA // STATION AI</span><span>LINK: UNSTABLE</span></div>'
    : '<div class="home-top home-top-bright"><span><b>NOVA</b> // STATION AI</span><span>LINK: <b class="warn">UNSTABLE</b></span></div>';
  return `<main class="screen screen-home">
    ${top}
    <div class="home-title">
      <p class="kicker">MISSION CONTROL</p>
      <h1 class="title">KEPLER-9</h1>
      <p class="title-sub">SABOTAGE</p>
    </div>
    ${info}
    <div class="menu">
      ${open ? btn('CONTINUE', 'continue', { cls: 'btn-primary' }) : ''}
      ${btn('NEW GAME', 'accept', { cls: open ? '' : 'btn-primary' })}
    </div>
  </main>`;
}

export function screenBriefing(view) {
  const { c } = view;
  const style = view.briefStyle || 'now';
  const startInside = style === 'tx' || style === 'mix'; // Mission Control starts the mission from inside the briefing
  return `<main class="screen screen-briefing">
    ${caseBar(c)}
    <div class="brief-grid">
      ${briefingPanel({ style, start: startInside, typed: !view.static })}
      ${mapPanel(view.state.mapSel)}
    </div>
    ${startInside ? '' : `<div class="menu">${btn('START MISSION', 'start-mission', { cls: 'btn-primary' })}</div>`}
  </main>`;
}

// The home as the home of Mission Control's console, without the words of a game (proposals, mocks only until
// one is chosen): no SABOTAGE before NOVA has spoken, ANSWER for NEW GAME, RESUME for CONTINUE.
//   'plain':    today's home with only those changes
//   'console':  the station as a panel with its readings, and the incoming transmission to answer
//   'terminal': the same as the lines of a terminal
function consoleHome({ rows, lines, open, style }) {
  const resume = open ? btn('RESUME', 'continue', { cls: 'btn-primary' }) : '';
  const answer = btn('ANSWER', 'accept', { cls: open ? '' : 'btn-primary' });
  const prompt = (l, cls = '') => `<p class="pl ${cls}"><span class="prompt">&gt;</span> ${l}</p>`;
  if (style === 'plain') {
    return `<main class="screen screen-home">
      <div class="home-top home-top-bright"><span><b>NOVA</b> // STATION AI</span><span>LINK: <b class="warn">UNSTABLE</b></span></div>
      <div class="home-title"><p class="kicker">MISSION CONTROL</p><h1 class="title">KEPLER-9</h1></div>
      <div class="home-status">${win('NOVA // STATUS', `${whoNova}<div class="log nova home-status-log">${lines.map((l) => prompt(l)).join('')}</div>`)}</div>
      <div class="menu">${resume}${answer}</div>
    </main>`;
  }
  const top = '<div class="home-top home-top-bright"><span><b>MISSION CONTROL</b></span><span>LINK: <b class="warn">UNSTABLE</b></span></div>';
  if (style === 'terminal') {
    return `<main class="screen screen-home home-terminal">
      ${top}
      <div class="log home-term">
        ${prompt('Station Kepler-9')}${lines.map((l) => prompt(l)).join('')}
        ${prompt('Incoming transmission: NOVA, station AI<span class="tl-cur"></span>', 'is-in')}
      </div>
      <div class="menu">${resume}${answer}</div>
    </main>`;
  }
  return `<main class="screen screen-home home-console">
    ${top}
    <section class="hc-panel">
      <h1 class="title hc-name">KEPLER-9</h1>
      <dl class="home-data">${rows.map((r) => `<div><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join('')}</dl>
      ${open ? `<div class="hc-act">${resume}</div>` : ''}
    </section>
    <section class="hc-call">
      <span class="hc-tag">INCOMING TRANSMISSION</span>
      ${whoNova}
      ${answer}
    </section>
  </main>`;
}

const caseBar = (c) => `<div class="casebar"><span>NOVA // KEPLER-9</span><span class="case-no">CASE ${esc(c.code)}</span></div>`;

export function statusBar(view) {
  const { state, c, remainingMs } = view;
  const left = MAX_QUESTIONS - state.log.length;
  const frac = Math.max(0, remainingMs / OXYGEN_MS);
  const blocks = 20;
  const on = Math.ceil(frac * blocks);
  return `<div class="status">
    <div class="status-o2">
      <span class="label">OXYGEN</span>
      <span class="timer" data-timer>${fmtClock(remainingMs)}</span>
      <span class="meter" data-meter>${Array.from({ length: blocks }, (_, i) => `<i class="${i < on ? 'on' : ''}"></i>`).join('')}</span>
    </div>
    <div class="status-link">
      <span class="label">QUESTIONS</span>
      <span class="pips">${Array.from({ length: MAX_QUESTIONS }, (_, i) => `<i class="${i < left ? 'on' : ''}"></i>`).join('')}</span>
      <span class="status-num">${left}/${MAX_QUESTIONS}</span>
    </div>
    <div class="status-case">CASE ${esc(c.code)}</div>
    ${view.quit ? btn('QUIT', 'quit', { cls: 'btn-quit' }) : ''}
  </div>`;
}

// Reset B: the power button, with a confirmation inside the page. Its words are a console's, never a game's
// (2026-11-25: «c'è scritto quit game, ma noi avevamo detto che non ci devono essere riferimenti al game, perché è
// una console e quindi anche quit diventa, ad esempio, power off console»; approved 2026-11-26). Since 2026-11-30 the
// case is kept, with CONTINUE, and the window says so («piuttosto mostra conferma, tipo guarda sei nel mezzo di un caso
// aperto, sei sicuro di voler spegnere?»; it said «Case K9-7UQ8 will be lost.»); its question, his («secondo me è più utile
// quello che ti ho detto io, sei sicuro di voler uscire?»), with the word of the console for leaving it, power off
export function quitModal(c) {
  return `<div class="modal" data-act="cancel-quit">
    <div class="modal-inner" data-stop>
      ${win('POWER OFF CONSOLE', `
        <p>Case ${esc(c.code)} is still open. Are you sure you want to power off?</p>
        <div class="actions">${btn('POWER OFF', 'confirm-quit', { cls: 'btn-danger' })}${btn('CANCEL', 'cancel-quit')}</div>`, { tone: 'amber' })}
    </div>
  </div>`;
}

const TABS = [['reports', 'REPORTS'], ['map', 'MAP'], ['ask', 'NOVA'], ['code', 'CODE'], ['briefing', 'BRIEFING']];

export function screenPlay(view) {
  const { state, c, wide } = view;
  let tab = state.tab;
  if (wide && tab === 'reports') tab = 'ask';
  const panel = {
    reports: () => reportsPanel(c, view.reportStyle || 'card', { bare: Boolean(view.reportsBare) }),
    map: () => mapPanel(state.mapSel, { detail: view.mapDetail || {} }),
    ask: () => askPanel(state, c, view.askWhere, view.mapDetail || {}, view.timeUi || 'select', view.askUi || null),
    code: () => codePanel(state),
    briefing: () => briefingPanel({ typed: Boolean(view.briefTyped), style: view.briefStyle || 'now' }),
  }[tab]();
  const tabs = TABS.filter(([k]) => !(wide && k === 'reports'));
  const critical = view.remainingMs <= 60000;
  return `<main class="screen screen-play">
    ${statusBar(view)}
    ${critical ? `<div class="alarm-strip" role="alert">${warningIcon()}<span>OXYGEN CRITICAL // LESS&nbsp;THAN&nbsp;ONE&nbsp;MINUTE</span></div>` : ''}
    <div class="play ${wide ? 'play-wide' : ''}">
      ${wide ? `<div class="play-left">${reportsPanel(c, view.reportStyle || 'card', { bare: Boolean(view.reportsBare) })}</div>` : ''}
      <div class="play-right">
        ${view.noTabs ? '' : `<nav class="tabs">${tabs.map(([k, label]) => `<button type="button" class="tab ${k === tab ? 'is-on' : ''}" data-act="tab" data-v="${k}">${label}</button>`).join('')}</nav>`}
        ${panel}
      </div>
    </div>
    ${state.profile ? profileModal(c, state.profile) : ''}
    ${view.quitOpen ? quitModal(c) : ''}
  </main>`;
}

// The window is the case: its number in the tab, then the outcome (2026-11-26: «io direi senza titolone, altrimenti in
// quella schermata abbiamo troppi titoli [...] non scriverei nova, perché nova ci comunica solo da terminale» · «alla
// fine del gioco direi case k9-7uq8 e poi l'esito, quindi mission failed o altro»; before, 2026-11-25: «non è tanto
// system failure e critical error, ma il caso non è stato risolto, la missione è fallita»).
// view.endOld: the screen as it was until then, with the big title, for the board that compared its sizes
// A wrong code comes in two beats (update 3, 24/11): state.endBeat 1 is the code carried out, in the window's own
// colours and without the outcome; after a short pause (app.js) beat 2 brings the warning, the red emergency state and
// MISSION FAILED. A state without endBeat is the whole ending.
export function screenEnding(view) {
  const { state } = view;
  const e = ENDINGS[state.ending];
  const first = Boolean(e.then) && state.endBeat === 1;
  const red = state.ending !== 'right' && !first;
  const old = Boolean(view.endOld);
  const [lines1, lines2] = endingBeats(state.ending, state.sentCode);
  const said = (lines, k) => (lines.length ? log(lines.map((l) => `&gt; ${esc(l)}`), `nova type-me" data-type-key="end-${state.code}-${k}`) : '');
  const head = old ? (red ? 'SYSTEM FAILURE' : 'RECYCLER ONLINE') : red ? 'MISSION FAILED' : 'MISSION SUCCESSFUL';
  const body = `
    <div class="ending-body">
      ${first ? '' : red ? warningIcon() : '<div class="ok-mark" aria-hidden="true"></div>'}
      <div>
        ${first ? '' : `<p class="ending-head">${head}</p>`}
        ${said(lines1, 1)}${first ? '' : said(lines2, 2)}
        ${state.sentCode && !first ? `<p class="muted">CODE SENT_ ${esc(state.sentCode)}</p>` : ''}
        ${first ? '' : `<div class="actions">${btn(old ? 'SEE WHAT HAPPENED' : 'INCIDENT REPORT', 'solution', { cls: red ? 'btn-danger' : 'btn-primary' })}</div>`}
      </div>
    </div>`;
  if (old) {
    return `<main class="screen screen-ending ${red ? 'is-red' : 'is-ok'}">
      <div class="ending-top"><span>${red ? 'SYS.ERROR' : 'SYS.OK'}</span><span>CASE ${esc(view.c.code)}</span></div>
      <h1 class="ending-title">${e.title.toUpperCase()}</h1>
      ${win(red ? 'CRITICAL ERROR' : 'NOVA', body, { tone: red ? 'red' : '' })}
    </main>`;
  }
  return `<main class="screen screen-ending is-plain ${red ? 'is-red' : 'is-ok'}">
    ${win(`CASE ${esc(view.c.code)}`, body, { tone: red ? 'red' : '' })}
  </main>`;
}

// The incident report of a case: what happened, who lied, the question that settled it, the code, and what this console
// sent. Its sections are the same wherever it is read (the screen after an ending, the file of a closed case)
function incidentBody(c, { log = [], sentCode = null } = {}) {
  const s = solutionText(c, { sent: sentCode });
  const section = (h, html) => `<div class="sol-sec"><h3 class="sub">${h}</h3>${html}</div>`;
  const ps = (arr) => arr.map((l) => `<p>${esc(l)}</p>`).join('');
  const asked = log.length
    ? log.map((e, i) => `<p class="pl">&gt; Q${i + 1}: ${esc(questionText(e.q))} <b>${esc(ANSWERS[e.ans].split('.')[0])}.</b></p>`).join('')
    : '<p class="pl">&gt; No questions sent.</p>';
  return `${section('WHAT HAPPENED', ps(s.happened))}
      ${section('THE REPORTS', ps(s.reports))}
      ${section('ONE QUESTION THAT SETTLED IT', `<p class="mono pl">&gt; ${esc(s.question.text)}</p><p>${esc(s.question.answer)}</p>`)}
      ${section('THE CODE', `<p class="big-code">${esc(c.emergencyCode)}</p><p>${esc(s.code)}</p>`)}
      ${section('YOUR TRANSMISSIONS', `<div class="log">${asked}${sentCode ? `<p class="pl">&gt; Code: ${esc(sentCode)}</p>` : '<p class="pl">&gt; Code: not sent.</p>'}</div>`)}`;
}

export function screenSolution(view) {
  const { c, state } = view;
  return `<main class="screen screen-solution">
    ${caseBar(c)}
    ${win(`CASE ${esc(c.code)} // INCIDENT REPORT`, `
      ${incidentBody(c, state)}
      <div class="actions">${btn('CLOSE CASE', view.flowHome ? 'home' : 'accept', { cls: 'btn-primary' })}</div>
    `)}
  </main>`;
}

// ---------- the cases of this console: the ones alive, the file of a closed one, the archive ----------
// Proposals, mocks only until chosen (2026-11-26: «nella home ci sia solo al centro una finestra, tipo un inbox che
// gestisce i casi, e abbiamo i casi aperti e in arrivo, un archivio... [...] volevo il caso aperto e il caso in arrivo
// insieme, e poi archivio separato» · «vorrei un mock dettagliato su cosa succede dopo aver cliccato su un caso, come e
// cosa si apre» · «alla fine del gioco direi case k9-7uq8 e poi l'esito, quindi mission failed o altro»).
// A closed case is a record { code, ending, sent, asked, left, log }: everything else comes again from its number.
// abandoned: a case left open when a new one was accepted (decided 2026-11-30: «A · Entra nell'archivio, come «Not
// finished»» with «bah terrei abbandonato come stato nuovo, e ci sta»; its words are proposals until approved)
const OUTCOME = { right: 'MISSION SUCCESSFUL', wrong: 'MISSION FAILED', timeout: 'MISSION FAILED', abandoned: 'MISSION ABANDONED' };
const outcome = (e) => `<span class="arch-${e.ending}">${OUTCOME[e.ending]}</span>`;
// the labels are the ones of the case notes and of the QUESTIONS window; the words after the figures come from the
// endings of docs/story.md («Right code», «Wrong code»: a wrong code is carried out too, so it is not «Rejected»)
// (2026-11-28, on «CODE_ 427 · Right»: «non è che si capisca tanto eh»: one thing per line, each with its name. The
// outcome in the words of the cases kept on this computer, js/history.js; «CODE SENT_» is the label of the ending)
// («Correct code», not «Right code»: 2026-11-30, «"OUTCOME_ Right code" > Correct code»; the export says the same, js/history.js)
const SHEET_OUTCOME = { right: 'Correct code', wrong: 'Wrong code', timeout: 'Time up', abandoned: 'Abandoned' };
// (2026-11-28, on «OUTCOME_ Time up · CODE SENT_ None · QUESTIONS SENT_ 2 of 2 · OXYGEN LEFT_ 00:00»: «se time up ovvio
// che ossigeno 0». A row that the outcome already says is not written: when the time is up there is no oxygen left,
// and no code was sent, so the sheet says the outcome and the questions)
// The state of a case as the console says it, in case words (proposals, review of 2026-11-30, on «MISSION ABANDONED»:
// «se tanto lo stato è scritto nel caso, non lo mostrerei già fuori [...] o quantomeno non ripeterei mission ogni volta,
// anche perché sono casi, non missioni [...] per la console, è caso chiuso con successo o fallito»)
const CASE_STATE = { right: 'Closed · Successful', wrong: 'Closed · Failed', timeout: 'Closed · Failed', abandoned: 'Abandoned' };
const CASE_SHORT = { right: 'SUCCESSFUL', wrong: 'FAILED', timeout: 'FAILED', abandoned: 'ABANDONED' };
// the outcome of the mission itself, inside the sheet, when the row outside says the case's (2026-11-30: «sulla riga case,
// c'è l'outcome del caso, dentro, mission outcome, riferito alla missione in sé»; Unknown: a case left, whose crew the
// console never heard of again: a proposal)
const MISSION_OUTCOME = { right: 'Successful', wrong: 'Failed', timeout: 'Failed', abandoned: 'Failed' }; // (abandoned: «se ho abbandonato un caso, quasi sicuramente è failed la missione... c'era un timer dell'ossigeno»)
//   status: the sheet starts with STATUS_ (the archive's row then says nothing)
//   outcome: false when the archive's row already says it (2026-11-30, «l'outcome del caso è già fuori, non serve ripetere»)
const fileSum = (e, { status = false, outcome = true } = {}) => `<dl class="notes file-sum">
    ${status ? `<div><dt>STATUS_</dt><dd class="arch-${e.ending}">${CASE_STATE[e.ending]}</dd></div>` : ''}
    ${outcome === 'mission' ? `<div><dt>MISSION OUTCOME_</dt><dd>${MISSION_OUTCOME[e.ending]}</dd></div>` : !outcome || (status && e.ending === 'abandoned') ? '' : `<div><dt>OUTCOME_</dt><dd>${SHEET_OUTCOME[e.ending]}</dd></div>`}
    ${e.ending === 'timeout' || e.ending === 'abandoned' ? '' : `<div><dt>CODE SENT_</dt><dd>${esc(e.sent)}</dd></div>`}
    <div><dt>QUESTIONS SENT_</dt><dd>${e.asked} of ${MAX_QUESTIONS}</dd></div>
    ${e.ending === 'timeout' ? '' : `<div><dt>OXYGEN LEFT_</dt><dd>${fmtClock(e.left)}</dd></div>`}</dl>`;
// The four reports of a closed case inside its file, as lines that open in place: the lines NOVA attaches them with
// in her conversation, and the + and − of the archive's rows (second round, 2026-11-28: «dei casi vecchi ha senso
// permettere di rivedere i report» · «non puoi accostare finestra rossa di missione fallita ai report della crew,
// stona, ed è sbilanciato il layout, devi trovare un altro modo»). open: the reports that are open
//   style: how an open report is written: 'rows' or 'line' (reportAlt), or 'doc', the crew card as it was first shown
const fileDocs = (c, open = [], style = 'rows') => `<div class="term docs">${c.order.map((p) => {
  const on = open.includes(p);
  return `<button type="button" class="att doc-row" data-act="file-doc" data-p="${p}" aria-expanded="${on}">${on ? '&minus;' : '+'} ${reportName(c, p)}</button>${on ? `<div class="doc-open">${reportAlt(c, p, style || 'rows')}</div>` : ''}`;
}).join('')}</div>`;
// The file of a closed case: the window that comes when a case closes, and the same one opened again from the archive.
//   report: its incident report is open under the sheet (c: the case, to write it)
//   bar: what stands at the right of its title (the way back to the archive)
//   docs: the four reports of the case stand under the sheet, as lines (the list of the open ones)
export function caseFile(e, { c = null, report = false, bar = '', docs = null, docStyle = '' } = {}) {
  const red = e.ending !== 'right';
  const toggle = `<button type="button" class="rep-toggle" data-act="file-report" aria-expanded="true" aria-label="Close the incident report">&minus;</button>`;
  return win(`CASE ${esc(e.code)}`, `
    <p class="file-head">${OUTCOME[e.ending]}</p>
    ${fileSum(e)}
    ${docs && c ? fileDocs(c, docs, docStyle) : ''}
    ${report && c ? `<div class="file-report">${incidentBody(c, { log: e.log || [], sentCode: e.sent })}</div>` : ''}
    <div class="tl-accept file-foot"><span class="hc-tag hc-tag-still">CASE CLOSED</span>${report ? toggle : btn('INCIDENT REPORT', 'file-report', { cls: red ? 'btn-danger' : 'btn-primary' })}</div>`,
  { cls: `win-file ${red ? 'is-red' : 'is-ok'}`, tone: red ? 'red' : '', bar });
}
// The cases alive (the one left open, the one that is calling) and the archive.
//   style 'tabs':  one window, CASES; ARCHIVE is its other view, reached from the right of its title
//         'stack': today's pieces one under the other: the open case as a strip, NOVA's call, the archive as a strip
//                  that opens (k.chat: the strip and the call, as the game draws them)
//         'key':   as 'stack' without the archive, which is on a key of the bar
//   tab 'cases' | 'archive'; expand: the archived case open inside the list; fold: the archive strip is open ('stack')
export function casesPanel(k) {
  const { style = 'tabs', tab = 'cases', open = null, incoming = null, archive = [], expand = null } = k;
  const caseId = (code) => `<b class="case-id">CASE ${esc(code)}</b>`;
  const list = () => `<div class="term arch">${archive.map((e) => {
    const isOpen = expand === e.code;
    const line = `<button type="button" class="att arch-row" data-act="archive-case" data-code="${esc(e.code)}" aria-expanded="${isOpen}"><span>${isOpen ? '&minus;' : '+'} CASE ${esc(e.code)}</span>${k.status === 'inside' ? '' : k.status === 'closed' ? `<span class="arch-${e.ending === 'right' ? 'right' : 'wrong'}">${e.ending === 'abandoned' ? 'ABANDONED' : 'CLOSED'}</span>` : k.status === 'short' || k.status === 'mission' ? `<span class="arch-${e.ending}">${CASE_SHORT[e.ending]}</span>` : outcome(e)}</button>`;
    const sum = fileSum(e, { status: k.status === 'inside', outcome: k.status === 'mission' || k.status === 'closed' ? 'mission' : k.status !== 'short' });
    if (!isOpen) return line;
    // k.docs (second round): under the row, what the file of the case holds: the sheet, the four reports as lines,
    // and the incident report, which opens there too (before, in a window over the screen)
    if (k.docs) {
      // k.reportDirect (proposal, review of 2026-11-30: «sul pulsante incident report dell'archivio, io ricordavo in realtà
      // che non c'era più e che si mostrava il report direttamente?»): the incident report is written under the reports, no button
      const foot = k.reportDirect
        ? `<div class="file-report">${incidentBody(k.fileC, { log: e.log || [], sentCode: e.sent })}</div>`
        : k.report
        ? `<div class="file-report">${incidentBody(k.fileC, { log: e.log || [], sentCode: e.sent })}</div><div class="rep-foot"><button type="button" class="rep-toggle" data-act="file-report" aria-expanded="true" aria-label="Close the incident report">&minus;</button></div>`
        : `<div class="actions">${btn('INCIDENT REPORT', 'file-report', { cls: e.ending === 'right' ? 'btn-primary' : 'btn-danger' })}</div>`;
      return `${line}<div class="arch-open">${sum}${fileDocs(k.fileC, k.docs, k.docStyle)}${foot}</div>`;
    }
    return `${line}<div class="arch-open">${fileSum(e)}<div class="actions">${btn('INCIDENT REPORT', 'file-report', { cls: e.ending === 'right' ? 'btn-primary' : 'btn-danger' })}</div></div>`;
  }).join('')}</div>`;
  // 'tabs2' (2026-11-28: «proverei anche una finestra con due linguette, e selezionando la linguetta cambia il
  // contenuto»): one window with two tabs, CASES and ARCHIVE; the one chosen is open onto what is inside
  if (style === 'tabs2') {
    const on = tab === 'archive' ? 2 : 1;
    const tabBtn = (n, v, label) => `<button type="button" role="tab" class="win-title tab2 tab2-${n} ${on === n ? 'is-on' : ''}" data-act="home-tab" data-v="${v}" aria-selected="${on === n}">${label}</button>`;
    const rows = `<div class="case-rows">${open ? `<div class="case-row"><span class="case-what">${caseId(open.code)}<span class="hc-tag hc-tag-still">OXYGEN&nbsp;<span data-timer>${fmtClock(open.remainingMs)}</span></span></span>${btn('CONTINUE', 'continue', { cls: 'btn-primary' })}</div>` : ''}${incoming ? `<div class="case-row"><span class="case-what">${caseId(incoming.code)}<span class="hc-tag">INCOMING TRANSMISSION</span></span>${btn('ACCEPT', 'accept', { cls: open ? '' : 'btn-primary' })}</div>
      <div class="term case-said"><div class="tl tl-nova"><span class="tl-who">NOVA</span><div class="tl-txt">${keyed(hello(incoming.code))}</div></div></div>` : ''}</div>`;
    // k.tabs: how the two tabs are drawn. 'norm' (default): each is the tab of every window, with its measures;
    // 'game': the same, as long as the tab of every window (214 px; on a narrow window both share its width);
    // 'tall': that shape as tall as a name; 'trap', 'cut': the drawings before, for the board's record (css/style.css)
    return `<section class="win win-cases win-tabs2 tabs2-${['tall', 'trap', 'cut'].includes(k.tabs) ? k.tabs : 'norm'}${k.tabs === 'game' ? ' tabs2-game' : ''} tabs2-on-${on}"><header class="win-bar" role="tablist"><i class="tab2-shade" aria-hidden="true"></i><i class="tab2-line" aria-hidden="true"></i>${tabBtn(1, 'cases', 'CASES')}${tabBtn(2, 'archive', 'ARCHIVE')}</header><div class="win-body">${on === 2 ? list() : rows}</div></section>`;
  }
  // 'link' (proposal, review of 2026-11-30, after «ho paura che aggiungere tasti interferisca poi col gioco vero,
  // perché archivio è una cosa estra, fuori dal gioco»): no key; on the empty console a line at the right of the title
  // of NOVA's call, «ARCHIVE · 4», opens the archive in place of the call; «CASES» in its window comes back
  if (style === 'link') {
    if (tab === 'archive') return win('ARCHIVE', list(), { cls: 'win-archive', bar: '<button type="button" class="win-alt" data-act="home-tab" data-v="cases">CASES</button>' });
    if (!archive.length) return k.chat;
    const i = k.chat.lastIndexOf('<h2 class="win-title">NOVA ON KEPLER-9</h2>');
    const at = i + '<h2 class="win-title">NOVA ON KEPLER-9</h2>'.length;
    return `${k.chat.slice(0, at)}<button type="button" class="win-alt" data-act="home-tab" data-v="archive">ARCHIVE · ${archive.length}</button>${k.chat.slice(at)}`;
  }
  if (style === 'stack' || style === 'key') {
    // (k.back: the archive window carries the way back to the cases at the right of its title)
    const backBar = k.back ? '<button type="button" class="win-alt" data-act="home-tab" data-v="cases">CASES</button>' : '';
    if (style === 'key') return tab === 'archive' ? win('ARCHIVE', list(), { cls: 'win-archive', bar: backBar }) : k.chat;
    const strip = !archive.length ? '' : k.fold
      ? win('ARCHIVE', `${list()}<div class="rep-foot"><button type="button" class="rep-toggle" data-act="archive-fold" aria-expanded="true" aria-label="Close the archive">&minus;</button></div>`, { cls: 'win-archive' })
      : win('ARCHIVE', `<span class="arch-count">${archive.length} CASES</span><button class="rep-cover" type="button" data-act="archive-fold" aria-expanded="false" aria-label="Open the archive"><i>+</i></button>`, { cls: 'win-report rep is-closed is-bar win-archstrip' });
    return `${k.chat}${strip}`;
  }
  const alt = (v, label) => `<button type="button" class="win-alt" data-act="home-tab" data-v="${v}">${label}</button>`;
  if (tab === 'archive') return win('ARCHIVE', list(), { cls: 'win-cases win-archive', bar: alt('cases', 'CASES') });
  const openRow = open ? `<div class="case-row"><span class="case-what">${caseId(open.code)}<span class="hc-tag hc-tag-still">OXYGEN&nbsp;<span data-timer>${fmtClock(open.remainingMs)}</span></span></span>${btn('CONTINUE', 'continue', { cls: 'btn-primary' })}</div>` : '';
  const inRow = incoming ? `<div class="case-row"><span class="case-what">${caseId(incoming.code)}<span class="hc-tag">INCOMING TRANSMISSION</span></span>${btn('ACCEPT', 'accept', { cls: open ? '' : 'btn-primary' })}</div>
      <div class="term case-said"><div class="tl tl-nova"><span class="tl-who">NOVA</span><div class="tl-txt">${keyed(hello(incoming.code))}</div></div></div>` : '';
  return win('CASES', `<div class="case-rows">${openRow}${inRow}</div>`, { cls: 'win-cases', bar: archive.length ? alt('archive', `ARCHIVE · ${archive.length}`) : '' });
}

// The debrief questions are on the scoreboard sheet, not in NOVA (decided 2026-11-23).

// The console fills up after NOVA's transmission is accepted (storyboard, mocks only until approved).
// view.stage: -1 NOVA's request, waiting; 0..7 NOVA is writing that line of her briefing; 8 she has finished.
// Each thing appears when she says it: the case notes Mission Control takes, the reports she attaches, the
// station model, the questions the link will carry, the oxygen clock.
// Laptop: three columns, NOVA | the case (clock, questions, then notes, model or code) | the reports.
// Phone: the clock and the questions on top, one channel under them.
// The fourth entry: for each fact of a note, the words of NOVA's line after which Mission Control can write it down
// (2026-11-28: «deve scrivere con leggero delay rispetto a nova»; js/app.js writes each fact a moment after she has
// written those words)
const NOTES = [
  ['situation', 'SITUATION_', '03:00 · Recycler sabotaged · Every module sealed', ['03:00', 'sabotaged', 'sealed']],
  ['saboteur', 'SABOTEUR_', 'Whoever was in Life Support', ['saboteur.']],
  ['reports', 'REPORTS_', '4 reports · One is false', ['where they were.', 'false.']],
  ['sensors', 'SENSORS_', 'Hatch openings · Motion · No names recorded', ['hatch openings', 'motion', 'names.']],
  ['link', 'SENSOR LOGS_', 'Damaged · 2 questions', ['failing', '2 times.']],
  ['code', 'CODE_', 'False report number + saboteur\'s ID · One attempt', ['saboteur\'s ID', 'One attempt.']],
  ['oxygen', 'OXYGEN_', '10 minutes', ['10 minutes']],
];
// where in her line those words end (the whole line when they are not found)
const noteAt = (id, i) => {
  const text = BPARTS[id].text;
  const words = NOTES.find((n) => n[0] === id)[3][i];
  const k = words ? text.indexOf(words) : -1;
  return k < 0 ? text.length : k + words.length;
};
// On a laptop, what stands under the meters in the left column: the case while NOVA writes it; once she has finished
// the map takes its place and stays, and BRIEFING, MAP and CODE put the case, the map or the code there
// (2026-11-25: «cambia alla mappa dai, così l'utente vede che si può cambiare, e la mappa è più scenografica»)
// noting: Mission Control is still writing the case notes; the map takes their place only when they are written (2026-12-01:
// «la mappa compare dopo che l'operatore ha finito di scrivere gli appunti»)
export const liveSide = (tab, stage, noting = false) => (tab === 'map' && stage >= briefingAt('sensors') ? 'map' : tab === 'code' && stage >= briefingAt('code') ? 'code' : tab === 'briefing' ? 'briefing' : stage >= BRIEFING_DONE && !noting ? 'map' : 'briefing');

// The archive of the cases closed on this console (proposal, mocks only until one is chosen; 2026-11-25: «sarebbe
// interessante una history dei casi svolti, sotto forma di archivio consultabile, così regge anche il ci sono più
// test che avvengono»). a: { style, cases: [{ code, ending, sent, asked, left }], open: the code of the one open }
//   'list':  a window that lists them, one line each, as NOVA lists the reports she attaches; a line opens the case
//   'files': each case a file closed to a strip, as a closed report is; open, its sheet and the way to what happened
// The words are the app's: the titles of the endings, the labels of the case notes, INCIDENT REPORT.
export function archivePanel({ style = 'list', cases = [], open = null } = {}) {
  const status = (e) => esc(ENDINGS[e.ending].title.toUpperCase());
  if (style === 'files') {
    const file = (e) => (open === e.code
      ? win(`CASE ${esc(e.code)}`, `<dl class="notes arch-sum"><div><dt>STATUS_</dt><dd class="arch-${e.ending}">${status(e)}</dd></div><div><dt>CODE_</dt><dd>${e.sent ? esc(e.sent) : 'Not sent'}</dd></div><div><dt>QUESTIONS_</dt><dd>${e.asked} of ${MAX_QUESTIONS}</dd></div><div><dt>OXYGEN_</dt><dd>${fmtClock(e.left)}</dd></div></dl>
          <div class="rep-foot arch-foot">${btn('INCIDENT REPORT', 'archive-case', { attrs: `data-code="${esc(e.code)}"` })}<button type="button" class="rep-toggle" data-act="archive-toggle" data-code="${esc(e.code)}" aria-expanded="true" aria-label="Close case ${esc(e.code)}">&minus;</button></div>`, { cls: 'win-report rep' })
      : win(`CASE ${esc(e.code)}`, `<button class="rep-cover" type="button" data-act="archive-toggle" data-code="${esc(e.code)}" aria-expanded="false" aria-label="Open case ${esc(e.code)}"><i>+</i></button>`, { cls: 'win-report rep is-closed is-bar' }));
    return `<div class="reports-wins arch-files"><h2 class="win-title rw-title">ARCHIVE</h2>${cases.map(file).join('')}</div>`;
  }
  return win('ARCHIVE', `<div class="term arch">${cases.map((e) => `<button type="button" class="att arch-row" data-act="archive-case" data-code="${esc(e.code)}"><span>+ CASE ${esc(e.code)}</span><span class="arch-${e.ending}">${status(e)}</span></button>`).join('')}</div>`, { cls: 'win-archive' });
}

export function screenLive(view) {
  const { state, c, wide, remainingMs } = view;
  const stage = view.stage ?? BRIEFING_DONE;
  const at = briefingAt; // the line that brings each thing
  const has = (id) => stage >= at(id);
  const detail = view.mapDetail || {};
  // view.codeAlt (proposals, mocks only until one is chosen; 2026-11-25: «Io questa finestra forse la metterei a destra
  // sotto i report [...] mi compare alla fine e scrolla quella colonna fino verso il basso»), both with the code as
  // a terminal line:
  //   'side': the CODE key puts the code window at the end of the reports (on a phone, at the end of REPORTS)
  //   'chat': the CODE key starts the code in NOVA's conversation, where everything Mission Control sends is written
  //   'nova': there is no CODE key: CODE stands beside NEW QUESTION in her conversation, and she answers the code there
  //           (view.reply: her lines; 2026-11-26)
  const codeAlt = stage >= BRIEFING_DONE ? view.codeAlt || '' : '';
  const chat = askTerm(state, 'thread', detail, { stage, c, saved: view.saved, ack: view.ack, homeAlt: view.homeAlt, heldBelow: Boolean(view.heldBelow), heldRow: Boolean(view.heldRow), next: view.nextCode, codeHere: codeAlt === 'chat' && state.tab === 'code', codeNova: codeAlt === 'nova', codeAsk: view.codeAsk, reply: view.reply, archived: Boolean(view.archived), hintAs: view.hintAs, sendStyle: view.sendStyle, askForm: view.askForm, endKey: view.endKey, failed: state.ending && state.ending !== 'right', keysOnBar: Boolean(view.panelKeys && wide) });
  // at the start NOVA's terminal stands alone in the middle of the empty console
  if (stage < 0) {
    // view.archive (proposal, mocks only until chosen): the cases closed on this console, beside her request
    const arch = view.archive ? archivePanel(view.archive) : '';
    // view.cases (proposals, mocks only until chosen): the home as the cases of this console. k.last: the file of the
    // case that has just closed, alone or above the cases; k.file: a file opened from the archive, in place of the list
    if (view.cases) {
      const k = view.cases;
      // k.docs (second round, 2026-11-28: «aprendo un caso dall'archivio, la finestra si espande, il titolo deve
      // andarsene, quando chiudo, ritorna»): while a case of the archive is open the title is away and the window
      // stands at the top of the screen, as tall as what is in it and never taller than the screen
      const reading = Boolean(k.docs && (k.file || k.expand));
      const title = view.homeTitle && !reading ? `<h1 class="home-title ht-${view.homeTitle}">MISSION <span>CONTROL</span></h1>` : '';
      const back = '<button type="button" class="win-alt" data-act="home-tab" data-v="archive">ARCHIVE</button>';
      const panel = k.file ? caseFile(k.file, { c: k.fileC, report: k.report, bar: back, docs: k.docs, docStyle: k.docStyle }) : k.only ? '' : casesPanel({ ...k, chat });
      // k.reports (2026-11-28: «dei casi vecchi ha senso permettere di rivedere i report»): the four reports of the
      // case whose file is open, where they stand during a case: on its right on a laptop, under it on a phone
      if (k.file && k.reports) {
        const reps = reportsPanel(k.fileC, 'crewwin', { bare: true, open: k.reports === true ? [] : k.reports });
        return wide
          ? `<main class="screen screen-live live-wide live-filed"><div class="live-col live-mid">${panel}</div><div class="live-col live-right">${reps}</div></main>`
          : `<main class="screen screen-live live-filed">${panel}${reps}</main>`;
      }
      // k.modal: the incident report of an archived case in a window over the screen, as a member's profile is
      const over = k.modal ? `<div class="modal" data-act="close-modal"><div class="modal-inner" data-stop>${win(`CASE ${esc(k.modal.code)} // INCIDENT REPORT`, `${incidentBody(k.fileC, { log: k.modal.log || [], sentCode: k.modal.sent })}<div class="actions">${btn('CLOSE', 'close-modal')}</div>`, { cls: 'win-incident' })}</div></div>` : '';
      return `<main class="screen screen-live live-request live-cases ${title ? 'has-title' : ''} ${reading ? 'is-reading' : ''}"><div class="live-col">${title}${k.last ? caseFile(k.last, { c: k.fileC, report: k.report }) : ''}${panel}</div>${over}</main>`;
    }
    // view.homeTitle (proposal, mocks only until chosen; 2026-11-25: «come questo titolo serve all'inizio nella home,
    // MISSION CONTROL, magari su due righe, responsive, quando si preme accept, il titolo fades away»): the title of
    // the endings, above NOVA's request. 'one': one line where it fits, two on a phone; 'two': always two lines
    // (in the game since 2026-11-28, on two lines; the boards of the archive beside the request and of the two links
    // side by side, earlier proposals, are drawn without it)
    if (view.homeTitle && !view.archive && view.homeAlt !== 'two') {
      return `<main class="screen screen-live live-request has-title"><div class="live-col"><h1 class="home-title ht-${view.homeTitle}">MISSION <span>CONTROL</span></h1>${chat}</div></main>`;
    }
    if (arch && wide) {
      return `<main class="screen screen-live live-wide live-home arch-${view.archive.style || 'list'}">
        <div class="live-col live-arch">${arch}</div><div class="live-col live-chat">${chat}</div></main>`;
    }
    return `<main class="screen screen-live live-request ${view.homeAlt === 'two' && view.saved ? 'live-request-two' : ''}"><div class="live-col">${chat}${arch}</div></main>`;
  }
  const leftQ = MAX_QUESTIONS - state.log.length;
  const on = Math.ceil(Math.max(0, remainingMs / OXYGEN_MS) * 20);
  const oxygen = has('oxygen') ? win('OXYGEN', `<div class="status-o2"><span class="timer" data-timer>${fmtClock(remainingMs)}</span>
      <span class="meter" data-meter>${Array.from({ length: 20 }, (_, i) => `<i class="${i < on ? 'on' : ''}"></i>`).join('')}</span></div>`, { cls: 'win-meter win-oxygen', tone: remainingMs <= 0 ? 'red' : '' }) : '';
  const questions = has('link') ? win('QUESTIONS', `<div class="status-link"><span class="pips">${Array.from({ length: MAX_QUESTIONS }, (_, i) => `<i class="${i < leftQ ? 'on' : ''}"></i>`).join('')}</span>
      <span class="status-num">${leftQ}/${MAX_QUESTIONS}</span></div>`, { cls: 'win-meter win-questions' }) : '';
  // the questions come first, so they stand on the left
  // (view.barMeters, proposal: the questions and the oxygen are on the bar, not on the screen)
  const meters = !(view.barMeters && wide) && (oxygen || questions) ? `<div class="live-meters">${questions}${oxygen}</div>` : '';
  // the case notes: the name of each note on the left, and on its right one fact per line (2026-11-25: «se riscrivi
  // il testo riformattato, riesci ad allungare la finestra per combaciare più o meno la chat di nova?»)
  // view.notesNext (the game): the note after the last one said is there too, its name only, data-pending: the console
  // writes it as soon as Mission Control has finished the one before (app.js), and the cursor waits there; the cursor
  // at the end of the last fact is then only the last note's
  const nextNote = view.notesNext ? NOTES.find(([id]) => !has(id)) : null;
  const noteLines = (id, text) => text.split(' · ').map((l, i, all) => `<span data-at="${noteAt(id, i)}">${l.replace(/ (\S+)$/, '&nbsp;$1')}${i === all.length - 1 && at(id) === stage && !nextNote ? '<span class="tl-cur"></span>' : ''}</span>`).join('');
  const notes = stage >= 1 ? win(`CASE ${esc(c.code)}`, `<dl class="notes">${NOTES.filter(([id]) => has(id)).map(([id, label, text]) => `<div data-note="${id}"><dt>${label}</dt><dd>${noteLines(id, text)}</dd></div>`).join('')}${nextNote ? `<div data-note="${nextNote[0]}" data-pending><dt>${nextNote[1]}</dt><dd></dd></div>` : ''}</dl>`, { cls: 'win-notes' }) : '';
  const reports = has('reports') ? reportsPanel(c, view.reportStyle || 'crewtop', { bare: true, open: state.openReports || [], closed: view.repClosed || '' }) : '';
  const model = has('sensors') ? mapPanel(state.mapSel, { detail }) : '';
  const code = has('code') && codeAlt !== 'nova' ? codePanel(state, { ui: codeAlt ? 'term' : '' }) : '';
  // view.archived (proposal): a closed case opened again on the console, to be read: its incident report stands
  // under the meters, where the map is during a case
  const incident = view.archived ? win('INCIDENT REPORT', incidentBody(c, { log: state.log, sentCode: state.sentCode }), { cls: 'win-incident' }) : '';
  const tab = state.tab || 'ask';
  // view.codeAsk (proposals, mocks only until chosen): the question before a code is sent, and the console's refusal
  const ask = view.codeAsk && codeAlt === 'nova' ? codeAsk(state, view.codeAsk) : '';
  const modals = `${state.profile ? profileModal(c, state.profile) : ''}${view.quitOpen ? quitModal(c) : ''}${view.codeAsk === 'modal' ? ask : ''}`;
  // (when the oxygen has run out there is no strip: its window is red; 2026-11-28: «ossigeno finito: non mostrerei
  // barra nuova, ma il riquadro dell'ossigeno diventa tutto rosso ad esempio»)
  // (nor while NOVA is closing the case: the clock has stopped)
  // (view.noCritStrip: no strip in the last minute, 2026-11-30: «toglierei la barra oxygen critical»; the clock, its bar and
  // the frame of the screen turn red)
  const critical = !view.noCritStrip && remainingMs <= 60000 && remainingMs > 0 && has('oxygen') && state.phase !== 'ending' ? `<div class="alarm-strip" role="alert">${warningIcon()}<span>OXYGEN CRITICAL // LESS&nbsp;THAN&nbsp;ONE&nbsp;MINUTE</span></div>` : '';
  // (the strips of the top of the screen: the alarm of the last minute and, in the proposal, the question on the code)
  const strips = view.codeAsk === 'banner' && ask ? `<div class="live-strips">${critical}${ask}</div>` : critical;
  if (wide) {
    // (with the code at the right or in her conversation, the map stays under the meters while the code is typed)
    const side = incident && tab !== 'map' && tab !== 'briefing' ? incident : { map: model, code, briefing: notes }[liveSide(codeAlt && tab === 'code' ? 'map' : tab, stage, Boolean(view.noting))] || notes;
    const codeSide = codeAlt === 'side' && tab === 'code' ? code : '';
    // three columns from the start, and NOVA's channel is the middle one: it never moves. On its left, when the
    // case opens, the meters and under them the case, the map or the code; on its right the reports (2026-11-25:
    // «centrato nova, a sinistra mappa, a destra report, timer e domande, sopra la mappa, sempre colonna di sinistra»).
    // The left column and NOVA's channel are one pair: the left one is as tall as her window, whatever the screen
    const cols = 1 + (stage >= 1 ? 1 : 0) + (reports ? 1 : 0);
    return `<main class="screen screen-live live-wide live-cols-${cols}">${strips}
      <div class="live-pair">
        ${cols > 1 ? `<div class="live-col live-left">${meters}${side}</div>` : ''}
        <div class="live-col live-chat">${chat}</div>
      </div>
      ${reports ? `<div class="live-col live-right">${reports}${codeSide}</div>` : ''}
      ${modals}</main>`;
  }
  const channel = codeAlt === 'side' && tab === 'code' ? reports + code : (codeAlt === 'chat' || codeAlt === 'nova') && tab === 'code' ? chat
    : incident && tab === 'incident' ? incident : { reports, map: model, code, briefing: notes, ask: chat }[tab] || chat;
  return `<main class="screen screen-live">${meters}${strips}${channel}${modals}</main>`;
}

export function screen(view) {
  if (view.shell) return consoleScreen(view, screen); // the whole app as Mission Control's console (proposals)
  // the console that fills up: the empty console and the investigation. view.endLive (the game since 2026-11-28): a
  // case also ends on it, NOVA answering the code in her conversation ('ending') and then the file of the case alone
  // ('closed'); without it the endings keep their own screens (the boards that show them as they were)
  const p = view.state.phase;
  if (view.flow === 'live' && (p === 'home' || p === 'play' || (view.endLive && (p === 'ending' || p === 'closed')))) return screenLive(view);
  const f = {
    home: screenHome, briefing: screenBriefing, play: screenPlay,
    ending: screenEnding, solution: screenSolution,
  }[view.state.phase] || screenHome;
  return f(view);
}

export function newState() {
  return {
    v: 2, phase: 'home', code: null, tab: 'reports',
    draft: { kind: 'hatch', what: null, a: 0, b: 60 }, // no preselected place: the app never points anywhere
    log: [], codeInput: '', codeFlag: null, confirming: false, sentCode: null, ending: null,
    timer: { elapsed: 0, since: null, speed: 1 },
    // the map comes with Life Support selected (2026-11-25: «A · Si adatta al contenuto > con life support aperto»):
    // NOVA can't answer about it, so it points to no question
    profile: null, mapSel: 'L',
  };
}
