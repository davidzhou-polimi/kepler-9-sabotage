import { ANSWERS, questionText } from './texts.js';

export const HISTORY_STORE = 'k9-nova-games-v1';

const OUTCOME = { right: 'Correct code', wrong: 'Wrong code', timeout: 'Time up' };
const NOT_FINISHED = 'Not finished';

const clock = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};
const pad = (n) => String(n).padStart(2, '0');

export function gameRecord(state, remainingMs) {
  if (!state.code || !state.startedAt) return null;
  return {
    at: state.startedAt, code: state.code, shape: state.shape,
    log: state.log.map((e) => ({ q: e.q, ans: e.ans })),
    sent: state.sentCode || null, ending: state.ending || null,
    left: state.ending === 'timeout' ? 0 : Math.max(0, remainingMs),
  };
}

export function withRecord(list, rec) {
  if (!rec) return list;
  const i = list.findIndex((e) => e.at === rec.at && e.code === rec.code);
  if (i < 0) return [...list, rec];
  const next = list.slice();
  next[i] = rec;
  return next;
}

export const CSV_HEADER = ['Case', 'Date', 'Time', 'Question 1', 'NOVA answer 1', 'Question 2', 'NOVA answer 2', 'Lockout code sent', 'Outcome', 'Time left'];

export function historyCsv(list) {
  const cell = (v) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const rows = [...list].sort((a, b) => a.at - b.at).map((e) => {
    const d = new Date(e.at);
    const qa = [0, 1].flatMap((i) => (e.log[i] ? [questionText(e.log[i].q), ANSWERS[e.log[i].ans] || e.log[i].ans] : ['', '']));
    return [
      e.code, `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, `${pad(d.getHours())}:${pad(d.getMinutes())}`,
      ...qa, e.sent || '', OUTCOME[e.ending] || NOT_FINISHED, clock(e.left),
    ];
  });
  return `﻿${[CSV_HEADER, ...rows].map((r) => r.map((v) => cell(String(v))).join(',')).join('\r\n')}\r\n`;
}
