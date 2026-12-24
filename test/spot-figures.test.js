import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DATA_FOLDER, readCsvFigures, writeCsvFigures } from '../src/lib/spot/csv-files.js';
import { addDatabasePrices } from '../src/lib/spot/database.js';
import { checkFigures, figure, labelOf, periodOf, summarise } from '../src/lib/spot/figures.js';
import { createSpotStore } from '../src/lib/spot/store.js';
import { OWN_TAG, readGasData, readWordpressFigures } from '../src/lib/spot/wordpress-page.js';

const quiet = { error() {} };
const pageOf = (figures, extra = '') => `<html>${extra}<script>var gasData = ${JSON.stringify(figures)};</script></html>`;
const answering = (html, status = 200) => async () => new Response(html, { status });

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

test('the page is read past braces and quotes inside its text', () => {
  assert.deepEqual(readGasData('x var gasData = {"a":"} \\" {","b":{"c":1}}; var d = {};'), { a: '} " {', b: { c: 1 } });
  assert.throws(() => readGasData('<html></html>'), /no market data/);
  assert.throws(() => readGasData('var gasData = {"a":1'), /never ends/);
});

test('a page with a figure that is not a number is refused whole', async () => {
  const figures = structuredClone(await readCsvFigures());
  figures.daily_price[5]['Ave Price'] = 'TBC';
  assert.throws(() => checkFigures(figures), /daily_price, 2009-12: "Ave Price" reads "TBC"/);
  await assert.rejects(readWordpressFigures('https://x.test', { fetchImpl: answering(pageOf(figures)) }), /TBC/);
});

test('the site never reads itself', async () => {
  const html = pageOf(await readCsvFigures(), OWN_TAG);
  await assert.rejects(readWordpressFigures('https://x.test', { fetchImpl: answering(html) }), /this website/);
});

test('the database adds months, and corrects old ones only when the page could not be read', async () => {
  const figures = await readCsvFigures();
  const last = figures.daily_price.at(-1);
  const rows = [
    { month: last.Month, max_price: 99, ave_price: 98, min_price: 97 },
    { month: 'Dec-49', max_price: 9, ave_price: 8, min_price: null },
    { month: 'Jan-50', max_price: 0, ave_price: 0, min_price: 0 },
  ];
  const added = addDatabasePrices(figures, rows, { replace: false });
  assert.deepEqual(added.daily_price.at(-1), { Month: 'Dec-49', 'Max Price': '9', 'Ave Price': '8', 'Min Price': '-' });
  assert.deepEqual(added.price_history_months.at(-1), { period: '2049-12', max: 9, avg: 8, min: null });
  assert.deepEqual(added.daily_price.at(-2), last);
  assert.equal(added.daily_price.length, figures.daily_price.length + 1);
  const replaced = addDatabasePrices(figures, rows, { replace: true });
  assert.equal(replaced.daily_price.at(-2)['Ave Price'], '98');
  checkFigures(replaced);
});

test('the store uses the page, falls back to the files, and keeps the last good page', async () => {
  const files = await readCsvFigures();
  const page = structuredClone(files);
  page.daily_price.at(-1)['Ave Price'] = '7.77';
  let up = false;
  const store = createSpotStore({ env: { SPOT_PAGE_URL: 'https://x.test' }, log: quiet, readPage: async () => { if (!up) throw new Error('down'); return page; } });
  const first = await store.get();
  assert.deepEqual([first.from, first.failed], [['files'], ['page']]);
  assert.deepEqual(first.figures, files);
  up = true;
  await store.refresh();
  assert.deepEqual((await store.get()).from, ['page']);
  up = false;
  await store.refresh();
  const last = await store.get();
  assert.deepEqual([last.from, last.failed], [['page'], ['page']]);
  assert.equal(last.figures.daily_price.at(-1)['Ave Price'], '7.77');
});

test('with SPOT_PAGE_URL empty the page is never asked for', async () => {
  const store = createSpotStore({ env: { SPOT_PAGE_URL: '' }, log: quiet, readPage: () => assert.fail('asked') });
  assert.deepEqual((await store.get()).from, ['files']);
});

test('a database failure leaves the files up', async () => {
  const env = { SPOT_PAGE_URL: '', NEM_SQL_SERVER: 's', NEM_SQL_DATABASE: 'd', NEM_SQL_USER: 'u', NEM_SQL_PASSWORD: 'p' };
  const store = createSpotStore({ env, log: quiet, readPrices: async () => { throw new Error('no login'); } });
  const got = await store.get();
  assert.deepEqual([got.from, got.failed], [['files'], ['database']]);
});

test('the summary lines each month up with its volumes', async () => {
  const { months, auctions, latest, current } = summarise(await readCsvFigures());
  assert.deepEqual(months[0], { month: '2009-07', maxPrice: 5, avgPrice: 5, minPrice: 5, totalTj: 11.4, maxDailyTj: 2.4, avgDailyTj: 0.368, minDailyTj: null });
  assert.equal(auctions[0].scheduledAvg, 6.24);
  assert.equal(latest, months.at(-1));
  assert.equal(current, auctions.at(-1));
});
