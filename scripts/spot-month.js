// Adds or corrects one month in data/spot-market/*.csv. The two forms on GitHub run this (.github/workflows/spot-*.yml),
// and it works by hand:
//   npm run spot:auction -- --month 2027-02 --bid_qty 400 --bid_avg 6.5 ...
//   npm run spot:trading -- --month 2026-12 --max_price 7.3 --ave_price 6.6 ...
// Run either with nothing to see every field. The forms pass the fields as SPOT_MONTH, SPOT_MAX_PRICE and so on.
import { appendFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { readCsvFigures, writeCsvFigures } from '../src/lib/spot/csv-files.js';
import { labelOf } from '../src/lib/spot/figures.js';
import { AUCTION, TRADING, addAuction, addTrading } from '../src/lib/spot/months.js';

const KINDS = { trading: { fields: TRADING, add: addTrading }, auction: { fields: AUCTION, add: addAuction } };
const [name, ...args] = process.argv.slice(2);
const kind = KINDS[name];
if (!kind) throw new Error('Say trading or auction.');

const names = ['month', ...Object.keys(kind.fields)];
const { values } = parseArgs({ args, options: Object.fromEntries(names.map((n) => [n, { type: 'string' }])) });
const entry = Object.fromEntries(names.map((n) => [n, values[n] ?? process.env[`SPOT_${n.toUpperCase()}`]]));

// On GitHub, what happened also shows at the top of the run's page.
const say = async (text) => {
  console.log(text);
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, `${text}\n\n`);
};

if (names.every((n) => !entry[n])) {
  console.log(['--month: 2026-12 or Dec-26', ...Object.entries(kind.fields).map(([n, { label }]) => `--${n}: ${label}`)].join('\n'));
} else {
  try {
    const { period, figures, notes } = kind.add(await readCsvFigures(), entry);
    await writeCsvFigures(figures);
    await say(`${labelOf(period)}'s ${name} is in.`);
    for (const note of notes) await say(`Please check: ${note}`);
  } catch (error) {
    await say(`Nothing was changed. ${error.message}`);
    process.exitCode = 1;
  }
}
