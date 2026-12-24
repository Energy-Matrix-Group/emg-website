// The figures kept in this repository, data/spot-market/*.csv. The site starts from them, and falls back to them when
// it can read nothing newer. `npm run spot:snapshot` rewrites them.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { AUCTION, DAILY, FORECAST, HISTORY, PRICE, TOTAL, checkFigures } from './figures.js';

const FILES = [
  { key: 'daily_price', file: 'prices.csv', columns: ['Month', ...PRICE] },
  { key: 'monthly_volume', file: 'monthly-volume.csv', columns: ['Month', ...TOTAL] },
  { key: 'daily_volume', file: 'daily-volume.csv', columns: ['Month', ...DAILY] },
  { key: 'forecast', file: 'forecast.csv', columns: ['Month', ...FORECAST] },
  { key: 'price_history_months', file: 'price-history.csv', columns: ['period', ...HISTORY], numbers: true },
  { key: 'bid_scheduled_months', file: 'auctions.csv', columns: ['period', ...AUCTION], numbers: true },
];

export const DATA_FOLDER = path.resolve('data/spot-market');

// Plain comma-separated text: no figure in these files holds a comma or a quote.
function parse(text, { file, columns, numbers }) {
  const [header, ...lines] = text.replace(/^\uFEFF/, '').trim().split(/\r?\n/);
  if (header !== columns.join(',')) throw new Error(`${file} must start with the headings ${columns.join(',')}`);
  return lines.map((line, i) => {
    const cells = line.split(',');
    if (cells.length !== columns.length) throw new Error(`${file} line ${i + 2} has ${cells.length} columns, not ${columns.length}`);
    return Object.fromEntries(columns.map((column, c) => [column, c && numbers ? (cells[c] === '' ? null : Number(cells[c])) : cells[c]]));
  });
}

export async function readCsvFigures(folder = DATA_FOLDER) {
  const lists = await Promise.all(FILES.map(async (f) => [f.key, parse(await readFile(path.join(folder, f.file), 'utf8'), f)]));
  return checkFigures(Object.fromEntries(lists));
}

export async function writeCsvFigures(figures, folder = DATA_FOLDER) {
  const data = checkFigures(figures);
  await mkdir(folder, { recursive: true });
  for (const { key, file, columns } of FILES) {
    const lines = data[key].map((row) => columns.map((c) => String(row[c] ?? '').replaceAll(',', '')).join(','));
    await writeFile(path.join(folder, file), `${[columns.join(','), ...lines].join('\n')}\n`);
  }
}
