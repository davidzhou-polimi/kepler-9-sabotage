// Writes into index.html the empty console, the frame of the monitor and the bar with its keys and lamps, as the game
// draws it on a laptop and on a phone, so that a browser that has never opened the game sees them with the first paint,
// before any code has loaded (2026-11-30: «su browser nuovo però si disegna prima la retina dello sfondo»). A browser that
// has opened it draws the copy the game itself kept (js/app.js, keepShell). Run it when the console's hardware changes:
//   python3 tools/serve.py 8765 &   then   node tools/shell.mjs [url]
// Needs the Chromium headless shell installed by Playwright (~/.cache/ms-playwright), or CHROME=/path.
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const url = process.argv[2] || 'http://127.0.0.1:8765/index.html';
function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const base = join(homedir(), '.cache', 'ms-playwright');
  for (const d of readdirSync(base).filter((x) => x.startsWith('chromium_headless_shell')).sort().reverse()) {
    for (const sub of readdirSync(join(base, d))) {
      const bin = join(base, d, sub, 'chrome-headless-shell');
      if (existsSync(bin)) return bin;
    }
  }
  throw new Error('No Chromium headless shell found: set CHROME=/path/to/chrome');
}
const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });

// the console as the game draws it at this size, emptied as keepShell empties it
async function shellAt(width, height) {
  const port = 9500 + Math.floor(Math.random() * 300);
  const p = spawn(findChrome(), ['--no-sandbox', '--headless', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--window-size=${width},${height}`, 'about:blank'], { stdio: 'ignore' });
  try {
    let ws;
    for (let i = 0; i < 80 && !ws; i++) {
      try { const t = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); ws = new WebSocket(t.find((x) => x.type === 'page').webSocketDebuggerUrl); } catch { await sleep(100); }
    }
    await new Promise((r) => ws.addEventListener('open', r));
    let id = 0; const pend = new Map();
    ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d.result); pend.delete(d.id); } });
    const send = (method, params = {}) => new Promise((r) => { id += 1; pend.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url });
    await sleep(3000);
    const r = await send('Runtime.evaluate', { returnByValue: true, expression: `(() => {
      localStorage.clear();
      const root = document.getElementById('app');
      if (root.classList.contains('is-booting') || !root.querySelector('.cs-deck')) return null;
      const copy = root.cloneNode(true);
      copy.querySelectorAll('.cs-screen > :not(.cs-fx)').forEach((n) => n.remove());
      copy.querySelector('.cs-panel-in')?.replaceChildren();
      copy.querySelectorAll('.cs-led2.led-pwr').forEach((l) => l.classList.add('is-on'));
      return copy.innerHTML;
    })()` });
    ws.close();
    return r.result.value;
  } finally { p.kill(); }
}

const wide = await shellAt(1280, 800);
const narrow = await shellAt(390, 844);
if (!wide || !narrow) throw new Error('The console was not drawn: is the site served at ' + url + '?');
const file = 'index.html';
const page = readFileSync(file, 'utf8');
const START = '<!-- shell:start -->', END = '<!-- shell:end -->';
const a = page.indexOf(START), b = page.indexOf(END);
if (a < 0 || b < a) throw new Error('index.html has no shell markers');
const inner = `${START}<div class="boot boot-wide">${wide.trim()}</div><div class="boot boot-narrow">${narrow.trim()}</div>`;
writeFileSync(file, page.slice(0, a) + inner + page.slice(b));
console.log(`index.html: laptop ${wide.length} and phone ${narrow.length} characters`);
