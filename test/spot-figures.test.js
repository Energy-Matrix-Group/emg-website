import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { periodOf, readAuctions, readTrading, spotFigures } from '../js/spot-figures.js';

const file = (name) => readFileSync(new URL(`../data/${name}`, import.meta.url), 'utf8');
const TRADING = 'month,max_price,ave_price,min_price,total,max_daily,ave_daily,min_daily\n';
const AUCTIONS = 'month,bid_qty,bid_avg,bid_high,bid_low,schd_qty,schd_avg,schd_high,schd_low,backup,forecast_price,forecast_qty\n';

test('every line of the figures reads, with no month missing', () => {
  for (const { rows, problems } of [readTrading(file('trading.csv')), readAuctions(file('auctions.csv'))]) {
    assert.deepEqual(problems, []);
    const months = rows.map(({ period }) => Number(period.slice(0, 4)) * 12 + Number(period.slice(5)));
    months.slice(1).forEach((m, i) => assert.equal(m, months[i] + 1, `a month is missing after ${rows[i].period}`));
  }
});

test('highest, average and lowest run in that order', () => {
  const ordered = (rows, ...names) => {
    for (const row of rows) {
      const [high, average, low] = names.map((n) => (row[n] === '' ? null : Number(row[n])));
      assert.ok((high ?? average) >= average && average >= (low ?? 0), `${row.period}: ${names.join(', ')}`);
    }
  };
  const trading = readTrading(file('trading.csv')).rows;
  ordered(trading, 'max_price', 'ave_price', 'min_price');
  ordered(trading, 'max_daily', 'ave_daily', 'min_daily');
  ordered(readAuctions(file('auctions.csv')).rows, 'bid_high', 'bid_avg', 'bid_low');
});

test('one line in each file reaches every chart and table', () => {
  const trading = readTrading(`${TRADING}2026-12,7.3,6.62,6.1,300.7,14,9.7,\n`);
  const auctions = readAuctions(`${AUCTIONS}2026-12,332.72,6.64,7.3,6,332.72,6.68,7.3,6.15,6.61,6.73,301.72\nJan-27,462.32,6.39,6.6,6,400.32,6.77,6.77,6.77,7.03,,\n`);
  assert.deepEqual([...trading.problems, ...auctions.problems], []);
  const f = spotFigures(trading.rows, auctions.rows);
  assert.deepEqual(f.daily_price, [{ Month: 'Dec-26', 'Max Price': '7.3', 'Ave Price': '6.62', 'Min Price': '6.1' }]);
  assert.deepEqual(f.monthly_volume, [{ Month: 'Dec-26', 'Total Monthly Quantity': '300.7' }]);
  assert.deepEqual(f.daily_volume, [{ Month: 'Dec-26', 'Max Daily Quantity': '14', 'Ave Daily Quantity': '9.7', 'Min Daily Quantity': '-' }]);
  assert.deepEqual(f.price_history_months, [{ period: '2026-12', max: 7.3, avg: 6.62, min: 6.1 }]);
  assert.deepEqual(f.forecast, [
    { Month: 'Dec-26', 'Actual Ave Price': '$6.62', 'Actual Quantity': '300.7', 'Forecast Ave Price': '$6.73', 'Forecast Quantity': '301.72' },
    { Month: 'Jan-27', 'Actual Ave Price': '0', 'Actual Quantity': '0', 'Forecast Ave Price': '$6.77', 'Forecast Quantity': '400.32' },
  ]);
  assert.equal(f.bid_scheduled_months[1].backup, 7.03);
});

test('a slip leaves out its own line and says which', () => {
  const { rows, problems } = readTrading(`\uFEFF${TRADING}2026-10,7,6,5,300,14,9,5\r\n2026-13,7,6,5,300,14,9,5\r\n2026-11,7,6,5,3l0,14,9,5\r\n2026-12,7,6,5,1,300,14,9,5\r\n2026-10,1,1,1,1,1,1,1\r\n,,,,,,,\r\n`);
  assert.deepEqual(rows.map((r) => r.period), ['2026-10']);
  assert.equal(problems.length, 4);
  assert.match(problems[1], /line 4: total reads "3l0"/);
  assert.match(readTrading('month,max_price\n').problems[0], /has no ave_price/);
  assert.equal(periodOf('Dec-26'), '2026-12');
});
