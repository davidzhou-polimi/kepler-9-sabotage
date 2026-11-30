// The games kept for the export (js/history.js): one record per game, one CSV row per record.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameRecord, withRecord, historyCsv, CSV_HEADER } from '../js/history.js';
import { ANSWERS, questionText } from '../js/texts.js';

const q1 = { kind: 'hatch', what: 'M-K', a: 0, b: 10 };
const q2 = { kind: 'motion', what: 'N', a: 20, b: 30 };
const base = { code: 'K9-AB12', startedAt: new Date(2026, 11, 6, 14, 5).getTime(), log: [], sentCode: null, ending: null };

const rowsOf = (csv) => csv.replace(/^﻿/, '').trimEnd().split('\r\n');

test('no record without a game, or for a game saved before the console kept them', () => {
  assert.equal(gameRecord({ ...base, code: null }, 1000), null);
  assert.equal(gameRecord({ ...base, startedAt: undefined }, 1000), null);
});

test('a game is one record, updated while it is played', () => {
  let list = withRecord([], gameRecord(base, 600000));
  list = withRecord(list, gameRecord({ ...base, log: [{ q: q1, ans: 'yes' }] }, 500000));
  list = withRecord(list, gameRecord({ ...base, log: [{ q: q1, ans: 'yes' }], sentCode: '227', ending: 'right' }, 400000));
  assert.equal(list.length, 1);
  assert.equal(list[0].ending, 'right');
  // the same case accepted again is another game
  list = withRecord(list, gameRecord({ ...base, startedAt: base.startedAt + 1 }, 600000));
  assert.equal(list.length, 2);
});

test('one row per game, oldest first, with the questions, the answers, the code, the outcome and the time left', () => {
  const won = gameRecord({ ...base, log: [{ q: q1, ans: 'yes' }, { q: q2, ans: 'no' }], sentCode: '227', ending: 'right' }, 254400);
  const late = gameRecord({ ...base, code: 'K9-ZZ99', startedAt: base.startedAt + 3600000, log: [{ q: q2, ans: 'no' }], ending: 'timeout' }, 0);
  const left = gameRecord({ ...base, code: 'K9-QQ11', startedAt: base.startedAt + 60000 }, 512000);
  const rows = rowsOf(historyCsv([late, won, left]));
  assert.equal(rows[0], CSV_HEADER.join(','));
  assert.equal(rows.length, 4);
  const cell = (s) => (/[",]/.test(s) ? `"${s}"` : s);
  assert.equal(rows[1], ['K9-AB12', '2026-12-06', '14:05', cell(questionText(q1)), ANSWERS.yes, cell(questionText(q2)), ANSWERS.no, '227', 'Correct code', '04:15'].join(','));
  assert.equal(rows[2], ['K9-QQ11', '2026-12-06', '14:06', '', '', '', '', '', 'Not finished', '08:32'].join(','));
  assert.equal(rows[3], ['K9-ZZ99', '2026-12-06', '15:05', cell(questionText(q2)), ANSWERS.no, '', '', '', 'Time up', '00:00'].join(','));
});

test('a wrong code is in its row', () => {
  const rows = rowsOf(historyCsv([gameRecord({ ...base, sentCode: '314', ending: 'wrong' }, 30000)]));
  assert.match(rows[1], /,314,Wrong code,00:30$/);
});
