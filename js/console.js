import { BRIEFING_DONE, briefingAt } from './texts.js';
import { esc, fmtClock, warningIcon, MAX_QUESTIONS as MAXQ, statusBar, reportsPanel, mapPanel, askPanel, briefingPanel, codePanel, profileModal, quitModal, liveSide, MAX_QUESTIONS, OXYGEN_MS } from './ui.js';

const lamp = (label, cls = '') => `<span class="cs-lamp ${cls}"><i></i>${label}</span>`;
const sysLine = (c) => `<div class="cs-sys"><span>MC-OS // MISSION CONTROL</span><span>KEPLER-9 LINK${c ? ` · CASE ${esc(c.code)}` : ''}</span></div>`;
const critical = (view) => view.state.phase === 'play' && view.remainingMs <= 60000;
const lamps = (view) => lamp('PWR', 'is-on') + lamp('LINK', 'is-warn') + lamp('ALARM', critical(view) ? 'is-alarm' : '');
const fxClass = (view) => (view.fx || []).map((f) => `fx-${f}`).join(' ') + (view.fxFreeze ? ` fx-freeze-${view.fxFreeze}` : '');

const CHANNELS = [['reports', 'REPORTS'], ['map', 'MODEL'], ['comms', 'COMMS'], ['code', 'CODE']];
const commsTab = (tab) => (tab === 'briefing' ? 'briefing' : 'ask');

function commsContent(view) {
  const { state, c } = view;
  const sub = commsTab(state.tab);
  return `<nav class="cs-subkeys">
      <button type="button" class="cs-subkey ${sub === 'briefing' ? 'is-on' : ''}" data-act="tab" data-v="briefing">BRIEFING</button>
      <button type="button" class="cs-subkey ${sub === 'ask' ? 'is-on' : ''}" data-act="tab" data-v="ask">ASK NOVA</button>
    </nav>
    ${sub === 'briefing' ? briefingPanel({ typed: false, style: view.briefStyle || 'now' }) : askPanel(state, c, view.askWhere, view.mapDetail || {})}`;
}
const panelFor = (view, ch) => ({
  reports: () => reportsPanel(view.c, view.reportStyle || 'card'),
  map: () => mapPanel(view.state.mapSel, { detail: view.mapDetail || {} }),
  comms: () => commsContent(view),
  code: () => codePanel(view.state),
}[ch]());
const channelOf = (tab) => (tab === 'reports' || tab === 'map' || tab === 'code' ? tab : 'comms');

function o2Display(view) {
  const left = MAX_QUESTIONS - view.state.log.length;
  const frac = Math.max(0, view.remainingMs / OXYGEN_MS);
  return `<div class="cs-o2"><span class="cs-o2-label">O2</span><span class="cs-o2-val" data-timer>${fmtClock(view.remainingMs)}</span>
    <span class="cs-o2-bar"><i style="width:${Math.round(frac * 100)}%"></i></span></div>
    <div class="cs-q"><span class="cs-o2-label">QUESTIONS</span>${Array.from({ length: MAX_QUESTIONS }, (_, i) => lamp('', i < left ? 'is-q' : '')).join('')}</div>`;
}
const keycap = (label, act, v, { on = false, cls = '' } = {}) =>
  `<button type="button" class="cs-key ${on ? 'is-on' : ''} ${cls}" data-act="${act}" ${v ? `data-v="${v}"` : ''}><span>${label}</span></button>`;
const codeKey = (on) => `<div class="cs-guard"><span class="cs-guard-label">LOCKOUT</span>${keycap('CODE', 'tab', 'code', { on, cls: 'cs-key-red' })}</div>`;
const modals = (view) => `${view.state.profile ? profileModal(view.c, view.state.profile) : ''}${view.quitOpen ? quitModal(view.c) : ''}`;
const alarmStrip = (view) => (critical(view) ? '<div class="alarm-strip" role="alert"><span>OXYGEN CRITICAL // LESS&nbsp;THAN&nbsp;ONE&nbsp;MINUTE</span></div>' : '');


function monitorShell(view, inner) {
  return `<div class="cs cs-monitor ${fxClass(view)}">
    <div class="cs-glass"><div class="cs-scroll">${sysLine(view.c)}${inner}</div><div class="cs-fx" aria-hidden="true"></div></div>
    <div class="cs-panel">${lamps(view)}<span class="cs-brand">MISSION CONTROL</span></div>
  </div>`;
}


function monitor(label, html, cls = '') {
  return `<section class="cs-mon ${cls}"><div class="cs-mon-label">${label}</div>
    <div class="cs-mon-glass"><div class="cs-scroll">${html}</div><div class="cs-fx" aria-hidden="true"></div></div></section>`;
}
function deskShell(view, inner) {
  const { state } = view;
  const playing = state.phase === 'play';
  if (!playing) {
    return `<div class="cs cs-desk ${fxClass(view)}">
      <div class="cs-monitors cs-monitors-one">${monitor('MON 3 // COMMS · KEPLER-9', inner, 'cs-mon-main')}</div>
      <div class="cs-deskpanel">${lamps(view)}<span class="cs-brand">MISSION CONTROL</span></div>
    </div>`;
  }
  const ch = channelOf(state.tab);
  const monitors = view.wide
    ? `<div class="cs-monitors">
        ${monitor('MON 1 // REPORTS · RELAYED BY NOVA', panelFor(view, 'reports'))}
        ${monitor('MON 2 // STATION MODEL · ARCHIVE', panelFor(view, 'map'))}
        ${monitor(ch === 'code' ? 'MON 3 // EMERGENCY UPLINK' : 'MON 3 // COMMS · KEPLER-9', panelFor(view, ch === 'code' ? 'code' : 'comms'))}
      </div>`
    : `<div class="cs-monitors cs-monitors-one">${monitor(`MON // ${CHANNELS.find(([k]) => k === ch)[1]}`, panelFor(view, ch), 'cs-mon-main')}</div>`;
  const keys = view.wide
    ? keycap('BRIEFING', 'tab', 'briefing', { on: state.tab === 'briefing' }) + keycap('ASK NOVA', 'tab', 'ask', { on: state.tab === 'ask' })
    : CHANNELS.filter(([k]) => k !== 'code').map(([k, l]) => keycap(l, 'tab', k === 'comms' ? 'ask' : k, { on: ch === k })).join('');
  return `<div class="cs cs-desk ${fxClass(view)}">
    ${alarmStrip(view)}
    ${monitors}
    <div class="cs-deskpanel">
      <div class="cs-keys">${keys}</div>
      <div class="cs-readouts">${o2Display(view)}</div>
      <div class="cs-side">${lamps(view)}${codeKey(ch === 'code')}${keycap('QUIT', 'quit', '', { cls: 'cs-key-small' })}</div>
    </div>
    ${modals(view)}
  </div>`;
}


function dashShell(view, inner) {
  const { state } = view;
  if (state.phase !== 'play' || !view.wide) {
    return `<div class="cs cs-dash ${fxClass(view)}"><div class="cs-glass"><div class="cs-scroll">${sysLine(view.c)}${inner}</div><div class="cs-fx" aria-hidden="true"></div></div></div>`;
  }
  return `<div class="cs cs-dash ${fxClass(view)}"><div class="cs-glass"><div class="cs-dashgrid">
      <div class="dash-sys">${sysLine(view.c)}</div>
      <div class="dash-tele">${statusBar({ ...view, quit: true })}${alarmStrip(view)}</div>
      <div class="dash-cell dash-rep"><div class="dash-label">REPORTS · RELAYED BY NOVA</div><div class="cs-scroll">${panelFor(view, 'reports')}</div></div>
      <div class="dash-cell dash-map"><div class="dash-label">STATION MODEL · ARCHIVE</div><div class="cs-scroll">${panelFor(view, 'map')}</div></div>
      <div class="dash-cell dash-code"><div class="dash-label">EMERGENCY UPLINK</div><div class="cs-scroll">${panelFor(view, 'code')}</div></div>
      <div class="dash-cell dash-comms"><div class="dash-label">COMMS · KEPLER-9</div><div class="cs-scroll">${panelFor(view, 'comms')}</div></div>
    </div><div class="cs-fx" aria-hidden="true"></div></div>${modals(view)}</div>`;
}


const powerKey = (live, act = false) => `<button type="button" class="cs-power" ${live ? 'data-act="quit"' : act ? 'data-act="power"' : 'disabled'} aria-label="${live ? 'Power off console' : 'Power'}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5V12"/><path d="M7.2 7.4A7.5 7.5 0 1 0 16.8 7.4"/></svg><i class="cs-power-px" aria-hidden="true"></i></button>`;
const key2 = (label, v, { on = false, live = true, cls = '' } = {}) =>
  `<button type="button" class="cs-key cs-key2 ${on ? 'is-on' : ''} ${cls}" ${live ? `data-act="tab" data-v="${v}"` : 'disabled'}><i class="cs-led" aria-hidden="true"></i><span>${label}</span></button>`;
const idleStatus = (view) => `<div class="status is-idle">
    <div class="status-o2"><span class="label">OXYGEN</span><span class="timer">--:--</span><span class="meter">${'<i></i>'.repeat(20)}</span></div>
    <div class="status-link"><span class="label">QUESTIONS</span><span class="pips">${'<i></i>'.repeat(MAX_QUESTIONS)}</span></div>
    <div class="status-case">CASE ${view.state.phase !== 'home' && view.c ? esc(view.c.code) : '----'}</div>
  </div>`;
const monitor2 = (label, html, cls = '') => `<section class="cs-mon ${cls}">${label ? `<div class="cs-mon-label">${label}</div>` : ''}
    <div class="cs-mon-glass"><div class="cs-scroll">${html}</div></div></section>`;

function desk2Shell(view, inner) {
  const { state, c } = view;
  const playing = state.phase === 'play';
  const powerTop = view.deskPower !== 'panel';
  let tab = state.tab;
  if (view.wide && (tab === 'reports' || tab === 'map')) tab = 'ask';
  const content = {
    reports: () => reportsPanel(c, view.reportStyle || 'card'),
    map: () => mapPanel(state.mapSel, { detail: view.mapDetail || {} }),
    ask: () => askPanel(state, c, view.askWhere, view.mapDetail || {}),
    briefing: () => briefingPanel({ typed: Boolean(view.briefTyped), style: view.briefStyle || 'now' }),
    code: () => codePanel(state),
  };
  let monitors;
  if (!playing) monitors = `<div class="cs-monitors cs-monitors-one">${monitor2('', inner, 'cs-mon-main')}</div>`;
  else if (view.wide) {
    monitors = `<div class="cs-monitors">
      ${monitor2('MON 1 // REPORTS · RELAYED BY NOVA', content.reports())}
      ${monitor2('MON 2 // STATION MODEL · ARCHIVE', content.map())}
      ${monitor2(tab === 'code' ? 'MON 3 // EMERGENCY UPLINK' : 'MON 3 // COMMS · KEPLER-9', content[tab]())}
    </div>`;
  } else monitors = `<div class="cs-monitors cs-monitors-one">${monitor2('', content[tab](), 'cs-mon-main')}</div>`;
  const k = (label, v) => key2(label, v, { on: playing && tab === v, live: playing });
  const keys = view.wide
    ? k('BRIEFING', 'briefing') + k('ASK NOVA', 'ask')
    : k('REPORTS', 'reports') + k('MAP', 'map') + k('ASK NOVA', 'ask') + k('BRIEFING', 'briefing');
  const code = `<div class="cs-guard">${key2('CODE', 'code', { on: playing && tab === 'code', live: playing, cls: 'cs-key-red' })}</div>`;
  return `<div class="cs cs-desk2 ${powerTop ? 'pw-top' : 'pw-panel'} ${fxClass(view)}">
    <div class="cs-top"><div class="cs-tele">${playing ? statusBar({ ...view, quit: false }) : idleStatus(view)}</div>${powerTop ? powerKey(playing, view.powerAct && !playing) : ''}</div>
    ${playing && critical(view) ? `<div class="alarm-strip" role="alert">${warningIcon()}<span>OXYGEN CRITICAL // LESS&nbsp;THAN&nbsp;ONE&nbsp;MINUTE</span></div>` : ''}
    ${monitors}
    <div class="cs-deskpanel">
      <div class="cs-keys">${keys}</div>
      <div class="cs-lamps">${lamps(view)}</div>
      <div class="cs-side">${code}${powerTop ? '' : powerKey(playing, view.powerAct && !playing)}</div>
    </div>
    ${playing ? modals(view) : ''}
    <div class="cs-crt" aria-hidden="true"></div>
  </div>`;
}

function deckShell(view, screenFn) {
  const { state } = view;
  const playing = state.phase === 'play';
  const style = view.deck || 'retro';
  const inner = screenFn({ ...view, shell: null, quit: false, noTabs: true });
  let tab = state.tab;
  if (view.wide && tab === 'reports') tab = 'ask';
  const filling = view.flow === 'live';
  const stage = view.stage ?? BRIEFING_DONE;
  const avail = filling ? { ask: stage >= 0, briefing: stage >= briefingAt('situation'), reports: stage >= briefingAt('reports'), map: stage >= briefingAt('sensors'), code: stage >= briefingAt('code') } : null;
  if (filling && view.wide) tab = view.archived && tab !== 'map' && tab !== 'briefing' ? 'ask' : liveSide(tab, stage);
  const k = (label, v) => key2(label, v, { on: playing && tab === v && (!avail || avail[v]), live: avail ? playing && avail[v] : playing, cls: `cs-key-${v}` });
  const keys = filling && view.wide ? k('BRIEFING', 'briefing') + k('MAP', 'map')
    : (view.wide ? '' : k('REPORTS', 'reports')) + k('MAP', 'map') + k('NOVA', 'ask') + k('BRIEFING', 'briefing');
  const code = view.noCodeKey ? '' : `<div class="cs-guard">${key2('CODE', 'code', { on: playing && tab === 'code', live: avail ? playing && avail.code : playing, cls: 'cs-key-red' })}</div>`;
  const onArchive = view.cases?.tab === 'archive';
  const archiveKey = !view.archiveKey ? '' : (view.archiveKey === 2 ? key2('CASES', 'cases', { on: !playing && !onArchive, live: !playing, cls: 'cs-key-cases' }) : '')
    + key2('ARCHIVE', 'archive', { on: onArchive, live: !playing, cls: 'cs-key-archive' });
  if (view.ledPanel) {
    const offSay = (label) => (label === 'ARCHIVE' ? 'ARCHIVE: no closed cases yet.' : `${label.replace(/<[^>]*>/g, '')}: not available yet.`);
    const item = (label, act, v, on, live = true) => `<button type="button" class="cs-pi ${on ? 'is-on' : ''} ${live ? '' : 'is-off'}" ${live ? `data-act="${act}" data-v="${v}"` : `data-act="off-key" aria-disabled="true" data-say="${offSay(label)}"`} aria-pressed="${on}">${label}</button>`;
    const inCase = playing || state.phase === 'ending';
    const menu = inCase
      ? (view.wide ? [] : view.novaFirst ? [['NOVA', 'ask'], ['REPORTS', 'reports']] : [['REPORTS', 'reports'], ['NOVA', 'ask']])
        .map(([l, v]) => (view.novaFirst && v === 'reports' && avail && !avail[v] ? `<span class="cs-pi is-away" aria-hidden="true">${l}</span>` : item(l, 'tab', v, tab === v && (!avail || avail[v]), !avail || avail[v]))).join('')
      : item('CASES', 'home-tab', 'cases', !onArchive) + item('ARCHIVE', 'home-tab', 'archive', onArchive, view.archiveCount !== 0);
    const sendKeys = inCase && view.wide && view.panelKeys ? (() => {
      const leftQ = MAX_QUESTIONS - state.log.length;
      const ready = state.phase === 'play' && stage >= BRIEFING_DONE;
      const pips = view.panelKeys === 'pips' ? `<span class="cs-pi-pips">${Array.from({ length: MAX_QUESTIONS }, (_, i) => `<i class="${i < leftQ ? 'on' : ''}"></i>`).join('')}</span>` : '';
      return `<span class="cs-sendkeys">${item(`QUESTION${pips}`, 'ask-step', '1', (state.askStep || 0) > 0, ready && leftQ > 0)}${item('CODE', 'code-step', '1', Boolean(state.codeStep) && state.codeStep < 3, ready && !state.sentCode).replace('class="cs-pi', 'class="cs-pi cs-pi-code')}</span>`;
    })() : '';
    const panel = `<div class="cs-panel cs-panel-${view.ledPanel}" role="group" aria-label="Console menu" data-menu="${inCase ? 'case' : 'empty'}"><div class="cs-panel-in">${menu}</div></div>`;
    return deckShell({ ...view, ledPanel: null, panelHtml: panel, sendKeys }, screenFn);
  }
  const meterRead = (() => {
    if (!view.barMeters || !view.wide || !(playing || state.phase === 'ending') || !filling || stage < briefingAt('oxygen')) return '';
    const held = state.phase === 'ending' ? ' is-held' : '';
    const crit = view.remainingMs <= 60000 ? ' is-crit' : '';
    const left = MAXQ - state.log.length;
    const on = Math.ceil(Math.max(0, view.remainingMs / OXYGEN_MS) * 20);
    if (view.barMeters === 'glass') {
      return `<div class="cs-read cs-read-glass${held}${crit}" role="group" aria-label="Questions and oxygen">
        <span class="cs-rcell cs-rcell-o2"><b>OXYGEN</b><span class="timer" data-timer>${fmtClock(view.remainingMs)}</span><span class="meter" data-meter>${Array.from({ length: 20 }, (_, i) => `<i class="${i < on ? 'on' : ''}"></i>`).join('')}</span></span>
        </div>`;
    }
    return `<div class="cs-read cs-read-${view.barMeters}" role="group" aria-label="Questions and oxygen">
      <span class="cs-rq"><b>QUESTIONS</b><span class="pips">${Array.from({ length: MAXQ }, (_, i) => `<i class="${i < left ? 'on' : ''}"></i>`).join('')}</span></span>
      <span class="cs-ro"><b>OXYGEN</b><span class="timer" data-timer>${fmtClock(view.remainingMs)}</span></span>
      <span class="meter" data-meter>${Array.from({ length: 20 }, (_, i) => `<i class="${i < on ? 'on' : ''}"></i>`).join('')}</span></div>`;
  })();
  const keysHtml = view.panelHtml ? (view.barMeters === 'glass' && meterRead ? view.panelHtml.replace(/<\/div><\/div>$/, `${meterRead}${view.sendKeys || ''}</div></div>`) : view.panelHtml) : `${keys}${archiveKey}${code}`;
  const nKeys = view.panelHtml ? 1 : (`${keys}${archiveKey}${code}`.match(/cs-key2/g) || []).length;
  const link = style === 'scifi'
    ? '<span class="cs-link"><span class="cs-o2-label">LINK</span><span class="cs-link-bars"><i class="on"></i><i class="on is-flick"></i><i></i><i></i><i></i></span></span>'
    : '<span class="cs-link"><span class="cs-gauge"><i></i></span><span class="cs-o2-label">LINK</span></span>';
  const bar = view.deckBar || 'gauge';
  const tiles = `<span class="cs-ann" aria-hidden="true"><b class="is-on">PWR</b><b class="is-warn">LINK</b><b class="${critical(view) ? 'is-alarm' : ''}">ALARM</b></span>`;
  const grille = '<span class="cs-grille" aria-hidden="true"></span><span class="cs-brand">MISSION CONTROL</span>';
  const led = (label, cls) => `<span class="cs-led2 led-${label.toLowerCase()} ${cls}"><i></i>${label}</span>`;
  const leds = `<span class="cs-leds led-${view.ledStyle || 'a'}" aria-hidden="true">${view.pwrLast
    ? `${led('ALARM', critical(view) ? 'is-alarm' : '')}${led('PWR', view.off ? '' : 'is-on')}`
    : `${led('PWR', view.off ? '' : 'is-on')}${view.noLinkLed ? '' : led('LINK', 'is-warn')}${led('ALARM', critical(view) ? 'is-alarm' : '')}`}</span>`;
  const instr = {
    leds: `${leds}<span class="cs-grille" aria-hidden="true"></span><span class="cs-plate"><i></i><b>MISSION CONTROL</b><i></i></span>`,
    gauge: `<span class="cs-lampset">${lamp('PWR', 'is-on')}${link}${lamp('ALARM', critical(view) ? 'is-alarm' : '')}</span>${grille}`,
    tiles,
    tilesgrille: tiles + grille,
    min: '',
  }[bar];
  return `<div class="cs cs-deck deck-${style} bar-${bar} ${view.barTilt ? 'bar-tilt' : ''} ${view.panelPlace ? `panel-${view.panelPlace}` : ''} ${view.ledsBy ? `leds-${view.ledsBy}` : ''} ${view.noLinkLed ? 'no-link-led' : ''} ${view.panelCells ? `cells-${view.panelCells}` : ''} ${view.panelHalf ? 'panel-half' : ''} ${view.keysWhite ? 'keys-white' : ''} ${view.keepGrille ? `grille-${view.keepGrille === 'left' ? 'left' : 'keep'}` : ''} ${view.barTrap ? `bar-trap trap-${view.barTrap}` : ''} ${view.wide ? 'is-wide' : ''} ${fxClass(view)}">
    ${style === 'pixel' ? '<div class="cs-bezel">' : ''}<div class="cs-screen"><div class="cs-scroll">${inner}</div>${view.toast ? `<div class="cs-toast" role="status">${view.toast}</div>` : ''}<div class="cs-fx" aria-hidden="true"></div></div>${style === 'pixel' ? '</div>' : ''}
    <div class="cs-bar">
      ${bar === 'min' ? '' : `<div class="cs-instr">${view.barMeters === 'slot' && meterRead ? instr.replace('<span class="cs-grille" aria-hidden="true"></span>', meterRead) : instr}${powerKey(playing, view.powerAct && !playing)}</div>`}
      <div class="cs-keyrow" style="--keys:${nKeys > 5 ? Math.ceil(nKeys / 2) : nKeys}">${keysHtml}${bar === 'min' ? powerKey(playing, view.powerAct && !playing) : ''}</div>
    </div>
  </div>`;
}

export function consoleScreen(view, screenFn) {
  if (view.shell === 'deck') return deckShell(view, screenFn);
  const inner = screenFn({ ...view, shell: null });
  if (view.shell === 'desk2') return desk2Shell(view, inner);
  if (view.shell === 'desk') return deskShell(view, inner);
  if (view.shell === 'dash') return dashShell(view, inner);
  return monitorShell(view, inner);
}
