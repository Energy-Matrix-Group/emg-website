import test from 'node:test';
import assert from 'node:assert/strict';
import { readCsvFigures } from '../src/lib/spot/csv-files.js';
import { checkFigures, labelOf, periodOf } from '../src/lib/spot/figures.js';
import { addAuction, addTrading } from '../src/lib/spot/months.js';

// Every month ends 2020 here, whatever has been added since.
async function to2020() {
  const all = await readCsvFigures();
  return checkFigures(Object.fromEntries(Object.entries(all).map(([key, rows]) => [key, rows.filter((r) => (r.period ?? periodOf(r.Month)) <= '2020-12')])));
}
const auction = { month: '2021-01', bid_qty: '400', bid_avg: '6.5', bid_high: '$7.00', bid_low: '6', schd_qty: '1,350.5', schd_avg: '6.75', schd_high: '7', schd_low: '6.25', backup: '7.1' };
const trading = { month: 'Jan-21', max_price: '7', ave_price: '6.6', min_price: '6.1', total: '310', max_daily: '15.25', ave_daily: '10', min_daily: '0' };

test('an auction, then its trading, reach every table once', async () => {
  const before = await to2020();
  const one = addAuction(before, auction);
  assert.deepEqual(one.figures.bid_scheduled_months.at(-1), { period: '2021-01', bid_qty: 400, bid_avg: 6.5, bid_high: 7, bid_low: 6, schd_qty: 1350.5, schd_avg: 6.75, schd_high: 7, schd_low: 6.25, backup: 7.1 });
  assert.deepEqual(one.figures.forecast.at(-1), { Month: 'Jan-21', 'Actual Ave Price': '0', 'Actual Quantity': '0', 'Forecast Ave Price': '$6.75', 'Forecast Quantity': '1350.5' });
  assert.match(one.notes[0], /More was scheduled/);
  const { figures: f, notes } = addTrading(one.figures, trading);
  assert.deepEqual(notes, []);
  assert.deepEqual(f.daily_price.at(-1), { Month: 'Jan-21', 'Max Price': '7', 'Ave Price': '6.6', 'Min Price': '6.1' });
  assert.deepEqual(f.price_history_months.at(-1), { period: '2021-01', max: 7, avg: 6.6, min: 6.1 });
  assert.deepEqual(f.monthly_volume.at(-1), { Month: 'Jan-21', 'Total Monthly Quantity': '310' });
  assert.deepEqual(f.daily_volume.at(-1), { Month: 'Jan-21', 'Max Daily Quantity': '15.25', 'Ave Daily Quantity': '10', 'Min Daily Quantity': '0' });
  assert.deepEqual(f.forecast.at(-1), { Month: 'Jan-21', 'Actual Ave Price': '$6.6', 'Actual Quantity': '310', 'Forecast Ave Price': '$6.75', 'Forecast Quantity': '1350.5' });
  for (const [key, rows] of Object.entries(before)) assert.deepEqual(f[key].slice(0, -1), rows, key);
});

test('correcting an auction keeps what was traded', async () => {
  const f = addTrading(addAuction(await to2020(), auction).figures, trading).figures;
  const fixed = addAuction(f, { ...auction, schd_avg: '6.8' }).figures;
  assert.equal(fixed.forecast.length, f.forecast.length);
  assert.deepEqual(fixed.forecast.at(-1), { ...f.forecast.at(-1), 'Forecast Ave Price': '$6.8' });
});

test('entering the newest month again as it is changes nothing', async () => {
  const all = await readCsvFigures();
  const p = all.daily_price.at(-1);
  const d = all.daily_volume.at(-1);
  const same = addTrading(all, { month: p.Month, max_price: p['Max Price'], ave_price: p['Ave Price'], min_price: p['Min Price'], total: all.monthly_volume.at(-1)['Total Monthly Quantity'], max_daily: d['Max Daily Quantity'], ave_daily: d['Ave Daily Quantity'], min_daily: d['Min Daily Quantity'] });
  assert.deepEqual(same.figures, all);
});

test('a month cannot be skipped, and an auction comes before its trading', async () => {
  const f = await to2020();
  assert.throws(() => addAuction(f, { ...auction, month: '2021-02' }), /next month to add is Jan-21/);
  assert.throws(() => addTrading(f, trading), /Add its auction first/);
  assert.throws(() => addAuction(f, { ...auction, month: 'January' }), /Write it as 2026-12/);
});

test('mistakes are refused in words, and odd figures noted', async () => {
  const f = addAuction(await to2020(), auction).figures;
  assert.throws(() => addTrading(f, { ...trading, total: '' }), /Total quantity \(TJ\) is missing/);
  assert.throws(() => addTrading(f, { ...trading, total: '3l0' }), /reads "3l0", which is not a number/);
  assert.throws(() => addTrading(f, { ...trading, total: '0' }), /is zero/);
  assert.throws(() => addTrading(f, { ...trading, max_price: '6' }), /should run from high to low/);
  assert.match(addTrading(f, { ...trading, total: '31' }).notes[0], /the total over 31 days is 1\.000 TJ a day/);
  assert.equal(labelOf('2021-01'), 'Jan-21');
});
