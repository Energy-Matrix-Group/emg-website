import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DATA_FOLDER, readCsvFigures, writeCsvFigures } from '../src/lib/spot/csv-files.js';
import { addDatabasePrices } from '../src/lib/spot/database.js';
import { checkFigures, figure, labelOf, periodOf, summarise } from '../src/lib/spot/figures.js';
import { createSpotStore } from '../src/lib/spot/store.js';

const quiet = { error() {} };

test('the committed figures read, and write back to the same files', async () => {
  const folder = await mkdtemp(path.join(tmpdir(), 'spot-'));
  try {
    await writeCsvFigures(await readCsvFigures(), folder);
    for (const file of ['prices', 'monthly-volume', 'daily-volume', 'forecast', 'price-history', 'auctions']) {
      assert.equal(await readFile(path.join(folder, `${file}.csv`), 'utf8'), await readFile(path.join(DATA_FOLDER, `${file}.csv`), 'utf8'), file);
    }
  } finally {
    await rm(folder, { recursive: true });
  }
});

test('month labels and figures', () => {
  assert.equal(periodOf('Jul-09'), '2009-07');
  assert.equal(periodOf('Foo-09'), null);
  assert.equal(labelOf('2026-11'), 'Nov-26');
  assert.equal(figure('$1,234.50'), 1234.5);
  assert.equal(figure('-'), null);
  assert.ok(Number.isNaN(figure('')));
});

test('a figure that is not a number is refused, by month', async () => {
  const figures = structuredClone(await readCsvFigures());
  figures.daily_price[5]['Ave Price'] = 'TBC';
  assert.throws(() => checkFigures(figures), /daily_price, 2009-12: "Ave Price" reads "TBC"/);
});

const database = { NEM_SQL_SERVER: 's', NEM_SQL_DATABASE: 'd', NEM_SQL_USER: 'u', NEM_SQL_PASSWORD: 'p' };

test('the database adds newer months, and never changes one already entered', async () => {
  const figures = await readCsvFigures();
  const last = figures.daily_price.at(-1);
  const added = addDatabasePrices(figures, [
    { month: last.Month, max_price: 99, ave_price: 98, min_price: 97 },
    { month: 'Dec-49', max_price: 9, ave_price: 8, min_price: null },
    { month: 'Jan-50', max_price: 0, ave_price: 0, min_price: 0 },
  ]);
  assert.deepEqual(added.daily_price.at(-1), { Month: 'Dec-49', 'Max Price': '9', 'Ave Price': '8', 'Min Price': '-' });
  assert.deepEqual(added.price_history_months.at(-1), { period: '2049-12', max: 9, avg: 8, min: null });
  assert.deepEqual(added.daily_price.at(-2), last);
  assert.equal(added.daily_price.length, figures.daily_price.length + 1);
  checkFigures(added);
});

test('with no database the files are the figures', async () => {
  const store = createSpotStore({ env: {}, log: quiet, readPrices: () => assert.fail('asked') });
  const got = await store.get();
  assert.deepEqual([got.from, got.failed, got.figures], [['files'], [], await readCsvFigures()]);
});

test('a database failure leaves the files up, then the last good prices', async () => {
  let up = false;
  const readPrices = async () => { if (!up) throw new Error('down'); return [{ month: 'Dec-49', max_price: 9, ave_price: 8, min_price: 7 }]; };
  const store = createSpotStore({ env: database, log: quiet, readPrices });
  const first = await store.get();
  assert.deepEqual([first.from, first.failed], [['files'], ['database']]);
  up = true;
  await store.refresh();
  up = false;
  await store.refresh();
  const last = await store.get();
  assert.deepEqual([last.from, last.failed, last.figures.daily_price.at(-1).Month], [['files', 'database'], ['database'], 'Dec-49']);
});

test('the summary lines each month up with its volumes', async () => {
  const { months, auctions, latest, current } = summarise(await readCsvFigures());
  assert.deepEqual(months[0], { month: '2009-07', maxPrice: 5, avgPrice: 5, minPrice: 5, totalTj: 11.4, maxDailyTj: 2.4, avgDailyTj: 0.368, minDailyTj: null });
  assert.equal(auctions[0].scheduledAvg, 6.24);
  assert.equal(latest, months.at(-1));
  assert.equal(current, auctions.at(-1));
});
