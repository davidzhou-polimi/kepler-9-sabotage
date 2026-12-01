// Mission Control console: the whole web app as the console of Mission Control (proposals, mocks only until chosen).
// view.shell: 'monitor' the browser window is one console CRT; 'desk' the physical console (monitors + key panel);
//             'dash' the console software fills the screen, every panel visible at once on a laptop.
//             'desk2' third round: the desk combined with today's interface (see below)
//             'deck' fourth round: one screen with today's windows, and the physical bar (see below)
// view.fx: whole-screen video effects, a list: 'crt' (glass, always), 'boot' (power-on), 'static' (channel change),
//          'link' (NOVA's damaged link). In mocks a frame can be frozen on a moment with view.fxFreeze.
import { BRIEFING_DONE, briefingAt } from './texts.js';
import { esc, fmtClock, warningIcon, MAX_QUESTIONS as MAXQ, statusBar, reportsPanel, mapPanel, askPanel, briefingPanel, codePanel, profileModal, quitModal, liveSide, MAX_QUESTIONS, OXYGEN_MS } from './ui.js';

const lamp = (label, cls = '') => `<span class="cs-lamp ${cls}"><i></i>${label}</span>`;
const sysLine = (c) => `<div class="cs-sys"><span>MC-OS // MISSION CONTROL</span><span>KEPLER-9 LINK${c ? ` · CASE ${esc(c.code)}` : ''}</span></div>`;
const critical = (view) => view.state.phase === 'play' && view.remainingMs <= 60000;
const lamps = (view) => lamp('PWR', 'is-on') + lamp('LINK', 'is-warn') + lamp('ALARM', critical(view) ? 'is-alarm' : '');
const fxClass = (view) => (view.fx || []).map((f) => `fx-${f}`).join(' ') + (view.fxFreeze ? ` fx-freeze-${view.fxFreeze}` : '');

// the four channels of the console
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

// ---------- the browser window is one console CRT ----------

function monitorShell(view, inner) {
  return `<div class="cs cs-monitor ${fxClass(view)}">
    <div class="cs-glass"><div class="cs-scroll">${sysLine(view.c)}${inner}</div><div class="cs-fx" aria-hidden="true"></div></div>
    <div class="cs-panel">${lamps(view)}<span class="cs-brand">MISSION CONTROL</span></div>
  </div>`;
}

// ---------- the physical console: monitors above, a panel of keys below ----------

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

// ---------- the console software fills the screen ----------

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

// ---------- third round: the physical console with today's interface ----------
// Chosen 2026-11-24: the physical console (desk) with the CRT glass, corrected:
// - today's status bar (OXYGEN with its timer and meter, QUESTIONS, CASE) is the console's telemetry display:
//   the countdown reads as the oxygen timer, and the questions left are on a screen, not on the hardware;
// - the keys are today's tabs, in one tidy row on a phone; the CODE key stays red, apart, under its guard;
// - QUIT is the power button;
// - the CRT glass covers the whole viewport, hardware included.
// view.deskPower: 'top' the power button beside the telemetry display (where QUIT is today);
//                 'panel' on the key panel (two rows of three on a phone).

// the power symbol as a drawing of lines, not of pixels («l'icona power on rendilo vettoriale, non pixel», 2026-11-25)
// act: on the empty console the key switches the console off and on (decided 2026-11-30, review: «A · Così»)
const powerKey = (live, act = false) => `<button type="button" class="cs-power" ${live ? 'data-act="quit"' : act ? 'data-act="power"' : 'disabled'} aria-label="${live ? 'Power off console' : 'Power'}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5V12"/><path d="M7.2 7.4A7.5 7.5 0 1 0 16.8 7.4"/></svg><i class="cs-power-px" aria-hidden="true"></i></button>`;
const key2 = (label, v, { on = false, live = true, cls = '' } = {}) =>
  `<button type="button" class="cs-key cs-key2 ${on ? 'is-on' : ''} ${cls}" ${live ? `data-act="tab" data-v="${v}"` : 'disabled'}><i class="cs-led" aria-hidden="true"></i><span>${label}</span></button>`;
// no case open: the same display, waiting for telemetry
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
  if (view.wide && (tab === 'reports' || tab === 'map')) tab = 'ask'; // on a laptop reports and map have their own monitors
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

// ---------- fourth round: one screen with windows, and the physical bar ----------
// 2026-11-24, after the third round. The boxes don't sit in monitors (they read as cards, not windows): the screen
// is one display and shows today's screens as they are, windows on the grid, the status bar on top. The video
// effect stays on the screen, never on the hardware. The physical bar has more on it, none of it a fake control:
// the keys (today's tabs, each with its lamp), the red CODE key under its guard, the power button (QUIT), the PWR
// and ALARM lamps, the LINK meter (low and unsteady: the link is damaged), the speaker of the voice channel.
// view.deck: 'pixel' the hardware (bezel, bar, keys, LEDs) in pixel art, the screen as it is (proposal 2026-11-25)
//            'retro' chunky dark keys, slotted grille, needle gauge, a tube with its bezel
//            'color' as retro, with coloured key caps: amber ASK NOVA (the amber of the QUESTIONS marks), red CODE
//            'scifi' flat backlit keys, light strips, no bezel
// view.deckBar (what is on the bar besides the keys; proposals after «non mi convince molto, soprattutto il coso
// con la freccia su PWR e LINK», 2026-11-24; default 'gauge', the bar as first shown):
//   'tiles':       no needle, no grille, no plate: PWR, LINK and ALARM as three lit tiles in one recessed panel
//   'tilesgrille': the tiles, with the grille and the plate
//   'min':         only the keys, CODE and the power button
//   'leds':        chosen 2026-11-24 (the lamps with the grille and the plate), with the lamps as LEDs
function deckShell(view, screenFn) {
  const { state } = view;
  const playing = state.phase === 'play';
  const style = view.deck || 'retro';
  const inner = screenFn({ ...view, shell: null, quit: false, noTabs: true });
  let tab = state.tab;
  if (view.wide && tab === 'reports') tab = 'ask'; // on a laptop the reports are always on screen
  // the console that fills up (view.flow 'live'): a key works once NOVA has brought what it opens; on a laptop
  // NOVA and the reports are always on screen, so the keys change only what stands under the meters, on the left
  const filling = view.flow === 'live';
  const stage = view.stage ?? BRIEFING_DONE;
  const avail = filling ? { ask: stage >= 0, briefing: stage >= briefingAt('situation'), reports: stage >= briefingAt('reports'), map: stage >= briefingAt('sensors'), code: stage >= briefingAt('code') } : null;
  // the lit key is the one of what stands under the meters (none while a closed case shows its incident report there)
  if (filling && view.wide) tab = view.archived && tab !== 'map' && tab !== 'briefing' ? 'ask' : liveSide(tab, stage);
  const k = (label, v) => key2(label, v, { on: playing && tab === v && (!avail || avail[v]), live: avail ? playing && avail[v] : playing, cls: `cs-key-${v}` });
  const keys = filling && view.wide ? k('BRIEFING', 'briefing') + k('MAP', 'map')
    : (view.wide ? '' : k('REPORTS', 'reports')) + k('MAP', 'map') + k('NOVA', 'ask') + k('BRIEFING', 'briefing');
  // view.noCodeKey (proposal): the code is sent from NOVA's conversation, so the bar has no red key
  // view.archiveKey (proposal): the archive of the closed cases is on a key, lit while it is on the screen
  const code = view.noCodeKey ? '' : `<div class="cs-guard">${key2('CODE', 'code', { on: playing && tab === 'code', live: avail ? playing && avail.code : playing, cls: 'cs-key-red' })}</div>`;
  // (view.archiveKey 2: two keys, CASES and ARCHIVE, so that each view of the empty console has its own key)
  const onArchive = view.cases?.tab === 'archive';
  const archiveKey = !view.archiveKey ? '' : (view.archiveKey === 2 ? key2('CASES', 'cases', { on: !playing && !onArchive, live: !playing, cls: 'cs-key-cases' }) : '')
    + key2('ARCHIVE', 'archive', { on: onArchive, live: !playing, cls: 'cs-key-archive' });
  // view.ledPanel (proposal, review of 2026-11-30: «se invece dei pulsanti fisici "briefing e map" avessimo un piccolo
  // pannello led lì, touch, che cambia il menu, così risolviamo i problemi una volta per tutti?»): the keys of the
  // channels become one small touch panel of light on the bar, whose menu changes with what the console is doing:
  // during a case the channels, on the empty console CASES and ARCHIVE. 'row': one line of words, the one chosen
  // lit in full; 'cells': each word in a lit cell of its own
  if (view.ledPanel) {
    // a key that is off can still be touched: it shakes, and the console says which key and why (decided 2026-11-30,
    // «A · Così, con queste frasi»: «MAP: not available yet.», «ARCHIVE: no closed cases yet.»)
    const offSay = (label) => (label === 'ARCHIVE' ? 'ARCHIVE: no closed cases yet.' : `${label.replace(/<[^>]*>/g, '')}: not available yet.`);
    const item = (label, act, v, on, live = true) => `<button type="button" class="cs-pi ${on ? 'is-on' : ''} ${live ? '' : 'is-off'}" ${live ? `data-act="${act}" data-v="${v}"` : `data-act="off-key" aria-disabled="true" data-say="${offSay(label)}"`} aria-pressed="${on}">${label}</button>`;
    // (the menu of a case stays while NOVA closes it; the one of the empty console comes with the file of the case.
    // ARCHIVE is off while there is nothing in it: view.archiveCount)
    const inCase = playing || state.phase === 'ending';
    const menu = inCase
      ? (view.wide ? [['BRIEFING', 'briefing'], ['MAP', 'map']] : [['REPORTS', 'reports'], ['MAP', 'map'], ['NOVA', 'ask'], ['BRIEFING', 'briefing']])
        .map(([l, v]) => item(l, 'tab', v, tab === v && (!avail || avail[v]), !avail || avail[v])).join('')
      : item('CASES', 'home-tab', 'cases', !onArchive) + item('ARCHIVE', 'home-tab', 'archive', onArchive, view.archiveCount !== 0);
    // (the words stand on an inner glass: what moves is the glass, the bezel around it stays drawn)
    // view.panelKeys (proposal, review of 2026-11-30: «e se question e code finissero a destra della barra d'ossigeno? e
    // il numero di domande rimaste lo omettiamo? [...] altrimenti pensa a dove sarebbe meglio metterlo [...] lo vorrei
    // piuttosto minimale»): on a laptop, during a case, QUESTION and CODE are the last keys of the panel, after the
    // oxygen. 'plain': no count of the questions left; 'pips': two small marks inside QUESTION
    const sendKeys = inCase && view.wide && view.panelKeys ? (() => {
      const leftQ = MAX_QUESTIONS - state.log.length;
      const ready = state.phase === 'play' && stage >= BRIEFING_DONE;
      const pips = view.panelKeys === 'pips' ? `<span class="cs-pi-pips">${Array.from({ length: MAX_QUESTIONS }, (_, i) => `<i class="${i < leftQ ? 'on' : ''}"></i>`).join('')}</span>` : '';
      return `<span class="cs-sendkeys">${item(`QUESTION${pips}`, 'ask-step', '1', (state.askStep || 0) > 0, ready && leftQ > 0)}${item('CODE', 'code-step', '1', Boolean(state.codeStep) && state.codeStep < 3, ready && !state.sentCode).replace('class="cs-pi', 'class="cs-pi cs-pi-code')}</span>`;
    })() : '';
    const panel = `<div class="cs-panel cs-panel-${view.ledPanel}" role="group" aria-label="Console menu" data-menu="${inCase ? 'case' : 'empty'}"><div class="cs-panel-in">${menu}</div></div>`;
    return deckShell({ ...view, ledPanel: null, panelHtml: panel, sendKeys }, screenFn);
  }
  // view.barMeters (proposal, review of 2026-11-30: «farei mock per avere domande e ossigeno nella barra di E»): the
  // questions and the oxygen as a small readout on the bar while a case is open. 'slot': in the place of the grille, as
  // wide as it (the panel stays in the middle); 'glass': at the right end of the panel's glass
  const meterRead = (() => {
    // (on a laptop only: on a phone they stay on the screen, 2026-11-30: «oppure meglio, su mobile stanno sullo schermo principale»)
    // (it stays while NOVA closes the case, stopped, and goes with the windows when the case is closed; 2026-12-01: «lo
    // bloccherei, sia quando è successo sia quando è fallimento, il timer lampeggia, la barra però rimane sempre lo stesso,
    // tranne quando l'ossigeno è critico»: is-held, the clock blinks; is-crit, red only in the last minute)
    if (!view.barMeters || !view.wide || !(playing || state.phase === 'ending') || !filling || stage < briefingAt('oxygen')) return '';
    const held = state.phase === 'ending' ? ' is-held' : '';
    const crit = view.remainingMs <= 60000 ? ' is-crit' : '';
    const left = MAXQ - state.log.length;
    const on = Math.ceil(Math.max(0, view.remainingMs / OXYGEN_MS) * 20);
    // in the glass, two cells drawn as the panel's words are (the cut corners, the outline), each with the name of the
    // window it takes the place of and what that window shows (2026-11-30: «devi adattare il design però»)
    if (view.barMeters === 'glass') {
      return `<div class="cs-read cs-read-glass${held}${crit}" role="group" aria-label="Questions and oxygen">
        <span class="cs-rcell cs-rcell-o2"><b>OXYGEN</b><span class="timer" data-timer>${fmtClock(view.remainingMs)}</span><span class="meter" data-meter>${Array.from({ length: 20 }, (_, i) => `<i class="${i < on ? 'on' : ''}"></i>`).join('')}</span></span>
        ${view.panelKeys ? '' : `<span class="cs-rcell"><b>QUESTIONS</b><span class="pips">${Array.from({ length: MAXQ }, (_, i) => `<i class="${i < left ? 'on' : ''}"></i>`).join('')}</span><span class="status-num">${left}/${MAXQ}</span></span>`}</div>`;
    }
    return `<div class="cs-read cs-read-${view.barMeters}" role="group" aria-label="Questions and oxygen">
      <span class="cs-rq"><b>QUESTIONS</b><span class="pips">${Array.from({ length: MAXQ }, (_, i) => `<i class="${i < left ? 'on' : ''}"></i>`).join('')}</span></span>
      <span class="cs-ro"><b>OXYGEN</b><span class="timer" data-timer>${fmtClock(view.remainingMs)}</span></span>
      <span class="meter" data-meter>${Array.from({ length: 20 }, (_, i) => `<i class="${i < on ? 'on' : ''}"></i>`).join('')}</span></div>`;
  })();
  const keysHtml = view.panelHtml ? (view.barMeters === 'glass' && meterRead ? view.panelHtml.replace(/<\/div><\/div>$/, `${meterRead}${view.sendKeys || ''}</div></div>`) : view.panelHtml) : `${keys}${archiveKey}${code}`;
  // on a phone the keys share one row, however many they are; from six on, two rows
  const nKeys = view.panelHtml ? 1 : (`${keys}${archiveKey}${code}`.match(/cs-key2/g) || []).length;
  const link = style === 'scifi'
    ? '<span class="cs-link"><span class="cs-o2-label">LINK</span><span class="cs-link-bars"><i class="on"></i><i class="on is-flick"></i><i></i><i></i><i></i></span></span>'
    : '<span class="cs-link"><span class="cs-gauge"><i></i></span><span class="cs-o2-label">LINK</span></span>';
  const bar = view.deckBar || 'gauge';
  const tiles = `<span class="cs-ann" aria-hidden="true"><b class="is-on">PWR</b><b class="is-warn">LINK</b><b class="${critical(view) ? 'is-alarm' : ''}">ALARM</b></span>`;
  const grille = '<span class="cs-grille" aria-hidden="true"></span><span class="cs-brand">MISSION CONTROL</span>';
  const led = (label, cls) => `<span class="cs-led2 led-${label.toLowerCase()} ${cls}"><i></i>${label}</span>`;
  // view.ledStyle: 'a' a dome on its collar, seen from above; 'b' pushed out like the keys (proposals)
  const leds = `<span class="cs-leds led-${view.ledStyle || 'a'}" aria-hidden="true">${view.pwrLast
    // (view.pwrLast: the power lamp beside its button, as on a real machine; 2026-11-30: «segui come se fosse un
    // macchinario vero», asked whether PWR or ALARM comes first)
    ? `${led('ALARM', critical(view) ? 'is-alarm' : '')}${led('PWR', view.off ? '' : 'is-on')}`
    : `${led('PWR', view.off ? '' : 'is-on')}${view.noLinkLed ? '' : led('LINK', 'is-warn')}${led('ALARM', critical(view) ? 'is-alarm' : '')}`}</span>`;
  const instr = {
    // the plate as a real nameplate, screwed on («questa parte della macchina non mi convince», 2026-11-25: it was
    // a line of text floating on the bar)
    leds: `${leds}<span class="cs-grille" aria-hidden="true"></span><span class="cs-plate"><i></i><b>MISSION CONTROL</b><i></i></span>`,
    gauge: `<span class="cs-lampset">${lamp('PWR', 'is-on')}${link}${lamp('ALARM', critical(view) ? 'is-alarm' : '')}</span>${grille}`,
    tiles,
    tilesgrille: tiles + grille,
    min: '',
  }[bar];
  // view.barTilt (proposal, review of 2026-11-30: «il pannello sotto fisico, lo percepisco leggermente inclinato, infatti
  // le lucine sono rivolte verso l'alto e pure il pulsante di accensione, secondo me il display, la targhetta, le viti,
  // che seguono invece una logica 2d, vanno aggiornate»): everything on the bar seen from the same height as the LEDs
  return `<div class="cs cs-deck deck-${style} bar-${bar} ${view.barTilt ? 'bar-tilt' : ''} ${view.panelPlace ? `panel-${view.panelPlace}` : ''} ${view.ledsBy ? `leds-${view.ledsBy}` : ''} ${view.noLinkLed ? 'no-link-led' : ''} ${view.panelCells ? `cells-${view.panelCells}` : ''} ${view.keepGrille ? `grille-${view.keepGrille === 'left' ? 'left' : 'keep'}` : ''} ${view.barTrap ? `bar-trap trap-${view.barTrap}` : ''} ${view.wide ? 'is-wide' : ''} ${fxClass(view)}">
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
