
import { CREW, PEOPLE, ECHO_ROLE, MOD_NAME, HATCH_NAME, HATCH_OF, fmtTime, prng } from './generator.js';


export const BRIEFING = [
  'Mission Control, this is station {code}.',
  'At 03:00 someone in Life Support sabotaged the oxygen recycler. Every module is sealed.',
  'I asked the crew where they were between 02:00 and 03:00, who they were with, and whether they saw anyone. One report is false: the saboteur\'s. I\'m sending them to you.',
  'The saboteur cut my link to the station\'s systems. My backup link can handle only three requests: two for your questions to the sensors, and a third to restart the recycler and lock the saboteur\'s ID out of its controls.',
  'Send me the lockout code: the number of the false report, followed by their ID.',
  'Oxygen: 10 minutes. The countdown has already started.',
];

export const BRIEFING_PARTS = [
  { id: 'hello', text: BRIEFING[0], keys: [] },
  { id: 'situation', label: 'SITUATION_', text: BRIEFING[1], keys: ['03:00', 'sabotaged'] },
  { id: 'reports', label: 'REPORTS_', text: BRIEFING[2], keys: ['One report is false'] },
  { id: 'sensors', label: 'LINK_', text: BRIEFING[3], keys: ['only three requests'] },
  { id: 'code', label: 'CODE_', text: BRIEFING[4], keys: ['the number of the false report', 'their ID'] },
  { id: 'oxygen', label: 'OXYGEN_', text: BRIEFING[5], keys: ['10 minutes'] },
];
export const RETIRED_PARTS = [
  { id: 'saboteur', label: 'SABOTEUR_', text: 'Whoever was in Life Support is the saboteur. Its reserve tanks will keep them alive. Nobody else will make it.', keys: ['Whoever was in Life Support is the saboteur.'] },
  { id: 'link', label: 'SENSOR LOGS_', text: 'The saboteur tried to destroy the sensor logs. They are failing: I can read them only 2 times.', keys: ['2 times'] },
  { id: 'implant', label: 'CODE_', text: 'If I restart the recycler now, the saboteur will shut it down again by hand. I can sedate them through their medical implant, but only on your order, and only with proof. Send me the code: the number of the false report, followed by their ID. There is only one attempt.', keys: [] },
  { id: 'lockout', text: 'I can restart the recycler from here, but the saboteur is sealed in Life Support and would shut it down again. I can\'t lock out the whole crew: my safety protocol lets me revoke access for one person only, and only on your order. Send me the lockout code and I will lock them out before the restart.', keys: [] },
];
export const briefingAt = (id) => BRIEFING_PARTS.findIndex((p) => p.id === id);
export const BRIEFING_DONE = BRIEFING_PARTS.length;

export const ENDINGS = {
  right: {
    title: 'Code accepted',
    lines: ['LOCKOUT CODE RECEIVED.', 'Revoked crew ID {id}\'s access.', 'Restarting the oxygen recycler…'],
    then: ['Restart holding.', 'Oxygen levels rising.', 'The crew will make it, Mission Control.', 'MISSION STATUS: SUCCESS.'],
  },
  wrong: {
    title: 'Wrong code',
    lines: ['LOCKOUT CODE RECEIVED.', 'Revoked crew ID {id}\'s access.', 'Restarting the oxygen recycler…'],
    then: ['WARNING: recycler shut down again from inside Life Support.', 'Only Life Support has reserve tanks. Nobody else will make it.', 'MISSION STATUS: FAILED.'],
  },
  timeout: {
    title: 'Oxygen depleted',
    lines: ['TIME LIMIT EXCEEDED.', 'Oxygen depleted in every module except Life Support.', 'MISSION STATUS: FAILED.'],
  },
};

export function endingBeats(kind, code) {
  const e = ENDINGS[kind];
  const fill = (l) => l.replace('{id}', code ? code.slice(1) : '');
  return [e.lines.map(fill), (e.then || []).map(fill)];
}

export const CODE_FLAGS = {
  unknown: 'CODE NOT RECOGNISED. Check the format: report number followed by crew ID.',
  inconsistent: 'CODE INCONSISTENT. Report {n} was not written by crew ID {id}.',
};
export const codeFlagText = (f) => CODE_FLAGS[f.flag].replace('{n}', f.n).replace('{id}', f.id);

export const ANSWERS = {
  yes: 'Yes.',
  no: 'No.',
};
export function answerText(q, ans) {
  const span = during(q);
  if (q.kind === 'hatch') return ans === 'yes' ? `Yes. The ${doorName(q.what)} opened ${span}.` : `No. The ${doorName(q.what)} stayed closed ${span}.`;
  return ans === 'yes' ? `Yes. There was motion ${inMod(q.what)} ${span}.` : `No. There was no motion ${inMod(q.what)} ${span}.`;
}



export const PROFILES = {
  hana: [
    'Captain of Kepler-9 for the past three years.',
    'A former test pilot. Runs the station by the checklist, and expects the same of everyone aboard.',
    'Few words, quick decisions.',
    'Second long-duration posting.',
  ],
  doyun: [
    'Station engineer, aboard for two years.',
    'Keeps the pumps, valves and power lines running, and knows every bolt on the station by name.',
    'Little patience for meetings, endless patience for machines.',
    'Says what needs saying, then goes back to work.',
  ],
  mira: [
    'Medical officer, aboard for eight months. First long mission.',
    'Runs the weekly check-ups and keeps the crew\'s health records.',
    'Remembers every birthday, and notices when someone hasn\'t slept.',
  ],
  echo: [
    `${ECHO_ROLE}, active on Kepler-9 for six years: longer than anyone aboard.`,
    'Handles inventory, cleaning and repairs in spaces too tight for people.',
    'Refers to itself as "this unit".',
    'Never off duty.',
  ],
};


const ACT = {
  hana: { B: 'overseeing station operations', N: 'reviewing the recycler maintenance logs', M: 'reviewing the crew medical files', C: 'auditing the cargo manifest' },
  doyun: { B: 'checking the wiring behind the panels', N: 'checking the main power lines', M: 'repairing the body scanner', C: 'sorting spare parts for the recycler' },
  mira: { B: 'covering the night watch', N: 'taking the radiation readings', M: 'doing the medicine inventory', C: 'unpacking the medical supplies' },
  echo: { B: 'ventilation duct cleaning', N: 'pump maintenance', M: 'a sterilisation cycle', C: 'an inventory scan' },
};

const KNOCK_WHY = {
  hana: 'to have the night checklist signed',
  doyun: 'to pick up a spare part',
  mira: 'to drop off the night\'s medical log',
  echo: 'to deliver a spare part',
};

const HEARD = { B: 'the Bridge door', N: 'the Engine Room door', M: 'the Medbay door' };

const VOICES = {
  hana: {
    open: [
      'I was {inMod} the entire hour, {act}.',
      'I spent that hour {inMod}, {act}.',
      'From 02:00 until the lockdown I was {inMod}, {act}.',
    ],
    openOut: [
      'I was {inMod}, {act}.',
      'My post was {mod}: I was {act}.',
    ],
    quiet: {
      over: [
        'No one came in, and I heard nothing out of the ordinary. I would have noticed anything unusual.',
        'It was an uneventful shift: no one came in, nothing unusual reached me, and I was alert the whole time.',
      ],
      plain: [
        'No one came in, and I heard nothing out of the ordinary.',
        'Nothing out of the ordinary happened until the alarm.',
      ],
    },
    heard: {
      over: [
        'At around {time} I clearly heard {target} open. That was not on any schedule, and I am certain of the time.',
        'At around {time} I heard {target} open. Nobody was scheduled to move at that hour; I want that on record.',
      ],
      plain: [
        'At around {time} I heard {target} open.',
        'At around {time} I heard {target} open, and I noted the time.',
      ],
    },
    knocked: {
      over: ['At around {time} I went to {target} {why}. I knocked twice, firmly; nobody answered. I waited, then returned to {mod}.'],
      plain: ['At around {time} I knocked at {target} {why}. There was no answer, so I went back to {mod}.'],
    },
    saw: {
      over: ['At around {time} {who} came through from the Cargo Bay and went out into the Corridor. I saw it clearly. Nobody was scheduled to move at that hour.'],
      plain: ['At around {time} I saw {who} cross the Bridge from the Cargo Bay and leave by the Bridge door.'],
    },
    close: {
      over: [
        'I followed the standard procedures. There was no reason for me to leave {mod}.',
        'I followed procedure throughout. There was no reason for me to leave my post.',
        'My responsibility was {mod}, and I stayed at my post.',
      ],
      plain: [
        'That is all I have to report.',
        'Nothing further to report.',
      ],
    },
    ls: ['At around {time} I heard the Life Support door open.', 'At around {time} the Life Support door opened; I heard it clearly from {mod}.'],
    steps: ['At around {time} I heard footsteps in the Corridor.', 'At around {time} someone walked past in the Corridor.'],
    closeOut: {
      over: ['I followed the standard procedures, and I want that on record.'],
      plain: ['Nothing else to report.'],
    },
    visitor: [
      'At around {time} {who} joined me, and stayed until the lockdown.',
      '{who} joined me at around {time} and was still with me at the lockdown.',
    ],
    moved: [
      'I was {inMod}, {act}. At around {time} I went to {dst} to assist {host}, and I stayed there until the lockdown. I followed the standard procedures.',
      'I was {inMod} until around {time}, {act}. Then I went to {dst} to assist {host}, and I remained there until the lockdown. Nothing else to report.',
    ],
  },
  doyun: {
    open: [
      'I was {inMod}, {act}.',
      'I was {inMod} the whole time, {act}.',
      'I spent the hour {inMod}, {act}.',
    ],
    openOut: ['I was {inMod}, {act}.'],
    quiet: {
      over: [
        'Quiet night. Nobody came in, I didn\'t hear anything, and I didn\'t go anywhere.',
        'Nothing on my end. Nobody came by, I didn\'t hear a thing, and I never left the place.',
      ],
      plain: [
        'Quiet night. Nobody came in, and I didn\'t hear anything.',
        'Nothing unusual on my end; the machinery was running normally.',
      ],
    },
    heard: {
      over: [
        'Around {time} I heard {target} slam. If you want to know what happened, you should probably ask whoever was {inTarget}.',
        'Around {time} I heard {target} open. Not my business, but you should ask whoever was {inTarget}.',
      ],
      plain: [
        'Around {time}, {target} opened. You can\'t miss that sound: the seals hiss.',
        'Around {time} I heard {target} open.',
      ],
    },
    knocked: {
      over: ['Around {time} I went over to {target} {why}. Knocked hard, twice. Nobody answered. Don\'t ask me where they were.'],
      plain: ['Around {time} I knocked at {target} {why}. No answer. Went back to my work.'],
    },
    saw: {
      over: ['Around {time} {who} came up from the Cargo Bay and walked straight out into the Corridor. Didn\'t say a word. Ask {who} why, not me.'],
      plain: ['Around {time} {who} came through from the Cargo Bay and headed out into the Corridor.'],
    },
    ls: ['Around {time} I heard the Life Support door. Heavy seals; you can\'t miss them.', 'Around {time} the Life Support door opened. I heard it from here.'],
    steps: ['Around {time} somebody walked down the Corridor. Quick steps.', 'Around {time} I heard footsteps out in the Corridor.'],
    close: {
      over: [
        'My work\'s in order. That\'s all I\'ve got.',
        'That\'s it. Can we get on with this?',
        'I had a job to do, and I did it.',
      ],
      plain: [
        'That\'s all from me.',
        'Nothing else to add.',
      ],
    },
    visitor: [
      'Around {time} {who} showed up and stayed until the lockdown.',
      '{who} came in around {time} and didn\'t leave again.',
    ],
    moved: [
      'I started {inMod}, {act}. Around {time} I went over to {dst} to give {host} a hand. Stayed there until the alarm. That\'s it.',
      'I was {inMod} until around {time}, {act}. Then {dst}, to help {host} out. Didn\'t move after that. My work\'s in order.',
    ],
    onEcho: {
      saw: {
        over: ['Around {time} ECHO-7 came up from the Cargo Bay and walked straight out into the Corridor. I trust machines I can take apart, not ones that wander around at night.'],
        plain: ['Around {time} ECHO-7 came through from the Cargo Bay and headed out into the Corridor. I\'ve never trusted it.'],
      },
      visitor: [
        'Around {time} ECHO-7 showed up and stayed until the lockdown. I didn\'t ask it to.',
        'ECHO-7 came in around {time} and didn\'t leave again. I\'d rather have worked alone.',
      ],
      moved: [
        'I started {inMod}, {act}. Around {time} I went over to {dst} to see what ECHO-7 was up to. Stayed there until the alarm. That\'s it.',
        'I was {inMod} until around {time}, {act}. Then {dst}: I don\'t like leaving ECHO-7 on its own. Didn\'t move after that. My work\'s in order.',
      ],
    },
  },
  mira: {
    open: [
      'I was {inMod} the whole time, {act}.',
      'I spent that hour {inMod}, {act}.',
      'I stayed {inMod} until the alarm, {act}.',
    ],
    openOut: [
      'I was {inMod}, {act}.',
      'I was working {inMod}, {act}.',
    ],
    quiet: {
      over: [
        'Nothing happened on my side, thankfully. I didn\'t hear anything at all.',
        'It was a quiet night, thankfully. Nobody came in, nobody at all, and I didn\'t hear a sound.',
      ],
      plain: [
        'Nobody came by all night.',
        'It was a quiet night. Nobody came in.',
      ],
    },
    heard: {
      over: [
        'Around {time} I heard {target} open, I\'m sure of it. I thought someone might be feeling unwell, and I nearly went to check.',
        'Around {time} I heard {target} open, I\'m certain. I\'m sure there\'s a good reason; maybe someone couldn\'t sleep.',
      ],
      plain: [
        'Around {time} I heard {target} open, and I wondered if someone needed me.',
        'Around {time} I heard {target} open. I nearly went to check.',
      ],
    },
    knocked: {
      over: ['Around {time} I went to {target} {why}. I knocked twice, I\'m sure of it, and nobody answered. I really hope {host} is all right.'],
      plain: ['Around {time} I went to {target} {why}. I knocked, but nobody answered, so I went back. I hope {host} is all right.'],
    },
    saw: {
      over: ['Around {time} {who} came through from the Cargo Bay and went out into the Corridor, I\'m sure it was {who}. I hope nothing was wrong.'],
      plain: ['Around {time} {who} came through from the Cargo Bay and went out into the Corridor. I didn\'t think much of it at the time.'],
    },
    ls: ['Around {time} I heard the Life Support door open, and I wondered who was up.', 'Around {time} I heard the Life Support door. I thought someone was checking the recycler.'],
    steps: ['Around {time} I heard footsteps in the Corridor. Someone was in a hurry.', 'Around {time} someone walked past in the Corridor; I nearly looked out.'],
    close: {
      over: [
        'I hope everyone is okay.',
        'Please tell me the others are all right.',
      ],
      plain: [
        'I hope everyone is okay.',
        'I just hope everyone is safe.',
      ],
    },
    closeOut: { over: [], plain: [] },
    visitor: [
      'Around {time} {who} came by and kept me company until the alarm. I was glad of it.',
      '{who} came in around {time} and stayed with me until the lockdown.',
    ],
    moved: [
      'I was {inMod}, {act}. Around {time} I went over to {dst} to see how {host} was doing, and I stayed there. I just hope everyone is safe.',
      'I was {inMod} until around {time}, {act}. Then I went to {dst} to keep {host} company, and I stayed until the alarm. I hope everyone is okay.',
    ],
  },
  echo: {
    open: ['This unit was {inMod} from 02:00 to 03:00 for {task}.'],
    openOut: ['This unit was {inMod} for {task}.'],
    quiet: [],
    heard: {
      over: ['At approximately {time} it heard {target} open. This unit is certain of the sound.'],
      plain: [
        'At approximately {time} it heard {target} open.',
        'It heard {target} open at approximately {time}.',
      ],
    },
    knocked: {
      over: ['At approximately {time} it went to {target} {why} to {HOST}. This unit knocked three times and received no answer. The spare part was not delivered. This unit returned to {mod}.'],
      plain: ['At approximately {time} it went to {target} {why} to {HOST}. This unit knocked, received no answer and returned to {mod}.'],
    },
    saw: {
      over: ['At approximately {time} it saw {WHO} cross the Bridge from the Cargo Bay to the Corridor. This unit is certain of the identification.'],
      plain: ['At approximately {time} it saw {WHO} cross the Bridge from the Cargo Bay to the Corridor.'],
    },
    ls: ['At approximately {time} it heard the Life Support door open.', 'It heard the Life Support door open at approximately {time}.'],
    steps: ['At approximately {time} it heard footsteps in the Corridor.', 'It heard footsteps in the Corridor at approximately {time}.'],
    close: {
      over: ['End of statement.'],
      plain: ['End of statement.'],
    },
    visitor: [
      '{WHO} arrived at approximately {time} and remained until the lockdown.',
      'At approximately {time} {WHO} arrived, and was still present at the lockdown.',
    ],
    moved: [
      'This unit was {inMod} for {task}. At approximately {time} it moved to {dst} to assist {HOST}, and remained there until the lockdown. End of statement.',
      'This unit was {inMod} for {task} until approximately {time}. It then moved to {dst} to assist {HOST}, and was still there at the lockdown. End of statement.',
    ],
  },
};

const EVENT = {
  hana: {
    sleep: { over: ['At around {from} I fell asleep at my post, and the alarm woke me. I take full responsibility for that.'], plain: ['At around {from} I fell asleep at my post. The alarm woke me.'] },
    noise: { over: ['From around {from} the pumps were at full load, so I wore ear protection, as procedure requires. No one came in.'], plain: ['From around {from} the pumps were at full load, so I wore ear protection. No one came in.'] },
  },
  doyun: {
    sleep: { over: ['Around {from} I dozed off at my station. Long shift, it happens. The alarm woke me up.'], plain: ['Around {from} I dozed off at my station. The alarm woke me up.'] },
    noise: { over: ['From around {from} the pumps were at full load, so I had my ear protection on. Nobody came in, I\'d have seen them.'], plain: ['From around {from} the pumps were at full load, so I had my ear protection on. Nobody came in.'] },
  },
  mira: {
    sleep: { over: ['Around {from} I fell asleep in my chair. I\'m so sorry, I never do that. The alarm woke me.'], plain: ['Around {from} I fell asleep in my chair, I\'m sorry. The alarm woke me.'] },
    noise: { over: ['From around {from} the pumps were so loud that I wore ear protection. Nobody came in, I\'m sure.'], plain: ['From around {from} the pumps were very loud, so I wore ear protection. Nobody came in.'] },
  },
  echo: { charge: { over: ['This unit was charging from {from} until the lockdown.'], plain: ['This unit was charging from {from} until the lockdown.'] } },
};
const BRIDGE = {
  awake: 'Nobody came through from the Cargo Bay.',
  until: 'Until then, nobody had come through from the Cargo Bay.',
  echoAwake: 'No crew members came through from the Cargo Bay.',
  echoUntil: 'Before charging, it saw no crew members come through from the Cargo Bay.',
};
const FACT = {
  skill: { hana: 'ran the recycler emergency drill herself last week', doyun: 'installed the new recycler', mira: 'replaced the Life Support filters last week', echo: 'services the recycler every week' },
  motive: { hana: 'wanted tonight\'s test postponed', doyun: 'said the recycler wasn\'t ready for tonight\'s test', mira: 'said tonight\'s test put the crew\'s health at risk', echo: 'asked to delay tonight\'s test, and the request was refused' },
};
const BAIT = {
  hana: {
    skill: ['For the record: {T} {fact}. {T} would know exactly how to stop it.', '{T} {fact}. If anyone knew how to stop that machine, it was {T}.'],
    motive: ['For the record: {T} {fact}. I would look there first.', 'You should know that {T} {fact}.'],
    seen: ['For the record: around 01:00 I saw {T} go into Life Support.', 'Earlier, around 01:00, I saw {T} go into Life Support.'],
  },
  doyun: {
    skill: ['If you ask me, {T} {fact}. {T} knows that machine inside out.', '{T} {fact}. Knows that machine inside out.'],
    motive: ['If you ask me, {T} {fact}. Make of that what you want.', '{T} {fact}. Just saying.'],
    seen: ['One more thing: around 01:00 I saw {T} go into Life Support.', 'Around 01:00 I saw {T} go into Life Support. Make of that what you want.'],
    onEcho: {
      skill: ['If you ask me, {T} {fact}. I trust machines I can take apart, not ones that talk.', '{T} {fact}. I never liked leaving it alone in there.'],
      motive: ['{T} {fact}. A machine shouldn\'t want anything.', 'If you ask me, {T} {fact}. I\'ve never trusted it.'],
      seen: ['One more thing: around 01:00 I saw {T} go into Life Support. I\'ve never trusted it.', 'Around 01:00 I saw {T} go into Life Support. With that one, I always wonder why.'],
    },
  },
  mira: {
    skill: ['Maybe it means nothing, but {T} {fact}. {T} would know how.', '{T} {fact}, so {T} would know how. I\'m only saying it because it worries me.'],
    motive: ['I don\'t want to accuse anyone, but {T} {fact}.', 'I keep thinking that {T} {fact}.'],
    seen: ['Maybe it means nothing, but around 01:00 I saw {T} go into Life Support.', 'Around 01:00 I saw {T} go into Life Support. I\'m sure there\'s a reason.'],
  },
  echo: {
    skill: ['This unit notes that {TF} {fact}.', 'According to the maintenance records, {TF} {fact}.'],
    motive: ['This unit notes that {TF} {fact}.', 'It is on record that {TF} {fact}.'],
    seen: ['At approximately 01:00 this unit saw {TF} enter Life Support.', 'Earlier, at approximately 01:00, this unit saw {TF} enter Life Support.'],
  },
};

const the = (m) => `the ${MOD_NAME[m]}`;
const inMod = (m) => `${m === 'B' ? 'on' : 'in'} the ${MOD_NAME[m]}`;
const fullName = (p) => `${PEOPLE[p].name} (ID ${PEOPLE[p].id})`;

function fill(tpl, v) {
  return tpl.replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));
}

function baitLine(c, p, one) {
  const b = c.bait;
  if (!b || b.speaker !== p) return '';
  const B = b.target === 'echo' && BAIT[p].onEcho ? BAIT[p].onEcho : BAIT[p];
  return fill(one(B[b.type]), { T: PEOPLE[b.target].short, TF: fullName(b.target), fact: FACT[b.type] ? FACT[b.type][b.target] : '' });
}

export function renderReport(c, p) {
  const r = c.reports[p];
  const named = r.kind === 'moved' ? r.host : r.obs.who;
  const V = named === 'echo' && VOICES[p].onEcho ? { ...VOICES[p], ...VOICES[p].onEcho } : VOICES[p];
  const rand = prng(`${c.code}:${c.variant}:${p}`);
  const tone = (c.tone && c.tone[p]) || 'plain';
  const one = (pool) => {
    const list = Array.isArray(pool) ? pool : pool[tone];
    return list[Math.floor(rand() * list.length)];
  };
  const time = r.kind === 'moved' ? r.u : r.obs.t ?? r.obs.u;
  const who = r.obs && r.obs.who;
  const heard = r.obs && (r.obs.type === 'heard' || r.obs.type === 'knocked') ? r.obs.mod : null;
  const host = r.obs && r.obs.type === 'knocked' ? c.order.find((q) => c.start[q] === r.obs.mod) : r.host;
  const vars = {
    mod: the(r.mod), inMod: inMod(r.mod), act: ACT[p][r.mod], task: ACT.echo[r.mod],
    time: time === undefined ? '' : fmtTime(time),
    target: heard ? HEARD[heard] : '', inTarget: heard ? inMod(heard) : '',
    who: who ? PEOPLE[who].short : '', WHO: who ? fullName(who) : '',
    dst: r.dst ? the(r.dst) : '',
    host: host ? PEOPLE[host].short : '', HOST: host ? fullName(host) : '',
    why: KNOCK_WHY[p],
  };
  let parts;
  if (r.kind === 'moved') parts = [one(V.moved)];
  else {
    const out = r.obs.type === 'knocked';
    const alone = ['quiet', 'heard', 'knocked', 'ls', 'steps'].includes(r.obs.type);
    const ev = r.ev;
    const onBridge = r.mod === 'B' && r.obs.type !== 'saw' && !(r.obs.type === 'visitor' && c.start[r.obs.who] === 'C');
    const bridge = !onBridge ? '' : p === 'echo' ? (ev ? BRIDGE.echoUntil : BRIDGE.echoAwake) : ev ? BRIDGE.until : BRIDGE.awake;
    const seen = alone && !onBridge ? (p === 'echo' ? 'It saw no crew members.' : 'I saw no one.') : '';
    const open = one(out && V.openOut ? V.openOut : V.open);
    const said = ev && r.obs.type === 'quiet' ? '' : one(V[r.obs.type]);
    const close = ev && ev.type === 'sleep' ? V.close.plain : out && V.closeOut ? V.closeOut : V.close;
    parts = [open, ...(p === 'echo' ? [seen, said] : [said, seen]), ev ? fill(one(EVENT[p][ev.type]), { from: fmtTime(ev.from) }) : '', bridge];
    parts.push(baitLine(c, p, one), one(close));
    parts = parts.filter(Boolean);
  }
  let text = parts.map((s) => fill(s, vars)).join(' ');
  const b = r.kind === 'moved' ? baitLine(c, p, one) : '';
  if (b) { const i = text.lastIndexOf('. ', text.length - 2) + 2; text = `${text.slice(0, i)}${b} ${text.slice(i)}`; }
  return text;
}


export const during = (q) => `during ${fmtTime(q.a)}–${fmtTime(q.b)}`;
export const doorName = (h) => `${MOD_NAME[h.split('-')[0]]} door`;
export function questionText(q) {
  const span = during(q);
  if (q.kind === 'hatch') return `Did the ${doorName(q.what)} open ${span}?`;
  return `Was there motion ${inMod(q.what)} ${span}?`;
}


const n = (c, p) => c.order.indexOf(p) + 1;
const nm = (p) => PEOPLE[p].short;
const tag = (c, p) => `${nm(p)} (report ${n(c, p)})`;

export function solutionText(c, { sent = null } = {}) {
  const s = c.sab, S = nm(s), m = c.start[s];
  const locked = sent ? CREW.find((p) => String(PEOPLE[p].id) === sent.slice(1)) : null;
  const happened = [
    `${S} was in Life Support at 03:00.`,
    `Reconstructed route (the Life Support sensors were offline): ${S} stayed ${inMod(m)} until around ${fmtTime(c.t)}, then crossed ${m === 'C' ? 'the Bridge and the Corridor' : 'the Corridor'} into Life Support.`,
    PEOPLE[s].human
      ? 'A rival company paid them to make the recycler test fail.'
      : 'A rival company hacked ECHO-7 from outside the station to make the recycler test fail.',
    `Locking out ${S} was the only way to keep the recycler running.`,
    ...(locked && locked !== s ? [`${nm(locked)} was locked out by mistake.`] : []),
  ];

  if (!c.accuser) return { happened, reports: [`The false one was report ${n(c, s)}.`], question: null, code: `${c.emergencyCode}: report ${n(c, s)}, then ${S}'s ID, ${PEOPLE[s].id}.`, proved: proofLines(c) };
  const A = c.accuser, D = c.denier;
  const [first, second] = [A, D].sort((x, y) => n(c, x) - n(c, y));
  const o = c.reports[A].obs;
  const said = {
    heard: () => `heard ${HEARD[o.mod]} open around ${fmtTime(o.t)}`,
    knocked: () => `knocked at ${HEARD[o.mod]} around ${fmtTime(o.u)} and nobody answered`,
    saw: () => `saw ${nm(D)} come through from the Cargo Bay around ${fmtTime(o.t)}`,
  }[o.type]();
  const reports = [
    `Reports ${n(c, first)} and ${n(c, second)} couldn't both be true. ${tag(c, A)} ${said}; ${tag(c, D)} was ${inMod(c.start[D])} and reported a quiet night.`,
    `The false one was report ${n(c, s)}.`,
  ];

  const { q, answers } = c.decisive;
  const other = c.suspects.find((p) => p !== s);
  const yn = (x) => (x === 'yes' ? 'Yes' : 'No');
  const question = {
    text: questionText(q),
    answer: `NOVA's answer: ${yn(answers[s])}. If report ${n(c, other)} had been the false one, it would have been ${yn(answers[other])}.`,
  };
  const code = `${c.emergencyCode}: report ${n(c, s)}, then ${S}'s ID, ${PEOPLE[s].id}.`;
  return { happened, reports, question, code, proved: provedBy(c) };
}

export function proofLines(c) {
  if (!c.proof) return [provedBy(c)];
  const [mine, other] = c.proof;
  const yes = (x) => (x.ans === 'yes' ? 'Yes.' : 'No.');
  const s = c.sab, S = nm(s), he = PRONOUN[s], r = c.reports[s];
  const out = r.kind === 'stayed' && r.obs.type === 'knocked';
  const said = out ? `${S} said ${he} went out to the ${doorName(HATCH_OF[r.obs.mod])} around ${fmtTime(r.obs.u)}.`
    : `${S} said ${he} never left ${the(c.start[s])}.`;
  const door = out ? `The ${doorName(mine.q.what)}` : 'Its door';
  const same = other && other.q.a === mine.q.a;
  const also = !other ? '' : other.q.kind === 'hatch'
    ? `${same ? '' : ','} and the ${doorName(other.q.what)} ${other.ans === 'yes' ? 'opened' : 'stayed closed'} ${during(other.q)}`
    : `${same ? '' : ','} and there was ${other.ans === 'yes' ? '' : 'no '}motion ${inMod(other.q.what)} ${during(other.q)}`;
  const why = `${said} ${door} ${mine.ans === 'yes' ? 'opened' : 'stayed closed'}${same ? '' : ` ${during(mine.q)}`}${also}: ${he} left, and went to Life Support.`;
  const line = (x) => ({ text: questionText(x.q), answer: yes(x) });
  return other ? [{ ...line(mine), why: '' }, { ...line(other), why }] : [{ ...line(mine), why }];
}

const PRONOUN = { hana: 'she', doyun: 'he', mira: 'she', echo: 'it' };
export function provedBy(c) {
  const { q, answers } = c.decisive;
  const s = c.sab, o = c.suspects.find((p) => p !== s);
  const ans = answers[s];
  const span = during(q);
  const m = q.what.split('-')[0];
  const who = m === c.start[s] ? s : o;
  const r = c.reports[who];
  const out = r.kind === 'stayed' && r.obs.type === 'knocked';
  const [W, he] = [nm(who), PRONOUN[who]];
  const said = out ? `${W} said ${he} went out to the ${doorName(HATCH_OF[r.obs.mod])} around ${fmtTime(r.obs.u)}.`
    : `${W} said ${he} never left ${the(m)}.`;
  const door = out ? `The ${doorName(q.what)}` : 'Its door';
  let why;
  if (who === s) why = ans === 'yes' ? `${door} opened ${span}: ${he} left, and went to Life Support.` : `${door} stayed closed ${span}: ${he} never went.`;
  else why = `${door} ${ans === 'yes' ? 'opened' : 'stayed closed'} ${span}: ${W} told the truth.`;
  const so = c.reports[s].obs;
  if (who !== s && ans === 'no' && so && ['heard', 'saw', 'knocked'].includes(so.type)) {
    const S = nm(s), it = PRONOUN[s];
    const claim = so.type === 'heard' ? `${it} heard ${HEARD[so.mod]} open around ${fmtTime(so.t)}`
      : so.type === 'saw' ? `${it} saw ${nm(so.who)} come through from the Cargo Bay around ${fmtTime(so.t)}`
        : `nobody answered at ${HEARD[so.mod]} around ${fmtTime(so.u)}`;
    return { text: questionText(q), answer: 'No.', why: `${S} said ${claim}. It stayed closed ${span}: ${S} made it up.` };
  }
  const oo = c.reports[o].obs;
  if (who === o && ans === 'no' && oo && ['heard', 'saw', 'knocked'].includes(oo.type)) {
    const O = nm(o), S = nm(s), his = { she: 'Her', he: 'His', it: 'Its' }[PRONOUN[o]];
    const claim = oo.type === 'heard' ? `${PRONOUN[o]} heard ${HEARD[oo.mod]} open around ${fmtTime(oo.t)}`
      : oo.type === 'saw' ? `${PRONOUN[o]} saw ${nm(oo.who)} come through from the Cargo Bay around ${fmtTime(oo.t)}`
        : `nobody answered at ${HEARD[oo.mod]} around ${fmtTime(oo.u)}`;
    return { text: questionText(q), answer: 'No.', why: `${O} said ${claim}. ${his} door stayed closed ${span}: ${PRONOUN[o]} never left, and ${S} lied.` };
  }
  return { text: questionText(q), answer: ans === 'yes' ? 'Yes.' : 'No.', why: `${said} ${why}` };
}
