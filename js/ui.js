
import { CREW, PEOPLE, MOD_NAME, HATCH_NAME, HATCHES, MODULES, GRID, fmtTime } from './generator.js';
import { BRIEFING, BRIEFING_PARTS, BRIEFING_DONE, briefingAt, ENDINGS, endingBeats, ANSWERS, answerText, doorName, RETIRED_PARTS, PROFILES, renderReport, proofLines, questionText } from './texts.js';
import { portrait } from './portraits.js';
import { consoleScreen } from './console.js';

export const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

export const MAX_QUESTIONS = 2;
export const OXYGEN_MS = 10 * 60 * 1000;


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

const log = (lines, cls = '') => `<div class="log ${cls}">${lines.map((l) => `<p${/^(&gt;|<span class="prompt">)/.test(l) ? ' class="pl"' : ''}>${l}</p>`).join('')}</div>`;

export function fmtClock(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function warningIcon() {
  const rows = [
    '.......kk.......', '......kkkk......', '......k..k......', '.....kk..kk.....', '.....k.kk.k.....',
    '....kk.kk.kk....', '....k..kk..k....', '...kk..kk..kk...', '...k...kk...k...', '..kk........kk..',
    '..k....kk....k..', '.kk....kk....kk.', '.kkkkkkkkkkkkkk.',
  ];
  let r = '';
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'k') r += `<rect x="${x}" y="${y}" width="1.02" height="1.02"/>`; }));
  return `<svg class="warn-icon" viewBox="0 0 16 13" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`;
}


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

const reportName = (c, p) => `REPORT ${String(c.order.indexOf(p) + 1).padStart(2, '0')}: ${esc(PEOPLE[p].short.toUpperCase())}`;
function reportAlt(c, p, style, { open = null, closed = '' } = {}) {
  const P = PEOPLE[p];
  const n = String(c.order.indexOf(p) + 1).padStart(2, '0');
  const body = `<p class="rep-body ${P.human ? '' : 'is-machine'}">${esc(renderReport(c, p))}</p>`;
  const meta = `${esc(P.role.toUpperCase()).replace(/ /g, '&nbsp;')}&nbsp;·&nbsp;ID&nbsp;${P.id}`;
  const who = `<span class="rep-who"><b class="rep-name">${esc(P.name.toUpperCase())}</b><span class="rep-meta">${meta}</span></span>`;
  const prof = `type="button" data-act="profile" data-p="${p}" aria-label="Profile of ${esc(P.name)}"`;
  if (style === 'rows') return `<div class="rep rep-file"><dl class="notes file-who"><div><dt>NAME_</dt><dd>${esc(P.name)}</dd></div><div><dt>ROLE_</dt><dd>${esc(P.role)}</dd></div><div><dt>ID_</dt><dd>${P.id}</dd></div></dl>${body}</div>`;
  if (style === 'line') return `<div class="rep rep-file"><p class="file-by"><b>${esc(P.name.toUpperCase())}</b> · ${meta}</p>${body}</div>`;
  if (style === 'crew' || style === 'crewsign' || style === 'crewtop' || style === 'crewwin' || style === 'doc') {
    const id = `<button class="crew-id" ${prof}>
        <span class="crew-photo">${portrait(p)}</span>
        <span class="crew-who"><b class="crew-name">${esc(P.short.toUpperCase())}</b><span class="crew-role">${esc(P.role)}</span><span class="crew-chip">ID ${P.id}</span></span>
        <span class="crew-file">PERSONNEL FILE</span>
      </button>`;
    if (style === 'crewsign') return `<article class="rep rep-sheet"><div class="sheet-top">REPORT <b>${n}</b></div>${body}${id}</article>`;
    if (style === 'doc') return `<div class="rep rep-doc">${id}${body}</div>`;
    if (style === 'crewwin') {
      const isOpen = !open || open.includes(p);
      const name = reportName(c, p);
      const toggle = `<button type="button" class="rep-toggle" data-act="toggle-report" data-p="${p}" aria-expanded="${isOpen}" aria-label="${isOpen ? 'Close' : 'Open'} report ${n}">${isOpen ? '&minus;' : '+'}</button>`;
      if (isOpen) return win(name, `${id}${body}<div class="rep-foot">${toggle}</div>`, { cls: 'win-report rep' });
      const opens = `type="button" data-act="toggle-report" data-p="${p}" aria-expanded="false" aria-label="Open report ${n}"`;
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

export function reportsPanel(c, style = 'card', { bare = false, open = null, closed = '' } = {}) {
  const block = (p) => (style === 'card' ? reportBlock(c, p) : reportAlt(c, p, style, { open, closed }));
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


const ROOMS = {
  C: [12, 14, 100, 62], B: [140, 14, 100, 62], N: [12, 110, 100, 62], K: [140, 110, 100, 62],
  M: [268, 110, 80, 62], L: [140, 206, 100, 52],
};
const HATCH_POS = { 'C-B': [126, 45, 'h'], 'B-K': [190, 93, 'v'], 'N-K': [126, 141, 'h'], 'M-K': [254, 141, 'h'], 'L-K': [190, 189, 'v'] };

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

const oct = (x1, y1, x2, y2, k = 38) => [[x1 + k, y1], [x2 - k, y1], [x2, y1 + k], [x2, y2 - k], [x2 - k, y2], [x1 + k, y2], [x1, y2 - k], [x1, y1 + k]];
const PLAN_ROOMS = {
  C: oct(335, 295, 650, 430), B: oct(678, 208, 1138, 430), N: oct(180, 507, 638, 727),
  M: oct(1197, 507, 1657, 727), L: oct(678, 803, 1138, 1023),
  K: [[880, 432], [935, 432], [960, 458], [960, 535], [990, 565], [1165, 565], [1195, 592], [1195, 643], [1165, 670], [990, 670],
    [960, 700], [960, 775], [935, 800], [880, 800], [855, 775], [855, 700], [830, 670], [670, 670], [640, 643], [640, 592],
    [670, 565], [830, 565], [855, 535], [855, 458]],
};
const PLAN_HATCH = { 'C-B': [678, 362, 'v'], 'B-K': [907, 432, 'h'], 'N-K': [638, 618, 'v'], 'M-K': [1197, 618, 'v'], 'L-K': [907, 802, 'h'] };
const PLAN_HULL = [[360, 265], [565, 265], [597, 253], [680, 172], [710, 160], [1075, 160], [1105, 172], [1190, 253], [1203, 285],
  [1203, 455], [1220, 472], [1610, 472], [1640, 485], [1695, 537], [1707, 567], [1707, 673], [1695, 703], [1640, 755], [1610, 768],
  [1220, 768], [1203, 785], [1203, 958], [1190, 988], [1105, 1068], [1075, 1080], [710, 1080], [680, 1068], [597, 987], [565, 975],
  [360, 975], [330, 960], [120, 705], [110, 675], [110, 565], [120, 535], [330, 280]];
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
    const hw = o === 'h' ? 36 : 28, hd = o === 'h' ? 24 : 36;
    const t = tap('hatch', h, doorName(h));
    const across = o === 'h', lw = 12, d = 10;
    const r = (rx, ry, rw, rh, cls) => `<rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" class="${cls}"/>`;
    const leaves = [-1, 1].map((s) => {
      const off2 = s < 0 ? -lw - 0.6 : 0.6, ho = s * 3;
      return (across ? r(x + off2, y - d / 2, lw, d, 'door-leaf') : r(x - d / 2, y + off2, d, lw, 'door-leaf'))
        + (across ? r(x + ho - 0.8, y - 2, 1.6, 4, 'door-handle') : r(x - 2, y + ho - 0.8, 4, 1.6, 'door-handle'));
    }).join('');
    return `<g class="hatch hatch-bar ${off ? 'is-off' : ''} ${sel === h ? 'is-sel' : ''} ${t === 'class-dim' ? 'is-dim' : ''}" ${t === 'class-dim' ? '' : t}>
      ${across ? r(x - lw - 2, y - d / 2 - 1, 2 * lw + 4, d + 2, 'door-frame') : r(x - d / 2 - 1, y - lw - 2, d + 2, 2 * lw + 4, 'door-frame')}${leaves}
      <rect x="${x - hw / 2}" y="${y - hd / 2}" width="${hw}" height="${hd}" class="hit"/>
    </g>`;
  };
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

export function mapSvg(sel, { act = 'map-sel', only = null, cls = '', detail = {} } = {}) {
  const offline = (id) => act !== 'map-sel' && (id === 'L' || id === 'L-K');
  const offTap = (id, label) => (act === 'draft-place' ? `data-act="draft-off" data-id="${id}" tabindex="0" role="button" aria-label="${label}: sensors offline"` : '');
  const tap = (kind, id, label) => (only && only !== kind ? 'class-dim' : !act ? '' : offline(id) ? offTap(id, label) : `data-act="${act}" data-id="${id}" tabindex="0" role="button" aria-label="${label}"`);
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
  if (detail.holo >= 4) {
    const pc = (v, of) => `${(v / of * 100).toFixed(3)}%`;
    const box = (m) => {
      const [x, y, w, h] = ROOMS[m];
      return `<div class="h-box ${m === 'L' ? 'is-off' : ''} ${sel === m ? 'is-sel' : ''}" style="left:${pc(x, 360)};top:${pc(y, 270)};width:${pc(w, 360)};height:${pc(h, 270)}">
        <i class="h-w h-n"></i><i class="h-w h-s"></i><i class="h-w h-e"></i><i class="h-w h-wst"></i><i class="h-top"></i>
        <b class="h-label">${esc(MOD_NAME[m].toUpperCase())}${m === 'L' ? '<small>SENSORS OFFLINE</small>' : ''}</b>
      </div>`;
    };
    return `<div class="holo holo-3 holo-x holo-${detail.holo} ${detail.noproj ? 'holo-noproj' : ''} ${detail.flat ? 'is-flat is-laid' : ''} ${plan ? `holo-plan holo-plan-${detail.plan}` : ''} ${detail.only ? `q-map only-${detail.only}` : ''}">
      <div class="holo-stage">${svg}<div class="h-boxes" aria-hidden="true">${['C', 'B', 'N', 'K', 'M', 'L'].map((m) => (plan ? planBox(m, sel, plan.g, pc) : box(m))).join('')}</div></div>
      ${detail.noproj ? '' : '<div class="holo-beam" aria-hidden="true"></div>'}
      <div class="holo-scan" aria-hidden="true"></div>
    </div>`;
  }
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
  if (!sel) return '> Tap a module or a door.';
  if (sel === 'L') return '> LIFE SUPPORT: motion sensor offline. Disconnected by hand, from inside.';
  if (sel === 'L-K') return '> LIFE SUPPORT DOOR: log offline. Disconnected from inside Life Support.';
  if (HATCH_NAME[sel]) return `> ${doorName(sel).toUpperCase()}: logs every opening, with the time. Never who opened it.`;
  return `> ${MOD_NAME[sel].toUpperCase()}: motion sensor online. Logs whether anything moved, never who.`;
}

function mapInfoParts(sel) {
  const s = mapInfo(sel).slice(2);
  const i = s.indexOf(': ');
  const text = i < 0 ? s : s[i + 2].toUpperCase() + s.slice(i + 3);
  const kind = !sel ? '' : sel === 'L' || sel === 'L-K' ? 'off' : HATCH_NAME[sel] ? 'hatch' : 'sensor';
  return { name: i < 0 ? '' : s.slice(0, i), sentences: text.match(/[^.]+\./g) || [text], kind };
}

const MAP_FIELDS = (sel) => (sel === 'L' ? [['Motion sensor', 'Offline'], ['Cause', 'Manual disconnection, inside the module']]
  : sel === 'L-K' ? [['Door log', 'Offline'], ['Cause', 'Manual disconnection, inside Life Support']]
    : HATCH_NAME[sel] ? [['Door log', 'Online'], ['Records', 'Each opening, with its time'], ['Identity', 'Not recorded']]
      : [['Motion sensor', 'Online'], ['Records', 'Movement, with its time'], ['Identity', 'Not recorded']]);
export function mapPanel(sel, { title = 'STATION MAP', detail = {}, act = 'map-sel', only = null } = {}) {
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
    ${mapSvg(sel, { detail, act, only })}
    ${detail.numbers ? hatchLegend() : ''}
    ${legend}
    ${info}`, { cls: 'win-map' });
}



const pixels = (rows, fills, cls) => {
  let r = '';
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (fills[ch]) r += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${fills[ch]}"/>`; }));
  return `<svg class="${cls}" viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`;
};
export const novaIcon = () => pixels([
  '....kkkk....', '..kk....kk..', '.k..cccc..k.', '.k.cc..cc.k.', 'k.cc.cc.cc.k', 'k.c.cccc.c.k',
  'k.c.cccc.c.k', 'k.cc.cc.cc.k', '.k.cc..cc.k.', '.k..cccc..k.', '..kk....kk..', '....kkkk....',
], { k: 'var(--star)', c: 'var(--cyan)' }, 'who-icon');
export const mcIcon = () => pixels([
  '.........aa.', '.......aa...', '..aaa.a.....', '.a...aa.....', 'a...a.a.....', 'a..a...a....',
  'a.a.....a...', '.a.......a..', '..a.....a...', '...aaaaa....', '.....a......', '...aaaaa....',
], { a: 'var(--amber)' }, 'who-icon');

const hello = (code) => ({ ...BRIEFING_PARTS[0], text: BRIEFING_PARTS[0].text.replace('{code}', (code || 'K9-????').replace('-', '-\u2060')), keys: [] });
const keyed = (part) => {
  const tie = (x) => x.replace(/ (\S+)$/, '&nbsp;$1');
  if (!part) return '';
  let s = tie(esc(part.text));
  for (const k of part.keys) {
    const e = s.includes(esc(k)) ? esc(k) : tie(esc(k));
    s = s.replace(e, `<b class="key">${e}</b>`);
  }
  return s.replace(/Kepler-9/g, '<span class="nw">Kepler-9</span>');
};
const BPARTS = Object.fromEntries([...RETIRED_PARTS, ...BRIEFING_PARTS].map((p) => [p.id, p]));

const linkVisual = () => `<div class="viz viz-link"><span><i class="pip"></i>Q1</span><span><i class="pip"></i>Q2</span><span><i class="pip pip-code"></i>CODE</span></div>`;
const codeVisual = () => `<div class="viz viz-code"><span class="box">#</span><span class="box">#</span><span class="box">#</span>
  <span class="viz-cap"><b>REPORT</b> <b>ID</b></span></div>`;
const oxygenVisual = () => `<div class="viz viz-o2"><span class="o2">10:00</span><span class="meter">${'<i class="on"></i>'.repeat(20)}</span></div>`;
const sensorVisual = () => `<div class="viz viz-sensors"><span><i class="lg lg-hatch"></i>HATCH OPENING</span><span><i class="lg lg-sensor"></i>MOTION</span></div>`;

const whoNova = `<span class="who who-nova">${novaIcon()}<b>NOVA</b><span>STATION AI</span></span>`;
const whoMc = `<span class="who who-mc"><b>MISSION CONTROL</b>${mcIcon()}</span>`;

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
    tap: () => mapField(null, 'Tap a door to ask if it opened, or a module to ask about motion.'),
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
    <div class="preview">&gt; ${!d.what ? (where === 'tap' ? 'Tap a door or a module.' : `Choose ${d.kind === 'hatch' ? 'a hatch' : 'a module'}.`) : d.b <= d.a ? 'The end of the window must come after the start.' : esc(questionText(q))}</div>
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

export const GHOST = {
  hatch: 'Did the ________ door open during __:__\u2060–\u2060__:__?',
  motion: 'Was there motion in the ________ during __:__\u2060–\u2060__:__?',
};
function askTerm(state, mode, detail, intro = null) {
  const left = MAX_QUESTIONS - state.log.length;
  const d = state.draft;
  const opens = mode === 'open' || mode === 'thread';
  const step = state.askStep ?? (d.what ? 3 : opens ? 0 : 1);
  const q = { kind: d.kind, what: d.what, a: d.a, b: d.b };
  const row = (who, html, wide = '', cls = '') => `<div class="tl tl-${who} ${cls}"><span class="tl-who">${who === 'nova' ? 'NOVA' : 'MC'}</span><div class="tl-txt">${html}</div>${wide ? `<div class="tl-wide">${wide}</div>` : ''}</div>`;
  const past = state.log.map((e, i) => row('mc', joined(esc(questionText(e.q))))
    + row('nova', `<span class="a a-${e.ans} ${i === state.log.length - 1 ? 'type-me' : ''}" data-type-key="ans-${i}">${joined(esc(answerText(e.q, e.ans)))}</span>`)).join('');
  const place = d.what ? (HATCH_NAME[d.what] ? doorName(d.what) : MOD_NAME[d.what]) : '';
  const only = d.kind === 'hatch' ? 'hatch' : 'room';
  const model = mapSvg(d.what, { act: 'draft-place', only, cls: 'map-pick', detail: opens ? { ...detail, noproj: true, flat: true, only: d.kind } : detail });
  const send = `<div class="actions">${btn('SEND QUESTION', 'send-question', { cls: 'btn-primary', disabled: !d.what })}<span class="note">Uses 1 of ${MAX_QUESTIONS}. ${left} left.</span></div>`;
  const station = intro?.stage < 0 ? intro?.next || intro?.c?.code : intro?.c?.code || intro?.next;
  let briefing = mode === 'thread' ? ['hello', 'situation', 'reports'].map((id) => row('nova', keyed(id === 'hello' ? hello(station) : BPARTS[id]))).join('') : '';
  if (intro) {
    const n = Math.min(intro.stage, BRIEFING_PARTS.length - 1);
    const files = intro.c ? `<div class="atts">${intro.c.order.map((p, i) => `<button type="button" class="att" data-act="open-report" data-p="${p}">+ ${reportName(intro.c, p)}</button>`).join('')}</div>` : '';
    const ack = intro.ack && intro.stage >= 0 ? intro.ack : null;
    const last = BRIEFING_PARTS.length - 1;
    briefing = BRIEFING_PARTS.slice(0, Math.max(0, n) + 1).map((part, i) => row('nova', `${keyed(part.id === 'hello' ? hello(station) : part)}${i === n && intro.stage < BRIEFING_DONE && intro.stage >= 0 && !ack?.hold ? '<span class="tl-cur"></span>' : ''}`, part.id === 'reports' ? files : '')
      + (ack && i > 0 && i < last && (i < n || intro.stage >= BRIEFING_DONE) ? row('mc', 'Copy.') : '')
      + (ack?.hold && i === n ? row('mc', '<span class="tl-cur"></span>', `<div class="actions">${btn('COPY', 'ack', { cls: 'btn-primary' })}</div>`, 'tl-draft') : '')).join('');
    if (intro.stage < 0) {
      const s = intro.saved && intro.saved.phase === 'play' ? intro.saved : null;
      const openTag = s ? `<span class="hc-tag hc-tag-still">CASE ${esc(s.code)} · OXYGEN&nbsp;<span data-timer>${fmtClock(s.remainingMs)}</span></span>` : '';
      const cont = btn('CONTINUE', 'continue', { cls: 'btn-primary' });
      const homeAlt = intro.homeAlt || 'strip';
      if (s && intro.heldBig) {
        const on = Math.ceil(Math.max(0, s.remainingMs / OXYGEN_MS) * 20);
        return win(`CASE ${esc(s.code)}`, `<p class="held-label">OXYGEN</p>
          <div class="status-o2"><span class="timer" data-timer>${fmtClock(s.remainingMs)}</span><span class="meter" data-meter>${Array.from({ length: 20 }, (_, i) => `<i class="${i < on ? 'on' : ''}"></i>`).join('')}</span></div>
          <p class="held-label held-q">QUESTIONS ${MAX_QUESTIONS - (s.asked || 0)}/${MAX_QUESTIONS}</p>
          <div class="tl-accept"><span class="hc-tag hc-tag-still">CASE OPEN</span>${cont}</div>`, { cls: 'win-held win-open' })
          + win(`CASE ${esc(intro.next)}`, `<div class="held-row"><span class="hc-tag">INCOMING TRANSMISSION</span>${btn('ACCEPT', 'accept', { cls: 'btn-primary' })}</div>`, { cls: 'win-call' });
      }
      if (s && homeAlt !== 'row') {
        const call = (tag) => win('NOVA ON KEPLER-9', `<div class="term">${briefing}<div class="tl-accept"><span class="hc-tag">${tag}</span>${btn('ACCEPT', 'accept')}</div></div>`, { cls: 'win-ask win-term' });
        if (homeAlt === 'two') {
          return `<div class="req-two">${win('NOVA ON KEPLER-9', `<div class="term">${row('nova', esc(s.last || hello(intro.next).text))}<div class="tl-accept">${openTag}${cont}</div></div>`, { cls: 'win-ask win-term' })}
            ${call(`CASE ${esc(intro.next)} · INCOMING TRANSMISSION`)}</div>`;
        }
        const held = intro.heldRow
          ? win(`CASE ${esc(s.code)}`, `<span class="hc-tag hc-tag-still">OXYGEN&nbsp;<span data-timer>${fmtClock(s.remainingMs)}</span></span>${cont}`, { cls: 'win-held win-report rep is-closed is-bar held-bar' })
          : win(`CASE ${esc(s.code)}`, `<div class="held-row"><span class="hc-tag hc-tag-still">OXYGEN&nbsp;<span data-timer>${fmtClock(s.remainingMs)}</span></span>${cont}</div>`, { cls: 'win-held' });
        return intro.heldBelow ? `${call('INCOMING TRANSMISSION')}${held}` : `${held}${call('INCOMING TRANSMISSION')}`;
      }
      const open = s ? `<div class="tl-accept tl-open">${openTag}${cont}</div>` : '';
      return win('NOVA ON KEPLER-9', `<div class="term">${briefing}${open}
        <div class="tl-accept"><span class="hc-tag">INCOMING TRANSMISSION</span>${btn('ACCEPT', 'accept', { cls: s ? '' : 'btn-primary' })}</div></div>`, { cls: 'win-ask win-term' });
    }
    const skip = ack ? '' : `<div class="tl tl-keys tl-skip"><div class="tl-wide"><div class="actions">${btn('SKIP BRIEFING', 'skip')}</div></div></div>`;
    if (intro.stage < BRIEFING_DONE) return win('NOVA ON KEPLER-9', `<div class="term">${briefing}${skip}</div>`, { cls: 'win-ask win-term' });
  }
  const codeNova = Boolean(intro?.codeNova);
  const codeBtn = codeNova ? btn('CODE', 'code-step', { cls: 'btn-danger', attrs: 'data-v="1"' }) : '';
  const reply = (intro?.reply || []).map((l) => row('nova', esc(l).replace(/ID (\d+)/g, 'ID&nbsp;$1').replace(/ (\S+)$/, '&nbsp;$1').replace(/^WARNING:/, '<span class="t-red">WARNING:</span>').replace(/FAILED\./, '<span class="t-red">FAILED</span>.'), '', 'tl-reply')).join('');
  const keysRow = (html) => `<div class="tl tl-keys"><div class="tl-wide"><div class="actions">${html}</div></div></div>`;
  const sendRow = (q) => {
    const st = intro?.sendStyle;
    if (!st) return keysRow(`${q ? btn(`QUESTION&nbsp;${left}/${MAX_QUESTIONS}`, 'ask-step', { cls: 'btn-primary', attrs: 'data-v="1"' }) : ''}${codeBtn}`);
    const items = [q && ['question', 'ask-step', 'QUESTION'], codeNova && ['code', 'code-step', 'CODE']].filter(Boolean);
    if (st === 'cmd') return row('mc', `<span class="tl-cmds">${items.map(([k, a, l]) => `<button type="button" class="tl-cmd tl-cmd-${k}" data-act="${a}" data-v="1">${l.toLowerCase()}</button>`).join('<span class="tl-cmd-sep">/</span>')}</span><span class="tl-cur"></span>`, '', 'tl-draft');
    if (st === 'menu') return row('mc', '<span class="tl-cur"></span>', `<div class="tl-menu">${items.map(([k, a, l], i) => `<button type="button" class="tl-cmd tl-cmd-${k}" data-act="${a}" data-v="1"><b>[${i + 1}]</b> ${l}</button>`).join('')}</div>`, 'tl-draft');
    if (st === 'att') return row('mc', '<span class="tl-cur"></span>', `<div class="atts">${items.map(([k, a, l]) => `<button type="button" class="att tl-cmd-${k}" data-act="${a}" data-v="1">&gt; ${l}</button>`).join('')}</div>`, 'tl-draft');
    if (st === 'mini') return row('mc', '<span class="tl-cur"></span>', `<div class="actions tl-mini">${items.map(([k, a, l]) => btn(l, a, { cls: `btn-mini ${k === 'code' ? 'btn-danger' : 'btn-primary'}`, attrs: 'data-v="1"' })).join('')}</div>`, 'tl-draft');
    if (st === 'chip') return row('mc', '<span class="tl-cur"></span>', `<div class="tl-chips">${items.map(([k, a, l]) => `<button type="button" class="chip tl-chip-${k}" data-act="${a}" data-v="1">${l}</button>`).join('')}</div>`, 'tl-draft');
    if (st === 'tag') return row('mc', `<span class="tl-tags">${items.map(([k, a, l]) => `<button type="button" class="tl-tag tl-tag-${k}" data-act="${a}" data-v="1">${l}</button>`).join('')}</span><span class="tl-cur"></span>`, '', 'tl-draft');
    return row('mc', '<span class="tl-cur"></span>', `<div class="tl-keysmenu">${items.map(([k, a, l], i) => `<button type="button" class="tl-keyitem tl-keyitem-${k}" data-act="${a}" data-v="1" data-key="${i + 1}"><kbd>${i + 1}</kbd>${l}</button>`).join('')}</div>`, 'tl-draft');
  };
  const keys = intro?.keysOnBar ? '' : null;
  const quiet = (keys === '' ? row('mc', '<span class="tl-cur"></span>', '', 'tl-draft') : sendRow(true));
  const hint = 'Tap a door to ask if it opened, or a module to ask about motion.';
  const hintAs = intro?.hintAs || 'draft';
  const guide = (text, wide = '') => (hintAs === 'sys'
    ? `<div class="tl tl-sys"><span class="tl-who"></span><div class="tl-txt">${text}</div>${wide ? `<div class="tl-wide">${wide}</div>` : ''}</div>`
    : hintAs === 'draft' ? row('mc', `<span class="tl-ph">${text}</span><span class="tl-cur"></span>`, wide, 'tl-draft') : row('nova', text, wide));
  let live;
  if (intro?.codeHere) live = row('nova', 'The number of the false report, followed by the saboteur\'s ID. One attempt.') + codeLine(state);
  else if (codeNova && state.codeStep) {
    const endKey0 = intro?.endKey && reply ? keysRow(btn(intro.endKey === 'report' ? 'INCIDENT REPORT' : 'CLOSE CASE', 'close-case', { cls: intro.failed ? 'btn-danger' : 'btn-primary' })) : '';
    live = (state.codeStep >= 3 ? row('mc', `<b class="code-sent">${esc(state.sentCode)}</b>`) + reply + endKey0 : codeLine(state, { cancel: true, out: Boolean(intro.codeAsk), c: intro.c }));
  } else if (intro?.archived || (codeNova && reply)) {
    const endKey = intro?.endKey ? keysRow(btn(intro.endKey === 'report' ? 'INCIDENT REPORT' : 'CLOSE CASE', 'close-case', { cls: intro.failed ? 'btn-danger' : 'btn-primary' })) : '';
    live = reply + endKey;
  }
  else if (left <= 0) live = row('nova', 'I can\'t read the sensor logs any&nbsp;more.') + (codeNova && !intro?.keysOnBar ? sendRow(false) : '');
  else if (mode === 'cmd') {
    const line = d.what
      ? esc(questionText(q)).replace(esc(place), (m) => `<b class="slot">${m}</b>`)
        .replace(`between ${fmtTime(d.a)} and ${fmtTime(d.b)}`, `between <span class="slot slot-time"><button type="button" data-act="draft-step" data-d="-5" aria-label="5 minutes earlier">&#9664;</button>${fmtTime(d.a)} and ${fmtTime(d.b)}<button type="button" data-act="draft-step" data-d="5" aria-label="5 minutes later">&#9654;</button></span>`)
      : 'Tap a door or a module.';
    live = row('nova', hint, model) + row('mc', `${line}<span class="tl-cur"></span>`, send, 'tl-draft');
  } else {
    const times = GRID.slice(0, -2).map((a) => `<button type="button" class="chip ${a === d.a ? 'is-on' : ''}" data-act="draft-time" data-v="${a}">${fmtTime(a)}&ndash;${fmtTime(a + 10)}</button>`).join('');
    const edit = (v, label) => `<button type="button" class="tl-edit" data-act="ask-step" data-v="${v}">${label}</button>`;
    const offline = state.offTap ? (hintAs === 'draft' && step === 1 ? '' : guide(hint)) + row('nova', 'Life Support cannot be selected: its sensors are offline.', step === 1 ? model : '', 'tl-off') + (hintAs === 'draft' && step === 1 ? guide(hint) : '') : '';
    const form = intro?.askForm;
    if (form && step > 0) {
      const slot = (txt) => `<span class="tl-slot is-active">${txt}</span>`;
      const back = (v, txt) => `<button type="button" class="tl-edit" data-act="ask-step" data-v="${v}">${txt}</button>`;
      const door = d.kind === 'hatch';
      const name = d.what ? esc(door ? MOD_NAME[d.what.split('-')[0]] : MOD_NAME[d.what]) : '';
      const where = step === 2
        ? `${slot(d.what ? `${name}<span class="tl-cur"></span>` : '<span class="tl-cur"></span>________')}${door ? ` ${back(1, 'door')}` : ''}`
        : back(2, door && d.what ? esc(doorName(d.what)) : name);
      const when = step === 3 ? slot(d.a != null ? `${fmtTime(d.a)}&ndash;${fmtTime(d.b)}<span class="tl-cur"></span>` : '<span class="tl-cur"></span>__:__&ndash;__:__')
        : d.a != null ? back(3, `${fmtTime(d.a)}&ndash;${fmtTime(d.b)}`) : '<span class="tl-slot">__:__&ndash;__:__</span>';
      const sentence = door ? `Did the ${where} open during ${when}?`
        : `Was there ${step === 2 ? back(1, 'motion') : 'motion'} ${d.what === 'B' ? 'on' : 'in'} the ${where} during ${when}?`;
      const kinds = `<div class="tw-keys kind-keys">${[['hatch', 'DOOR'], ['motion', 'MOTION']].map(([k, l]) => `<button type="button" class="chip" data-act="draft-kind" data-v="${k}">${l}</button>`).join('')}</div>`;
      const six = `<div class="tw-keys">${[0, 10, 20, 30, 40, 50].map((a) => `<button type="button" class="chip" data-act="draft-time" data-v="${a}">${fmtTime(a)}&ndash;${fmtTime(a + 10)}</button>`).join('')}</div>`;
      const askHint = 'Ask if a door opened, or if there was motion in a module.';
      const line = step === 1 ? (intro?.hintUnder
        ? row('mc', `<span class="tl-cur"></span><span class="tl-ph tl-ghost" aria-hidden="true">${GHOST.motion}</span>`, `<p class="tl-ph code-rule">${askHint}</p>${kinds}`, 'tl-draft')
        : row('mc', `<span class="tl-ph">${askHint}</span><span class="tl-cur"></span>`, kinds, 'tl-draft'))
        : step === 2 ? row('mc', sentence, intro?.wide ? '' : model, 'tl-draft')
          : step === 3 ? row('mc', sentence, six, 'tl-draft')
            : row('mc', sentence, `<div class="actions">${btn('SEND QUESTION', 'send-question', { cls: 'btn-primary', disabled: !d.what })}</div>`, 'tl-draft');
      live = (state.offTap ? row('nova', 'Life Support cannot be selected: its sensors are offline.', '', 'tl-off') : '') + line;
    } else
    live = step === 0 ? quiet : (offline || guide(hint, step === 1 ? model : ''))
      + (step > 1 ? row('mc', edit(1, esc(place))) + guide('Which 10 minutes?', step === 2 ? `<div class="tw-keys">${times}</div>` : '') : '')
      + (step > 2 ? row('mc', edit(2, `${fmtTime(d.a)}&ndash;${fmtTime(d.b)}`)) + row('mc', `${esc(questionText(q))}<span class="tl-cur"></span>`, send, 'tl-draft') : '');
  }
  return win('NOVA ON KEPLER-9', `<div class="term">${briefing}${past}${live}</div>`, { cls: 'win-ask win-term' });
}


export const codeShow = (v) => `<b>${esc(v)}</b><span class="tl-cur"></span><span class="code-rest">${'_'.repeat(Math.max(0, 2 - v.length))}</span>`;
const codeField = (v) => `<label class="code-type"><input class="code-line" data-field="code" inputmode="numeric" autocomplete="off" maxlength="3" pattern="[0-9]*" value="${esc(v)}" aria-label="Lockout code"><span class="code-show" aria-hidden="true">${codeShow(v)}</span></label>`;
const codeReps = (c) => (c ? `<div class="code-reps"><div class="code-rep code-rep-head"><span>REPORT</span><span>CREW</span><span>ID</span></div>${c.order.map((p, i) => `<div class="code-rep"><b>${i + 1}</b><span>${esc(PEOPLE[p].name)}</span><b>${PEOPLE[p].id}</b></div>`).join('')}</div>` : '');
export const codeLine = (state, { cancel = false, out = false, c = null } = {}) => {
  const v = state.codeInput || '';
  const ok = /^\d{3}$/.test(v);
  if (out) {
    const row = (html, wide) => `<div class="tl tl-mc tl-draft"><span class="tl-who">MC</span><div class="tl-txt">${html}</div>${wide ? `<div class="tl-wide">${wide}</div>` : ''}</div>`;
    return state.confirming && ok
      ? row(`<b class="code-sent">${esc(v)}</b><span class="tl-cur"></span>`, '')
      : row(`${codeField(v)}`,
        `<p class="tl-ph code-rule">False report number, then the saboteur's ID. There&nbsp;is only one&nbsp;attempt.</p>${codeReps(c)}<div class="actions">${cancel ? btn('CANCEL', 'code-step', { attrs: 'data-v="0"' }) : ''}${btn('SEND CODE', 'send-code', { cls: 'btn-primary', disabled: !ok })}</div>`);
  }
  const flag = state.codeFlag ? `<p class="code-flag">${esc(state.codeFlag)}</p>` : '';
  const mc = (html, wide) => `<div class="tl tl-mc tl-draft"><span class="tl-who">MC</span><div class="tl-txt">${html}</div><div class="tl-wide">${wide}</div></div>`;
  return state.confirming && ok
    ? mc(`<b class="code-sent">${esc(v)}</b>`, `<p class="code-ask">Send code <b>${esc(v)}</b>? There is only one attempt.</p><div class="actions">${btn('CONFIRM', 'confirm-code', { cls: 'btn-danger' })}${btn('CANCEL', 'cancel-code')}</div>`)
    : mc(`${codeField(v)}`,
      `${flag}<div class="actions">${cancel ? btn('CANCEL', 'code-step', { attrs: 'data-v="0"' }) : ''}${btn('SEND CODE', 'send-code', { cls: 'btn-primary', disabled: !ok })}<span class="note">${v && !ok ? 'The code has 3 digits.' : 'One attempt.'}</span></div>`);
};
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


export function screenHome(view = {}) {
  const s = view.saved;
  const style = view.homeStyle || 'now';
  const open = s && (s.phase === 'briefing' || s.phase === 'play');
  const oxygen = s && s.phase === 'play' ? `<span data-timer>${fmtClock(s.remainingMs)}</span>` : null;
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
  const startInside = style === 'tx' || style === 'mix';
  return `<main class="screen screen-briefing">
    ${caseBar(c)}
    <div class="brief-grid">
      ${briefingPanel({ style, start: startInside, typed: !view.static })}
      ${mapPanel(view.state.mapSel)}
    </div>
    ${startInside ? '' : `<div class="menu">${btn('START MISSION', 'start-mission', { cls: 'btn-primary' })}</div>`}
  </main>`;
}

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

export function quitModal(c) {
  return `<div class="modal" data-act="cancel-quit">
    <div class="modal-inner" data-stop>
      ${win('POWER OFF CONSOLE', `
        <p>Case ${esc(c.code)} is still open. Are you sure you want to power off?</p>
        <div class="actions">${btn('POWER OFF', 'confirm-quit', { cls: 'btn-danger' })}${btn('CANCEL', 'cancel-quit')}</div>`, { tone: 'amber' })}
    </div>
  </div>`;
}

export function accessModal(kind) {
  const [text, keys] = kind === 'new'
    ? ['You are already accessing Mission Control from another console. Access it from this one instead?', `${btn('ACCESS', 'access', { cls: 'btn-primary' })}${btn('CANCEL', 'access-off')}`]
    : ['Mission Control is being accessed from another&nbsp;console.', btn('ACCESS', 'access', { cls: 'btn-primary' })];
  return `<div class="modal"><div class="modal-inner" data-stop>${win('ACCESS CONSOLE', `<p>${text}</p><div class="actions">${keys}</div>`, { tone: 'amber' })}</div></div>`;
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

function incidentBody(c) {
  const proved = proofLines(c).map((pr) => `<p class="mono pl">&gt; ${esc(pr.text)} <b>${pr.answer}</b></p>${pr.why ? `<p>${esc(pr.why)}</p>` : ''}`).join('');
  const s = c.sab, n = c.order.indexOf(s) + 1;
  const section = (h, html) => `<div class="sol-sec"><h3 class="sub">${h}</h3>${html}</div>`;
  return `${section('THE SABOTEUR', `<p><b>${esc(PEOPLE[s].name)}</b>, ID&nbsp;${PEOPLE[s].id}.<br>Report ${String(n).padStart(2, '0')} was false.</p>`)}
      ${section('WHAT PROVED IT', proved)}`;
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

const OUTCOME = { right: 'MISSION SUCCESSFUL', wrong: 'MISSION FAILED', timeout: 'MISSION FAILED', abandoned: 'MISSION ABANDONED' };
const outcome = (e) => `<span class="arch-${e.ending}">${OUTCOME[e.ending]}</span>`;
const SHEET_OUTCOME = { right: 'Correct code', wrong: 'Wrong code', timeout: 'Time up', abandoned: 'Abandoned' };
const CASE_STATE = { right: 'Closed · Successful', wrong: 'Closed · Failed', timeout: 'Closed · Failed', abandoned: 'Abandoned' };
const CASE_SHORT = { right: 'SUCCESSFUL', wrong: 'FAILED', timeout: 'FAILED', abandoned: 'ABANDONED' };
const MISSION_OUTCOME = { right: 'Successful', wrong: 'Failed', timeout: 'Failed', abandoned: 'Failed' };
const fileSum = (e, { status = false, outcome = true } = {}) => `<dl class="notes file-sum">
    ${status ? `<div><dt>STATUS_</dt><dd class="arch-${e.ending}">${CASE_STATE[e.ending]}</dd></div>` : ''}
    ${outcome === 'mission' ? `<div><dt>MISSION OUTCOME_</dt><dd>${MISSION_OUTCOME[e.ending]}</dd></div>` : !outcome || (status && e.ending === 'abandoned') ? '' : `<div><dt>OUTCOME_</dt><dd>${SHEET_OUTCOME[e.ending]}</dd></div>`}
    ${e.ending === 'timeout' || e.ending === 'abandoned' ? '' : `<div><dt>CODE SENT_</dt><dd>${esc(e.sent)}</dd></div>`}
    <div><dt>QUESTIONS SENT_</dt><dd>${e.asked} of ${MAX_QUESTIONS}</dd></div>
    ${e.ending === 'timeout' ? '' : `<div><dt>OXYGEN LEFT_</dt><dd>${fmtClock(e.left)}</dd></div>`}</dl>`;
const fileDocs = (c, open = [], style = 'rows', mark = false) => `<div class="term docs ${mark ? 'cf-docs' : ''}">${c.order.map((p) => {
  const on = open.includes(p);
  return `<button type="button" class="att doc-row ${mark && p === c.sab ? 'is-false' : ''}" data-act="file-doc" data-p="${p}" aria-expanded="${on}">${mark ? '<span>' : ''}${on ? '&minus;' : '+'} ${reportName(c, p)}${mark ? `</span>${p === c.sab ? '<span>FALSE</span>' : ''}` : ''}</button>${on ? `<div class="doc-open">${reportAlt(c, p, style || 'rows')}</div>` : ''}`;
}).join('')}</div>`;
const joined = (s) => s.replace(/(\d\d:\d\d)–(\d\d:\d\d)/g, '$1\u2060–\u2060$2').replace(/Life Support/g, 'Life\u00a0Support').replace(/ECHO-7/g, 'ECHO-\u20607');
function closedBody(e, c, docs, docStyle) {
  const sec = (h, html, cls = '') => `<div class="sol-sec ${cls}"><h3 class="sub">${h}</h3>${html}</div>`;
  const line = (text, ans) => `<p class="cf-q">${joined(esc(text))} <b>${ans}</b></p>`;
  const stat = (v, label) => `<div><b>${esc(v)}</b><span>${label}</span></div>`;
  const sent = e.ending === 'right' || e.ending === 'wrong' ? e.sent : null;
  const accused = e.ending === 'wrong' ? c.order[Number(sent[0]) - 1] : null;
  const card = (p) => `<div class="crew-id"><span class="crew-photo">${portrait(p)}</span><span class="crew-who"><b class="crew-name">${esc(PEOPLE[p].short.toUpperCase())}</b><span class="crew-role">${esc(PEOPLE[p].role)}</span><span class="crew-chip">ID ${PEOPLE[p].id}</span></span></div>`;
  const saboteur = sec('THE SABOTEUR', card(c.sab), 'cf-sab');
  const log = e.log || [];
  const asked = log.map((x) => questionText(x.q));
  const proved = proofLines(c).map((l) => `${asked.includes(l.text) ? '' : line(l.text, l.answer)}${l.why ? `<p>${joined(esc(l.why))}</p>` : ''}`).join('');
  return `<p class="file-head arch-${e.ending === 'right' ? 'right' : 'wrong'}">${OUTCOME[e.ending === 'abandoned' ? 'wrong' : e.ending]}</p>
    ${e.ending === 'timeout' ? '' : `<div class="cf-stats">${sent ? stat(sent, 'Code sent') : ''}${stat(fmtClock(e.left), 'Oxygen left')}</div>`}
    <div class="file-report cf">${accused ? `<div class="cf-two">${saboteur}${sec('YOU ACCUSED', card(accused), 'cf-sab cf-acc')}</div>` : saboteur}
    ${log.length ? sec('YOUR QUESTIONS', log.map((x, i) => line(asked[i], ANSWERS[x.ans] || '')).join('')) : ''}${sec(`EVIDENCE AGAINST ${joined(esc(PEOPLE[c.sab].short.toUpperCase()))}`, proved)}</div>
    ${fileDocs(c, docs || [], docStyle || 'rows', true)}`;
}
export function caseFile(e, { c = null, report = false, bar = '', docs = null, docStyle = '', short = false, close = false, filed = false } = {}) {
  const red = e.ending !== 'right';
  if (short && c) {
    return win(`CASE ${esc(e.code)}`, `${filed ? closedBody(e, c, docs, docStyle) : `<p class="file-head">${OUTCOME[e.ending]}</p><div class="file-report file-short">${incidentBody(c)}</div>`}
      <div class="tl-accept file-foot"><span class="hc-tag hc-tag-still">CASE CLOSED</span>${close ? btn('CLOSE', 'close-file') : ''}</div>`, { cls: `win-file ${red ? 'is-red' : 'is-ok'}`, tone: red ? 'red' : '', bar });
  }
  const toggle = `<button type="button" class="rep-toggle" data-act="file-report" aria-expanded="true" aria-label="Close the incident report">&minus;</button>`;
  return win(`CASE ${esc(e.code)}`, `
    <p class="file-head">${OUTCOME[e.ending]}</p>
    ${fileSum(e)}
    ${docs && c ? fileDocs(c, docs, docStyle) : ''}
    ${report && c ? `<div class="file-report">${incidentBody(c, { log: e.log || [], sentCode: e.sent })}</div>` : ''}
    <div class="tl-accept file-foot"><span class="hc-tag hc-tag-still">CASE CLOSED</span>${report ? toggle : btn('INCIDENT REPORT', 'file-report', { cls: red ? 'btn-danger' : 'btn-primary' })}</div>`,
  { cls: `win-file ${red ? 'is-red' : 'is-ok'}`, tone: red ? 'red' : '', bar });
}
export function casesPanel(k) {
  const { style = 'tabs', tab = 'cases', open = null, incoming = null, archive = [], expand = null } = k;
  const caseId = (code) => `<b class="case-id">CASE ${esc(code)}</b>`;
  const list = () => `<div class="term arch">${archive.map((e) => {
    const isOpen = expand === e.code;
    const line = `<button type="button" class="att arch-row" data-act="archive-case" data-code="${esc(e.code)}" aria-expanded="${isOpen}"><span>${isOpen ? '&minus;' : '+'} CASE ${esc(e.code)}</span>${k.status === 'inside' ? '' : k.status === 'closed' ? `<span class="arch-${e.ending === 'right' ? 'right' : 'wrong'}">${e.ending === 'abandoned' ? 'ABANDONED' : 'CLOSED'}</span>` : k.status === 'short' || k.status === 'mission' ? `<span class="arch-${e.ending}">${CASE_SHORT[e.ending]}</span>` : outcome(e)}</button>`;
    const sum = fileSum(e, { status: k.status === 'inside', outcome: k.status === 'mission' || k.status === 'closed' ? 'mission' : k.status !== 'short' });
    if (!isOpen) return line;
    if (k.filed) return `${line}<div class="arch-open">${closedBody(e, k.fileC, k.docs, k.docStyle)}</div>`;
    if (k.docs) {
      const foot = k.reportDirect
        ? `<div class="file-report">${incidentBody(k.fileC, { log: e.log || [], sentCode: e.sent })}</div>`
        : k.report
        ? `<div class="file-report">${incidentBody(k.fileC, { log: e.log || [], sentCode: e.sent })}</div><div class="rep-foot"><button type="button" class="rep-toggle" data-act="file-report" aria-expanded="true" aria-label="Close the incident report">&minus;</button></div>`
        : `<div class="actions">${btn('INCIDENT REPORT', 'file-report', { cls: e.ending === 'right' ? 'btn-primary' : 'btn-danger' })}</div>`;
      return `${line}<div class="arch-open">${sum}${fileDocs(k.fileC, k.docs, k.docStyle)}${foot}</div>`;
    }
    return `${line}<div class="arch-open">${fileSum(e)}<div class="actions">${btn('INCIDENT REPORT', 'file-report', { cls: e.ending === 'right' ? 'btn-primary' : 'btn-danger' })}</div></div>`;
  }).join('')}</div>`;
  if (style === 'tabs2') {
    const on = tab === 'archive' ? 2 : 1;
    const tabBtn = (n, v, label) => `<button type="button" role="tab" class="win-title tab2 tab2-${n} ${on === n ? 'is-on' : ''}" data-act="home-tab" data-v="${v}" aria-selected="${on === n}">${label}</button>`;
    const rows = `<div class="case-rows">${open ? `<div class="case-row"><span class="case-what">${caseId(open.code)}<span class="hc-tag hc-tag-still">OXYGEN&nbsp;<span data-timer>${fmtClock(open.remainingMs)}</span></span></span>${btn('CONTINUE', 'continue', { cls: 'btn-primary' })}</div>` : ''}${incoming ? `<div class="case-row"><span class="case-what">${caseId(incoming.code)}<span class="hc-tag">INCOMING TRANSMISSION</span></span>${btn('ACCEPT', 'accept', { cls: open ? '' : 'btn-primary' })}</div>
      <div class="term case-said"><div class="tl tl-nova"><span class="tl-who">NOVA</span><div class="tl-txt">${keyed(hello(incoming.code))}</div></div></div>` : ''}</div>`;
    return `<section class="win win-cases win-tabs2 tabs2-${['tall', 'trap', 'cut'].includes(k.tabs) ? k.tabs : 'norm'}${k.tabs === 'game' ? ' tabs2-game' : ''} tabs2-on-${on}"><header class="win-bar" role="tablist"><i class="tab2-shade" aria-hidden="true"></i><i class="tab2-line" aria-hidden="true"></i>${tabBtn(1, 'cases', 'CASES')}${tabBtn(2, 'archive', 'ARCHIVE')}</header><div class="win-body">${on === 2 ? list() : rows}</div></section>`;
  }
  if (style === 'link') {
    if (tab === 'archive') return win('ARCHIVE', list(), { cls: 'win-archive', bar: '<button type="button" class="win-alt" data-act="home-tab" data-v="cases">CASES</button>' });
    if (!archive.length) return k.chat;
    const i = k.chat.lastIndexOf('<h2 class="win-title">NOVA ON KEPLER-9</h2>');
    const at = i + '<h2 class="win-title">NOVA ON KEPLER-9</h2>'.length;
    return `${k.chat.slice(0, at)}<button type="button" class="win-alt" data-act="home-tab" data-v="archive">ARCHIVE · ${archive.length}</button>${k.chat.slice(at)}`;
  }
  if (style === 'stack' || style === 'key') {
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


const NOTES = [
  ['situation', 'SITUATION_', '03:00 · Recycler sabotaged · Every module sealed', ['03:00', 'sabotaged', 'sealed']],
  ['saboteur', 'SABOTEUR_', 'Whoever was in Life Support', ['saboteur.']],
  ['reports', 'REPORTS_', '4 reports · One is false', ['where they were.', 'false.']],
  ['sensors', 'SENSORS_', 'Hatch openings · Motion · No names recorded', ['hatch openings', 'motion', 'names.']],
  ['link', 'SENSOR LOGS_', 'Damaged · 2 questions', ['failing', '2 times.']],
  ['code', 'CODE_', 'False report number + saboteur\'s ID · One attempt', ['saboteur\'s ID', 'One attempt.']],
  ['oxygen', 'OXYGEN_', '10 minutes', ['10 minutes']],
];
const noteAt = (id, i) => {
  const text = BPARTS[id]?.text || '';
  const words = NOTES.find((n) => n[0] === id)[3][i];
  const k = words ? text.indexOf(words) : -1;
  return k < 0 ? text.length : k + words.length;
};
export const liveSide = (tab, stage, noting = false) => (tab === 'map' && stage >= briefingAt('sensors') ? 'map' : tab === 'code' && stage >= briefingAt('code') ? 'code' : tab === 'briefing' ? 'briefing' : stage >= BRIEFING_DONE && !noting ? 'map' : 'briefing');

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
  const at = briefingAt;
  const has = (id) => stage >= at(id);
  const detail = view.mapDetail || {};
  const codeAlt = stage >= BRIEFING_DONE ? view.codeAlt || '' : '';
  const chat = askTerm(state, 'thread', detail, { stage, c, saved: view.saved, ack: view.ack, homeAlt: view.homeAlt, heldBelow: Boolean(view.heldBelow), heldRow: Boolean(view.heldRow), next: view.nextCode, codeHere: codeAlt === 'chat' && state.tab === 'code', codeNova: codeAlt === 'nova', codeAsk: view.codeAsk, reply: view.reply, archived: Boolean(view.archived), hintAs: view.hintAs, sendStyle: view.sendStyle, askForm: view.askForm, endKey: view.endKey, failed: state.ending && state.ending !== 'right', keysOnBar: Boolean(view.panelKeys && wide), wide: wide && !view.mapInChat, heldBig: Boolean(view.heldBig), hintUnder: Boolean(view.hintUnder) });
  if (stage < 0) {
    const arch = view.archive ? archivePanel(view.archive) : '';
    if (view.cases) {
      const k = view.cases;
      const reading = Boolean(k.docs && (k.file || k.expand));
      const title = view.homeTitle && !reading ? `<h1 class="home-title ht-${view.homeTitle}">MISSION <span>CONTROL</span></h1>` : '';
      const back = '<button type="button" class="win-alt" data-act="home-tab" data-v="archive">ARCHIVE</button>';
      const panel = k.file ? caseFile(k.file, { c: k.fileC, report: k.report, bar: back, docs: k.docs, docStyle: k.docStyle }) : k.only ? '' : casesPanel({ ...k, chat });
      if (k.file && k.reports) {
        const reps = reportsPanel(k.fileC, 'crewwin', { bare: true, open: k.reports === true ? [] : k.reports });
        return wide
          ? `<main class="screen screen-live live-wide live-filed"><div class="live-col live-mid">${panel}</div><div class="live-col live-right">${reps}</div></main>`
          : `<main class="screen screen-live live-filed">${panel}${reps}</main>`;
      }
      const over = k.modal ? `<div class="modal" data-act="close-modal"><div class="modal-inner" data-stop>${win(`CASE ${esc(k.modal.code)} // INCIDENT REPORT`, `${incidentBody(k.fileC, { log: k.modal.log || [], sentCode: k.modal.sent })}<div class="actions">${btn('CLOSE', 'close-modal')}</div>`, { cls: 'win-incident' })}</div></div>` : '';
      return `<main class="screen screen-live live-request live-cases ${title ? 'has-title' : ''} ${reading ? 'is-reading' : ''}"><div class="live-col">${title}${k.last ? caseFile(k.last, { c: k.fileC, report: k.report, short: true, close: Boolean(k.close), filed: Boolean(k.filed), docs: k.docs, docStyle: k.docStyle }) : ''}${panel}</div>${over}</main>`;
    }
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
  const meters = !(view.barMeters && wide) && oxygen ? `<div class="live-meters is-one">${oxygen}</div>` : '';
  const reports = has('reports') ? reportsPanel(c, view.reportStyle || 'crewtop', { bare: true, open: state.openReports || [], closed: view.repClosed || '' }) : '';
  const step = state.askStep || 0, d = state.draft || {};
  const free = wide && state.phase === 'play' && stage >= BRIEFING_DONE && !view.noting && !state.codeStep && state.log.length < MAX_QUESTIONS;
  const pick = free && (step === 0 || step === 2);
  const kind = free && step === 1 ? 'none' : free && step === 2 ? d.kind : null;
  const model = has('sensors') ? mapPanel(wide && step > 0 ? d.what : state.mapSel, { detail: kind ? { ...detail, only: kind } : detail, act: !wide ? 'map-sel' : pick ? 'draft-place' : '', only: kind === 'hatch' ? 'hatch' : kind === 'motion' ? 'room' : null }) : '';
  const code = has('code') && codeAlt !== 'nova' ? codePanel(state, { ui: codeAlt ? 'term' : '' }) : '';
  const incident = view.archived ? win('INCIDENT REPORT', incidentBody(c, { log: state.log, sentCode: state.sentCode }), { cls: 'win-incident' }) : '';
  const tab = state.tab || 'ask';
  const ask = view.codeAsk && codeAlt === 'nova' ? codeAsk(state, view.codeAsk) : '';
  const modals = `${state.profile ? profileModal(c, state.profile) : ''}${view.quitOpen ? quitModal(c) : ''}${view.codeAsk === 'modal' ? ask : ''}`;
  const critical = !view.noCritStrip && remainingMs <= 60000 && remainingMs > 0 && has('oxygen') && state.phase !== 'ending' ? `<div class="alarm-strip" role="alert">${warningIcon()}<span>OXYGEN CRITICAL // LESS&nbsp;THAN&nbsp;ONE&nbsp;MINUTE</span></div>` : '';
  const strips = view.codeAsk === 'banner' && ask ? `<div class="live-strips">${critical}${ask}</div>` : critical;
  if (wide && view.twoCols) {
    return `<main class="screen screen-live live-wide ${reports ? 'live-two' : 'live-alone'}">${strips}
      <div class="live-pair"><div class="live-col live-chat">${chat}</div></div>
      ${reports ? `<div class="live-col live-right">${reports}</div>` : ''}
      ${modals}</main>`;
  }
  if (wide) {
    const side = incident || model;
    const codeSide = codeAlt === 'side' && tab === 'code' ? code : '';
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
    : incident && tab === 'incident' ? incident : { reports, ask: chat }[tab] || chat;
  return `<main class="screen screen-live">${meters}${strips}${channel}${modals}</main>`;
}

export function screen(view) {
  if (view.shell) return consoleScreen(view, screen);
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
    draft: { kind: 'hatch', what: null, a: 0, b: 60 },
    log: [], codeInput: '', codeFlag: null, confirming: false, sentCode: null, ending: null,
    timer: { elapsed: 0, since: null, speed: 1 },
    profile: null, mapSel: 'L',
  };
}
