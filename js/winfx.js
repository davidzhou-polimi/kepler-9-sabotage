
const ATOM = 'img, svg, input, select, .meter, .pips, .holo, .tl-cur, .btn, .chip, .rep-toggle, .rep-cover';
const BAR = '.meter, .pips';
const barShare = (b) => b.querySelectorAll(':scope > .on').length / Math.max(1, b.children.length) * (b.matches('.pips') ? b.children.length / 20 : 1);
const KEY = '.btn, .chip, .rep-toggle';
const keyMs = (el) => (!el.closest('[class*="btnin-"]') ? 0 : el.matches('.chip') ? 45 : 200);
const running = new WeakMap();

export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let hushed = false;
export const hush = (on) => { hushed = on; };
export function stopTyping(el) {
  if (el.classList.contains('fx-root')) running.get(el)?.();
  el.querySelectorAll('.fx-root').forEach((r) => running.get(r)?.());
}

function stepsOf(root, out = []) {
  out.push({ open: root });
  for (const n of [...root.childNodes]) {
    if (n.nodeType === 3) { if (n.nodeValue.trim()) out.push({ text: n }); continue; }
    if (n.nodeType !== 1) continue;
    if (n.matches(ATOM) || !n.firstChild) out.push({ atom: n });
    else stepsOf(n, out);
  }
  return out;
}

function keyTimes(text, cps) {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const rand = () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
  const key = 1000 / cps;
  let word = 0.6 + rand();
  let t = 0;
  return [...text].map((ch, i) => {
    if (ch === ' ' || i === 0) word = 0.6 + rand();
    t += key * word * (0.7 + rand() * 0.6) * (/[\s.,:;·+]/.test(ch) ? 1.6 : 1);
    return t;
  });
}
const HOLO_MS = 1700;
export function typeNodes(roots, { cps = 150, max = 1100, after = [], offset = 0, cursor = false, onDone = null, grow = false, follow = null, pause = null, human = false } = {}) {
  roots = roots.filter(Boolean);
  if (hushed) return { ms: 0, stop() {} };
  if (!roots.length) { onDone?.(); return { ms: 0, stop() {} }; }
  running.get(roots[0])?.();
  const steps = roots.flatMap((r, i) => (r.matches(BAR) ? [{ atom: r }] : stepsOf(r)).map((s) => ({ ...s, root: i })));
  for (const s of steps) {
    if (s.text) { if (human) { s.times = keyTimes(s.text.nodeValue, cps); s.ms = s.times[s.times.length - 1] || 0; } else s.ms = (s.text.nodeValue.length / cps) * 1000; }
    if (s.atom) s.ms = s.atom.matches(BAR) ? 90 + barShare(s.atom) * 440 : s.atom.matches('.holo') ? 260 : s.atom.matches('img, svg') ? 70 : s.atom.matches(KEY) ? keyMs(s.atom) : 0;
  }
  const total = steps.reduce((a, s) => a + (s.ms || 0), 0);
  const k = max && total > max ? max / total : 1;
  let end = 0;
  let prev = 0;
  for (const s of steps) {
    if (pause && s.root !== prev) { end += pause(roots[prev]) || 0; prev = s.root; }
    s.at = end; s.ms = (s.ms || 0) * k; end += s.ms;
  }
  for (const s of steps) if (s.atom && s.atom.matches('.holo')) end = Math.max(end, s.at + HOLO_MS);
  if (still() || offset >= end) {
    if (onDone) { if (still() && offset < end) setTimeout(onDone, end - offset); else onDone(); }
    return { ms: end, stop() {} };
  }

  roots.forEach((r) => r.classList.add('fx-root'));
  if (grow) {
    roots.forEach((r) => r.classList.add('fx-grow'));
    for (const s of steps) { const el = s.open || s.atom; if (el && el !== roots[0]) el.classList.add('fx-wait'); }
  }
  for (const s of steps) {
    if (s.text) {
      s.full = s.text.nodeValue;
      s.wrap = document.createElement('span');
      s.done = document.createElement('span'); s.done.className = 'fx-on';
      s.rest = document.createElement('span'); s.rest.className = 'fx-rest'; s.rest.textContent = s.full;
      s.wrap.append(s.done, s.rest);
      s.text.replaceWith(s.wrap);
    }
    if (s.atom && s.atom.matches(BAR)) {
      s.cells = [...s.atom.children].filter((c) => c.classList.contains('on'));
      s.cells.forEach((c) => c.classList.remove('on'));
    }
  }
  const begin = (s, into) => {
    if (s.begun) return; s.begun = true;
    (s.open || s.atom)?.classList.remove('fx-wait');
    if (s.open) s.open.classList.add('fx-on');
    if (s.atom) {
      s.atom.classList.add('fx-on-all');
      if (s.atom.matches('.holo')) { s.atom.style.setProperty('--holo-off', `${-Math.round(into)}ms`); s.atom.classList.add('holo-in'); }
      if (s.atom.matches(KEY) && keyMs(s.atom)) { s.atom.style.animationDelay = `${-Math.round(into)}ms`; s.atom.classList.add('btn-in'); }
    }
  };
  let at = null;
  const progress = (s, f) => {
    if (s.text) {
      const n = s.times ? s.times.filter((x) => x <= f * s.times[s.times.length - 1]).length : Math.round(s.full.length * f);
      if (n !== s.n) { s.n = n; s.done.textContent = s.full.slice(0, n); s.rest.textContent = s.full.slice(n); }
      if (cursor && at !== s) { at?.done.classList.remove('fx-cur'); s.done.classList.add('fx-cur'); at = s; }
    }
    if (s.cells) s.cells.forEach((c, i) => c.classList.toggle('on', i < Math.round(s.cells.length * f)));
  };
  let raf = 0; let over = false; let pinned = true;
  const finish = (silent = false) => {
    if (over) return; over = true;
    cancelAnimationFrame(raf);
    for (const s of steps) {
      if (s.text) s.wrap.replaceWith(s.text);
      if (s.cells) s.cells.forEach((c) => c.classList.add('on'));
      if (s.open) s.open.classList.remove('fx-on', 'fx-wait');
      if (s.atom) s.atom.classList.remove('fx-on-all', 'fx-wait');
    }
    roots.forEach((r) => r.classList.remove('fx-root', 'fx-grow'));
    if (follow && pinned) follow.scrollTop = follow.scrollHeight;
    running.delete(roots[0]);
    if (!silent) onDone?.();
  };
  running.set(roots[0], () => finish(true));
  Promise.all(after).then(() => {
    if (over) return;
    let start = null;
    const frame = (now) => {
      if (over) return;
      start ??= now - offset;
      const t = now - start;
      if (follow) pinned = follow.scrollHeight - follow.clientHeight - follow.scrollTop < 24;
      for (const s of steps) {
        if (t < s.at) break;
        begin(s, t - s.at);
        progress(s, s.ms ? Math.min(1, (t - s.at) / s.ms) : 1);
      }
      if (follow && pinned) follow.scrollTop = follow.scrollHeight;
      if (t >= end) finish(); else raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  });
  return { ms: end, stop: finish };
}

export function typeWindow(win, { titleOnly = false, ...opts } = {}) {
  const roots = [win.querySelector(':scope > .win-bar .win-title'), titleOnly ? null : win.querySelector(':scope > .win-body')];
  const opening = win.getAnimations().filter((a) => a.animationName === 'win-in-a').map((a) => a.finished.catch(() => {}));
  return typeNodes(roots, { ...opts, after: opening });
}

export function playWindows(frame, { skip = '' } = {}) {
  frame.querySelectorAll('.holo-in').forEach((h) => h.classList.remove('holo-in'));
  frame.querySelectorAll('.win').forEach((win) => { if (!skip || !win.matches(skip)) typeWindow(win); });
}

export function shutWindow(win, { ms = 160 } = {}) {
  return new Promise((done) => {
    const host = win.offsetParent;
    stopTyping(win);
    if (!host || still()) { win.style.visibility = 'hidden'; done(); return; }
    const frame = win.cloneNode(false);
    frame.removeAttribute('id');
    frame.classList.remove('win-arrive', 'win-leave');
    frame.setAttribute('aria-hidden', 'true');
    const x = win.offsetLeft, y = win.offsetTop, w = win.offsetWidth, h = win.offsetHeight;
    Object.assign(frame.style, { position: 'absolute', left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px`, margin: '0', padding: '0', pointerEvents: 'none', animation: 'none', visibility: 'visible' });
    host.appendChild(frame);
    win.style.visibility = 'hidden';
    const end = Math.min(h, 22);
    frame.animate([{ top: `${y}px`, height: `${h}px` }, { top: `${y + (h - end) / 2}px`, height: `${end}px` }], { duration: ms, easing: 'cubic-bezier(0.55, 0, 0.9, 0.4)', fill: 'forwards' })
      .finished.then(() => { frame.remove(); done(); }, () => { frame.remove(); done(); });
  });
}
