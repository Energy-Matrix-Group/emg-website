// Turns the two files in data/ into the lists the charts read:
//   trading.csv    a line for each finished month: prices ($/GJ), the total quantity and the highest, average and lowest
//                  day (TJ), from July 2009
//   auctions.csv   a line for each month's auction, from October 2012: what was bid, what was scheduled, and the backup
//                  price. It is also that month's forecast. forecast_price and forecast_qty are filled only where the
//                  published forecast was not the scheduled figure
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const TRADING = ['max_price', 'ave_price', 'min_price', 'total', 'max_daily', 'ave_daily', 'min_daily'];
const AUCTION = ['bid_qty', 'bid_avg', 'bid_high', 'bid_low', 'schd_qty', 'schd_avg', 'schd_high', 'schd_low', 'backup'];
const FORECAST = ['forecast_price', 'forecast_qty'];
// The price history table starts here. Earlier months show no price in it.
const HISTORY_FROM = '2015-11';

// '2026-12', or 'Dec-26' as Excel likes to write it, to '2026-12'. Anything else is null.
export function periodOf(text) {
  const value = text.trim();
  if (/^20\d{2}-(0[1-9]|1[0-2])$/.test(value)) return value;
  const [, name, year] = /^([A-Z][a-z]{2})-(\d{2})$/.exec(value) ?? [];
  return MONTHS.includes(name) ? `20${year}-${String(MONTHS.indexOf(name) + 1).padStart(2, '0')}` : null;
}
export const labelOf = (period) => `${MONTHS[Number(period.slice(5)) - 1]}-${period.slice(2, 4)}`;

// Reads one file into { rows, problems }. A line that cannot be read is left out and named in problems, so one slip
// never takes the charts down. An empty cell, or a dash, is a figure there is none of.
export function readTable(text, columns, optional = []) {
  const [head = '', ...lines] = text.replace(/^\uFEFF/, '').split(/\r?\n/);
  const names = head.split(',').map((name) => name.trim());
  const missing = ['month', ...columns].filter((name) => !names.includes(name));
  if (missing.length) return { rows: [], problems: [`the first line has no ${missing.join(', ')}`] };
  const rows = new Map();
  const problems = [];
  lines.forEach((line, i) => {
    if (!line.replace(/[,\s]/g, '')) return;
    const cells = line.split(',').map((cell) => cell.trim());
    const cell = (name) => (cells[names.indexOf(name)] ?? '').replace('$', '');
    const period = periodOf(cell('month'));
    const wrong = [...columns, ...optional].find((name) => !/^(-|\d+(\.\d+)?)?$/.test(cell(name)));
    if (!period) problems.push(`line ${i + 2}: the month reads "${cell('month')}", not like 2026-12`);
    else if (cells.length > names.length) problems.push(`line ${i + 2}: ${cells.length} cells, not ${names.length}. Leave commas out of numbers`);
    else if (wrong) problems.push(`line ${i + 2}: ${wrong} reads "${cell(wrong)}"`);
    else if (rows.has(period)) problems.push(`line ${i + 2}: ${period} is there twice`);
    else rows.set(period, { period, ...Object.fromEntries([...columns, ...optional].map((name) => [name, cell(name) === '-' ? '' : cell(name)])) });
  });
  return { rows: [...rows.values()].sort((a, b) => a.period.localeCompare(b.period)), problems };
}

export const readTrading = (text) => readTable(text, TRADING);
export const readAuctions = (text) => readTable(text, AUCTION, FORECAST);

const number = (text) => (text === '' ? null : Number(text));

export function spotFigures(trading, auctions) {
  const traded = new Map(trading.map((row) => [row.period, row]));
  const list = (columns) => trading.map((row) => ({ Month: labelOf(row.period), ...Object.fromEntries(Object.entries(columns).map(([label, name]) => [label, row[name] || '-'])) }));
  const first = auctions[0]?.period ?? '';
  return {
    daily_price: list({ 'Max Price': 'max_price', 'Ave Price': 'ave_price', 'Min Price': 'min_price' }),
    monthly_volume: list({ 'Total Monthly Quantity': 'total' }),
    daily_volume: list({ 'Max Daily Quantity': 'max_daily', 'Ave Daily Quantity': 'ave_daily', 'Min Daily Quantity': 'min_daily' }),
    forecast: auctions.map((row) => ({
      Month: labelOf(row.period),
      'Actual Ave Price': traded.get(row.period)?.ave_price ? `$${traded.get(row.period).ave_price}` : '0',
      'Actual Quantity': traded.get(row.period)?.total || '0',
      'Forecast Ave Price': `$${row.forecast_price || row.schd_avg}`,
      'Forecast Quantity': row.forecast_qty || row.schd_qty,
    })),
    price_history_months: trading.filter((row) => row.period >= first).map(({ period, max_price: max, ave_price: avg, min_price: min }) => (
      period < HISTORY_FROM ? { period, max: null, avg: null, min: null } : { period, max: number(max), avg: number(avg), min: number(min) }
    )),
    bid_scheduled_months: auctions.map((row) => ({ period: row.period, ...Object.fromEntries(AUCTION.map((name) => [name, number(row[name])])) })),
  };
}
