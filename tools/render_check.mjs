// Renders every screen of the game on many cases and looks for what must never reach a player: a value that
// was not filled in, and a word of a game (the console is Mission Control's). No browser: the screens are functions
// from a view to a string of HTML.
//   node tools/render_check.mjs            300 cases
//   CASES=1000 node tools/render_check.mjs
import { generateCase, randomCode, answer, HATCHES, MODULES, PEOPLE } from '../js/generator.js';
import { screen, newState } from '../js/ui.js';
import { BRIEFING_DONE, endingBeats, codeFlagText } from '../js/texts.js';

const CASES = Number(process.env.CASES || 300);
const BAD = [/undefined/, /\bNaN\b/, /\[object /, /\$\{/, />null</];
// Words the console never says: it is Mission Control's console, not a game (2026-11-25: «noi avevamo detto che non ci
// devono essere riferimenti al game, perché è una console»; 2026-11-26, after NEW GAME was shown again in a board:
// «è VIETATO, cosa devo fare per farti capire che è la console di mission control»). Looked for in what a player
// reads or hears: the text of the screen and the labels read aloud, not the names inside the markup.
const FORBIDDEN = [/\bgames?\b/i, /\bplayers?\b/i, /\bplay again\b/i, /\bquit\b/i];
const spoken = (html) => `${html.replace(/<[^>]*>/g, ' ')} ${[...html.matchAll(/aria-label="([^"]*)"/g)].map((m) => m[1]).join(' ')}`;
// the view of the game (js/app.js): the console that fills up after NOVA's request is accepted
// (since 2026-11-28 the code is sent from NOVA's conversation and asked about in a window over the screen, the bar has
// no red key, and a case ends on the same console: her answer, then the file of the case alone, then her next call)
const reply = (s) => { const [first, then] = endingBeats(s.ending, s.sentCode); return s.endBeat === 1 ? first : [...first, ...then]; };
const view = (state, c, extra = {}) => ({
  state, c, remainingMs: 6 * 60000, dev: false,
  shell: 'deck', deck: 'retro', fx: ['crt'], deckBar: 'leds', ledStyle: 'b', barTilt: true, flow: 'live', endLive: true,
  ledPanel: 'screen', panelPlace: 'long', panelCells: 'start', keepGrille: 'left', ledsBy: 'power', noLinkLed: true, pwrLast: true, barMeters: 'glass', noCritStrip: true, askForm: 'line',
  stage: state.phase === 'play' || state.phase === 'ending' ? state.stage : -1,
  codeAlt: 'nova', noCodeKey: true, codeAsk: 'modal',
  reply: state.phase === 'ending' ? reply(state) : null,
  cases: state.phase === 'closed' ? { style: 'key', only: !state.callNext, last: { code: state.code, ending: state.ending, sent: state.sentCode, asked: state.log.length, left: 6 * 60000, log: state.log }, fileC: c, report: Boolean(state.fileReport) } : null,
  homeTitle: state.phase === 'closed' ? '' : 'two', reportStyle: 'crewwin', askUi: 'thread', mapDetail: { holo: 4, info: 'fields' }, ...extra,
});

let n = 0;
const fails = [];
const check = (label, v) => {
  for (const wide of [true, false]) {
    let html;
    try { html = screen({ ...v, wide }); } catch (e) { fails.push(`${label} ${wide ? 'wide' : 'phone'}: ${e.message}`); continue; }
    n += 1;
    const bad = BAD.find((re) => re.test(html));
    if (bad) fails.push(`${label} ${wide ? 'wide' : 'phone'}: ${bad}`);
    const word = FORBIDDEN.find((re) => re.test(spoken(html)));
    if (word) fails.push(`${label} ${wide ? 'wide' : 'phone'}: a word the console never says, ${word}`);
  }
};

for (let i = 0; i < CASES; i += 1) {
  const code = randomCode();
  const c = generateCase(code);
  const base = () => ({ ...newState(), code, phase: 'play', tab: 'ask', stage: BRIEFING_DONE, askStep: 0, openReports: [], draft: { kind: 'hatch', what: null, a: null, b: null } });
  check(`${code} request`, view({ ...newState() }, null));
  check(`${code} request, case open`, view({ ...base(), phase: 'home' }, c, { saved: { code, phase: 'play', remainingMs: 432000 } }));
  for (let stage = 0; stage <= BRIEFING_DONE; stage += 1) {
    for (const tab of ['ask', 'reports', 'map', 'briefing']) check(`${code} stage ${stage} ${tab}`, view({ ...base(), stage, tab }, c));
  }
  // a question, step by step, on every place that can be chosen (not Life Support and its hatch: offline, 2026-11-28);
  // then its answer in the conversation
  const places = [...HATCHES.map((h) => ['hatch', h]), ...MODULES.map((m) => ['motion', m])].filter(([, w]) => w !== 'L' && w !== 'L-K');
  const [kind, what] = places[i % places.length];
  const a = (i % 11) * 5;
  const q = { kind, what, a, b: a + 10 };
  check(`${code} ask 1`, view({ ...base(), askStep: 1 }, c));
  check(`${code} ask 2`, view({ ...base(), askStep: 2, draft: { kind, what, a: null, b: null } }, c));
  check(`${code} ask, Life Support tapped`, view({ ...base(), askStep: 1, offTap: true }, c));
  check(`${code} ask 3`, view({ ...base(), askStep: 3, draft: q }, c));
  const log = [{ q, ans: answer(c, q) }];
  check(`${code} answered`, view({ ...base(), log }, c));
  check(`${code} link full`, view({ ...base(), log: [...log, ...log] }, c));
  check(`${code} reports open`, view({ ...base(), tab: 'reports', openReports: [...c.order], mapSel: what }, c));
  check(`${code} profile`, view({ ...base(), profile: c.order[i % 4] }, c));
  check(`${code} quit`, view(base(), c, { quitOpen: true }));
  // the code, from CODE beside NEW QUESTION to the window that asks before sending, and the one that says why not
  check(`${code} code started`, view({ ...base(), codeStep: 1 }, c));
  check(`${code} code typed`, view({ ...base(), codeStep: 1, codeInput: c.emergencyCode }, c));
  check(`${code} code asked`, view({ ...base(), codeStep: 1, codeInput: c.emergencyCode, confirming: true }, c));
  const stranger = c.order[(i + 1) % 4] === c.order[0] ? c.order[2] : c.order[(i + 1) % 4];
  check(`${code} code not sent`, view({ ...base(), codeStep: 1, codeInput: `1${PEOPLE[stranger].id}`, codeFlag: codeFlagText({ flag: 'inconsistent', n: 1, id: PEOPLE[stranger].id }) }, c));
  check(`${code} code not recognised`, view({ ...base(), codeStep: 1, codeInput: '999', codeFlag: codeFlagText({ flag: 'unknown' }) }, c));
  check(`${code} last minute`, view(base(), c, { remainingMs: 42000 }));
  // the codes the console lets through: the right one, and a wrong one (a real report and its author's ID)
  const other = c.order.find((p) => p !== c.sab);
  const sent = { right: c.emergencyCode, wrong: `${c.order.indexOf(other) + 1}${PEOPLE[other].id}`, timeout: null };
  // NOVA closes the case in her conversation; then its file alone, its incident report, and her next call
  for (const ending of ['right', 'wrong', 'timeout']) {
    const end = { ...base(), ending, sentCode: sent[ending], log, codeStep: ending === 'timeout' ? 0 : 3, codeInput: sent[ending] || '', endBeat: 2 };
    check(`${code} ending ${ending}`, view({ ...end, phase: 'ending' }, c, ending === 'timeout' ? { remainingMs: 0 } : {}));
    check(`${code} closed ${ending}`, view({ ...end, phase: 'closed' }, c));
    check(`${code} closed ${ending}, report`, view({ ...end, phase: 'closed', fileReport: true, callNext: true }, c));
    check(`${code} closed ${ending}, call`, view({ ...end, phase: 'closed', callNext: true }, c));
  }
  // the archive of the empty console: a row closed, one abandoned, one open with its reports and incident report
  const kept = [{ code, ending: 'right', sent: sent.right, asked: 1, left: 200000, log }, { code: randomCode(), ending: 'abandoned', sent: null, asked: 0, left: 300000, log: [] }];
  check(`${code} archive`, view({ ...newState(), homeTab: 'archive' }, null, { archiveCount: 2, cases: { style: 'key', tab: 'archive', archive: kept, status: 'closed' } }));
  check(`${code} archive, case open`, view({ ...newState(), homeTab: 'archive' }, null, { archiveCount: 2, cases: { style: 'key', tab: 'archive', archive: kept, status: 'closed', expand: code, docs: [c.order[i % 4]], docStyle: 'rows', reportDirect: true, fileC: c } }));
  check(`${code} ending wrong, first beat`, view({ ...base(), phase: 'ending', ending: 'wrong', endBeat: 1, codeStep: 3, sentCode: sent.wrong, codeInput: sent.wrong, log }, c));
}

if (fails.length) {
  console.error(`${fails.length} screens with something left over or a forbidden word, of ${n}:`);
  fails.slice(0, 20).forEach((f) => console.error('  ' + f));
  process.exit(1);
}
console.log(`screens rendered without leftovers or forbidden words: ${n}`);
