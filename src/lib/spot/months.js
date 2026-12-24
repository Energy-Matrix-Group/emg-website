// Adds a month to the spot market figures, or corrects one. Each figure is entered once and goes to every table that
// shows it. An entry with a figure that cannot be right is refused; one that is only unusual is noted.
import { checkFigures, figure, labelOf, periodOf } from './figures.js';

const NUMBER = /^\d+(\.\d+)?$/;

export const TRADING = {
  max_price: { label: 'Highest price ($/GJ)' },
  ave_price: { label: 'Average price ($/GJ)' },
  min_price: { label: 'Lowest price ($/GJ)' },
  total: { label: 'Total quantity (TJ)' },
  max_daily: { label: 'Highest day (TJ)' },
  ave_daily: { label: 'Average day (TJ)' },
  min_daily: { label: 'Lowest day (TJ)', zero: true },
};
export const AUCTION = {
  bid_qty: { label: 'Bid quantity (TJ)' },
  bid_avg: { label: 'Average bid ($/GJ)' },
  bid_high: { label: 'Highest bid ($/GJ)' },
  bid_low: { label: 'Lowest bid ($/GJ)' },
  schd_qty: { label: 'Scheduled quantity (TJ)' },
  schd_avg: { label: 'Average scheduled price ($/GJ)' },
  schd_high: { label: 'Highest scheduled price ($/GJ)' },
  schd_low: { label: 'Lowest scheduled price ($/GJ)' },
  backup: { label: 'Backup price ($/GJ)' },
};

// '2026-12' or 'Dec-26' to '2026-12'.
function readMonth(text) {
  const month = String(text ?? '').trim();
  const period = /^20\d{2}-(0[1-9]|1[0-2])$/.test(month) ? month : periodOf(month);
  if (!period) throw new Error(`Month reads "${month}". Write it as 2026-12 or Dec-26.`);
  return period;
}

const nextOf = (period) => {
  const [year, month] = period.split('-').map(Number);
  return month === 12 ? `${year + 1}-01` : `${year}-${String(month + 1).padStart(2, '0')}`;
};

function readFields(entry, fields) {
  return Object.fromEntries(Object.entries(fields).map(([name, { label, zero }]) => {
    const text = String(entry[name] ?? '').replace(/[$,\s]/g, '');
    if (!text) throw new Error(`${label} is missing.`);
    if (!NUMBER.test(text)) throw new Error(`${label} reads "${entry[name]}", which is not a number.`);
    if (!zero && Number(text) === 0) throw new Error(`${label} is zero.`);
    return [name, text];
  }));
}

function inOrder(values, fields, high, average, low) {
  if (Number(values[high]) < Number(values[average]) || Number(values[average]) < Number(values[low])) {
    throw new Error(`${fields[high].label}, ${fields[average].label.toLowerCase()} and ${fields[low].label.toLowerCase()} are ${values[high]}, ${values[average]} and ${values[low]}: they should run from high to low.`);
  }
}

// Puts the row in its month's place. A month may be corrected, or be the one after the newest, so none is skipped.
function put(rows, period, row, periodOfRow, what) {
  const at = rows.findIndex((r) => periodOfRow(r) === period);
  if (at >= 0) return rows.with(at, { ...rows[at], ...row });
  const next = nextOf(periodOfRow(rows.at(-1)));
  if (period !== next) throw new Error(`${labelOf(period)} is not in the ${what} yet, and the next month to add is ${labelOf(next)}.`);
  return [...rows, row];
}

const byLabel = (row) => periodOf(row.Month);
const byPeriod = (row) => row.period;

// A finished month's trading: { month, ...TRADING }. Returns { period, figures, notes }.
export function addTrading(figures, entry) {
  const period = readMonth(entry.month);
  const Month = labelOf(period);
  const v = readFields(entry, TRADING);
  inOrder(v, TRADING, 'max_price', 'ave_price', 'min_price');
  inOrder(v, TRADING, 'max_daily', 'ave_daily', 'min_daily');
  if (!figures.forecast.some((r) => r.Month === Month)) throw new Error(`${Month} has no auction yet. Add its auction first.`);
  const notes = [];
  const [year, month] = period.split('-').map(Number);
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const expected = Number(v.total) / days;
  if (Math.abs(Number(v.ave_daily) / expected - 1) > 0.05) notes.push(`The average day is ${v.ave_daily} TJ, but the total over ${days} days is ${expected.toFixed(3)} TJ a day.`);
  return {
    period,
    notes,
    figures: checkFigures({
      ...figures,
      daily_price: put(figures.daily_price, period, { Month, 'Max Price': v.max_price, 'Ave Price': v.ave_price, 'Min Price': v.min_price }, byLabel, 'prices'),
      price_history_months: put(figures.price_history_months, period, { period, max: Number(v.max_price), avg: Number(v.ave_price), min: Number(v.min_price) }, byPeriod, 'price history'),
      monthly_volume: put(figures.monthly_volume, period, { Month, 'Total Monthly Quantity': v.total }, byLabel, 'monthly quantities'),
      daily_volume: put(figures.daily_volume, period, { Month, 'Max Daily Quantity': v.max_daily, 'Ave Daily Quantity': v.ave_daily, 'Min Daily Quantity': v.min_daily }, byLabel, 'daily quantities'),
      forecast: put(figures.forecast, period, { Month, 'Actual Ave Price': `$${v.ave_price}`, 'Actual Quantity': v.total }, byLabel, 'forecast'),
    }),
  };
}

// A month's auction: { month, ...AUCTION }. It is also that month's forecast. Returns { period, figures, notes }.
export function addAuction(figures, entry) {
  const period = readMonth(entry.month);
  const Month = labelOf(period);
  const v = readFields(entry, AUCTION);
  inOrder(v, AUCTION, 'bid_high', 'bid_avg', 'bid_low');
  const notes = [];
  if (Number(v.schd_qty) > Number(v.bid_qty)) notes.push(`More was scheduled (${v.schd_qty} TJ) than bid (${v.bid_qty} TJ).`);
  if (Number(v.schd_high) < Number(v.schd_avg) || Number(v.schd_avg) < Number(v.schd_low)) notes.push('The scheduled prices do not run from high to low.');
  const traded = figures.forecast.find((r) => r.Month === Month);
  return {
    period,
    notes,
    figures: checkFigures({
      ...figures,
      bid_scheduled_months: put(figures.bid_scheduled_months, period, { period, ...Object.fromEntries(Object.entries(v).map(([k, text]) => [k, figure(text)])) }, byPeriod, 'auctions'),
      forecast: put(figures.forecast, period, {
        Month,
        'Actual Ave Price': traded?.['Actual Ave Price'] ?? '0',
        'Actual Quantity': traded?.['Actual Quantity'] ?? '0',
        'Forecast Ave Price': `$${v.schd_avg}`,
        'Forecast Quantity': v.schd_qty,
      }, byLabel, 'forecast'),
    }),
  };
}
