import {
  CREW, PEOPLE, START_MODS, LEAVE_TIMES, VISIT_TIMES, HATCH_OF, QUESTIONS, QUESTION_WINDOW, buildWorld, ask, crossesBridge,
  clashPairs, prng, splittingQuestions, generateCase, randomCode,
} from './generator.js';

export const SHAPES = ['A', 'C', 'A_false', 'C2', 'C4'];
const pick = (r, a) => a[Math.floor(r() * a.length)];
const shuffle = (r, arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const EVENT_FROM = [20, 25, 30, 35];
const C2_FROM = [40, 45];

export const evCovers = (r, m) => Boolean(r && r.ev && r.ev.from <= m);
const blindAt = (r, m) => evCovers(r, m) && r.ev.type !== 'noise';

function placeAt(spec, p, m) {
  const { start, visit, knock } = spec;
  if (visit && visit.who === p && m > visit.u) return visit.dst;
  if (knock && knock.who === p && Math.abs(m - knock.u) <= 1) return 'K';
  return start[p];
}

export function worldsFor(spec, rep, L) {
  const { start, visit } = spec;
  if (rep[L].kind === 'moved') return [];
  if (CREW.some((p) => p !== L && rep[p].kind === 'moved' && rep[p].dst === start[L])) return [];
  for (const p of CREW) {
    if (p === L) continue;
    const o = rep[p].obs;
    if (!o) continue;
    if (o.type === 'saw' && o.who !== L) return [];
    if (o.type === 'heard' || o.type === 'knocked') {
      const occ = CREW.filter((q) => start[q] === o.mod);
      if (!occ.length) return [];
      const at = o.type === 'knocked' ? o.u : o.t;
      if (occ.some((q) => q !== L && rep[q].kind === 'stayed' && rep[q].obs.type === 'quiet'
        && !(o.type === 'knocked' && evCovers(rep[q], at)))) return [];
    }
  }
  const out = [];
  for (const t of LEAVE_TIMES) {
    const knock = spec.knock && spec.knock.who !== L ? spec.knock : null;
    const w = buildWorld(start, L, t, visit, knock);
    let ok = true;
    if (start[L] === 'C') {
      for (const q of CREW) {
        if (q === L || placeAt(spec, q, t) !== 'B') continue;
        const r = rep[q];
        const saw = r.obs && r.obs.type === 'saw' && r.obs.who === L && r.obs.t === t;
        if (!saw && !blindAt(r, t)) ok = false;
      }
    }
    for (const p of CREW) {
      if (!ok || p === L) continue;
      const r = rep[p];
      if (r.kind !== 'stayed') continue;
      const o = r.obs;
      if (o.type === 'heard') ok = ask(w, { kind: 'hatch', what: HATCH_OF[o.mod], a: o.t, b: o.t }) === 'yes';
      else if (o.type === 'knocked') {
        if (start[L] === o.mod && !rep[L].ev) ok = t <= o.u - 5;
        if (ok && Math.abs(t - o.u) < 5) ok = false;
      } else if (o.type === 'saw') ok = o.who === L && t === o.t;
      else if (o.type === 'ls') ok = w.hatches.some(([h, tt]) => h === 'L-K' && Math.abs(tt - o.t) <= 2);
      else if (o.type === 'steps') ok = (w.occ.K || []).some(([s, e]) => s < o.t + 2 && e > o.t - 2);
    }
    if (ok) out.push({ t, world: w });
  }
  return out;
}

export function analyse(spec, rep) {
  const groups = Object.fromEntries(CREW.map((p) => [p, worldsFor(spec, rep, p)]));
  return { groups, suspects: CREW.filter((p) => groups[p].length) };
}

export const askable = () => QUESTIONS.filter((q) => q.what !== 'L' && q.what !== 'L-K');
const det = (g, q) => { let r = null; for (const { world } of g) { const v = ask(world, q); if (r === null) r = v; else if (r !== v) return null; } return r; };
export function solveQ(groups, suspects, depth, qs) {
  if (suspects.length === 1) return true;
  if (depth === 0) return false;
  for (const q of qs) {
    const b = {}; let ok = true;
    for (const s of suspects) { const v = det(groups[s], q); if (v === null) { ok = false; break; } (b[v] ||= []).push(s); }
    if (!ok || Object.keys(b).length < 2) continue;
    if (Object.values(b).every((bb) => solveQ(groups, bb, depth - 1, qs))) return q;
  }
  return false;
}
function goodByElimination(groups, suspects, qs) {
  const W = suspects.flatMap((s) => groups[s].map(({ world }) => ({ s, a: qs.map((q) => ask(world, q)) })));
  const one = (w) => new Set(w.map((x) => x.s)).size <= 1;
  const by = (w, i) => { const b = {}; for (const x of w) (b[x.a[i]] ||= []).push(x); return Object.values(b); };
  return qs.filter((_, i) => { const v = by(W, i); return v.length > 1 && v.every((B) => one(B) || qs.some((_q, j) => by(B, j).every(one))); });
}

const evType = (rand, p, mod, needSight) => (p === 'echo' ? 'charge' : !needSight && mod === 'N' && rand() < 0.5 ? 'noise' : 'sleep');

function sampleFrame(rand, shape) {
  const mods = shuffle(rand, START_MODS);
  const start = Object.fromEntries(CREW.map((p, i) => [p, mods[i]]));
  let knock = null, bearer = null;
  if (shape === 'A_false') {
    const x = pick(rand, CREW.filter((p) => start[p] !== 'C'));
    const d = pick(rand, CREW.filter((p) => p !== x && start[p] !== 'C'));
    knock = { who: x, mod: start[d] };
    bearer = d;
  }
  if (shape === 'C4' || shape === 'C2') bearer = CREW.find((p) => start[p] === 'B');
  let visit = null;
  if (shape === 'C2' || rand() < 0.5) {
    const opts = [];
    for (const v of CREW) {
      if (shape === 'C2' && start[v] === 'C') continue;
      if ([bearer, knock && knock.who].includes(v)) continue;
      for (const dst of START_MODS) {
        const host = CREW.find((q) => start[q] === dst);
        if (dst === start[v] || [bearer, knock && knock.who].includes(host) || crossesBridge(start[v], dst)) continue;
        for (const u of VISIT_TIMES) opts.push({ who: v, dst, u });
      }
    }
    if (opts.length) visit = pick(rand, opts);
  }
  const can = CREW.filter((p) => !(visit && (visit.who === p || visit.dst === start[p]))
    && (start[p] !== 'C' || shape === 'C4' || shape === 'C2' || (shape === 'A_false' && start[bearer] === 'B')));
  return { shape, start, knock, bearer, visit, can };
}

function complete(rand, f, sab) {
  const { shape, start, bearer, visit } = f;
  const t = pick(rand, LEAVE_TIMES);
  let knock = null;
  if (f.knock) {
    const us = LEAVE_TIMES.filter((u) => u >= LEAVE_TIMES[0] + 5 && u + QUESTION_WINDOW <= 60);
    if (!us.length) return null;
    knock = { ...f.knock, u: pick(rand, us) };
  }
  if (knock && knock.who !== sab && Math.abs(t - knock.u) < 5) return null;
  const occ = (m) => CREW.find((q) => start[q] === m);
  const rep = {};
  for (const p of CREW) {
    const m = start[p];
    if (visit && p === visit.who) rep[p] = { kind: 'moved', mod: m, dst: visit.dst, u: visit.u, host: occ(visit.dst) };
    else if (visit && visit.dst === m) rep[p] = { kind: 'stayed', mod: m, obs: { type: 'visitor', who: visit.who, u: visit.u } };
    else if (knock && p === knock.who) rep[p] = { kind: 'stayed', mod: m, obs: { type: 'knocked', mod: knock.mod, u: knock.u } };
    else rep[p] = { kind: 'stayed', mod: m, obs: { type: 'quiet' } };
  }
  if (bearer) rep[bearer].ev = { type: evType(rand, bearer, start[bearer], shape === 'C4' || shape === 'C2'), from: pick(rand, shape === 'C2' ? C2_FROM : EVENT_FROM) };
  const tellers = CREW.filter((p) => start[p] !== 'C' && rep[p].kind === 'stayed' && rep[p].obs.type === 'quiet' && !rep[p].ev);
  if (tellers.length) {
    const who = pick(rand, tellers);
    rep[who].obs = { type: pick(rand, ['ls', 'steps']), t: who === sab ? pick(rand, LEAVE_TIMES.filter((x) => x !== t)) : t };
    if (knock && Math.abs(rep[who].obs.t - knock.u) < 10) return null;
  }
  return { spec: { shape, start, sab, t, visit, knock }, rep };
}

const strip = (rep) => Object.fromEntries(Object.entries(rep).map(([p, r]) => { const { ev, ...rest } = r; return [p, rest]; }));

function validate(s) {
  if (!s) return null;
  const { spec, rep } = s;
  const { groups, suspects } = analyse(spec, rep);
  if (!groups[spec.sab].some((w) => w.t === spec.t)) return null;
  const qs = askable();
  if (spec.shape === 'C2' ? !goodByElimination(groups, suspects, qs).length : !solveQ(groups, suspects, 2, qs)) return null;
  const clash = clashPairs(spec.start, rep).filter(([a, b]) => !(rep[a].obs.type === 'knocked' && evCovers(rep[b], rep[a].obs.u)));
  if (spec.shape === 'C' && (clash.length || suspects.length !== 3)) return null;
  if (spec.shape === 'C2' && (clash.length || suspects.length !== 2)) return null;
  if (spec.shape === 'C4' && (clash.length || suspects.length !== 4)) return null;
  if (spec.shape === 'A_false' && (clash.length || suspects.length < 3)) return null;
  if (Object.values(rep).some((r) => r.ev) && analyse(spec, strip(rep)).suspects.join() === suspects.join()) return null;
  return { spec, rep, groups, suspects };
}

export function drawShape(rand, shape) {
  for (let i = 0; i < 4000; i++) {
    const f = sampleFrame(rand, shape);
    if (!f.can.length) continue;
    const sab = pick(rand, f.can);
    for (let j = 0; j < 40; j++) { const k = validate(complete(rand, f, sab)); if (k) return k; }
  }
  return null;
}

const BAITS = ['skill', 'motive', 'seen'];
export function chooseBait(rand, suspects) {
  const target = pick(rand, suspects);
  const speaker = pick(rand, CREW.filter((p) => p !== target));
  return { target, speaker, type: pick(rand, BAITS) };
}

function sampleFrameA(rand) {
  const mods = shuffle(rand, START_MODS);
  const start = Object.fromEntries(CREW.map((p, i) => [p, mods[i]]));
  const occ = (m) => CREW.find((q) => start[q] === m);
  const story = pick(rand, ['heard', 'knock', 'seen']);
  let x, d;
  if (story === 'seen') { x = occ('B'); d = occ('C'); } else {
    const xs = CREW.filter((p) => start[p] !== 'C');
    x = pick(rand, xs); d = pick(rand, xs.filter((p) => p !== x));
  }
  const others = CREW.filter((p) => p !== x && p !== d);
  let visit = null;
  if (rand() < 0.5) {
    const opts = [];
    for (const v of others) for (const h of others) {
      if (h === v || crossesBridge(start[v], start[h])) continue;
      for (const u of VISIT_TIMES) opts.push({ who: v, dst: start[h], u });
    }
    if (opts.length) visit = pick(rand, opts);
  }
  const tellers = visit ? [] : others.filter((p) => start[p] !== 'C');
  const teller = tellers.length ? pick(rand, tellers) : null;
  let T = null, u = null, tc = null;
  if (story === 'knock') {
    u = 50;
    if (teller) tc = 40;
  } else { T = pick(rand, LEAVE_TIMES); if (teller) tc = T; }
  return { start, story, x, d, visit, teller, clueType: teller ? pick(rand, ['ls', 'steps']) : null, T, u, tc };
}

function completeA(rand, f, sab) {
  const { start, story, x, d, visit, teller, T, u, tc } = f;
  let t;
  if (story !== 'knock') t = tc ?? (sab === d ? T : pick(rand, LEAVE_TIMES));
  else t = tc ?? pick(rand, LEAVE_TIMES.filter((tt) => sab === x || tt <= u - 5));
  const occ = (m) => CREW.find((q) => start[q] === m);
  const rep = {};
  for (const p of CREW) {
    const m = start[p];
    if (visit && p === visit.who) rep[p] = { kind: 'moved', mod: m, dst: visit.dst, u: visit.u, host: occ(visit.dst) };
    else if (visit && visit.dst === m) rep[p] = { kind: 'stayed', mod: m, obs: { type: 'visitor', who: visit.who, u: visit.u } };
    else if (p === x) rep[p] = { kind: 'stayed', mod: m, obs: story === 'knock' ? { type: 'knocked', mod: start[d], u } : story === 'seen' ? { type: 'saw', who: d, t: T } : { type: 'heard', mod: start[d], t: T } };
    else if (p === teller) rep[p] = { kind: 'stayed', mod: m, obs: { type: f.clueType, t: tc } };
    else rep[p] = { kind: 'stayed', mod: m, obs: { type: 'quiet' } };
  }
  const spec = { shape: 'A', start, sab, t, visit, knock: story === 'knock' ? { who: x, mod: start[d], u } : null };
  const { groups, suspects } = analyse(spec, rep);
  if (suspects.length !== 2 || !suspects.includes(x) || !suspects.includes(d)) return null;
  if (!groups[sab].some((w) => w.t === t)) return null;
  if (!solveQ(groups, suspects, 2, askable())) return null;
  return { spec, rep, groups, suspects, accuser: x, denier: d, story };
}

function drawA(rand) {
  for (let i = 0; i < 4000; i++) {
    const f = sampleFrameA(rand);
    const done = {};
    for (const s of [f.x, f.d]) for (let j = 0; j < 6 && !done[s]; j++) done[s] = completeA(rand, f, s);
    if (done[f.x] && done[f.d]) return done[pick(rand, [f.x, f.d])];
  }
  return null;
}

const NO_CLASH = ['C', 'C2', 'C4'];

export function buildCase(code, shape) {
  const rand = prng(`${code}:${shape}`);
  const k = shape === 'A' ? drawA(rand) : drawShape(rand, shape);
  if (!k) throw new Error(`No ${shape} case for ${code}`);
  const { spec, rep, groups, suspects } = k;
  const { start, sab, t, visit, knock } = spec;
  for (const p of CREW) if (rep[p].kind === 'moved' && !rep[p].host) rep[p].host = CREW.find((q) => start[q] === rep[p].dst);
  const order = shuffle(rand, CREW);
  const bait = NO_CLASH.includes(shape) ? chooseBait(rand, suspects) : null;
  const toneRand = prng(`${code}:tone`);
  const over = pick(toneRand, suspects);
  const tone = Object.fromEntries(CREW.map((p) => [p, suspects.includes(p) ? (p === over ? 'over' : 'plain') : toneRand() < 0.5 ? 'over' : 'plain']));
  const world = buildWorld(start, sab, t, visit, knock && knock.who !== sab ? knock : null);
  const c = {
    code, shape, start, sab, t, visit, knock, reports: rep, order, suspects, groups, tone, bait, world,
    variant: Math.floor(rand() * 1e9),
    emergencyCode: `${order.indexOf(sab) + 1}${PEOPLE[sab].id}`,
  };
  if (shape === 'A') {
    Object.assign(c, { accuser: k.accuser, denier: k.denier, story: k.story });
    c.decisive = decisive(c);
  } else c.proof = proofOf(c);
  return c;
}

const windowOf = (m) => QUESTIONS.find((q) => q.kind === 'hatch' && q.a <= m && m < q.b);
export const doorOf = (m) => (m === 'C' ? 'C-B' : HATCH_OF[m]);
const doorQ = (m, at) => ({ kind: 'hatch', what: doorOf(m), a: windowOf(at).a, b: windowOf(at).b });

function decisive(c) {
  const opts = splittingQuestions(c.groups, c.suspects);
  const own = opts.find(({ q }) => q.kind === 'hatch' && q.what === doorOf(c.start[c.sab]) && q.a <= c.t && c.t < q.b);
  return own || opts.find(({ q }) => q.kind === 'hatch') || opts[0];
}

function proofOf(c) {
  const { sab, start, t, groups, suspects, world } = c;
  const fits = (o, steps) => groups[o].some(({ world: w }) => steps.every(([q, a]) => ask(w, q) === a));
  const left = (steps) => suspects.filter((o) => o !== sab && fits(o, steps));
  const mine = doorOf(start[sab]);
  const own = askable().filter((q) => q.kind === 'hatch' && q.what === mine && q.a <= t && t <= q.b);
  const step = (q, who) => ({ q, ans: ask(world, q), who });
  for (const q of own) { const s = step(q, sab); if (!left([[q, s.ans]]).length) return [s]; }
  for (const q1 of own) {
    const s1 = step(q1, sab);
    const rest = left([[q1, s1.ans]]);
    const near = rest.flatMap((o) => askable().filter((q) => q.kind === 'hatch' && q.what === doorOf(start[o]) && q.a <= t && t <= q.b));
    const others = askable().filter((q) => q.what !== mine);
    for (const q of [...near, ...others.filter((q) => q.kind === 'hatch'), ...others]) {
      const a = ask(world, q);
      if (!left([[q1, s1.ans], [q, a]]).length) {
        const who = q.kind === 'hatch' ? CREW.find((p) => doorOf(start[p]) === q.what) || null : null;
        return [s1, { q, ans: a, who }];
      }
    }
  }
  return [step(own[0], sab)];
}

export const LEVELS = { 1: ['A'], 2: ['C'], 3: ['A_false', 'C2'], 4: ['C4', 'A_false'] };

export function levelOf(games) {
  let lv = 1;
  for (const g of games) {
    if (g.ending === 'right') lv = Math.min(4, lv + 1);
    else if (g.ending === 'wrong' || g.ending === 'timeout') lv = Math.max(1, lv - 1);
  }
  return lv;
}

export function dealShape(games, rand = Math.random) {
  let opts = LEVELS[levelOf(games)];
  if (!games.some((g) => g.shape === 'C2')) opts = opts.filter((s) => s !== 'C4');
  const last = games.length ? games[games.length - 1].shape || 'A' : null;
  if (opts.length > 1) opts = opts.filter((s) => s !== last);
  return pick(rand, opts);
}

export function dealCase(games, rand = Math.random) {
  const shape = dealShape(games, rand);
  const last = new Set(games.slice(-2).map((g) => generateCase(g.code, g.shape).sab));
  const w = CREW.map((p) => (last.has(p) ? 1 / 3 : 1));
  let x = rand() * w.reduce((a, b) => a + b, 0);
  const target = CREW.find((p, i) => (x -= w[i]) < 0) || CREW[CREW.length - 1];
  for (let i = 0; i < 200; i++) {
    const code = randomCode(rand);
    if (buildCase(code, shape).sab === target) return { code, shape };
  }
  return { code: randomCode(rand), shape };
}
